// 인스타그램 공식 API(Facebook 로그인 방식, 서버 전용). Meta 새 앱은 Instagram 로그인 방식을 못 써서 이 방식을 쓴다(2027-01-01 확인).
// developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login
// 연결하는 사람은 인스타그램 프로페셔널 계정(비즈니스·크리에이터)이 페이스북 페이지에 연결돼 있어야 한다.
import { ChannelError, count, request, type Account, type FailKind, type Insight } from "./error";

const VERSION = "v26.0";
const API = `https://graph.facebook.com/${VERSION}`;
// Meta 앱 「아클링스」의 로그인 구성 번호(공개 값). 요청 권한은 이 구성에 들어 있다:
// instagram_basic, instagram_content_publish, instagram_manage_insights, pages_show_list, pages_read_engagement
export const INSTAGRAM_CONFIG_ID = "1207362391724669";

const metaKind = (status: number, body: Record<string, unknown>): FailKind => {
  const code = Number((body.error as { code?: unknown } | undefined)?.code ?? body.code ?? status) || status;
  if (code === 190 || code === 102 || code === 10 || (code >= 200 && code < 300) || status === 401) return "token";
  if ([4, 9, 17, 32, 613].includes(code) || status === 429) return "limit";
  return status >= 500 || code === 1 || code === 2 ? "unknown" : "refused";
};
async function call<T>(url: string, params: Record<string, string>, method: "GET" | "POST" = "GET"): Promise<T> {
  const q = new URLSearchParams(params);
  return (await request(method === "GET" ? `${url}?${q}` : url, { method, ...(method === "POST" ? { body: q } : {}), kind: metaKind })).body as T;
}

export const authorizeUrl = (appId: string, redirect: string, state: string) =>
  `https://www.facebook.com/${VERSION}/dialog/oauth?${new URLSearchParams({ client_id: appId, config_id: INSTAGRAM_CONFIG_ID, redirect_uri: redirect, response_type: "code", override_default_response_type: "true", state })}`;

type Page = { access_token?: string; instagram_business_account?: { id?: string; username?: string } };
// 허락받은 코드로 페이스북 페이지에 연결된 인스타그램 계정을 찾는다. 없으면 null.
// 저장하는 것은 그 페이지의 출입증이다(긴 출입증으로 받은 페이지 출입증은 끝나는 날이 없다).
// userId는 연결을 끊었다는 알림(removed)에서 계정을 찾을 때 쓴다.
export async function connect(app: { id: string; secret: string }, code: string, redirect: string): Promise<{ id: string; userId: string; username: string; token: string } | null> {
  const keys = { client_id: app.id, client_secret: app.secret };
  const short = (await call<{ access_token?: string }>(`${API}/oauth/access_token`, { ...keys, redirect_uri: redirect, code })).access_token;
  if (!short) throw new ChannelError("refused");
  const long = (await call<{ access_token?: string }>(`${API}/oauth/access_token`, { ...keys, grant_type: "fb_exchange_token", fb_exchange_token: short })).access_token;
  if (!long) throw new ChannelError("refused");
  const userId = String((await call<{ id?: string }>(`${API}/me`, { fields: "id", access_token: long })).id ?? "");
  const pages = (await call<{ data?: Page[] }>(`${API}/me/accounts`, { fields: "access_token,instagram_business_account{id,username}", limit: "100", access_token: long })).data ?? [];
  const page = pages.find((x) => x.access_token && x.instagram_business_account?.id);
  if (!page) return null;
  const ig = page.instagram_business_account!;
  return { id: String(ig.id), userId, username: ig.username ?? "", token: page.access_token! };
}

// 카드 한 장(여러 장 글의 자식)과, 자식을 묶은 글
export const createCard = async (a: Account, imageUrl: string) =>
  (await call<{ id: string }>(`${API}/${a.id}/media`, { image_url: imageUrl, is_carousel_item: "true", access_token: a.token }, "POST")).id;
export const createCarousel = async (a: Account, children: string[], caption: string) =>
  (await call<{ id: string }>(`${API}/${a.id}/media`, { media_type: "CAROUSEL", children: children.join(","), caption, access_token: a.token }, "POST")).id;
export const containerStatus = async (a: Account, id: string) => (await call<{ status_code?: string }>(`${API}/${id}`, { fields: "status_code", access_token: a.token })).status_code ?? "";
export const publishContainer = async (a: Account, id: string) => (await call<{ id: string }>(`${API}/${a.id}/media_publish`, { creation_id: id, access_token: a.token }, "POST")).id;
export const readPermalink = async (a: Account, id: string) => (await call<{ permalink?: string }>(`${API}/${id}`, { fields: "permalink", access_token: a.token })).permalink ?? null;
export async function findPublished(a: Account, caption: string): Promise<string | null> {
  const r = await call<{ data?: { id: string; caption?: string }[] }>(`${API}/${a.id}/media`, { fields: "id,caption", limit: "10", access_token: a.token });
  return r.data?.find((x) => x.caption?.trim() === caption.trim())?.id ?? null;
}
export async function stillThere(a: Account, id: string): Promise<boolean> {
  try {
    return (await call<{ id?: string }>(`${API}/${id}`, { fields: "id", access_token: a.token })).id !== undefined;
  } catch (e) {
    if (e instanceof ChannelError && e.kind === "refused") return false;
    throw e;
  }
}
// 조회수를 주지 않으면 null(0이 아니다). 최대 48시간 늦을 수 있다
export async function readInsight(a: Account, id: string): Promise<Insight | null> {
  const r = await call<{ data?: { name: string; values?: { value?: unknown }[] }[] }>(`${API}/${id}/insights`, { metric: "views,likes,comments,shares", access_token: a.token });
  const of = (name: string) => count(r.data?.find((d) => d.name === name)?.values?.[0]?.value);
  const views = of("views");
  return views === null ? null : { views, likes: of("likes"), replies: of("comments"), shares: of("shares") };
}

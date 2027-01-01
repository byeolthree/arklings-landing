// 인스타그램 공식 API(Instagram Login, 서버 전용). developers.facebook.com/documentation/instagram-platform (2027-01-01 확인)
import { ChannelError, count, request, type Account, type FailKind, type Insight } from "./error";

const API = "https://graph.instagram.com/v23.0";
export const INSTAGRAM_SCOPES = "instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights";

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
  `https://www.instagram.com/oauth/authorize?${new URLSearchParams({ client_id: appId, redirect_uri: redirect, scope: INSTAGRAM_SCOPES, response_type: "code", state })}`;

type Token = { access_token: string; expires_in: number };
export async function exchangeCode(app: { id: string; secret: string }, code: string, redirect: string): Promise<Token> {
  const r = await call<{ access_token?: string; data?: { access_token: string }[] }>("https://api.instagram.com/oauth/access_token", { client_id: app.id, client_secret: app.secret, code, grant_type: "authorization_code", redirect_uri: redirect }, "POST");
  const short = r.data?.[0]?.access_token ?? r.access_token;
  if (!short) throw new ChannelError("refused");
  return call<Token>("https://graph.instagram.com/access_token", { grant_type: "ig_exchange_token", client_secret: app.secret, access_token: short });
}
export const refreshToken = (token: string) => call<Token>("https://graph.instagram.com/refresh_access_token", { grant_type: "ig_refresh_token", access_token: token });
export async function readMe(token: string): Promise<{ id: string; username: string }> {
  const r = await call<{ user_id?: string; id?: string; username?: string }>(`${API}/me`, { fields: "user_id,username", access_token: token });
  return { id: String(r.user_id ?? r.id ?? ""), username: r.username ?? "" };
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

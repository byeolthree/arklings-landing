// 스레드(Threads) 공식 API(서버 전용). developers.facebook.com/documentation/threads (2026-12-25 확인)
// 주소와 응답에 출입증이 들어 있으므로 로그에는 종류와 번호만 남긴다.
import { createHmac, timingSafeEqual } from "node:crypto";

const HOST = "https://graph.threads.com";
const API = `${HOST}/v1.0`;
// 계정 확인 / 글 올리기 / 이어지는 글(내 글에 답글) / 조회수·좋아요 읽기
export const THREADS_SCOPES = "threads_basic,threads_content_publish,threads_manage_replies,threads_manage_insights";

export const threadsApp = (): { id: string; secret: string } | null => {
  const id = process.env.THREADS_APP_ID?.trim();
  const secret = process.env.THREADS_APP_SECRET?.trim();
  return id && secret ? { id, secret } : null;
};

// token: 연결이 끊김 / limit: 하루 한도 / refused: 채널이 거절함 / unknown: 답을 못 받아 됐는지 모름
export type FailKind = "token" | "limit" | "refused" | "unknown";
export class ThreadsError extends Error {
  constructor(public kind: FailKind, public code = 0) {
    super(`threads_${kind}_${code}`);
  }
}

async function call<T>(url: string, params: Record<string, string>, method: "GET" | "POST" = "GET"): Promise<T> {
  const q = new URLSearchParams(params);
  let res: Response;
  let body: Record<string, unknown>;
  try {
    res = await fetch(method === "GET" ? `${url}?${q}` : url, { method, ...(method === "POST" ? { body: q } : {}), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20_000) });
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new ThreadsError("unknown");
  }
  if (res.ok && !body.error) return body as T;
  const code = Number((body.error as { code?: unknown } | undefined)?.code ?? body.code ?? res.status) || res.status;
  if (code === 190 || code === 102 || code === 10 || (code >= 200 && code < 300) || res.status === 401) throw new ThreadsError("token", code);
  if ([4, 17, 32, 613].includes(code) || res.status === 429) throw new ThreadsError("limit", code);
  throw new ThreadsError(res.status >= 500 || code === 1 || code === 2 ? "unknown" : "refused", code);
}

export const authorizeUrl = (appId: string, redirect: string, state: string) =>
  `https://threads.com/oauth/authorize?${new URLSearchParams({ client_id: appId, redirect_uri: redirect, scope: THREADS_SCOPES, response_type: "code", state })}`;

type Token = { access_token: string; expires_in: number };
// 한 번 쓰는 코드 → 1시간짜리 → 60일짜리 출입증
export async function exchangeCode(app: { id: string; secret: string }, code: string, redirect: string): Promise<Token> {
  const short = await call<{ access_token: string }>(`${HOST}/oauth/access_token`, { client_id: app.id, client_secret: app.secret, code, grant_type: "authorization_code", redirect_uri: redirect }, "POST");
  return call<Token>(`${HOST}/access_token`, { grant_type: "th_exchange_token", client_secret: app.secret, access_token: short.access_token });
}
export const refreshToken = (token: string) => call<Token>(`${HOST}/refresh_access_token`, { grant_type: "th_refresh_token", access_token: token });
export const readMe = (token: string) => call<{ id: string; username?: string }>(`${API}/me`, { fields: "id,username", access_token: token });

export type Account = { id: string; token: string };
export const createText = async (a: Account, p: { text: string; replyTo?: string; topic?: string }) =>
  (await call<{ id: string }>(`${API}/${a.id}/threads`, { media_type: "TEXT", text: p.text, ...(p.replyTo ? { reply_to_id: p.replyTo } : {}), ...(p.topic ? { topic_tag: p.topic } : {}), access_token: a.token }, "POST")).id;
export const containerStatus = async (a: Account, id: string) => (await call<{ status?: string }>(`${API}/${id}`, { fields: "status", access_token: a.token })).status ?? "";
export const publishContainer = async (a: Account, id: string) => (await call<{ id: string }>(`${API}/${a.id}/threads_publish`, { creation_id: id, access_token: a.token }, "POST")).id;
export const readPermalink = async (a: Account, id: string) => (await call<{ permalink?: string }>(`${API}/${id}`, { fields: "permalink", access_token: a.token })).permalink ?? null;
// 글이 아직 스레드에 있는지. 스레드가 그런 글은 없다고 답할 때만 false이고, 답을 못 받으면 그대로 오류를 낸다
export async function stillThere(a: Account, id: string): Promise<boolean> {
  try {
    return (await call<{ id?: string }>(`${API}/${id}`, { fields: "id", access_token: a.token })).id !== undefined;
  } catch (e) {
    if (e instanceof ThreadsError && e.kind === "refused") return false;
    throw e;
  }
}
// 최근에 올라간 내 글(또는 내 답글) 가운데 같은 글을 찾는다. 올렸는지 답을 못 받았을 때만 쓴다
export async function findPublished(a: Account, text: string, reply: boolean): Promise<string | null> {
  const r = await call<{ data?: { id: string; text?: string }[] }>(`${API}/${a.id}/${reply ? "replies" : "threads"}`, { fields: "id,text", limit: "10", access_token: a.token });
  return r.data?.find((x) => x.text?.trim() === text.trim())?.id ?? null;
}

export type Insight = { views: number; likes: number | null; replies: number | null; shares: number | null };
// 채널이 조회수를 주지 않으면 null(0이 아니다)
export async function readInsight(a: Account, id: string): Promise<Insight | null> {
  const r = await call<{ data?: { name: string; values?: { value?: unknown }[] }[] }>(`${API}/${id}/insights`, { metric: "views,likes,replies,reposts,quotes", access_token: a.token });
  const of = (name: string) => {
    const v = r.data?.find((d) => d.name === name)?.values?.[0]?.value;
    return typeof v === "number" && v >= 0 ? Math.floor(v) : null;
  };
  const views = of("views");
  if (views === null) return null;
  const [reposts, quotes] = [of("reposts"), of("quotes")];
  return { views, likes: of("likes"), replies: of("replies"), shares: reposts === null && quotes === null ? null : (reposts ?? 0) + (quotes ?? 0) };
}

// 스레드가 「앱 연결을 끊었다·자료를 지워 달라」고 보내는 서명된 요청
export function readSignedRequest(signed: string, secret: string): string | null {
  const [sig, payload] = signed.split(".");
  if (!sig || !payload) return null;
  const want = createHmac("sha256", secret).update(payload).digest();
  const got = Buffer.from(sig, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const id = String((JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { user_id?: unknown }).user_id ?? "");
    return /^\d{1,40}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

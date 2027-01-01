// X API v2(서버 전용). docs.x.com (2027-01-01 확인). 글 쓰기와 읽기에 돈이 든다(글 0.015달러, 링크가 든 글 0.2달러).
import { createHash } from "node:crypto";
import { ChannelError, count, request, type Account, type Insight } from "./error";

const API = "https://api.x.com/2";
export const X_SCOPES = "tweet.read tweet.write users.read offline.access";

export const challenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");
export const authorizeUrl = (appId: string, redirect: string, state: string, verifier: string) =>
  `https://x.com/i/oauth2/authorize?${new URLSearchParams({ response_type: "code", client_id: appId, redirect_uri: redirect, scope: X_SCOPES, state, code_challenge: challenge(verifier), code_challenge_method: "S256" })}`;

export type Grant = { access_token: string; refresh_token?: string; expires_in: number };
async function token(app: { id: string; secret: string }, params: Record<string, string>): Promise<Grant> {
  const r = await request(`${API}/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${app.id}:${app.secret}`).toString("base64")}` },
    body: new URLSearchParams(params),
    kind: (status) => (status === 400 || status === 401 ? "token" : null),
  });
  return r.body as Grant;
}
export const exchangeCode = (app: { id: string; secret: string }, code: string, redirect: string, verifier: string) =>
  token(app, { grant_type: "authorization_code", code, redirect_uri: redirect, code_verifier: verifier });
export const refresh = (app: { id: string; secret: string }, refreshToken: string) => token(app, { grant_type: "refresh_token", refresh_token: refreshToken });

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const get = async <T>(path: string, t: string) => (await request(`${API}${path}`, { headers: auth(t) })).body as T;
export async function readMe(t: string): Promise<{ id: string; username: string }> {
  const r = await get<{ data?: { id: string; username?: string } }>("/users/me", t);
  return { id: r.data?.id ?? "", username: r.data?.username ?? "" };
}
export async function createPost(a: Account, text: string, replyTo?: string): Promise<string> {
  const r = await request(`${API}/tweets`, { method: "POST", headers: { ...auth(a.token), "Content-Type": "application/json" }, body: JSON.stringify({ text, ...(replyTo ? { reply: { in_reply_to_tweet_id: replyTo } } : {}) }) });
  const id = (r.body.data as { id?: string } | undefined)?.id;
  if (!id) throw new ChannelError("unknown");
  return id;
}
// X는 글 속 주소를 짧게 바꾸므로 주소를 빼고 견준다
const bare = (s: string) => s.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
export async function findPublished(a: Account, text: string): Promise<string | null> {
  const r = await get<{ data?: { id: string; text: string }[] }>(`/users/${a.id}/tweets?max_results=10`, a.token);
  return r.data?.find((x) => bare(x.text) === bare(text))?.id ?? null;
}
type Tweet = { id: string; public_metrics?: Record<string, unknown> };
const one = async (a: Account, id: string) => (await get<{ data?: Tweet[] }>(`/tweets?ids=${id}&tweet.fields=public_metrics`, a.token)).data?.[0];
export const stillThere = async (a: Account, id: string) => !!(await one(a, id));
export async function readInsight(a: Account, id: string): Promise<Insight | null> {
  const m = (await one(a, id))?.public_metrics;
  const views = count(m?.impression_count);
  if (!m || views === null) return null;
  const [re, quote] = [count(m.retweet_count), count(m.quote_count)];
  return { views, likes: count(m.like_count), replies: count(m.reply_count), shares: re === null && quote === null ? null : (re ?? 0) + (quote ?? 0) };
}

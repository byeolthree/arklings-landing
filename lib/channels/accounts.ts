// 채널별 앱 값과 연결한 계정의 출입증(서버 전용).
// 스레드는 60일짜리 출입증 하나, 인스타그램은 페이스북 페이지 출입증 하나, X·유튜브는 짧은 출입증과 새로 받는 값을 함께 잠가 둔다.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Channel } from "@/lib/marketing/types";
import { lock, unlock } from "./crypt";
import { ChannelError, type Account } from "./error";
import * as x from "./x";
import * as youtube from "./youtube";

const ENV: Record<Channel, [string, string]> = {
  threads: ["THREADS_APP_ID", "THREADS_APP_SECRET"],
  instagram: ["INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET"],
  x: ["X_CLIENT_ID", "X_CLIENT_SECRET"],
  youtube: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"],
};
export type App = { id: string; secret: string };
export const appOf = (channel: Channel): App | null => {
  const [id, secret] = ENV[channel].map((k) => process.env[k]?.trim());
  return id && secret ? { id, secret } : null;
};

const bound = (owner: string, channel: Channel) => `${owner}:${channel}`;
export type Kept = { a: string; r: string; e: number }; // 출입증 / 새로 받는 값 / 출입증이 끝나는 때
export const LONG_MS = 180 * 864e5;
export const pack = (owner: string, channel: Channel, value: string | Kept, app: App) =>
  lock(typeof value === "string" ? value : JSON.stringify(value), bound(owner, channel), app.secret);

export const markBroken = (sb: SupabaseClient, owner: string, channel: Channel) => sb.from("mkt_accounts").update({ broken: true }).eq("owner_id", owner).eq("channel", channel);

// 연결이 없거나 끊겼으면 null. X·유튜브는 끝나 가는 출입증을 여기서 새로 받는다
export async function openAccount(sb: SupabaseClient, owner: string, channel: Channel, again = true): Promise<Account | null> {
  const app = appOf(channel);
  if (!app) return null;
  const { data } = await sb.from("mkt_accounts").select("account_id, token_enc, expires_at, broken").eq("owner_id", owner).eq("channel", channel).limit(1);
  const row = data?.[0] as { account_id: string; token_enc: string; expires_at: string; broken: boolean } | undefined;
  if (!row || row.broken || new Date(row.expires_at).getTime() <= Date.now()) return null;
  const plain = unlock(row.token_enc, bound(owner, channel), app.secret);
  if (!plain) return null;
  if (channel === "threads") return { id: row.account_id, token: plain };
  if (channel === "instagram") return { id: row.account_id.split("-")[0], token: plain };
  let kept: Kept;
  try {
    kept = JSON.parse(plain) as Kept;
  } catch {
    return null;
  }
  if (kept.e > Date.now() + 5 * 60_000) return { id: row.account_id, token: kept.a };
  try {
    const t = await (channel === "x" ? x.refresh(app, kept.r) : youtube.refresh(app, kept.r));
    const next: Kept = { a: t.access_token, r: t.refresh_token ?? kept.r, e: Date.now() + t.expires_in * 1000 };
    // X는 새로 받는 값이 한 번 쓰면 바뀐다. 읽은 값이 그대로일 때만 적는다
    await sb.from("mkt_accounts").update({ token_enc: pack(owner, channel, next, app), expires_at: new Date(Date.now() + LONG_MS).toISOString(), refreshed_at: new Date().toISOString() }).eq("owner_id", owner).eq("channel", channel).eq("token_enc", row.token_enc);
    return { id: row.account_id, token: next.a };
  } catch (e) {
    if (!(e instanceof ChannelError) || e.kind !== "token") throw e;
    // 다른 실행이 먼저 새로 받았을 수 있다
    const now = (await sb.from("mkt_accounts").select("token_enc").eq("owner_id", owner).eq("channel", channel).limit(1)).data?.[0] as { token_enc: string } | undefined;
    if (again && now && now.token_enc !== row.token_enc) return openAccount(sb, owner, channel, false);
    await markBroken(sb, owner, channel);
    return null;
  }
}

// 원본 하나(회차·작품 소개·수요 소개)를 AI가 채널마다 각색해 mkt_posts에 저장한다. 배포함과 회차 올리기가 함께 쓴다.
// 원본은 읽기만 한다. AI에게는 창작자가 고른 문단까지만 넘기고, 스타일 파일은 본인 것만 읽는다(RLS).
import { randomInt } from "node:crypto";
import { adaptText, runAdapt } from "@/lib/ai/adapt";
import type { AiFailCode } from "@/lib/ai/errors";
import { getModelHandle } from "@/lib/ai/model";
import { releaseAiUse, reserveAiUse } from "@/lib/ai/usage";
import type { StudioGate } from "@/lib/studio";
import { fitEdition } from "./editions";
import { loadSource } from "./load";
import { type Channel, type ChannelRule, type Post } from "./types";

const newCode = () => Array.from({ length: 7 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[randomInt(31)]).join("");

export const ADAPT_FAIL: Record<"ai" | "limit" | AiFailCode, string> = {
  ai: "AI 각색을 지금 쓸 수 없어요. 잠시 뒤 다시 시도해 주세요.",
  limit: "오늘 쓸 수 있는 각색 횟수를 다 썼어요. 내일 다시 할 수 있어요.",
  auth: "AI와 연결하지 못했어요. 운영자에게 알려 주세요.",
  busy: "AI를 쓰는 사람이 많아요. 잠시 뒤 다시 각색해 주세요.",
  retry: "AI에게서 답을 받지 못했어요. 다시 각색해 주세요.",
  schema: "AI가 쓴 글을 읽지 못했어요. 다시 각색해 주세요.",
};

export type From = { episode?: string; work?: string; demand?: string };
export type Distributed = { made: number; failed: Channel[]; why?: AiFailCode; skipped: number } | { missing: "source" | "text" | "ai" | "limit" } | { db: string };

// 아직 안 올린 판이 있으면 새로 각색해 고치고, 이미 올린 판과 올리는 중인 판은 건드리지 않는다. again이면 이미 올린 채널에도 한 번 더 만든다.
// keep이면 글이 하나라도 있는 채널은 건드리지 않는다(회차를 공개할 때 창작자가 고쳐 둔 글이 사라지지 않게).
export async function distribute(g: StudioGate, from: From, channels: readonly Channel[], { upto, again = false, keep = false }: { upto?: number; again?: boolean; keep?: boolean } = {}): Promise<Distributed> {
  let s;
  try {
    s = await loadSource(g.sb, from, g.userId);
  } catch (e) {
    return { db: e instanceof Error ? e.message : "" };
  }
  if (!s) return { missing: "source" };
  const { src, row } = s;
  if (!src.paragraphs.length && !src.intro.trim()) return { missing: "text" };
  const [key, id] = from.episode ? ["episode_id", from.episode] : from.work ? ["work_id", from.work] : ["demand_id", from.demand ?? ""];
  const [old, ruleRows, styleRow] = await Promise.all([
    g.sb.from("mkt_posts").select("id, channel, status, pub_state, pub_ids, pub_container").eq(key, id).eq("kind", row.kind),
    g.sb.from("mkt_channel_rules").select("channel, link_text, hashtags"),
    g.sb.from("mkt_styles").select("name, body").eq("owner_id", g.userId).limit(1),
  ]);
  const own = await g.sb.from("mkt_channel_styles").select("channel, name, body").eq("owner_id", g.userId); // 0064 실행 전에는 오류가 나고, 그때는 공통 파일을 따른다
  const byChannel = new Map(((own.data ?? []) as { channel: Channel; name: string; body: string }[]).map((x) => [x.channel, x]));
  const err = old.error ?? ruleRows.error ?? styleRow.error;
  if (err) return { db: err.message };
  const rows = (old.data ?? []) as (Pick<Post, "id" | "channel" | "status" | "pub_state" | "pub_ids"> & { pub_container: string | null })[];
  const rules = new Map(((ruleRows.data ?? []) as ChannelRule[]).map((x) => [x.channel, x]));
  const style = (styleRow.data?.[0] ?? { name: "", body: "" }) as { name: string; body: string };

  const todo = channels.flatMap((ch) => {
    const mine = rows.filter((r) => r.channel === ch);
    if (keep && mine.length) return [];
    const ready = mine.find((r) => r.status === "ready");
    if (ready ? ready.pub_state === "sending" || ready.pub_state === "queued" || ready.pub_ids.length > 0 || !!ready.pub_container : !again && mine.length > 0) return [];
    return [{ ch, ready: ready?.id }];
  });
  const skipped = channels.length - todo.length;
  if (!todo.length) return { made: 0, failed: [], skipped };

  const handle = getModelHandle();
  if (!handle) return { missing: "ai" };
  const holds = await reserveAiUse(g.sb, "adapt_channel", todo.length);
  if (!holds.ok) return { missing: holds.reason === "limit" ? "limit" : "ai" };
  const text = adaptText(src, Math.min(60, Math.max(1, upto ?? (src.paragraphs.length || 1))));
  const out = await Promise.all(todo.map(async ({ ch, ready }): Promise<{ ch: Channel; ok: true } | { ch: Channel; ok: false; code?: AiFailCode; db?: string }> => {
    const mine = byChannel.get(ch) ?? style;
    const a = await runAdapt(handle, ch, src, text, mine.body);
    if (!a.ok) return { ch, ok: false, code: a.code };
    const e = fitEdition(ch, src, a.draft, rules.get(ch));
    const body = { ...row, channel: ch, title: e.title, parts: e.parts, caption: e.caption, hashtags: e.hashtags, ai_model: handle.name.slice(0, 100), ai_style: mine.name, updated_at: new Date().toISOString() };
    const r = ready ? await g.sb.from("mkt_posts").update(body).eq("id", ready).eq("status", "ready").is("pub_state", null).select("id") : await g.sb.from("mkt_posts").insert({ ...body, code: newCode() }).select("id");
    // 못 올린 판(failed)을 다시 각색하면 그 표시도 지운다
    if (!r.error && ready && !r.data?.length) {
      const f = await g.sb.from("mkt_posts").update({ ...body, pub_state: null, pub_error: "" }).eq("id", ready).eq("status", "ready").eq("pub_state", "failed").select("id");
      return f.error ? { ch, ok: false, db: f.error.message } : f.data?.length ? { ch, ok: true } : { ch, ok: false, code: "retry" };
    }
    return r.error ? { ch, ok: false, db: r.error.message } : { ch, ok: true };
  }));
  const bad = out.filter((o) => !o.ok);
  if (bad.length === out.length) {
    await releaseAiUse(g.sb, holds.holdId); // 하나도 못 받았으면 횟수를 돌려준다
    const d = bad.find((b) => !b.ok && b.db);
    if (d && !d.ok && d.db) return { db: d.db };
  }
  return { made: out.length - bad.length, failed: bad.map((b) => b.ch), why: bad.flatMap((b) => (!b.ok && b.code ? [b.code] : []))[0], skipped };
}

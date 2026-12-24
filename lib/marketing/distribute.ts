// 원본 하나(회차·작품 소개·수요 소개)를 채널마다 맞게 나눠 mkt_posts에 저장한다. 배포함과 회차 올리기가 함께 쓴다.
import { randomInt } from "node:crypto";
import type { StudioGate } from "@/lib/studio";
import { makeEdition } from "./editions";
import { loadSource } from "./load";
import { type Channel, type ChannelRule, type Post } from "./types";

const newCode = () => Array.from({ length: 7 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[randomInt(31)]).join("");

export type From = { episode?: string; work?: string; demand?: string };
export type Distributed = { made: number } | { missing: "source" | "text" } | { db: string };

// 아직 안 올린 판이 있으면 새로 나눠 고치고, 이미 올린 판은 건드리지 않는다. again이면 이미 올린 채널에도 한 번 더 만든다.
export async function distribute(g: StudioGate, from: From, channels: readonly Channel[], { upto, again = false }: { upto?: number; again?: boolean } = {}): Promise<Distributed> {
  let s;
  try {
    s = await loadSource(g.sb, from, g.userId);
  } catch (e) {
    return { db: e instanceof Error ? e.message : "" };
  }
  if (!s) return { missing: "source" };
  if (!s.src.paragraphs.length && !s.src.intro.trim()) return { missing: "text" };
  const [key, id] = from.episode ? ["episode_id", from.episode] : from.work ? ["work_id", from.work] : ["demand_id", from.demand ?? ""];
  const [old, ruleRows] = await Promise.all([
    g.sb.from("mkt_posts").select("id, channel, status").eq(key, id).eq("kind", s.row.kind),
    g.sb.from("mkt_channel_rules").select("channel, link_text, hashtags"),
  ]);
  if (old.error) return { db: old.error.message };
  const rows = (old.data ?? []) as Pick<Post, "id" | "channel" | "status">[];
  const rules = new Map(((ruleRows.data ?? []) as ChannelRule[]).map((x) => [x.channel, x]));
  let made = 0;
  for (const ch of channels) {
    const mine = rows.filter((r) => r.channel === ch);
    const ready = mine.find((r) => r.status === "ready");
    if (!again && mine.length && !ready) continue;
    const e = makeEdition(ch, s.src, Math.min(60, Math.max(1, upto ?? (s.src.paragraphs.length || 1))), rules.get(ch));
    const body = { ...s.row, channel: ch, title: e.title, parts: e.parts, caption: e.caption, hashtags: e.hashtags, updated_at: new Date().toISOString() };
    const r = ready ? await g.sb.from("mkt_posts").update(body).eq("id", ready.id).eq("status", "ready") : await g.sb.from("mkt_posts").insert({ ...body, code: newCode() });
    if (r.error) return { db: r.error.message };
    made += 1;
  }
  return { made };
}

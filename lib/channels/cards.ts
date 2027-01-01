// 인스타그램에 올릴 카드 그림의 보관 자리(서버 전용). 글이 바뀌면 자리 이름도 바뀌어 옛 그림이 올라가지 않는다.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { CARD_TEXT_MAX } from "@/lib/marketing/editions";

export const CARD_BUCKET = "mkt-cards";
export const cardCount = (parts: string[]) => Math.min(parts.filter((x) => x.trim()).length, CARD_TEXT_MAX) + 2; // 표지 + 글 + 마지막
export const cardDir = (post: { id: string; parts: string[]; caption: string }) =>
  `${post.id}/${createHash("sha256").update(JSON.stringify([post.parts.filter((x) => x.trim()), post.caption])).digest("hex").slice(0, 16)}`;
export const cardName = (n: number) => `${String(n + 1).padStart(2, "0")}.jpg`;

export async function cardUrls(sb: SupabaseClient, post: { id: string; parts: string[]; caption: string }): Promise<string[] | null> {
  const dir = cardDir(post);
  const { data, error } = await sb.storage.from(CARD_BUCKET).list(dir, { limit: 20 });
  if (error) return null;
  const have = new Set(data.map((f) => f.name));
  const names = Array.from({ length: cardCount(post.parts) }, (_, i) => cardName(i));
  return names.every((n) => have.has(n)) ? names.map((n) => sb.storage.from(CARD_BUCKET).getPublicUrl(`${dir}/${n}`).data.publicUrl) : null;
}
export async function dropCards(sb: SupabaseClient, post: { id: string; parts: string[]; caption: string }) {
  const dir = cardDir(post);
  await sb.storage.from(CARD_BUCKET).remove(Array.from({ length: cardCount(post.parts) }, (_, i) => `${dir}/${cardName(i)}`)).catch(() => {});
}

"use server";

// 읽은 위치 저장. 읽기 화면(/stories/[id]/read/[n])이 부른다.
// 맨 위에서 로그인과 이메일 확인을 다시 하고, 로그인한 본인 연결(createAuthClient)로 DB 함수만 부른다. 서버 전용 열쇠는 쓰지 않는다.
// save_reading_progress는 episode_unlocks에 본인 줄이 있는 회차에만 저장한다(0040). 무료 회차의 그 줄은 open_episode가 만들므로,
// 무료 회차(access='free')는 open_episode(…, 'web')를 먼저 부른다(이미 연 회차는 'already'를 돌려줘서 다시 불러도 된다).
// 이용권 회차(access='pass')는 여기서 열지 않는다. 이미 연 것만 저장한다(이용권으로 여는 흐름은 따로 만든다).
import { getCurrentUser, isConfirmed } from "@/lib/auth";
import { isUuid } from "@/lib/stories";
import { createAuthClient } from "@/lib/supabase/server";

export async function saveReadingProgress(episodeId: string, maxParagraph: number, lastParagraph: number, addSeconds: number): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user || !isConfirmed(user)) return { ok: false };
  if (!isUuid(episodeId)) return { ok: false };
  const int = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;
  if (!int(maxParagraph, 0, 100000) || !int(lastParagraph, 0, 100000) || !int(addSeconds, 0, 3600)) return { ok: false };
  try {
    const sb = await createAuthClient();
    const ep = await sb.from("story_episodes").select("access").eq("id", episodeId).eq("is_published", true).limit(1);
    if (ep.error || !ep.data?.[0]) return { ok: false };
    if (ep.data[0].access === "free") {
      const op = await sb.rpc("open_episode", { p_episode_id: episodeId, p_platform: "web" });
      const r = op.data as { ok?: boolean } | null;
      if (op.error || !r || r.ok !== true) return { ok: false };
    }
    const { data, error } = await sb.rpc("save_reading_progress", {
      p_episode_id: episodeId,
      p_max_paragraph: maxParagraph,
      p_last_paragraph: lastParagraph,
      p_add_seconds: addSeconds,
    });
    return { ok: !error && data === true };
  } catch {
    return { ok: false };
  }
}

export type RecommendResult = { ok: true } | { ok: false; reason: "login_required" | "email_required" | "not_viewed" | "no_credit" | "failed" };

// 읽기 화면의 「추천」: 내 크레딧 1을 이 작품에 쓴다. 잔액과 「본 작품인지」는 DB 함수 recommend_work(0040)가 확인한다.
// 무료 회차는 읽는 중이라도 여는 기록이 아직 없을 수 있어 open_episode를 먼저 부른다.
export async function recommendWork(workId: string, episodeId: string): Promise<RecommendResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "login_required" };
  if (!isConfirmed(user)) return { ok: false, reason: "email_required" };
  if (!isUuid(workId) || !isUuid(episodeId)) return { ok: false, reason: "failed" };
  try {
    const sb = await createAuthClient();
    const ep = await sb.from("story_episodes").select("access").eq("id", episodeId).eq("work_id", workId).eq("is_published", true).limit(1);
    if (ep.error || !ep.data?.[0]) return { ok: false, reason: "failed" };
    if (ep.data[0].access === "free") await sb.rpc("open_episode", { p_episode_id: episodeId, p_platform: "web" });
    const { data, error } = await sb.rpc("recommend_work", { p_work_id: workId, p_amount: 1, p_episode_id: episodeId, p_platform: "web" });
    const r = data as { ok?: boolean; reason?: string } | null;
    if (error || !r) return { ok: false, reason: "failed" };
    if (r.ok) return { ok: true };
    const known = ["login_required", "email_required", "not_viewed", "no_credit"] as const;
    return { ok: false, reason: known.find((k) => k === r.reason) ?? "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

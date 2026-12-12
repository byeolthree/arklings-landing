"use server";

// 읽은 위치 저장. 읽기 화면(/stories/[id]/read/[n])이 부른다.
// 맨 위에서 로그인과 이메일 확인을 다시 하고, 로그인한 본인 연결(createAuthClient)로 DB 함수 save_reading_progress만 부른다.
// (그 함수가 이미 연 회차인지, 본인 것인지를 DB 안에서 다시 확인한다.) 서버 전용 열쇠는 쓰지 않는다.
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

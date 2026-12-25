// 창작자 「내 작품」(/studio)의 서버 동작이 함께 쓰는 문지기와 오류 안내.
// 로그인 → 이메일 확인 → 공인한 크리에이터인지를 여기서 보고, DB 규칙(0060)이 공인 여부와 「내 것인지」를 한 번 더 막는다.
// 로그인한 본인 연결로만 읽고 쓴다. 서버 전용 열쇠는 쓰지 않는다.
import type { AdminState } from "@/lib/admin/gate";
import { CONFIRM_FIRST_MESSAGE, getCurrentUser, isConfirmed } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";

export type StudioState = AdminState;
export type StudioGate = { sb: Awaited<ReturnType<typeof createAuthClient>>; userId: string };

export async function studioGate(): Promise<StudioGate | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "로그인이 필요해요." };
  if (!isConfirmed(user)) return { error: CONFIRM_FIRST_MESSAGE };
  const c = await certified();
  if (c === false) return { error: NOT_CREATOR };
  return { sb: await createAuthClient(), userId: user.id };
}

export const NOT_CREATOR = "작품은 아클링스가 공인한 크리에이터만 올릴 수 있어요.";

// 공인한 크리에이터인가(운영자 포함). 0060 실행 전이거나 읽지 못하면 null. 그때도 쓰기는 DB가 막는다
export async function certified(): Promise<boolean | null> {
  try {
    const { data, error } = await (await createAuthClient()).rpc("is_certified_creator");
    return error ? null : data === true;
  } catch {
    return null;
  }
}

// DB가 돌려준 영어 오류를 한국어 안내로 바꾼다
export function studioDbError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("too_many_works")) return "작품은 30개까지 만들 수 있어요.";
  if (m.includes("too_many_demands")) return "수요 알아보기는 30개까지 만들 수 있어요.";
  if (m.includes("post_sending")) return "올리고 있거나 일부가 이미 올라간 글이라 바꿀 수 없어요. 이어서 올려 주세요.";
  if (m.includes("post_is_live")) return "아클링스가 채널에 올린 글이라 올리기 전으로 되돌릴 수 없어요. 새 글은 「이 채널에 한 번 더 올리기」로 만들어 주세요.";
  if (m.includes("post_no_time")) return "예약한 글에는 올릴 시각이 있어야 해요. 예약을 거두거나 시각을 적어 주세요.";
  if (m.includes("not_approved")) return "아직 공개할 수 없어요. 운영자의 승인을 먼저 받아 주세요.";
  if (m.includes("no_episode")) return "본문이 있는 회차를 하나 올린 뒤에 신청할 수 있어요.";
  if (m.includes("episode_is_public")) return "공개된 회차예요. 화면을 새로 연 뒤 고친 글의 승인을 신청해 주세요.";
  if (m.includes("row-level security") || m.includes("permission denied")) return "내 작품이 아니거나 공인한 크리에이터가 아니어서 처리하지 못했어요.";
  if (m.includes("story_episodes_work_no_key")) return "같은 번호의 회차가 이미 있어요. 화면을 새로 연 뒤 다시 저장해 주세요.";
  if (m.includes("duplicate key")) return "이미 있는 값이에요. 다른 값으로 적어 주세요.";
  if (m.includes("violates check constraint")) return "입력한 글이 길이나 형식에 맞지 않아요. 칸마다 안내를 확인해 주세요.";
  if (/schema cache|does not exist|could not find/.test(m)) return "이 기능은 아직 준비 중이에요. 준비가 끝나면 쓸 수 있어요.";
  if (m.includes("jwt") || m.includes("fetch failed") || m.includes("network")) return "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
  return "처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}

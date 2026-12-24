"use server";

import { revalidatePath } from "next/cache";
import { CONFIRM_FIRST_MESSAGE, getCurrentUser, isConfirmed } from "@/lib/auth";
import { CHAT_COLS, CHAT_MAX, type ChatMessage } from "@/lib/collab-chat";
import { createAuthClient } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/utils";

// 협업 채팅 쓰기(0059). 맨 위에서 로그인·이메일 확인을 다시 하고, 로그인한 본인의 권한(RLS)으로 저장한다.
// 「수락된 신청의 두 사람만」이라는 규칙은 DB가 막는다. 보낸 시각은 DB가 찍는다.

const UNAVAILABLE = "메시지를 보내지 못했어요. 잠시 뒤에 다시 보내 주세요.";

export type SendResult = { ok: true; message: ChatMessage } | { ok: false; error: string };

export async function sendChatMessage(requestId: string, text: string): Promise<SendResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "로그인이 풀렸어요. 다시 로그인한 뒤 보내 주세요." };
  if (!isConfirmed(user)) return { ok: false, error: CONFIRM_FIRST_MESSAGE };
  if (typeof requestId !== "string" || !UUID_RE.test(requestId) || typeof text !== "string") return { ok: false, error: UNAVAILABLE };
  const body = text.trim();
  if (body.length === 0) return { ok: false, error: "보낼 내용을 써 주세요." };
  if (body.length > CHAT_MAX) return { ok: false, error: `메시지는 ${CHAT_MAX}자까지 보낼 수 있어요.` };
  try {
    const { data, error } = await (await createAuthClient()).from("collab_messages").insert({ request_id: requestId, sender_id: user.id, body }).select(CHAT_COLS).single();
    if (error) {
      if (error.code === "42501") return { ok: false, error: "지금은 이 대화에 쓸 수 없어요. 수락이 취소됐거나 상대가 탈퇴했을 수 있어요." };
      console.error("[collab-chat] 메시지를 저장하지 못했습니다.", error.code);
      return { ok: false, error: UNAVAILABLE };
    }
    return { ok: true, message: data as ChatMessage };
  } catch {
    return { ok: false, error: UNAVAILABLE };
  }
}

// 채팅창을 보고 있으면 이 대화의 알림을 읽음으로 한다(상단 종 개수에서 빠진다). 내 알림만 바뀐다.
export async function markChatRead(requestId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !isConfirmed(user) || typeof requestId !== "string" || !UUID_RE.test(requestId)) return;
  try {
    const sb = await createAuthClient();
    const { data } = await sb.from("notifications").select("id").eq("href", `/collab/${requestId}/chat`).is("read_at", null);
    const ids = ((data ?? []) as { id: string }[]).map((n) => n.id);
    if (ids.length === 0) return;
    await sb.rpc("mark_notifications_read", { p_ids: ids });
    revalidatePath("/", "layout");
  } catch {
    // 읽음 표시만 못 했을 뿐이다. 알림 화면에서 다시 읽을 수 있다.
  }
}

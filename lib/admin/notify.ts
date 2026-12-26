// A6 알림 보내기의 칸 검사(화면·서버 공통, 화면 없이 시험 가능).
import { isLink } from "@/lib/admin/home";

export const AUDIENCE: Record<string, string> = { all: "전체 회원", work_recommenders: "작품을 추천한 회원", user: "특정 회원" };
export const NOTIFY_REASONS: Record<string, string> = {
  login_required: "로그인이 필요해요.",
  not_admin: "운영자만 쓸 수 있어요.",
  not_found: "알림을 찾지 못했어요.",
  bad_request: "이미 보낸 알림이거나 값이 맞지 않아요.",
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BAD = /[\u0001-\u001f\u007f<>]/;
const BAD_BODY = /[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/;

export type NotifyValue = { title: string; body: string; audience: string; audience_ref: string | null; link_url: string | null; scheduled_at: string | null };
// kst: 한국 시간 입력을 시각으로 바꾸는 함수(비면 null, 잘못되면 undefined)
export function parseNotification(get: (k: string) => string, kst: (v: string) => string | null | undefined): { value?: NotifyValue; error?: string; field?: string } {
  const title = get("title").trim();
  const body = get("body").trim();
  const audience = get("audience");
  if (title.length < 1 || title.length > 80 || BAD.test(title)) return { field: "title", error: "제목은 1~80자이고 < > 를 쓸 수 없어요." };
  if (body.length < 1 || body.length > 1000 || BAD_BODY.test(body)) return { field: "body", error: "내용은 1~1000자이고 < > 를 쓸 수 없어요." };
  if (!(audience in AUDIENCE)) return { field: "audience", error: "받는 사람을 골라 주세요." };
  let ref: string | null = null;
  if (audience !== "all") {
    ref = get("audience_ref").trim();
    if (!UUID.test(ref)) return { field: audience === "user" ? "audience_ref_user" : "audience_ref_work", error: audience === "user" ? "회원 번호(UUID)를 정확히 적어 주세요." : "작품을 골라 주세요." };
  }
  const link = get("link_url").trim();
  if (link && !isLink(link)) return { field: "link_url", error: "이동할 곳은 https://… 또는 /… 로 시작해야 해요. (// 나 공백은 안 돼요)" };
  const at = kst(get("scheduled_at"));
  if (at === undefined) return { field: "scheduled_at", error: "적어 둔 시각의 형식이 올바르지 않아요." };
  return { value: { title, body, audience, audience_ref: ref, link_url: link || null, scheduled_at: at } };
}

// 목록 상태: 보냄 / 시각 적어 둠(시각 전) / 적어 둔 시각 지남 / 보내기 전(시각 없음). 어느 것도 저절로 나가지 않는다(보내기를 눌러야 나감)
export function notifyStatus(r: { sent_at: string | null; scheduled_at: string | null }, now = new Date()): string {
  if (r.sent_at) return "보냄";
  if (!r.scheduled_at) return "보내기 전";
  return new Date(r.scheduled_at) > now ? "시각 적어 둠" : "적어 둔 시각 지남";
}

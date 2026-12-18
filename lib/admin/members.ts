// A5 회원·크레딧의 칸 검사와 처리 결과 안내(화면·서버 공통, 화면 없이 시험 가능).
export const REFUND_STATUS: Record<string, string> = { requested: "요청", approved: "승인", rejected: "거절", done: "처리 완료" };
// 환불 요청 상태는 요청 → 승인/거절 → (승인 뒤) 처리 완료로만 간다.
export const REFUND_NEXT: Record<string, string[]> = { requested: ["approved", "rejected"], approved: ["done", "rejected"], rejected: [], done: [] };
export const LEDGER_KIND: Record<string, string> = { pass_use: "이용권 사용", recommend: "추천", share_reward: "공유 보상", adjust: "운영자 조정" };

// SQL 함수(admin_*)가 돌려주는 실패 이유 → 한국어 안내
export const RPC_REASONS: Record<string, string> = {
  login_required: "로그인이 필요해요.",
  not_admin: "운영자만 쓸 수 있어요.",
  bad_request: "입력값이 규칙에 맞지 않아요. 양·이유·기간을 확인해 주세요.",
  not_found: "대상을 찾지 못했어요.",
  insufficient_credit: "회원의 크레딧이 모자라서 회수할 수 없어요.",
};
export const rpcMessage = (reason: string | undefined) => RPC_REASONS[reason ?? ""] ?? "처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BAD_REASON = /[\u0001-\u001f\u007f<>]/;
export type Get = (k: string) => string;

function userAndReason(get: Get): { user?: string; reason?: string; error?: string } {
  const user = get("user_id").trim();
  const reason = get("reason").trim();
  if (!UUID.test(user)) return { error: "회원을 고른 뒤에 처리해 주세요." };
  if (reason.length < 1 || reason.length > 200 || BAD_REASON.test(reason)) return { error: "이유는 필수이고 1~200자이며 < > 를 쓸 수 없어요." };
  return { user, reason };
}

// 크레딧 지급(+)·회수(−). 0은 안 되고 한 번에 ±100000까지.
export function parseAdjust(get: Get): { value?: { user: string; amount: number; reason: string }; error?: string } {
  const b = userAndReason(get);
  if (b.error) return { error: b.error };
  const amount = Number(get("amount").trim());
  if (!get("amount").trim() || !Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100000) return { error: "양은 0이 아닌 정수이고 한 번에 ±100000까지예요. (회수는 −로)" };
  return { value: { user: b.user!, amount, reason: b.reason! } };
}

export function parseGrantPass(get: Get, kstToIso: (v: string) => string | null | undefined): { value?: { user: string; count: number; expires: string | null; reason: string }; error?: string } {
  const b = userAndReason(get);
  if (b.error) return { error: b.error };
  const count = Number(get("count").trim());
  if (!Number.isInteger(count) || count < 1 || count > 100) return { error: "이용권 수는 1~100 사이 정수로 적어 주세요." };
  const exp = kstToIso(get("expires_at"));
  if (exp === undefined) return { error: "만료 시각 형식이 올바르지 않아요." };
  if (exp && new Date(exp).getTime() <= new Date().getTime()) return { error: "만료 시각은 지금보다 뒤여야 해요." };
  return { value: { user: b.user!, count, expires: exp, reason: b.reason! } };
}

export function parseRevokePass(get: Get): { value?: { user: string; count: number; reason: string }; error?: string } {
  const b = userAndReason(get);
  if (b.error) return { error: b.error };
  const count = Number(get("count").trim());
  if (!Number.isInteger(count) || count < 1 || count > 100) return { error: "회수할 이용권 수는 1~100 사이 정수로 적어 주세요." };
  return { value: { user: b.user!, count, reason: b.reason! } };
}

export const canRefundMove = (from: string, to: string) => (REFUND_NEXT[from] ?? []).includes(to);

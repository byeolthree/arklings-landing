"use server";

import { revalidatePath } from "next/cache";
import { audit, dbError, gate, kstToIso, str, UUID, type AdminState } from "@/lib/admin/gate";
import { canRefundMove, parseAdjust, parseGrantPass, parseRevokePass, REFUND_STATUS, rpcMessage } from "@/lib/admin/members";

// A5 회원·크레딧. 모든 동작이 맨 위에서 gate()로 로그인·이메일 확인·운영자 여부를 다시 확인한다.
// 지급·회수는 표를 직접 고치지 않고 SQL 함수(admin_*)로만 한다(함수가 운영 기록을 스스로 남긴다).
// 서버 전용 열쇠는 쓰지 않는다.
const done = (message: string): AdminState => {
  revalidatePath("/admin/members");
  return { ok: true, message };
};
type Rpc = { ok?: boolean; reason?: string; [k: string]: unknown };

export async function adjustCredit(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const r = parseAdjust((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const res = await g.sb.rpc("admin_adjust_credit", { p_user: r.value.user, p_amount: r.value.amount, p_reason: r.value.reason });
  if (res.error) return { message: dbError(res.error.message) };
  const j = res.data as Rpc;
  if (!j?.ok) return { message: rpcMessage(j?.reason) };
  return done(r.value.amount > 0 ? `크레딧 ${r.value.amount}을(를) 지급했어요.` : `크레딧 ${-r.value.amount}을(를) 회수했어요.`);
}

export async function grantPass(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const r = parseGrantPass((k) => str(fd, k), kstToIso);
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const res = await g.sb.rpc("admin_grant_pass", { p_user: r.value.user, p_count: r.value.count, p_expires_at: r.value.expires, p_reason: r.value.reason });
  if (res.error) return { message: dbError(res.error.message) };
  const j = res.data as Rpc;
  if (!j?.ok) return { message: rpcMessage(j?.reason) };
  return done(`이용권 ${r.value.count}장을 지급했어요.`);
}

export async function revokePass(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const r = parseRevokePass((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const res = await g.sb.rpc("admin_revoke_pass", { p_user: r.value.user, p_count: r.value.count, p_reason: r.value.reason });
  if (res.error) return { message: dbError(res.error.message) };
  const j = res.data as Rpc;
  if (!j?.ok) return { message: rpcMessage(j?.reason) };
  return done("이용권을 회수(만료 처리)했어요. 줄은 이력에 남아요.");
}

// 크리에이터 공인·풀기. 1차 창작(작품·회차·수요 소개 페이지 만들기)은 공인한 크리에이터만 할 수 있다(0060)
export async function setCreator(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const user = str(fd, "user_id");
  if (!UUID.test(user)) return { message: "회원 번호가 올바르지 않아요." };
  const on = str(fd, "on") === "1";
  const r = await g.sb.rpc("admin_set_creator", { p_user: user, p_on: on });
  if (r.error) return { message: dbError(r.error.message) };
  return done(on ? "크리에이터로 공인했어요." : "공인을 풀었어요.");
}

// 환불 요청 상태 바꾸기. 실제 환불(돈)은 이 화면이 하지 않는다. 처리 상태만 기록하고, 바뀌면 DB 트리거가 회원에게 앱 알림을 보낸다.
export async function setRefundStatus(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!UUID.test(id)) return { message: "요청 번호가 올바르지 않아요." };
  if (!(status in REFUND_STATUS) || status === "requested") return { message: "처리 상태가 올바르지 않아요." };
  const cur = await g.sb.from("refund_requests").select("status").eq("id", id).limit(1);
  const row = cur.data?.[0] as { status: string } | undefined;
  if (cur.error || !row) return { message: "환불 요청을 찾지 못했어요." };
  if (!canRefundMove(row.status, status)) return { message: `「${REFUND_STATUS[row.status]}」 상태에서는 「${REFUND_STATUS[status]}」으로 바꿀 수 없어요.` };
  const up = await g.sb.from("refund_requests").update({ status, handled_by: g.userId, handled_at: new Date().toISOString() }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "환불 요청을 찾지 못했어요." };
  await audit(g, "refund_requests", id, "process", { from: row.status, to: status });
  return done(`「${REFUND_STATUS[status]}」으로 바꿨어요.`);
}

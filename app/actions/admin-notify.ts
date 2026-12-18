"use server";

import { revalidatePath } from "next/cache";
import { audit, dbError, gate, kstToIso, str, UUID, type AdminState } from "@/lib/admin/gate";
import { NOTIFY_REASONS, parseNotification } from "@/lib/admin/notify";

// A6 알림 보내기. 모든 동작이 맨 위에서 gate()로 로그인·이메일 확인·운영자 여부를 다시 확인한다.
// 알림 줄 만들기·고치기·지우기(보내기 전만)는 운영자 본인 연결 + RLS, 실제 보내기는 SQL 함수 admin_send_notification만 한다.
// 서버 전용 열쇠는 쓰지 않는다. 예약 시각이 지나도 자동으로 나가지 않는다(운영자가 「보내기」를 눌러야 한다).
const done = (message: string): AdminState => {
  revalidatePath("/admin/notify");
  return { ok: true, message };
};
type Rpc = { ok?: boolean; reason?: string; sent_count?: number };

// 폼은 종류별 칸(작품 / 회원 번호)을 따로 두므로, 받는 사람 종류에 맞는 칸 하나를 audience_ref로 합쳐 읽는다.
const fieldGetter = (fd: FormData) => (k: string) => {
  if (k !== "audience_ref") return str(fd, k);
  const a = str(fd, "audience");
  return a === "work_recommenders" ? str(fd, "audience_ref_work") : a === "user" ? str(fd, "audience_ref_user") : "";
};

async function sendNow(g: { sb: Awaited<ReturnType<typeof import("@/lib/supabase/server").createAuthClient>> }, id: string): Promise<{ count?: number; error?: string }> {
  const res = await g.sb.rpc("admin_send_notification", { p_id: id });
  if (res.error) return { error: dbError(res.error.message) };
  const j = res.data as Rpc;
  if (!j?.ok) return { error: NOTIFY_REASONS[j?.reason ?? ""] ?? "보내지 못했어요." };
  return { count: j.sent_count ?? 0 };
}

// 만들기·고치기(보내기 전 줄만). send=1이면 만든 뒤 바로 보낸다.
export async function saveNotification(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const r = parseNotification(fieldGetter(fd), kstToIso);
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const now = str(fd, "send") === "1";
  if (now && r.value.scheduled_at) return { message: "바로 보내기와 예약은 함께 쓸 수 없어요. 예약 시각을 비워 주세요." };
  let savedId = id;
  if (id) {
    if (!UUID.test(id)) return { message: "알림 번호가 올바르지 않아요." };
    const up = await g.sb.from("app_notifications").update(r.value).eq("id", id).select("id");
    if (up.error) return { message: dbError(up.error.message) };
    if (!up.data?.length) return { message: "알림을 찾지 못했어요. 이미 보낸 알림은 고칠 수 없어요." };
  } else {
    const ins = await g.sb.from("app_notifications").insert({ ...r.value, created_by: g.userId }).select("id").single();
    if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
    savedId = String(ins.data.id);
  }
  await audit(g, "app_notifications", savedId, id ? "update" : "create", { title: r.value.title, audience: r.value.audience });
  if (now) {
    const s = await sendNow(g, savedId);
    if (s.error) return { message: `알림은 저장했지만 보내지는 못했어요. ${s.error}` };
    return done(`보냈어요. 받는 사람 ${s.count}명.`);
  }
  return done(r.value.scheduled_at ? "예약으로 저장했어요. 시각이 되면 목록에서 「보내기」를 눌러 주세요." : "저장했어요. 목록에서 「보내기」를 눌러야 나가요.");
}

export async function sendNotification(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "알림 번호가 올바르지 않아요." };
  const s = await sendNow(g, id);
  if (s.error) return { message: s.error };
  return done(`보냈어요. 받는 사람 ${s.count}명.`);
}

// 나에게 먼저 보내 보기: 같은 내용을 받는 사람만 내 계정으로 바꿔 바로 보낸다(보낸 기록이 하나 남는다).
export async function sendTestToMe(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const fields = new Map<string, string>([["audience", "user"], ["audience_ref", g.userId], ["scheduled_at", ""]]);
  const r = parseNotification((k) => fields.get(k) ?? str(fd, k), kstToIso);
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const ins = await g.sb.from("app_notifications").insert({ ...r.value, created_by: g.userId }).select("id").single();
  if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
  const id = String(ins.data.id);
  await audit(g, "app_notifications", id, "create", { title: r.value.title, audience: "user", test: true });
  const s = await sendNow(g, id);
  if (s.error) return { message: `저장은 했지만 보내지 못했어요. ${s.error}` };
  return done("나에게 보냈어요. 앱 알림 화면에서 확인해 보세요.");
}

// 보내기 전 알림만 지운다(보낸 알림은 기록이라 지울 수 없다).
export async function deleteNotification(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "알림 번호가 올바르지 않아요." };
  const del = await g.sb.from("app_notifications").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  if (!del.data?.length) return { message: "알림을 찾지 못했어요. 이미 보낸 알림은 지울 수 없어요." };
  await audit(g, "app_notifications", id, "delete", {});
  return done("지웠어요.");
}

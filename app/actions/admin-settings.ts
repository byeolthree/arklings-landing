"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sendTicketReply } from "@/lib/admin/ticket-reply-mail";
import { audit, dbError, gate, kstToIso, str, UUID, type AdminState } from "@/lib/admin/gate";
import { FLAG_KEYS, parseAnswer, parseFaq, parseLegal, parseProduct, parseShareReward, parseText } from "@/lib/admin/settings";

// A7 앱 설정·고객센터. 모든 동작이 맨 위에서 gate()로 로그인·이메일 확인·운영자 여부를 다시 확인한다.
// 서버 전용 열쇠는 쓰지 않는다(로그인한 운영자 본인 연결 + RLS).
const done = (message: string): AdminState => {
  revalidatePath("/admin/settings");
  return { ok: true, message };
};
const badId = (id: string) => (UUID.test(id) ? null : "번호가 올바르지 않아요.");

// 이용권 상품 ------------------------------------------------------------------------------------
export async function saveProduct(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const r = parseProduct((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  if (id) {
    const bad = badId(id);
    if (bad) return { message: bad };
    const up = await g.sb.from("pass_products").update(r.value).eq("id", id).select("id");
    if (up.error) return { message: dbError(up.error.message) };
    if (!up.data?.length) return { message: "상품을 찾지 못했어요." };
    await audit(g, "pass_products", id, "update", { ...r.value });
    return done("저장했어요.");
  }
  const ins = await g.sb.from("pass_products").insert(r.value).select("id").single();
  if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
  await audit(g, "pass_products", String(ins.data.id), "create", { ...r.value });
  return done("상품을 더했어요. 처음에는 숨김 상태예요. 「게시」를 눌러야 앱에 나와요.");
}

export async function setProductPublished(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const bad = badId(id);
  if (bad) return { message: bad };
  const on = str(fd, "publish") === "1";
  const up = await g.sb.from("pass_products").update({ is_published: on }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "상품을 찾지 못했어요." };
  await audit(g, "pass_products", id, on ? "publish" : "hide", { is_published: on });
  return done(on ? "게시했어요." : "숨겼어요. 앱에서 빠져요.");
}

export async function deleteProduct(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const bad = badId(id);
  if (bad) return { message: bad };
  const cur = await g.sb.from("pass_products").select("is_published, name").eq("id", id).limit(1);
  const row = cur.data?.[0] as { is_published: boolean; name: string } | undefined;
  if (cur.error || !row) return { message: "상품을 찾지 못했어요." };
  if (row.is_published) return { message: "먼저 숨기고 나서 지울 수 있어요." };
  const del = await g.sb.from("pass_products").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  await audit(g, "pass_products", id, "delete", { name: row.name });
  return done("지웠어요.");
}

// 고정 문구 --------------------------------------------------------------------------------------
export async function saveText(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const r = parseText((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const up = await g.sb.from("app_texts").upsert({ ...r.value, updated_by: g.userId }, { onConflict: "key" }).select("key");
  if (up.error) return { message: dbError(up.error.message) };
  await audit(g, "app_texts", r.value.key, "update", { body: r.value.body });
  return done("저장했어요.");
}

// 약관: 새 버전 줄만 더한다(고치기·지우기 없음) -----------------------------------------------------
export async function addLegalVersion(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const r = parseLegal((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const eff = kstToIso(str(fd, "effective_at"));
  if (eff === undefined) return { message: "시행일 형식이 올바르지 않아요." };
  const last = await g.sb.from("legal_docs").select("version").eq("kind", r.value.kind).order("version", { ascending: false }).limit(1);
  if (last.error) return { message: dbError(last.error.message) };
  const version = ((last.data?.[0] as { version: number } | undefined)?.version ?? 0) + 1;
  const ins = await g.sb.from("legal_docs").insert({ ...r.value, version, effective_at: eff ?? new Date().toISOString(), created_by: g.userId }).select("id").single();
  if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
  await audit(g, "legal_docs", String(ins.data.id), "create", { kind: r.value.kind, version });
  return done(`새 버전 ${version}을(를) 더했어요. 시행일이 지나면 이 버전이 지금 약관이 돼요.`);
}

// 고객 문의 답변. 문의가 「답변」 상태로 바뀌는 순간 DB 트리거가 회원에게 앱 알림을 보낸다. 메일은 보내지 않는다.
export async function answerTicket(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const bad = badId(id);
  if (bad) return { message: bad };
  const r = parseAnswer((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const up = await g.sb.from("support_tickets").update({ status: "answered", answer: r.value, answered_by: g.userId, answered_at: new Date().toISOString() }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "문의를 찾지 못했어요." };
  await audit(g, "support_tickets", id, "reply", {});
  // 답변 받을 이메일은 서버에서만 읽는다(화면으로 보내지 않는다). 메일은 응답 뒤에 보내며 실패해도 저장은 그대로다.
  const answer = r.value;
  const t = await g.sb.from("support_tickets").select("title, reply_email").eq("id", id).maybeSingle();
  const row = t.data as { title: string; reply_email: string | null } | null;
  const hasMail = !!row?.reply_email;
  if (row && hasMail) after(() => sendTicketReply(row.reply_email, row.title, answer).then(() => undefined));
  return done(hasMail ? "답변을 저장했어요. 회원에게는 앱 알림이 가고, 남긴 이메일로도 메일을 보냅니다." : "답변을 저장했어요. 회원에게는 앱 알림이 가요.");
}

// 자주 묻는 질문 --------------------------------------------------------------------------------
export async function saveFaq(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const r = parseFaq((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  if (id) {
    const bad = badId(id);
    if (bad) return { message: bad };
    const up = await g.sb.from("faq_items").update(r.value).eq("id", id).select("id");
    if (up.error) return { message: dbError(up.error.message) };
    if (!up.data?.length) return { message: "질문을 찾지 못했어요." };
    await audit(g, "faq_items", id, "update", { question: r.value.question });
    return done("저장했어요.");
  }
  const ins = await g.sb.from("faq_items").insert(r.value).select("id").single();
  if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
  await audit(g, "faq_items", String(ins.data.id), "create", { question: r.value.question });
  return done("질문을 더했어요. 처음에는 숨김 상태예요. 「게시」를 눌러야 앱에 나와요.");
}

export async function setFaqPublished(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const bad = badId(id);
  if (bad) return { message: bad };
  const on = str(fd, "publish") === "1";
  const up = await g.sb.from("faq_items").update({ is_published: on }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "질문을 찾지 못했어요." };
  await audit(g, "faq_items", id, on ? "publish" : "hide", { is_published: on });
  return done(on ? "게시했어요." : "숨겼어요.");
}

export async function deleteFaq(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const bad = badId(id);
  if (bad) return { message: bad };
  const cur = await g.sb.from("faq_items").select("is_published").eq("id", id).limit(1);
  const row = cur.data?.[0] as { is_published: boolean } | undefined;
  if (cur.error || !row) return { message: "질문을 찾지 못했어요." };
  if (row.is_published) return { message: "먼저 숨기고 나서 지울 수 있어요." };
  const del = await g.sb.from("faq_items").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  await audit(g, "faq_items", id, "delete", {});
  return done("지웠어요.");
}

// 앱 동작 스위치 ---------------------------------------------------------------------------------
export async function setFlag(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const key = str(fd, "key");
  if (!FLAG_KEYS.includes(key)) return { message: "알 수 없는 스위치예요." };
  const on = str(fd, "enabled") === "1";
  const up = await g.sb.from("app_flags").upsert({ key, enabled: on, updated_by: g.userId }, { onConflict: "key" }).select("key");
  if (up.error) return { message: dbError(up.error.message) };
  await audit(g, "app_flags", key, "update", { enabled: on });
  return done(on ? "켰어요." : "껐어요.");
}

// 공유 보상 두 값(share_reward_credits, share_reward_daily_cap). DB 함수 admin_set_share_reward(0053)가 이 두 키만 한 번에 고친다.
// 금액은 코드에 정해 두지 않고 운영자가 화면에서 적는다.
export async function saveShareReward(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const r = parseShareReward((k) => str(fd, k));
  if (!r.value) return { message: "입력을 확인해 주세요.", errors: r.errors as Record<string, string> };
  const rpc = await g.sb.rpc("admin_set_share_reward", { p_credits: r.value.credits, p_daily_cap: r.value.daily_cap });
  if (rpc.error) {
    const m = rpc.error.message.toLowerCase();
    if (m.includes("could not find the function") || m.includes("schema cache")) return { message: "공유 보상 저장 기능이 아직 없어요. 0053 SQL이 서울 DB에 실행됐는지 확인해 주세요." };
    return { message: dbError(rpc.error.message) };
  }
  await audit(g, "app_settings", "share_reward", "update", { share_reward_credits: r.value.credits, share_reward_daily_cap: r.value.daily_cap });
  return done("저장했어요.");
}

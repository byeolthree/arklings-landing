"use server";

import { revalidatePath } from "next/cache";
import { audit, dbError, gate, intOr, str, UUID, type AdminState } from "@/lib/admin/gate";
import { parseFaction, REPORT_STATUS } from "@/lib/admin/kingdom";
import { KINGDOM_MEDIA_BUCKET, mediaObjectName } from "@/lib/story-files";

// A4 킹덤 관리. 모든 동작이 맨 위에서 gate()로 로그인·이메일 확인·운영자 여부를 다시 확인한다.
// 서버 전용 열쇠는 쓰지 않는다(로그인한 운영자 본인 연결 + RLS).
const done = (message: string): AdminState => {
  revalidatePath("/admin/kingdom");
  revalidatePath("/kingdom");
  return { ok: true, message };
};

export async function setPostHidden(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "글 번호가 올바르지 않아요." };
  const hide = str(fd, "hide") === "1";
  const up = await g.sb.from("kingdom_posts").update({ hidden_at: hide ? new Date().toISOString() : null }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "글을 찾지 못했어요." };
  await audit(g, "kingdom_posts", id, hide ? "hide" : "update", { hidden: hide });
  return done(hide ? "숨겼어요. 앱·웹 킹덤에서 빠져요." : "다시 보이게 했어요.");
}

// 숨긴 글만 지운다. 줄을 지우기 전에 파일 경로를 읽고, 지운 뒤 보관함의 그림도 지운다(운영자 삭제 규칙은 0052).
export async function deletePostAdmin(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "글 번호가 올바르지 않아요." };
  const cur = await g.sb.from("kingdom_posts").select("hidden_at").eq("id", id).limit(1);
  const row = cur.data?.[0] as { hidden_at: string | null } | undefined;
  if (cur.error || !row) return { message: "글을 찾지 못했어요." };
  if (!row.hidden_at) return { message: "먼저 숨기고 나서 지울 수 있어요." };
  const media = await g.sb.from("kingdom_post_media").select("file_path, kind").eq("post_id", id);
  const names = ((media.data ?? []) as { file_path: string | null; kind: string }[]).filter((m) => m.kind === "image" && m.file_path).flatMap((m) => [mediaObjectName(m.file_path!, "full"), mediaObjectName(m.file_path!, "thumb")]);
  const del = await g.sb.from("kingdom_posts").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  if (!del.data?.length) return { message: "글을 찾지 못했어요." };
  let gone = 0;
  if (names.length) {
    const res = await g.sb.storage.from(KINGDOM_MEDIA_BUCKET).remove(names);
    gone = res.error ? 0 : (res.data ?? []).length;
  }
  await audit(g, "kingdom_posts", id, "delete", { files: names.length, files_removed: gone });
  const note = names.length && gone < names.length ? ` 그림 파일 ${names.length - gone}개는 보관함에 남았어요(0052 SQL이 실행됐는지 확인해 주세요).` : "";
  return done(`글을 지웠어요.${note}`);
}

export async function setReportStatus(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!UUID.test(id)) return { message: "신고 번호가 올바르지 않아요." };
  if (!(status in REPORT_STATUS)) return { message: "처리 상태가 올바르지 않아요." };
  const open = status === "open";
  const up = await g.sb.from("kingdom_reports").update({ status, handled_by: open ? null : g.userId, handled_at: open ? null : new Date().toISOString() }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "신고를 찾지 못했어요." };
  await audit(g, "kingdom_reports", id, "process", { status });
  return done(`「${REPORT_STATUS[status]}」으로 바꿨어요.`);
}

// 진영전 점수 저장: 같은 주·같은 나라 줄이 있으면 고친다.
export async function saveFaction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const r = parseFaction((k) => str(fd, k));
  if (!r.value) return { message: r.error ?? "입력을 확인해 주세요." };
  const up = await g.sb.from("faction_weeks").upsert(r.value, { onConflict: "week_start,nation_id" }).select("id").single();
  if (up.error || !up.data) return { message: dbError(up.error?.message ?? "") };
  await audit(g, "faction_weeks", String(up.data.id), "update", { ...r.value });
  return done("저장했어요.");
}

export async function deleteFaction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "줄 번호가 올바르지 않아요." };
  const del = await g.sb.from("faction_weeks").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  if (!del.data?.length) return { message: "줄을 찾지 못했어요." };
  await audit(g, "faction_weeks", id, "delete", {});
  return done("지웠어요.");
}

// 많이 이야기하는 스토리 고정(story_pins, kind=popular)
export async function addPin(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const work = str(fd, "work_id");
  if (!UUID.test(work)) return { message: "작품을 골라 주세요." };
  const last = await g.sb.from("story_pins").select("sort_order").eq("kind", "popular").order("sort_order", { ascending: false }).limit(1);
  if (last.error) return { message: dbError(last.error.message) };
  const order = ((last.data?.[0] as { sort_order: number } | undefined)?.sort_order ?? 0) + 1;
  const ins = await g.sb.from("story_pins").insert({ kind: "popular", work_id: work, sort_order: order }).select("id").single();
  if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
  await audit(g, "story_pins", String(ins.data.id), "create", { kind: "popular", work_id: work });
  return done("고정했어요.");
}

export async function setPinOrder(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  const order = intOr(fd, "sort_order", NaN);
  if (!UUID.test(id)) return { message: "고정 번호가 올바르지 않아요." };
  if (!Number.isInteger(order) || order < 0 || order > 9999) return { message: "순서는 0~9999 사이 정수로 적어 주세요." };
  const up = await g.sb.from("story_pins").update({ sort_order: order }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "고정 줄을 찾지 못했어요." };
  await audit(g, "story_pins", id, "update", { sort_order: order });
  return done("순서를 저장했어요.");
}

export async function removePin(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "고정 번호가 올바르지 않아요." };
  const del = await g.sb.from("story_pins").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  if (!del.data?.length) return { message: "고정 줄을 찾지 못했어요." };
  await audit(g, "story_pins", id, "delete", {});
  return done("고정을 풀었어요.");
}

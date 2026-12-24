"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, isConfirmed, CONFIRM_FIRST_MESSAGE } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { checkParagraphs, koreanDbError, parseEpisode, parseWork, splitParagraphs, type Errors } from "@/lib/stories-admin";
import { isUuid } from "@/lib/stories";
import { audit } from "@/lib/admin/gate";

// 운영자 「작품·회차 올리기」 서버 동작. 모든 동작이 맨 위에서 로그인·이메일 확인·운영자 여부를 다시 확인하고,
// 로그인한 본인 연결(createAuthClient)로 실행해 DB 규칙(RLS: 운영자만 쓰기)이 한 번 더 막는다. 서버 전용 열쇠는 쓰지 않는다.
export type AdminState = { ok?: boolean; message?: string; errors?: Errors; values?: Record<string, string> };

type Gate = { sb: Awaited<ReturnType<typeof createAuthClient>>; userId: string } | { error: string };
async function gate(): Promise<Gate> {
  const user = await getCurrentUser();
  if (!user) return { error: "로그인이 필요해요." };
  if (!isConfirmed(user)) return { error: CONFIRM_FIRST_MESSAGE };
  const sb = await createAuthClient();
  const { data, error } = await sb.rpc("app_is_admin");
  if (error || data !== true) return { error: "운영자만 쓸 수 있어요." };
  return { sb, userId: user.id };
}
const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
const raw = (fd: FormData) => Object.fromEntries(Array.from(fd.entries()).filter(([, v]) => typeof v === "string")) as Record<string, string>;

async function saveNations(sb: Extract<Gate, { sb: unknown }>["sb"], workId: string, fd: FormData) {
  const want = fd.getAll("nation_id").map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0);
  const cur = await sb.from("story_work_nations").select("nation_id").eq("work_id", workId);
  if (cur.error) return cur.error.message;
  const have = new Set((cur.data ?? []).map((r) => r.nation_id as number));
  const add = want.filter((n) => !have.has(n));
  const drop = Array.from(have).filter((n) => !want.includes(n));
  if (add.length) {
    const r = await sb.from("story_work_nations").insert(add.map((nation_id) => ({ work_id: workId, nation_id })));
    if (r.error) return r.error.message;
  }
  if (drop.length) {
    const r = await sb.from("story_work_nations").delete().eq("work_id", workId).in("nation_id", drop); // 소속 나라 연결 해제(작품·회차·문단 삭제 아님)
    if (r.error) return r.error.message;
  }
  return null;
}

export async function createWork(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error, values: raw(fd) };
  const parsed = parseWork(fd);
  if (!parsed.value) return { errors: parsed.errors, values: raw(fd) };
  // is_published·first_published_at은 보내지 않는다(처음 공개 시각은 DB 트리거가 정한다)
  const ins = await g.sb.from("story_works").insert({ ...parsed.value, author_id: (await getCurrentUser())!.id }).select("id").single();
  if (ins.error || !ins.data) return { message: koreanDbError(ins.error?.message ?? ""), values: raw(fd) };
  const nErr = await saveNations(g.sb, ins.data.id, fd);
  await audit(g, "story_works", ins.data.id, "create", { title: parsed.value.title });
  revalidatePath("/admin/stories");
  if (nErr) return { message: `작품은 저장됐지만 소속 나라 저장에 실패했어요. ${koreanDbError(nErr)}`, values: raw(fd) };
  redirect(`/admin/stories/${ins.data.id}`);
}

export async function updateWork(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error, values: raw(fd) };
  const id = str(fd, "id");
  if (!isUuid(id)) return { message: "작품 번호가 올바르지 않아요.", values: raw(fd) };
  const parsed = parseWork(fd);
  if (!parsed.value) return { errors: parsed.errors, values: raw(fd) };
  const up = await g.sb.from("story_works").update(parsed.value).eq("id", id).select("id");
  if (up.error) return { message: koreanDbError(up.error.message), values: raw(fd) };
  if (!up.data?.length) return { message: "고칠 작품을 찾지 못했어요.", values: raw(fd) };
  const nErr = await saveNations(g.sb, id, fd);
  if (nErr) return { message: koreanDbError(nErr), values: raw(fd) };
  await audit(g, "story_works", id, "update", { title: parsed.value.title });
  revalidatePath("/admin/stories");
  revalidatePath(`/admin/stories/${id}`);
  return { ok: true, message: "작품을 저장했어요." };
}

export async function setWorkPublished(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!isUuid(id)) return { message: "작품 번호가 올바르지 않아요." };
  const on = str(fd, "publish") === "1";
  const up = await g.sb.from("story_works").update({ is_published: on }).eq("id", id).select("id");
  if (up.error) return { message: koreanDbError(up.error.message) };
  if (!up.data?.length) return { message: "작품을 찾지 못했어요." };
  await audit(g, "story_works", id, "publish", { is_published: on });
  revalidatePath("/admin/stories");
  revalidatePath(`/admin/stories/${id}`);
  revalidatePath("/stories");
  return { ok: true, message: on ? "공개했어요." : "공개를 껐어요." };
}

export async function saveEpisode(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error, values: raw(fd) };
  const workId = str(fd, "work_id");
  const epId = str(fd, "episode_id");
  if (!isUuid(workId) || (epId && !isUuid(epId))) return { message: "번호가 올바르지 않아요.", values: raw(fd) };
  const parsed = parseEpisode(fd);
  if (!parsed.value) return { errors: parsed.errors, values: raw(fd) };
  // paragraph_count·published_at은 DB가 채우므로 보내지 않는다
  const res = epId
    ? await g.sb.from("story_episodes").update(parsed.value).eq("id", epId).eq("work_id", workId).select("id")
    : await g.sb.from("story_episodes").insert({ ...parsed.value, work_id: workId }).select("id");
  if (res.error) return { message: koreanDbError(res.error.message), values: raw(fd) };
  if (!res.data?.length) return { message: "회차를 찾지 못했어요.", values: raw(fd) };
  revalidatePath(`/admin/stories/${workId}`);
  return { ok: true, message: epId ? "회차를 저장했어요." : `${parsed.value.episode_no}화를 만들었어요.` };
}

export async function setEpisodePublished(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "episode_id");
  const workId = str(fd, "work_id");
  if (!isUuid(id) || !isUuid(workId)) return { message: "번호가 올바르지 않아요." };
  const on = str(fd, "publish") === "1";
  const up = await g.sb.from("story_episodes").update({ is_published: on }).eq("id", id).eq("work_id", workId).select("id");
  if (up.error) return { message: koreanDbError(up.error.message) };
  if (!up.data?.length) return { message: "회차를 찾지 못했어요." };
  revalidatePath(`/admin/stories/${workId}`);
  return { ok: true, message: on ? "회차를 공개했어요." : "회차 공개를 껐어요." };
}

// 붙여 넣은 글을 문단으로 나눠 1번부터 저장한다(있는 번호는 고치고 없는 번호는 더한다).
// 문단을 줄이는 것(지우기)은 이번 범위가 아니라서, 지금 있는 문단보다 적으면 막는다.
export async function saveParagraphs(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error, values: raw(fd) };
  const epId = str(fd, "episode_id");
  const workId = str(fd, "work_id");
  if (!isUuid(epId) || !isUuid(workId)) return { message: "번호가 올바르지 않아요.", values: raw(fd) };
  const list = splitParagraphs(str(fd, "body"));
  const bad = checkParagraphs(list);
  if (bad) return { errors: { body: bad }, values: raw(fd) };
  const cur = await g.sb.from("story_paragraphs").select("paragraph_no").eq("episode_id", epId);
  if (cur.error) return { message: koreanDbError(cur.error.message), values: raw(fd) };
  if ((cur.data?.length ?? 0) > list.length) {
    return { errors: { body: `지금 저장된 문단은 ${cur.data?.length}개예요. 문단을 줄이는 기능은 아직 없어서 ${cur.data?.length}개 이상 적어 주세요.` }, values: raw(fd) };
  }
  const rows = list.map((body, i) => ({ episode_id: epId, paragraph_no: i + 1, body }));
  const up = await g.sb.from("story_paragraphs").upsert(rows, { onConflict: "episode_id,paragraph_no" });
  if (up.error) return { message: koreanDbError(up.error.message), values: raw(fd) };
  revalidatePath(`/admin/stories/${workId}`);
  return { ok: true, message: `문단 ${list.length}개를 저장했어요.` };
}

// 창작자가 처음 여는 작품의 확인: 열거나, 이유를 적어 돌려보낸다. 한 번 열면 그 뒤의 회차 공개와 배포는 창작자가 한다(0060)
export async function reviewWork(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!isUuid(id)) return { message: "작품 번호가 올바르지 않아요." };
  const open = str(fd, "do") === "open";
  const note = str(fd, "note").replace(/\r\n/g, "\n").trim();
  if (!open && (!note || note.length > 500)) return { message: "돌려보내는 이유를 500자 안으로 적어 주세요. 창작자가 읽고 고쳐요." };
  const up = await g.sb.from("story_works").update(open ? { is_published: true } : { review_requested_at: null, review_note: note }).eq("id", id).not("review_requested_at", "is", null).select("id");
  if (up.error) return { message: koreanDbError(up.error.message) };
  if (!up.data?.length) return { message: "이미 처리했거나 창작자가 신청을 거뒀어요. 화면을 새로 열어 주세요." };
  await audit(g, "story_works", id, open ? "publish" : "update", open ? { is_published: true, first_open: true } : { returned: true });
  revalidatePath("/admin", "layout");
  revalidatePath("/stories");
  return { ok: true, message: open ? "작품을 열었어요." : "이유를 전했어요." };
}

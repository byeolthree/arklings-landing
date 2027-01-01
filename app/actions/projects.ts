"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getCurrentUser, isConfirmed, CONFIRM_FIRST_MESSAGE } from "@/lib/auth";
import { checkText, COMMENT_MAX, isMediaPath, isRecordId, MEDIA_MAX_BYTES, mediaExt, NOTE_MAX, PROJECT_MEDIA_BUCKET } from "@/lib/project-rules";
import { projectMediaUrl } from "@/lib/projects";
import { isUuid } from "@/lib/stories";
import { createAuthClient } from "@/lib/supabase/server";

// 「프로젝트」의 글·저장·댓글·알림 신청. 모든 동작이 맨 위에서 로그인과 이메일 확인을 다시 하고, 로그인한 본인 연결로 실행한다.
// 내 기록인지, 저장·댓글을 달 수 있는 기록인지의 최종 판단은 DB(0065의 접근 규칙)가 한다. 서버 전용 열쇠는 쓰지 않는다.
type Fail = { ok: false; message: string };
export type Done = { ok: true } | Fail;

const no = (message: string): Fail => ({ ok: false, message });
const BAD = "기록을 찾을 수 없어요. 화면을 새로 열어 주세요.";

async function gate() {
  const user = await getCurrentUser();
  if (!user) return { error: no("로그인이 풀렸어요. 다시 로그인해 주세요.") } as const;
  if (!isConfirmed(user)) return { error: no(CONFIRM_FIRST_MESSAGE) } as const;
  return { error: null, user, sb: await createAuthClient() } as const;
}

// 이미지·영상을 브라우저가 보관함에 바로 올릴 1회용 자리를 만든다(영상은 서버 요청 크기 한도 4.5MB를 넘기 때문).
export async function prepareProjectMedia(type: string, size: number): Promise<{ ok: true; path: string; token: string } | Fail> {
  const g = await gate();
  if (g.error) return g.error;
  const ext = mediaExt(type);
  if (!ext) return no("이미지나 MP4·WEBM·MOV 영상만 붙일 수 있어요.");
  if (!(size > 0 && size <= MEDIA_MAX_BYTES)) return no("파일은 30MB까지 붙일 수 있어요.");
  const path = `${randomUUID()}.${ext}`;
  const { data, error } = await g.sb.storage.from(PROJECT_MEDIA_BUCKET).createSignedUploadUrl(path);
  return error || !data ? no("파일을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.") : { ok: true, path, token: data.token };
}

// 내 기록에 특이사항·성과를 적는다. path는 붙일 파일(그대로 두면 지금 파일 이름, 없으면 null)
export async function saveProjectNote(recordId: string, raw: string, path: string | null): Promise<{ ok: true; url: string | null } | Fail> {
  const g = await gate();
  if (g.error) return g.error;
  const { sb, user } = g;
  if (!isRecordId(recordId) || (path !== null && !isMediaPath(path))) return no(BAD);
  const c = checkText(raw, NOTE_MAX);
  if (!c.ok) return no(c.message);

  const bucket = sb.storage.from(PROJECT_MEDIA_BUCKET);
  const before = await sb.from("project_notes").select("media_path").eq("record_id", recordId).eq("owner_id", user.id).maybeSingle();
  if (before.error) return no("글을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  const old = (before.data?.media_path ?? null) as string | null;
  if (path && path !== old) {
    // 보관함의 읽기 규칙이 본인이 올린 파일만 보여 주므로, 목록에 있으면 내가 끝까지 올린 파일이다
    const mine = await bucket.list("", { search: path, limit: 1 });
    if (!mine.data?.some((f) => f.name === path)) return no("파일이 다 올라가지 않았어요. 다시 골라 주세요.");
  }
  const write = before.data
    ? await sb.from("project_notes").update({ body: c.text, media_path: path }).eq("record_id", recordId).eq("owner_id", user.id).select("record_id")
    : await sb.from("project_notes").insert({ record_id: recordId, body: c.text, media_path: path }).select("record_id");
  if (write.error || !write.data?.length) {
    if (path && path !== old) await bucket.remove([path]);
    return no("글을 올리지 못했어요. 내 기록인지 확인하고 다시 시도해 주세요.");
  }
  if (old && old !== path) await bucket.remove([old]);
  revalidatePath("/projects");
  return { ok: true, url: path ? projectMediaUrl(path) : null };
}

export async function setProjectSave(recordId: string, on: boolean): Promise<Done> {
  const g = await gate();
  if (g.error) return g.error;
  if (!isRecordId(recordId)) return no(BAD);
  const r = on
    ? await g.sb.from("project_saves").insert({ record_id: recordId })
    : await g.sb.from("project_saves").delete().eq("record_id", recordId).eq("user_id", g.user.id);
  return r.error && r.error.code !== "23505" ? no("저장을 바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.") : { ok: true };
}

export async function setProjectFollow(groupId: string, on: boolean): Promise<Done> {
  const g = await gate();
  if (g.error) return g.error;
  if (!isUuid(groupId)) return no(BAD);
  const r = await g.sb.rpc("project_follow", { p_group: groupId, p_on: on });
  return r.error ? no("알림 신청을 바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.") : { ok: true };
}

export async function addProjectComment(recordId: string, raw: string): Promise<{ ok: true; id: string } | Fail> {
  const g = await gate();
  if (g.error) return g.error;
  if (!isRecordId(recordId)) return no(BAD);
  const c = checkText(raw, COMMENT_MAX);
  if (!c.ok) return no(c.message);
  const r = await g.sb.from("project_comments").insert({ record_id: recordId, body: c.text }).select("id").single();
  return r.error ? no("댓글을 남기지 못했어요. 잠시 뒤 다시 시도해 주세요.") : { ok: true, id: r.data.id as string };
}

export async function deleteProjectComment(id: string): Promise<Done> {
  const g = await gate();
  if (g.error) return g.error;
  if (!isUuid(id)) return no(BAD);
  const r = await g.sb.from("project_comments").delete().eq("id", id).eq("author_id", g.user.id).select("id");
  return r.error || !r.data?.length ? no("댓글을 지우지 못했어요.") : { ok: true };
}

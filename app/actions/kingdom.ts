"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, isConfirmed, CONFIRM_FIRST_MESSAGE } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/stories";
import { isWebp, KINGDOM_MEDIA_BUCKET, MAX_IMAGE_BYTES, mediaObjectName } from "@/lib/story-files";
import { parseYoutubeId } from "@/lib/youtube-id";

// 킹덤 글쓰기·좋아요·댓글. 모든 동작이 맨 위에서 로그인과 이메일 확인을 다시 하고, 로그인한 본인 연결(createAuthClient)로 실행한다.
// 규칙의 최종 판단은 DB(0041: 프로듀서 프로필 필요, 글 2000자, 그림·영상 합계 4개, 작품 태그 3개, 댓글 500자)가 한다. 서버 전용 열쇠는 쓰지 않는다.
export type WriteState = { message?: string };
export type ActionResult = { ok: boolean; message?: string };

const DB_MSG: [string, string][] = [
  ["producer_profile_required", "먼저 프로듀서 프로필을 만들어 주세요."],
  ["work_tag_limit_reached", "스토리 태그는 세 개까지 붙일 수 있어요."],
  ["row-level security", "이 동작을 할 권한이 없어요. 프로듀서 프로필이 있는지 확인해 주세요."],
];
const koreanError = (m: string, fallback: string) => DB_MSG.find(([k]) => m.includes(k))?.[1] ?? fallback;

async function gate() {
  const user = await getCurrentUser();
  if (!user) return { error: "로그인이 필요해요." } as const;
  if (!isConfirmed(user)) return { error: CONFIRM_FIRST_MESSAGE } as const;
  return { user, sb: await createAuthClient() } as const;
}

const BAD_TEXT = /[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/;
async function webp(f: FormDataEntryValue | null): Promise<Uint8Array | null> {
  if (!(f instanceof File) || f.size === 0 || f.size > MAX_IMAGE_BYTES) return null;
  const b = new Uint8Array(await f.arrayBuffer());
  return isWebp(b) ? b : null;
}

export async function createPost(_p: WriteState, fd: FormData): Promise<WriteState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const { user, sb } = g;

  const kind = fd.get("kind") === "meme" ? "meme" : "post";
  const body = String(fd.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  if (body.length < 1) return { message: "글 내용을 적어 주세요." };
  if (body.length > 2000) return { message: "글은 2000자까지 쓸 수 있어요." };
  if (BAD_TEXT.test(body)) return { message: "< > 기호와 보이지 않는 제어 문자는 쓸 수 없어요." };

  const ytRaw = String(fd.get("youtube") ?? "").trim();
  const ytId = ytRaw ? parseYoutubeId(ytRaw) : null;
  if (ytRaw && !ytId) return { message: "유튜브 링크가 맞지 않아요. 주소를 다시 확인해 주세요." };

  const images: { full: Uint8Array; thumb: Uint8Array }[] = [];
  for (let i = 0; i < 4; i++) {
    const fullEntry = fd.get(`full_${i}`);
    if (!(fullEntry instanceof File) || fullEntry.size === 0) continue;
    const full = await webp(fullEntry);
    const thumb = await webp(fd.get(`thumb_${i}`));
    if (!full || !thumb) return { message: "그림이 맞지 않아요. 1MB 이하로 줄인 그림만 올릴 수 있어요." };
    images.push({ full, thumb });
  }
  if (images.length + (ytId ? 1 : 0) > 4) return { message: "그림과 영상은 합쳐서 네 개까지 올릴 수 있어요." };

  const workIds = Array.from(new Set(fd.getAll("works").map(String))).filter(isUuid);
  if (workIds.length > 3) return { message: "스토리 태그는 세 개까지 붙일 수 있어요." };

  const ins = await sb.from("kingdom_posts").insert({ author_id: user.id, kind, body }).select("id").limit(1);
  const postId = (ins.data?.[0] as { id: string } | undefined)?.id;
  if (ins.error || !postId) return { message: koreanError(ins.error?.message ?? "", "글을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.") };

  const bucket = sb.storage.from(KINGDOM_MEDIA_BUCKET);
  const uploaded: string[] = [];
  const undo = async (msg: string): Promise<WriteState> => {
    if (uploaded.length) await bucket.remove(uploaded);
    await sb.from("kingdom_posts").delete().eq("id", postId); // 그림·태그 줄은 글과 함께 지워진다
    return { message: msg };
  };

  const mediaRows: Record<string, unknown>[] = [];
  let pos = 0;
  for (const im of images) {
    const file = `${randomUUID()}.webp`;
    const a = await bucket.upload(mediaObjectName(file, "full"), im.full, { contentType: "image/webp", upsert: false });
    if (a.error) return undo("그림을 올리지 못했어요. 저장소 설정이 끝났는지 확인해 주세요.");
    uploaded.push(mediaObjectName(file, "full"));
    const b = await bucket.upload(mediaObjectName(file, "thumb"), im.thumb, { contentType: "image/webp", upsert: false });
    if (b.error) return undo("그림을 올리지 못했어요. 다시 시도해 주세요.");
    uploaded.push(mediaObjectName(file, "thumb"));
    mediaRows.push({ post_id: postId, position: pos++, kind: "image", file_path: file, file_bytes: im.full.length });
  }
  if (ytId) mediaRows.push({ post_id: postId, position: pos++, kind: "video", youtube_id: ytId });
  if (mediaRows.length) {
    const r = await sb.from("kingdom_post_media").insert(mediaRows);
    if (r.error) return undo("그림·영상을 붙이지 못했어요. 다시 시도해 주세요.");
  }
  if (workIds.length) {
    const r = await sb.from("kingdom_post_works").insert(workIds.map((w) => ({ post_id: postId, work_id: w })));
    if (r.error) return undo(koreanError(r.error.message, "스토리 태그를 붙이지 못했어요."));
  }
  revalidatePath("/kingdom");
  revalidatePath("/producers");
  redirect("/kingdom");
}

export async function deletePost(postId: string): Promise<ActionResult> {
  const g = await gate();
  if ("error" in g) return { ok: false, message: g.error };
  if (!isUuid(postId)) return { ok: false, message: "글 번호가 맞지 않아요." };
  const { user, sb } = g;
  const media = await sb.from("kingdom_post_media").select("file_path, kind").eq("post_id", postId);
  const del = await sb.from("kingdom_posts").delete().eq("id", postId).eq("author_id", user.id).select("id");
  if (del.error || !del.data?.length) return { ok: false, message: "글을 지우지 못했어요. 내 글인지 확인해 주세요." };
  const files = ((media.data ?? []) as { file_path: string | null; kind: string }[]).filter((m) => m.kind === "image" && m.file_path).flatMap((m) => [mediaObjectName(m.file_path!, "full"), mediaObjectName(m.file_path!, "thumb")]);
  if (files.length) await sb.storage.from(KINGDOM_MEDIA_BUCKET).remove(files);
  revalidatePath("/kingdom");
  revalidatePath("/producers");
  return { ok: true };
}

export async function toggleLike(postId: string, like: boolean): Promise<ActionResult> {
  const g = await gate();
  if ("error" in g) return { ok: false, message: g.error };
  if (!isUuid(postId)) return { ok: false, message: "글 번호가 맞지 않아요." };
  const { user, sb } = g;
  const r = like
    ? await sb.from("kingdom_likes").insert({ post_id: postId, user_id: user.id })
    : await sb.from("kingdom_likes").delete().eq("post_id", postId).eq("user_id", user.id);
  if (r.error && !r.error.message.includes("duplicate")) return { ok: false, message: koreanError(r.error.message, "좋아요를 바꾸지 못했어요.") };
  return { ok: true };
}

export type CommentView = { id: string; body: string; created_at: string; nickname: string; mine: boolean };

export async function loadComments(postId: string): Promise<{ ok: boolean; message?: string; comments: CommentView[] }> {
  if (!isUuid(postId)) return { ok: false, message: "글 번호가 맞지 않아요.", comments: [] };
  const user = await getCurrentUser();
  const sb = await createAuthClient();
  const r = await sb.from("kingdom_comments").select("id, author_id, body, created_at").eq("post_id", postId).is("hidden_at", null).order("created_at").limit(100);
  if (r.error) return { ok: false, message: "댓글을 불러오지 못했어요.", comments: [] };
  const rows = (r.data ?? []) as { id: string; author_id: string; body: string; created_at: string }[];
  const ids = Array.from(new Set(rows.map((c) => c.author_id)));
  const nick = new Map<string, string>();
  if (ids.length) {
    const p = await sb.from("producer_profiles").select("user_id, nickname").in("user_id", ids);
    for (const x of (p.data ?? []) as { user_id: string; nickname: string }[]) nick.set(x.user_id, x.nickname);
  }
  return { ok: true, comments: rows.map((c) => ({ id: c.id, body: c.body, created_at: c.created_at, nickname: nick.get(c.author_id) ?? "이름 없음", mine: user?.id === c.author_id })) };
}

export async function addComment(postId: string, text: string): Promise<ActionResult> {
  const g = await gate();
  if ("error" in g) return { ok: false, message: g.error };
  if (!isUuid(postId)) return { ok: false, message: "글 번호가 맞지 않아요." };
  const body = text.trim();
  if (body.length < 1 || body.length > 500) return { ok: false, message: "댓글은 1~500자로 적어 주세요." };
  if (BAD_TEXT.test(body)) return { ok: false, message: "< > 기호와 보이지 않는 제어 문자는 쓸 수 없어요." };
  const r = await g.sb.from("kingdom_comments").insert({ post_id: postId, author_id: g.user.id, body });
  if (r.error) return { ok: false, message: koreanError(r.error.message, "댓글을 올리지 못했어요.") };
  return { ok: true };
}

export async function deleteComment(commentId: string): Promise<ActionResult> {
  const g = await gate();
  if ("error" in g) return { ok: false, message: g.error };
  if (!isUuid(commentId)) return { ok: false, message: "댓글 번호가 맞지 않아요." };
  const r = await g.sb.from("kingdom_comments").delete().eq("id", commentId).eq("author_id", g.user.id).select("id");
  if (r.error || !r.data?.length) return { ok: false, message: "댓글을 지우지 못했어요." };
  return { ok: true };
}

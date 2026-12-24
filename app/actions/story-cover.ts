"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, isConfirmed, CONFIRM_FIRST_MESSAGE } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/stories";
import { coverObjectName, isWebp, MAX_IMAGE_BYTES, STORY_COVER_BUCKET } from "@/lib/story-files";

// 작품 표지 올리기·지우기. 맨 위에서 로그인·이메일 확인을 다시 하고, 로그인한 본인 연결(createAuthClient)로 실행한다.
// 올릴 수 있는 사람(운영자 또는 그 작품의 작가 본인)은 저장소 규칙(0044)과 DB 함수 set_story_cover()가 한 번 더 막는다. 서버 전용 열쇠는 쓰지 않는다.
export type CoverState = { ok?: boolean; message?: string };

const DB_MSG: Record<string, string> = {
  not_allowed: "이 작품의 표지는 작가 본인이나 운영자만 바꿀 수 있어요.",
  login_required: "로그인이 필요해요.",
  work_not_found: "작품을 찾지 못했어요.",
  bad_cover_path: "표지 경로가 맞지 않아요.",
};
const koreanError = (m: string) => Object.entries(DB_MSG).find(([k]) => m.includes(k))?.[1];

async function gate() {
  const user = await getCurrentUser();
  if (!user) return { error: "로그인이 필요해요." } as const;
  if (!isConfirmed(user)) return { error: CONFIRM_FIRST_MESSAGE } as const;
  return { sb: await createAuthClient() } as const;
}

async function file(fd: FormData, k: string): Promise<Uint8Array | null> {
  const f = fd.get(k);
  if (!(f instanceof File) || f.size === 0 || f.size > MAX_IMAGE_BYTES) return null;
  const bytes = new Uint8Array(await f.arrayBuffer());
  return isWebp(bytes) ? bytes : null;
}

export async function uploadStoryCover(_p: CoverState, fd: FormData): Promise<CoverState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const workId = typeof fd.get("work_id") === "string" ? (fd.get("work_id") as string) : "";
  if (!isUuid(workId)) return { message: "작품 번호가 맞지 않아요." };
  const full = await file(fd, "full");
  const thumb = await file(fd, "thumb");
  if (!full || !thumb) return { message: "그림이 맞지 않아요. 1MB 이하 WebP 그림 두 장(큰 그림·작은 그림)이 필요해요." };

  const { sb } = g;
  const old = await sb.from("story_works").select("cover_path").eq("id", workId).limit(1);
  const oldPath = (old.data?.[0] as { cover_path: string | null } | undefined)?.cover_path ?? null;
  const path = `${workId}/${Date.now()}`;
  const bucket = sb.storage.from(STORY_COVER_BUCKET);
  const upFull = await bucket.upload(coverObjectName(path, "full"), full, { contentType: "image/webp", upsert: false });
  if (upFull.error) return { message: koreanError(upFull.error.message) ?? "표지를 올리지 못했어요. 저장소 설정이 끝났는지 확인해 주세요." };
  const upThumb = await bucket.upload(coverObjectName(path, "thumb"), thumb, { contentType: "image/webp", upsert: false });
  if (upThumb.error) {
    await bucket.remove([coverObjectName(path, "full")]);
    return { message: "작은 그림을 올리지 못했어요. 다시 시도해 주세요." };
  }
  const rpc = await sb.rpc("set_story_cover", { p_work_id: workId, p_path: path });
  if (rpc.error) {
    await bucket.remove([coverObjectName(path, "full"), coverObjectName(path, "thumb")]);
    return { message: koreanError(rpc.error.message) ?? "표지를 저장하지 못했어요." };
  }
  if (oldPath && oldPath !== path) await bucket.remove([coverObjectName(oldPath, "full"), coverObjectName(oldPath, "thumb")]);
  revalidatePath("/stories");
  revalidatePath(`/stories/${workId}`);
  revalidatePath(`/admin/stories/${workId}`);
  revalidatePath("/studio", "layout");
  return { ok: true, message: "표지를 저장했어요." };
}

export async function removeStoryCover(_p: CoverState, fd: FormData): Promise<CoverState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const workId = typeof fd.get("work_id") === "string" ? (fd.get("work_id") as string) : "";
  if (!isUuid(workId)) return { message: "작품 번호가 맞지 않아요." };
  const { sb } = g;
  const old = await sb.from("story_works").select("cover_path").eq("id", workId).limit(1);
  const oldPath = (old.data?.[0] as { cover_path: string | null } | undefined)?.cover_path ?? null;
  const rpc = await sb.rpc("set_story_cover", { p_work_id: workId, p_path: null });
  if (rpc.error) return { message: koreanError(rpc.error.message) ?? "표지를 지우지 못했어요." };
  if (oldPath) await sb.storage.from(STORY_COVER_BUCKET).remove([coverObjectName(oldPath, "full"), coverObjectName(oldPath, "thumb")]);
  revalidatePath("/stories");
  revalidatePath(`/stories/${workId}`);
  revalidatePath(`/admin/stories/${workId}`);
  revalidatePath("/studio", "layout");
  return { ok: true, message: "표지를 지웠어요." };
}

"use client";

// 「프로젝트」 글에 붙이는 이미지·영상을 보관함에 바로 올린다. 그림은 줄여서 webp로, 영상은 그대로 올린다.
import { prepareProjectMedia } from "@/app/actions/projects";
import { compressToWebp } from "@/lib/image-compress";
import { PROJECT_MEDIA_BUCKET } from "@/lib/project-rules";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export async function uploadProjectMedia(file: File): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  let blob: Blob = file;
  if (file.type.startsWith("image/")) {
    try {
      blob = await compressToWebp(file, 1600, 0.86);
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "이 그림을 읽지 못했어요." };
    }
  }
  const slot = await prepareProjectMedia(blob.type, blob.size);
  if (!slot.ok) return slot;
  const sb = createBrowserSupabase();
  if (!sb) return { ok: false, message: "지금은 파일을 올릴 수 없어요." };
  const { error } = await sb.storage.from(PROJECT_MEDIA_BUCKET).uploadToSignedUrl(slot.path, slot.token, blob, { contentType: blob.type });
  return error ? { ok: false, message: "파일을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요." } : { ok: true, path: slot.path };
}

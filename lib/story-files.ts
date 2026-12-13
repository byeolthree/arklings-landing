// 표지·킹덤 그림 파일의 이름 규칙과 주소를 만드는 곳. 화면은 파일 주소를 여기서만 만든다.
// 지금은 Supabase 저장소(공개 버킷)를 쓰고, 나중에 Cloudflare R2로 옮길 때는 아래 publicFileUrl()과 올리기 동작만 고친다.
// (docs/decisions-payment-traffic-video-2026-12-13.md 2장: DB에는 경로만 적는다 / 목록에는 작은 미리보기만 / 주소는 한 곳에서)

export const STORY_COVER_BUCKET = "story-covers";
export const KINGDOM_MEDIA_BUCKET = "kingdom-media";

export type ImageSize = "thumb" | "full";

// 한 곳에서만 만드는 공개 주소
function publicFileUrl(bucket: string, objectName: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return `${base}/storage/v1/object/public/${bucket}/${objectName}`;
}

// 작품 표지: story_works.cover_path = "<작품 번호>/<시각>", 파일은 그 아래 full.webp·thumb.webp
export const COVER_PATH_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9]{10,16}$/;
export const coverObjectName = (coverPath: string, size: ImageSize) => `${coverPath}/${size}.webp`;
export const storyCoverUrl = (coverPath: string, size: ImageSize) => publicFileUrl(STORY_COVER_BUCKET, coverObjectName(coverPath, size));

// 킹덤 그림: kingdom_post_media.file_path = "<uuid>.webp"(큰 그림), 작은 미리보기는 "t/<uuid>.webp"
export const MEDIA_PATH_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
export const mediaObjectName = (filePath: string, size: ImageSize) => (size === "thumb" ? `t/${filePath}` : filePath);
export const kingdomMediaUrl = (filePath: string, size: ImageSize) => publicFileUrl(KINGDOM_MEDIA_BUCKET, mediaObjectName(filePath, size));

// 올리는 파일 검사(서버): 크기 한도와 WebP 머리글자(RIFF....WEBP)
export const MAX_IMAGE_BYTES = 1024 * 1024;
export function isWebp(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const s = (a: number, b: number) => String.fromCharCode(...bytes.slice(a, b));
  return s(0, 4) === "RIFF" && s(8, 12) === "WEBP";
}

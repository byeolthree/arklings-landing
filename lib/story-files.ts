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

// 홈 배너 그림(0051): home_banners.image_path = "<uuid>.(webp|jpg|png)". 올리기는 운영자만, 읽기는 공개.
export const HOME_BANNER_BUCKET = "home-banners";
export const BANNER_PATH_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$/;
export const homeBannerUrl = (imagePath: string) => publicFileUrl(HOME_BANNER_BUCKET, imagePath);
// 수요 소개 페이지의 그림(0060): mkt_angles.image_path = "<수요 번호>/<uuid>.(webp|jpg|png)". 올리기는 그 소개를 만든 사람만.
// 0060 전에 만든 그림은 home-banners에 「<uuid>.확장자」로 있어 그대로 읽는다.
export const DEMAND_IMAGE_BUCKET = "demand-images";
export const demandImageUrl = (path: string) => publicFileUrl(path.includes("/") ? DEMAND_IMAGE_BUCKET : HOME_BANNER_BUCKET, path);
export const MAX_BANNER_BYTES = 2 * 1024 * 1024;
// 그림 머리글자로 종류를 알아낸다(webp·jpg·png). 아니면 null.
export function bannerImageExt(bytes: Uint8Array): "webp" | "jpg" | "png" | null {
  if (isWebp(bytes)) return "webp";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "png";
  return null;
}

// 하이라이트 영상(0057): home_banners.video_path에 이 보관함의 공개 주소(또는 다른 https 주소)를 적는다. 올리기·지우기는 운영자만.
export const HOME_VIDEO_BUCKET = "home-videos";
export const MAX_HOME_VIDEO_BYTES = 50 * 1024 * 1024;
export const homeVideoUrl = (name: string) => publicFileUrl(HOME_VIDEO_BUCKET, name);
// 주소가 우리 영상 보관함의 파일이면 파일 이름을, 아니면 null
export function homeVideoName(url: string | null | undefined): string | null {
  const head = publicFileUrl(HOME_VIDEO_BUCKET, "");
  if (!url || !url.startsWith(head)) return null;
  const name = url.slice(head.length);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.mp4$/.test(name) ? name : null;
}

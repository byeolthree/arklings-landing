// 킹덤 글 입력 검사 규칙(서버 동작 app/actions/kingdom.ts가 쓴다). 최종 판단은 DB(0041)가 한다.
import { parseYoutubeId } from "@/lib/youtube-id";

export const MAX_POST_CHARS = 2000;
export const MAX_COMMENT_CHARS = 500;
export const MAX_MEDIA = 4; // 그림과 영상 합계
export const MAX_WORK_TAGS = 3;
export const BAD_TEXT = /[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/;

export type PostInput = { body: string; youtubeRaw: string; imageCount: number; workCount: number };
export type PostCheck = { ok: true; body: string; youtubeId: string | null } | { ok: false; message: string };

export function checkPostInput(i: PostInput): PostCheck {
  const body = i.body.replace(/\r\n/g, "\n").trim();
  if (body.length < 1) return { ok: false, message: "글 내용을 적어 주세요." };
  if (body.length > MAX_POST_CHARS) return { ok: false, message: "글은 2000자까지 쓸 수 있어요." };
  if (BAD_TEXT.test(body)) return { ok: false, message: "< > 기호와 보이지 않는 제어 문자는 쓸 수 없어요." };
  const raw = i.youtubeRaw.trim();
  const youtubeId = raw ? parseYoutubeId(raw) : null;
  if (raw && !youtubeId) return { ok: false, message: "유튜브 링크가 맞지 않아요. 주소를 다시 확인해 주세요." };
  if (i.imageCount + (youtubeId ? 1 : 0) > MAX_MEDIA) return { ok: false, message: "그림과 영상은 합쳐서 네 개까지 올릴 수 있어요." };
  if (i.workCount > MAX_WORK_TAGS) return { ok: false, message: "스토리 태그는 세 개까지 붙일 수 있어요." };
  return { ok: true, body, youtubeId };
}

export function checkComment(text: string): { ok: true; body: string } | { ok: false; message: string } {
  const body = text.trim();
  if (body.length < 1 || body.length > MAX_COMMENT_CHARS) return { ok: false, message: "댓글은 1~500자로 적어 주세요." };
  if (BAD_TEXT.test(body)) return { ok: false, message: "< > 기호와 보이지 않는 제어 문자는 쓸 수 없어요." };
  return { ok: true, body };
}

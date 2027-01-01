// 「프로젝트」 입력 검사 규칙. 화면·서버가 같이 쓴다. 최종 판단은 DB(0065)가 한다.
import type { Stage } from "@/components/projects/types";

export const PROJECT_MEDIA_BUCKET = "project-media";
export const NOTE_MAX = 2000;
export const COMMENT_MAX = 500;
export const MEDIA_MAX_BYTES = 30 * 1024 * 1024;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const RECORD_RE = new RegExp(`^(plan|cover|work|episode|post|change)-${UUID}$`);
const MEDIA_RE = new RegExp(`^${UUID}\\.(webp|mp4|webm|mov)$`);
export const isRecordId = (v: unknown): v is string => typeof v === "string" && RECORD_RE.test(v);
export const isMediaPath = (v: unknown): v is string => typeof v === "string" && MEDIA_RE.test(v);

const EXT = new Map([["image/webp", "webp"], ["video/mp4", "mp4"], ["video/webm", "webm"], ["video/quicktime", "mov"]]);
export const mediaExt = (type: string): string | null => EXT.get(type) ?? null;
export const mediaKind = (path: string): "image" | "video" => (path.endsWith(".webp") ? "image" : "video");

// 글 길이는 DB와 같이 글자 수로 센다
export function checkText(raw: unknown, max: number): { ok: true; text: string } | { ok: false; message: string } {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!text) return { ok: false, message: "내용을 적어 주세요." };
  if (Array.from(text).length > max) return { ok: false, message: `${max.toLocaleString("ko-KR")}자까지 쓸 수 있어요.` };
  return { ok: true, text };
}

// 「12월 25일」. 올해가 아니면 앞에 해를 붙인다(한국 시간).
export function recordDate(iso: string, now: Date = new Date()): string {
  const [y, m, d] = new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10).split("-").map(Number);
  const year = new Date(now.getTime() + 9 * 3600 * 1000).getUTCFullYear();
  return `${y === year ? "" : `${y}년 `}${m}월 ${d}일`;
}

export type FeedRow = {
  record_id: string;
  stage: Stage;
  group_id: string;
  work_title: string;
  creator: string;
  line: string;
  happened_at: string;
  mine: boolean;
  body: string | null;
  media_path: string | null;
  saves: number;
  saved_at: string | null;
  followed: boolean;
  comments: { id: string; who: string; text: string; mine: boolean }[];
};

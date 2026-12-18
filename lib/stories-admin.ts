// 운영자 「작품·회차 올리기」의 입력 검사와 오류 안내. 한계값은 0039·0040의 DB 제약과 같다.
// DB가 마지막으로 한 번 더 막으므로, 여기서 통과해도 DB가 거절하면 한국어 안내로 바꿔 보여 준다.

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const DAY_LABEL: Record<string, string> = { mon: "월", tue: "화", wed: "수", thu: "목", fri: "금", sat: "토", sun: "일" };
const BAD_CHARS = /[\u0001-\u001f\u007f<>]/; // 제목 등에 못 쓰는 글자(DB 제약과 같다)
const BAD_BODY = /[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/; // 문단(줄바꿈은 허용)

export type WorkInput = {
  title: string;
  synopsis: string;
  status: "serializing" | "completed";
  serial_day: string | null;
  genres: string[];
  teaser_youtube_id: string | null;
  era: string | null;
  protagonist: "queen" | "king" | null;
  teaser_video_path: string | null;
  teaser_thumb_x: number | null;
  teaser_thumb_y: number | null;
};
export type EpisodeInput = { episode_no: number; title: string; intro: string; access: "free" | "pass" };
export type Errors = Record<string, string>;

const s = (v: FormDataEntryValue | null) => (typeof v === "string" ? v : "");

export function parseWork(fd: FormData): { value?: WorkInput; errors?: Errors } {
  const errors: Errors = {};
  const title = s(fd.get("title")).trim();
  const synopsis = s(fd.get("synopsis")).replace(/\r\n/g, "\n").trim();
  const status = s(fd.get("status")) === "completed" ? "completed" : "serializing";
  const day = s(fd.get("serial_day"));
  // 목록에서 고른 장르(체크 칸 genre)와 글자로 적은 장르(genres)를 합친다
  const picked = fd.getAll("genre").map((v) => (typeof v === "string" ? v.trim() : "")).filter(Boolean);
  const genres = Array.from(new Set([...picked, ...s(fd.get("genres")).split(/[,，\n]/).map((g) => g.trim()).filter(Boolean)]));
  const era = s(fd.get("era")).trim();
  const protagonist = s(fd.get("protagonist"));
  const video = s(fd.get("teaser_video_path")).trim();
  const tx = s(fd.get("teaser_thumb_x")).trim();
  const ty = s(fd.get("teaser_thumb_y")).trim();
  const teaser = s(fd.get("teaser_youtube_id")).trim();
  if (title.length < 1 || title.length > 60) errors.title = "제목은 1~60자로 적어 주세요.";
  else if (BAD_CHARS.test(title)) errors.title = "제목에 쓸 수 없는 글자(< > 또는 제어 문자)가 있어요.";
  if (synopsis.length > 3000) errors.synopsis = `줄거리는 3000자까지예요. (지금 ${synopsis.length}자)`;
  if (day && !(DAYS as readonly string[]).includes(day)) errors.serial_day = "연재 요일을 다시 골라 주세요.";
  if (genres.length > 13) errors.genres = "장르는 13개까지 적을 수 있어요.";
  else if (genres.some((g) => g.length > 20 || BAD_CHARS.test(g))) errors.genres = "장르 이름은 20자 이하로, < > 없이 적어 주세요.";
  if (teaser && !/^[A-Za-z0-9_-]{11}$/.test(teaser)) errors.teaser_youtube_id = "유튜브 영상 아이디는 영문·숫자·-·_ 11자예요.";
  if (era && (era.length > 20 || BAD_CHARS.test(era))) errors.era = "시대 이름은 20자 이하로, < > 없이 적어 주세요.";
  if (protagonist && protagonist !== "queen" && protagonist !== "king") errors.protagonist = "주인공 종류를 다시 골라 주세요.";
  if (video && (video.length > 200 || BAD_CHARS.test(video))) errors.teaser_video_path = "영상 경로는 200자 이하로, < > 없이 적어 주세요.";
  const unit = (v: string) => (v === "" ? null : Number(v));
  const nx = unit(tx), ny = unit(ty);
  if (nx !== null && !(Number.isFinite(nx) && nx >= 0 && nx <= 1)) errors.teaser_thumb_x = "가로 위치는 0~1 사이 숫자예요. (0=왼쪽, 1=오른쪽)";
  if (ny !== null && !(Number.isFinite(ny) && ny >= 0 && ny <= 1)) errors.teaser_thumb_y = "세로 위치는 0~1 사이 숫자예요. (0=위, 1=아래)";
  if (Object.keys(errors).length) return { errors };
  return { value: { title, synopsis, status, serial_day: status === "completed" ? null : day || null, genres, teaser_youtube_id: teaser || null, era: era || null, protagonist: (protagonist || null) as "queen" | "king" | null, teaser_video_path: video || null, teaser_thumb_x: nx, teaser_thumb_y: ny } };
}

export function parseEpisode(fd: FormData): { value?: EpisodeInput; errors?: Errors } {
  const errors: Errors = {};
  const noRaw = s(fd.get("episode_no")).trim();
  const no = Number(noRaw);
  const title = s(fd.get("title")).trim();
  const intro = s(fd.get("intro")).replace(/\r\n/g, "\n").trim();
  const access = s(fd.get("access")) === "free" ? "free" : "pass";
  if (!/^\d+$/.test(noRaw) || no < 1 || no > 100000) errors.episode_no = "회차 번호는 1 이상의 정수로 적어 주세요.";
  if (title.length < 1 || title.length > 80) errors.title = "회차 제목은 1~80자로 적어 주세요.";
  else if (BAD_CHARS.test(title)) errors.title = "제목에 쓸 수 없는 글자(< > 또는 제어 문자)가 있어요.";
  if (intro.length > 300) errors.intro = `회차 소개는 300자까지예요. (지금 ${intro.length}자)`;
  else if (BAD_CHARS.test(intro.replace(/\n/g, ""))) errors.intro = "소개에 쓸 수 없는 글자(< > 또는 제어 문자)가 있어요.";
  if (Object.keys(errors).length) return { errors };
  return { value: { episode_no: no, title, intro, access } };
}

// 붙여 넣은 글을 빈 줄 기준으로 문단으로 나눈다(빈 줄이 없으면 줄바꿈마다)
export function splitParagraphs(raw: string): string[] {
  const t = raw.replace(/\r\n/g, "\n").trim();
  if (!t) return [];
  const parts = /\n\s*\n/.test(t) ? t.split(/\n\s*\n/) : t.split("\n");
  return parts.map((p) => p.trim()).filter(Boolean);
}
export function checkParagraphs(list: string[]): string | null {
  if (list.length === 0) return "문단을 한 개 이상 적어 주세요.";
  if (list.length > 2000) return "문단은 한 회차에 2000개까지예요.";
  const i = list.findIndex((p) => p.length > 5000 || BAD_BODY.test(p));
  if (i >= 0) return `${i + 1}번째 문단이 5000자를 넘거나 쓸 수 없는 글자(< >)가 있어요.`;
  return null;
}

// DB가 돌려준 영어 오류를 한국어 안내로 바꾼다
export function koreanDbError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("row-level security") || m.includes("permission denied")) return "권한이 없어 저장하지 못했어요. 운영자 계정으로 로그인했는지 확인해 주세요. (DB가 막았습니다)";
  if (m.includes("story_episodes_work_no_key") || m.includes("duplicate key")) return "같은 회차 번호가 이미 있어요. 다른 번호를 적어 주세요.";
  if (m.includes("story_works_title_check")) return "작품 제목은 1~60자이고 < > 를 쓸 수 없어요.";
  if (m.includes("story_episodes_title_check")) return "회차 제목은 1~80자이고 < > 를 쓸 수 없어요.";
  if (m.includes("story_paragraphs_body_check")) return "문단은 1~5000자이고 < > 를 쓸 수 없어요.";
  if (m.includes("violates check constraint")) return "입력값이 DB 규칙(길이·형식)에 맞지 않아요. 칸마다 안내를 확인해 주세요.";
  if (m.includes("jwt") || m.includes("fetch failed") || m.includes("network")) return "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
  return "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}

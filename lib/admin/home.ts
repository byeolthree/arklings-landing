// A2 홈 화면 관리의 칸 검사와 상태 계산(화면·서버 공통, 화면 없이 시험 가능).
export const BANNER_KINDS = ["notice", "event", "highlight", "interview"] as const;
export type BannerKind = (typeof BANNER_KINDS)[number];
export const KIND_LABEL: Record<BannerKind, string> = { notice: "공지", event: "이벤트", highlight: "하이라이트", interview: "크리에이터 인터뷰" };
export const TABS = [
  { id: "banner", label: "공지·이벤트 (배너)", kinds: ["notice", "event"] as BannerKind[] },
  { id: "highlight", label: "하이라이트", kinds: ["highlight"] as BannerKind[] },
  { id: "interview", label: "크리에이터 인터뷰", kinds: ["interview"] as BannerKind[] },
  { id: "resume", label: "이어보기 문구", kinds: [] as BannerKind[] },
] as const;
export type TabId = (typeof TABS)[number]["id"];
export const RESUME_TEXT_KEY = "home_resume_prompt";
export const QA_MAX = 5;

const BAD = /[\u0001-\u001f\u007f<>]/;
const BAD_BODY = /[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/;

export const isHttps = (v: string) => /^https:\/\/[^\s\\]+$/.test(v) && v.length <= 200;
// 이동 주소: https://… 또는 /…만(DB 검사와 같은 규칙. //·/\·공백·역슬래시는 막는다)
export const isLink = (v: string) => v.length <= 500 && (/^https?:\/\/[^\s\\]+$/.test(v) || (/^\/[^\s\\/]/.test(v) || v === "/") && !/[\s\\]/.test(v));

export type BannerValue = {
  kind: BannerKind; title: string; summary: string; body: string; video_path: string | null; thumb_x: number | null; thumb_y: number | null;
  work_id: string | null; link_url: string | null; bg_color: string | null; interview: { role: string; nation: string; qa: { q: string; a: string }[] } | null;
  starts_at: string | null; ends_at: string | null;
};
export type Get = (k: string) => string;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 한국 시간 datetime-local 값 → 시각. 비면 null, 잘못되면 undefined (lib/admin/gate.ts의 kstToIso와 같은 규칙, 순수 함수라 여기에도 둔다)
function kst(v: string): string | null | undefined {
  const t = v.trim();
  if (!t) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t)) return undefined;
  const d = new Date(`${t}:00+09:00`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export function parseBanner(get: Get): { value?: BannerValue; error?: string; field?: string } {
  const kind = get("kind") as BannerKind;
  if (!BANNER_KINDS.includes(kind)) return { error: "종류가 올바르지 않아요." };
  const title = get("title").trim();
  const summary = get("summary").trim();
  const body = get("body").trim();
  if (title.length < 1 || title.length > 80 || BAD.test(title)) return { field: "title", error: kind === "interview" ? "크리에이터 이름은 1~80자이고 < > 를 쓸 수 없어요." : "제목은 1~80자이고 < > 를 쓸 수 없어요." };
  if (summary.length > 200 || BAD.test(summary)) return { field: "summary", error: "한 줄 설명은 200자 이하이고 < > 를 쓸 수 없어요." };
  if (body.length > 5000 || BAD_BODY.test(body)) return { field: "body", error: "본문은 5000자 이하이고 < > 를 쓸 수 없어요." };
  const starts = kst(get("starts_at"));
  const ends = kst(get("ends_at"));
  if (starts === undefined || ends === undefined) return { field: starts === undefined ? "starts_at" : "ends_at", error: "날짜 형식이 올바르지 않아요." };
  if (starts && ends && ends < starts) return { field: "ends_at", error: "노출 끝은 시작보다 뒤여야 해요." };
  const link = get("link_url").trim();
  if (link && !isLink(link)) return { field: "link_url", error: "이동할 곳은 https://… 또는 /… 로 시작해야 해요. (// 나 공백은 안 돼요)" };
  const color = get("bg_color").trim();
  if (color && !/^#[0-9A-Fa-f]{6}$/.test(color)) return { field: "bg_color", error: "배경 색은 #A61E5C 같은 형식으로 적어 주세요." };
  const work = get("work_id").trim();
  if (work && !UUID.test(work)) return { field: "work_id", error: "연결 작품이 올바르지 않아요." };
  let video: string | null = null;
  let tx: number | null = null;
  let ty: number | null = null;
  if (kind === "highlight") {
    video = get("video_path").trim() || null;
    if (video && !isHttps(video)) return { field: "video_path", error: "영상 주소는 https:// 로 시작해야 해요." };
    const nx = get("thumb_x").trim();
    const ny = get("thumb_y").trim();
    if (nx || ny) {
      tx = Number(nx);
      ty = Number(ny);
      if (!nx || !ny || !Number.isFinite(tx) || !Number.isFinite(ty) || tx < 0 || tx > 1 || ty < 0 || ty > 1) return { field: !nx || !Number.isFinite(tx) || tx < 0 || tx > 1 ? "thumb_x" : "thumb_y", error: "썸네일 위치는 가로·세로 모두 0~1 사이 숫자로 적어 주세요." };
      tx = Math.round(tx * 1000) / 1000;
      ty = Math.round(ty * 1000) / 1000;
    }
  }
  let interview: BannerValue["interview"] = null;
  if (kind === "interview") {
    const role = get("iv_role").trim();
    const nation = get("iv_nation").trim();
    if (role.length > 30 || nation.length > 30 || BAD.test(role) || BAD.test(nation)) return { field: "iv_role", error: "역할·담당 나라는 30자 이하이고 < > 를 쓸 수 없어요." };
    const qa: { q: string; a: string }[] = [];
    for (let i = 0; i < QA_MAX; i++) {
      const q = get(`qa_q_${i}`).trim();
      const a = get(`qa_a_${i}`).trim();
      if (!q && !a) continue;
      if (!q || !a) return { field: q ? `qa_a_${i}` : `qa_q_${i}`, error: `질문과 답은 둘 다 적어 주세요. (${i + 1}번)` };
      if (q.length > 100 || a.length > 1000 || BAD.test(q) || BAD_BODY.test(a)) return { field: q.length > 100 || BAD.test(q) ? `qa_q_${i}` : `qa_a_${i}`, error: `질문은 100자, 답은 1000자 이하이고 < > 를 쓸 수 없어요. (${i + 1}번)` };
      qa.push({ q, a });
    }
    interview = { role, nation, qa };
  }
  return { value: { kind, title, summary, body, video_path: video, thumb_x: tx, thumb_y: ty, work_id: work || null, link_url: link || null, bg_color: color || null, interview, starts_at: starts, ends_at: ends } };
}

export type BannerStatus = "게시 중" | "예약" | "기간 끝" | "숨김";
// 앱에 나오는지 판단: 게시 켜짐 + 노출 기간 안일 때만 「게시 중」
export function bannerStatus(r: { is_published: boolean; starts_at: string | null; ends_at: string | null }, now = new Date()): BannerStatus {
  if (!r.is_published) return "숨김";
  if (r.starts_at && new Date(r.starts_at) > now) return "예약";
  if (r.ends_at && new Date(r.ends_at) < now) return "기간 끝";
  return "게시 중";
}

// 끌어서 바꾼 순서(쉼표로 이은 번호)를 검사한다. 중복·모양이 틀리면 null.
export function parseOrder(v: string): string[] | null {
  const ids = v.split(",").map((s) => s.trim()).filter(Boolean);
  if (ids.length === 0 || ids.length > 200 || new Set(ids).size !== ids.length || !ids.every((i) => UUID.test(i))) return null;
  return ids;
}

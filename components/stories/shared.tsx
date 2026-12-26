import type { Nation, WorkCard } from "@/lib/stories";
// 클라이언트 부품에서도 쓰이므로 서버 전용 파일(lib/stories)에서 값을 가져오지 않는다
const DAY_KO: Record<string, string> = { mon: "월", tue: "화", wed: "수", thu: "목", fri: "금", sat: "토", sun: "일" };

// 계열별 나라 칩 색(시안 StoryList.dc.html): 신라 주색 / 고구려 청록 / 백제 금색(글자 #9a6a12) / 그 밖 본문색
export const NATION_STYLE: Record<string, { c: string; t: string }> = {
  silla: { c: "#a61e5c", t: "#a61e5c" },
  goguryeo: { c: "#1f5a66", t: "#1f5a66" },
  baekje: { c: "#d89a24", t: "#9a6a12" },
  etc: { c: "#574a50", t: "#574a50" },
};
export const AVATAR_BG: Record<string, string> = { silla: "#f5ecf0", goguryeo: "#e3edef", baekje: "#fbf1de", etc: "#efe9ec" }; // 나라 계열별 아바타 바탕색(시안)
export const NATION_FILL = ["#a61e5c", "#5f7c99", "#6f8a7a", "#1f5a66", "#d89a24", "#574a50"]; // 썸네일 색 순환(시안 순서)

export function NationChip({ n }: { n: Nation }) {
  const s = NATION_STYLE[n.lineage] ?? NATION_STYLE.etc;
  return (
    <span className="sk-nation" style={{ borderColor: s.c, color: s.t }}>
      {n.name}
    </span>
  );
}
export const GenreChip = ({ g }: { g: string }) => <span className="sk-chip">{g}</span>;

// 「연재 중 · 최신 N화 · 매주 금」 / 「완결 · 총 N화」
export function serialLine(w: WorkCard, long = false): string {
  const day = w.serial_day ? (long ? `매주 ${DAY_KO[w.serial_day]}요일` : `매주 ${DAY_KO[w.serial_day]}`) : null;
  if (w.status === "completed") return ["완결", `총 ${w.publishedEpisodeCount}화`].join(" · ");
  return ["연재 중", w.latestEpisodeNo ? `최신 ${w.latestEpisodeNo}화` : "회차 준비 중", day].filter(Boolean).join(" · ");
}

export const ytThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export const LockIcon = () => (
  <svg className="sk-sv" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
export const PlayIcon = ({ s = 18 }: { s?: number }) => (
  <svg className="sk-sv" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5l11 7-11 7z" />
  </svg>
);

export function LoadError({ message }: { message: string }) {
  return (
    <div className="sk-note" role="alert">
      <b className="sk-err">스토리를 불러오지 못했어요</b>
      잠시 뒤 다시 시도해 주세요. ({message})
    </div>
  );
}

export function ago(iso: string): string {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return `${Math.floor(s / 86400)}일 전`;
}

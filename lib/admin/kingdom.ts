// A4 킹덤 관리의 칸 검사와 필터 계산(화면·서버 공통, 화면 없이 시험 가능).
export const KTABS = [
  { id: "posts", label: "글 목록" },
  { id: "reports", label: "신고" },
  { id: "factions", label: "진영전" },
  { id: "pins", label: "많이 이야기하는 스토리" },
] as const;
export type KTabId = (typeof KTABS)[number]["id"];
export const PERIODS: [string, string][] = [["7", "최근 7일"], ["30", "최근 30일"], ["90", "최근 90일"]];
export const REPORT_STATUS: Record<string, string> = { open: "접수", done: "처리함", dismissed: "문제 없음" };

// 기간 필터(일 수) → 그 시각 이후만. 목록에 없는 값이면 null(조건 없음).
export function sinceIso(period: string, now = new Date()): string | null {
  if (!PERIODS.some(([v]) => v === period)) return null;
  return new Date(now.getTime() - Number(period) * 86400000).toISOString();
}

const BAD_BODY = /[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/;
export type FactionValue = { week_start: string; nation_id: number; score: number; rule_memo: string };
export function parseFaction(get: (k: string) => string): { value?: FactionValue; error?: string } {
  const week = get("week_start").trim();
  const d = new Date(`${week}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== week) return { error: "주 시작일을 날짜로 골라 주세요." };
  const nation = Number(get("nation_id"));
  if (!Number.isInteger(nation) || nation < 1 || nation > 32767) return { error: "나라를 골라 주세요." };
  const raw = get("score").trim();
  const score = Number(raw);
  if (!raw || !Number.isInteger(score) || score < 0 || score > 100000000) return { error: "점수는 0 이상의 정수로 적어 주세요." };
  const memo = get("rule_memo").trim();
  if (memo.length > 500 || BAD_BODY.test(memo)) return { error: "규칙 메모는 500자 이하이고 < > 를 쓸 수 없어요." };
  return { value: { week_start: week, nation_id: nation, score, rule_memo: memo } };
}

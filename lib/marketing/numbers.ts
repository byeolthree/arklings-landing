// 성적 숫자 계산과 문구. 순수 함수만 둔다(tests/unit/marketing-numbers.test.ts).
// 규칙: 분모가 100명(회) 미만이면 %로 말하지 않고 「78 중 45」로 쓴다. 가져오지 못한 값은 0이 아니라 빈칸이다.
import { METRICS, type Metric, type Report } from "./types";

export const MIN_BASE = 100;
export type Rate = { part: number; base: number; pct: number | null; enough: boolean };

export function rate(part: number, base: number | null): Rate | null {
  if (base === null) return null;
  return { part, base, pct: base > 0 ? Math.round((part / base) * 1000) / 10 : null, enough: base >= MIN_BASE };
}

export function metricRate(r: Report, m: Metric): Rate | null {
  switch (m) {
    case "inflow": return rate(r.viewVisits, r.views);
    case "complete": return rate(r.finished, r.opened);
    case "next": return rate(r.wentNext, r.finishedWithNext);
    case "fan": return rate(r.joined, r.visitors);
    case "revisit": return rate(r.again, r.visitors);
  }
}

export const num = (n: number) => n.toLocaleString("ko-KR");
export const pctText = (p: number) => `${p.toFixed(1)}%`;

// 화면에 보이는 값: 「57.2%」 또는 「78 중 45」, 아직 없으면 「-」
export function rateText(r: Rate | null): string {
  if (!r || r.pct === null) return "-";
  return r.enough ? pctText(r.pct) : `${num(r.base)} 중 ${num(r.part)}`;
}

// 목표보다 가장 많이 모자란 지표(비율로 견준다). 판단할 만큼 모인 지표만 본다. 모두 넘었거나 목표가 없으면 null
export function farthestGoal(r: Report, goals: Partial<Record<Metric, number>>): Metric | null {
  let worst: { m: Metric; ratio: number } | null = null;
  for (const m of METRICS) {
    const goal = goals[m];
    const v = metricRate(r, m);
    if (!goal || !v || !v.enough || v.pct === null || v.pct >= goal) continue;
    const ratio = v.pct / goal;
    if (!worst || ratio < worst.ratio) worst = { m, ratio };
  }
  return worst?.m ?? null;
}

// 목표와 견준 말. 잘했다·못했다를 말하지 않고 차이만 말한다
export function goalText(v: Rate | null, goal: number | undefined): string {
  if (!goal) return "목표를 정하지 않았어요";
  if (!v || v.pct === null) return `목표 ${pctText(goal)} · 아직 숫자가 없어요`;
  if (!v.enough) return `목표 ${pctText(goal)} · 아직 판단하기 일러요`;
  const d = Math.round((v.pct - goal) * 10) / 10;
  if (d === 0) return `목표 ${pctText(goal)}와 같아요`;
  return `목표 ${pctText(goal)}보다 ${Math.abs(d).toFixed(1)}%p ${d > 0 ? "높아요" : "낮아요"}`;
}

export function compareText(a: Rate | null, b: Rate | null): string {
  if (!a || !b || a.pct === null || b.pct === null) return "견줄 숫자가 아직 없어요";
  if (!a.enough || !b.enough) return "아직 비교하기 일러요";
  if (a.pct === b.pct) return `${pctText(a.pct)}로 같아요`;
  return `${pctText(a.pct)}에서 ${pctText(b.pct)}로 ${b.pct > a.pct ? "올랐어요" : "내려갔어요"}`;
}

const DAY = 24 * 3600 * 1000;
const KST = 9 * 3600 * 1000;
// 오늘(한국 날짜)을 포함한 최근 n일
export function lastDays(n: number, now = new Date()): { from: Date; to: Date } {
  const today = Math.floor((now.getTime() + KST) / DAY) * DAY - KST;
  return { from: new Date(today - (n - 1) * DAY), to: new Date(today + DAY) };
}
// "2026-11" → 그 달(한국 시간). 잘못된 값이면 null
export function monthRange(ym: string): { from: Date; to: Date } | null {
  const m = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(ym);
  if (!m) return null;
  return { from: new Date(Date.UTC(+m[1], +m[2] - 1, 1) - KST), to: new Date(Date.UTC(+m[1], +m[2], 1) - KST) };
}
export function prevMonth(now = new Date()): string {
  const k = new Date(now.getTime() + KST);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
}

// 「12월 27일」, 「12월 27일 오후 6시」(한국 시간)
export function dayText(d: Date | string): string {
  const k = new Date(new Date(d).getTime() + KST);
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일`;
}
export function dayTimeText(d: Date | string): string {
  const k = new Date(new Date(d).getTime() + KST);
  const h = k.getUTCHours();
  const mi = k.getUTCMinutes();
  return `${dayText(d)} ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${mi ? ` ${mi}분` : ""}`;
}
export const rangeText = (r: { from: Date; to: Date }) => `${dayText(r.from)} ~ ${dayText(new Date(r.to.getTime() - 1))}`;
export const daysBetween = (a: Date | string, b: Date | string) => (new Date(b).getTime() - new Date(a).getTime()) / DAY;

// 홍보성 소식은 밤 9시부터 다음 날 아침 8시까지 보내지 않는다(정보통신망법 제50조)
export function isQuietHour(now = new Date()): boolean {
  const h = new Date(now.getTime() + KST).getUTCHours();
  return h >= 21 || h < 8;
}

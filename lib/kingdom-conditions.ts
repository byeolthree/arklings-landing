// 킹덤 첫 화면(/kingdom)과 검색 결과(/kingdom/search)가 함께 쓰는 찾기 조건. 주소 값 읽기와 주소 만들기만 한다(DB 없음).
export type Lead = "queen" | "king";
export type Conditions = { q: string; lead: Lead | null; genres: string[]; nations: number[]; eras: string[]; works: string[] };
export type CondDrop = { q?: true; lead?: true; genre?: string; nation?: number; era?: string; work?: string };
type Raw = Record<string, string | string[] | undefined>;

export const LEAD_LABEL: Record<Lead, string> = { queen: "퀸 앤 프린세스", king: "킹 앤 프린스" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const all = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
// 같은 이름 여러 개 → 중복 없이 앞에서 최대 20개
const uniq = (a: string[]) => Array.from(new Set(a.map((x) => x.trim()).filter(Boolean))).slice(0, 20);

export function parseConditions(sp: Raw): Conditions {
  const lead = first(sp.lead);
  return {
    q: first(sp.q).trim().slice(0, 40),
    lead: lead === "queen" || lead === "king" ? lead : null,
    genres: uniq(all(sp.genre)).map((g) => g.slice(0, 20)),
    nations: uniq(all(sp.nation)).map(Number).filter((n) => Number.isInteger(n) && n > 0),
    eras: uniq(all(sp.era)).map((e) => e.slice(0, 20)),
    works: uniq(all(sp.work)),
  };
}

// 작품에 달린 조건(글에는 직접 없는 것)
export const hasWorkCond = (c: Conditions) => Boolean(c.lead) || c.genres.length + c.eras.length + c.works.length > 0;
export const hasCond = (c: Conditions) => Boolean(c.q) || c.nations.length > 0 || hasWorkCond(c);

export function conditionParams(c: Conditions, drop: CondDrop = {}): URLSearchParams {
  const u = new URLSearchParams();
  if (c.q && !drop.q) u.set("q", c.q);
  if (c.lead && !drop.lead) u.set("lead", c.lead);
  for (const g of c.genres) if (g !== drop.genre) u.append("genre", g);
  for (const n of c.nations) if (n !== drop.nation) u.append("nation", String(n));
  for (const e of c.eras) if (e !== drop.era) u.append("era", e);
  for (const w of c.works) if (w !== drop.work) u.append("work", w);
  return u;
}

export function conditionHref(base: string, c: Conditions, drop: CondDrop = {}): string {
  const s = conditionParams(c, drop).toString();
  return s ? `${base}?${s}` : base;
}

type CondWork = { id: string; genres: string[] | null; era: string | null; protagonist: string | null };
// 조건에 맞는 작품 번호. 같은 종류 안에서는 하나라도, 종류끼리는 모두 맞아야 한다.
export function matchWorkIds(list: CondWork[], c: Conditions): string[] {
  return list
    .filter((w) => !c.lead || w.protagonist === c.lead)
    .filter((w) => !c.genres.length || (w.genres ?? []).some((g) => c.genres.includes(g)))
    .filter((w) => !c.eras.length || (w.era !== null && c.eras.includes(w.era)))
    .filter((w) => !c.works.length || c.works.includes(w.id))
    .map((w) => w.id);
}

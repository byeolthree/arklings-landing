// 운영자 표의 정렬·쪽·검색 조건을 주소(GET)로 주고받는 공통 도구. 머리글을 누르면 오름차순·내림차순이 바뀐다.
export type TableQuery = { sort: string; dir: "asc" | "desc"; page: number; q: string; f: Record<string, string> };
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseTable(sp: SP, sorts: readonly string[], defSort: string, filterKeys: readonly string[] = []): TableQuery {
  const sort = sorts.includes(one(sp.sort)) ? one(sp.sort) : defSort;
  const dir = one(sp.dir) === "asc" ? "asc" : "desc";
  const page = Math.max(1, Math.min(10000, Math.trunc(Number(one(sp.page))) || 1));
  const q = one(sp.q).trim().slice(0, 60);
  const f: Record<string, string> = {};
  for (const k of filterKeys) f[k] = one(sp[k]).slice(0, 60);
  return { sort, dir, page, q, f };
}

export function tableHref(base: string, q: TableQuery, over: Partial<{ sort: string; dir: "asc" | "desc"; page: number }> = {}): string {
  const p = new URLSearchParams();
  p.set("sort", over.sort ?? q.sort);
  p.set("dir", over.dir ?? q.dir);
  if (over.page && over.page > 1) p.set("page", String(over.page));
  if (q.q) p.set("q", q.q);
  for (const [k, v] of Object.entries(q.f)) if (v) p.set(k, v);
  return `${base}?${p.toString()}`;
}

// 검색 글자에서 쉼표·괄호·% 같은 것을 뺀다(PostgREST or 조건이 깨지지 않게).
export const safeLike = (s: string) => s.replace(/[%,()*\\_"']/g, " ").trim();

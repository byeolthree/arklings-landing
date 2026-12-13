// 킹덤 검색 결과 화면의 순수 규칙(검색어 강조 나누기, 정렬, 탭·정렬 값 읽기). 화면·DB 없이 시험할 수 있다.
export type SearchTab = "all" | "post" | "story" | "producer";
export type SearchSort = "rel" | "new" | "pop";

export const parseTab = (v: string | undefined): SearchTab => (v === "post" || v === "story" || v === "producer" ? v : "all");
export const parseSort = (v: string | undefined): SearchSort => (v === "new" || v === "pop" ? v : "rel");

// 글을 검색어 앞·중간·뒤로 나눈다. 대소문자는 구분하지 않고, 검색어가 비면 통째로 한 덩어리다.
export function splitHighlight(text: string, q: string): { t: string; hit: boolean }[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [{ t: text, hit: false }];
  const hay = text.toLowerCase();
  const out: { t: string; hit: boolean }[] = [];
  let at = 0;
  for (;;) {
    const i = hay.indexOf(needle, at);
    if (i < 0) break;
    if (i > at) out.push({ t: text.slice(at, i), hit: false });
    out.push({ t: text.slice(i, i + needle.length), hit: true });
    at = i + needle.length;
  }
  if (at < text.length) out.push({ t: text.slice(at), hit: false });
  return out.length ? out : [{ t: text, hit: false }];
}

type Sortable = { body: string; created_at: string; like_count: number; comment_count: number };
const time = (iso: string) => new Date(iso).getTime();

// 관련순: 검색어가 본문에 있는 글 먼저, 그다음 최신순(DB에 관련도 점수가 없어 이렇게 정했다). 새 배열을 돌려준다.
export function sortPosts<T extends Sortable>(posts: T[], sort: SearchSort, q: string): T[] {
  const needle = q.trim().toLowerCase();
  const byNew = (a: T, b: T) => time(b.created_at) - time(a.created_at);
  const copy = [...posts];
  if (sort === "new") return copy.sort(byNew);
  if (sort === "pop") return copy.sort((a, b) => b.like_count + b.comment_count - (a.like_count + a.comment_count) || byNew(a, b));
  const has = (p: T) => (needle && p.body.toLowerCase().includes(needle) ? 1 : 0);
  return copy.sort((a, b) => has(b) - has(a) || byNew(a, b));
}

// 긴 글 판단: 카드에서 「더 보기」를 보일지
export const isLongText = (body: string) => body.length > 110 || body.split("\n").length > 3;

// 스토리·킹덤 시안이 같이 쓰는 샘플. 로그인·DB와 연결하지 않는다.
// [스토리 제목]·[작가 이름]·[N]·[숫자]는 시안 HTML에 그대로 있는 자리 표시다.

import { one } from "@/lib/utils";

export type NationGroup = "silla" | "goguryeo" | "baekje" | "other";

export type RankChange =
  | { kind: "up"; amount: number; aria: string }
  | { kind: "down"; amount: number; aria: string }
  | { kind: "flat"; aria: string }
  | { kind: "new"; aria: string };

export type StoryWork = {
  id: string;
  title: string;
  author: string;
  genres: string[];
  nations: string[];
  status: "연재 중" | "완결";
  /** 연재 중일 때만. 예: 매주 금 */
  schedule: string | null;
  /** 연재는 「최신 [N]화」, 완결은 「총 [N]화」. [N]은 시안에 숫자가 없다. */
  episodeLabel: string;
  /** 카드 그림 칸 배경. 시안은 사진이 없고 색만 있다. */
  tone: string;
  creditsLabel: string;
  producersLabel: string;
  rankChange: RankChange | null;
  /** 시안 「인기순」에 놓인 순서. 0이 맨 앞. */
  popularOrder: number;
  /**
   * 시안에 날짜가 없다. 「최신순」만 목록 순서의 반대로 보이게 하려고 둔 임시 값이며 화면 글자로는 쓰지 않는다.
   * 0이 가장 최근.
   */
  latestOrder: number;
};

export const GENRES = ["역사 판타지", "궁중", "전쟁", "로맨스", "신화"] as const;

export const NATIONS: { name: string; group: NationGroup }[] = [
  { name: "사로국", group: "silla" },
  { name: "구야국", group: "silla" },
  { name: "압독국", group: "silla" },
  { name: "부여", group: "goguryeo" },
  { name: "동옥저", group: "goguryeo" },
  { name: "동예", group: "goguryeo" },
  { name: "십제국", group: "baekje" },
  { name: "목지국", group: "baekje" },
  { name: "건마국", group: "baekje" },
  { name: "탐라", group: "other" },
  { name: "읍루", group: "other" },
];

/** 나라 태그. 테두리만 있고 채움은 없다. 백제는 테두리 #D89A24, 글자 #9A6A12. */
export function nationColors(group: NationGroup): { border: string; text: string } {
  if (group === "silla") return { border: "#a61e5c", text: "#a61e5c" };
  if (group === "goguryeo") return { border: "#1f5a66", text: "#1f5a66" };
  if (group === "baekje") return { border: "#D89A24", text: "#9A6A12" };
  return { border: "#574a50", text: "#574a50" };
}

export function nationGroup(name: string): NationGroup {
  return NATIONS.find((n) => n.name === name)?.group ?? "other";
}

const PLACE_AUTHOR = "[작가 이름]";
const PLACE_NUM = "[숫자]";

export const WORKS: StoryWork[] = [
  {
    id: "akui-kkot",
    title: "악의 꽃",
    author: PLACE_AUTHOR,
    genres: ["역사 판타지", "궁중"],
    nations: ["사로국", "압독국"],
    status: "연재 중",
    schedule: "매주 금",
    episodeLabel: "최신 [N]화",
    tone: "#a61e5c",
    creditsLabel: PLACE_NUM,
    producersLabel: PLACE_NUM,
    rankChange: { kind: "up", amount: 2, aria: "2계단 오름" },
    popularOrder: 0,
    latestOrder: 5,
  },
  {
    id: "sadaham",
    title: "사다함의 꿈",
    author: PLACE_AUTHOR,
    genres: ["전쟁", "역사 판타지"],
    nations: ["구야국", "사로국"],
    status: "연재 중",
    schedule: "매주 화",
    episodeLabel: "최신 [N]화",
    tone: "#5f7c99",
    creditsLabel: PLACE_NUM,
    producersLabel: PLACE_NUM,
    rankChange: { kind: "down", amount: 1, aria: "1계단 내림" },
    popularOrder: 1,
    latestOrder: 4,
  },
  {
    id: "one-dream",
    title: "단 하나의 꿈",
    author: PLACE_AUTHOR,
    genres: ["로맨스", "신화"],
    nations: ["십제국", "목지국"],
    status: "완결",
    schedule: null,
    episodeLabel: "총 [N]화",
    tone: "#6f8a7a",
    creditsLabel: PLACE_NUM,
    producersLabel: PLACE_NUM,
    rankChange: { kind: "flat", aria: "변동 없음" },
    popularOrder: 2,
    latestOrder: 3,
  },
  {
    id: "story-4",
    title: "[스토리 제목]",
    author: PLACE_AUTHOR,
    genres: ["신화"],
    nations: ["부여", "동예"],
    status: "연재 중",
    schedule: "매주 수",
    episodeLabel: "최신 [N]화",
    tone: "#1f5a66",
    creditsLabel: PLACE_NUM,
    producersLabel: PLACE_NUM,
    rankChange: { kind: "new", aria: "새로 진입" },
    popularOrder: 3,
    latestOrder: 2,
  },
  {
    id: "story-5",
    title: "[스토리 제목]",
    author: PLACE_AUTHOR,
    genres: ["궁중"],
    nations: ["탐라"],
    status: "완결",
    schedule: null,
    episodeLabel: "총 [N]화",
    tone: "#d89a24",
    creditsLabel: PLACE_NUM,
    producersLabel: PLACE_NUM,
    rankChange: null,
    popularOrder: 4,
    latestOrder: 1,
  },
  {
    id: "story-6",
    title: "[스토리 제목]",
    author: PLACE_AUTHOR,
    genres: ["전쟁"],
    nations: ["건마국"],
    status: "연재 중",
    schedule: "매주 일",
    episodeLabel: "최신 [N]화",
    tone: "#574a50",
    creditsLabel: PLACE_NUM,
    producersLabel: PLACE_NUM,
    rankChange: null,
    popularOrder: 5,
    latestOrder: 0,
  },
];

export type StorySort = "인기순" | "최신순" | "완결";

export type StoryQuery = {
  /** null이면 샘플 전부(6편, 시안 W1). 1 이상이면 앞에서 그만큼만. */
  count: number | null;
  q: string;
  genre: string | null;
  nations: string[];
  sort: StorySort;
};

export function parseStoryQuery(sp: Record<string, string | string[] | undefined>): StoryQuery {
  const countRaw = one(sp.count);
  const countNum = countRaw ? Number.parseInt(countRaw, 10) : Number.NaN;
  const count = Number.isFinite(countNum) && countNum >= 1 ? countNum : null;
  const genreRaw = one(sp.genre) ?? "";
  const genre = (GENRES as readonly string[]).includes(genreRaw) ? genreRaw : null;
  const nationNames = new Set(NATIONS.map((n) => n.name));
  const nations = (one(sp.nation) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((n, i, arr) => nationNames.has(n) && arr.indexOf(n) === i);
  const sortRaw = one(sp.sort);
  const sort: StorySort = sortRaw === "최신순" || sortRaw === "완결" ? sortRaw : "인기순";
  return { count, q: (one(sp.q) ?? "").slice(0, 80), genre, nations, sort };
}

export function storyHref(q: StoryQuery, patch: Partial<StoryQuery> = {}): string {
  const next: StoryQuery = { ...q, ...patch };
  const params = new URLSearchParams();
  if (next.count != null) params.set("count", String(next.count));
  const text = next.q.trim();
  if (text) params.set("q", text);
  if (next.genre) params.set("genre", next.genre);
  if (next.nations.length) {
    const ordered = NATIONS.map((n) => n.name).filter((n) => next.nations.includes(n));
    params.set("nation", ordered.join(","));
  }
  if (next.sort !== "인기순") params.set("sort", next.sort);
  const s = params.toString();
  return s ? `/dev-preview/stories?${s}` : "/dev-preview/stories";
}

/** 주소의 count로 고른 작품 묶음. 검색·필터보다 먼저 자른다. */
export function storyUniverse(count: number | null): StoryWork[] {
  if (count == null) return WORKS;
  return WORKS.slice(0, count);
}

export function filterWorks(works: StoryWork[], q: StoryQuery): StoryWork[] {
  const text = q.q.trim();
  const filtered = works.filter((w) => {
    if (q.genre && !w.genres.includes(q.genre)) return false;
    if (q.nations.length > 0 && !q.nations.some((n) => w.nations.includes(n))) return false;
    if (text && !w.title.includes(text) && !w.author.includes(text)) return false;
    if (q.sort === "완결" && w.status !== "완결") return false;
    return true;
  });
  const sorted = [...filtered];
  if (q.sort === "최신순") sorted.sort((a, b) => a.latestOrder - b.latestOrder);
  else sorted.sort((a, b) => a.popularOrder - b.popularOrder);
  return sorted;
}

export function cardMeta(work: StoryWork): string {
  if (work.status === "완결") return `${work.author} · 완결 · ${work.episodeLabel}`;
  return `${work.author} · 연재 중 · ${work.episodeLabel} · ${work.schedule ?? ""}`;
}

export function topMeta(work: StoryWork): string {
  const genre = work.genres[0] ?? "";
  if (work.status === "완결") return `${genre} · 완결`;
  return `${genre} · 연재 중 · ${work.schedule ?? ""}`;
}

export function findWork(id: string): StoryWork | undefined {
  return WORKS.find((w) => w.id === id);
}

/** 티저 위 연재 줄. 악의 꽃만 시안이 「매주 금요일」로 적는다. */
export function heroStatus(work: StoryWork): string {
  if (work.id === "akui-kkot") return "연재 중 · 최신 [N]화 · 매주 금요일";
  if (work.status === "완결") return `완결 · ${work.episodeLabel}`;
  return `연재 중 · ${work.episodeLabel} · ${work.schedule ?? ""}`;
}

export const STORY_SYNOPSIS = "[전체 줄거리. 작가가 쓴 글이 들어갑니다.]";

export const EPISODE_TOTAL = 100;
export const EPISODE_PAGE_SIZE = 10;
export const EPISODE_PAGE_COUNT = 10;

export type EpisodeBadge = { bg: string; fg: string; free: boolean };

/** 1화만 무료·분홍, 짝수는 청록, 그 밖 홀수는 먼지빛. 시안 스크립트와 같다. */
export function episodeBadge(n: number): EpisodeBadge {
  if (n === 1) return { bg: "#f5ecf0", fg: "#a61e5c", free: true };
  if (n % 2 === 0) return { bg: "#e3edef", fg: "#1f5a66", free: false };
  return { bg: "#e8edf3", fg: "#4a6582", free: false };
}

export function episodeNumbers(sort: "old" | "new", page: number): number[] {
  const all = Array.from({ length: EPISODE_TOTAL }, (_, i) => i + 1);
  const ordered = sort === "new" ? [...all].reverse() : all;
  const start = (page - 1) * EPISODE_PAGE_SIZE;
  return ordered.slice(start, start + EPISODE_PAGE_SIZE);
}

export const PICK_KINDS = ["밈", "자문", "2차 창작 제품"] as const;
export type PickKind = (typeof PICK_KINDS)[number];
export const PICK_COUNT = 3;

export type RelatedCard = {
  id: string;
  reason: string;
  tone: string;
  badge: string;
};

export const READ_PARAS_START = [
  "새벽 안개가 사로의 성벽을 타고 내려왔다. 대장간 굴뚝에서는 아직 연기가 오르지 않았다.",
  "아라는 풀무 앞에 쪼그려 앉아 귀를 기울였다. 쇠는 식으면서 저마다 다른 소리를 냈다. 오늘 들리는 소리는 어딘가 어긋나 있었다.",
  "「또 그 소리를 듣는구나.」 등 뒤에서 아버지의 목소리가 들렸다. 아라는 대답 대신 식어 가는 칼날을 집게로 들어 올렸다.",
] as const;

export const READ_PARAS_MID = [
  "칼날 한가운데, 눈으로는 보이지 않는 금이 가 있었다. 아라는 그 금이 어디서 시작되었는지 알 것 같았다.",
  "그날 오후, 이웃 나라의 사신이 대장간 문을 두드렸다. 사신은 칼을 보러 온 것이 아니었다. 그는 아라의 얼굴을 오래 바라보았다.",
  "「봄 교역선이 떠나기 전에, 왕께서 이 아이를 보고자 하십니다.」",
  "아버지의 손이 멈췄다. 풀무의 바람 소리만 대장간 안을 채웠다.",
  "아라는 칼날을 물통에 담갔다. 쉭, 하는 소리와 함께 김이 올랐다. 금 간 소리는 물속에서도 사라지지 않았다.",
  "사신은 대답을 기다리지 않고 문턱에 서서 대장간 안을 천천히 둘러보았다. 벽에 걸린 낫과 호미, 아직 식지 않은 쇳덩이, 그리고 구석에 세워 둔 부러진 칼 한 자루까지 하나도 놓치지 않는 눈이었다.",
  "「이 아이가 만든 것입니까.」 사신이 부러진 칼을 가리켰다. 아버지는 대답하지 않았다. 아라가 먼저 입을 열었다. 「제가 담금질하다 금이 갔습니다. 다시 벼리면 됩니다.」",
] as const;

export const NEXT_EPISODE_FROM = 3;
export const NEXT_EPISODE_TO = 52;
export const NEXT_EPISODE_PAGE = 5;

export function nextEpisodeNumbers(page: number): number[] {
  const all = Array.from({ length: NEXT_EPISODE_TO - NEXT_EPISODE_FROM + 1 }, (_, i) => NEXT_EPISODE_FROM + i);
  const start = (page - 1) * NEXT_EPISODE_PAGE;
  return all.slice(start, start + NEXT_EPISODE_PAGE);
}

export function readHref(workId: string, episode: number): string {
  return `/dev-preview/stories/${workId}/read/${episode}`;
}

/** 시안은 악의 꽃 홈에만 같은 세계 카드 두 장을 그린다. 카드에는 나라 글자가 없다. */
export function relatedStories(workId: string): RelatedCard[] {
  if (workId !== "akui-kkot") return [];
  return [
    { id: "sadaham", reason: "같은 인물", tone: "#5f7c99", badge: "#4a6582" },
    { id: "one-dream", reason: "같은 나라", tone: "#6f8a7a", badge: "#4f6a5b" },
  ];
}

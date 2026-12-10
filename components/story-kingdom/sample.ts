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

/** 스토리 홈 부제. 악의 꽃만 시안이 「매주 금요일」로 적는다. 다른 작품은 목록 시안의 말을 그대로 쓴다. */
export function homeMeta(work: StoryWork): string {
  if (work.id === "akui-kkot") return `${work.author} · 연재 중 · 매주 금요일`;
  if (work.status === "완결") return `${work.author} · 완결 · ${work.episodeLabel}`;
  return `${work.author} · 연재 중 · ${work.schedule ?? ""}`;
}

export const STORY_SYNOPSIS = "[전체 줄거리. 작가가 쓴 글이 들어갑니다.]";
export const EPISODE_COUNT_LABEL = "[개수]";

export type StoryEpisode = {
  n: number;
  title: string;
  blurb: string;
  access: "무료" | "이용권";
};

export const STORY_EPISODES: StoryEpisode[] = [
  { n: 1, title: "[회차 제목]", blurb: "[회차 소개 한 줄]", access: "무료" },
  { n: 2, title: "[회차 제목]", blurb: "[회차 소개 한 줄]", access: "이용권" },
  { n: 3, title: "[회차 제목]", blurb: "[회차 소개 한 줄]", access: "이용권" },
  { n: 4, title: "[회차 제목]", blurb: "[회차 소개 한 줄]", access: "이용권" },
  { n: 5, title: "[회차 제목]", blurb: "[회차 소개 한 줄]", access: "이용권" },
];

export const FAN_KINDS = ["밈", "자문", "2차 창작 제품"] as const;
export type FanKind = (typeof FAN_KINDS)[number];

export type FanWork = {
  tone: string;
  title: string;
  nickname: string;
  nation: string;
  likes: string;
  price?: string;
};

const FAN_TONES = ["#a61e5c", "#5f7c99", "#6f8a7a"];

export function fanWorks(kind: FanKind): FanWork[] {
  return FAN_TONES.map((tone) => ({
    tone,
    title: "[제목]",
    nickname: "[닉네임]",
    nation: "사로국",
    likes: "[수]",
    ...(kind === "2차 창작 제품" ? { price: "[가격]" } : {}),
  }));
}

export type RelatedCard = {
  id: string;
  reason: string;
  tone: string;
  nations: string[];
};

/** 시안은 악의 꽃 홈에만 같은 세계 카드 두 장을 그린다. */
export function relatedStories(workId: string): RelatedCard[] {
  if (workId !== "akui-kkot") return [];
  return [
    { id: "sadaham", reason: "같은 인물", tone: "#5f7c99", nations: ["구야국", "사로국"] },
    { id: "story-4", reason: "같은 나라", tone: "#1f5a66", nations: ["사로국"] },
  ];
}

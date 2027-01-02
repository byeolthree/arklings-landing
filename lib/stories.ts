// 웹 스토리·킹덤·프로듀서 화면이 서울 DB(앱과 같은 표)를 읽는 함수를 모은 한 곳이다. (2026-12-12)
// 표·열 이름은 supabase/migrations/0038~0043 그대로이고, 화면 쪽 이름으로 바꾸는 일은 이 파일 안에서만 한다.
// 읽기만 한다. 로그인한 본인 연결(createAuthClient)로 읽으므로 DB 규칙(RLS)이 그대로 적용된다
// (공개된 작품만, 무료 회차 본문은 누구나, 유료 회차 본문은 연 사람만). 서버 전용 열쇠는 쓰지 않는다.
// DB가 안 읽히면 오류를 돌려주고, 샘플로 대신 채우지 않는다.
import { getCurrentUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";

export type Loaded<T> = { ok: true; data: T } | { ok: false; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID.test(v);

export type Lineage = "silla" | "goguryeo" | "baekje" | "etc";
export type Nation = { id: number; code: string; name: string; lineage: Lineage };

export type WorkRow = {
  id: string;
  author_id: string | null;
  title: string;
  synopsis: string;
  status: "serializing" | "completed";
  serial_day: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun" | null;
  genres: string[];
  teaser_youtube_id: string | null;
  cover_path: string | null;
  is_published: boolean;
  first_published_at: string | null;
  created_at: string;
  // 0046이 더한 칸(운영자 화면 A3). 앱이 읽는 값이라 비어 있을 수 있다.
  era?: string | null;
  protagonist?: "queen" | "king" | null;
  teaser_video_path?: string | null;
  teaser_thumb_x?: number | string | null;
  teaser_thumb_y?: number | string | null;
};

export type WorkCard = WorkRow & {
  authorName: string;
  nations: Nation[];
  latestEpisodeNo: number | null; // 공개된 회차 중 가장 큰 번호
  publishedEpisodeCount: number;
  creditTotal: number; // work_popularity.credit_total (추천 크레딧 합)
  recommenderCount: number; // work_popularity.recommender_count (추천한 프로듀서 수)
};

export type EpisodeRow = {
  id: string;
  work_id: string;
  episode_no: number;
  title: string;
  intro: string;
  access: "free" | "pass";
  published_at: string | null;
  paragraph_count: number;
};

export const DAY_KO: Record<string, string> = { mon: "월", tue: "화", wed: "수", thu: "목", fri: "금", sat: "토", sun: "일" };

const WORK_COLS = "id, author_id, title, synopsis, status, serial_day, genres, teaser_youtube_id, cover_path, is_published, first_published_at, created_at, era, protagonist, teaser_video_path, teaser_thumb_x, teaser_thumb_y";
const EP_COLS = "id, work_id, episode_no, title, intro, access, published_at, paragraph_count";

export const fail = (e: unknown): { ok: false; message: string } => ({
  ok: false,
  message: e instanceof Error && e.message ? e.message : "데이터를 읽지 못했습니다.",
});
// PostgREST 오류 객체는 Error가 아니라서 메시지만 꺼내 쓴다
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? ([] as unknown)) as T;
}

export async function listNations(): Promise<Loaded<Nation[]>> {
  try {
    const sb = await createAuthClient();
    const rows = must(await sb.from("nations").select("id, code, name, lineage").eq("is_active", true).order("sort_order")) as Nation[];
    return { ok: true, data: rows };
  } catch (e) {
    return fail(e);
  }
}

// 작품 줄 여러 개에 작가 이름·나라·회차 수·추천 수를 붙인다(표마다 한 번씩만 읽는다)
export async function decorate(rows: WorkRow[]): Promise<WorkCard[]> {
  if (rows.length === 0) return [];
  const sb = await createAuthClient();
  const ids = rows.map((r) => r.id);
  const authorIds = Array.from(new Set(rows.map((r) => r.author_id).filter((v): v is string => !!v)));
  const [nationsRes, linkRes, epRes, popRes, profRes] = await Promise.all([
    sb.from("nations").select("id, code, name, lineage"),
    sb.from("story_work_nations").select("work_id, nation_id").in("work_id", ids),
    sb.from("story_episodes").select("work_id, episode_no").eq("is_published", true).in("work_id", ids),
    sb.from("work_popularity").select("work_id, credit_total, recommender_count").in("work_id", ids),
    authorIds.length ? sb.from("profiles").select("id, display_name").in("id", authorIds) : Promise.resolve({ data: [] as { id: string; display_name: string }[], error: null }),
  ]);
  const nations = new Map((must(nationsRes) as Nation[]).map((n) => [n.id, n]));
  const links = must(linkRes) as { work_id: string; nation_id: number }[];
  const eps = must(epRes) as { work_id: string; episode_no: number }[];
  const pops = new Map((must(popRes) as { work_id: string; credit_total: number | string; recommender_count: number | string }[]).map((p) => [p.work_id, p]));
  const names = new Map((must(profRes) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  return rows.map((w) => {
    const mine = eps.filter((e) => e.work_id === w.id);
    const pop = pops.get(w.id);
    return {
      ...w,
      authorName: (w.author_id && names.get(w.author_id)) || "",
      nations: links.filter((l) => l.work_id === w.id).map((l) => nations.get(l.nation_id)).filter((n): n is Nation => !!n),
      latestEpisodeNo: mine.length ? Math.max(...mine.map((e) => e.episode_no)) : null,
      publishedEpisodeCount: mine.length,
      creditTotal: Number(pop?.credit_total ?? 0),
      recommenderCount: Number(pop?.recommender_count ?? 0),
    };
  });
}

export type StoryListQuery = { q: string; genre: string; nations: string[]; sort: "popular" | "latest" | "completed" };

export type StoryListData = {
  all: number; // 공개된 작품 수(필터 전)
  works: WorkCard[]; // 필터·정렬을 거친 목록
  top: WorkCard[]; // 추천 크레딧이 있는 작품 앞 4개
  genres: string[]; // 공개 작품에 실제로 달린 장르(많은 순, 최대 8)
  nations: Nation[];
};

const popularCmp = (a: WorkCard, b: WorkCard) =>
  b.creditTotal - a.creditTotal || b.recommenderCount - a.recommenderCount || (b.first_published_at ?? "").localeCompare(a.first_published_at ?? "");

export async function loadStoryList(q: StoryListQuery): Promise<Loaded<StoryListData>> {
  try {
    const sb = await createAuthClient();
    // 운영자·작가로 로그인했을 때 비공개 작품이 섞이지 않게 공개 여부를 직접 거른다
    const rows = must(await sb.from("story_works").select(WORK_COLS).eq("is_published", true).order("first_published_at", { ascending: false }).limit(300)) as WorkRow[];
    const [cards, nationsRes] = await Promise.all([decorate(rows), listNations()]);
    const nations = nationsRes.ok ? nationsRes.data : [];
    const counts = new Map<string, number>();
    cards.forEach((c) => c.genres.forEach((g) => counts.set(g, (counts.get(g) ?? 0) + 1)));
    const genres = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([g]) => g);
    const needle = q.q.trim().toLowerCase();
    let list = cards.filter((c) => {
      if (needle && !(c.title.toLowerCase().includes(needle) || c.authorName.toLowerCase().includes(needle))) return false;
      if (q.genre && !c.genres.includes(q.genre)) return false;
      if (q.nations.length && !c.nations.some((n) => q.nations.includes(n.code))) return false;
      if (q.sort === "completed" && c.status !== "completed") return false;
      return true;
    });
    list = [...list].sort(q.sort === "popular" ? popularCmp : (a, b) => (b.first_published_at ?? "").localeCompare(a.first_published_at ?? ""));
    const top = [...cards].filter((c) => c.creditTotal > 0).sort(popularCmp).slice(0, 4);
    return { ok: true, data: { all: cards.length, works: list, top, genres, nations } };
  } catch (e) {
    return fail(e);
  }
}

export type RelatedWork = { id: string; title: string; kind: "same_character" | "same_nation" };
export type FanPost = {
  id: string;
  authorId: string;
  liked: boolean; // 로그인한 사람이 이미 좋아요를 눌렀는지(비로그인이면 false)
  body: string;
  created_at: string;
  like_count: number;
  comment_count: number;
  nickname: string;
  nation: Nation | null;
  media: { kind: "image" | "video"; file_path: string | null; youtube_id: string | null }[];
};
export type StoryHomeData = {
  work: WorkCard;
  related: RelatedWork[];
  memes: FanPost[]; // 이 작품에 태그된 킹덤 밈 글
  unlockedEpisodeIds: string[]; // 로그인한 사람이 이미 연 회차(없으면 빈 목록)
};

export async function loadStoryHome(id: string): Promise<Loaded<StoryHomeData | null>> {
  try {
    if (!isUuid(id)) return { ok: true, data: null };
    const sb = await createAuthClient();
    const rows = must(await sb.from("story_works").select(WORK_COLS).eq("id", id).limit(1)) as WorkRow[];
    if (rows.length === 0) return { ok: true, data: null };
    const [work] = await decorate(rows);
    // episode_unlocks·reading_progress는 DB가 로그인한 사람에게만 읽기를 열어 두었다(0040). 로그아웃이면 읽지 않고 빈 목록으로 둔다.
    const user = await getCurrentUser();
    const [relRes, unlockRes, tagRes] = await Promise.all([
      sb.from("story_work_relations").select("related_work_id, kind").eq("work_id", id),
      user ? sb.from("episode_unlocks").select("episode_id").eq("work_id", id) : Promise.resolve({ data: [], error: null }), // 본인 줄만 읽힌다
      sb.from("kingdom_post_works").select("post_id").eq("work_id", id).limit(60),
    ]);
    const rels = must(relRes) as { related_work_id: string; kind: RelatedWork["kind"] }[];
    let related: RelatedWork[] = [];
    if (rels.length) {
      const tr = must(await sb.from("story_works").select("id, title").eq("is_published", true).in("id", rels.map((r) => r.related_work_id))) as { id: string; title: string }[];
      const t = new Map(tr.map((r) => [r.id, r.title]));
      related = rels.filter((r) => t.has(r.related_work_id)).map((r) => ({ id: r.related_work_id, title: t.get(r.related_work_id)!, kind: r.kind }));
    }
    const postIds = (must(tagRes) as { post_id: string }[]).map((r) => r.post_id);
    const memes = postIds.length ? await readPosts(postIds, { kind: "meme", limit: 6 }) : [];
    const unlockedEpisodeIds = (must(unlockRes) as { episode_id: string }[]).map((r) => r.episode_id);
    return { ok: true, data: { work, related, memes, unlockedEpisodeIds } };
  } catch (e) {
    return fail(e);
  }
}

export type EpisodePage = { total: number; rows: EpisodeRow[] };
export async function loadEpisodePage(workId: string, sort: "old" | "new", page: number, size: number): Promise<Loaded<EpisodePage>> {
  try {
    const sb = await createAuthClient();
    const from = (page - 1) * size;
    const res = await sb
      .from("story_episodes")
      .select(EP_COLS, { count: "exact" })
      .eq("work_id", workId)
      .eq("is_published", true)
      .order("episode_no", { ascending: sort === "old" })
      .range(from, from + size - 1);
    return { ok: true, data: { total: res.count ?? 0, rows: must(res) as EpisodeRow[] } };
  } catch (e) {
    return fail(e);
  }
}

export type NextEpisode = { episode_no: number; title: string; intro: string; access: "free" | "pass"; open: boolean };
export type ReadData = {
  work: { id: string; title: string; authorName: string; coverPath: string | null; creditTotal: number; isPublished: boolean };
  episode: EpisodeRow;
  paragraphs: { paragraph_no: number; body: string }[]; // 읽을 수 없는 회차(안 연 유료 회차)는 빈 목록
  locked: boolean; // 본문이 있어야 하는데 DB가 돌려주지 않은 경우(안 연 유료 회차)
  prevNo: number | null;
  nextNo: number | null;
  nextEpisodes: NextEpisode[]; // 이 회차 뒤의 공개 회차
  progress: { max_paragraph: number; last_paragraph: number } | null; // 로그인한 사람의 읽은 위치(앱에서 읽은 것도 같은 표)
};

export async function loadReadData(workId: string, no: number): Promise<Loaded<ReadData | null>> {
  try {
    if (!isUuid(workId) || !Number.isInteger(no) || no < 1) return { ok: true, data: null };
    const sb = await createAuthClient();
    const wr = must(await sb.from("story_works").select(WORK_COLS).eq("id", workId).limit(1)) as WorkRow[];
    if (wr.length === 0) return { ok: true, data: null };
    const [work] = await decorate(wr);
    const all = must(
      await sb.from("story_episodes").select(EP_COLS).eq("work_id", workId).eq("is_published", true).order("episode_no", { ascending: true }).limit(1000),
    ) as EpisodeRow[];
    const episode = all.find((e) => e.episode_no === no);
    if (!episode) return { ok: true, data: null };
    const user = await getCurrentUser();
    const none = Promise.resolve({ data: [], error: null });
    const [parRes, unlockRes, progRes] = await Promise.all([
      sb.from("story_paragraphs").select("paragraph_no, body").eq("episode_id", episode.id).order("paragraph_no", { ascending: true }),
      user ? sb.from("episode_unlocks").select("episode_id").eq("work_id", workId) : none,
      user ? sb.from("reading_progress").select("max_paragraph, last_paragraph").eq("episode_id", episode.id).limit(1) : none,
    ]);
    const paragraphs = must(parRes) as { paragraph_no: number; body: string }[];
    const opened = new Set((must(unlockRes) as { episode_id: string }[]).map((r) => r.episode_id));
    const prog = (must(progRes) as { max_paragraph: number; last_paragraph: number }[])[0] ?? null;
    const before = all.filter((e) => e.episode_no < no);
    const after = all.filter((e) => e.episode_no > no);
    return {
      ok: true,
      data: {
        work: { id: work.id, title: work.title, authorName: work.authorName, coverPath: work.cover_path, creditTotal: work.creditTotal, isPublished: work.is_published },
        episode,
        paragraphs,
        locked: paragraphs.length === 0 && episode.paragraph_count > 0,
        prevNo: before.length ? before[before.length - 1].episode_no : null,
        nextNo: after.length ? after[0].episode_no : null,
        nextEpisodes: after.map((e) => ({ episode_no: e.episode_no, title: e.title, intro: e.intro, access: e.access, open: e.access === "free" || opened.has(e.id) })),
        progress: prog,
      },
    };
  } catch (e) {
    return fail(e);
  }
}

// 킹덤 글 읽기 — 스토리 홈의 「팬들이 만든」과 킹덤 피드가 같이 쓴다. 숨긴 글은 뺀다.
export async function readPosts(ids: string[] | null, opt: { kind?: "post" | "meme"; limit: number; nation?: number }): Promise<FanPost[]> {
  const sb = await createAuthClient();
  let q = sb.from("kingdom_posts").select("id, author_id, nation_id, kind, body, like_count, comment_count, created_at").is("hidden_at", null).order("created_at", { ascending: false }).limit(opt.limit);
  if (ids) q = q.in("id", ids);
  if (opt.kind) q = q.eq("kind", opt.kind);
  if (opt.nation) q = q.eq("nation_id", opt.nation);
  type PostRow = { id: string; author_id: string; nation_id: number; body: string; like_count: number; comment_count: number; created_at: string };
  // 글 번호를 이미 알면(ids) 그림·좋아요는 글을 기다리지 않고 함께 읽는다. 모르면 글을 읽은 뒤에 읽는다.
  const postsRead = Promise.resolve(q).then((r) => must(r) as PostRow[]);
  const pidRead = ids ? Promise.resolve(ids) : postsRead.then((ps) => ps.map((p) => p.id));
  const none = { data: [], error: null };
  const [posts, nationRes, profRes, mediaRes, likeRes] = await Promise.all([
    postsRead,
    sb.from("nations").select("id, code, name, lineage"),
    postsRead.then(async (ps) => (ps.length ? sb.from("producer_profiles").select("user_id, nickname").in("user_id", Array.from(new Set(ps.map((p) => p.author_id)))) : none)),
    pidRead.then(async (pid) => (pid.length ? sb.from("kingdom_post_media").select("post_id, position, kind, file_path, youtube_id").in("post_id", pid).order("position") : none)),
    // kingdom_likes는 로그인한 사람에게만 열려 있다(0041)
    Promise.all([pidRead, getCurrentUser()]).then(async ([pid, viewer]) => (viewer && pid.length ? sb.from("kingdom_likes").select("post_id").eq("user_id", viewer.id).in("post_id", pid) : none)),
  ]);
  if (posts.length === 0) return [];
  const likedIds = new Set((must(likeRes) as { post_id: string }[]).map((l) => l.post_id));
  const nick = new Map((must(profRes) as { user_id: string; nickname: string }[]).map((p) => [p.user_id, p.nickname]));
  const nat = new Map((must(nationRes) as Nation[]).map((n) => [n.id, n]));
  const media = must(mediaRes) as { post_id: string; kind: "image" | "video"; file_path: string | null; youtube_id: string | null }[];
  return posts.map((p) => ({
    id: p.id,
    authorId: p.author_id,
    liked: likedIds.has(p.id),
    body: p.body,
    created_at: p.created_at,
    like_count: p.like_count,
    comment_count: p.comment_count,
    nickname: nick.get(p.author_id) ?? "",
    nation: nat.get(p.nation_id) ?? null,
    media: media.filter((m) => m.post_id === p.id),
  }));
}

// ---- 운영자 화면용 읽기(공개 여부와 상관없이 운영자에게 RLS가 열어 준 것을 읽는다) ----
export type AdminWorkRow = WorkRow & { episodeCount: number; creditTotal: number };
export async function loadAdminWorks(): Promise<Loaded<AdminWorkRow[]>> {
  try {
    const sb = await createAuthClient();
    // 작품 수 제한 없이 전부 읽는다(500개씩 이어서). 쪽 나누기는 화면(20개씩)이 한다.
    const rows: WorkRow[] = [];
    for (let from = 0; ; from += 500) {
      const part = must(await sb.from("story_works").select(WORK_COLS).order("created_at", { ascending: false }).order("id").range(from, from + 499)) as WorkRow[];
      rows.push(...part);
      if (part.length < 500) break;
    }
    // 회차·인기 표는 작품 번호를 주소에 싣고 읽으므로 100개씩 나눠 읽는다.
    const ids = rows.map((r) => r.id);
    const eps: { work_id: string }[] = [];
    const pops: { work_id: string; credit_total: number | string }[] = [];
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100);
      eps.push(...(must(await sb.from("story_episodes").select("work_id").in("work_id", part).limit(20000)) as { work_id: string }[]));
      pops.push(...(must(await sb.from("work_popularity").select("work_id, credit_total").in("work_id", part)) as { work_id: string; credit_total: number | string }[]));
    }
    const credit = new Map(pops.map((p) => [p.work_id, Number(p.credit_total) || 0]));
    return { ok: true, data: rows.map((r) => ({ ...r, episodeCount: eps.filter((e) => e.work_id === r.id).length, creditTotal: credit.get(r.id) ?? 0 })) };
  } catch (e) {
    return fail(e);
  }
}

export type AdminEpisode = EpisodeRow & { is_published: boolean; body: string };
export type AdminWorkDetail = { work: WorkRow; nationIds: number[]; nations: Nation[]; episodes: AdminEpisode[] };
export async function loadAdminWork(id: string): Promise<Loaded<AdminWorkDetail | null>> {
  try {
    if (!isUuid(id)) return { ok: true, data: null };
    const sb = await createAuthClient();
    const rows = must(await sb.from("story_works").select(WORK_COLS).eq("id", id).limit(1)) as WorkRow[];
    if (!rows.length) return { ok: true, data: null };
    const [linkRes, natRes, epRes] = await Promise.all([
      sb.from("story_work_nations").select("nation_id").eq("work_id", id),
      sb.from("nations").select("id, code, name, lineage").eq("is_active", true).order("sort_order"),
      sb.from("story_episodes").select(`${EP_COLS}, is_published`).eq("work_id", id).order("episode_no"),
    ]);
    const eps = must(epRes) as (EpisodeRow & { is_published: boolean })[];
    const pars = eps.length ? (must(await sb.from("story_paragraphs").select("episode_id, paragraph_no, body").in("episode_id", eps.map((e) => e.id)).order("paragraph_no")) as { episode_id: string; paragraph_no: number; body: string }[]) : [];
    return {
      ok: true,
      data: {
        work: rows[0],
        nationIds: (must(linkRes) as { nation_id: number }[]).map((r) => r.nation_id),
        nations: must(natRes) as Nation[],
        episodes: eps.map((e) => ({ ...e, body: pars.filter((p) => p.episode_id === e.id).map((p) => p.body).join("\n\n") })),
      },
    };
  } catch (e) {
    return fail(e);
  }
}

// 작품 폼에서 고를 장르·시대 목록(A8이 관리하는 taxonomy_items의 켜진 항목). 표가 비어 있으면 빈 목록이라 폼이 글자 입력으로 대신한다.
export async function loadTaxonomyOptions(): Promise<{ genres: string[]; eras: string[] }> {
  try {
    const sb = await createAuthClient();
    const r = await sb.from("taxonomy_items").select("kind, name").eq("is_active", true).order("sort_order").order("id");
    const rows = (r.error ? [] : (r.data ?? [])) as { kind: string; name: string }[];
    return { genres: rows.filter((x) => x.kind === "genre").map((x) => x.name), eras: rows.filter((x) => x.kind === "era").map((x) => x.name) };
  } catch {
    return { genres: [], eras: [] };
  }
}

// 킹덤(/kingdom)과 프로듀서(/producers) 화면이 서울 DB를 읽는 함수. 읽기만 한다. (2026-12-12)
// 표·열 이름은 supabase/migrations/0038~0043 그대로. 로그인한 본인 연결(createAuthClient)로 읽어 DB 규칙(RLS)이 적용된다.
// 숨긴 글(hidden_at)은 뺀다. DB가 안 읽히면 오류를 돌려주고 샘플로 채우지 않는다.
import { getCurrentUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { hasWorkCond, matchWorkIds, type Conditions } from "@/lib/kingdom-conditions";
import { fail, isUuid, loadTaxonomyOptions, must, readPosts, type FanPost, type Loaded, type Nation } from "@/lib/stories";

export type PostView = FanPost & { kind: "post" | "meme"; works: { id: string; title: string }[] };

// 글 번호로 글과 글에 붙은 작품을 함께 읽는다. 읽을 수 없는 작품(내린 작품)은 DB 규칙(RLS)이 null로 돌려주므로 빠진다.
async function readPostViews(ids: string[], limit: number, kinds: Map<string, "post" | "meme">): Promise<PostView[]> {
  if (ids.length === 0) return [];
  const sb = await createAuthClient();
  const [posts, linkRes] = await Promise.all([
    readPosts(ids, { limit }),
    sb.from("kingdom_post_works").select("post_id, story_works(id, title)").in("post_id", ids),
  ]);
  const links = must(linkRes) as unknown as { post_id: string; story_works: { id: string; title: string } | null }[];
  return posts.map((p) => ({
    ...p,
    kind: kinds.get(p.id) ?? "post",
    works: links.flatMap((l) => (l.post_id === p.id && l.story_works ? [l.story_works] : [])),
  }));
}

// 글 id를 먼저 골라(조건에 맞는 것만) 같은 방식으로 읽는다
async function pickIds(opt: { nations?: number[]; idIn?: string[]; author?: string; kind?: "post" | "meme"; q?: string; limit: number }): Promise<{ ids: string[]; kinds: Map<string, "post" | "meme"> }> {
  const sb = await createAuthClient();
  let authorIds: string[] | null = null;
  const q = (opt.q ?? "").trim().slice(0, 40);
  if (q) {
    const esc = q.replace(/[%_\\,()]/g, " ").trim();
    if (esc) {
      const profs = must(await sb.from("producer_profiles").select("user_id").ilike("nickname", `%${esc}%`).limit(200)) as { user_id: string }[];
      authorIds = profs.map((p) => p.user_id);
      let b = sb.from("kingdom_posts").select("id, kind").is("hidden_at", null);
      if (opt.nations?.length) b = b.in("nation_id", opt.nations);
      if (opt.idIn) b = b.in("id", opt.idIn);
      if (opt.author) b = b.eq("author_id", opt.author);
      if (opt.kind) b = b.eq("kind", opt.kind);
      const byBody = must(await b.ilike("body", `%${esc}%`).order("created_at", { ascending: false }).limit(opt.limit)) as { id: string; kind: "post" | "meme" }[];
      let byNick: { id: string; kind: "post" | "meme" }[] = [];
      if (authorIds.length) {
        let c = sb.from("kingdom_posts").select("id, kind").is("hidden_at", null).in("author_id", authorIds);
        if (opt.nations?.length) c = c.in("nation_id", opt.nations);
        if (opt.idIn) c = c.in("id", opt.idIn);
        if (opt.author) c = c.eq("author_id", opt.author);
        if (opt.kind) c = c.eq("kind", opt.kind);
        byNick = must(await c.order("created_at", { ascending: false }).limit(opt.limit)) as { id: string; kind: "post" | "meme" }[];
      }
      const m = new Map<string, "post" | "meme">();
      for (const r of [...byBody, ...byNick]) m.set(r.id, r.kind);
      return { ids: Array.from(m.keys()), kinds: m };
    }
  }
  let b = sb.from("kingdom_posts").select("id, kind").is("hidden_at", null).order("created_at", { ascending: false }).limit(opt.limit);
  if (opt.nations?.length) b = b.in("nation_id", opt.nations);
  if (opt.idIn) b = b.in("id", opt.idIn);
  if (opt.author) b = b.eq("author_id", opt.author);
  if (opt.kind) b = b.eq("kind", opt.kind);
  const rows = must(await b) as { id: string; kind: "post" | "meme" }[];
  return { ids: rows.map((r) => r.id), kinds: new Map(rows.map((r) => [r.id, r.kind])) };
}

export type NationScore = { nation: Nation; posts: number; comments: number; likes: number; total: number };
export type KingdomData = {
  nations: Nation[];
  weekly: NationScore[]; // 이번 주 활동이 많은 순(위 3개를 화면에 쓴다)
  mine: { nickname: string; nation: Nation | null; posts: number; likes: number; shares: number; credits: number } | null; // 로그인한 사람의 프로듀서 프로필(없으면 null)
  hot: { id: string; title: string; count: number }[]; // 글에 많이 붙은 스토리
  posts: PostView[];
  filterGenres: string[]; // 필터 창의 장르(운영자가 정한 목록 + 작품에 달린 것)
  filterEras: string[]; // 필터 창의 시대 배경
  filterWorks: { id: string; title: string }[]; // 공개된 작품
};

const PUB_LIMIT = 200;
type PubWork = { id: string; title: string; genres: string[] | null; era: string | null; protagonist: string | null };

// 마이스탯: 프로듀서 화면(loadProducer)의 숫자와 같은 곳에서 읽는다. 로그아웃이거나 프로필이 없으면 null
async function readMyStat(): Promise<{ nationId: number; stat: { nickname: string; posts: number; likes: number; shares: number; credits: number } } | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const sb = await createAuthClient();
  const [profRes, statRes, postRes] = await Promise.all([
    sb.from("producer_profiles").select("nickname, nation_id").eq("user_id", user.id).limit(1),
    sb.from("producer_public_stats").select("recommended_credit_total, share_count").eq("user_id", user.id).limit(1),
    sb.from("kingdom_posts").select("like_count").eq("author_id", user.id).is("hidden_at", null).limit(1000),
  ]);
  const me = (must(profRes) as { nickname: string; nation_id: number }[])[0];
  if (!me) return null;
  const st = (must(statRes) as { recommended_credit_total: number; share_count: number }[])[0];
  const own = must(postRes) as { like_count: number }[];
  return { nationId: me.nation_id, stat: { nickname: me.nickname, posts: own.length, likes: own.reduce((n, p) => n + Number(p.like_count), 0), shares: Number(st?.share_count ?? 0), credits: Number(st?.recommended_credit_total ?? 0) } };
}

// 피드의 글. workIds: 작품에 달린 조건(주인공·장르·시대·작품)에 맞는 작품들. null이면 작품 조건이 없다.
async function readFeed(cond: Conditions, pin: string, workIds: string[] | null): Promise<PostView[]> {
  let idIn: string[] | undefined;
  if (workIds) {
    const sb = await createAuthClient();
    idIn = workIds.length ? Array.from(new Set((must(await sb.from("kingdom_post_works").select("post_id").in("work_id", workIds).limit(3000)) as { post_id: string }[]).map((l) => l.post_id))) : [];
    if (idIn.length === 0) return [];
  }
  const { ids, kinds } = await pickIds({ nations: cond.nations, idIn, q: cond.q, limit: 30 });
  if (isUuid(pin) && !ids.includes(pin)) {
    const extra = await pickIds({ idIn: [pin], limit: 1 });
    for (const id of extra.ids) {
      ids.push(id);
      kinds.set(id, extra.kinds.get(id)!);
    }
  }
  const posts = await readPostViews(ids, 31, kinds);
  if (pin) posts.sort((x, y) => Number(y.id === pin) - Number(x.id === pin));
  return posts;
}

// pin: 맨 위에 보일 글 번호(공유 주소·방금 올린 글). 숨긴 글이면 나오지 않는다.
export async function loadKingdom(cond: Conditions, pin = ""): Promise<Loaded<KingdomData>> {
  try {
    const sb = await createAuthClient();
    // 서로 기다릴 필요가 없는 것은 한꺼번에 읽는다. 글은 작품 조건이 있을 때만 작품 목록을 기다린다.
    const pubRead = Promise.resolve(
      sb.from("story_works").select("id, title, genres, era, protagonist").eq("is_published", true).order("title").limit(PUB_LIMIT),
    ).then((r) => must(r) as PubWork[]);
    const [natRes, weekRes, linkRes, pub, tax, my, posts] = await Promise.all([
      sb.from("nations").select("id, code, name, lineage").eq("is_active", true).order("sort_order"),
      sb.from("kingdom_nation_week").select("nation_id, post_count, comment_count, like_count"),
      sb.from("kingdom_post_works").select("post_id, work_id").limit(3000),
      pubRead,
      loadTaxonomyOptions(),
      readMyStat(),
      hasWorkCond(cond) ? pubRead.then((p) => readFeed(cond, pin, matchWorkIds(p, cond))) : readFeed(cond, pin, null),
    ]);
    const nations = must(natRes) as Nation[];
    const byId = new Map(nations.map((n) => [n.id, n]));
    // 점수 계산식은 아직 정해지지 않았다(명세서 7). 글+댓글+좋아요를 그대로 더한 활동 수로 순서만 매긴다.
    const weekly = (must(weekRes) as { nation_id: number; post_count: number; comment_count: number; like_count: number }[])
      .filter((w) => byId.has(w.nation_id))
      .map((w) => ({ nation: byId.get(w.nation_id)!, posts: Number(w.post_count), comments: Number(w.comment_count), likes: Number(w.like_count), total: Number(w.post_count) + Number(w.comment_count) + Number(w.like_count) }))
      .sort((a, b) => b.total - a.total);

    const mine: KingdomData["mine"] = my && { ...my.stat, nation: byId.get(my.nationId) ?? null };

    // 많이 이야기하는 스토리: 숨기지 않은 글에 붙은 횟수(공개된 작품만 읽힌다)
    const links = must(linkRes) as { post_id: string; work_id: string }[];
    const count = new Map<string, number>();
    for (const l of links) count.set(l.work_id, (count.get(l.work_id) ?? 0) + 1);
    const top = Array.from(count.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12);
    let hot: KingdomData["hot"] = [];
    if (top.length) {
      // 공개 작품은 위에서 이미 읽었다. 한 번에 읽는 수를 넘긴 때만 따로 찾는다.
      const ws = pub.length < PUB_LIMIT ? pub : (must(await sb.from("story_works").select("id, title").eq("is_published", true).in("id", top.map((t) => t[0]))) as { id: string; title: string }[]);
      const tt = new Map(ws.map((w) => [w.id, w.title]));
      hot = top.filter((t) => tt.has(t[0])).slice(0, 3).map((t) => ({ id: t[0], title: tt.get(t[0])!, count: t[1] }));
    }

    // 필터 창: 장르·시대는 운영자가 정한 목록(taxonomy_items) 순서대로, 작품에만 달린 이름이 있으면 뒤에 붙인다
    const filterGenres = Array.from(new Set([...tax.genres, ...pub.flatMap((w) => w.genres ?? [])]));
    const filterEras = Array.from(new Set([...tax.eras, ...pub.flatMap((w) => (w.era ? [w.era] : []))]));
    return { ok: true, data: { nations, weekly, mine, hot, filterGenres, filterEras, filterWorks: pub.map((w) => ({ id: w.id, title: w.title })), posts } };
  } catch (e) {
    return fail(e);
  }
}

// 좋아요와 댓글이 많은 글. 반응이 하나도 없는 글은 최신순으로 뒤에 온다.
export async function loadPopularPosts(limit: number): Promise<PostView[]> {
  const sb = await createAuthClient();
  const rows = must(await sb.from("kingdom_posts").select("id, kind, like_count, comment_count").is("hidden_at", null).order("created_at", { ascending: false }).limit(300)) as { id: string; kind: "post" | "meme"; like_count: number; comment_count: number }[];
  const score = (r: (typeof rows)[number]) => Number(r.like_count) + Number(r.comment_count);
  const top = [...rows].sort((a, b) => score(b) - score(a)).slice(0, limit);
  if (!top.length) return [];
  const at = new Map(top.map((r, i) => [r.id, i]));
  const posts = await readPostViews(top.map((r) => r.id), limit, new Map(top.map((r) => [r.id, r.kind])));
  return posts.sort((a, b) => at.get(a.id)! - at.get(b.id)!);
}

export type ProducerStats = { posts: number; likes: number; recommendedWorks: number; credits: number; shares: number; memes: number };
export type ProducerView = {
  userId: string;
  nickname: string;
  nation: Nation | null;
  since: string;
  stats: ProducerStats;
  works: { id: string; title: string; credits: number; memes: number }[]; // 추천한 작품
  posts: PostView[];
  counts: { all: number; meme: number; post: number };
  faction: Faction | null; // 소속 나라의 이번 주 진영전
};
// 한 나라의 이번 주 진영전 자리. 활동이 없으면 rank는 null이다. ratio는 1위와 견준 막대 길이(0~100).
export type Faction = { nation: Nation; rank: number | null; ratio: number; myPosts: number };
export type ProducerListItem = { userId: string; nickname: string; nation: Nation | null };

async function loadFaction(userId: string, nation: Nation | null): Promise<Faction | null> {
  if (!nation) return null;
  const sb = await createAuthClient();
  const rows = must(await sb.from("kingdom_nation_week").select("nation_id, week_start, post_count, comment_count, like_count")) as { nation_id: number; week_start: string; post_count: number; comment_count: number; like_count: number }[];
  const sum = (r: (typeof rows)[number]) => Number(r.post_count) + Number(r.comment_count) + Number(r.like_count);
  const me = rows.find((r) => r.nation_id === nation.id);
  if (!me) return null;
  const my = await sb.from("kingdom_posts").select("id", { count: "exact", head: true }).eq("author_id", userId).eq("nation_id", nation.id).is("hidden_at", null).gte("created_at", me.week_start);
  if (my.error) throw new Error(my.error.message);
  const total = sum(me);
  const top = Math.max(...rows.map(sum));
  return { nation, rank: total > 0 ? rows.filter((r) => sum(r) > total).length + 1 : null, ratio: top > 0 ? Math.round((total / top) * 100) : 0, myPosts: my.count ?? 0 };
}

export type MyWriterCard = { nickname: string; nation: Nation | null; memes: number; likes: number; faction: Faction | null };
// 글쓰기 화면 오른쪽의 내 정보. 프로듀서 프로필이 없으면 null
export async function loadMyWriterCard(userId: string): Promise<Loaded<MyWriterCard | null>> {
  try {
    const sb = await createAuthClient();
    const pr = must(await sb.from("producer_profiles").select("nickname, nation_id").eq("user_id", userId).limit(1)) as { nickname: string; nation_id: number }[];
    if (!pr[0]) return { ok: true, data: null };
    const [natRes, postRes] = await Promise.all([
      sb.from("nations").select("id, code, name, lineage").eq("id", pr[0].nation_id).limit(1),
      sb.from("kingdom_posts").select("kind, like_count").eq("author_id", userId).is("hidden_at", null).limit(1000),
    ]);
    const nation = (must(natRes) as Nation[])[0] ?? null;
    const posts = must(postRes) as { kind: string; like_count: number }[];
    return { ok: true, data: { nickname: pr[0].nickname, nation, memes: posts.filter((p) => p.kind === "meme").length, likes: posts.reduce((n, p) => n + Number(p.like_count), 0), faction: await loadFaction(userId, nation) } };
  } catch (e) {
    return fail(e);
  }
}

export async function loadProducerList(): Promise<Loaded<ProducerListItem[]>> {
  try {
    const sb = await createAuthClient();
    const [nr, pr] = await Promise.all([
      sb.from("nations").select("id, code, name, lineage"),
      sb.from("producer_profiles").select("user_id, nickname, nation_id").order("created_at", { ascending: false }).limit(48),
    ]);
    const nat = new Map((must(nr) as Nation[]).map((n) => [n.id, n]));
    return { ok: true, data: (must(pr) as { user_id: string; nickname: string; nation_id: number }[]).map((p) => ({ userId: p.user_id, nickname: p.nickname, nation: nat.get(p.nation_id) ?? null })) };
  } catch (e) {
    return fail(e);
  }
}

export async function loadProducer(userId: string, kind: "all" | "meme" | "post"): Promise<Loaded<ProducerView | null>> {
  try {
    if (!isUuid(userId)) return { ok: true, data: null };
    const sb = await createAuthClient();
    const pr = must(await sb.from("producer_profiles").select("user_id, nickname, nation_id, created_at").eq("user_id", userId).limit(1)) as { user_id: string; nickname: string; nation_id: number; created_at: string }[];
    if (!pr[0]) return { ok: true, data: null };
    const [natRes, statRes, recRes, allPosts] = await Promise.all([
      sb.from("nations").select("id, code, name, lineage").eq("id", pr[0].nation_id).limit(1),
      sb.from("producer_public_stats").select("recommended_work_count, recommended_credit_total, share_count, meme_count").eq("user_id", userId).limit(1),
      sb.from("producer_recommended_works").select("work_id, credits").eq("user_id", userId).order("last_at", { ascending: false }).limit(30),
      sb.from("kingdom_posts").select("id, kind, like_count").eq("author_id", userId).is("hidden_at", null).limit(1000),
    ]);
    const nation = (must(natRes) as Nation[])[0] ?? null;
    const st = (must(statRes) as { recommended_work_count: number; recommended_credit_total: number; share_count: number; meme_count: number }[])[0];
    const rec = must(recRes) as { work_id: string; credits: number }[];
    const mine = must(allPosts) as { id: string; kind: "post" | "meme"; like_count: number }[];
    const titles = new Map<string, string>();
    if (rec.length) for (const w of must(await sb.from("story_works").select("id, title").in("id", rec.map((r) => r.work_id))) as { id: string; title: string }[]) titles.set(w.id, w.title);
    // 작품마다 이 프로듀서가 올린 밈 수
    const memeIds = mine.filter((p) => p.kind === "meme").map((p) => p.id);
    const memeLinks = memeIds.length ? (must(await sb.from("kingdom_post_works").select("post_id, work_id").in("post_id", memeIds)) as { post_id: string; work_id: string }[]) : [];
    const { ids, kinds } = await pickIds({ author: userId, kind: kind === "all" ? undefined : kind, limit: 30 });
    const posts = await readPostViews(ids, 30, kinds);
    return {
      ok: true,
      data: {
        userId,
        nickname: pr[0].nickname,
        nation,
        since: pr[0].created_at,
        stats: { posts: mine.length, likes: mine.reduce((s, p) => s + Number(p.like_count), 0), recommendedWorks: Number(st?.recommended_work_count ?? 0), credits: Number(st?.recommended_credit_total ?? 0), shares: Number(st?.share_count ?? 0), memes: Number(st?.meme_count ?? 0) },
        works: rec.filter((r) => titles.has(r.work_id)).map((r) => ({ id: r.work_id, title: titles.get(r.work_id)!, credits: Number(r.credits), memes: memeLinks.filter((l) => l.work_id === r.work_id).length })),
        posts,
        faction: await loadFaction(userId, nation),
        counts: { all: mine.length, meme: memeIds.length, post: mine.length - memeIds.length },
      },
    };
  } catch (e) {
    return fail(e);
  }
}

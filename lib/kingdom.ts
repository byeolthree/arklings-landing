// 킹덤(/kingdom)과 프로듀서(/producers) 화면이 서울 DB를 읽는 함수. 읽기만 한다. (2026-12-12)
// 표·열 이름은 supabase/migrations/0038~0043 그대로. 로그인한 본인 연결(createAuthClient)로 읽어 DB 규칙(RLS)이 적용된다.
// 숨긴 글(hidden_at)은 뺀다. DB가 안 읽히면 오류를 돌려주고 샘플로 채우지 않는다.
import { getCurrentUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { fail, isUuid, must, readPosts, type FanPost, type Loaded, type Nation } from "@/lib/stories";

export type PostView = FanPost & { kind: "post" | "meme"; works: { id: string; title: string }[] };

async function withWorks(posts: FanPost[], kinds: Map<string, "post" | "meme">): Promise<PostView[]> {
  if (posts.length === 0) return [];
  const sb = await createAuthClient();
  const links = must(await sb.from("kingdom_post_works").select("post_id, work_id").in("post_id", posts.map((p) => p.id))) as { post_id: string; work_id: string }[];
  const wids = Array.from(new Set(links.map((l) => l.work_id)));
  const titles = new Map<string, string>();
  if (wids.length) {
    for (const w of must(await sb.from("story_works").select("id, title").in("id", wids)) as { id: string; title: string }[]) titles.set(w.id, w.title);
  }
  return posts.map((p) => ({
    ...p,
    kind: kinds.get(p.id) ?? "post",
    works: links.filter((l) => l.post_id === p.id && titles.has(l.work_id)).map((l) => ({ id: l.work_id, title: titles.get(l.work_id)! })),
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
  mine: { nickname: string; nation: Nation | null } | null; // 로그인한 사람의 프로듀서 프로필(없으면 null)
  hot: { id: string; title: string; count: number }[]; // 글에 많이 붙은 스토리
  posts: PostView[];
  filterGenres: string[]; // 공개된 작품에 실제로 달린 장르 이름
  filterWorks: { id: string; title: string }[]; // 공개된 작품
};

export async function loadKingdom(opt: { q?: string; nations?: number[]; genres?: string[]; works?: string[] }): Promise<Loaded<KingdomData>> {
  try {
    const sb = await createAuthClient();
    const user = await getCurrentUser();
    const [natRes, weekRes, linkRes] = await Promise.all([
      sb.from("nations").select("id, code, name, lineage").eq("is_active", true).order("sort_order"),
      sb.from("kingdom_nation_week").select("nation_id, post_count, comment_count, like_count"),
      sb.from("kingdom_post_works").select("post_id, work_id").limit(3000),
    ]);
    const nations = must(natRes) as Nation[];
    const byId = new Map(nations.map((n) => [n.id, n]));
    // 점수 계산식은 아직 정해지지 않았다(명세서 7). 글+댓글+좋아요를 그대로 더한 활동 수로 순서만 매긴다.
    const weekly = (must(weekRes) as { nation_id: number; post_count: number; comment_count: number; like_count: number }[])
      .filter((w) => byId.has(w.nation_id))
      .map((w) => ({ nation: byId.get(w.nation_id)!, posts: Number(w.post_count), comments: Number(w.comment_count), likes: Number(w.like_count), total: Number(w.post_count) + Number(w.comment_count) + Number(w.like_count) }))
      .sort((a, b) => b.total - a.total);

    let mine: KingdomData["mine"] = null;
    if (user) {
      const pr = must(await sb.from("producer_profiles").select("nickname, nation_id").eq("user_id", user.id).limit(1)) as { nickname: string; nation_id: number }[];
      if (pr[0]) mine = { nickname: pr[0].nickname, nation: byId.get(pr[0].nation_id) ?? null };
    }

    // 많이 이야기하는 스토리: 숨기지 않은 글에 붙은 횟수(공개된 작품만 읽힌다)
    const links = must(linkRes) as { post_id: string; work_id: string }[];
    const count = new Map<string, number>();
    for (const l of links) count.set(l.work_id, (count.get(l.work_id) ?? 0) + 1);
    const top = Array.from(count.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12);
    let hot: KingdomData["hot"] = [];
    if (top.length) {
      const ws = must(await sb.from("story_works").select("id, title").eq("is_published", true).in("id", top.map((t) => t[0]))) as { id: string; title: string }[];
      const tt = new Map(ws.map((w) => [w.id, w.title]));
      hot = top.filter((t) => tt.has(t[0])).slice(0, 3).map((t) => ({ id: t[0], title: tt.get(t[0])!, count: t[1] }));
    }

    // 필터 창에 보일 장르·작품: 공개된 작품에서만 읽는다
    const pub = must(await sb.from("story_works").select("id, title, genres").eq("is_published", true).order("title").limit(200)) as { id: string; title: string; genres: string[] }[];
    const filterGenres = Array.from(new Set(pub.flatMap((w) => w.genres ?? []))).sort((a, b) => a.localeCompare(b, "ko"));
    const filterWorks = pub.map((w) => ({ id: w.id, title: w.title }));

    // 작품·장르 거름: (고른 작품) ∩ (고른 장르가 달린 작품) 에 붙은 글 번호만 통과
    const genres = opt.genres ?? [];
    const works = (opt.works ?? []).filter(isUuid);
    let idIn: string[] | undefined;
    if (genres.length || works.length) {
      let workIds = pub.map((w) => w.id);
      if (genres.length) workIds = pub.filter((w) => (w.genres ?? []).some((g) => genres.includes(g))).map((w) => w.id);
      if (works.length) workIds = workIds.filter((id) => works.includes(id));
      if (workIds.length === 0) idIn = [];
      else idIn = Array.from(new Set((must(await sb.from("kingdom_post_works").select("post_id").in("work_id", workIds).limit(3000)) as { post_id: string }[]).map((l) => l.post_id)));
    }
    if (idIn && idIn.length === 0) return { ok: true, data: { nations, weekly, mine, hot, posts: [], filterGenres, filterWorks } };
    const { ids, kinds } = await pickIds({ nations: opt.nations, idIn, q: opt.q, limit: 30 });
    const posts = ids.length ? await withWorks(await readPosts(ids, { limit: 30 }), kinds) : [];
    return { ok: true, data: { nations, weekly, mine, hot, posts, filterGenres, filterWorks } };
  } catch (e) {
    return fail(e);
  }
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
};
export type ProducerListItem = { userId: string; nickname: string; nation: Nation | null };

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
    const posts = ids.length ? await withWorks(await readPosts(ids, { limit: 30 }), kinds) : [];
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
        counts: { all: mine.length, meme: memeIds.length, post: mine.length - memeIds.length },
      },
    };
  } catch (e) {
    return fail(e);
  }
}

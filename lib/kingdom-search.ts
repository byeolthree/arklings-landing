// 킹덤 검색 결과(/kingdom/search)가 서울 DB를 읽는 함수. 읽기만 한다.
// 글과 필터 목록은 /kingdom과 같은 loadKingdom을 쓰고, 일치하는 스토리와 프로듀서를 더한다.
import { createAuthClient } from "@/lib/supabase/server";
import { loadKingdom, type PostView } from "@/lib/kingdom";
import { fail, isUuid, must, type Loaded, type Nation } from "@/lib/stories";

export type StoryHit = { id: string; title: string; cover_path: string | null; teaser_youtube_id: string | null; postCount: number };
export type ProducerHit = { userId: string; nickname: string; nation: Nation | null };
export type SearchData = {
  nations: Nation[];
  filterGenres: string[];
  filterWorks: { id: string; title: string }[];
  posts: PostView[];
  stories: StoryHit[];
  producers: ProducerHit[];
};

const esc = (q: string) => q.replace(/[%_\\,()]/g, " ").trim();

export async function loadKingdomSearch(opt: { q: string; nations: number[]; genres: string[]; works: string[] }): Promise<Loaded<SearchData>> {
  const base = await loadKingdom({ q: opt.q, nations: opt.nations, genres: opt.genres, works: opt.works });
  if (!base.ok) return base;
  try {
    const sb = await createAuthClient();
    const q = esc(opt.q.trim().slice(0, 40));
    const works = opt.works.filter(isUuid);
    const hasCond = Boolean(q) || opt.nations.length + opt.genres.length + works.length > 0;
    const natMap = new Map(base.data.nations.map((n) => [n.id, n]));

    // 스토리: 공개된 작품 중 제목에 검색어가 있고, 고른 장르·작품·나라에 맞는 것
    let stories: StoryHit[] = [];
    if (hasCond) {
      let sq = sb.from("story_works").select("id, title, cover_path, teaser_youtube_id").eq("is_published", true).order("title").limit(24);
      if (q) sq = sq.ilike("title", `%${q}%`);
      if (opt.genres.length) sq = sq.overlaps("genres", opt.genres);
      if (works.length) sq = sq.in("id", works);
      if (opt.nations.length) {
        const ids = (must(await sb.from("story_work_nations").select("work_id").in("nation_id", opt.nations)) as { work_id: string }[]).map((r) => r.work_id);
        sq = sq.in("id", ids.length ? Array.from(new Set(ids)) : ["00000000-0000-0000-0000-000000000000"]);
      }
      const rows = must(await sq) as { id: string; title: string; cover_path: string | null; teaser_youtube_id: string | null }[];
      const counts = new Map<string, number>();
      if (rows.length) {
        const links = must(await sb.from("kingdom_post_works").select("post_id, work_id").in("work_id", rows.map((r) => r.id)).limit(3000)) as { post_id: string; work_id: string }[];
        const postIds = Array.from(new Set(links.map((l) => l.post_id))).slice(0, 300);
        const alive = new Set(postIds.length ? (must(await sb.from("kingdom_posts").select("id").is("hidden_at", null).in("id", postIds)) as { id: string }[]).map((p) => p.id) : []);
        for (const l of links) if (alive.has(l.post_id)) counts.set(l.work_id, (counts.get(l.work_id) ?? 0) + 1);
      }
      stories = rows.map((r) => ({ ...r, postCount: counts.get(r.id) ?? 0 }));
    }

    // 프로듀서: 검색어나 나라를 골랐을 때만(장르·작품은 프로듀서에 없는 조건)
    let producers: ProducerHit[] = [];
    if (q || opt.nations.length) {
      let pq = sb.from("producer_profiles").select("user_id, nickname, nation_id").order("created_at", { ascending: false }).limit(24);
      if (q) pq = pq.ilike("nickname", `%${q}%`);
      if (opt.nations.length) pq = pq.in("nation_id", opt.nations);
      producers = (must(await pq) as { user_id: string; nickname: string; nation_id: number }[]).map((p) => ({ userId: p.user_id, nickname: p.nickname, nation: natMap.get(p.nation_id) ?? null }));
    }
    return { ok: true, data: { nations: base.data.nations, filterGenres: base.data.filterGenres, filterWorks: base.data.filterWorks, posts: base.data.posts, stories, producers } };
  } catch (e) {
    return fail(e);
  }
}

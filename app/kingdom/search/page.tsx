import type { Metadata } from "next";
import Link from "next/link";
import { KingdomSearch } from "@/components/stories/kingdom-filter";
import { ProducerCard, SearchPostCard, StoryCard } from "@/components/stories/kingdom-search-ui";
import { LoadError } from "@/components/stories/shared";
import { loadKingdomSearch } from "@/lib/kingdom-search";
import { parseSort, parseTab, sortPosts, type SearchSort, type SearchTab } from "@/lib/kingdom-search-rules";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "킹덤 검색" };
export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const all = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
const uniq = (a: string[]) => Array.from(new Set(a.map((x) => x.trim()).filter(Boolean))).slice(0, 20);
const LINEAGE_COLOR: Record<string, string> = { silla: "#a61e5c", goguryeo: "#1f5a66", baekje: "#d89a24", etc: "#574a50" };

export default async function KingdomSearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = first(sp.q).slice(0, 40);
  const nations = uniq(all(sp.nation)).map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const genres = uniq(all(sp.genre)).map((g) => g.slice(0, 20));
  const works = uniq(all(sp.work));
  const tab: SearchTab = parseTab(first(sp.tab));
  const sort: SearchSort = parseSort(first(sp.sort));
  const r = await loadKingdomSearch({ q, nations, genres, works });

  const href = (over: { tab?: SearchTab; sort?: SearchSort }) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    for (const n of nations) u.append("nation", String(n));
    for (const g of genres) u.append("genre", g);
    for (const w of works) u.append("work", w);
    const t = over.tab ?? tab;
    const s = over.sort ?? sort;
    if (t !== "all") u.set("tab", t);
    if (s !== "rel") u.set("sort", s);
    const str = u.toString();
    return str ? `/kingdom/search?${str}` : "/kingdom/search";
  };

  const Hero = (
    <section className="kd-hero">
      <h1>킹덤</h1>
      <p>당신의 킹덤을 아클링스 위에 펼치세요!</p>
    </section>
  );
  if (!r.ok) {
    return (
      <div className="kd">
        {Hero}
        <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 16px 80px" }}><LoadError message={r.message} /></div>
      </div>
    );
  }
  const d = r.data;
  const posts = sortPosts(d.posts, sort, q);
  const total = posts.length + d.stories.length + d.producers.length;
  const parts: string[] = [];
  if (q) parts.push(`「${q}」`);
  for (const w of works) parts.push(`#${d.filterWorks.find((x) => x.id === w)?.title ?? "작품"}`);
  for (const g of genres) parts.push(g);
  for (const n of nations) parts.push(d.nations.find((x) => x.id === n)?.name ?? String(n));
  const title = parts.length ? `${parts.join(" · ")} 결과` : "전체 글";
  const showPosts = tab === "all" || tab === "post";
  const showStories = tab === "all" || tab === "story";
  const showProducers = tab === "all" || tab === "producer";
  const tabLink = (k: SearchTab, label: string, n?: number) => (
    <Link key={k} href={href({ tab: k })} aria-current={tab === k ? "page" : undefined} className={tab === k ? "on" : ""}>
      {label}{n === undefined ? "" : ` ${n}`}
    </Link>
  );
  const sortLink = (k: SearchSort, label: string) => (
    <Link key={k} href={href({ sort: k })} aria-current={sort === k ? "true" : undefined} className={sort === k ? "on" : ""}>{label}</Link>
  );
  return (
    <div className="kd">
      {Hero}
      <KingdomSearch
        q={q}
        nations={d.nations.map((n) => ({ value: String(n.id), label: n.name, color: LINEAGE_COLOR[n.lineage] ?? "#574a50" }))}
        genres={d.filterGenres.map((g) => ({ value: g, label: g }))}
        works={d.filterWorks.map((w) => ({ value: w.id, label: w.title, color: "#1f5a66" }))}
        picked={{ nation: nations.map(String), genre: genres, work: works }}
      />
      <main className="ks-main">
        <div className="ks-head">
          <Link href="/kingdom" aria-label="킹덤 전체로" className="back">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </Link>
          <h2>{title}</h2>
          <span className="n">모두 {total}건</span>
          <nav className="ks-tabs" aria-label="결과 종류">
            {tabLink("all", "전체")}
            {tabLink("post", "글", posts.length)}
            {tabLink("story", "스토리", d.stories.length)}
            {tabLink("producer", "프로듀서", d.producers.length)}
          </nav>
        </div>

        {total === 0 ? (
          <div className="kd-panel kd-empty">
            <b>{q || parts.length ? "고른 조건에 맞는 결과가 아직 없어요." : "아직 올라온 글이 없어요."}</b>
            <span>{parts.length ? "검색어를 바꾸거나 조건을 하나 빼 보세요." : "프로듀서들이 글을 올리면 여기에 모여요."}</span>
            {parts.length > 0 ? <Link href="/kingdom/search" className="kd-btng">조건 지우기</Link> : <Link href="/kingdom/write" className="kd-btn">첫 글 쓰기</Link>}
          </div>
        ) : (
          <>
            {(showStories || showProducers) && (d.stories.length > 0 || d.producers.length > 0) && (
              <div className="ks-two" data-tab={tab}>
                {showStories && d.stories.length > 0 && (
                  <section>
                    <div className="ks-h3"><h3>스토리</h3><span>{d.stories.length}</span></div>
                    <div className="ks-grid2">{d.stories.map((s, i) => <StoryCard key={s.id} s={s} i={i} />)}</div>
                  </section>
                )}
                {showProducers && d.producers.length > 0 && (
                  <section>
                    <div className="ks-h3"><h3>프로듀서</h3><span>{d.producers.length}</span></div>
                    <div className="ks-grid3">{d.producers.map((p) => <ProducerCard key={p.userId} p={p} />)}</div>
                  </section>
                )}
              </div>
            )}
            {tab === "story" && d.stories.length === 0 && <p className="ks-none">맞는 스토리가 없어요.</p>}
            {tab === "producer" && d.producers.length === 0 && <p className="ks-none">맞는 프로듀서가 없어요.</p>}
            {showPosts && (
              <section>
                <div className="ks-h3">
                  <h3>글</h3><span>{posts.length}</span>
                  <span className="sort" aria-label="정렬">{sortLink("rel", "관련순")} · {sortLink("new", "최신순")} · {sortLink("pop", "인기순")}</span>
                </div>
                {posts.length === 0 ? <p className="ks-none">맞는 글이 없어요.</p> : <div className="ks-cols">{posts.map((p) => <SearchPostCard key={p.id} p={p} q={q} />)}</div>}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

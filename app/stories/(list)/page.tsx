import { storyCoverUrl } from "@/lib/story-files";
import type { Metadata } from "next";
import Link from "next/link";
import { LoadError, NationChip, GenreChip, NATION_FILL, PlayIcon, serialLine, ytThumb } from "@/components/stories/shared";
import { StoryFilters } from "@/components/stories/story-filters";
import { loadStoryList, type StoryListQuery, type WorkCard } from "@/lib/stories";
import "@/components/stories/stories.css";

export const metadata: Metadata = { title: "스토리", description: "당신의 스토리를 아클링스 위에 펼치세요!" };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function href(q: StoryListQuery, patch: Partial<{ genre: string; sort: string }>) {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  q.nations.forEach((n) => p.append("nation", n));
  const genre = patch.genre ?? q.genre;
  const sort = patch.sort ?? q.sort;
  if (genre) p.set("genre", genre);
  if (sort !== "popular") p.set("sort", sort);
  const s = p.toString();
  return s ? `/stories?${s}` : "/stories";
}

function Card({ w, i }: { w: WorkCard; i: number }) {
  const fill = NATION_FILL[i % NATION_FILL.length];
  return (
    <li>
      <Link href={`/stories/${w.id}`} className="sk-panel sk-card">
        <div className="sk-thumb" style={{ background: w.cover_path ? `${fill} url(${storyCoverUrl(w.cover_path, "thumb")}) center/cover` : w.teaser_youtube_id ? `${fill} url(${ytThumb(w.teaser_youtube_id)}) center/cover` : fill }}>
          {w.teaser_youtube_id && (
            <>
              <span className="sk-play" style={{ color: fill }}><PlayIcon /></span>
              <span className="sk-teaser">티저</span>
            </>
          )}
        </div>
        <div className="sk-cardbody">
          <div>
            <h3 className="serif">{w.title}</h3>
            <p className="by">{[w.authorName || null, serialLine(w)].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="sk-tags">
            {w.genres.map((g) => <GenreChip key={g} g={g} />)}
            {w.nations.map((n) => <NationChip key={n.id} n={n} />)}
          </div>
          <p className="sk-stats">
            <span>추천 크레딧 <b>{w.creditTotal}</b></span>
            <span>추천한 프로듀서 <b>{w.recommenderCount}</b></span>
          </p>
        </div>
      </Link>
    </li>
  );
}

export default async function StoriesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const sortRaw = one(sp.sort);
  const nationRaw = sp.nation;
  const q: StoryListQuery = {
    q: one(sp.q).slice(0, 60),
    genre: one(sp.genre).slice(0, 20),
    nations: (Array.isArray(nationRaw) ? nationRaw : nationRaw ? [nationRaw] : []).filter((n) => /^[a-z][a-z0-9_]{1,19}$/.test(n)),
    sort: sortRaw === "latest" || sortRaw === "completed" ? sortRaw : "popular",
  };
  const r = await loadStoryList(q);
  const filtered = !!(q.q || q.genre || q.nations.length || q.sort === "completed");
  return (
    <div className="sk">
      <section className="sk-hero">
        <h1>스토리</h1>
        <p>당신의 스토리를 아클링스 위에 펼치세요!</p>
      </section>
      <div className="sk-main">
        {!r.ok ? (
          <LoadError message={r.message} />
        ) : (
          <>
            <StoryFilters q={q.q} nations={r.data.nations} picked={q.nations} genre={q.genre} sort={q.sort} />
            {r.data.genres.length > 0 && (
              <nav className="sk-genres" aria-label="장르">
                <Link href={href(q, { genre: "" })} className={`sk-genre${q.genre ? "" : " on"}`}>전체</Link>
                {r.data.genres.map((g) => (
                  <Link key={g} href={href(q, { genre: g })} className={`sk-genre${q.genre === g ? " on" : ""}`}>{g}</Link>
                ))}
              </nav>
            )}
            {r.data.top.length > 0 && !filtered && (
              <section style={{ marginTop: 36 }}>
                <h2 className="sk-h2">TOP</h2>
                <div className="sk-top">
                  {r.data.top.map((w, i) => (
                    <Link key={w.id} href={`/stories/${w.id}`}>
                      <b className="rk">{i + 1}</b>
                      <span style={{ minWidth: 0 }}>
                        <b className="serif tt">{w.title}</b>
                        <span className="mt">{[w.genres[0], w.status === "completed" ? "완결" : "연재 중"].filter(Boolean).join(" · ")}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <section style={{ marginTop: 44 }}>
              <div className="sk-sortrow">
                <h2>스토리 둘러보기 <span>{r.data.works.length}편</span></h2>
                <nav aria-label="정렬">
                  <Link href={href(q, { sort: "popular" })} className={q.sort === "popular" ? "on" : ""}>인기순</Link>
                  <Link href={href(q, { sort: "latest" })} className={q.sort === "latest" ? "on" : ""}>최신순</Link>
                  <Link href={href(q, { sort: "completed" })} className={q.sort === "completed" ? "on" : ""}>완결</Link>
                </nav>
              </div>
              {r.data.works.length === 0 ? (
                <div className="sk-note">
                  <b>{r.data.all === 0 ? "아직 공개된 스토리가 없어요" : "조건에 맞는 스토리가 없어요"}</b>
                  {r.data.all === 0 ? "첫 스토리가 올라오면 여기에 보여요." : <Link href="/stories" style={{ color: "#a61e5c" }}>조건 지우고 전체 보기</Link>}
                </div>
              ) : (
                <ul className="sk-grid">{r.data.works.map((w, i) => <Card key={w.id} w={w} i={i} />)}</ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

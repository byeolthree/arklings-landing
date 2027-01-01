import { storyCoverUrl } from "@/lib/story-files";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FanTabs } from "@/components/stories/fan-tabs";
import { GenreChip, LoadError, LockIcon, NationChip, serialLine, ytThumb } from "@/components/stories/shared";
import { ShareButton } from "@/components/stories/share-button";
import { TrackWork } from "@/components/stories/track";
import { TeaserPlayer } from "@/components/stories/teaser";
import { LockedRow } from "@/components/stories/locked-gate";
import { getCurrentUser } from "@/lib/auth";
import { loadPassProducts } from "@/lib/passes";
import { loadTagline } from "@/lib/marketing/load";
import { loadEpisodePage, loadStoryHome } from "@/lib/stories";
import { sharePreview } from "@/lib/share-preview";
import "@/components/stories/stories.css";

export const dynamic = "force-dynamic";
type Params = Promise<{ id: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;
const PER = 10;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const r = await loadStoryHome(id);
  if (!r.ok || !r.data) return { title: "스토리" };
  return sharePreview(r.data.work.title, r.data.work.synopsis, r.data.work.cover_path);
}

// 시안 StoryHome.dc.html: 회차 번호 칸 색은 짝수 청록 계열·홀수 파랑 계열, 1화(무료)는 연분홍
const epColor = (n: number) => (n === 1 ? { bg: "#f5ecf0", fg: "#a61e5c" } : n % 2 === 0 ? { bg: "#e3edef", fg: "#1f5a66" } : { bg: "#e8edf3", fg: "#4a6582" });

export default async function StoryHomePage({ params, searchParams }: { params: Params; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const sort = sp.sort === "new" ? "new" : "old";
  const pageRaw = Number(Array.isArray(sp.page) ? sp.page[0] : sp.page);
  const r = await loadStoryHome(id);
  if (!r.ok) return <div className="sk"><div className="sk-main" style={{ paddingTop: 80 }}><LoadError message={r.message} /></div></div>;
  if (!r.data) notFound();
  const { work, related, memes, unlockedEpisodeIds } = r.data;
  const [user, products, tagline] = await Promise.all([getCurrentUser(), loadPassProducts(), loadTagline(id)]);
  const total = work.publishedEpisodeCount;
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? Math.min(pageRaw, pages) : 1;
  const ep = await loadEpisodePage(id, sort, page, PER);
  const opened = new Set(unlockedEpisodeIds);
  const qs = (p: number, s = sort) => `/stories/${id}?${new URLSearchParams({ ...(s === "new" ? { sort: "new" } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString()}`.replace(/\?$/, "");
  const win = Array.from({ length: Math.min(10, pages) }, (_, i) => Math.min(Math.max(1, page - 4), Math.max(1, pages - 9)) + i);
  return (
    <div className="sk">
      <TrackWork workId={work.id} />
      {!work.is_published && <p role="status" style={{ margin: 0, padding: "12px 16px", background: "#2a2025", color: "#fff", fontSize: 14, fontWeight: 700, textAlign: "center" }}>숨긴 작품 · 나에게만 보여요</p>}
      <section className="sk-media" style={work.cover_path ? { background: `linear-gradient(rgba(42,32,37,.55), rgba(42,32,37,.55)), #2a2025 url(${storyCoverUrl(work.cover_path, "full")}) center/cover` } : work.teaser_youtube_id ? { background: `linear-gradient(rgba(42,32,37,.55), rgba(42,32,37,.55)), #2a2025 url(${ytThumb(work.teaser_youtube_id)}) center/cover` } : undefined}>
        <div className="wrap" style={{ top: 24 }}>
          <div className="sk-inner" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Link href="/stories" className="back">
              <svg className="sk-sv" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5" /><path d="M11 18l-6-6 6-6" /></svg>
              스토리 목록
            </Link>
            {work.teaser_youtube_id && <span className="chip">티저</span>}
          </div>
        </div>
        {work.teaser_youtube_id && <TeaserPlayer youtubeId={work.teaser_youtube_id} />}
        <div className="wrap" style={{ bottom: 32, pointerEvents: "none" }}>
          <div className="sk-inner" style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 700, color: "#fff" }}>{serialLine(work, true)}</p>
              <h1 className="serif">{work.title}</h1>
              {tagline && <p style={{ margin: "8px 0 0", fontSize: 16, color: "#fff" }}>{tagline}</p>}
              {work.authorName && <p style={{ margin: "8px 0 0", fontSize: 14, color: "rgba(255,255,255,.88)" }}>{work.authorName}</p>}
            </div>
            <div className="kv">
              <span>추천 크레딧<br /><b>{work.creditTotal}</b></span>
              <span>추천한 프로듀서<br /><b>{work.recommenderCount}</b></span>
            </div>
          </div>
        </div>
      </section>
      <div className="sk-tagrow">
        <div className="sk-tags">
          {work.genres.map((g) => <GenreChip key={g} g={g} />)}
          {work.nations.map((n) => <NationChip key={n.id} n={n} />)}
        </div>
        <div className="acts"><ShareButton workId={work.id} /></div>
      </div>
      <main className="sk-main" style={{ paddingTop: 8 }}>
        <section style={{ marginTop: 32 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 700, color: "#2a2025" }}>전체 줄거리</h2>
          <p style={{ margin: 0, maxWidth: 860, fontSize: 16, lineHeight: 1.8, color: "#2a2025", whiteSpace: "pre-wrap" }}>{work.synopsis || "아직 줄거리가 없어요."}</p>
        </section>

        <section className="sk-sec">
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <h2>회차</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontSize: 13 }}>전체 {total}화</span>
              <nav aria-label="회차 정렬" className="sk-sortrow" style={{ padding: 0, margin: 0 }}>
                <nav style={{ display: "flex", gap: 4 }}>
                  <Link href={qs(1, "new")} aria-current={sort === "new"} style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 10px", fontSize: 14, color: sort === "new" ? "#2a2025" : "#574a50", fontWeight: sort === "new" ? 700 : 400 }}>최신순</Link>
                  <Link href={qs(1, "old")} aria-current={sort === "old"} style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 10px", fontSize: 14, color: sort === "old" ? "#2a2025" : "#574a50", fontWeight: sort === "old" ? 700 : 400 }}>오래된순</Link>
                </nav>
              </nav>
            </div>
          </div>
          {!ep.ok ? (
            <LoadError message={ep.message} />
          ) : ep.data.rows.length === 0 ? (
            <div className="sk-note" style={{ maxWidth: "none" }}><b>아직 공개된 회차가 없어요</b>첫 회차가 올라오면 여기에 보여요.</div>
          ) : (
            <ul className="sk-eplist">
              {ep.data.rows.map((e) => {
                const c = epColor(e.episode_no);
                const canRead = e.access === "free" || opened.has(e.id);
                const inner = (
                  <>
                    <span className="no" style={{ background: c.bg, color: c.fg }}>{e.episode_no}화</span>
                    <span className="tx"><b>{e.title}</b>{e.intro && <span>{e.intro}</span>}</span>
                    {e.access === "free" ? <span className="sk-free">무료</span> : canRead ? <span className="sk-lock" style={{ color: "#1f5a66" }}>열림</span> : <span className="sk-lock"><LockIcon />잠긴 회차</span>}
                  </>
                );
                return (
                  <li key={e.id}>
                    {canRead ? (
                      <Link href={`/stories/${id}/read/${e.episode_no}`} className="row">{inner}</Link>
                    ) : (
                      <LockedRow kind={user ? "ticket" : "login"} products={products} episodeNo={e.episode_no} returnTo={`/stories/${id}/read/${e.episode_no}`}>{inner}</LockedRow>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {pages > 1 && (
            <nav aria-label="회차 페이지" className="sk-pager">
              <Link href={qs(1)} aria-label="맨 처음 페이지">« 처음</Link>
              {win.map((n) => <Link key={n} href={qs(n)} aria-label={`${n}페이지`} aria-current={n === page ? "page" : undefined} className={`num${n === page ? " on" : ""}`}>{n}</Link>)}
              <Link href={qs(pages)} aria-label="맨 마지막 페이지">마지막 »</Link>
            </nav>
          )}
        </section>

        <section className="sk-sec">
          <h2 style={{ margin: "0 0 6px", fontWeight: 700 }}>팬들이 만든 {work.title}</h2>
          <p style={{ margin: 0, fontSize: 14 }}>프로듀서들이 올린 밈, 자문, 2차 창작 제품이에요.</p>
          <FanTabs memes={memes} workTitle={work.title} workId={work.id} />
        </section>

        <section className="sk-sec">
          <h2 style={{ margin: "0 0 14px", fontWeight: 700 }}>같은 세계의 스토리</h2>
          {related.length === 0 ? (
            <div className="sk-note" style={{ margin: 0, maxWidth: "none" }}><b>이어 둔 스토리가 아직 없어요</b>같은 인물·같은 나라의 스토리가 이어지면 여기에 보여요.</div>
          ) : (
            <div className="sk-rel">
              {related.map((w) => (
                <Link key={`${w.id}${w.kind}`} href={`/stories/${w.id}`} style={{ background: w.kind === "same_character" ? "#5f7c99" : "#6f8a7a" }}>
                  <span className="badge" style={{ color: w.kind === "same_character" ? "#4a6582" : "#4f6a5b" }}>{w.kind === "same_character" ? "같은 인물" : "같은 나라"}</span>
                  <span className="serif nm">{w.title}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { KingdomSearch } from "@/components/stories/kingdom-filter";
import { LoadError } from "@/components/stories/shared";
import { Avatar, FeedPost, NatChip, thumbFill } from "@/components/stories/kingdom-ui";
import { getCurrentUser } from "@/lib/auth";
import { loadKingdom } from "@/lib/kingdom";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "킹덤" };
export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const LINEAGE_COLOR: Record<string, string> = { silla: "#a61e5c", goguryeo: "#1f5a66", baekje: "#d89a24", etc: "#574a50" };

const all = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
// 같은 이름 여러 개 → 중복 없이 앞에서 최대 20개
const uniq = (a: string[]) => Array.from(new Set(a.map((x) => x.trim()).filter(Boolean))).slice(0, 20);

export default async function KingdomPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = first(sp.q).slice(0, 40);
  const nations = uniq(all(sp.nation)).map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const genres = uniq(all(sp.genre)).map((g) => g.slice(0, 20));
  const works = uniq(all(sp.work));
  const viewer = await getCurrentUser();
  const r = await loadKingdom({ q, nations, genres, works });
  const posted = first(sp.posted); // 방금 올린 내 글은 맨 위에 두고 알려 준다
  if (r.ok) r.data.posts.sort((a, b) => Number(b.id === posted) - Number(a.id === posted));
  const mineUp = r.ok && r.data.posts[0]?.id === posted && r.data.posts[0].authorId === viewer?.id;
  const hasCond = Boolean(q) || nations.length + genres.length + works.length > 0;
  // 주소 만들기: 조건 하나를 뺀 주소
  const hrefWithout = (drop: { nation?: number; genre?: string; work?: string }) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    for (const n of nations) if (n !== drop.nation) u.append("nation", String(n));
    for (const g of genres) if (g !== drop.genre) u.append("genre", g);
    for (const w of works) if (w !== drop.work) u.append("work", w);
    const t = u.toString();
    return t ? `/kingdom?${t}` : "/kingdom";
  };
  return (
    <div className="kd">
      <section className="kd-hero">
        <h1>킹덤</h1>
        <p>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      {!r.ok ? (
        <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 16px 80px" }}>
          <LoadError message={r.message} />
        </div>
      ) : (
        <>
          <KingdomSearch
            q={q}
            nations={r.data.nations.map((n) => ({ value: String(n.id), label: n.name, color: LINEAGE_COLOR[n.lineage] ?? "#574a50" }))}
            genres={r.data.filterGenres.map((g) => ({ value: g, label: g }))}
            works={r.data.filterWorks.map((w) => ({ value: w.id, label: w.title, color: "#1f5a66" }))}
            picked={{ nation: nations.map(String), genre: genres, work: works }}
          />
          <main className="kd-main">
            <aside className="kd-left" aria-label="진영전과 이야기">
              <section className="kd-card kd-war">
                <h2>
                  이번 주 진영전
                  {r.data.mine?.nation && <span className="mine">내 소속 · {r.data.mine.nation.name}</span>}
                </h2>
                {r.data.weekly.length > 0 && r.data.weekly[0].total > 0 ? (
                  <div className="rows">
                    {r.data.weekly.slice(0, 3).map((w, i) => {
                      const max = r.data.weekly[0].total || 1;
                      const fill = i === 0 ? "#a61e5c" : i === 1 ? "#2f8090" : "#d89a24";
                      return (
                        <div className="r" key={w.nation.id}>
                          <span className="nm"><b>{i + 1}</b>{w.nation.name}</span>
                          <span className="bar"><i style={{ width: `${Math.max(4, Math.round((w.total / max) * 100))}%`, background: fill }} /></span>
                          <span className="sc">{w.total}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="none">이번 주에는 아직 활동이 없어요.</p>
                )}
              </section>
              <section className="kd-card kd-hot">
                <h2>많이 이야기하는 스토리</h2>
                {r.data.hot.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13 }}>글에 붙은 스토리가 아직 없어요.</p>
                ) : (
                  r.data.hot.map((w, i) => (
                    <Link key={w.id} href={`/stories/${w.id}`}>
                      <b>{i + 1}</b>
                      <span className="tb" aria-hidden="true" style={{ background: thumbFill(i) }} />
                      <span className="serif t">{w.title}</span>
                      <span className="c">글 {w.count}</span>
                    </Link>
                  ))
                )}
              </section>
            </aside>
            <div className="kd-feed">
              {mineUp && <p role="status" className="kd-posted"><b>글을 올렸어요.</b> 아래 맨 위에 있는 글이에요.</p>}
              {hasCond && (
                <p style={{ margin: "0 0 14px", fontSize: 13, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <b style={{ color: "#2a2025" }}>고른 조건</b>
                  {q && <Link href={hrefWithout({}).replace(/([?&])q=[^&]*&?/, "$1").replace(/[?&]$/, "")} className="kd-x">「{q}」 ×</Link>}
                  {nations.map((id) => <Link key={`n${id}`} href={hrefWithout({ nation: id })} className="kd-x" aria-label={`${r.data.nations.find((n) => n.id === id)?.name ?? id} 빼기`}>{r.data.nations.find((n) => n.id === id)?.name ?? id} ×</Link>)}
                  {genres.map((g) => <Link key={`g${g}`} href={hrefWithout({ genre: g })} className="kd-x" aria-label={`${g} 빼기`}>{g} ×</Link>)}
                  {works.map((w) => <Link key={`w${w}`} href={hrefWithout({ work: w })} className="kd-x" aria-label="작품 빼기">{r.data.filterWorks.find((x) => x.id === w)?.title ?? "작품"} ×</Link>)}
                  <Link href="/kingdom" style={{ color: "#574a50", textDecoration: "underline" }}>모두 지우기</Link>
                  <span style={{ marginLeft: "auto" }}>글 {r.data.posts.length}개</span>
                </p>
              )}
              {r.data.posts.length === 0 ? (
                <div className="kd-panel kd-empty">
                  <b>{hasCond ? "고른 조건에 맞는 글이 아직 없어요." : "아직 올라온 글이 없어요."}</b>
                  <span>{hasCond ? "조건을 하나 빼 보세요." : "프로듀서들이 글을 올리면 여기에 모여요."}</span>
                  {!hasCond && <Link href="/kingdom/write" className="kd-btnp">첫 글 쓰기</Link>}
                  {hasCond && <Link href="/kingdom" className="kd-btng">조건 지우기</Link>}
                </div>
              ) : (
                <div className="kd-panel">
                  {r.data.posts.map((p) => (
                    <FeedPost key={p.id} p={p} viewerId={viewer?.id ?? null} fresh={mineUp && p.id === posted} />
                  ))}
                </div>
              )}
            </div>
            <aside className="kd-right" aria-label="내 정보">
              <div className="kd-card me">
                {r.data.mine ? (
                  <>
                    <Avatar n={r.data.mine.nation} />
                    <b>{r.data.mine.nickname}</b>
                    <NatChip n={r.data.mine.nation} />
                    <Link href="/kingdom/write" className="kd-btnp">글쓰기</Link>
                    <Link href="/producers" className="go">내 프로필 보기</Link>
                  </>
                ) : (
                  <>
                    <b>프로듀서가 되어 보세요</b>
                    <span style={{ fontSize: 13 }}>닉네임과 소속 나라를 정하면 글을 올릴 수 있어요.</span>
                    <Link href="/producers/edit" className="kd-btnp">프로필 만들기</Link>
                    <Link href="/producers" className="go">프로듀서 둘러보기</Link>
                  </>
                )}
              </div>
            </aside>
          </main>
        </>
      )}
    </div>
  );
}

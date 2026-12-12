import type { Metadata } from "next";
import Link from "next/link";
import { LoadError } from "@/components/stories/shared";
import { Avatar, FeedPost, NatChip, thumbFill } from "@/components/stories/kingdom-ui";
import { loadKingdom } from "@/lib/kingdom";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "킹덤" };
export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const LINEAGE_COLOR: Record<string, string> = { silla: "#a61e5c", goguryeo: "#1f5a66", baekje: "#d89a24", etc: "#574a50" };

export default async function KingdomPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = first(sp.q).slice(0, 40);
  const nationRaw = Number(first(sp.nation));
  const nation = Number.isInteger(nationRaw) && nationRaw > 0 ? nationRaw : undefined;
  const r = await loadKingdom({ q, nation });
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
          <div className="kd-search">
            <form action="/kingdom" method="get" role="search">
              <label style={{ flex: 1, display: "flex" }}>
                <span style={{ position: "absolute", left: -9999 }}>킹덤 찾기</span>
                <input name="q" defaultValue={q} placeholder="글이나 닉네임으로 찾기" maxLength={40} />
              </label>
              {nation && <input type="hidden" name="nation" value={nation} />}
              <button type="submit" className="kd-btn">검색</button>
            </form>
          </div>
          <nav className="kd-filters" aria-label="나라로 거르기">
            <Link href={q ? `/kingdom?q=${encodeURIComponent(q)}` : "/kingdom"} className="kd-chipb" aria-current={!nation} style={{ borderColor: "#574a50", background: !nation ? "#574a50" : "#fff", color: !nation ? "#fff" : "#574a50", fontWeight: !nation ? 700 : 400 }}>전체</Link>
            {r.data.nations.map((n) => {
              const on = nation === n.id;
              const col = LINEAGE_COLOR[n.lineage] ?? "#574a50";
              return (
                <Link key={n.id} href={`/kingdom?${new URLSearchParams({ ...(q ? { q } : {}), nation: String(n.id) }).toString()}`} className="kd-chipb" aria-current={on} style={{ borderColor: col, background: on ? col : "#fff", color: on ? "#fff" : col === "#d89a24" ? "#9a6a12" : col, fontWeight: on ? 700 : 400 }}>
                  {n.name}
                </Link>
              );
            })}
          </nav>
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
              {(q || nation) && (
                <p style={{ margin: "0 0 14px", fontSize: 13, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <b style={{ color: "#2a2025" }}>고른 조건</b>
                  {q && <span>「{q}」</span>}
                  {nation && <span>{r.data.nations.find((n) => n.id === nation)?.name}</span>}
                  <Link href="/kingdom" style={{ color: "#574a50", textDecoration: "underline" }}>모두 지우기</Link>
                  <span style={{ marginLeft: "auto" }}>글 {r.data.posts.length}개</span>
                </p>
              )}
              {r.data.posts.length === 0 ? (
                <div className="kd-panel kd-empty">
                  <b>{q || nation ? "고른 조건에 맞는 글이 아직 없어요." : "아직 올라온 글이 없어요."}</b>
                  <span>{q || nation ? "조건을 하나 빼 보세요." : "프로듀서들이 글을 올리면 여기에 모여요."}</span>
                  {(q || nation) && <Link href="/kingdom" className="kd-btng">조건 지우기</Link>}
                </div>
              ) : (
                <div className="kd-panel">
                  {r.data.posts.map((p) => (
                    <FeedPost key={p.id} p={p} />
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
                    <Link href="/producers" className="go">내 프로필 보기</Link>
                  </>
                ) : (
                  <>
                    <b>프로듀서가 되어 보세요</b>
                    <span style={{ fontSize: 13 }}>프로듀서 프로필은 아클링스 앱에서 만들 수 있어요. 만들면 여기에 내 정보가 보여요.</span>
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

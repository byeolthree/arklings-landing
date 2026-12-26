import type { Metadata } from "next";
import Link from "next/link";
import { KingdomSearch } from "@/components/stories/kingdom-filter";
import { LoadError } from "@/components/stories/shared";
import { Avatar, CondChips, FeedPost, natColor, PlusIcon } from "@/components/stories/kingdom-ui";
import { KingdomSide, SideSection } from "@/components/stories/kingdom-side";
import { getCurrentUser } from "@/lib/auth";
import { loadKingdom } from "@/lib/kingdom";
import { conditionHref, hasCond, parseConditions } from "@/lib/kingdom-conditions";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "킹덤" };
export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const WAR_FILL = ["#a61e5c", "#2f8090", "#d89a24"]; // 진영전 1·2·3위 막대 색(시안)


export default async function KingdomPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const c = parseConditions(sp);
  const viewer = await getCurrentUser();
  const posted = first(sp.posted); // 방금 올린 내 글은 맨 위에 두고 알려 준다
  const shared = first(sp.post); // 공유 주소로 들어오면 그 글이 맨 위에 온다
  const r = await loadKingdom(c, posted || shared);
  const mineUp = r.ok && Boolean(posted) && r.data.posts[0]?.id === posted && r.data.posts[0].authorId === viewer?.id;
  const cond = hasCond(c);
  const mine = r.ok ? r.data.mine : null;
  const top = r.ok ? (r.data.weekly[0]?.total ?? 0) : 0;
  return (
    <div className="kd kd-home">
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
            key={conditionHref("", c)}
            c={c}
            nations={r.data.nations.map((n) => ({ value: String(n.id), label: n.name, color: natColor(n).c }))}
            genres={r.data.filterGenres}
            eras={r.data.filterEras}
            applyTo="/kingdom"
          />
          <main className="kd-main">
            <KingdomSide>
              <SideSection id="kd-me" title="마이스탯" badge={mine?.nation ? `내 소속 · ${mine.nation.name}` : undefined} dark>
                {mine ? (
                  <>
                    <div className="who">
                      <Avatar n={mine.nation} />
                      <b>{mine.nickname}</b>
                      <Link href="/producers" className="go">내 프로필 보기</Link>
                    </div>
                    <dl>
                      {([["올린 글", mine.posts], ["받은 좋아요", mine.likes], ["공유 수", mine.shares], ["추천한 크레딧", mine.credits]] as const).map(([k, v]) => (
                        <div key={k}><dt>{k}</dt><dd>{v.toLocaleString("ko-KR")}</dd></div>
                      ))}
                    </dl>
                    <Link href="/producers" className="go wide">내 프로필 보기</Link>
                  </>
                ) : (
                  <>
                    <p>{viewer ? "닉네임과 소속 나라를 정하면 여기에 보여요." : "로그인하면 내 활동이 여기에 보여요."}</p>
                    {viewer ? <Link href="/producers/edit" className="go">프로필 만들기</Link> : <Link href="/login?next=%2Fkingdom" className="go">로그인하기</Link>}
                  </>
                )}
              </SideSection>
              <SideSection id="kd-war" title="이번 주 진영전" dark>
                <div className="kd-war">
                  {r.data.weekly.slice(0, 3).map((w, i) => (
                    <div className="r" key={w.nation.id}>
                      <span className="nm"><b>{w.total > 0 ? r.data.weekly.filter((x) => x.total > w.total).length + 1 : "–"}</b>{w.nation.name}</span>
                      <span className="bar"><i style={{ width: `${top > 0 ? Math.round((w.total / top) * 100) : 0}%`, background: WAR_FILL[i] }} /></span>
                      <span className="sc">{w.total}</span>
                    </div>
                  ))}
                </div>
              </SideSection>
              <SideSection id="kd-hot" title="많이 이야기하는 스토리" narrowOpen>
                <div className="kd-hot">
                  {r.data.hot.length === 0 ? (
                    <p>글에 붙은 스토리가 아직 없어요.</p>
                  ) : (
                    r.data.hot.map((w, i) => (
                      <Link key={w.id} href={`/stories/${w.id}`}>
                        <b>{i + 1}</b>
                        <span className="t">{w.title}</span>
                        <span className="c">글 {w.count}</span>
                      </Link>
                    ))
                  )}
                </div>
              </SideSection>
            </KingdomSide>
            <div className="kd-feed">
              {mineUp && <p role="status" className="kd-posted"><b>글을 올렸어요.</b> 아래 맨 위에 있는 글이에요.</p>}
              {cond && (
                <div className="kd-picked">
                  <b>고른 조건</b>
                  <CondChips c={c} names={r.data} base="/kingdom" />
                  <Link href="/kingdom" className="clear">모두 지우기</Link>
                  <span className="n">글 {r.data.posts.length}개</span>
                </div>
              )}
              {r.data.posts.length === 0 ? (
                <div className="kd-panel kd-empty">
                  <b>{cond ? "고른 조건에 맞는 글이 아직 없어요." : "아직 올라온 글이 없어요."}</b>
                  <span>{cond ? "조건을 하나 빼거나 처음 글을 남겨 보세요." : "처음 글을 남겨 보세요."}</span>
                  <span className="acts">
                    {cond && <Link href="/kingdom" className="kd-btng">조건 지우기</Link>}
                    <Link href="/kingdom/write" className="kd-btn">글쓰기</Link>
                  </span>
                </div>
              ) : (
                <div className="kd-panel">
                  {r.data.posts.map((p) => (
                    <FeedPost key={p.id} p={p} viewerId={viewer?.id ?? null} fresh={mineUp && p.id === posted} />
                  ))}
                </div>
              )}
            </div>
          </main>
          <Link href="/kingdom/write" className="kd-fab"><PlusIcon /><span>글쓰기</span></Link>
        </>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, FactionLine, NatChip, PostMedia, Tags, thumbFill, WriteLink } from "@/components/stories/kingdom-ui";
import { LoadError, ago } from "@/components/stories/shared";
import { getCurrentUser } from "@/lib/auth";
import { isUuid } from "@/lib/stories";
import { loadProducer, loadProducerList } from "@/lib/kingdom";
import { createAuthClient } from "@/lib/supabase/server";
import { kstIso } from "@/lib/time";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "프로듀서" };
export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const Hero = () => (
  <section className="kd-hero">
    <h1>킹덤</h1>
    <p>당신의 킹덤을 아클링스 위에 펼치세요!</p>
  </section>
);

// /producers            → 로그인했고 프로듀서 프로필이 있으면 내 프로필, 아니면 프로듀서 목록
// /producers?u=<사용자 번호> → 그 프로듀서의 공개 프로필 (kind=meme|post 로 올린 글 거르기)
export default async function ProducersPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  let uid = first(sp.u);
  const kindRaw = first(sp.kind);
  const kind: "all" | "meme" | "post" = kindRaw === "meme" || kindRaw === "post" ? kindRaw : "all";
  let own = false;
  if (!uid) {
    const user = await getCurrentUser();
    if (user) {
      const sb = await createAuthClient();
      const { data } = await sb.from("producer_profiles").select("user_id").eq("user_id", user.id).limit(1);
      if (data && data[0]) {
        uid = user.id;
        own = true;
      }
    }
  }
  if (uid && !isUuid(uid)) uid = "";
  if (uid && !own) own = (await getCurrentUser())?.id === uid; // 내 번호가 붙은 주소로 와도 내 화면이다

  if (!uid) {
    const list = await loadProducerList();
    return (
      <div className="kd">
        <Hero />
        <main className="pd-main">
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#2a2025" }}>프로듀서</h2>
          {!list.ok ? (
            <LoadError message={list.message} />
          ) : list.data.length === 0 ? (
            <div className="kd-card kd-empty">
              <b>아직 프로듀서가 없어요</b>
              <span>닉네임과 소속 나라를 정하면 프로듀서가 돼요.</span>
              <Link href="/producers/edit" className="kd-btnp">프로필 만들기</Link>
            </div>
          ) : (
            <div className="pd-list">
              {list.data.map((p) => (
                <Link key={p.userId} href={`/producers?u=${p.userId}`}>
                  <Avatar n={p.nation} cls="av" />
                  <span style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                    <b style={{ color: "#2a2025" }}>{p.nickname}</b>
                    <NatChip n={p.nation} />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  const r = await loadProducer(uid, kind);
  if (!r.ok) {
    return (
      <div className="kd">
        <Hero />
        <main className="pd-main"><LoadError message={r.message} /></main>
      </div>
    );
  }
  if (!r.data) {
    return (
      <div className="kd">
        <Hero />
        <main className="pd-main">
          <div className="kd-card kd-empty">
            <b>프로듀서를 찾을 수 없어요</b>
            <span>주소가 바뀌었거나 없는 프로필이에요.</span>
            <Link href="/producers" className="kd-btng">프로듀서 목록으로</Link>
          </div>
        </main>
      </div>
    );
  }
  const d = r.data;
  const tab = (k: "all" | "meme" | "post", label: string, n: number) => (
    <Link key={k} href={k === "all" ? `/producers?u=${d.userId}` : `/producers?u=${d.userId}&kind=${k}`} aria-current={kind === k ? "page" : undefined}>
      {label} {n}
    </Link>
  );
  const stat = (bg: string, fg: string, label: string, n: number) => (
    <div className="pd-stat" style={{ background: bg }}>
      <span style={{ color: fg }}>{label}</span>
      <b>{n}</b>
    </div>
  );
  return (
    <div className="kd">
      <Hero />
      <main className="pd-main">
        {own && <div className="pd-act"><WriteLink /></div>}
        <section className="kd-card pd-top" aria-label="프로필">
          <Avatar n={d.nation} cls="pd-av" />
          <div className="pd-info">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h1>{d.nickname}</h1>
              <NatChip n={d.nation} />
              <span style={{ fontSize: 13 }}>프로듀서 · {kstIso(new Date(d.since)).slice(0, 10).replaceAll("-", ". ")}부터</span>
            </div>
            {own && (
              <span><Link href="/producers/edit" className="kd-btng">프로필 꾸미기</Link></span>
            )}
          </div>
          <div className="pd-stats">
            {stat("#f5ecf0", "#861349", "올린 글", d.stats.posts)}
            {stat("#e3edef", "#1f5a66", "받은 좋아요", d.stats.likes)}
            {stat("#fbf1de", "#7a5410", "공유 수", d.stats.shares)}
            {stat("#e8edf3", "#3d5670", "추천한 크레딧", d.stats.credits)}
            {own && (
              <Link href="/mypage" className="pd-try">
                <i aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 4l2.5 5.1 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" /></svg></i>
                크리에이터에 도전하기
              </Link>
            )}
          </div>
        </section>
        <div className="pd-mid">
          {d.faction && (
            <section className="pd-war">
              <h2>진영전 <span>{d.faction.nation.name}</span></h2>
              <FactionLine f={d.faction} label={`이번 주 ${d.faction.nation.name}`} />
              <p>이번 주에 올린 글 {d.faction.myPosts}개가 {d.faction.nation.name}에 더해졌어요.</p>
            </section>
          )}
        <section className="wide">
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#2a2025" }}>프로듀싱한 스토리</h2>
            <span style={{ fontSize: 13 }}>{d.stats.recommendedWorks}편</span>
          </div>
          {d.works.length === 0 ? (
            <div className="kd-card kd-empty" style={{ padding: "32px 28px" }}>
              <b style={{ fontSize: 15 }}>아직 추천한 스토리가 없어요</b>
            </div>
          ) : (
            <div className="pd-works">
              {d.works.map((w, i) => (
                <Link key={w.id} href={`/stories/${w.id}`}>
                  <span className="th" aria-hidden="true" style={{ background: thumbFill(i) }} />
                  <span className="t">
                    <b className="serif">{w.title}</b>
                    <span style={{ color: "#7a5410" }}>추천 크레딧 {w.credits}</span>
                    <span>밈 {w.memes}개</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
        </div>
        <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#2a2025" }}>올린 글</h2>
            <nav className="pd-tabs" aria-label="글 종류">
              {tab("all", "전체", d.counts.all)}
              {tab("meme", "밈", d.counts.meme)}
              {tab("post", "글", d.counts.post)}
            </nav>
          </div>
          {d.posts.length === 0 ? (
            <div className="kd-card kd-empty">
              <b>아직 올린 글이 없어요</b>
            </div>
          ) : (
            <div className="pd-grid">
              {d.posts.map((p) => (
                <article key={p.id} className="pd-post">
                  <div className="k">
                    <b>{p.kind === "meme" ? "밈" : "글"}</b>
                    <span>{ago(p.created_at)}</span>
                  </div>
                  <PostMedia p={p} ratio="4/3" />
                  {p.body && <p>{p.body}</p>}
                  <div><Tags p={p} /></div>
                  <div className="f">
                    <span>좋아요 {p.like_count}</span>
                    <span>댓글 {p.comment_count}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

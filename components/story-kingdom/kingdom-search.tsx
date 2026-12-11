"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

const btnP: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  minHeight: 44,
  padding: "0 20px",
  borderRadius: 999,
  border: "1.5px solid #a61e5c",
  background: "#a61e5c",
  color: "#fff",
  fontWeight: 700,
  fontSize: 14,
  boxShadow: "0 8px 24px -10px rgba(166,30,92,.55)",
  textDecoration: "none",
  boxSizing: "border-box",
};

function Hero() {
  return (
    <section style={{ position: "relative", minHeight: 211, boxSizing: "border-box", padding: "80px 0 48px", background: "#faf7f8" }}>
      <h1 style={{ margin: "0 auto", position: "relative", top: -3, textAlign: "center", fontSize: 32, lineHeight: 1.3, color: "#2a2025", letterSpacing: "-0.02em", fontWeight: 700 }}>킹덤</h1>
      <p style={{ margin: "12px auto 0", position: "relative", top: -3, textAlign: "center", fontSize: 18 }}>당신의 킹덤을 아클링스 위에 펼치세요!</p>
    </section>
  );
}

function Finder() {
  return (
    <main style={{ maxWidth: 1440, margin: "0 auto", padding: "0 80px", boxSizing: "border-box" }} className="k-pad">
      <div style={{ position: "relative", maxWidth: 640, margin: "0 auto 20px" }}>
        <form action="/dev-preview/kingdom/search" style={{ display: "flex", gap: 8 }}>
          <label style={{ flex: 1, display: "flex" }}>
            <span style={{ position: "absolute", left: -9999 }}>킹덤 찾기</span>
            <input name="q" defaultValue="[검색어]" placeholder="글이나 닉네임으로 찾기" style={{ flex: 1, minWidth: 0, height: 44, padding: "0 18px", border: "1px solid #e8dfe3", borderRadius: 999, background: "#fff", font: "inherit", fontSize: 14, boxSizing: "border-box" }} />
          </label>
          <button type="submit" style={btnP}>검색</button>
          <Link href="/dev-preview/kingdom?filter=1" style={{ ...btnP, color: "#a61e5c", borderColor: "#a61e5c", background: "#fff", boxShadow: "none" }}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16" /><path d="M7 12h10" /><path d="M10 18h4" /></svg>
            필터
          </Link>
        </form>
      </div>
    </main>
  );
}

function Head({ nation, border, bg, ink }: { nation: string; border: string; bg: string; ink: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
      <span style={{ width: 34, height: 34, borderRadius: "50%", border: `2.5px solid ${border}`, background: bg, boxSizing: "border-box", flex: "none" }} />
      <b style={{ color: "#2a2025" }}>[닉네임]</b>
      <span style={{ padding: "2px 9px", borderRadius: 999, border: `1px solid ${border}`, color: ink, fontSize: 11, lineHeight: 1.5 }}>{nation}</span>
      <span style={{ marginLeft: "auto", fontSize: 12 }}>[시간]</span>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <article style={{ margin: 0, background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
      {children}
    </article>
  );
}

function Media({ ratio, label }: { ratio: string; label: string }) {
  return <div style={{ aspectRatio: ratio, borderRadius: 14, background: "#e3edef", display: "grid", placeItems: "center", color: "#1f5a66", fontSize: 13 }}>{label}</div>;
}

function Meta({ tag }: { tag: string }) {
  return (
    <>
      <Link href="/dev-preview/kingdom/search" style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66", textDecoration: "none" }}>#{tag}</Link>
      <div style={{ display: "flex", gap: 14, fontSize: 12, color: "#574a50" }}>
        <span>좋아요 [수]</span>
        <span>댓글 [수]</span>
      </div>
    </>
  );
}

function Mark({ children }: { children: React.ReactNode }) {
  return <mark style={{ background: "#fbf1de", color: "#2a2025", padding: "0 2px", borderRadius: 4 }}>{children}</mark>;
}

const narrow = `
@media (max-width: 899px) {
  .k-pad { padding-left: 16px !important; padding-right: 16px !important; }
  .k-2, .k-3 { grid-template-columns: 1fr !important; }
  .k-sidegrid { display: flex !important; flex-direction: column !important; }
  .k-sidegrid > :first-child { grid-column: auto !important; width: 100% !important; }
  .k-sidegrid > :last-child { align-self: flex-end !important; width: min(280px, 100%) !important; }
}
`;

export function KingdomSearch({ empty }: { empty: boolean }) {
  return (
    <div style={{ background: "#faf7f8", color: "#574a50", fontSize: 14, lineHeight: 1.6, wordBreak: "keep-all", minHeight: empty ? 1843 : 2285 }}>
      <style>{narrow}</style>
      <TopNav />
      <Hero />
      <Finder />
      <main style={{ maxWidth: 1440, margin: "0 auto", padding: "12px 80px 80px", boxSizing: "border-box" }} className="k-pad">
        <div style={{ width: "100%", maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Link href="/dev-preview/kingdom" aria-label="킹덤 전체로" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 44, minHeight: 44, color: "#574a50", textDecoration: "none" }}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
            </Link>
            <h2 style={{ margin: 0, position: "relative", top: -3, fontSize: 26, fontWeight: 700, lineHeight: 1.6, letterSpacing: empty ? "-0.02em" : "-0.025em", color: "#2a2025" }}>
              {empty ? "「[검색어]」 결과" : "「[검색어]」 · #[태그] · [고른 조건] 결과"}
            </h2>
            <span style={{ fontSize: 14, position: "relative", top: -3 }}>{empty ? "0건" : "모두 [수]건"}</span>
            {empty ? (
              <span style={{ marginLeft: 12, display: "inline-flex" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 34, padding: "0 10px 0 14px", borderRadius: 999, background: "#574a50", color: "#fff", fontSize: 13, fontWeight: 700 }}>읍루 ×</span>
              </span>
            ) : (
              <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, fontSize: 14, background: "#a61e5c", color: "#fff", fontWeight: 700 }}>전체</span>
                {["글 [수]", "스토리 [수]", "프로듀서 [수]"].map((label) => (
                  <span key={label} style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, fontSize: 14, background: "#fff", color: "#574a50", border: "1px solid #e8dfe3" }}>{label}</span>
                ))}
              </div>
            )}
          </div>
          {empty ? <EmptyBody /> : <ResultBody />}
        </div>
      </main>
      <StoryFooter />
    </div>
  );
}

function ResultBody() {
  return (
    <>
      <div className="k-2" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 24 }}>
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.6, color: "#2a2025" }}>스토리</h3>
            <span style={{ fontSize: 13 }}>[수]</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            {[
              ["악의 꽃", "akui-kkot", "#a61e5c"],
              ["사다함의 꿈", "sadaham", "#5f7c99"],
            ].map(([title, id, color]) => (
              <Link key={title} href={`/dev-preview/stories/${id}`} style={{ display: "flex", alignItems: "center", gap: 14, background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: 14, textDecoration: "none" }}>
                <span style={{ width: 54, height: 72, borderRadius: 10, background: color, flex: "none" }} />
                <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <b className="font-serif" style={{ fontSize: 16, color: "#2a2025" }}>{title}</b>
                  <span style={{ fontSize: 12, color: "#574a50" }}>킹덤 글 [수]개</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.6, color: "#2a2025" }}>프로듀서</h3>
            <span style={{ fontSize: 13 }}>[수]</span>
          </div>
          <div className="k-3" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
            {[
              ["사로국", "#a61e5c", "#f5ecf0", "#a61e5c"],
              ["부여", "#1f5a66", "#e3edef", "#1f5a66"],
              ["사로국", "#a61e5c", "#f5ecf0", "#a61e5c"],
            ].map(([nation, border, bg, ink], i) => (
              <span key={`${nation}-${i}`} style={{ display: "flex", alignItems: "center", gap: 12, background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: 14 }}>
                <span style={{ width: 44, height: 44, borderRadius: "50%", border: `2.5px solid ${border}`, background: bg, boxSizing: "border-box", flex: "none" }} />
                <span style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                  <b style={{ fontSize: 14, color: "#2a2025" }}>[닉네임]</b>
                  <span style={{ padding: "2px 9px", borderRadius: 999, border: `1px solid ${border}`, color: ink, fontSize: 11, lineHeight: 1.5 }}>{nation}</span>
                </span>
              </span>
            ))}
          </div>
        </section>
      </div>
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.6, color: "#2a2025" }}>글</h3>
          <span style={{ fontSize: 13 }}>[수]</span>
          <span style={{ marginLeft: "auto", fontSize: 13 }}><b style={{ color: "#2a2025" }}>관련순</b> · 최신순 · 인기순</span>
        </div>
        <div className="k-3" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20, alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card>
              <Head nation="사로국" border="#a61e5c" bg="#f5ecf0" ink="#a61e5c" />
              <Media ratio="4 / 3" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[글 내용 중 <Mark>[검색어]</Mark>가 들어간 부분. 두 줄쯤 되는 글입니다.]</p>
              <Meta tag="악의 꽃" />
            </Card>
            <Card>
              <Head nation="사로국" border="#a61e5c" bg="#f5ecf0" ink="#a61e5c" />
              <Media ratio="4 / 3" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[짧은 글 · <Mark>[검색어]</Mark>]</p>
              <Meta tag="사다함의 꿈" />
            </Card>
            <Card>
              <Head nation="목지국" border="#d89a24" bg="#fbf1de" ink="#9a6a12" />
              <Media ratio="5 / 4" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[짧은 글 · <Mark>[검색어]</Mark>]</p>
              <Meta tag="사다함의 꿈" />
            </Card>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card>
              <Head nation="부여" border="#1f5a66" bg="#e3edef" ink="#1f5a66" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[짧은 글 · <Mark>[검색어]</Mark>]</p>
              <Meta tag="사다함의 꿈" />
            </Card>
            <Card>
              <Head nation="동예" border="#1f5a66" bg="#e3edef" ink="#1f5a66" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[아주 긴 글. 회차를 읽고 남긴 긴 감상문이라 문단이 여럿입니다. <Mark>[검색어]</Mark>가 중간에 들어 있고, 카드에는 앞부분 네댓 줄까지만 보이고 나머지는 「더 보기」로 엽니다.]</p>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#574a50" }}>더 보기</span>
              <Meta tag="악의 꽃" />
            </Card>
            <Card>
              <Head nation="부여" border="#1f5a66" bg="#e3edef" ink="#1f5a66" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[긴 글. <Mark>[검색어]</Mark>가 들어간 문장이 있고, 앞뒤 내용이 세 줄 넘게 이어지는 글입니다. 감상이나 해석을 길게 남긴 글이 이렇게 보입니다.]</p>
              <Meta tag="악의 꽃" />
            </Card>
            <Card>
              <Head nation="탐라" border="#574a50" bg="#efe9eb" ink="#574a50" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[글 내용 중 <Mark>[검색어]</Mark>가 들어간 부분. 두 줄쯤 되는 글입니다.]</p>
              <Meta tag="단 하나의 꿈" />
            </Card>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card>
              <Head nation="십제국" border="#d89a24" bg="#fbf1de" ink="#9a6a12" />
              <Media ratio="4 / 3" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[긴 글. <Mark>[검색어]</Mark>가 들어간 문장이 있고, 앞뒤 내용이 세 줄 넘게 이어지는 글입니다. 감상이나 해석을 길게 남긴 글이 이렇게 보입니다.]</p>
              <Meta tag="단 하나의 꿈" />
            </Card>
            <Card>
              <Head nation="구야국" border="#a61e5c" bg="#f5ecf0" ink="#a61e5c" />
              <Media ratio="16 / 9" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[글 내용 중 <Mark>[검색어]</Mark>가 들어간 부분. 두 줄쯤 되는 글입니다.]</p>
              <Meta tag="악의 꽃" />
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}

function EmptyBody() {
  return (
    <>
      <div className="k-sidegrid" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20 }}>
        <section style={{ gridColumn: "span 2", position: "relative", overflow: "hidden", borderRadius: 28, background: "#2a2025", padding: "36px 40px", display: "flex", flexDirection: "column", gap: 14, justifyContent: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#d89a24" }}>아직 아무도 꺼내지 않은 이야기</span>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 700, lineHeight: 1.35, color: "#fff" }}>고른 조건에 맞는 글이 아직 없어요.<br />첫 글을 남겨 보세요.</h3>
          <p style={{ margin: 0, fontSize: 15, color: "#e8dfe3" }}>처음 남긴 글은 이 조건으로 찾는 사람에게 가장 먼저 보입니다.</p>
          <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <Link href="/dev-preview/kingdom/write" style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 52, padding: "0 26px", borderRadius: 999, background: "#a61e5c", color: "#fff", fontSize: 15, fontWeight: 700, textDecoration: "none" }}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
              첫 글 쓰기
            </Link>
            <Link href="/dev-preview/kingdom" style={{ display: "inline-flex", alignItems: "center", minHeight: 52, padding: "0 26px", borderRadius: 999, border: "1.5px solid #fff", boxSizing: "content-box", color: "#fff", fontSize: 15, fontWeight: 700, textDecoration: "none" }}>조건 지우기</Link>
          </div>
        </section>
        <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, lineHeight: 1.6, color: "#2a2025" }}>이렇게 찾아볼 수도 있어요</h3>
          <span style={{ fontSize: 13 }}>스토리로 찾기</span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {["#악의 꽃", "#사다함의 꿈", "#단 하나의 꿈"].map((tag) => (
              <Link key={tag} href="/dev-preview/kingdom/search" style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, border: "1px solid #1f5a66", boxSizing: "content-box", color: "#1f5a66", fontSize: 14, background: "#fff", textDecoration: "none" }}>{tag}</Link>
            ))}
          </div>
          <span style={{ fontSize: 13 }}>글이 많은 나라</span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link href="/dev-preview/kingdom/search" style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, border: "1px solid #a61e5c", boxSizing: "content-box", color: "#a61e5c", fontSize: 14, background: "#fff", textDecoration: "none" }}>사로국</Link>
            <Link href="/dev-preview/kingdom/search" style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, border: "1px solid #1f5a66", boxSizing: "content-box", color: "#1f5a66", fontSize: 14, background: "#fff", textDecoration: "none" }}>부여</Link>
            <Link href="/dev-preview/kingdom/search" style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, border: "1px solid #d89a24", boxSizing: "content-box", color: "#9a6a12", fontSize: 14, background: "#fff", textDecoration: "none" }}>십제국</Link>
          </div>
        </section>
      </div>
      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.6, color: "#2a2025" }}>지금 킹덤에서 많이 본 글</h3>
          <Link href="/dev-preview/kingdom" style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, color: "#a61e5c", textDecoration: "none" }}>킹덤 전체 보기</Link>
        </div>
        <div className="k-3" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20, alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card>
              <Head nation="사로국" border="#a61e5c" bg="#f5ecf0" ink="#a61e5c" />
              <Media ratio="4 / 3" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[지금 킹덤에서 많이 본 글. 두 줄쯤 되는 글입니다.]</p>
              <Meta tag="악의 꽃" />
            </Card>
            <Card>
              <Head nation="구야국" border="#a61e5c" bg="#f5ecf0" ink="#a61e5c" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[많이 본 글. 한 줄 반 정도 되는 글입니다.]</p>
              <Meta tag="악의 꽃" />
            </Card>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card>
              <Head nation="부여" border="#1f5a66" bg="#e3edef" ink="#1f5a66" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[짧은 글]</p>
              <Meta tag="사다함의 꿈" />
            </Card>
            <Card>
              <Head nation="동예" border="#1f5a66" bg="#e3edef" ink="#1f5a66" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[댓글이 많이 달린 글. 두 줄쯤 되는 글입니다.]</p>
              <Meta tag="악의 꽃" />
            </Card>
            <Card>
              <Head nation="사로국" border="#a61e5c" bg="#f5ecf0" ink="#a61e5c" />
              <Media ratio="4 / 3" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[짧은 글]</p>
              <Meta tag="사다함의 꿈" />
            </Card>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card>
              <Head nation="십제국" border="#d89a24" bg="#fbf1de" ink="#9a6a12" />
              <Media ratio="4 / 3" label="[이미지·영상]" />
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[많이 본 글. 감상을 길게 남겨 세 줄 넘게 이어지는 글입니다. 카드 높이가 저마다 다릅니다.]</p>
              <Meta tag="단 하나의 꿈" />
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}

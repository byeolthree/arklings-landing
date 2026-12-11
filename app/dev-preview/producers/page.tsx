import Link from "next/link";
import type { Metadata } from "next";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = { title: "프로듀서", robots: { index: false } };

const btnP = {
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
  boxSizing: "border-box" as const,
};

const card = { margin: 0, background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: 18, display: "flex", flexDirection: "column", gap: 10 } as const;

function Counts({ where }: { where?: string[] }) {
  return (
    <>
      {where ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: "#8a7d83" }}>함께 올린 곳</span>
          {where.map((name) => (
            <span key={name} style={{ padding: "2px 8px", borderRadius: 999, border: "1px solid #e8dfe3", fontSize: 11, color: "#574a50" }}>{name}</span>
          ))}
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 14, fontSize: 12, color: "#574a50" }}>
        <span>좋아요 [수]</span>
        <span>댓글 [수]</span>
        <span>공유 [수]</span>
      </div>
    </>
  );
}

export default function ProducerPage() {
  return (
    <div style={{ width: "100%", minHeight: 1800, color: "#574a50", fontSize: 14, lineHeight: 1.6, wordBreak: "keep-all", position: "relative", background: "#faf7f8" }}>
      <style>{`@media (max-width:899px){.mq-pad{padding-left:16px!important;padding-right:16px!important}.mq-cols{grid-template-columns:1fr!important}.mq-span{grid-column:auto!important}}`}</style>
      <TopNav />
      <section style={{ position: "relative", minHeight: 211, boxSizing: "border-box", padding: "80px 0 48px", background: "#faf7f8" }}>
        <h1 style={{ margin: "0 auto", position: "relative", top: -3, textAlign: "center", fontSize: 32, lineHeight: 1.3, color: "#2a2025", letterSpacing: "-0.02em", fontWeight: 700 }}>킹덤</h1>
        <p style={{ margin: "12px auto 0", position: "relative", top: -3, textAlign: "center", fontSize: 18 }}>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="mq-pad" style={{ maxWidth: 1280, margin: "0 auto", padding: "0 80px 0", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 28, position: "relative" }}>
        <div style={{ marginBottom: -4 }}>
          <div style={{ height: 44 }} />
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end", minHeight: 51, marginTop: 6 }}>
            <Link href="/dev-preview/kingdom/write" aria-label="글쓰기" style={btnP}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              글쓰기
            </Link>
          </div>
        </div>
        <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "32px 36px", display: "flex", gap: 28, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Link href="/dev-preview/producers/edit" aria-label="프로필 꾸미기" style={{ display: "block", width: 112, height: 112, borderRadius: "50%", border: "4px solid #a61e5c", background: "#f5ecf0", boxSizing: "border-box", flex: "none" }} />
          <div style={{ flex: "1 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", position: "relative", top: -2 }}>
              <h1 style={{ margin: 0, fontSize: 30, color: "#2a2025", fontWeight: 700 }}>[닉네임]</h1>
              <span style={{ padding: "3px 12px", borderRadius: 999, border: "1px solid #a61e5c", color: "#a61e5c", fontSize: 13, lineHeight: 1.5 }}>사로국</span>
              <span style={{ fontSize: 13 }}>프로듀서 · [가입일]부터</span>
            </div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: "#2a2025" }}>[한 줄 소개]</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                ["유튜브", "[채널 이름]"],
                ["인스타", "[계정]"],
                ["X", "[계정]"],
              ].map(([name, value]) => (
                <span key={name} style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 36, padding: "0 14px", borderRadius: 999, border: "1px solid #e8dfe3", background: "#fff", color: "#2a2025", fontSize: 13 }}>
                  <b style={{ fontSize: 11, color: "#574a50" }}>{name}</b>
                  {value}
                </span>
              ))}
              <Link href="/dev-preview/producers/edit" style={{ display: "inline-flex", alignItems: "center", minHeight: 36, padding: "0 6px", fontSize: 13, color: "#574a50", textDecoration: "underline", textUnderlineOffset: 3 }}>SNS 연결 관리</Link>
            </div>
          </div>
          <div className="mq-cols" style={{ flex: "1 1 100%", display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 12 }}>
            {[
              ["올린 글", "#f5ecf0", "#861349"],
              ["받은 좋아요", "#e3edef", "#1f5a66"],
              ["공유로 들어온 가입", "#fbf1de", "#7a5410"],
              ["추천한 크레딧", "#e8edf3", "#3d5670"],
            ].map(([label, bg, color]) => (
              <div key={label} style={{ background: bg, borderRadius: 18, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, color }}>{label}</span>
                <b style={{ fontSize: 24, color: "#2a2025" }}>[수]</b>
              </div>
            ))}
            <span style={{ background: "#2a2025", borderRadius: 18, padding: "16px 18px", display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 32, height: 32, borderRadius: 10, background: "#d89a24", flex: "none" }} />
              <b style={{ fontSize: 14, color: "#fff", whiteSpace: "nowrap", overflow: "hidden" }}>크리에이터에 도전하기</b>
            </span>
          </div>
        </section>
        <div className="mq-cols" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20 }}>
          <section style={{ borderRadius: 22, background: "#2a2025", padding: "22px 24px", display: "flex", flexDirection: "column", gap: 12, justifyContent: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <b style={{ fontSize: 16, color: "#fff" }}>진영전</b>
              <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 10, background: "#a61e5c", color: "#fff" }}>사로국</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "#e8dfe3" }}>
              <span>이번 주 사로국</span>
              <span style={{ flex: 1, height: 8, borderRadius: 4, background: "#3d3136", display: "block" }}>
                <span style={{ width: "86%", height: 8, borderRadius: 4, background: "#a61e5c", display: "block" }} />
              </span>
              <span>1위</span>
            </div>
            <span style={{ fontSize: 13, color: "#cfc3c8" }}>이번 주에 올린 글 [수]개가 사로국에 더해졌어요.</span>
          </section>
          <section className="mq-span" style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: "#2a2025" }}>프로듀싱한 스토리</h2>
              <span style={{ fontSize: 13 }}>[수]편</span>
            </div>
            <div className="mq-cols" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
              {[
                ["악의 꽃", "akui-kkot", "#a61e5c"],
                ["사다함의 꿈", "sadaham", "#5f7c99"],
                ["단 하나의 꿈", "one-dream", "#6f8a7a"],
              ].map(([title, id, color]) => (
                <Link key={title} href={`/dev-preview/stories/${id}`} style={{ display: "flex", alignItems: "center", gap: 14, background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: 14, textDecoration: "none" }}>
                  <span style={{ width: 54, height: 72, borderRadius: 10, background: color, flex: "none" }} />
                  <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <b className="font-serif" style={{ fontSize: 16, color: "#2a2025" }}>{title}</b>
                    <span style={{ fontSize: 12, color: "#7a5410" }}>추천 크레딧 [수]</span>
                    <span style={{ fontSize: 12, color: "#574a50" }}>밈 [수]개</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
        <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: 18, color: "#2a2025" }}>올린 글</h2>
            <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, fontSize: 14, background: "#a61e5c", color: "#fff", fontWeight: 700 }}>전체 [수]</span>
              {["밈 [수]", "감상 [수]", "자문 [수]", "2차 창작 [수]"].map((label) => (
                <span key={label} style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 999, fontSize: 14, background: "#fff", color: "#574a50", border: "1px solid #e8dfe3" }}>{label}</span>
              ))}
            </div>
          </div>
          <div className="mq-cols" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20, alignItems: "start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <article style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}><b style={{ color: "#a61e5c", fontSize: 13 }}>밈</b><span style={{ marginLeft: "auto" }}>[시간]</span></div>
                <div style={{ aspectRatio: "4 / 3", borderRadius: 14, background: "#e3edef", display: "grid", placeItems: "center", color: "#1f5a66", fontSize: 13 }}>[이미지·영상]</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[밈에 붙인 한마디]</p>
                <Link href="/dev-preview/kingdom/search" style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66", textDecoration: "none" }}>#악의 꽃</Link>
                <Counts where={["쇼츠", "릴스"]} />
              </article>
              <article style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}><b style={{ color: "#a61e5c", fontSize: 13 }}>밈</b><span style={{ marginLeft: "auto" }}>[시간]</span></div>
                <div style={{ aspectRatio: "4 / 3", borderRadius: 14, background: "#e3edef", display: "grid", placeItems: "center", color: "#1f5a66", fontSize: 13 }}>[이미지·영상]</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[밈에 붙인 한마디]</p>
                <Link href="/dev-preview/kingdom/search" style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66", textDecoration: "none" }}>#악의 꽃</Link>
                <Counts where={["쇼츠", "릴스", "X"]} />
              </article>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <article style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}><b style={{ color: "#a61e5c", fontSize: 13 }}>감상</b><span style={{ marginLeft: "auto" }}>[시간]</span></div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[회차를 읽고 남긴 감상. 세 줄 넘게 이어지는 긴 글입니다. 회차 번호와 함께 남깁니다.]</p>
                <Link href="/dev-preview/kingdom/search" style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66", textDecoration: "none" }}>#악의 꽃</Link>
                <Counts />
              </article>
              <article style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}><b style={{ color: "#a61e5c", fontSize: 13 }}>자문</b><span style={{ marginLeft: "auto" }}>[시간]</span></div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[고증 이야기. 두 줄쯤 되는 글입니다.]</p>
                <Link href="/dev-preview/kingdom/search" style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66", textDecoration: "none" }}>#단 하나의 꿈</Link>
                <Counts />
              </article>
              <article style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}><b style={{ color: "#a61e5c", fontSize: 13 }}>2차 창작</b><span style={{ marginLeft: "auto" }}>[시간]</span></div>
                <div style={{ aspectRatio: "5 / 4", borderRadius: 14, background: "#e3edef", display: "grid", placeItems: "center", color: "#1f5a66", fontSize: 13 }}>[이미지·영상]</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[그린 그림 소개]</p>
                <Link href="/dev-preview/kingdom/search" style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66", textDecoration: "none" }}>#악의 꽃</Link>
                <Counts where={["인스타"]} />
              </article>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <article style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}><b style={{ color: "#a61e5c", fontSize: 13 }}>밈</b><span style={{ marginLeft: "auto" }}>[시간]</span></div>
                <div style={{ aspectRatio: "4 / 3", borderRadius: 14, background: "#e3edef", display: "grid", placeItems: "center", color: "#1f5a66", fontSize: 13 }}>[이미지·영상]</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#2a2025" }}>[짧은 한마디]</p>
                <Link href="/dev-preview/kingdom/search" style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66", textDecoration: "none" }}>#사다함의 꿈</Link>
                <Counts where={["X"]} />
              </article>
            </div>
          </div>
        </section>
      </main>
      <StoryFooter />
    </div>
  );
}

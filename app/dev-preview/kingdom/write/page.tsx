import Link from "next/link";
import type { Metadata } from "next";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = { title: "킹덤 글쓰기", robots: { index: false } };

const btnP = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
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
const btnG = { ...btnP, color: "#574a50", borderColor: "#574a50", background: "transparent", boxShadow: "none" };

export default function WritePage() {
  return (
    <div style={{ background: "#faf7f8", color: "#574a50", fontSize: 14, lineHeight: 1.6, wordBreak: "keep-all", minHeight: 1766 }}>
      <style>{`@media (max-width:899px){.k-pad{padding-left:16px!important;padding-right:16px!important}.k-4{grid-template-columns:1fr 1fr!important}.k-row{display:flex!important;flex-direction:column!important}.k-side{align-self:flex-end!important;width:min(260px,100%)!important;max-width:260px!important;margin-left:auto!important}}`}</style>
      <TopNav />
      <section style={{ position: "relative", minHeight: 211, boxSizing: "border-box", padding: "80px 0 48px", background: "#faf7f8" }}>
        <h1 style={{ margin: "0 auto", position: "relative", top: -3, textAlign: "center", fontSize: 32, lineHeight: 1.3, color: "#2a2025", letterSpacing: "-0.02em", fontWeight: 700 }}>킹덤</h1>
        <p style={{ margin: "12px auto 0", position: "relative", top: -3, textAlign: "center", fontSize: 18 }}>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="k-pad" style={{ maxWidth: 1280, margin: "0 auto", padding: "0 80px 80px", boxSizing: "border-box" }}>
        <Link href="/dev-preview/kingdom" style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, fontSize: 14, color: "#574a50", marginLeft: -12, textDecoration: "none" }}>← 킹덤</Link>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, margin: "6px 0 24px", flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, position: "relative", top: -3, fontSize: 32, color: "#2a2025", letterSpacing: "-0.02em", fontWeight: 700 }}>글쓰기</h1>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span style={{ fontSize: 13 }}>킹덤 + 2곳에 올라가요</span>
            <Link href="/dev-preview/kingdom" style={btnG}>취소</Link>
            <Link href="/dev-preview/kingdom" style={btnP}>올리기</Link>
          </div>
        </div>
        <div className="k-row" style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 640px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
            <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "24px 28px", display: "flex", flexDirection: "column", gap: 12 }}>
              <b style={{ fontSize: 16, color: "#2a2025" }}>무엇을 올리나요?</b>
              <div className="k-4" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
                {[
                  ["밈", "짤·짧은 영상", true],
                  ["감상", "회차를 읽고 남기는 글", false],
                  ["자문", "고증·해석 이야기", false],
                  ["2차 창작", "그림·굿즈·팬픽", false],
                ].map(([title, desc, on]) => (
                  <button key={String(title)} type="button" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4, padding: "14px 16px", borderRadius: 18, font: "inherit", textAlign: "left", cursor: "pointer", boxSizing: "content-box", border: on ? "1.5px solid #a61e5c" : "1px solid #e8dfe3", background: on ? "#f5ecf0" : "#fff" }}>
                    <b style={{ fontSize: 15, color: on ? "#a61e5c" : "#2a2025" }}>{title}</b>
                    <span style={{ fontSize: 12, color: "#574a50" }}>{desc}</span>
                  </button>
                ))}
              </div>
            </section>
            <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "24px 28px", display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="k-4" style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 12 }}>
                <div style={{ gridColumn: "span 3", aspectRatio: "4 / 3", borderRadius: 18, border: "2px dashed #9fc0c7", boxSizing: "content-box", background: "#e3edef", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, color: "#1f5a66" }}>
                  <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 15l5-5 4 4 3-3 6 6" /></svg>
                  <b style={{ fontSize: 15 }}>밈 이미지·영상을 끌어다 놓으세요</b>
                  <span style={{ fontSize: 13, color: "#574a50" }}>세로 영상이면 쇼츠·릴스에 그대로 올라가요</span>
                </div>
                <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ flex: 1, borderRadius: 14, background: "#e3edef", display: "grid", placeItems: "center", color: "#1f5a66", fontSize: 13, position: "relative", minHeight: 120 }}>
                    [첨부한 영상 · 0:15]
                    <button type="button" aria-label="첨부 빼기" style={{ position: "absolute", top: 8, right: 8, width: 28, height: 28, borderRadius: "50%", border: 0, background: "rgba(42,32,37,.6)", color: "#fff" }}>×</button>
                  </div>
                  <span style={{ minHeight: 48, borderRadius: 14, border: "1px solid #e8dfe3", display: "grid", placeItems: "center", color: "#574a50", fontSize: 13 }}>회차 장면 가져오기</span>
                </div>
              </div>
              <label style={{ display: "block" }}>
                <span style={{ position: "absolute", left: -9999 }}>글 내용</span>
                <textarea readOnly value="" placeholder="[적고 있는 글]" style={{ display: "block", width: "100%", minHeight: 120, padding: "16px 18px", border: "1px solid #e8dfe3", borderRadius: 18, outline: 0, resize: "vertical", font: "inherit", fontSize: 16, lineHeight: 1.7, color: "#2a2025", boxSizing: "border-box" }} />
              </label>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: -10 }}>
                <span>X에는 앞 [최대]자까지만 올라가요</span>
                <span>[현재]/[최대]자</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <b style={{ fontSize: 14, color: "#2a2025" }}>어느 스토리 밈인가요?</b>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 18px", borderRadius: 999, border: "1px solid #1f5a66", fontSize: 14, background: "#1f5a66", color: "#fff", fontWeight: 700 }}>#악의 꽃</button>
                  {["#사다함의 꿈", "#단 하나의 꿈"].map((tag) => (
                    <button key={tag} type="button" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 18px", borderRadius: 999, border: "1px solid #1f5a66", fontSize: 14, background: "#fff", color: "#1f5a66" }}>{tag}</button>
                  ))}
                </div>
              </div>
            </section>
          </div>
          <aside className="k-side" style={{ flex: "1 1 360px", maxWidth: 420, minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}>
            <section style={{ borderRadius: 22, background: "#2a2025", padding: "22px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ width: 52, height: 52, borderRadius: "50%", border: "3px solid #a61e5c", background: "#f5ecf0", boxSizing: "border-box", flex: "none" }} />
                <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <b style={{ fontSize: 16, color: "#fff" }}>[내 닉네임]</b>
                  <span style={{ alignSelf: "flex-start", padding: "2px 9px", borderRadius: 999, border: "1px solid #f5ecf0", color: "#fff", fontSize: 11, lineHeight: 1.5 }}>사로국 프로듀서</span>
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
                {[
                  ["올린 밈", "#fff"],
                  ["받은 좋아요", "#fff"],
                  ["공유로 온 가입", "#f0c46a"],
                ].map(([label, color]) => (
                  <div key={label} style={{ background: "#3a2d33", borderRadius: 14, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 11, color: "#cfc3c8" }}>{label}</span>
                    <b style={{ fontSize: 16, color }}>[수]</b>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "#e8dfe3" }}>
                <span>이번 주 진영전</span>
                <span style={{ flex: 1, height: 8, borderRadius: 4, background: "#3d3136", display: "block" }}>
                  <span style={{ width: "86%", height: 8, borderRadius: 4, background: "#a61e5c", display: "block" }} />
                </span>
                <span>사로국 1위</span>
              </div>
              <span style={{ fontSize: 12, color: "#cfc3c8" }}>이 밈을 올리면 사로국 점수에 더해지고, 내 프로필에 쌓여요.</span>
            </section>
            <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "22px 24px", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
                <b style={{ fontSize: 16, color: "#2a2025" }}>함께 올리기</b>
                <span style={{ fontSize: 12 }}>켜 둔 곳에 한 번에 올라가요</span>
              </div>
              {[
                ["유튜", "유튜브 쇼츠", "[채널 이름] 연결됨 · 세로 영상 9:16", true],
                ["인스", "인스타그램 릴스", "[계정] 연결됨 · 세로 영상 9:16", true],
                ["X", "X", "[계정] 연결됨 · 글 [최대]자", false],
              ].map(([mark, name, desc, on]) => (
                <div key={String(name)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderTop: "1px solid #efe6e9" }}>
                  <span style={{ width: 40, height: 40, borderRadius: 12, background: "#efe9eb", color: "#2a2025", fontSize: 12, fontWeight: 700, display: "grid", placeItems: "center", flex: "none" }}>{mark}</span>
                  <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                    <b style={{ fontSize: 14, color: "#2a2025" }}>{name}</b>
                    <span style={{ fontSize: 12, color: "#574a50" }}>{desc}</span>
                  </span>
                  <span style={{ width: 46, height: 26, borderRadius: 13, background: on ? "#a61e5c" : "#d9cdd2", position: "relative", flex: "none" }}>
                    <span style={{ position: "absolute", top: 3, [on ? "right" : "left"]: 3, width: 20, height: 20, borderRadius: "50%", background: "#fff" }} />
                  </span>
                </div>
              ))}
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderTop: "1px solid #efe6e9" }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: "#efe9eb", color: "#2a2025", fontSize: 12, fontWeight: 700, display: "grid", placeItems: "center", flex: "none" }}>틱톡</span>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                  <b style={{ fontSize: 14, color: "#2a2025" }}>틱톡</b>
                  <span style={{ fontSize: 12, color: "#574a50" }}>연결 안 됨 · 세로 영상</span>
                </span>
                <span style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, border: "1px solid #574a50", color: "#574a50", fontSize: 13, display: "inline-flex", alignItems: "center" }}>연결하기</span>
              </div>
              <p style={{ margin: "10px 0 0", fontSize: 12, lineHeight: 1.6 }}>외부에 올린 글에는 이 글로 들어오는 아클링스 링크가 함께 붙어요.</p>
            </section>
            <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <b style={{ fontSize: 14, color: "#2a2025" }}>미리 보기</b>
                <div style={{ display: "flex", gap: 6 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", minHeight: 32, padding: "0 12px", borderRadius: 999, fontSize: 12, background: "#a61e5c", color: "#fff", fontWeight: 700 }}>킹덤</span>
                  {["쇼츠", "릴스"].map((name) => (
                    <span key={name} style={{ display: "inline-flex", alignItems: "center", minHeight: 32, padding: "0 12px", borderRadius: 999, fontSize: 12, border: "1px solid #e8dfe3", color: "#574a50" }}>{name}</span>
                  ))}
                </div>
              </div>
              <article style={{ border: "1px solid #efe6e9", borderRadius: 18, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <span style={{ width: 30, height: 30, borderRadius: "50%", border: "2.5px solid #a61e5c", background: "#f5ecf0", boxSizing: "border-box" }} />
                  <b style={{ color: "#2a2025" }}>[내 닉네임]</b>
                  <span style={{ padding: "2px 9px", borderRadius: 999, border: "1px solid #a61e5c", color: "#a61e5c", fontSize: 11, lineHeight: 1.5 }}>사로국</span>
                  <span style={{ marginLeft: "auto", fontSize: 12 }}>방금</span>
                </div>
                <div style={{ aspectRatio: "4 / 3", borderRadius: 12, background: "#e3edef", display: "grid", placeItems: "center", color: "#1f5a66", fontSize: 12 }}>[밈 이미지·영상]</div>
                <p style={{ margin: 0, fontSize: 14, color: "#2a2025" }}>[적고 있는 글]</p>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#1f5a66" }}>#악의 꽃</span>
              </article>
            </section>
          </aside>
        </div>
      </main>
      <StoryFooter />
    </div>
  );
}

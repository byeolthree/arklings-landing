import Link from "next/link";
import type { Metadata } from "next";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = { title: "프로듀서 프로필 꾸미기", robots: { index: false } };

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
} as const;
const btnG = { ...btnP, color: "#574a50", border: "1.5px solid #574a50", background: "transparent", boxShadow: "none" };

const NATIONS: [string, string, string, boolean][] = [
  ["사로국", "#a61e5c", "#fff", true],
  ["구야국", "#a61e5c", "#a61e5c", false],
  ["압독국", "#a61e5c", "#a61e5c", false],
  ["부여", "#1f5a66", "#1f5a66", false],
  ["동옥저", "#1f5a66", "#1f5a66", false],
  ["동예", "#1f5a66", "#1f5a66", false],
  ["백제국", "#d89a24", "#9a6a12", false],
  ["목지국", "#d89a24", "#9a6a12", false],
  ["건마국", "#d89a24", "#9a6a12", false],
  ["탐라", "#574a50", "#574a50", false],
  ["읍루", "#574a50", "#574a50", false],
];

const FACES = ["#e8c5d5", "#bcd3d8", "#f3dcae", "#d9cdd2", "#cfe0e3"];
const ITEMS = ["#fbf1de", "#f5ecf0", "#e3edef", "#efe9eb", "#f5ecf0", "#e3edef", "#fbf1de", "#efe9eb", "#e3edef", "#f5ecf0", "#efe9eb", "#fbf1de"];

export default function ProducerEditPage() {
  return (
    <div style={{ background: "#faf7f8", color: "#574a50", fontSize: 14, lineHeight: 1.6, wordBreak: "keep-all", minHeight: 1803 }}>
      <style>{`@media (max-width:899px){.e-pad{padding-left:16px!important;padding-right:16px!important}.e-2{grid-template-columns:1fr!important}.e-6{grid-template-columns:repeat(3,minmax(0,1fr))!important}}`}</style>
      <TopNav />
      <section style={{ position: "relative", minHeight: 211, boxSizing: "border-box", padding: "80px 0 48px", background: "#faf7f8" }}>
        <h1 style={{ margin: "0 auto", position: "relative", top: -3, textAlign: "center", fontSize: 32, lineHeight: 1.3, color: "#2a2025", letterSpacing: "-0.02em", fontWeight: 700 }}>킹덤</h1>
        <p style={{ margin: "12px auto 0", position: "relative", top: -3, textAlign: "center", fontSize: 18 }}>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="e-pad" style={{ maxWidth: 1280, margin: "0 auto", padding: "0 80px 80px", boxSizing: "border-box" }}>
        <Link href="/dev-preview/producers" style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, fontSize: 14, color: "#574a50", marginLeft: -12, textDecoration: "none" }}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          내 프로듀서 화면
        </Link>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, margin: "6px 0 24px", flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, position: "relative", top: -4, fontSize: 32, color: "#2a2025", fontWeight: 700 }}>프로듀서 프로필 꾸미기</h1>
          <div style={{ display: "flex", gap: 10 }}>
            <Link href="/dev-preview/producers" style={btnG}>취소</Link>
            <Link href="/dev-preview/producers" style={btnP}>저장</Link>
          </div>
        </div>
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
          <section style={{ flex: "1 1 360px", maxWidth: 420, minWidth: 0, boxSizing: "content-box", borderRadius: 28, background: "#2a2025", padding: 32, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <span style={{ width: 220, height: 220, borderRadius: "50%", border: "6px solid #a61e5c", background: "#fbf1de", boxSizing: "border-box", display: "grid", placeItems: "center", fontSize: 14, color: "#7a5410" }}>[아바타]</span>
            <b style={{ fontSize: 22, color: "#fff" }}>[닉네임]</b>
            <span style={{ padding: "3px 12px", borderRadius: 999, border: "1px solid #f5ecf0", color: "#fff", fontSize: 13, lineHeight: 1.5 }}>사로국 프로듀서</span>
            <span style={{ fontSize: 13, color: "#cfc3c8", textAlign: "center" }}>킹덤 글, 프로듀서 화면, 진영전 순위에 이 모습으로 보여요.</span>
          </section>
          <div style={{ flex: "1 1 600px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
            <section className="e-2" style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "24px 28px", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 16 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700, color: "#2a2025" }}>
                닉네임
                <input id="producer-name" defaultValue="[닉네임]" style={{ height: 48, border: "1px solid #e8dfe3", borderRadius: 14, padding: "0 14px", boxSizing: "content-box", font: "inherit", fontSize: 15, fontWeight: 400 }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700, color: "#2a2025" }}>
                한 줄 소개
                <input id="producer-line" defaultValue="[한 줄 소개]" style={{ height: 48, border: "1px solid #e8dfe3", borderRadius: 14, padding: "0 14px", boxSizing: "content-box", font: "inherit", fontSize: 15, fontWeight: 400 }} />
              </label>
            </section>
            <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "24px 28px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <b style={{ fontSize: 16, color: "#2a2025" }}>소속 나라</b>
                <span style={{ fontSize: 13 }}>진영전에서 이 나라 편이 돼요</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {NATIONS.map(([name, border, color, on]) => (
                  <button key={name} type="button" style={{ minHeight: 40, padding: "0 16px", borderRadius: 999, border: `1px solid ${border}`, fontSize: 14, background: on ? border : "#fff", color: on ? "#fff" : color, fontWeight: on ? 700 : 400 }}>{name}</button>
                ))}
              </div>
            </section>
            <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "24px 28px", display: "flex", flexDirection: "column", gap: 16 }}>
              <b style={{ fontSize: 16, color: "#2a2025" }}>아바타 · 고대 복식</b>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#2a2025" }}>따라 하고 싶은 캐릭터</span>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {FACES.map((bg, i) => (
                    <button key={bg} type="button" aria-label="[캐릭터]" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, border: 0, background: "none", cursor: "pointer", padding: "1px 6px", font: "inherit" }}>
                      <span style={{ width: 64, height: 64, borderRadius: "50%", border: i === 0 ? "3px solid #a61e5c" : "1px solid #e8dfe3", boxSizing: "content-box", background: bg, display: "block" }} />
                      <span style={{ fontSize: 12, color: "#574a50" }}>[캐릭터]</span>
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" style={{ minHeight: 40, padding: "0 18px", borderRadius: 999, fontSize: 14, border: 0, background: "#2a2025", color: "#fff", fontWeight: 700 }}>관모</button>
                {["옷", "장신구", "배경"].map((name) => (
                  <button key={name} type="button" style={{ minHeight: 40, padding: "0 18px", borderRadius: 999, fontSize: 14, border: "1px solid #e8dfe3", background: "#fff", color: "#574a50" }}>{name}</button>
                ))}
              </div>
              <div className="e-6" style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 10 }}>
                {ITEMS.map((bg, i) => (
                  <button key={`${bg}-${i}`} type="button" aria-label="[복식 항목]" style={{ aspectRatio: "1", borderRadius: 16, border: i === 0 ? "2px solid #d89a24" : "1px solid #e8dfe3", background: bg, display: "grid", placeItems: "center", fontSize: 11, color: "#574a50" }}>[항목]</button>
                ))}
              </div>
            </section>
            <section style={{ background: "#fff", borderRadius: 22, boxShadow: "0 4px 12px rgba(0,0,0,.08)", padding: "24px 28px", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
                <b style={{ fontSize: 16, color: "#2a2025" }}>SNS 연결</b>
                <span style={{ fontSize: 13 }}>연결하면 글을 올릴 때 함께 올릴 수 있어요</span>
              </div>
              {[
                ["유튜", "유튜브", "[채널 이름] 연결됨", "연결 끊기"],
                ["인스", "인스타그램", "[계정] 연결됨", "연결 끊기"],
                ["X", "X", "[계정] 연결됨", "연결 끊기"],
                ["틱톡", "틱톡", "연결 안 됨", "연결하기"],
              ].map(([mark, name, desc, action]) => (
                <div key={name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderTop: "1px solid #efe6e9" }}>
                  <span style={{ width: 38, height: 38, borderRadius: 12, background: "#efe9eb", fontSize: 12, fontWeight: 700, color: "#2a2025", display: "grid", placeItems: "center" }}>{mark}</span>
                  <span style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <b style={{ fontSize: 14, color: "#2a2025" }}>{name}</b>
                    <span style={{ fontSize: 12 }}>{desc}</span>
                  </span>
                  <span style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, border: "1px solid #574a50", color: "#574a50", fontSize: 13, display: "inline-flex", alignItems: "center" }}>{action}</span>
                </div>
              ))}
            </section>
          </div>
        </div>
      </main>
      <StoryFooter />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

const GENRES = ["드라마", "로맨스", "코미디", "액션", "스릴러", "오컬트", "미스터리", "범죄", "SF", "판타지", "전쟁", "애니메이션", "다큐멘터리"];
const NATIONS = ["옛조선", "한", "마한", "변한", "삼한", "사로국", "구야국", "압독국", "부여", "동옥저", "동예", "십제국", "목지국", "건마국", "탐라", "읍루", "고구려", "신라", "백제", "통일신라", "발해"];
const NATION_COLOR = ["#574a50", "#574a50", "#d89a24", "#a61e5c", "#574a50", "#a61e5c", "#a61e5c", "#a61e5c", "#1f5a66", "#1f5a66", "#1f5a66", "#d89a24", "#d89a24", "#d89a24", "#574a50", "#574a50", "#1f5a66", "#a61e5c", "#d89a24", "#a61e5c", "#574a50"];
const ERAS = ["신화의 시대", "옛조선", "열국시대", "삼국시대", "남북국 시대", "후삼국 시대"];

const POSTS: { nation: string; color: string; tag: string; id: string; image: boolean }[] = [
  { nation: "사로국", color: "#a61e5c", tag: "악의 꽃", id: "akui-kkot", image: true },
  { nation: "부여", color: "#1f5a66", tag: "사다함의 꿈", id: "sadaham", image: false },
  { nation: "십제국", color: "#d89a24", tag: "단 하나의 꿈", id: "one-dream", image: false },
  { nation: "동예", color: "#1f5a66", tag: "악의 꽃", id: "akui-kkot", image: true },
  { nation: "사로국", color: "#a61e5c", tag: "악의 꽃", id: "akui-kkot", image: true },
  { nation: "동예", color: "#1f5a66", tag: "악의 꽃", id: "akui-kkot", image: true },
];

const btnP =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white shadow-[0_8px_24px_-10px_rgba(166,30,92,0.55)]";
const btnG =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#1f5a66] bg-transparent px-5 text-[14px] font-bold text-[#1f5a66]";

function chipStyle(on: boolean, color = "#574a50") {
  const ink = !on && color === "#d89a24" ? "#9a6a12" : on ? "#fff" : color;
  return {
    border: `1px solid ${color}`,
    background: on ? color : "#fff",
    color: ink,
    fontWeight: on ? 700 : 400,
  } as const;
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Plus() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="M21 16l-5-5-9 8" />
    </svg>
  );
}

export function KingdomHome({ initialFilter }: { initialFilter: boolean }) {
  const [lead, setLead] = useState<"queen" | "king">("queen");
  const [open, setOpen] = useState(true);
  const [filterOpen, setFilterOpen] = useState(initialFilter);
  const [sel, setSel] = useState<string[]>(initialFilter ? ["로맨스", "사로국"] : []);
  const [applied, setApplied] = useState<string[]>([]);

  const toggle = (label: string) => setSel((cur) => (cur.includes(label) ? cur.filter((x) => x !== label) : [...cur, label]));
  const none = applied.includes("탐라") || applied.includes("읍루");
  const showAll = applied.length === 0;
  const colorOf = (label: string) => {
    const i = NATIONS.indexOf(label);
    return i >= 0 ? NATION_COLOR[i] : "#574a50";
  };

  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <style>{`@media (max-width:899px){.k-pad{padding-left:16px!important;padding-right:16px!important}.k-main{display:flex!important;flex-direction:column!important}.k-left{max-width:none!important;width:100%!important;position:static!important}.k-feed{width:100%!important;max-width:none!important}.k-right{align-self:flex-end!important;width:min(240px,100%)!important;max-width:240px!important;margin-left:auto!important;position:static!important}}`}</style>
      <TopNav />
      <section style={{ position: "relative", minHeight: 211, boxSizing: "border-box", padding: "80px 0 48px", background: "#faf7f8" }}>
        <h1 style={{ margin: "0 auto", position: "relative", top: -3, textAlign: "center", fontSize: 32, lineHeight: 1.3, color: "#2a2025", letterSpacing: "-0.02em", fontWeight: 700 }}>킹덤</h1>
        <p style={{ margin: "12px auto 0", position: "relative", top: -3, textAlign: "center", fontSize: 18 }}>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <div className="k-pad" style={{ position: "relative", maxWidth: 1440, margin: "0 auto", padding: "0 80px", boxSizing: "border-box" }}>
      <div style={{ position: "relative", maxWidth: 640, margin: "0 auto 20px" }}>
        <form action="/dev-preview/kingdom/search" className="flex gap-2">
          <label className="flex min-w-0 flex-1">
            <span className="absolute -left-[9999px]">킹덤 찾기</span>
            <input name="q" placeholder="글이나 닉네임으로 찾기" className="h-11 w-full min-w-0 rounded-full border border-[#e8dfe3] bg-white px-[18px] text-[14px]" />
          </label>
          <button type="submit" className={btnP}>검색</button>
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#a61e5c] bg-white px-5 text-[14px] font-bold text-[#a61e5c]"
            aria-expanded={filterOpen}
            onClick={() => {
              setFilterOpen((v) => !v);
              setSel(applied);
            }}
          >
            <FilterIcon />
            필터
          </button>
        </form>
        {filterOpen ? (
          <section className="z-20 mt-3 flex flex-col gap-6 rounded-[22px] bg-white px-6 py-8 shadow-[0_20px_48px_rgba(42,32,37,0.22)] min-[900px]:absolute min-[900px]:top-14 min-[900px]:left-1/2 min-[900px]:mt-0 min-[900px]:w-[880px] min-[900px]:-translate-x-1/2 min-[900px]:px-10">
            <div role="group" aria-label="주인공" className="flex w-[260px] gap-1 self-center rounded-full border-[1.5px] border-[#e8dfe3] bg-[#f5ecf0] p-1">
              {(["queen", "king"] as const).map((key) => {
                const on = lead === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setLead(key)}
                    className={`min-h-10 flex-1 cursor-pointer rounded-full border-0 text-[14px] font-bold ${on ? "bg-[#a61e5c] text-white shadow-[0_2px_6px_rgba(166,30,92,0.35)]" : "bg-transparent text-[#574a50]"}`}
                  >
                    {key === "queen" ? "퀸 앤 프린세스" : "킹 앤 프린스"}
                  </button>
                );
              })}
            </div>
            {(
              [
                ["장르", GENRES, "#574a50"],
                ["나라 배경", NATIONS, ""],
                ["시대 배경", ERAS, "#574a50"],
              ] as const
            ).map(([title, labels]) => (
              <div key={title}>
                <p className="mb-2 text-[12px] font-bold text-[#1f5a66]">{title}</p>
                <div className="flex flex-wrap gap-[10px]">
                  {labels.map((label, i) => {
                    const color = title === "나라 배경" ? NATION_COLOR[i] : "#574a50";
                    const on = sel.includes(label);
                    return (
                      <button key={label} type="button" aria-pressed={on} onClick={() => toggle(label)} className="inline-flex min-h-9 cursor-pointer items-center rounded-full px-[14px] text-[13px]" style={chipStyle(on, color)}>
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex w-[260px] gap-2 self-center">
              <button type="button" className={`${btnG} flex-1`} onClick={() => setSel([])}>초기화</button>
              <button type="button" className={`${btnP} flex-1`} onClick={() => { setApplied(sel); setFilterOpen(false); }}>적용</button>
            </div>
          </section>
        ) : null}
      </div>
      </div>
      <main className="k-pad k-main" style={{ maxWidth: 1440, margin: "0 auto", padding: "20px 80px 80px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", gap: 32, alignItems: "flex-start" }}>
        <aside className="k-left" style={{ flex: "1 1 280px", maxWidth: 340, display: "flex", flexDirection: "column", gap: 16, position: "sticky", top: 84, maxHeight: "calc(100vh - 100px)", overflowY: "auto", padding: 4, boxSizing: "content-box" }}>
          <section className="rounded-[22px] bg-[#2a2025]" style={{ padding: "4px 20px" }}>
            <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full cursor-pointer items-center gap-[10px] border-0 bg-transparent p-0 text-left" style={{ minHeight: 56, font: "inherit" }}>
              <b className="text-white" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.6 }}>이번 주 진영전</b>
              <span className="bg-[#a61e5c] text-white" style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 10 }}>내 소속 · 사로국</span>
              <span className="ml-auto text-white">
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...stroke}>
                  <path d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
                </svg>
              </span>
            </button>
            {open ? (
              <div className="flex flex-col gap-3 pt-1 pb-[18px]">
                {[
                  ["1", "사로국", "86%", "#a61e5c"],
                  ["2", "부여", "68%", "#2f8090"],
                  ["3", "십제국", "52%", "#d89a24"],
                ].map(([rank, name, width, color]) => (
                  <div key={name} className="flex items-center gap-[10px]">
                    <span className="flex w-[84px] items-center gap-2">
                      <b className="text-[13px] text-[#d89a24]">{rank}</b>
                      <span className="text-[13px] text-white">{name}</span>
                    </span>
                    <span className="h-[10px] flex-1 rounded-[5px] bg-[#3d3136]">
                      <span className="block h-[10px] rounded-[5px]" style={{ width, background: color }} />
                    </span>
                    <b className="text-[13px] text-[#e8dfe3]">[점수]</b>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
          <section className="rounded-[22px] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.08)]" style={{ padding: "18px 20px" }}>
            <h2 className="text-[#2a2025]" style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, lineHeight: 1.6 }}>많이 이야기하는 스토리</h2>
            {[
              ["1", "악의 꽃", "akui-kkot", "#a61e5c"],
              ["2", "사다함의 꿈", "sadaham", "#5f7c99"],
              ["3", "단 하나의 꿈", "one-dream", "#6f8a7a"],
            ].map(([rank, title, id, color]) => (
              <Link key={id} href={`/dev-preview/stories/${id}`} className="flex min-h-[52px] items-center gap-[10px] border-t border-[#e8dfe3] text-inherit no-underline">
                <b className="text-[#a61e5c]" style={{ width: 18, fontWeight: 700 }}>{rank}</b>
                <span className="h-10 w-[30px] shrink-0 rounded-[6px]" style={{ background: color }} />
                <span className="font-serif text-[#2a2025]" style={{ fontSize: 15, fontWeight: 700 }}>{title}</span>
                <span className="ml-auto text-[12px]">글 [수]</span>
              </Link>
            ))}
          </section>
        </aside>
        <div className="k-feed" style={{ flex: "3 1 560px", minWidth: 0, maxWidth: 680 }}>
          {applied.length > 0 ? (
            <div className="mb-[14px] flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[13px] font-bold text-[#2a2025]">고른 조건</span>
              {applied.map((label) => (
                <button key={label} type="button" aria-label={`${label} 빼기`} onClick={() => setApplied((cur) => cur.filter((x) => x !== label))} className="inline-flex min-h-9 cursor-pointer items-center gap-[6px] rounded-full px-[14px] text-[13px] font-bold text-white" style={{ background: colorOf(label), border: `1px solid ${colorOf(label)}` }}>
                  {label} ×
                </button>
              ))}
              <button type="button" onClick={() => { setApplied([]); setSel([]); }} className="min-h-9 cursor-pointer border-0 bg-transparent px-[10px] text-[13px] text-[#574a50] underline">모두 지우기</button>
              <span className="ml-auto text-[13px]">글 {none ? 0 : 2}개</span>
            </div>
          ) : null}
          {none ? (
            <div className="flex flex-col items-center gap-[10px] rounded-[22px] bg-white px-7 py-14 text-center shadow-[0_18px_40px_-24px_rgba(42,32,37,0.4)]">
              <b className="text-[17px] text-[#2a2025]">고른 조건에 맞는 글이 아직 없어요.</b>
              <span>조건을 하나 빼거나 처음 글을 남겨 보세요.</span>
              <div className="mt-2 flex gap-2">
                <button type="button" className={btnG} onClick={() => { setApplied([]); setSel([]); }}>조건 지우기</button>
                <Link href="/dev-preview/kingdom/write" className={btnP}>글쓰기</Link>
              </div>
            </div>
          ) : (
            <div style={{ background: "#fff", borderRadius: 22, boxShadow: "0 18px 40px -24px rgba(42,32,37,.4), 0 2px 6px rgba(42,32,37,.05)", padding: "8px 28px", boxSizing: "border-box" }}>
              {(showAll ? POSTS.slice(0, 4) : POSTS.slice(4)).map((post, index) => (
                <article key={`${post.nation}-${index}`} className={`flex gap-[14px] px-1 py-5 ${index ? "border-t border-[#e8dfe3]" : ""}`}>
                  <span className="h-11 w-11 shrink-0 rounded-full border-[2.5px] box-border" style={{ borderColor: post.color, background: post.color === "#a61e5c" ? "#f5ecf0" : "#e3edef" }} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2" style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>
                      <b className="text-[#2a2025]" style={{ fontWeight: 700 }}>[닉네임]</b>
                      <span className="rounded-full border px-[10px] py-[3px] text-[12px] leading-[1.5]" style={{ borderColor: post.color, color: post.color === "#d89a24" ? "#9a6a12" : post.color }}>{post.nation}</span>
                      <span>· [시간]</span>
                    </p>
                    <p className="mt-2 text-[15px] leading-[1.7] text-[#2a2025]">[글 내용]</p>
                    {post.image ? (
                      <div className="mt-3 grid aspect-video place-items-center rounded-[14px] bg-[#e3edef] text-[13px] text-[#1f5a66]">
                        <ImageIcon />
                        [이미지·영상]
                      </div>
                    ) : null}
                    <Link href="/dev-preview/kingdom/search" className="inline-flex min-h-11 items-center text-[13px] font-bold text-[#1f5a66] no-underline">#{post.tag}</Link>
                    <div className="-ml-3 flex gap-1">
                      <button type="button" aria-label="좋아요" className="inline-flex min-h-11 items-center gap-[6px] border-0 bg-transparent px-3 text-[13px]">
                        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}><path d="M19.5 12.6l-7.5 7.4l-7.5-7.4a5 5 0 1 1 7.5-6.6a5 5 0 1 1 7.5 6.6" /></svg>
                        [수]
                      </button>
                      <button type="button" aria-label="댓글" className="inline-flex min-h-11 items-center gap-[6px] border-0 bg-transparent px-3 text-[13px]">
                        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}><path d="M3 20l1.3-3.9a9 9 0 1 1 3.4 2.9z" /></svg>
                        [수]
                      </button>
                      <button type="button" aria-label="공유" className="inline-flex min-h-11 items-center border-0 bg-transparent px-3 text-[13px]">
                        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}><path d="M4 12l16-8-6 16-2.5-6.5z" /></svg>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <aside className="k-right" style={{ flex: "1 1 220px", maxWidth: 260, position: "sticky", top: 84 }}>
          <div className="flex flex-col items-start gap-[10px] rounded-[22px] bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
            <span className="box-border h-14 w-14 rounded-full border-[2.5px] border-[#a61e5c] bg-[#f5ecf0]" />
            <b className="text-[16px] text-[#2a2025]">[내 닉네임]</b>
            <span className="rounded-full border border-[#a61e5c] px-[10px] py-[3px] text-[12px] leading-[1.5] text-[#a61e5c]">사로국</span>
            <Link href="/dev-preview/producers" className="inline-flex min-h-11 items-center text-[13px] font-bold text-[#1f5a66] no-underline">내 프로필 보기</Link>
          </div>
          <button type="button" aria-label="글쓰기" className={`${btnP} mt-4`}>
            <Plus />
            글쓰기
          </button>
        </aside>
      </main>
      <StoryFooter />
    </div>
  );
}

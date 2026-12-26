"use client";

import { useEffect, useRef, useState } from "react";
import { conditionHref, LEAD_LABEL, type Conditions, type Lead } from "@/lib/kingdom-conditions";

type Opt = { value: string; label: string; color?: string };

// 킹덤 찾기 줄(검색 + 필터 큰 창). 시안 Kingdom_filter.dc.html.
// 값은 보내기(GET 폼)로만 주소에 실린다: ?q=&lead=&genre=&nation=&era=&work= (같은 이름을 여러 번 쓴다).
// 「검색」은 검색 결과 화면으로, 필터의 「적용」은 지금 보고 있는 화면(applyTo)으로 보낸다.
// 주인공은 둘 중 하나를 고르고 처음 값은 왼쪽 「퀸 앤 프린세스」다(docs/app-spec.md 8, 2026-12-06 확정). 「적용」을 누르기 전에는 글을 거르지 않는다.
export function KingdomSearch({ c, nations, genres, eras, applyTo }: { c: Conditions; nations: Opt[]; genres: string[]; eras: string[]; applyTo: "/kingdom" | "/kingdom/search" }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [lead, setLead] = useState<Lead>(c.lead ?? "queen");

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const down = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", down);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", down);
    };
  }, [open]);

  const group = (title: string, name: string, list: Opt[], on: string[]) =>
    list.length === 0 ? null : (
      <div>
        <p className="kf-t">{title}</p>
        <div className="kf-row">
          {list.map((o) => (
            <label key={o.value} className="kf-chip" style={{ ["--c" as string]: o.color ?? "#574a50", ["--t" as string]: o.color === "#d89a24" ? "#9a6a12" : (o.color ?? "#574a50") }}>
              <input type="checkbox" name={name} value={o.value} defaultChecked={on.includes(o.value)} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </div>
    );

  return (
    <div className="kd-search" ref={box}>
      <form action="/kingdom/search" method="get" role="search">
        <label style={{ flex: 1, display: "flex" }}>
          <span style={{ position: "absolute", left: -9999 }}>킹덤 찾기</span>
          <svg className="kd-sic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="10" cy="10" r="7" /><path d="M21 21l-6-6" /></svg>
          <input name="q" defaultValue={c.q} placeholder="글이나 닉네임으로 찾기" maxLength={40} />
        </label>
        {/* 누른 단추의 주인공 값만 보낸다. 검색은 이미 적용한 값, 적용은 창에서 고른 값 */}
        <button type="submit" name={c.lead ? "lead" : undefined} value={c.lead ?? undefined} className="kd-btn go">검색</button>
        <button type="button" className="kd-btnf" aria-expanded={open} aria-controls="kd-filter-panel" onClick={() => setOpen((v) => !v)}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
          <span>필터</span>
        </button>
        <section id="kd-filter-panel" className="kd-fpanel" hidden={!open} aria-label="필터">
          <div role="group" aria-label="주인공" className="kf-lead">
            {(["queen", "king"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={lead === k} onClick={() => setLead(k)}>{LEAD_LABEL[k]}</button>
            ))}
          </div>
          {group("장르", "genre", genres.map((g) => ({ value: g, label: g })), c.genres)}
          {group("나라 배경", "nation", nations, c.nations.map(String))}
          {group("시대 배경", "era", eras.map((e) => ({ value: e, label: e })), c.eras)}
          {c.works.map((w) => <input key={w} type="hidden" name="work" value={w} />)}
          <div className="kf-act">
            <a href={conditionHref(applyTo, { ...c, lead: null, genres: [], nations: [], eras: [], works: [] })} className="kd-btng">초기화</a>
            <button type="submit" name="lead" value={lead} formAction={applyTo} className="kd-btn">적용</button>
          </div>
        </section>
      </form>
    </div>
  );
}

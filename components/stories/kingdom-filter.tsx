"use client";

import { useEffect, useRef, useState } from "react";

type Opt = { value: string; label: string; color?: string };

// 킹덤 찾기 줄(검색 + 필터 큰 창). 시안 Kingdom_filter.dc.html.
// 값은 보내기(GET 폼)로만 주소에 실린다: ?q=&nation=&genre=&work= (같은 이름을 여러 번 쓴다). 보내는 곳은 기본이 검색 결과 화면(/kingdom/search)이다.
export function KingdomSearch({
  q,
  nations,
  genres,
  works,
  picked,
  action = "/kingdom/search",
}: {
  q: string;
  nations: Opt[];
  genres: Opt[];
  works: Opt[];
  picked: { nation: string[]; genre: string[]; work: string[] };
  action?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const count = picked.nation.length + picked.genre.length + picked.work.length;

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
            <label key={o.value} className="kf-chip" style={{ ["--c" as string]: o.color ?? "#574a50" }}>
              <input type="checkbox" name={name} value={o.value} defaultChecked={on.includes(o.value)} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </div>
    );

  return (
    <div className="kd-search" ref={box}>
      <form action={action} method="get" role="search" key={`${q}|${picked.nation}|${picked.genre}|${picked.work}`}>
        <label style={{ flex: 1, display: "flex" }}>
          <span style={{ position: "absolute", left: -9999 }}>킹덤 찾기</span>
          <input name="q" defaultValue={q} placeholder="글이나 닉네임으로 찾기" maxLength={40} />
        </label>
        <button type="submit" className="kd-btn">검색</button>
        <button type="button" className="kd-btnf" aria-expanded={open} aria-controls="kd-filter-panel" onClick={() => setOpen((v) => !v)}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
          필터{count > 0 ? ` ${count}` : ""}
        </button>
        <section id="kd-filter-panel" className="kd-fpanel" hidden={!open} aria-label="필터">
          {group("장르", "genre", genres, picked.genre)}
          {group("나라 배경", "nation", nations, picked.nation)}
          {group("작품", "work", works, picked.work)}
          {genres.length + nations.length + works.length === 0 && <p style={{ margin: 0, fontSize: 13 }}>고를 수 있는 조건이 아직 없어요.</p>}
          <div className="kf-act">
            <a href={q ? `${action}?q=${encodeURIComponent(q)}` : action} className="kd-btng">초기화</a>
            <button type="submit" className="kd-btn">적용</button>
          </div>
        </section>
      </form>
    </div>
  );
}

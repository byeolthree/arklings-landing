"use client";

import { useState } from "react";
import type { Nation } from "@/lib/stories";

// 검색 칸 + 필터 열기. 값은 주소(GET)로 보내므로 서버가 읽는다: q, nation(여러 개), genre, sort
export function StoryFilters({ q, nations, picked, genre, sort }: { q: string; nations: Nation[]; picked: string[]; genre: string; sort: string }) {
  const [open, setOpen] = useState(picked.length > 0);
  const col = (l: string) => (l === "silla" ? "#a61e5c" : l === "goguryeo" ? "#1f5a66" : l === "baekje" ? "#d89a24" : "#574a50");
  const txt = (l: string) => (l === "baekje" ? "#9a6a12" : col(l));
  return (
    <form action="/stories" method="get" role="search">
      <div className="sk-search">
        <label>
          <span style={{ position: "absolute", left: -9999 }}>스토리 찾기</span>
          <input type="search" name="q" defaultValue={q} placeholder="제목이나 작가로 찾기" />
        </label>
        <button type="submit" className="sk-btnp">검색</button>
        <button type="button" className="sk-btng" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="sk-filter">
          <svg className="sk-sv" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16" />
            <path d="M7 12h10" />
            <path d="M10 18h4" />
          </svg>
          필터
        </button>
      </div>
      {genre && <input type="hidden" name="genre" value={genre} />}
      {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
      <div id="sk-filter" className="sk-panel sk-filterbox" hidden={!open}>
        <p>소속 나라</p>
        <div className="row">
          {nations.map((n) => (
            <label key={n.id} style={{ color: col(n.lineage) }}>
              <input type="checkbox" name="nation" value={n.code} defaultChecked={picked.includes(n.code)} />
              <span className="sk-nation" style={{ borderColor: col(n.lineage), color: txt(n.lineage), display: "inline-block" }}>
                <b style={{ fontWeight: 400 }}>{n.name}</b>
              </span>
            </label>
          ))}
        </div>
      </div>
    </form>
  );
}

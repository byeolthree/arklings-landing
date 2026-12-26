"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";

const WIDE = "(min-width: 900px)";
const watch = (cb: () => void) => {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useWide = () => useSyncExternalStore(watch, () => window.matchMedia(WIDE).matches, () => true);

// 킹덤 왼쪽 패널. 맨 윗줄 아이콘이 마이스탯·진영전·랭킹을 한 번에 접고, 접으면 같은 자리에 아이콘만 남는다(본문이 넓어진다).
// 좁은 화면(899px 이하)에서는 아이콘 없이 세 칸이 글 위에 따로 놓이고 스크롤하면 함께 올라간다. 모양은 kingdom.css.
export function KingdomSide({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <aside className={open ? "kd-side" : "kd-side off"} aria-label="마이스탯, 진영전, 랭킹">
      <div className="kd-side-top">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="kd-side-body" aria-label={open ? "사이드패널 접기" : "사이드패널 펼치기"} title={open ? "사이드패널 접기" : "사이드패널 펼치기"}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></svg>
        </button>
      </div>
      <div id="kd-side-body" className="kd-side-body">{children}</div>
    </aside>
  );
}

// 패널 안의 한 칸. 누르기 전에는 화면 폭에 따라 정해진 처음 상태(넓으면 모두 펼침, 좁으면 랭킹만 펼침)를 CSS가 보여 준다.
export function SideSection({ id, title, badge, narrowOpen = false, dark = false, children }: { id: string; title: string; badge?: string; narrowOpen?: boolean; dark?: boolean; children: ReactNode }) {
  const wide = useWide();
  const [picked, setPicked] = useState<boolean | null>(null);
  const open = picked ?? (wide || narrowOpen);
  const state = picked === null ? (narrowOpen ? "open" : "auto") : picked ? "open" : "shut";
  return (
    <section className={dark ? "kd-sec dark" : "kd-sec"} data-state={state} aria-labelledby={`${id}-t`}>
      <h2>
        <button type="button" onClick={() => setPicked(!open)} aria-expanded={open} aria-controls={id}>
          <span id={`${id}-t`} className="tt">{title}</span>
          {badge && <span className="bdg">{badge}</span>}
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </h2>
      <div id={id} className="body">{children}</div>
    </section>
  );
}

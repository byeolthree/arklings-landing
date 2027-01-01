"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// 눌러서 여는 겹창. 안에 배포함의 카드처럼 긴 것을 담는다
export function Pop({ label, name, className = "k-more", wide, children }: { label: React.ReactNode; name?: string; className?: string; wide?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);
  return (
    <>
      <button type="button" className={className} aria-label={name} aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>
      {open && createPortal(
        <div className={`mk k-over${wide ? " wide" : ""}`} role="dialog" aria-modal="true" aria-label={name} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div>
            <div className="k-x"><button type="button" className="btnq" autoFocus onClick={() => setOpen(false)}>닫기</button></div>
            {children}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

"use client";

import { useState } from "react";
import { NoticeDialog, type NoticeAt, type NoticeKind } from "@/components/story-kingdom/notice-popup";
import type { PassProductView } from "@/lib/passes";

// 스토리 홈과 읽기 화면의 잠긴 회차 줄. 누르면 안내 팝업(W4)이 열리고, 닫으면 누른 줄로 포커스가 돌아온다.
export function LockedRow({ kind, products, children, ...at }: { kind: NoticeKind; products: PassProductView[] | null; children: React.ReactNode } & NoticeAt) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        className="row"
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        title="잠긴 회차"
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {children}
      </div>
      {open && <NoticeDialog kind={kind} products={products} {...at} onClose={() => setOpen(false)} />}
    </>
  );
}

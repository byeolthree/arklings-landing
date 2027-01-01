"use client";

import { useState } from "react";
import { recordShare } from "@/app/actions/share";

// 읽기 화면(reader.tsx)의 공유 버튼과 같은 동작: 현재 주소를 클립보드에 복사하고 안내 문구를 잠깐 보인다.
export function ShareButton({ workId }: { workId: string }) {
  const [note, setNote] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNote("주소를 복사했어요.");
      void recordShare(workId).catch(() => {});
    } catch {
      setNote("주소를 복사하지 못했어요.");
    }
    window.setTimeout(() => setNote(""), 2500);
  };
  return (
    <>
      <button type="button" className="sk-btng" onClick={copy}>
        <svg className="sk-sv" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z" /></svg>
        공유
      </button>
      {note && <span role="status" style={{ alignSelf: "center", fontSize: 13, color: "#574a50" }}>{note}</span>}
    </>
  );
}

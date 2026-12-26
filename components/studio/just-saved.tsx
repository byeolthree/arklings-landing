"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { flash } from "@/components/feedback";

// 회차를 쓰다가 뒤로 나왔을 때, 작품 화면에서 방금 저장한 회차를 알려 준다. 쓰기 화면이 이 탭에만 적어 두는 값이고 한 번 보여 주면 지운다.
const KEY = "arklings-episode-saved";
const EVENT = "arklings:episode-saved";
type Saved = { work: string; ep: string; no: number; at: number };

export function noteSaved(v: Omit<Saved, "at">) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...v, at: Date.now() }));
  } catch {
    // 저장소를 막아 둔 브라우저에서는 알려 주지 않는다
  }
}
export const tellSaved = () => window.dispatchEvent(new Event(EVENT));

export function JustSaved({ work }: { work: string }) {
  const router = useRouter();
  const [no, setNo] = useState(0);
  useEffect(() => {
    const show = () => {
      let v: Saved | null = null;
      try {
        v = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Saved | null;
      } catch {
        return;
      }
      if (!v || Date.now() - v.at > 10 * 60_000) return;
      if (v.work !== work) return router.replace(`/studio?work=${v.work}`);
      const row = document.getElementById(`ep-${v.ep}`);
      if (!row) return router.refresh(); // 목록이 아직 옛것이면 새로 읽는다. 줄이 생기면 다시 찾아본다
      sessionStorage.removeItem(KEY);
      setNo(v.no);
      flash(row);
    };
    const late = () => { router.refresh(); [400, 1200, 2500].forEach((t) => window.setTimeout(show, t)); };
    const timers = [80, 1200, 2500].map((t) => window.setTimeout(show, t));
    window.addEventListener(EVENT, late);
    return () => { timers.forEach((t) => window.clearTimeout(t)); window.removeEventListener(EVENT, late); };
  }, [work, router]);
  return no ? <p role="status" className="note mk-done" style={{ marginBottom: 16 }}><b>{no}화를 임시저장했어요.</b> 아직 독자에게 보이지 않아요. 아래 「고치기」를 누르면 이어서 쓸 수 있어요.</p> : null;
}

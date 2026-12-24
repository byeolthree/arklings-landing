"use client";

import { useEffect } from "react";
import { doNotTrack, ensureAnon } from "@/lib/measure/anon";
import { MEASURE_ENABLED } from "@/lib/measure/config";

// 작품·회차·소개 페이지를 본 것을 알린다. 화면에는 아무것도 그리지 않는다.
export function sendStoryEvent(body: Record<string, unknown>) {
  if (!MEASURE_ENABLED || doNotTrack()) return;
  try {
    const data = JSON.stringify({ ...body, anonId: ensureAnon() });
    // 화면을 떠나는 순간에도 보내지도록 keepalive를 쓴다
    void fetch("/api/story-events", { method: "POST", headers: { "Content-Type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  } catch {
    // 기록은 화면을 막지 않는다
  }
}

export function TrackWork({ workId }: { workId: string }) {
  useEffect(() => sendStoryEvent({ event: "work", workId }), [workId]);
  return null;
}

// 회차를 연 것과 어디까지 읽었는지. 가장 멀리 본 문단이 늘었을 때만, 끝에 닿았을 때와 화면을 떠날 때 보낸다.
export function TrackReading({ workId, episodeId, paragraphs }: { workId: string; episodeId: string; paragraphs: number }) {
  useEffect(() => {
    let max = 0;
    let sent = 0;
    sendStoryEvent({ event: "episode_open", workId, episodeId });
    const flush = () => {
      if (max <= sent) return;
      sent = max;
      sendStoryEvent({ event: "episode_exit", workId, episodeId, paragraph: max });
    };
    const onScroll = () => {
      document.querySelectorAll<HTMLElement>(".rd-article [data-pg]").forEach((n) => {
        // 문단의 끝이 화면 안으로 들어와야 그 문단까지 본 것이다
        if (n.getBoundingClientRect().bottom <= window.innerHeight) max = Math.max(max, Number(n.dataset.pg));
      });
      if (max >= paragraphs) flush();
    };
    const onHide = () => document.visibilityState === "hidden" && flush();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [workId, episodeId, paragraphs]);
  return null;
}

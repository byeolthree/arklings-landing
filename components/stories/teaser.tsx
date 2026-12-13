"use client";

import { useState } from "react";
import { PlayIcon } from "@/components/stories/shared";

// 티저 재생 버튼. 누르면 유튜브(쿠키 없는 주소)가 그 자리에서 재생된다.
export function TeaserPlayer({ youtubeId }: { youtubeId: string }) {
  const [on, setOn] = useState(false);
  if (on) return <iframe title="티저" src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  return (
    <button type="button" className="bigplay" aria-label="티저 재생" onClick={() => setOn(true)}>
      <PlayIcon s={28} />
    </button>
  );
}

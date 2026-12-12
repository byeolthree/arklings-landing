"use client";

import { useState } from "react";
import type { FanPost } from "@/lib/stories";
import { NationChip } from "@/components/stories/shared";

const TABS = ["밈", "자문", "2차 창작 제품"] as const;

function ago(iso: string): string {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return `${Math.floor(s / 86400)}일 전`;
}

// 팬들이 만든 글. DB에는 「밈」 글(kingdom_posts.kind='meme')만 있다. 자문·2차 창작 제품은 아직 저장하는 표가 없어 빈 안내만 보인다.
export function FanTabs({ memes, workTitle, workId }: { memes: FanPost[]; workTitle: string; workId: string }) {
  const [tab, setTab] = useState(0);
  return (
    <>
      <div role="group" aria-label="종류" className="sk-tabs">
        {TABS.map((t, i) => (
          <button key={t} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}>{t}</button>
        ))}
      </div>
      {tab === 0 && memes.length > 0 ? (
        <div className="sk-fan">
          {memes.map((p) => (
            <article key={p.id} className="sk-post">
              <span className="av" aria-hidden="true" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="hd">
                  <b>{p.nickname || "이름 없음"}</b>
                  {p.nation && <NationChip n={p.nation} />}
                  <span>· {ago(p.created_at)}</span>
                </p>
                {p.body && <p className="bd">{p.body}</p>}
                {p.media.length > 0 && <div className="ph">{p.media[0].kind === "video" ? "영상" : "이미지"}</div>}
                <a href={`/stories/${workId}`} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 13, fontWeight: 700, color: "#1f5a66" }}>#{workTitle}</a>
                <div className="ft"><span>좋아요 {p.like_count}</span><span>댓글 {p.comment_count}</span></div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="sk-note" style={{ margin: 0, maxWidth: "none" }}>
          <b>{tab === 0 ? "아직 올라온 밈이 없어요" : `아직 올라온 ${TABS[tab]}이(가) 없어요`}</b>
          {tab === 0 ? "프로듀서들이 킹덤에 밈을 올리면 여기에 모여요." : "이 종류는 아직 준비 중이에요."}
        </div>
      )}
    </>
  );
}

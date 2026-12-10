"use client";

import Link from "next/link";
import { useState } from "react";
import {
  FAN_KINDS,
  STORY_EPISODES,
  STORY_SYNOPSIS,
  EPISODE_COUNT_LABEL,
  fanWorks,
  findWork,
  homeMeta,
  nationColors,
  nationGroup,
  relatedStories,
  type FanKind,
  type StoryWork,
} from "@/components/story-kingdom/sample";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...stroke}>
      <path d="M19 12H5" />
      <path d="M11 18l-6-6 6-6" />
    </svg>
  );
}

function PlayIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" {...stroke}>
      <path d="M8 5l11 7-11 7z" />
    </svg>
  );
}

function RecommendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
      <path d="M7 11v9H4v-9z" />
      <path d="M7 11l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 6A2 2 0 0 1 17.7 21H7" />
    </svg>
  );
}

function ShareIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" {...stroke}>
      <path d="M4 12l16-8-6 16-2.5-6.5z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...stroke}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...stroke}>
      <path d="M19.5 12.6l-7.5 7.4l-7.5-7.4a5 5 0 1 1 7.5-6.6a5 5 0 1 1 7.5 6.6" />
    </svg>
  );
}

function NationChip({ name }: { name: string }) {
  const c = nationColors(nationGroup(name));
  return (
    <span
      className="rounded-full border px-[10px] py-[3px] text-[12px] leading-[1.5]"
      style={{ borderColor: c.border, color: c.text }}
    >
      {name}
    </span>
  );
}

const primaryBtn =
  "inline-flex w-full min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white shadow-[0_8px_24px_-10px_rgba(166,30,92,0.55)]";
const ghostBtn =
  "inline-flex w-full min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#1f5a66] bg-transparent px-5 text-[14px] font-bold text-[#1f5a66]";

export function StoryHome({ work }: { work: StoryWork }) {
  const [tab, setTab] = useState<FanKind>("밈");
  const [recommended, setRecommended] = useState(false);
  const [episodeOn, setEpisodeOn] = useState<number | null>(null);
  const related = relatedStories(work.id).flatMap((card) => {
    const target = findWork(card.id);
    return target ? [{ ...card, title: target.title }] : [];
  });
  const fans = fanWorks(tab);

  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <TopNav />
      <section className="relative isolate bg-[linear-gradient(180deg,#f2ecee,#faf7f8)] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(circle,rgba(42,32,37,0.12)_1px,transparent_1.6px)] before:[background-size:22px_22px] before:[mask-image:linear-gradient(180deg,#000,transparent_90%)]">
        <div className="mx-auto box-border max-w-[1440px] px-20 pt-[40px] pb-[48px]">
          <Link
            href="/dev-preview/stories"
            className="inline-flex min-h-11 items-center gap-[6px] text-[13px] text-[#1f5a66] no-underline hover:text-[#861349]"
          >
            <BackIcon />
            스토리 목록
          </Link>
          <div className="mt-[12px] flex flex-wrap items-start gap-[48px]">
            <div className="relative grid aspect-video min-w-0 flex-[7_1_480px] place-items-center rounded-[22px] bg-[radial-gradient(120%_90%_at_75%_20%,#5a2a40_0%,#2a2025_60%)]">
              <button
                type="button"
                aria-label="티저 재생"
                className="grid h-[72px] w-[72px] cursor-pointer place-items-center rounded-full border-0 bg-[rgba(255,255,255,0.92)] text-[#a61e5c]"
              >
                <PlayIcon size={28} />
              </button>
              <span className="absolute bottom-[18px] left-5 rounded-full bg-[rgba(0,0,0,0.45)] px-3 py-1 text-[13px] text-white">
                티저 · [길이]
              </span>
            </div>
            <div className="flex min-w-0 flex-[5_1_340px] flex-col gap-4">
              <div>
                <h1 className="font-serif text-[36px] leading-[1.25] font-bold text-[#2a2025]">{work.title}</h1>
                <p className="mt-[6px] text-[14px]">{homeMeta(work)}</p>
              </div>
              <div className="flex flex-wrap gap-[6px]">
                {work.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-[#e8dfe3] bg-white px-[10px] py-[3px] text-[12px] leading-[1.5] text-[#574a50]"
                  >
                    {g}
                  </span>
                ))}
                {work.nations.map((n) => (
                  <NationChip key={n} name={n} />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[14px] bg-white px-4 py-[14px] shadow-[0_2px_6px_rgba(42,32,37,0.05)]">
                  <p className="text-[12px] font-bold text-[#1f5a66]">추천 크레딧</p>
                  <b className="text-[24px] text-[#2a2025]">{work.creditsLabel}</b>
                </div>
                <div className="rounded-[14px] bg-white px-4 py-[14px] shadow-[0_2px_6px_rgba(42,32,37,0.05)]">
                  <p className="text-[12px] font-bold text-[#1f5a66]">추천한 프로듀서</p>
                  <b className="text-[24px] text-[#2a2025]">{work.producersLabel}</b>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className={primaryBtn} aria-pressed={recommended} onClick={() => setRecommended((v) => !v)}>
                  <RecommendIcon />
                  크레딧으로 추천
                </button>
                <button
                  type="button"
                  className={ghostBtn}
                  onClick={() => {
                    const url = window.location.href;
                    void navigator.clipboard?.writeText(url).catch(() => undefined);
                  }}
                >
                  <ShareIcon />
                  공유
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto box-border max-w-[1440px] px-20 pt-2 pb-[120px]">
        <section className="mt-8">
          <h2 className="mb-3 text-[18px] font-bold text-[#2a2025]">전체 줄거리</h2>
          <p className="max-w-[860px] text-[16px] leading-[1.8] text-[#2a2025]">{STORY_SYNOPSIS}</p>
        </section>

        <section className="mt-12 border-t border-[#e8dfe3] pt-5">
          <div className="flex items-baseline justify-between">
            <h2 className="mb-2 text-[18px] font-bold text-[#2a2025]">회차</h2>
            <span className="text-[13px]">전체 {EPISODE_COUNT_LABEL}화</span>
          </div>
          <ul>
            {STORY_EPISODES.map((ep) => (
              <li key={ep.n} className="list-none border-t border-[#e8dfe3]">
                <button
                  type="button"
                  aria-current={episodeOn === ep.n ? "true" : undefined}
                  onClick={() => setEpisodeOn(ep.n)}
                  className="flex w-full min-h-[72px] cursor-pointer items-center gap-5 bg-transparent px-1 py-3 text-left text-inherit"
                >
                  <b className="w-12 text-[15px] text-[#2a2025]">{ep.n}화</b>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[15px] text-[#2a2025]">{ep.title}</b>
                    <span className="text-[13px]">{ep.blurb}</span>
                  </span>
                  {ep.access === "무료" ? (
                    <span className="rounded-full bg-[#1f5a66] px-[10px] py-[3px] text-[12px] text-white">무료</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#574a50]">
                      <LockIcon />
                      이용권
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 border-t border-[#e8dfe3] pt-5">
          <h2 className="mb-[6px] text-[18px] font-bold text-[#2a2025]">팬들이 만든 {work.title}</h2>
          <div role="group" aria-label="종류" className="mt-3 mb-5 flex gap-2">
            {FAN_KINDS.map((kind) => {
              const on = tab === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTab(kind)}
                  className={
                    on
                      ? "min-h-11 cursor-pointer rounded-full border border-[#574a50] bg-[#574a50] px-[18px] text-[14px] font-bold text-white"
                      : "min-h-11 cursor-pointer rounded-full border border-[#e8dfe3] bg-white px-[18px] text-[14px] font-bold text-[#574a50]"
                  }
                >
                  {kind}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-6">
            {fans.map((fan, i) => (
              <article
                key={`${tab}-${i}`}
                className="flex h-full flex-col overflow-hidden rounded-[22px] bg-white text-inherit shadow-[0_18px_40px_-24px_rgba(42,32,37,0.4),0_2px_6px_rgba(42,32,37,0.05)]"
              >
                <div className="flex aspect-video items-end p-[14px]" style={{ background: fan.tone }}>
                  <span className="rounded-full bg-[rgba(42,32,37,0.5)] px-[10px] py-[3px] text-[12px] text-white">{tab}</span>
                </div>
                <div className="flex flex-1 flex-col gap-3 px-6 pt-5 pb-[22px]">
                  <b className="block text-[20px] leading-[1.4] text-[#2a2025]">{fan.title}</b>
                  <p className="mt-[6px] flex items-center gap-[6px] text-[13px]">
                    {fan.nickname} <NationChip name={fan.nation} />
                  </p>
                  {fan.price ? (
                    <p className="mt-[6px] text-[14px] text-[#2a2025]">
                      <b>{fan.price}</b>
                    </p>
                  ) : null}
                  <p className="mt-[10px] flex items-center gap-[6px] text-[13px]">
                    <HeartIcon />
                    {fan.likes}
                    <button type="button" className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center text-[#1f5a66]" aria-label="공유">
                      <ShareIcon />
                    </button>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {related.length > 0 ? (
          <section className="mt-12 border-t border-[#e8dfe3] pt-5">
            <h2 className="mb-[14px] text-[18px] font-bold text-[#2a2025]">같은 세계의 스토리</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
              {related.map((card) => (
                <Link
                  key={card.id}
                  href={`/dev-preview/stories/${card.id}`}
                  className="flex items-center gap-4 rounded-[22px] bg-white p-[14px] text-inherit no-underline shadow-[0_18px_40px_-24px_rgba(42,32,37,0.4),0_2px_6px_rgba(42,32,37,0.05)]"
                >
                  <span className="aspect-video w-[96px] shrink-0 rounded-[10px]" style={{ background: card.tone }} />
                  <span className="flex min-w-0 flex-col gap-[6px]">
                    <span className="self-start rounded-full bg-[#d89a24] px-[10px] py-[2px] text-[12px] text-white">{card.reason}</span>
                    <b className="font-serif text-[16px] font-bold text-[#2a2025]">{card.title}</b>
                    <span className="flex gap-[6px]">
                      {card.nations.map((n) => (
                        <NationChip key={n} name={n} />
                      ))}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <StoryFooter />
    </div>
  );
}

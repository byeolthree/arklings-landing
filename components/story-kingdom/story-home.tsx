"use client";

import Link from "next/link";
import { useState } from "react";
import {
  EPISODE_PAGE_COUNT,
  EPISODE_TOTAL,
  PICK_COUNT,
  PICK_KINDS,
  STORY_SYNOPSIS,
  episodeBadge,
  episodeNumbers,
  findWork,
  heroStatus,
  nationColors,
  nationGroup,
  relatedStories,
  type PickKind,
  type StoryWork,
} from "@/components/story-kingdom/sample";
import { NoticeDialog, type NoticeKind } from "@/components/story-kingdom/notice-popup";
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

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" {...stroke}>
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

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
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
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
      <path d="M19.5 12.6l-7.5 7.4l-7.5-7.4a5 5 0 1 1 7.5-6.6a5 5 0 1 1 7.5 6.6" />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
      <path d="M3 20l1.3-3.9a9 9 0 1 1 3.4 2.9z" />
    </svg>
  );
}

function MediaIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="M21 16l-5-5-9 8" />
    </svg>
  );
}

function NationChip({ name }: { name: string }) {
  const c = nationColors(nationGroup(name));
  return (
    <span className="rounded-full border px-[10px] py-[3px] text-[12px] leading-[1.5]" style={{ borderColor: c.border, color: c.text }}>
      {name}
    </span>
  );
}

const primaryBtn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white shadow-[0_8px_24px_-10px_rgba(166,30,92,0.55)]";
const ghostBtn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#1f5a66] bg-transparent px-5 text-[14px] font-bold text-[#1f5a66]";

export function StoryHome({ work }: { work: StoryWork }) {
  const [tab, setTab] = useState<PickKind>("밈");
  const [sort, setSort] = useState<"old" | "new">("old");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<NoticeKind | null>(null);
  const numbers = episodeNumbers(sort, page);
  const related = relatedStories(work.id).flatMap((card) => {
    const target = findWork(card.id);
    return target ? [{ ...card, title: target.title }] : [];
  });

  const chooseSort = (next: "old" | "new") => {
    setSort(next);
    setPage(1);
  };

  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <TopNav />
      {/* 좁은 화면에서만 티저를 680px로 늘린다. 1440px는 시안 높이 480px, 재생 단추 46%를 그대로 둔다. */}
      <section className="relative h-[680px] overflow-hidden bg-[radial-gradient(120%_90%_at_75%_20%,#5a2a40_0%,#2a2025_60%)] min-[900px]:h-[480px]">
        <div className="absolute top-6 right-0 left-0">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 min-[900px]:px-20">
            <Link href="/dev-preview/stories" className="inline-flex min-h-11 items-center gap-[6px] text-[13px] text-white no-underline hover:text-[#861349]">
              <BackIcon />
              스토리 목록
            </Link>
            <span className="rounded-full bg-[rgba(0,0,0,0.45)] px-3 py-1 text-[13px] text-white">티저 · [길이]</span>
          </div>
        </div>
        <button
          type="button"
          aria-label="티저 재생"
          className="absolute top-[46%] left-1/2 grid h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-[rgba(255,255,255,0.92)] text-[#a61e5c]"
        >
          <PlayIcon />
        </button>
        <div className="absolute right-0 bottom-8 left-0">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-6 px-4 min-[900px]:px-20">
            <div className="min-w-0">
              <p className="mb-2 text-[13px] font-bold text-white">{heroStatus(work)}</p>
              <h1 className="font-serif text-[56px] leading-[1.15] font-bold text-white">{work.title}</h1>
              <p className="mt-2 text-[14px] text-[rgba(255,255,255,0.88)]">{work.author}</p>
            </div>
            <div className="flex gap-8 text-[13px] text-[rgba(255,255,255,0.88)]">
              <span>
                추천 크레딧
                <br />
                <b className="text-[28px] text-white">{work.creditsLabel}</b>
              </span>
              <span>
                추천한 프로듀서
                <br />
                <b className="text-[28px] text-white">{work.producersLabel}</b>
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 pt-5 min-[900px]:px-20">
        <div className="flex flex-wrap gap-[6px]">
          {work.genres.map((g) => (
            <span key={g} className="rounded-[6px] border border-[#e8dfe3] bg-white px-[10px] py-[3px] text-[12px] leading-[1.5] text-[#574a50]">
              {g}
            </span>
          ))}
          {work.nations.map((n) => (
            <NationChip key={n} name={n} />
          ))}
        </div>
        <div className="flex gap-3">
          <button type="button" className={primaryBtn} onClick={() => setNotice("credit")}>
            <RecommendIcon />
            크레딧으로 추천
          </button>
          <button
            type="button"
            className={ghostBtn}
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
            }}
          >
            <ShareIcon />
            공유
          </button>
        </div>
      </div>

      <main className="mx-auto box-border max-w-[1440px] px-4 pt-2 pb-20 min-[900px]:px-20">
        <section className="mt-8">
          <h2 className="mb-3 text-[18px] font-bold text-[#2a2025]">전체 줄거리</h2>
          <p className="max-w-[860px] text-[16px] leading-[1.8] text-[#2a2025]">{STORY_SYNOPSIS}</p>
        </section>

        <section className="mt-12 pt-5">
          <div className="flex items-baseline justify-between">
            <h2 className="mb-2 text-[18px] font-bold text-[#2a2025]">회차</h2>
            <div className="flex items-center gap-4">
              <span className="text-[13px]">전체 {EPISODE_TOTAL}화</span>
              <nav aria-label="회차 정렬" className="flex gap-1">
                <button
                  type="button"
                  aria-pressed={sort === "new"}
                  onClick={() => chooseSort("new")}
                  className={`min-h-11 cursor-pointer border-0 bg-transparent px-[10px] text-[14px] ${sort === "new" ? "font-bold text-[#2a2025]" : "font-normal text-[#574a50]"}`}
                >
                  최신순
                </button>
                <button
                  type="button"
                  aria-pressed={sort === "old"}
                  onClick={() => chooseSort("old")}
                  className={`min-h-11 cursor-pointer border-0 bg-transparent px-[10px] text-[14px] ${sort === "old" ? "font-bold text-[#2a2025]" : "font-normal text-[#574a50]"}`}
                >
                  오래된순
                </button>
              </nav>
            </div>
          </div>
          <ul className="mt-2 grid gap-2">
            {numbers.map((n) => {
              const badge = episodeBadge(n);
              const row = (
                <>
                  <span
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[12px] text-[14px] font-bold"
                    style={{ background: badge.bg, color: badge.fg }}
                  >
                    {n}화
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[15px] text-[#2a2025]">[회차 제목]</b>
                    <span className="text-[13px]">[회차 소개 한 줄]</span>
                  </span>
                  {badge.free ? (
                    <span className="rounded-full bg-[#1f5a66] px-[10px] py-[3px] text-[12px] text-white">무료</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#574a50]">
                      <LockIcon />
                      이용권
                    </span>
                  )}
                </>
              );
              const rowClass = "flex w-full items-center gap-4 bg-transparent py-[10px] text-left text-inherit";
              return (
                <li key={n} className="list-none rounded-[16px] bg-white px-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                  {n === 1 ? (
                    <Link href={`/dev-preview/stories/${work.id}/read/1?at=start`} className={`${rowClass} no-underline`}>
                      {row}
                    </Link>
                  ) : (
                    <button type="button" className={`${rowClass} cursor-pointer`} onClick={() => setNotice("login")}>
                      {row}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <nav aria-label="회차 페이지" className="mt-7 flex flex-wrap items-center justify-center gap-[6px]">
            <button
              type="button"
              aria-label="맨 처음 페이지"
              onClick={() => setPage(1)}
              className="min-h-11 cursor-pointer rounded-full border border-[#e8dfe3] bg-white px-[14px] text-[14px] text-[#574a50]"
            >
              « 처음
            </button>
            {Array.from({ length: EPISODE_PAGE_COUNT }, (_, i) => i + 1).map((n) => {
              const on = n === page;
              return (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n}페이지`}
                  aria-current={on ? "true" : undefined}
                  onClick={() => setPage(n)}
                  className={
                    on
                      ? "min-h-11 min-w-11 cursor-pointer rounded-full border border-[#574a50] bg-[#574a50] text-[14px] font-bold text-white"
                      : "min-h-11 min-w-11 cursor-pointer rounded-full border border-[#e8dfe3] bg-white text-[14px] text-[#574a50]"
                  }
                >
                  {n}
                </button>
              );
            })}
            <button
              type="button"
              aria-label="맨 마지막 페이지"
              onClick={() => setPage(EPISODE_PAGE_COUNT)}
              className="min-h-11 cursor-pointer rounded-full border border-[#e8dfe3] bg-white px-[14px] text-[14px] text-[#574a50]"
            >
              마지막 »
            </button>
          </nav>
        </section>

        <section className="mt-12 pt-5">
          <h2 className="mb-[6px] text-[18px] font-bold text-[#2a2025]">작가&apos;s Pick</h2>
          <div role="group" aria-label="종류" className="mt-3 mb-5 flex gap-2">
            {PICK_KINDS.map((kind) => {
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
          <div className="grid grid-cols-1 gap-8 min-[900px]:grid-cols-3">
            {Array.from({ length: PICK_COUNT }, (_, i) => (
              <article key={`${tab}-${i}`} className="flex gap-[14px] px-1 py-5">
                <span className="h-11 w-11 shrink-0 rounded-full border-2 border-[#a61e5c] bg-white" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[14px]">
                    <b className="text-[#2a2025]">[닉네임]</b>
                    <NationChip name="사로국" />
                    <span>· [시간]</span>
                  </p>
                  <p className="mt-2 text-[15px] leading-[1.7] text-[#2a2025]">[글 내용]</p>
                  <div className="mt-3 grid aspect-video place-items-center rounded-[14px] bg-[#f5ecf0] text-[13px] text-[#574a50]">
                    <span className="inline-flex items-center gap-1">
                      <MediaIcon /> [이미지·영상]
                    </span>
                  </div>
                  <Link href={`/dev-preview/stories/${work.id}`} className="inline-flex min-h-11 items-center text-[13px] font-bold text-[#1f5a66] no-underline hover:text-[#861349]">
                    #{work.title}
                  </Link>
                  <div className="-ml-3 flex gap-1">
                    <button type="button" aria-label="좋아요" className="inline-flex min-h-11 items-center gap-[6px] border-0 bg-transparent px-3 text-[13px] text-[#574a50]">
                      <HeartIcon />
                      [수]
                    </button>
                    <button type="button" aria-label="댓글" className="inline-flex min-h-11 items-center gap-[6px] border-0 bg-transparent px-3 text-[13px] text-[#574a50]">
                      <CommentIcon />
                      [수]
                    </button>
                    <button type="button" aria-label="공유" className="inline-flex min-h-11 items-center border-0 bg-transparent px-3 text-[#574a50]">
                      <ShareIcon />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {related.length > 0 ? (
          <section className="mt-12 pt-5">
            <h2 className="mb-[14px] text-[18px] font-bold text-[#2a2025]">같은 세계의 스토리</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
              {related.map((card) => (
                <Link
                  key={card.id}
                  href={`/dev-preview/stories/${card.id}`}
                  className="flex h-[96px] flex-col justify-between rounded-[16px] p-3 no-underline"
                  style={{ background: card.tone }}
                >
                  <span className="self-start rounded-[10px] bg-white px-2 py-[3px] text-[11px] font-bold" style={{ color: card.badge }}>
                    {card.reason}
                  </span>
                  <span className="font-serif text-[16px] font-bold text-white">{card.title}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <StoryFooter />
      {notice ? <NoticeDialog kind={notice} onClose={() => setNotice(null)} /> : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  EPISODE_PAGE_COUNT,
  READ_PARAS_MID,
  READ_PARAS_START,
  episodeBadge,
  nextEpisodeNumbers,
  readHref,
  type StoryWork,
} from "@/components/story-kingdom/sample";
import { FLOWER_INNER } from "@/components/story-kingdom/episode-flower";
import { NoticeDialog, type NoticeKind } from "@/components/story-kingdom/notice-popup";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export type ReadStage = "start" | "mid" | "done";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const PROGRESS: Record<ReadStage, number> = { start: 5, mid: 40, done: 100 };

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...stroke}>
      <path d="M19 12H5" />
      <path d="M11 18l-6-6 6-6" />
    </svg>
  );
}
function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <path d="M5 12H3l9-9 9 9h-2" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}
function ThumbIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <path d="M7 11v9H4v-9z" />
      <path d="M7 11l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 6A2 2 0 0 1 17.7 21H7" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <path d="M4 12l16-8-6 16-2.5-6.5z" />
    </svg>
  );
}
function PrevIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}
function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <path d="M9 6l6 6-6 6" />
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

function Flower({ stage }: { stage: ReadStage }) {
  const top = stage === "start" ? "min-[900px]:top-[110px]" : "min-[900px]:top-[150px]";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 1100"
      className={`pointer-events-none absolute top-[70px] right-[-80px] h-[420px] w-[220px] overflow-visible ${top} min-[900px]:right-auto min-[900px]:left-[758px] min-[900px]:h-[700px] min-[900px]:w-[382px]`}
      dangerouslySetInnerHTML={{ __html: FLOWER_INNER[stage] }}
    />
  );
}

function RailLink({
  href,
  label,
  children,
  strong,
  onClick,
}: {
  href?: string;
  label: string;
  children: ReactNode;
  strong?: boolean;
  onClick?: () => void;
}) {
  const className = strong
    ? "mt-1 flex min-h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-[16px] bg-[#a61e5c] text-[11px] font-bold text-white no-underline"
    : "flex min-h-[60px] w-16 flex-col items-center justify-center gap-0.5 rounded-[16px] border-0 bg-transparent text-[11px] text-[#574a50] no-underline";
  if (!href) {
    return (
      <button type="button" onClick={onClick} className={`${className} cursor-pointer`} aria-label={label}>
        {children}
        {label}
      </button>
    );
  }
  return (
    <Link href={href} className={className} aria-label={label}>
      {children}
      {label}
    </Link>
  );
}

export function EpisodeRead({
  work,
  episode,
  locked,
}: {
  work: StoryWork;
  episode: number;
  locked: ReadStage | null;
}) {
  const [stage, setStage] = useState<ReadStage>(locked ?? "start");
  const [nextPage, setNextPage] = useState(1);
  const [notice, setNotice] = useState<NoticeKind | null>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (locked) return;
    const onScroll = () => {
      const titleBottom = titleRef.current?.getBoundingClientRect().bottom ?? 0;
      const endTop = endRef.current?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
      if (endTop < 160) setStage("done");
      else if (titleBottom < 80) setStage("mid");
      else setStage("start");
    };
    const frame = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [locked]);

  const percent = PROGRESS[stage];
  const showTitle = locked !== "mid" && locked !== "done";
  const showStartBody = locked === "start" || locked === null;
  const showMidBody = locked === "mid" || locked === null;
  const showNext = stage === "done";
  const prev = episode > 1 ? readHref(work.id, episode - 1) : undefined;
  const next = episode < 100 ? readHref(work.id, episode + 1) : undefined;
  const home = `/dev-preview/stories/${work.id}`;

  const railPlace =
    locked === "mid"
      ? "min-[900px]:absolute min-[900px]:top-[185px] min-[900px]:right-5"
      : locked === "done"
        ? "min-[900px]:absolute min-[900px]:top-[260px] min-[900px]:right-7"
        : "min-[900px]:sticky min-[900px]:top-10 min-[900px]:-mt-[234px] min-[900px]:self-start";
  const rowPad = locked === "done" ? "px-5" : "px-5 pt-11 pb-20";

  const rail = (extra: string) => (
    <nav aria-label="회차 메뉴" className={`flex items-center gap-1 rounded-[22px] bg-white p-2 shadow-[0_18px_40px_-24px_rgba(42,32,37,0.4),0_2px_6px_rgba(42,32,37,0.05)] min-[900px]:flex-col ${railPlace} ${extra}`}>
      <RailLink href={home} label="스토리 홈">
        <HomeIcon />
      </RailLink>
      <RailLink label="추천" onClick={() => setNotice("credit")}>
        <ThumbIcon />
      </RailLink>
      <RailLink label="공유">
        <ShareIcon />
      </RailLink>
      <RailLink href={prev} label="이전 화">
        <PrevIcon />
      </RailLink>
      <RailLink href={next} label="다음 화" strong>
        <NextIcon />
      </RailLink>
    </nav>
  );

  const episodeList = (
    <>
      <ul className="mt-2 grid gap-2">
        {nextEpisodeNumbers(nextPage).map((n) => {
          const badge = episodeBadge(n);
          return (
            <li key={n} className="list-none rounded-[16px] bg-white px-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                      <button type="button" onClick={() => setNotice("ticket")} className="flex w-full cursor-pointer items-center gap-4 bg-transparent py-[10px] text-left text-inherit">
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
                <span className="inline-flex items-center gap-1 text-[12px] text-[#574a50]">
                  <LockIcon />
                  이용권
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <nav aria-label="회차 페이지" className="mt-4 flex flex-wrap items-center justify-center gap-[6px]">
        <button type="button" aria-label="맨 처음 페이지" onClick={() => setNextPage(1)} className="min-h-11 cursor-pointer rounded-full border border-[#e8dfe3] bg-white px-[14px] text-[14px] text-[#574a50]">
          « 처음
        </button>
        {Array.from({ length: EPISODE_PAGE_COUNT }, (_, i) => i + 1).map((n) => {
          const on = n === nextPage;
          return (
            <button
              key={n}
              type="button"
              aria-label={`${n}페이지`}
              aria-current={on ? "true" : undefined}
              onClick={() => setNextPage(n)}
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
        <button type="button" aria-label="맨 마지막 페이지" onClick={() => setNextPage(EPISODE_PAGE_COUNT)} className="min-h-11 cursor-pointer rounded-full border border-[#e8dfe3] bg-white px-[14px] text-[14px] text-[#574a50]">
          마지막 »
        </button>
      </nav>
    </>
  );
  const nextList =
    locked === "done" && showNext ? (
      <section className="mx-auto mt-[47px] w-full max-w-[680px] px-5 min-[900px]:px-0">
        <h2 className="mb-2 text-[18px] font-bold text-[#2a2025]">다음 회차</h2>
        {episodeList}
      </section>
    ) : null;

  return (
    <div className="relative isolate flex min-h-[900px] flex-col bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <Flower stage={stage} />
      </div>
      <TopNav />
      {showTitle ? (
        <div ref={titleRef} className="relative flex min-h-[300px] items-end">
          <div className="absolute top-10 right-0 left-0">
            <div className="mx-auto max-w-[1440px] px-4 min-[900px]:px-20">
              <Link href={home} className="inline-flex min-h-11 items-center gap-[6px] text-[13px] text-[#1f5a66] no-underline hover:text-[#861349]">
                <BackIcon />
                스토리 홈
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[680px] px-5 pt-12 pb-9">
            <p className="mb-[6px] text-[14px] font-bold text-[#a61e5c]">{episode}화</p>
            <h1 className="font-serif text-[34px] leading-[1.35] font-bold text-[#2a2025]">[회차 제목]</h1>
            <p className="mt-[10px] text-[13px]">[작가 이름] · [공개일]</p>
          </div>
        </div>
      ) : (
        <div ref={titleRef} />
      )}

      <div className="sticky top-[68px] z-20">
        <div className="mx-auto flex h-12 w-full max-w-[1040px] items-center gap-[10px] px-5 text-[14px]">
          <Link href={home} className="font-serif font-bold text-[#2a2025] no-underline hover:text-[#861349]">
            {work.title}
          </Link>
          <span className="text-[#8a7a81]">·</span>
          <b className="text-[#a61e5c]">{episode}화</b>
        </div>
        <div className="mx-auto flex w-full max-w-[680px] items-center gap-3 px-5 pb-[10px] min-[900px]:box-content min-[900px]:w-[680px]">
          <div
            role="progressbar"
            aria-label="읽은 위치"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 flex-1 overflow-hidden rounded-[2px] bg-[#e8dfe3]"
          >
            <div className="h-full rounded-[2px] bg-[#a61e5c]" style={{ width: `${percent}%` }} />
          </div>
          <span className="text-[12px] whitespace-nowrap">읽은 위치 {percent}%</span>
        </div>
      </div>

      <div className={`relative mx-auto flex w-full max-w-[1040px] justify-center gap-14 ${rowPad}`}>
        <div className="hidden w-24 shrink-0 min-[900px]:block" />
        <article className="w-full min-w-0 max-w-[680px] flex-[0_1_680px]">
          {showStartBody ? (
            <>
              <p className="mb-6 text-[12px] text-[#8a7a81]">예시 본문</p>
              {READ_PARAS_START.map((text) => (
                <p key={text} className="mb-7 text-[18px] leading-[2] text-[#2a2025]">
                  {text}
                </p>
              ))}
            </>
          ) : null}
          {showMidBody
            ? READ_PARAS_MID.map((text) => (
                <p key={text} className="mb-7 text-[18px] leading-[2] text-[#2a2025]">
                  {text}
                </p>
              ))
            : null}
          <div ref={endRef} />
          {locked ? null : (
            <div className="min-h-[70vh]">
              {showNext ? (
                <div className="pt-10">
                  <h2 className="mb-2 text-[18px] font-bold text-[#2a2025]">다음 회차</h2>
                  {episodeList}
                </div>
              ) : null}
            </div>
          )}
        </article>
        <div className="hidden w-24 shrink-0 justify-end min-[900px]:flex">{rail("")}</div>
      </div>
      {nextList}
      <div className="mt-8 px-5 min-[900px]:hidden">{rail("")}</div>
      <div className="mt-auto">
        <StoryFooter />
      </div>
      {notice ? <NoticeDialog kind={notice} onClose={() => setNotice(null)} /> : null}
    </div>
  );
}

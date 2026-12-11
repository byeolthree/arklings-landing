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
import { flowerMarkup, flowerProgress } from "@/components/story-kingdom/episode-flower";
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

// 시안 PNG(1440×900)에서 잰 오른쪽 메뉴 흰 판의 위쪽. 세 장 모두 가로 1132–1211.
// 중간 첫 문단 잉크가 bloom1의 y=298에 오도록 문단 상자 위를 맞춘 뒤 화면에서 다시 잰다.
const MID_ANCHOR = 289;
// 끝 화면 「다음 회차」잉크가 bloom2의 y=198에 오도록 구역 위를 맞춘다.
const DONE_ANCHOR = 190;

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

function Flower({ progress }: { progress: number }) {
  const top = 110 + Math.min(1, progress / 0.5) * 40;
  return (
    <svg
      aria-hidden="true"
      data-flower={progress < 0.25 ? "start" : progress < 0.75 ? "mid" : "done"}
      viewBox="0 0 600 1100"
      className="pointer-events-none fixed right-[-80px] -z-10 h-[420px] w-[220px] overflow-visible min-[900px]:right-auto min-[900px]:left-[758px] min-[900px]:h-[700px] min-[900px]:w-[382px]"
      style={{ top }}
      dangerouslySetInnerHTML={{ __html: flowerMarkup(progress) }}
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
  at,
}: {
  work: StoryWork;
  episode: number;
  at: ReadStage | null;
}) {
  const [bloom, setBloom] = useState(at === "done" ? 1 : at === "mid" ? 0.5 : 0);
  const [percent, setPercent] = useState(5);
  const [nextPage, setNextPage] = useState(1);
  const [notice, setNotice] = useState<NoticeKind | null>(null);
  const midRef = useRef<HTMLParagraphElement>(null);
  const nextRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const placedY = useRef<number | null>(null);

  const placeRail = () => {
    const rail = railRef.current;
    if (!rail) return;
    const preferred = window.innerWidth >= 900 ? 255 : 84;
    const headerBottom = 68;
    const gap = 16;
    const footer = document.querySelector("footer");
    const footerTop = footer ? footer.getBoundingClientRect().top : Number.POSITIVE_INFINITY;
    const limit = Math.min(window.innerHeight, footerTop - gap);
    rail.style.maxHeight = "none";
    const height = rail.offsetHeight;
    let top = preferred;
    if (top + height > limit) top = limit - height;
    if (top < headerBottom) top = headerBottom;
    rail.style.top = `${Math.round(top)}px`;
    rail.style.maxHeight = `${Math.max(0, Math.round(limit - top))}px`;
  };

  const place = () => {
    let y = 0;
    if (at === "mid" && midRef.current) {
      y = midRef.current.getBoundingClientRect().top + window.scrollY - MID_ANCHOR;
    } else if (at === "done" && nextRef.current) {
      y = nextRef.current.getBoundingClientRect().top + window.scrollY - DONE_ANCHOR;
    }
    y = Math.max(0, y);
    placedY.current = y;
    window.scrollTo(0, y);
  };

  useEffect(() => {
    // Next가 주소 이동 뒤 맨 위로 되돌리므로, 사용자가 직접 움직이기 전까지 시작 위치를 다시 맞춘다.
    let hold = true;
    const unlock = () => {
      hold = false;
    };
    const run = () => {
      if (hold) place();
    };
    const prev = history.scrollRestoration;
    history.scrollRestoration = "manual";
    run();
    const interval = setInterval(run, 50);
    const stop = setTimeout(() => clearInterval(interval), 700);
    const fonts = document.fonts;
    if (fonts) fonts.ready.then(run);
    window.addEventListener("wheel", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      hold = false;
      clearInterval(interval);
      clearTimeout(stop);
      history.scrollRestoration = prev;
      window.removeEventListener("wheel", unlock);
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("keydown", unlock);
    };
    // 처음 주소의 at만 스크롤 시작점으로 쓴다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, episode]);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const next = Math.round(flowerProgress(window.scrollY, max) * 80) / 80;
      setBloom((prev) => (prev === next ? prev : next));
      const ratio = max <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / max));
      const read = 5 + Math.round(ratio * 95);
      setPercent((prev) => (prev === read ? prev : read));
      placeRail();
    };
    const frame = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const prev = episode > 1 ? readHref(work.id, episode - 1) : undefined;
  const next = episode < 100 ? readHref(work.id, episode + 1) : undefined;
  const home = `/dev-preview/stories/${work.id}`;

  const episodeList = (
    <>
      <ul className="mt-2 grid gap-2">
        {nextEpisodeNumbers(nextPage).map((n) => {
          const badge = episodeBadge(n);
          return (
            <li key={n} className="list-none rounded-[16px] bg-white px-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <button
                type="button"
                onClick={() => setNotice("ticket")}
                className="flex w-full cursor-pointer items-center gap-4 border-0 bg-transparent py-[10px] text-left font-[inherit] leading-[1.6] text-inherit"
              >
                <span
                  className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[12px] text-[14px] font-bold"
                  style={{ background: badge.bg, color: badge.fg }}
                >
                  {n}화
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[15px] leading-[1.6] text-[#2a2025]">[회차 제목]</b>
                  <span className="block text-[13px] leading-[1.6]">[회차 소개 한 줄]</span>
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

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <style>{`.episode-rail{top:84px;right:8px;overflow:auto}@media (max-width:899px){.read-safe{padding-right:96px!important}}@media (min-width:900px){.episode-rail{top:255px;right:calc((100vw - 1040px) / 2 + 28px)}}`}</style>
      <Flower progress={bloom} />
      <TopNav />
      <div className="relative flex min-h-[300px] items-end">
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
          <h1 className="relative -left-px font-serif text-[34px] leading-[1.35] font-bold tracking-[-0.045em] text-[#2a2025]">[회차 제목]</h1>
          <p className="mt-[10px] text-[13px]">[작가 이름] · [공개일]</p>
        </div>
      </div>

      <div className="z-20 min-[900px]:sticky min-[900px]:top-[68px]">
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

      <div className="read-safe relative mx-auto flex w-full max-w-[1040px] justify-center gap-14 px-5 pt-11 pb-20">
        <div className="hidden w-24 shrink-0 min-[900px]:block" />
        <article className="w-full min-w-0 max-w-[680px] flex-[0_1_680px]">
          <p className="mb-6 text-[12px] text-[#8a7a81]">예시 본문</p>
          {READ_PARAS_START.map((text) => (
            <p key={text} className="mb-7 text-[18px] leading-[2] text-[#2a2025]">
              {text}
            </p>
          ))}
          {READ_PARAS_MID.map((text, index) => (
            <p key={text} ref={index === 0 ? midRef : undefined} className={`mb-7 text-[18px] leading-[2] text-[#2a2025] ${index === 0 ? "mt-[69px]" : ""}`}>
              {text}
            </p>
          ))}
        </article>
        <div className="hidden w-24 shrink-0 min-[900px]:block" />
      </div>

      <section ref={nextRef} className="read-safe mx-auto mt-[47px] w-full max-w-[680px] px-5 pb-[81px] min-[900px]:px-0">
        <h2 className="mb-2 text-[18px] font-bold text-[#2a2025]">다음 회차</h2>
        {episodeList}
      </section>

      <nav
        aria-label="회차 메뉴"
        data-rail="1"
        ref={railRef}
        className="episode-rail fixed z-20 flex flex-col items-center gap-1 rounded-[22px] bg-white p-2 shadow-[0_18px_40px_-24px_rgba(42,32,37,0.4),0_2px_6px_rgba(42,32,37,0.05)]"
      >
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

      <div className="mt-auto">
        <StoryFooter />
      </div>
      {notice ? <NoticeDialog kind={notice} onClose={() => setNotice(null)} /> : null}
    </div>
  );
}

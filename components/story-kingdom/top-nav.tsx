"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

// W0 「바뀐 뒤」와 스토리 목록 시안의 상단. 스크롤해도 붙어 있고, 메뉴 아래 선은 없다.
// 오른쪽 아이콘 셋은 시안 그대로이고, 그 오른쪽 끝의 「지금 시작하기」는 랜딩 상단 버튼이다.
// 로그인·알림은 이번 범위 밖이라 아이콘은 모양만 두고, 뱃지 숫자 2는 시안에 적힌 그대로다.
// 「지금 시작하기」 모양: public/landing.html 의 .btn + .btn-primary + .nav .btn
// (배경 #a61e5c, 흰 글자, 13px, 굵게, 최소 높이 36px, 좌우 여백 16px, 모서리 999px,
//  테두리 1.5px #a61e5c, 그림자 0 8px 24px -10px rgba(166,30,92,.55)).
// 가로 900px 미만에서는 랜딩이 .nav-cta 를 숨기므로 이 버튼도 숨긴다.

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...stroke}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...stroke}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconPerson() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...stroke}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </svg>
  );
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...stroke}>
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

const iconBase =
  "relative inline-grid h-[38px] w-[38px] place-items-center rounded-full border-[1.5px] border-[#a61e5c] p-0";
const iconOutline = `${iconBase} bg-white text-[#a61e5c]`;
const iconFill = `${iconBase} bg-[#a61e5c] text-white`;

export function TopNav() {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const storyOn = pathname.startsWith("/dev-preview/stories");
  const kingdomOn = pathname.startsWith("/dev-preview/kingdom");

  const desktopLink = (on: boolean) =>
    `rounded-[10px] px-2 py-[7px] no-underline hover:text-[#861349] ${on ? "font-bold text-[#a61e5c]" : "text-[#574a50]"}`;
  const mobileLink = (on: boolean) =>
    `border-b border-[#e8dfe3] px-1 py-[14px] text-[16px] no-underline hover:text-[#861349] ${on ? "font-bold text-[#a61e5c]" : "text-[#2a2025]"}`;

  return (
    <header className="sticky top-0 z-30 border-b-0 bg-[#faf7f8]">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-3 px-4 min-[900px]:gap-7 min-[900px]:px-20">
        <button
          type="button"
          className="-ml-2 inline-flex h-11 w-10 items-center justify-center border-0 bg-transparent p-0 text-[#2a2025] min-[900px]:hidden"
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {/* 시안은 닫기(플러스를 45도 돌림)만 그려져 있다. 열기 아이콘은 같은 플러스를 돌리지 않은 것이다. */}
          <PlusIcon className={open ? "rotate-45" : undefined} />
        </button>
        <Link
          href="/dev-preview/stories"
          className="text-[22px] font-bold text-[#a61e5c] no-underline hover:text-[#861349] min-[900px]:text-[24px] min-[900px]:tracking-[-0.02em]"
        >
          Arklings
        </Link>
        <nav className="hidden items-center gap-[6px] text-[15px] min-[900px]:flex" aria-label="주요 메뉴">
          <Link href="/dev-preview/stories" className={desktopLink(storyOn)} aria-current={storyOn ? "page" : undefined}>
            스토리
          </Link>
          <span className="px-2 py-[7px] text-[#574a50]">프로젝트</span>
          <span className="px-2 py-[7px] text-[#574a50]">스튜디오</span>
          <span className="px-2 py-[7px] text-[#574a50]">크리에이터</span>
          <span className="px-2 py-[7px] text-[#574a50]">라이브러리</span>
          <Link href="/dev-preview/kingdom" className={desktopLink(kingdomOn)} aria-current={kingdomOn ? "page" : undefined}>
            킹덤
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-[18px]">
          <div className="flex gap-2">
            <button type="button" className={iconFill} aria-label="등록하기">
              <IconPlus />
            </button>
            <button type="button" className={iconOutline} aria-label="마이페이지">
              <IconPerson />
            </button>
            <button type="button" className={iconOutline} aria-label="알림">
              <IconBell />
              <span className="absolute -top-[5px] -right-[5px] box-border h-[18px] min-w-[18px] rounded-[9px] bg-[#c83a3a] px-1 text-center text-[11px] leading-[18px] font-bold text-white">
                2
              </span>
            </button>
          </div>
          <Link
            href="/planner"
            className="hidden min-h-[36px] items-center rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-4 text-[13px] font-bold whitespace-nowrap text-white no-underline shadow-[0_8px_24px_-10px_rgba(166,30,92,0.55)] min-[900px]:inline-flex"
          >
            지금 시작하기
          </Link>
        </div>
      </div>
      {open ? (
        <nav className="mx-auto grid max-w-[1440px] px-5 pt-1 pb-4 min-[900px]:hidden" aria-label="모바일 메뉴">
          <Link href="/dev-preview/stories" className={mobileLink(storyOn)} onClick={() => setOpen(false)}>
            스토리
          </Link>
          <a href="#menu" className={mobileLink(false)} onClick={(e) => e.preventDefault()}>
            프로젝트
          </a>
          <a href="#menu" className={mobileLink(false)} onClick={(e) => e.preventDefault()}>
            스튜디오
          </a>
          <a href="#menu" className={mobileLink(false)} onClick={(e) => e.preventDefault()}>
            크리에이터
          </a>
          <a href="#menu" className={mobileLink(false)} onClick={(e) => e.preventDefault()}>
            라이브러리
          </a>
          <Link href="/dev-preview/kingdom" className={mobileLink(kingdomOn)} onClick={() => setOpen(false)}>
            킹덤
          </Link>
        </nav>
      ) : null}
    </header>
  );
}

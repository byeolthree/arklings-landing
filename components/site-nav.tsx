"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { createBrowserSupabase } from "@/lib/supabase/browser";

// 랜딩(public/landing.html)의 상단 메뉴와 같은 모양. 가운데 메뉴 글자 중 연결된 화면이 있는 것만 링크(「크리에이터」「라이브러리」), 나머지는 글자로만 둔다.
// 순서와 글자는 시안 Main.dc.html(2026-12-09)을 그대로 따른다. 「스튜디오」는 시안에 없어 뺐고, 「킹덤」은 맨 오른쪽이다.
// ＋ 드롭다운(등록할 곳)은 아래 PLUS_ITEMS를 쓴다(운영자 여부에 따라 줄과 링크가 달라진다).
const MENU: { label: string; href?: string; plain?: boolean }[] = [
  { label: "스토리", href: "/stories", plain: true },
  { label: "프로젝트", href: "/projects" },
  { label: "크리에이터", href: "/creators" },
  { label: "라이브러리", href: "/library" },
  { label: "킹덤", href: "/kingdom", plain: true },
];

// ＋ 드롭다운 줄. 스토리는 운영자만 링크(작가 쓰기 화면이 아직 없어 일반 사용자는 글자만), 프로젝트(공고 올리기)는 운영자만 보인다.
const PLUS_ITEMS: { label: string; href?: string; adminHref?: string; adminOnly?: boolean }[] = [
  { label: "스토리", adminHref: "/admin/stories" },
  { label: "프로젝트", href: "/projects/new", adminOnly: true },
  { label: "크리에이터", href: "/portfolio/new" },
  { label: "라이브러리", href: "/library#ai-q" },
  { label: "킹덤", href: "/kingdom/write" },
];

// ＋가 가는 곳: 메뉴에서 맨 위에 있는 화면. 지금은 크리에이터(/creators)다.
const PLUS_HREF = "/creators";

export type NavNotice = { id: string; text: string; when: string };

type Drop = "plus" | "person" | "bell" | null;

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...stroke}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const PersonIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...stroke}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
  </svg>
);
const BellIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...stroke}>
    <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
    <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
  </svg>
);

// 로그인하면 아이콘 셋(＋ · 사람 · 종), 아니면 ＋와 사람 둘. 종의 개수와 목록은 서버가 읽은 새 협업 신청(SiteHeader)이다.
export function SiteNav({ loggedIn, userId, newCount, unreadNotifications = 0, notices, isAdmin = false, plusHref, projectsClosed = false }: { loggedIn: boolean; userId?: string; newCount: number | null; unreadNotifications?: number; notices: NavNotice[]; isAdmin?: boolean; plusHref?: string; projectsClosed?: boolean }) {
  const [open, setOpen] = useState(false);
  const [drop, setDrop] = useState<Drop>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const isIn = loggedIn;

  // 실시간 알림: 로그인한 사람의 notifications INSERT(내 것만, 0036·RLS)를 받으면 서버가 종 개수와 목록을 다시 읽게 한다(router.refresh).
  // 로그아웃 상태에서는 구독하지 않고, 화면을 떠나거나 로그아웃하면 구독을 끈다. 연결이 안 되거나 끊겨도 메뉴는 지금처럼 동작한다(알림은 새로고침하면 보인다).
  useEffect(() => {
    if (!loggedIn || !userId) return;
    const supabase = createBrowserSupabase();
    if (!supabase) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const refreshSoon = () => {
      if (timer) clearTimeout(timer); // 알림이 몰려 와도 새로고침은 한 번만
      timer = setTimeout(() => router.refresh(), 300);
    };
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (stopped || !data.session) return;
        await supabase.realtime.setAuth(data.session.access_token); // 내 로그인으로 받아야 RLS(본인 알림만)가 적용된다
        if (stopped) return;
        channel = supabase
          .channel(`nav-notifications-${userId}`)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, refreshSoon)
          .subscribe();
      } catch {
        // 실시간만 안 될 뿐 메뉴는 그대로 쓴다
      }
    })();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [loggedIn, userId, router]);

  // 크리에이터 목록·프로필과 그 사람의 기획안 상세에 있을 때 메뉴의 「크리에이터」를 현재 위치로 보여 준다.
  const onCreators = pathname.startsWith("/creators") || pathname.startsWith("/portfolio") || pathname.startsWith("/dev-preview/creators") || pathname.startsWith("/dev-preview/portfolio/");
  const onLibrary = pathname.startsWith("/library") || pathname.startsWith("/dev-preview/library");
  const onProjects = pathname.startsWith("/projects");
  const onStories = pathname.startsWith("/stories");
  const onKingdom = pathname.startsWith("/kingdom") || pathname.startsWith("/producers");
  const isOn = (href: string) => (href === "/library" ? onLibrary : href === "/projects" ? onProjects : href === "/stories" ? onStories : href === "/kingdom" ? onKingdom : onCreators);
  const hrefOf = (href: string) => href;

  // 랜딩처럼 아래로 내리면 메뉴 아래에 옅은 선이 생긴다.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // 드롭다운은 바깥을 누르거나 Esc를 누르면 닫힌다.
  useEffect(() => {
    if (!drop) return;
    const onDown = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setDrop(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrop(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [drop]);

  const close = () => setOpen(false);
  // 마우스가 있는 화면: 아이콘에 올리면 열리고 벗어나면 닫힌다(누르면 그대로 열려 있음). 터치 화면: 누르면 열고 닫는다.
  const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toggleDrop = (d: Exclude<Drop, null>) => {
    setOpen(false);
    setDrop((cur) => (cur === d && !canHover() ? null : d));
  };
  const hv = (d: Exclude<Drop, null>) => ({
    onMouseEnter: () => {
      if (!canHover()) return;
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
      setOpen(false);
      setDrop(d);
    },
    onMouseLeave: () => {
      if (!canHover()) return;
      leaveTimer.current = setTimeout(() => setDrop((cur) => (cur === d ? null : cur)), 150);
    },
  });
  const shut = () => setDrop(null);
  // 사람·종 아이콘은 링크다. 마우스 화면에서는 누르면 드롭다운 맨 위 메뉴로 이동하고, 터치 화면에서는 누르면 드롭다운을 열고 닫는다.
  const iconClick = (e: React.MouseEvent, d: Exclude<Drop, null>) => {
    if (canHover()) {
      shut();
      return;
    }
    e.preventDefault();
    toggleDrop(d);
  };

  return (
    <header className={`lk-header${scrolled ? " scrolled" : ""}`} id="top">
      <div className="lk-wrap lk-nav" ref={navRef}>
        <button
          className="lk-burger"
          type="button"
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={open}
          aria-controls="lk-menu"
          onClick={() => {
            setDrop(null);
            setOpen((v) => !v);
          }}
        >
          <i />
          <i />
          <i />
        </button>
        <Link className="lk-logo" href="/">
          Arklings
        </Link>
        <nav className="lk-nav-links" aria-label="주요 메뉴">
          {MENU.map((m) =>
            m.href ? (
              <Link key={m.label} href={hrefOf(m.href)} aria-current={isOn(m.href) ? "page" : undefined}>
                {m.label}
              </Link>
            ) : (
              <span key={m.label}>{m.label}</span>
            ),
          )}
        </nav>

        <div className="lk-nav-right lk-icons">
          {/* ＋ : 로그인했을 때만. 마우스를 올리면 등록할 곳 드롭다운이 열리고, 누르면 내 크리에이터 상세(프로필 편집·포트폴리오 등록 버튼이 있는 화면, 프로필이 없으면 프로필 등록)로 간다. 내 것을 더하는 동작이라서다(2026-11-13) */}
          {isIn && (
            <div className="lk-ico-wrap" {...hv("plus")}>
              <Link href={plusHref ?? PLUS_HREF} className="lk-ico lk-ico-fill" aria-label="등록하기" aria-haspopup="menu" aria-expanded={drop === "plus"} onClick={(e) => iconClick(e, "plus")}>
                <PlusIcon />
              </Link>
              {drop === "plus" && (
                <div className="lk-drop" role="menu" aria-label="등록할 곳">
                  {PLUS_ITEMS.filter((m) => (!m.adminOnly || isAdmin) && !(projectsClosed && m.label === "프로젝트")).map((m) => {
                    const href = m.adminHref && isAdmin ? m.adminHref : m.href;
                    return href ? (
                      <Link key={m.label} role="menuitem" href={href} onClick={shut} aria-current={isOn(href) ? "page" : undefined}>
                        {m.label}
                      </Link>
                    ) : (
                      <span key={m.label} role="presentation">
                        {m.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 사람 : 마이페이지 메뉴(로그인) 또는 로그인·회원가입(로그아웃) */}
          <div className="lk-ico-wrap" {...hv("person")}>
            <Link href={isIn ? "/mypage" : "/login"} className="lk-ico" aria-label={isIn ? "마이페이지" : "로그인·회원가입"} aria-haspopup="menu" aria-expanded={drop === "person"} onClick={(e) => iconClick(e, "person")}>
              <PersonIcon />
            </Link>
            {drop === "person" && (
              <div className="lk-drop" role="menu">
                {isIn ? (
                  <>
                    <Link role="menuitem" href="/mypage" onClick={shut}>
                      기본 정보
                    </Link>
                    <Link role="menuitem" href="/portfolio/new?step=profile" onClick={shut}>
                      프로필 등록
                    </Link>
                    <Link role="menuitem" href="/portfolio/new" onClick={shut}>
                      포트폴리오 등록
                    </Link>
                    <Link role="menuitem" href="/mypage/collab" onClick={shut}>
                      협업 신청
                    </Link>
                    {isAdmin && (
                      <Link role="menuitem" href="/admin" onClick={shut}>
                        운영자
                      </Link>
                    )}
                    <hr />
                    <form action={signOut}>
                      <button type="submit" role="menuitem">
                        로그아웃
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <Link role="menuitem" href="/login" onClick={shut}>
                      로그인
                    </Link>
                    <Link role="menuitem" href="/signup" onClick={shut}>
                      회원가입
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 종 : 로그인했을 때만. 새 협업 신청 알림 */}
          {isIn && (
            <div className="lk-ico-wrap" {...hv("bell")}>
              <Link href="/mypage/collab" className="lk-ico" aria-label={newCount ? `알림 ${newCount}개` : "알림"} aria-haspopup="menu" aria-expanded={drop === "bell"} onClick={(e) => iconClick(e, "bell")}>
                <BellIcon />
                {newCount ? (
                  <span className="lk-badge" aria-hidden="true">
                    {newCount > 9 ? "9+" : newCount}
                  </span>
                ) : null}
              </Link>
              {drop === "bell" && (
                <div className="lk-drop lk-drop-bell" role="menu" aria-label="알림">
                  <p className="lk-drop-title">알림</p>
                  {notices.length === 0 && <p className="lk-drop-empty">새 협업 신청이 없어요.</p>}
                  <Link role="menuitem" className="lk-drop-all" href="/notifications" onClick={shut}>
                    {unreadNotifications > 0 ? `읽지 않은 알림 ${unreadNotifications}개 보기` : "알림 보기"}
                  </Link>
                  <ul>
                    {notices.map((n) => (
                      <li key={n.id}>
                        <Link role="menuitem" href={`/collab/${n.id}`} onClick={shut}>
                          <span>{n.text}</span>
                          <small>{n.when}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link role="menuitem" className="lk-drop-all" href="/collab" onClick={shut}>
                    받은 협업 신청 모두 보기
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <nav className={`lk-menu${open ? " open" : ""}`} id="lk-menu" aria-label="모바일 메뉴" aria-hidden={!open}>
        {MENU.map((m) =>
          m.href ? (
            <Link key={m.label} href={hrefOf(m.href)} onClick={close} tabIndex={open ? 0 : -1} aria-current={isOn(m.href) ? "page" : undefined}>
              {m.label}
            </Link>
          ) : (
            <span key={m.label}>{m.label}</span>
          ),
        )}
      </nav>
    </header>
  );
}

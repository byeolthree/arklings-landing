"use client";

import { readingPercent } from "@/lib/reading-progress";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { recommendWork, saveReadingProgress } from "@/app/actions/story-read";
import { Flower } from "@/components/stories/flower";
import { LockIcon } from "@/components/stories/shared";
import { LockedRow } from "@/components/stories/locked-gate";
import { NoticeDialog, type NoticeAt, type NoticeKind } from "@/components/story-kingdom/notice-popup";
import type { PassProductView } from "@/lib/passes";
import type { NextEpisode } from "@/lib/stories";
import "@/components/stories/reader.css";

type Props = {
  workId: string;
  workTitle: string;
  episodeId: string;
  no: number;
  title: string;
  authorName: string;
  dateText: string;
  paragraphs: { paragraph_no: number; body: string }[];
  locked: boolean;
  lockedKind: NoticeKind; // 잠긴 회차에서 여는 안내 팝업(W4)의 종류: 로그인 전이면 로그인 안내, 뒤면 이용권 안내
  loggedIn: boolean;
  creditTotal: number; // 이 작품이 받은 추천 크레딧(「추천」 버튼에 보이는 숫자)
  products: PassProductView[] | null;
  prevNo: number | null;
  nextEpisodes: NextEpisode[];
  canSave: boolean; // 로그인·이메일 확인을 마쳤고 읽을 수 있는 회차일 때만 읽은 위치를 저장한다
};

const PER = 5;
// 시안 Episode_bloom2.dc.html: 번호가 짝수면 청록 계열, 홀수면 파랑 계열
const epColor = (n: number) => (n % 2 === 0 ? { bg: "#e3edef", fg: "#1f5a66" } : { bg: "#e8edf3", fg: "#4a6582" });

const I = ({ d, s = 22 }: { d: string[]; s?: number }) => (
  <svg className="rd-sv" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
    {d.map((x) => (
      <path key={x} d={x} />
    ))}
  </svg>
);

export function Reader(p: Props) {
  const [pct, setPct] = useState(5);
  const [page, setPage] = useState(1);
  const [note, setNote] = useState("");
  const home = `/stories/${p.workId}`;
  const lockedAt = (no: number): NoticeAt => ({ episodeNo: no, returnTo: `${home}/read/${no}` });
  const [notice, setNotice] = useState<({ kind: NoticeKind } & NoticeAt) | null>(p.locked ? { kind: p.lockedKind, ...lockedAt(p.no) } : null);
  const [credits, setCredits] = useState(p.creditTotal);
  const [rec, setRec] = useState<"idle" | "busy" | "done">("idle");
  const art = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const seen = useRef({ max: 0, last: 0, sent: 0, secs: 0 });

  // 읽은 위치 %: 스크롤 비율로 5(맨 위) → 100(맨 아래)을 1% 단위로 정한다(글 길이를 코드에 박지 않는다)
  useEffect(() => {
    const on = () => {
      // 띠가 헤더(68px) 아래에 붙어 고정됐는지: 고정됐을 때만 바탕을 깐다
      if (bar.current) bar.current.dataset.stuck = String(bar.current.getBoundingClientRect().top <= 68.5 && window.scrollY > 0);
      setPct(readingPercent(window.scrollY, document.documentElement.scrollHeight, window.innerHeight));
      if (art.current) {
        const bottom = window.scrollY + window.innerHeight;
        const nodes = art.current.querySelectorAll<HTMLElement>("[data-pg]");
        let m = 0;
        nodes.forEach((n) => {
          if (n.getBoundingClientRect().top + window.scrollY < bottom) m = Math.max(m, Number(n.dataset.pg));
        });
        seen.current.last = m;
        seen.current.max = Math.max(seen.current.max, m);
      }
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  // 로그인한 사람만: 10초마다(바뀐 게 있을 때) + 화면을 떠날 때 읽은 위치와 읽은 시간을 저장
  useEffect(() => {
    if (!p.canSave) return;
    const flush = () => {
      const s = seen.current;
      const add = Math.min(3600, s.secs);
      if (s.max === s.sent && add === 0) return;
      s.sent = s.max;
      s.secs = 0;
      void saveReadingProgress(p.episodeId, s.max, s.last, add);
    };
    const tick = window.setInterval(() => {
      if (document.visibilityState === "visible") seen.current.secs += 1;
    }, 1000);
    const send = window.setInterval(flush, 10000);
    const hide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(send);
      document.removeEventListener("visibilitychange", hide);
      flush();
    };
  }, [p.canSave, p.episodeId]);

  const say = (text: string) => {
    setNote(text);
    window.setTimeout(() => setNote(""), 3500);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      say("주소를 복사했어요.");
    } catch {
      say("주소를 복사하지 못했어요.");
    }
  };

  // 추천: 이 자리에서 크레딧 1을 써서 추천한다. 숫자가 바로 오르고 버튼이 「추천했어요」로 바뀐다. 크레딧이 없으면 크레딧 안내 팝업을 연다.
  const recommend = async () => {
    if (rec !== "idle") return;
    if (!p.loggedIn) return setNotice({ kind: "login", title: `로그인하면 이 작품을 추천할 수 있어요.\n로그인하면 ${p.no}화로 돌아와요.`, returnTo: `${home}/read/${p.no}` });
    setRec("busy");
    const r = await recommendWork(p.workId, p.episodeId).catch(() => ({ ok: false as const, reason: "failed" as const }));
    if (r.ok) {
      setCredits((c) => c + 1);
      setRec("done");
      return;
    }
    setRec("idle");
    if (r.reason === "no_credit") return setNotice({ kind: "credit" });
    say(r.reason === "not_viewed" ? "읽을 수 있는 회차를 연 뒤에 추천할 수 있어요." : r.reason === "email_required" ? "이메일 확인을 마치면 추천할 수 있어요." : "추천하지 못했어요. 잠시 뒤에 다시 눌러 주세요.");
  };

  const pages = Math.max(1, Math.ceil(p.nextEpisodes.length / PER));
  const rows = p.nextEpisodes.slice((page - 1) * PER, page * PER);
  const first = Math.min(Math.max(1, page - 4), Math.max(1, pages - 9));
  const win = Array.from({ length: Math.min(10, pages) }, (_, i) => first + i);
  const next = p.nextEpisodes[0];

  return (
    <div className="rd">
      <Flower />
      {notice && <NoticeDialog {...notice} products={p.products} onClose={() => setNotice(null)} />}
      <section className="rd-hero">
        <div className="back">
          <div>
            <Link href={home}>
              <svg className="rd-sv" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5" />
                <path d="M11 18l-6-6 6-6" />
              </svg>
              스토리 홈
            </Link>
          </div>
        </div>
        <div className="ttl">
          <p className="no">{p.no}화</p>
          <h1 className="serif">{p.title}</h1>
          <p className="by">{[p.authorName, p.dateText].filter(Boolean).join(" · ")}</p>
        </div>
      </section>
      <div className="rd-bar" ref={bar} data-stuck="false">
        <div className="crumb">
          <Link href={home} className="serif">
            {p.workTitle}
          </Link>
          <span style={{ color: "#8a7a81" }}>·</span>
          <b style={{ color: "#a61e5c" }}>{p.no}화</b>
        </div>
        <div className="prog">
          <div className="track" role="progressbar" aria-label="읽은 위치" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="pct">읽은 위치 {pct}%</span>
        </div>
      </div>
      <div className="rd-body">
        <div className="sp" />
        <article className="rd-article" ref={art}>
          {p.locked ? (
            <div className="rd-note" style={{ padding: 0 }}>
              <b style={{ display: "flex", alignItems: "center", gap: 6, color: "#2a2025", fontSize: 16 }}>
                <LockIcon />잠긴 회차예요
              </b>
              <p style={{ margin: "8px 0 0" }}>이 회차는 아직 열리지 않았어요. 열려 있는 회차만 읽을 수 있어요.</p>
            </div>
          ) : p.paragraphs.length === 0 ? (
            <p className="rd-note" style={{ padding: 0 }}>아직 본문이 올라오지 않았어요.</p>
          ) : (
            p.paragraphs.map((x) => (
              <p key={x.paragraph_no} className="pg" data-pg={x.paragraph_no}>
                {x.body}
              </p>
            ))
          )}
        </article>
        <div className="side">
          <nav className="rd-side" aria-label="회차 메뉴">
            <Link href={home} className="it">
              <I d={["M5 12H3l9-9 9 9h-2", "M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"]} />
              스토리 홈
            </Link>
            <button type="button" className={`it${rec === "done" ? " done" : ""}`} onClick={() => void recommend()} disabled={rec !== "idle"} aria-label={rec === "done" ? `추천했어요, 추천 크레딧 ${credits}` : `추천, 추천 크레딧 ${credits}`}>
              <I d={["M7 11v9H4v-9z", "M7 11l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 6A2 2 0 0 1 17.7 21H7"]} />
              <span aria-live="polite">{rec === "busy" ? "추천 중" : rec === "done" ? "추천했어요" : "추천"}</span>
              <b>{credits}</b>
            </button>
            <button type="button" className="it" onClick={copy}>
              <I d={["M4 12l16-8-6 16-2.5-6.5z"]} />
              공유
            </button>
            {p.prevNo ? (
              <Link href={`${home}/read/${p.prevNo}`} className="it" aria-label="이전 화 보기">
                <I d={["M15 6l-6 6 6 6"]} />
                이전 화
              </Link>
            ) : (
              <span className="it" aria-disabled="true">
                <I d={["M15 6l-6 6 6 6"]} />
                이전 화
              </span>
            )}
            {next?.open ? (
              <Link href={`${home}/read/${next.episode_no}`} className="it nx" aria-label="다음 화 보기">
                <I d={["M9 6l6 6-6 6"]} />
                다음 화
              </Link>
            ) : next ? (
              <>
                <button type="button" className="it nx" aria-haspopup="dialog" aria-label={`다음 화 보기, ${next.episode_no}화부터 이용권이 필요해요`} onClick={() => setNotice({ kind: p.lockedKind, ...lockedAt(next.episode_no) })}>
                  <I d={["M9 6l6 6-6 6"]} />
                  다음 화
                </button>
                <span className="why">{next.episode_no}화부터 이용권이 필요해요</span>
              </>
            ) : (
              <span className="it nx" aria-disabled="true" title="마지막 화">
                <I d={["M9 6l6 6-6 6"]} />
                다음 화
              </span>
            )}
          </nav>
        </div>
      </div>
      <div role="status" aria-live="polite" style={{ position: "fixed", bottom: 16, left: "50%", transform: "translateX(-50%)", background: "#2a2025", color: "#fff", padding: note ? "8px 16px" : 0, borderRadius: 999, fontSize: 13, zIndex: 20 }}>
        {note}
      </div>
      <section className="rd-next" aria-label="다음 회차">
        <h2>다음 회차</h2>
        {rows.length === 0 ? (
          <p style={{ margin: "8px 0 0" }}>마지막 화예요. 새 회차가 올라오면 여기에 보여요.</p>
        ) : (
          <ul>
            {rows.map((e) => {
              const c = epColor(e.episode_no);
              const inner = (
                <>
                  <span className="badge" style={{ background: c.bg, color: c.fg }}>
                    {e.episode_no}화
                  </span>
                  <span className="tx">
                    <b>{e.title}</b>
                    {e.intro && <span>{e.intro}</span>}
                  </span>
                  <span className="st">{e.access === "free" ? "무료" : e.open ? "열림" : (<><LockIcon />잠긴 회차</>)}</span>
                </>
              );
              return (
                <li key={e.episode_no}>
                  {e.open ? (
                    <Link href={`${home}/read/${e.episode_no}`} className="row">
                      {inner}
                    </Link>
                  ) : (
                    <LockedRow kind={p.lockedKind} products={p.products} {...lockedAt(e.episode_no)}>
                      {inner}
                    </LockedRow>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <nav className="rd-pager" aria-label="회차 페이지">
            <button type="button" onClick={() => setPage(1)} aria-label="맨 처음 페이지">« 처음</button>
            {win.map((n) => (
              <button key={n} type="button" onClick={() => setPage(n)} aria-label={`${n}페이지`} aria-current={n === page ? "page" : undefined}>
                {n}
              </button>
            ))}
            <button type="button" onClick={() => setPage(pages)} aria-label="맨 마지막 페이지">마지막 »</button>
          </nav>
        )}
      </section>
    </div>
  );
}

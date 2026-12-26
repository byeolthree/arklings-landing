"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { PassProductView } from "@/lib/passes";

export type NoticeKind = "login" | "ticket" | "credit";

const COPY: Record<NoticeKind, string> = {
  login: "로그인하여 이어서 보기",
  ticket: "이용권으로 2화를 이어서 볼 수 있어요.",
  credit: "크레딧을 모두 소진했어요.\n크레딧이 들어오면 또 추천할 수 있어요.",
};

const LABEL: Record<NoticeKind, string> = {
  login: "로그인 안내 (로그인 전, 잠긴 회차를 누름)",
  ticket: "이용권 안내 (로그인 뒤, 이용권 없음)",
  credit: "크레딧 안내 (남은 크레딧 없이 추천)",
};

const btnG =
  "inline-flex min-h-11 min-w-[96px] cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#1f5a66] bg-transparent px-5 text-[14px] font-bold text-[#1f5a66]";
const btnP =
  "inline-flex min-h-11 min-w-[120px] cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white no-underline shadow-[0_8px_24px_-10px_rgba(166,30,92,0.55)]";

// products: 이용권 안내에서만 쓴다. undefined면 상품 줄을 그리지 않고(시안 배치), 빈 배열·null이면 「준비 중」.
// episodeNo·returnTo: 어느 회차에서 열렸는지. 글에 그 회차 번호를 쓰고, 로그인하면 그 회차로 돌아온다. 추천에서 열린 로그인 안내는 title로 글을 바꾼다.
export type NoticeAt = { episodeNo?: number; returnTo?: string; title?: string };

function noticeText(kind: NoticeKind, { episodeNo, title }: NoticeAt): string {
  if (title) return title;
  if (episodeNo === undefined) return COPY[kind];
  if (kind === "login") return `${COPY.login}\n로그인하면 ${episodeNo}화로 돌아가요.`;
  if (kind === "ticket") return `이용권으로 ${episodeNo}화를 이어서 볼 수 있어요.`;
  return COPY[kind];
}

export function NoticeCard({ kind, onDismiss, products, ...at }: { kind: NoticeKind; onDismiss?: () => void; products?: PassProductView[] | null } & NoticeAt) {
  const dismiss = onDismiss ?? (() => undefined);
  const showProducts = kind === "ticket" && products !== undefined;
  const none = !products || products.length === 0;
  return (
    <div
      role="dialog"
      aria-modal={onDismiss ? true : undefined}
      aria-label={LABEL[kind]}
      className="box-border w-[320px] rounded-[18px] bg-white px-6 pt-8 pb-6 text-center shadow-[0_30px_60px_-30px_rgba(42,32,37,0.5)]"
    >
      <p className={`${showProducts ? "mb-4" : "mb-6"} text-[15px] leading-[1.7] whitespace-pre-line text-[#2a2025]`}>{noticeText(kind, at)}</p>
      {showProducts && (
        <div className="mb-6 text-[13px] leading-[1.6] text-[#574a50]">
          <p>이용권 판매를 준비하고 있어요. 지금은 살 수 없어요.</p>
          {!none && (
            <ul className="m-0 mt-2 grid list-none gap-1 p-0">
              {products!.map((p) => (
                <li key={p.id}>
                  <b className="text-[#2a2025]">{p.name}</b> · {p.priceText} · {p.periodText}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="flex justify-center gap-2">
        {kind === "credit" ? (
          <button type="button" onClick={dismiss} className={btnP}>
            확인
          </button>
        ) : (
          <>
            <button type="button" onClick={dismiss} className={btnG}>
              닫기
            </button>
            {/* text-white!: 회차 화면의 링크 색 규칙(.rd a)이 흰 글자를 덮어 글자가 안 보이던 것을 막는다 */}
            {kind === "login" ? (
              <Link href={at.returnTo ? `/login?next=${encodeURIComponent(at.returnTo)}` : "/login"} className={`${btnP} text-white!`}>
                로그인
              </Link>
            ) : (
              // 구매 화면이 아직 없다. 결제가 열리면 이 자리를 구매 화면으로 가는 버튼으로 바꾼다.
              <button type="button" className={`${btnP} disabled:cursor-not-allowed disabled:opacity-50`} disabled>
                준비 중
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function NoticeDialog({ kind, onClose, products, ...at }: { kind: NoticeKind; onClose: () => void; products?: PassProductView[] | null } & NoticeAt) {
  const closeRef = useRef(onClose);
  const returnTo = useRef<HTMLElement | null>(null);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    const panel = document.getElementById("notice-dialog");
    const first = panel?.querySelector("button");
    if (first instanceof HTMLElement) first.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      document.removeEventListener("keydown", onKey);
      returnTo.current?.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[rgba(42,32,37,0.45)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeRef.current();
      }}
    >
      <div id="notice-dialog">
        <NoticeCard kind={kind} products={products} {...at} onDismiss={() => closeRef.current()} />
      </div>
    </div>
  );
}

function Specimen({ kind }: { kind: NoticeKind }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-[#1f5a66]">{LABEL[kind]}</p>
      <div className="grid h-[420px] w-full max-w-[380px] place-items-center rounded-[22px] bg-[rgba(42,32,37,0.45)] min-[900px]:w-[380px]">
        <NoticeCard kind={kind} />
      </div>
    </div>
  );
}

export function PopupSheet() {
  return (
    <div className="min-h-[670px] bg-[#faf7f8] px-4 py-8 text-[14px] leading-[1.6] break-keep text-[#574a50] min-[900px]:px-16 min-[900px]:py-14">
      <div className="flex flex-col gap-7">
        <div>
          <h1 className="relative -top-[3px] m-0 text-[28px] font-bold text-[#2a2025]">안내 팝업</h1>
          <p className="mt-2 text-[15px]">
            웹의 다른 안내와 같은 가운데 팝업입니다. 글은 가운데 정렬, 버튼은 아래 가운데에 둡니다. 버튼이 둘이면 닫기는 왼쪽, 주색 버튼은 오른쪽입니다.
          </p>
        </div>
        <div className="flex flex-col items-center gap-7 min-[900px]:flex-row min-[900px]:items-start min-[900px]:gap-12">
          <Specimen kind="login" />
          <Specimen kind="ticket" />
          <Specimen kind="credit" />
        </div>
      </div>
    </div>
  );
}

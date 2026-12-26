"use client";

import { useEffect, useRef } from "react";

// 버튼을 누른 사람이 결과를 바로 알아보게 하는 공통 도구(화면마다 다르게 만들지 않는다).
// ① 누른 버튼의 글자를 「…하는 중」으로 ② 바뀐 자리로 화면을 옮겨 잠깐 테두리 표시 ③ 틀린 칸 아래에 이유 적기

const STEM: [RegExp, string][] = [
  [/(올리|보내|숨기|지우|바꾸|거두|고치|옮기|알리|가져오|각색하|저장하|기록하|공개하|신청하|유지하|시험하|연결하|표시하)기$/, "$1는 중"],
  [/되돌리기$/, "되돌리는 중"], [/만들기$/, "만드는 중"], [/열기$/, "여는 중"], [/닫기$/, "닫는 중"], [/잇기$/, "잇는 중"], [/적기$/, "적는 중"], [/끊기$/, "끊는 중"], [/더하기$/, "더하는 중"], [/([가-힣]+하)기$/, "$1는 중"],
  [/(저장|등록|발송)$/, "$1 중"],
];
// 버튼 글자를 「하는 중」으로 바꾼 말. 바꿀 말을 모르면 「처리하는 중」
export function busyLabel(text: string): string {
  const t = text.trim();
  for (const [re, to] of STEM) if (re.test(t)) return t.replace(re, to);
  return "처리하는 중";
}

// 바뀐 자리를 화면 가운데로 옮기고 잠깐 테두리로 알려 준다
export function flash(el: Element | null | undefined, { scroll = true }: { scroll?: boolean } = {}) {
  if (!(el instanceof HTMLElement)) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (scroll) el.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  const on = "0 0 0 3px #d89a24";
  el.animate([{ boxShadow: on, offset: 0 }, { boxShadow: on, offset: 0.85 }, { boxShadow: "0 0 0 3px transparent", offset: 1 }], { duration: 3500 });
}

// 서버가 그린 줄에 넣으면, 화면이 열릴 때 바로 바깥 상자를 표시한다
export function FlashParent({ scroll = true }: { scroll?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => flash(ref.current?.parentElement, { scroll }), 60);
    return () => window.clearTimeout(t);
  }, [scroll]);
  return <span ref={ref} hidden />;
}

// 틀린 칸마다 이유를 칸 바로 아래에 적고 첫 번째 칸으로 화면을 옮긴다. 돌려받은 함수를 부르면 적은 것을 지운다
export function showFieldErrors(form: HTMLFormElement, errors: Record<string, string>): { left: string[]; clear: () => void } {
  const undo: (() => void)[] = [];
  const left: string[] = [];
  let first: HTMLElement | null = null;
  for (const [name, text] of Object.entries(errors)) {
    const found = Array.from(form.elements).find((x) => (x as HTMLInputElement).name === name && (x as HTMLInputElement).type !== "hidden") as HTMLInputElement | undefined;
    if (!found) { left.push(text); continue; }
    // 가로로 나란히 놓인 칸이면 그 줄 아래에 적는다
    let at: HTMLElement = found;
    while (at.parentElement && at.parentElement !== form && (at.parentElement.tagName === "LABEL" || getComputedStyle(at.parentElement).display === "flex" && getComputedStyle(at.parentElement).flexDirection.startsWith("row")) && at.parentElement.tagName !== "FIELDSET") at = at.parentElement;
    const p = document.createElement("p");
    p.setAttribute("role", "alert");
    p.id = `err-${name}-${Math.random().toString(36).slice(2, 7)}`;
    p.textContent = text;
    p.style.cssText = "margin:8px 0 0;font-size:13px;font-weight:700;line-height:1.5;color:#c83a3a;flex-basis:100%";
    const was = found.style.borderColor;
    found.style.borderColor = "#c83a3a";
    found.setAttribute("aria-invalid", "true");
    found.setAttribute("aria-describedby", p.id);
    at.after(p);
    const clear = () => { p.remove(); found.style.borderColor = was; found.removeAttribute("aria-invalid"); found.removeAttribute("aria-describedby"); found.removeEventListener("input", clear); };
    found.addEventListener("input", clear);
    undo.push(clear);
    if (!first) first = found;
  }
  if (first) {
    for (let d = first.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    first.focus({ preventScroll: true });
    first.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }
  return { left, clear: () => undo.forEach((f) => f()) };
}

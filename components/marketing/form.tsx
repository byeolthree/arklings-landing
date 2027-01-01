"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { busyLabel, showFieldErrors } from "@/components/feedback";

type State = { ok?: boolean; message?: string; errors?: Record<string, string> };
type Act<S extends State> = (prev: S, fd: FormData) => Promise<S>;

// 서버 동작을 부르는 폼. 저장에 실패해도 적던 글이 지워지지 않는다(React의 폼 자동 비우기를 쓰지 않는다).
// 버튼을 여러 개 두고 name="do"로 구분할 수 있다. 처리 중에는 모든 칸을 잠근다.
// 누른 버튼은 바로 「…하는 중」으로 바뀌고, 결과 문구는 누른 버튼 옆(그 줄 바로 아래)에 나온다. 칸이 틀렸으면(errors) 그 칸으로 옮겨 가 이유를 적는다.
// 버튼의 「하는 중」 말을 직접 정하려면 data-ing을 단다.
// 되묻기는 화면 안에서 한다. 브라우저 확인 창(window.confirm)은 앱 안 브라우저나 창을 막아 둔 크롬에서 뜨지 않고 바로 취소돼, 버튼을 눌러도 아무 일도 일어나지 않는다.
export function MkForm<S extends State>({ action, children, className, hidden, confirmText, busyText, onDone }: { action: Act<S>; children: React.ReactNode; className?: string; hidden?: Record<string, string>; confirmText?: Record<string, string>; busyText?: string; onDone?: (s: S) => void }) {
  const [s, act, pending] = useActionState(async (prev: State, fd: FormData): Promise<State> => {
    try {
      return await (action as unknown as Act<State>)(prev, fd);
    } catch (e) {
      unstable_rethrow(e); // 다른 화면으로 옮겨 가라는 신호는 그대로 넘긴다
      return { message: "아클링스에서 답을 받지 못했어요. 화면을 새로 열어 됐는지 확인한 뒤 다시 눌러 주세요." };
    }
  }, {} as State);
  const [ask, setAsk] = useState<{ text: string; label: string; btn: HTMLButtonElement | null } | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null); // 결과를 보여 줄 자리(누른 버튼 줄의 바로 아래)
  const by = useRef<HTMLElement | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const fix = useRef<(() => void) | null>(null);
  const run = (fd: FormData) => {
    fix.current?.();
    fix.current = null;
    startTransition(() => act(fd));
  };
  const place = (btn: HTMLElement | null) => {
    by.current = btn;
    if (!btn || !form.current) return;
    let at: HTMLElement = btn;
    while (at.parentElement && at.parentElement.tagName !== "FIELDSET" && at.parentElement !== form.current) {
      const st = getComputedStyle(at.parentElement);
      if (st.display !== "flex" || !st.flexDirection.startsWith("row")) break;
      at = at.parentElement;
    }
    const box = at.parentElement?.tagName === "FIELDSET" ? getComputedStyle(at.parentElement) : null;
    if (!at.parentElement || at.parentElement === form.current || (box && (box.display === "grid" || (box.display === "flex" && box.flexDirection.startsWith("row"))))) { slot?.remove(); setSlot(null); return; }
    const host = slot ?? document.createElement("div");
    at.after(host);
    setSlot(host);
  };
  useLayoutEffect(() => {
    const b = by.current;
    if (!b || !pending) return;
    b.dataset.busy = b.dataset.ing ?? busyLabel(b.textContent ?? "");
    return () => { delete b.dataset.busy; };
  }, [pending]);
  // 누른 버튼이 사라진 뒤에도 결과는 남아 있어야 한다. 그때는 폼 아래 자리로 돌아온다
  useEffect(() => {
    if (!slot) return;
    const t = window.setTimeout(() => { if (!slot.isConnected) setSlot(null); });
    return () => window.clearTimeout(t);
  }, [slot, s, children]);
  useEffect(() => () => slot?.remove(), [slot]);
  const told = useRef(s);
  useEffect(() => {
    if (told.current === s) return;
    told.current = s;
    onDone?.(s as S);
    if (s.errors) window.setTimeout(() => { if (form.current) fix.current = showFieldErrors(form.current, s.errors!).clear; }, 60);
  }, [s, onDone]);
  const below = (
    <>
      {ask && (
        <div className="warn" role="group" aria-label="한 번 더 확인" style={{ marginTop: 12 }} ref={(el) => el?.scrollIntoView({ block: "nearest" })}>
          <p style={{ overflowWrap: "anywhere" }}>{ask.text}</p>
          <div className="f w" style={{ gap: 8, marginTop: 12 }}>
            <button type="button" className="btnp" onClick={() => { setAsk(null); if (form.current) run(new FormData(form.current, ask.btn)); }}>{ask.label}</button>
            <button type="button" className="btnq" autoFocus onClick={() => setAsk(null)}>취소</button>
          </div>
        </div>
      )}
      <p role="status" aria-live="polite" className={`sm ${s.ok ? "ok" : "err"}`} style={(s.message && !ask) || (pending && busyText) ? { padding: "10px 0 0" } : undefined}>{pending ? <span style={{ color: "var(--body)" }}>{busyText ?? <span className="sr-only">처리하고 있어요</span>}</span> : ask ? null : s.message}</p>
    </>
  );
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const btn = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const fd = new FormData(e.currentTarget, btn);
        place(btn);
        const text = confirmText?.[btn?.value || "default"];
        if (text) setAsk({ text, label: btn?.textContent?.trim() || "계속하기", btn });
        else run(fd);
      }}
    >
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <fieldset disabled={pending} className={className} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>{children}</fieldset>
      {slot ? createPortal(below, slot) : below}
    </form>
  );
}

export function CopyButton({ text, html, label, className = "btnq", style }: { text: string; html?: string; label: string; className?: string; style?: React.CSSProperties }) {
  const [state, set] = useState<"" | "ok" | "no">("");
  const copy = async () => {
    try {
      if (html && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
      } else await navigator.clipboard.writeText(text);
      set("ok");
    } catch {
      set("no");
    }
    window.setTimeout(() => set(""), 2500);
  };
  return <button type="button" className={className} style={style} onClick={copy}><span aria-live="polite">{state === "ok" ? "복사했어요" : state === "no" ? "복사하지 못했어요" : label}</span></button>;
}

// 고르면 바로 그 화면으로 옮겨 가는 목록
export function Picker({ label, value, options, base, param, bare, className = "k-pick" }: { label: string; value: string; options: { id: string; name: string }[]; base: string; param: string; bare?: boolean; className?: string }) {
  const router = useRouter();
  const go = (v: string) => router.push(`${base}${base.includes("?") ? "&" : "?"}${param}=${encodeURIComponent(v)}`, { scroll: false });
  if (bare) return <select className={className} aria-label={label} value={value} onChange={(e) => go(e.target.value)}>{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>;
  return (
    <label className="f ac w" style={{ gap: 10 }}>
      <span className="k">{label}</span>
      <select className="in" style={{ width: "auto", maxWidth: "100%", minWidth: 180, minHeight: 44, background: "#fff", borderRadius: 999 }} value={value} onChange={(e) => router.push(`${base}${base.includes("?") ? "&" : "?"}${param}=${encodeURIComponent(e.target.value)}`)}>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  );
}

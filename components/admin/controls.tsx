"use client";

import { startTransition, useActionState, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { unstable_rethrow } from "next/navigation";
import { busyLabel, flash, showFieldErrors } from "@/components/feedback";
import type { AdminState } from "@/lib/admin/gate";
import { btn, btn2, btnDanger, btnSmall } from "./ui";

type Act = (prev: AdminState, fd: FormData) => Promise<AdminState>;

// 결과 문구는 화면에 하나만 남긴다. 장르를 더한 뒤 지웠을 때 「더했어요」가 계속 보이지 않게, 가장 나중에 누른 것의 문구만 보여 준다.
let turn = 0;
const watchers = new Set<() => void>();
const takeTurn = () => { turn += 1; watchers.forEach((f) => f()); return turn; };
const watch = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
export function useTurn() {
  const now = useSyncExternalStore(watch, () => turn, () => 0);
  const [mine, setMine] = useState(-1);
  const take = useCallback(() => setMine(takeTurn()), []);
  return { mine: now === mine, take };
}

const LOST: AdminState = { message: "아클링스에서 답을 받지 못했어요. 화면을 새로 열어 됐는지 확인한 뒤 다시 눌러 주세요." };
const safe = (action: Act): Act => async (p, fd) => {
  try {
    return await action(p, fd);
  } catch (e) {
    unstable_rethrow(e);
    return LOST;
  }
};

// 서버 동작을 부르는 폼. 누르면 버튼이 「…하는 중」이 되고, 결과는 버튼 옆에 나온다. 틀린 칸이 있으면 그 칸 아래에 이유를 적고, 적던 값은 그대로 둔다.
// askIf: 보내기 전에 칸을 보고 한 번 더 물어볼 말(없으면 null). onDone: 끝난 뒤 부를 함수.
export function AdminForm({ action, children, submit = "저장", className = "grid gap-4", confirmText, askIf, onDone, after }: { action: Act; children: React.ReactNode; submit?: string; className?: string; confirmText?: string; askIf?: (fd: FormData) => string | null; onDone?: (s: AdminState) => void; after?: React.ReactNode }) {
  const [s, act, pending] = useActionState(safe(action), {} as AdminState);
  const [ask, setAsk] = useState<string | null>(null);
  const { mine, take } = useTurn();
  const form = useRef<HTMLFormElement>(null);
  const told = useRef(s);
  const clear = useRef<(() => void) | null>(null);
  const run = () => {
    if (!form.current) return;
    const fd = new FormData(form.current);
    clear.current?.();
    clear.current = null;
    setAsk(null);
    take();
    startTransition(() => act(fd));
  };
  useEffect(() => {
    if (told.current === s) return;
    told.current = s;
    onDone?.(s);
    if (s.ok) form.current?.reset(); // 저장이 끝났을 때만 비운다(고치는 칸은 저장한 값으로 돌아온다)
    else if (s.errors && form.current) clear.current = showFieldErrors(form.current, s.errors).clear;
  }, [s, onDone]);
  return (
    <form
      ref={form}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const q = confirmText ?? askIf?.(new FormData(e.currentTarget)) ?? null;
        if (q) setAsk(q);
        else run();
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        {ask ? (
          <div role="group" aria-label="한 번 더 확인" className="w-full rounded-xl bg-[#fbf1de] px-4 py-3 text-[14px] text-title">
            <p>{ask}</p>
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={btn} onClick={run}>{submit}</button><button type="button" autoFocus className={btn2} onClick={() => setAsk(null)}>취소</button></div>
          </div>
        ) : <button type="submit" disabled={pending} className={btn}>{pending ? busyLabel(submit) : submit}</button>}
        {!pending && !ask && mine && s.message && <span role={s.ok ? "status" : "alert"} className={`text-[13px] font-bold ${s.ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>{s.message}</span>}
        {!pending && !ask && mine && s.ok && after}
      </div>
    </form>
  );
}

// 줄 안의 작은 버튼 하나(숨기기·보이기·삭제·게시 켜기 등). hidden은 같이 보낼 값. confirmText가 있으면 한 번 더 묻는다.
export function ActionButton({ action, hidden, label, danger, confirmText, disabled, title }: { action: Act; hidden: Record<string, string>; label: string; danger?: boolean; confirmText?: string; disabled?: boolean; title?: string }) {
  const [s, act, pending] = useActionState(safe(action), {} as AdminState);
  const { mine, take } = useTurn();
  return (
    <form action={act} onSubmit={(e) => { if (confirmText && !confirm(confirmText)) e.preventDefault(); else take(); }} className="inline-block">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" disabled={pending || disabled} title={title} className={danger ? btnDanger : btnSmall}>{pending ? (label === "삭제" ? "지우는 중" : label === "게시" ? "게시하는 중" : label === "켜기" || label === "다시 켜기" ? "켜는 중" : label === "끄기" ? "끄는 중" : busyLabel(label)) : label}</button>
      {!pending && mine && s.message && <p role={s.ok ? "status" : "alert"} className={`mt-1 max-w-[220px] text-[12px] font-bold leading-4 ${s.ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>{s.message}</p>}
    </form>
  );
}

// 더하고 지우는 줄 목록. 새로 생긴 줄로 화면을 옮겨 표시하고, 지운 줄은 있던 자리에 무엇을 지웠는지 남긴다.
// gone: 지웠을 때의 말. added: 새 줄 위에 붙일 말(jump가 false면 화면은 옮기지 않는다).
export function LiveRows({ rows, gone, added, jump = true, className, label }: { rows: { id: string; name: string; node: React.ReactNode }[]; gone: string; added?: string; jump?: boolean; className?: string; label?: string }) {
  const [prev, setPrev] = useState(rows);
  const [lost, setLost] = useState<{ name: string; before: string | null } | null>(null); // before = 바로 뒤에 있던 줄(없으면 맨 끝)
  const [fresh, setFresh] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  if (prev !== rows) {
    const now = new Set(rows.map((r) => r.id));
    const was = new Set(prev.map((r) => r.id));
    const at = prev.findIndex((r) => !now.has(r.id));
    const more = rows.find((r) => !was.has(r.id));
    if (at >= 0) { setLost({ name: prev[at].name, before: prev.slice(at + 1).find((r) => now.has(r.id))?.id ?? null }); setFresh(null); }
    else if (more) { setFresh(more.id); setLost(null); }
    else setFresh(null); // 줄을 고치거나 숨기면 「방금 더했어요」 표시는 거둔다
    setPrev(rows);
  }
  useEffect(() => {
    if (fresh && jump) flash(list.current?.querySelector(`[data-row="${fresh}"]`));
  }, [fresh, jump]);
  const note = lost && <li role="status" className="flex flex-wrap items-center gap-2 bg-[#e3edef] px-4 py-3 text-[14px] text-title"><b>{gone}</b><span>「{lost.name}」</span><button type="button" className="ml-auto min-h-9 px-2 text-[13px] text-body underline" onClick={() => setLost(null)}>닫기</button></li>;
  return (
    <ul ref={list} className={className} aria-label={label}>
      {rows.flatMap((r) => [
        lost?.before === r.id ? <FragmentRow key="gone">{note}</FragmentRow> : null,
        <li key={r.id} data-row={r.id} className="rounded-lg">
          {fresh === r.id && added && <p role="status" className="px-1 pt-3 text-[13px] font-bold text-[#16794b]">{added}</p>}
          {r.node}
        </li>,
      ])}
      {lost && lost.before === null && note}
    </ul>
  );
}
const FragmentRow = ({ children }: { children: React.ReactNode }) => <>{children}</>;

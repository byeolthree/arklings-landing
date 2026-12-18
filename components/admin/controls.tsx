"use client";

import { useActionState } from "react";
import type { AdminState } from "@/lib/admin/gate";
import { btn, btnDanger, btnSmall } from "./ui";

type Act = (prev: AdminState, fd: FormData) => Promise<AdminState>;

// 서버 동작을 부르는 폼. 저장 중 버튼 잠금, 결과 안내(성공·오류)를 보여 준다.
export function AdminForm({ action, children, submit = "저장", className = "grid gap-4", confirmText }: { action: Act; children: React.ReactNode; submit?: string; className?: string; confirmText?: string }) {
  const [s, act, pending] = useActionState(action, {} as AdminState);
  return (
    <form action={act} className={className} onSubmit={(e) => { if (confirmText && !confirm(confirmText)) e.preventDefault(); }}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={btn}>{pending ? "처리 중…" : submit}</button>
        {s.message && <span role={s.ok ? "status" : "alert"} className={`text-[13px] ${s.ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>{s.message}</span>}
      </div>
    </form>
  );
}

// 줄 안의 작은 버튼 하나(숨기기·보이기·삭제·게시 켜기 등). hidden은 같이 보낼 값. confirmText가 있으면 한 번 더 묻는다.
export function ActionButton({ action, hidden, label, danger, confirmText, disabled, title }: { action: Act; hidden: Record<string, string>; label: string; danger?: boolean; confirmText?: string; disabled?: boolean; title?: string }) {
  const [s, act, pending] = useActionState(action, {} as AdminState);
  return (
    <form action={act} onSubmit={(e) => { if (confirmText && !confirm(confirmText)) e.preventDefault(); }} className="inline-block">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" disabled={pending || disabled} title={title} className={danger ? btnDanger : btnSmall}>{pending ? "…" : label}</button>
      {s.message && !s.ok && <p role="alert" className="mt-1 max-w-[220px] text-[11px] leading-4 text-[#c83a3a]">{s.message}</p>}
    </form>
  );
}

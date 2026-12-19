"use client";

import { useActionState } from "react";
import { saveShareReward } from "@/app/actions/admin-settings";
import type { AdminState } from "@/lib/admin/gate";
import { area, btn, input, label } from "./ui";

// A7 화면의 칸 묶음(서버 화면에서 AdminForm 안에 넣어 쓴다). 칸 이름은 docs/screen-contract.md 「A7」 줄과 같다.
export type ProductRow = { id: string; name: string; price_won: number; duration_days: number | null; credits: number; sort_order: number; is_published: boolean };
export type FaqRow = { id: string; question: string; answer: string; sort_order: number; is_published: boolean };

export function ProductFields({ p, idp }: { p?: ProductRow; idp: string }) {
  return (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2"><label className={label} htmlFor={`${idp}-n`}>이름 (1~40자)</label><input id={`${idp}-n`} name="name" maxLength={40} required defaultValue={p?.name ?? ""} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-p`}>가격 (원)</label><input id={`${idp}-p`} name="price_won" inputMode="numeric" required defaultValue={p?.price_won ?? ""} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-d`}>이용 기간 (일, 비우면 제한 없음)</label><input id={`${idp}-d`} name="duration_days" inputMode="numeric" defaultValue={p?.duration_days ?? ""} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-c`}>받는 크레딧</label><input id={`${idp}-c`} name="credits" inputMode="numeric" defaultValue={p?.credits ?? 0} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-o`}>순서</label><input id={`${idp}-o`} name="sort_order" type="number" min={0} max={9999} defaultValue={p?.sort_order ?? 0} className={input} /></div>
      </div>
    </>
  );
}

export function FaqFields({ f, idp }: { f?: FaqRow; idp: string }) {
  return (
    <>
      {f && <input type="hidden" name="id" value={f.id} />}
      <div><label className={label} htmlFor={`${idp}-q`}>질문 (1~200자)</label><input id={`${idp}-q`} name="question" maxLength={200} required defaultValue={f?.question ?? ""} className={input} /></div>
      <div><label className={label} htmlFor={`${idp}-a`}>답 (1~3000자)</label><textarea id={`${idp}-a`} name="answer" rows={3} maxLength={3000} required defaultValue={f?.answer ?? ""} className={area} /></div>
      <div className="w-28"><label className={label} htmlFor={`${idp}-o`}>순서</label><input id={`${idp}-o`} name="sort_order" type="number" min={0} max={9999} defaultValue={f?.sort_order ?? 0} className={input} /></div>
    </>
  );
}

// 공유 보상 탭의 칸(칸 이름: credits, daily_cap). 오류는 칸 바로 아래에 보인다.
export function ShareRewardForm({ credits, dailyCap }: { credits: number | null; dailyCap: number | null }) {
  const [s, act, pending] = useActionState(saveShareReward, {} as AdminState);
  const e = s.errors ?? {};
  return (
    <form action={act} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="sr-c">보상 크레딧 (가입자 1명당, 0이면 지급 안 함)</label>
          <input id="sr-c" name="credits" inputMode="numeric" required defaultValue={credits ?? ""} aria-invalid={e.credits ? true : undefined} aria-describedby={e.credits ? "sr-c-e" : undefined} className={input} />
          {e.credits && <p id="sr-c-e" role="alert" className="mt-1 text-[12px] text-[#c83a3a]">{e.credits}</p>}
        </div>
        <div>
          <label className={label} htmlFor="sr-d">하루 상한 (한 회원이 하루에 보상받는 가입자 수, 비우면 제한 없음)</label>
          <input id="sr-d" name="daily_cap" inputMode="numeric" defaultValue={dailyCap ?? ""} aria-invalid={e.daily_cap ? true : undefined} aria-describedby={e.daily_cap ? "sr-d-e" : undefined} className={input} />
          {e.daily_cap && <p id="sr-d-e" role="alert" className="mt-1 text-[12px] text-[#c83a3a]">{e.daily_cap}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={btn}>{pending ? "처리 중…" : "저장"}</button>
        {s.ok && <span role="status" className="text-[13px] text-[#16794b]">저장했어요</span>}
        {!s.ok && s.message && <span role="alert" className="text-[13px] text-[#c83a3a]">{s.message}</span>}
      </div>
    </form>
  );
}

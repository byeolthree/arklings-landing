"use client";

import { useActionState, useState } from "react";
import { reviewWork } from "@/app/actions/admin-stories";
import type { ReviewWork } from "@/lib/marketing/load";
import { DAY_LABEL } from "@/lib/stories-admin";
import { storyCoverUrl } from "@/lib/story-files";
import { formatKstShort } from "@/lib/time";

const btn = "inline-flex min-h-[52px] items-center justify-center rounded-full bg-jaju px-6 text-[16px] font-bold text-white disabled:opacity-50";
const btn2 = "inline-flex min-h-[52px] items-center justify-center rounded-full border border-[#e8dfe3] bg-white px-5 text-[14px] text-body disabled:opacity-50";
const chip = "inline-flex rounded-full border border-[#e8dfe3] px-2.5 py-0.5 text-[12px]";

function One({ w }: { w: ReviewWork }) {
  const [s, act, pending] = useActionState(reviewWork, {});
  const [all, setAll] = useState(false);
  const [back, setBack] = useState(false);
  const ps = w.first?.paragraphs ?? [];
  return (
    <article className="grid overflow-hidden rounded-[22px] bg-white shadow-[0_18px_40px_-24px_rgba(42,32,37,.4),0_2px_6px_rgba(42,32,37,.05)] lg:grid-cols-[340px_minmax(0,1fr)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {w.cover_path ? <img src={storyCoverUrl(w.cover_path, "full")} alt="" className="h-60 w-full object-cover lg:h-full" /> : <div className="grid h-40 place-items-center bg-[#f5ecf0] text-[13px] text-jaju lg:h-full">표지가 없어요</div>}
      <div className="flex min-w-0 flex-col gap-5 p-6 md:p-9">
        <div>
          <p className="text-[13px]">{w.author} · {formatKstShort(w.review_requested_at!)} 신청</p>
          <h3 className="mt-1 font-serif text-[28px] font-bold leading-[1.35] text-title">{w.title}</h3>
          {w.tagline && <p className="mt-1 text-[15px] text-title">{w.tagline}</p>}
          <p className="mt-3 flex flex-wrap gap-1.5">{w.genres.map((g) => <span key={g} className={chip}>{g}</span>)}{w.serial_day && <span className={chip}>매주 {DAY_LABEL[w.serial_day]}요일</span>}</p>
        </div>
        <p className="whitespace-pre-wrap text-[15px] leading-[1.8]">{w.synopsis || "줄거리를 적지 않았어요."}</p>
        {w.first && (
          <div className="rounded-[18px] bg-[#faf7f8] px-6 py-5">
            <p className="text-[12px] font-bold text-teal">{w.first.no}화 {w.first.title}</p>
            <div className={`mt-2 text-[15px] leading-[1.9] text-title ${all ? "max-h-[480px] overflow-auto" : ""}`}>{(all ? ps : ps.slice(0, 2)).map((p, i) => <p key={i} className="mb-3 whitespace-pre-wrap">{p}</p>)}</div>
            {ps.length > 2 && <button type="button" onClick={() => setAll(!all)} className="min-h-11 text-[13px] font-bold text-teal">{all ? "접기" : `${w.first.no}화 모두 읽기`}</button>}
          </div>
        )}
        <form action={act} className="mt-auto grid gap-3">
          <input type="hidden" name="id" value={w.id} />
          {back && <label className="grid gap-1 text-[12px] font-bold text-teal">돌려보내는 이유<textarea name="note" rows={3} maxLength={500} className="rounded-[14px] border border-[#e8dfe3] bg-[#faf7f8] px-4 py-3 text-[15px] font-normal text-title" placeholder="무엇을 고치면 좋을지 적어 주세요" /></label>}
          <div className="flex flex-wrap gap-2.5">
            {back ? <><button name="do" value="return" disabled={pending} className={btn}>이유 보내기</button><button type="button" onClick={() => setBack(false)} className={btn2}>그만두기</button></> : <><button name="do" value="open" disabled={pending} className={`${btn} flex-1`}>작품 열기</button><button type="button" onClick={() => setBack(true)} className={btn2}>이유를 적어 돌려보내기</button></>}
          </div>
          {s.message && <p role={s.ok ? "status" : "alert"} className={`text-[13px] ${s.ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>{s.message}</p>}
        </form>
      </div>
    </article>
  );
}

// 창작자가 처음 여는 작품. 아클링스가 하는 일은 이 확인 하나다
export function ReviewWorks({ works }: { works: ReviewWork[] }) {
  if (!works.length) return null;
  return (
    <section aria-label="새 작품 확인" className="mb-10 grid gap-5">
      <h2 className="text-[24px] font-bold text-title">새 작품이 도착했어요</h2>
      {works.map((w) => <One key={w.id} w={w} />)}
      <p className="rounded-[18px] bg-[#e3edef] px-6 py-4 text-[15px] font-bold text-teal">한 번 열면 끝이에요. 2화부터는 창작자가 바로 공개하고, 배포도 창작자가 해요.</p>
    </section>
  );
}

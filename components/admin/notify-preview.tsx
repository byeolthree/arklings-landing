"use client";

import { useEffect, useState } from "react";

// formId는 새 알림 칸을 감싼 요소의 id(첫 번째 제목·내용 칸을 읽는다).
// 「앱 알림 화면 미리보기」(시안 Notify). 새 알림 칸의 제목·내용을 치는 대로 보여 주는 화면 부품일 뿐, 저장·전송은 하지 않는다.
export function NotifyPreview({ formId }: { formId: string }) {
  const [t, setT] = useState("");
  const [b, setB] = useState("");
  useEffect(() => {
    const form = document.getElementById(formId);
    if (!form) return;
    const read = () => {
      setT((form.querySelector<HTMLInputElement>('input[name="title"]'))?.value ?? "");
      setB((form.querySelector<HTMLTextAreaElement>('textarea[name="body"]'))?.value ?? "");
    };
    read();
    form.addEventListener("input", read);
    return () => form.removeEventListener("input", read);
  }, [formId]);
  return (
    <section aria-labelledby="pv-h" className="rounded-[12px] border border-[#e8dfe3] bg-[#faf7f8] p-4">
      <h3 id="pv-h" className="mb-3 text-[14px] font-bold text-title">앱 알림 화면 미리보기</h3>
      <div className="max-w-sm rounded-[12px] bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
        <p className="mb-3 text-[16px] font-bold text-title">알림</p>
        <div className="grid gap-1 border-t border-[#e8dfe3] pt-3">
          <p className="text-[14px] font-bold text-title">{t.trim() || "제목이 여기에 보여요"}</p>
          <p className="whitespace-pre-wrap text-[13px] leading-5">{b.trim() || "내용이 여기에 보여요"}</p>
          <p className="text-[12px] text-jaju">● 안 읽음</p>
        </div>
      </div>
      <p className="mt-2 text-[12px]">입력한 글이 앱 알림 한 줄에 어떻게 보일지 미리 보는 화면이에요. 저장되지 않아요.</p>
    </section>
  );
}

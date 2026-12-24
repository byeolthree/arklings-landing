"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { finishToken, requestSignup, sendAnswer, setInterest, type SoonState } from "@/app/actions/soon";
import { sendStoryEvent } from "@/components/stories/track";
import { SOON_CONSENT_LABEL, SOON_CONSENT_TEXT } from "@/lib/marketing/consent";
import { MkForm } from "./form";

// 작품 소개 페이지에서 방문자가 누르는 부분
export function TrackSoon({ id }: { id: string }) {
  useEffect(() => sendStoryEvent({ event: "view", demandId: id }), [id]);
  return null;
}

export function Interest({ id, on, open }: { id: string; on: boolean; open: boolean }) {
  const [s, act, pending] = useActionState(setInterest, { on } as SoonState);
  if (!open) return null;
  return (
    <div style={{ textAlign: "center" }}>
      <button type="button" className={s.on ? "btnp" : "btng"} aria-pressed={!!s.on} disabled={pending} onClick={() => { const fd = new FormData(); fd.set("id", id); fd.set("on", s.on ? "0" : "1"); startTransition(() => act(fd)); }}>
        <svg className="sv" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={s.on ? { fill: "currentColor" } : undefined}><path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.6 12 20 12 20z" /></svg>
        관심 있어요
      </button>
      <p role="status" className="sm" style={{ minHeight: 22, marginTop: 8 }}>{s.message}</p>
    </div>
  );
}

export function Preview({ id, text }: { id: string; text: string }) {
  const [open, setOpen] = useState(false);
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open || !end.current) return;
    sendStoryEvent({ event: "preview_open", demandId: id });
    const o = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        sendStoryEvent({ event: "preview_done", demandId: id });
        o.disconnect();
      }
    });
    o.observe(end.current);
    return () => o.disconnect();
  }, [open, id]);
  if (!open) return <div style={{ textAlign: "center" }}><button type="button" className="btnt" onClick={() => setOpen(true)}>미리보기 보기</button></div>;
  return <section className="panel pad" aria-label="미리보기"><p className="k" style={{ marginBottom: 10 }}>미리보기</p><p className="prev">{text}</p><span ref={end} /></section>;
}

export function Signup({ id }: { id: string }) {
  return (
    <section className="panel pad" id="alarm">
      <h2 className="h2" style={{ marginBottom: 14 }}>시작하면 알려 주세요</h2>
      <MkForm action={requestSignup} hidden={{ id }} className="c">
        <label className="lb" htmlFor="s-e">이메일</label>
        <input className="in" id="s-e" name="email" type="email" autoComplete="email" required placeholder="name@example.com" />
        <div aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}><label>적지 마세요<input name="extra_note" tabIndex={-1} autoComplete="off" /></label></div>
        <label className="f" style={{ gap: 10, margin: "16px 0 6px", cursor: "pointer" }}><input type="checkbox" name="consent" required style={{ width: 22, height: 22, accentColor: "var(--jaju)", flex: "none", margin: 0 }} /><b className="t">{SOON_CONSENT_LABEL}</b></label>
        <p className="xs" style={{ marginBottom: 16 }}>{SOON_CONSENT_TEXT}</p>
        <button className="btnp">알림 신청하기</button>
      </MkForm>
    </section>
  );
}

export function Answer({ id, question, answered }: { id: string; question: string; answered: boolean }) {
  return (
    <section className="card pad">
      <MkForm action={sendAnswer} hidden={{ id }} className="c">
        <label htmlFor="s-a" className="h3 t" style={{ marginBottom: 12 }}><b>{question}</b></label>
        <textarea className="in" id="s-a" name="body" rows={3} maxLength={300} required placeholder={answered ? "이미 답을 남겼어요. 다시 보내면 새 답으로 바뀌어요" : "300자까지 적을 수 있어요"} />
        <p className="hint" style={{ marginBottom: 12 }}>이름이나 연락처는 적지 말아 주세요.</p>
        <button className="btng">답 보내기</button>
      </MkForm>
    </section>
  );
}

export function TokenForm({ token, act, label }: { token: string; act: "confirm" | "stop"; label: string }) {
  return <MkForm action={finishToken} hidden={{ t: token }}><button className="btnp" name="do" value={act}>{label}</button></MkForm>;
}

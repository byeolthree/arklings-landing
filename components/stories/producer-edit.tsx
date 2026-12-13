"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProducerProfile, type ProducerState } from "@/app/actions/producer";

type N = { id: number; name: string; c: string; t: string };

// 프로듀서 프로필 꾸미기: 닉네임·소속 나라만 저장한다(DB에 있는 칸). 한 줄 소개·SNS·아바타 캐릭터는 DB에 칸이 없어 만들지 않았다.
export function ProducerEdit({ nations, nickname, nationId, isNew }: { nations: N[]; nickname: string; nationId: number | null; isNew: boolean }) {
  const [state, act, pending] = useActionState<ProducerState, FormData>(saveProducerProfile, {});
  const [nick, setNick] = useState(nickname);
  const [nat, setNat] = useState<number | null>(nationId);
  const natName = nations.find((n) => n.id === nat)?.name;
  return (
    <form action={act} className="kw-grid">
      <aside className="kw-side" aria-label="미리보기">
        <b>{nick.trim() || "닉네임"}</b>
        <span>{natName ? `${natName} 프로듀서` : "소속 나라를 골라 주세요"}</span>
      </aside>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <section className="kw-card">
          <h2>닉네임</h2>
          <input type="text" name="nickname" value={nick} onChange={(e) => setNick(e.target.value)} minLength={2} maxLength={12} required aria-label="닉네임" placeholder="2~12자" />
          <span className="kw-count">{nick.trim().length} / 12</span>
        </section>
        <section className="kw-card">
          <h2>소속 나라</h2>
          <div className="kw-nations" role="radiogroup" aria-label="소속 나라">
            {nations.map((n) => (
              <label key={n.id} style={{ ["--c" as string]: n.c, ["--t" as string]: n.t }}>
                <input type="radio" name="nation_id" value={n.id} checked={nat === n.id} onChange={() => setNat(n.id)} required />
                {n.name}
              </label>
            ))}
          </div>
        </section>
        {state.message && <p role="alert" className="kw-err">{state.message}</p>}
        <div className="kw-actions">
          <Link href="/producers" className="cancel">취소</Link>
          <button type="submit" className="kd-btnp" disabled={pending}>{pending ? "저장 중…" : isNew ? "프로필 만들기" : "저장"}</button>
        </div>
      </div>
    </form>
  );
}

"use client";

import { useState } from "react";
import { createDemand, decideDemand, updateDemand } from "@/app/actions/studio-marketing";
import { DECISION_LABEL, DECISIONS, type DecisionKind, type Demand } from "@/lib/marketing/types";
import { MkForm } from "./form";

export function ImageDrop({ label }: { label: string }) {
  const [url, setUrl] = useState("");
  const [over, setOver] = useState("");
  return (
    <div>
      <div className="drop">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url ? <img src={url} alt="고른 그림" /> : <><svg className="sv" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M5 17l4.5-4 3 2.5L16 12l4 4" /></svg><span>{label}</span></>}
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" aria-label={label} onChange={(e) => {
          const f = e.target.files?.[0];
          if (url) URL.revokeObjectURL(url);
          if (f && f.size > 2 * 1024 * 1024) { setOver(`그림은 2MB까지 올릴 수 있어요. 지금 파일은 ${(f.size / 1048576).toFixed(1)}MB예요`); e.target.value = ""; setUrl(""); return; }
          setOver("");
          setUrl(f ? URL.createObjectURL(f) : "");
        }} />
      </div>
      <p className={`hint ${over ? "err" : ""}`} role={over ? "alert" : undefined}>{over || "JPG, PNG, WebP · 2MB까지"}</p>
    </div>
  );
}

function Fields({ d }: { d?: Demand }) {
  return (
    <>
      <div><label className="lb" htmlFor="d-p">미리보기 글 (선택)</label><textarea className="in" id="d-p" name="preview" rows={6} maxLength={5000} defaultValue={d?.preview} placeholder="첫 장면처럼 미리 보여 줄 글이 있으면 적어 주세요" /></div>
      <div className="half">
        <div><label className="lb" htmlFor="d-s">시작 예정일 (선택)</label><input className="in" id="d-s" name="starts_on" type="date" defaultValue={d?.starts_on ?? ""} /></div>
        <div><label className="lb" htmlFor="d-q">묻고 싶은 질문 하나 (선택)</label><input className="in" id="d-q" name="question" maxLength={100} defaultValue={d?.question} placeholder="방문자가 답을 남길 수 있어요" /></div>
      </div>
    </>
  );
}

export function DemandCreate() {
  return (
    <MkForm action={createDemand} className="two">
      <section className="panel pad c" style={{ gap: 20 }}>
        <div><label className="lb" htmlFor="d-t">작품 제목</label><input className="in" id="d-t" name="title" maxLength={60} required style={{ fontWeight: 700, fontSize: 18 }} placeholder="직접 정한 제목" /></div>
        <ImageDrop label="대표 그림을 고르거나 끌어다 놓으세요" />
        <div><label className="lb" htmlFor="d-i">소개 문구</label><textarea className="in" id="d-i" name="intro" rows={5} maxLength={1000} required placeholder="소개를 적어 주세요" /></div>
        <Fields />
      </section>
      <aside className="c" style={{ gap: 20 }}>
        <section className="dark pad"><label htmlFor="d-g"><b style={{ fontSize: 16 }}>몇 명이 기다리면 좋을까요?</b></label><input className="in" id="d-g" name="goal" inputMode="numeric" style={{ margin: "14px 0 10px" }} placeholder="예: 80" /><p className="xs">시작 전에 알림 신청 목표를 적어 두면 나중에 흔들리지 않아요. 모르겠으면 비워 둬도 돼요.</p></section>
        <section className="card pad"><label className="lb" htmlFor="d-d">알아볼 기간</label><select className="in" id="d-d" name="days" defaultValue="14"><option value="7">7일</option><option value="14">14일</option><option value="21">21일</option><option value="28">28일</option></select><p className="hint">기간이 지나도 페이지는 닫히지 않아요. 결과를 볼 때를 알려 드려요.</p></section>
        <button className="btnp" name="do" value="open">소개 페이지 열기</button>
        <button className="btnq" name="do" value="draft">열지 않고 저장만 하기</button>
      </aside>
    </MkForm>
  );
}

export function DemandEdit({ d, intro }: { d: Demand; intro: string }) {
  return (
    <MkForm action={updateDemand} hidden={{ id: d.id }} className="c">
      <div className="c" style={{ gap: 18 }}>
        <div><label className="lb" htmlFor="d-t">작품 제목</label><input className="in" id="d-t" name="title" maxLength={60} defaultValue={d.title} required /></div>
        <div><label className="lb" htmlFor="e-i">지금 소개 문구</label><textarea className="in" id="e-i" name="intro" rows={4} maxLength={1000} defaultValue={intro} required />{d.opened_at && <p className="hint">오탈자처럼 작은 것만 여기서 고쳐요. 소개를 새로 쓸 때는 위에서 「홍보 성격을 바꿔 시작하기」나 「바꿔서 한 번 더 알아보기」를 골라야 전과 후를 따로 셀 수 있어요.</p>}</div>
        {!d.opened_at && <ImageDrop label="대표 그림을 바꾸려면 고르세요" />}
        <Fields d={d} />
        <div className="half">
          <div><label className="lb" htmlFor="d-g">알림 신청 목표 (명)</label><input className="in" id="d-g" name="goal" inputMode="numeric" defaultValue={d.goal ?? ""} />{d.goal_first && <p className="hint">처음 적은 목표 {d.goal_first}명은 고쳐도 남아요</p>}</div>
          <div><label className="lb" htmlFor="d-d">알아볼 기간 (일)</label><input className="in" id="d-d" name="days" type="number" min={1} max={90} defaultValue={d.days} /></div>
        </div>
        <button className="btng" style={{ alignSelf: "flex-start" }}>고친 것 저장하기</button>
      </div>
    </MkForm>
  );
}

export function DecideForm({ id, intro }: { id: string; intro: string }) {
  const [pick, setPick] = useState<DecisionKind>("start");
  const change = pick === "start_new" || pick === "again";
  return (
    <MkForm action={decideDemand} hidden={{ id }} className="c">
      <div className="opts" role="radiogroup" aria-label="결정">
        {DECISIONS.map((d) => <label className="opt" key={d}><input type="radio" name="decision" value={d} checked={pick === d} onChange={() => setPick(d)} /><b className="t" style={{ fontSize: 16 }}>{DECISION_LABEL[d].title}</b><span className="sm">{DECISION_LABEL[d].desc}</span></label>)}
      </div>
      <section className="card pad c" style={{ gap: 18, marginTop: 14 }}>
        {change && (
          <>
            <div className="half">
              <div><label className="lb" htmlFor="a-n">새 소개의 이름</label><input className="in" id="a-n" name="name" maxLength={40} required placeholder="나중에 비교할 때 보여요" /></div>
              <div><label className="lb" htmlFor="a-a">누구에게 알릴까요 (선택)</label><input className="in" id="a-a" name="audience" maxLength={100} placeholder="나만 보는 메모예요" /></div>
            </div>
            <div><label className="lb" htmlFor="a-i">새 소개 문구</label><textarea className="in" id="a-i" name="intro" rows={5} maxLength={1000} required defaultValue={intro} /></div>
            <ImageDrop label="대표 그림도 바꾸려면 고르세요. 비워 두면 지금 그림을 그대로 써요" />
          </>
        )}
        <div className="half">
          <div><label className="lb" htmlFor="a-r">이유 한 줄</label><input className="in" id="a-r" name="reason" maxLength={300} placeholder="비워 둬도 돼요" /></div>
          <div><label className="lb" htmlFor="a-e">기대 한 줄</label><input className="in" id="a-e" name="expect" maxLength={300} placeholder="월간 결산에서 실제 숫자와 다시 보여 드려요" /></div>
        </div>
        <button className="btnp" style={{ alignSelf: "flex-start" }}>{DECISION_LABEL[pick].title}</button>
      </section>
    </MkForm>
  );
}

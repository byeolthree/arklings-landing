"use client";

import { useState } from "react";
import { addChange } from "@/app/actions/studio-marketing";
import { CHANNEL_LABEL, CHANNELS, METRIC_LABEL, METRIC_MEANING, METRICS, type Metric } from "@/lib/marketing/types";
import { MkForm } from "./form";

// 자주 바꾸는 것. 고르지 않고 직접 적어도 된다
const ITEMS = ["링크 문구", "게시 시각", "소개 문구", "다음 회차 연결 위치", "가입 권유 위치", "공개 간격"];

export function ChangeForm({ work, running, init }: { work: string; running: { metric: Metric; item: string }[]; init: { item: string; metric: Metric; channel: string; before: string; after: string; prev: string } }) {
  const [metric, setMetric] = useState<Metric>(init.metric);
  const [item, setItem] = useState(init.item);
  const same = running.filter((r) => r.metric === metric);
  return (
    <MkForm action={addChange} hidden={{ work_id: work, prev_id: init.prev }} className="half">
      <div><label className="lb" htmlFor="ch-i">바꿀 것</label><input className="in" id="ch-i" name="item" list="ch-items" maxLength={60} value={item} onChange={(e) => setItem(e.target.value)} placeholder="예: 다음 회차 연결 위치" required /><datalist id="ch-items">{ITEMS.map((x) => <option key={x} value={x} />)}</datalist></div>
      <div><label className="lb" htmlFor="ch-m">볼 지표</label><select className="in" id="ch-m" name="metric" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>{METRICS.map((m) => <option key={m} value={m}>{METRIC_LABEL[m]}</option>)}</select><p className="hint">{METRIC_MEANING[metric]}</p></div>
      <div><label className="lb" htmlFor="ch-c">어느 채널</label><select className="in" id="ch-c" name="channel" defaultValue={init.channel}><option value="">모든 채널</option>{CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}</select></div>
      <div><label className="lb" htmlFor="ch-d">기간</label><select className="in" id="ch-d" name="days" defaultValue="14"><option value="7">7일</option><option value="14">14일</option><option value="28">28일</option></select><p className="hint">바꾸기 전 같은 기간과 견줘요</p></div>
      <div><label className="lb" htmlFor="ch-b">바꾸기 전</label><textarea className="in" id="ch-b" name="before_text" rows={2} maxLength={300} defaultValue={init.before} placeholder="비워 둬도 돼요" /></div>
      <div><label className="lb" htmlFor="ch-a">바꾼 뒤</label><textarea className="in" id="ch-a" name="after_text" rows={2} maxLength={300} defaultValue={init.after} placeholder="비워 둬도 돼요" /></div>
      <div style={{ gridColumn: "1 / -1" }}><label className="lb" htmlFor="ch-e">기대 한 줄</label><input className="in" id="ch-e" name="expect" maxLength={200} placeholder="어떻게 달라지면 좋을지 적어요" /></div>
      {same.length > 0 && <p className="warn" style={{ gridColumn: "1 / -1" }}>{METRIC_LABEL[metric]}에 영향을 주는 조정이 이미 진행 중이에요({same.map((s) => s.item).join(", ")}). 함께 바꾸면 무엇의 영향인지 구분하기 어려워요.</p>}
      <div style={{ gridColumn: "1 / -1" }}><button className="btnp">{same.length ? "그래도 바꾸고 기록하기" : "바꾸고 기록하기"}</button></div>
    </MkForm>
  );
}

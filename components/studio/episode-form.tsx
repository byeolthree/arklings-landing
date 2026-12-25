"use client";

import Link from "next/link";
import { useState } from "react";
import { saveStudioEpisode } from "@/app/actions/studio-works";
import { MkForm } from "@/components/marketing/form";
import { splitParagraphs } from "@/lib/stories-admin";
import { CHANNEL_LABEL, CHANNELS, type Channel } from "@/lib/marketing/types";

const WHAT: Record<Channel, string> = { instagram: "글을 카드 그림으로 나눠요", threads: "이어지는 글로 나눠요", x: "짧은 글로 이어서 나눠요", youtube: "제목과 설명을 만들어요" };

// 회차 올리기. main = 올리기 버튼의 글자(작품이 승인 전이면 작품 승인까지 함께 신청한다)
export function EpisodeForm({ workId, workTitle, no, ep, admin, main, status, head, icons }: {
  workId: string; workTitle: string; no: number; ep: { id: string; title: string; access: "free" | "pass"; is_published: boolean; review_requested_at: string | null; edit: { requested_at: string | null } | null; body: string } | null; admin: boolean; main: string; status: string; head: React.ReactNode; icons: Record<Channel, React.ReactNode>;
}) {
  const [title, setTitle] = useState(ep?.title ?? "");
  const [body, setBody] = useState(ep?.body ?? "");
  const [show, setShow] = useState(false);
  const live = !!ep?.is_published;
  const waiting = !!(ep?.review_requested_at || ep?.edit?.requested_at);
  return (
    <MkForm busyText="저장하고 있어요. 채널을 골랐으면 AI가 각색하느라 1분까지 걸릴 수 있어요…" action={saveStudioEpisode} hidden={{ work_id: workId, episode_id: ep?.id ?? "" }} confirmText={{ hide: "이 회차를 비공개로 바꿀까요? 독자에게 보이지 않아요. 고치지 않으면 언제든 다시 공개할 수 있어요.", cancel: "승인 신청을 거둘까요?" + (live ? " 고친 글은 사라지고 지금 공개된 글이 그대로 남아요." : "") }}>
      <div className="f ac jb w" style={{ gap: 16, marginBottom: 24 }}>
        <div className="f ac" style={{ gap: 16, minWidth: 0 }}>{head}<div style={{ minWidth: 0 }}><h1 className="serif" style={{ fontSize: 20 }}>{workTitle}</h1><p className="sm">{no}화 · {status}</p></div></div>
        <div className="f w" style={{ gap: 10 }}>
          <button type="button" className="btnq" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "글쓰기로 돌아가기" : "독자 화면으로 보기"}</button>
          {waiting && <button className="btnq" name="do" value="cancel">신청 거두기</button>}
          {live ? <><button className="btnq" name="do" value="hide">비공개로 바꾸기</button><button className="btnp" name="do" value="draft">{admin ? "고친 것 저장하기" : "고친 글 승인 신청하기"}</button></> : <><button className="btng" name="do" value="draft">임시저장</button><button className="btnp" name="do" value="publish">{main}</button></>}
        </div>
      </div>
      {show && (
        <article className="card st-read"><p className="k">{workTitle} {no}화</p><h2 className="serif">{title || `${no}화`}</h2>{splitParagraphs(body).map((p, i) => <p key={i} className="p">{p}</p>)}{!body.trim() && <p>아직 적은 글이 없어요</p>}</article>
      )}
      <div className="two st-form" hidden={show}>
        <section className="card c st-pad" style={{ gap: 22 }}>
          <div><label className="lb" htmlFor="e-t">회차 제목</label><input className="st-title serif" id="e-t" name="title" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="제목을 적어 주세요" /></div>
          <div><label className="lb" htmlFor="e-b">본문</label><textarea className="st-body" id="e-b" name="body" rows={16} value={body} onChange={(e) => setBody(e.target.value)} placeholder="빈 줄을 넣으면 문단이 나뉘어요" /></div>
        </section>
        <aside className="c" style={{ gap: 20 }}>
          <section className="card pad"><p className="lb">누가 볼 수 있나요?</p><div className="c" style={{ gap: 8 }}>
            <label className="opt"><input type="radio" name="access" value="free" defaultChecked={(ep?.access ?? "free") === "free"} /><b className="t" style={{ fontSize: 15 }}>누구나 무료</b><span className="xs">가입하지 않아도 바로 봐요</span></label>
            <label className="opt"><input type="radio" name="access" value="pass" defaultChecked={ep?.access === "pass"} /><b className="t" style={{ fontSize: 15 }}>이용권이 있는 독자만</b><span className="xs">잠긴 회차로 보여요</span></label>
          </div></section>
          {live ? (
            <section className="card pad c" style={{ gap: 12 }}><h2 className="h3">채널에 알릴 글</h2><p className="sm">이 회차를 채널마다 각색한 글은 배포함에 있어요.</p><Link className="btnt" href={`/studio/outbox?work=${workId}&ep=${ep!.id}`}>배포함 보기</Link></section>
          ) : (
            <section className="card pad"><h2 className="h3" style={{ marginBottom: 12 }}>어느 채널에 알릴까요?</h2>
              {CHANNELS.map((c) => <label key={c} className="st-ch">{icons[c]}<span style={{ flex: 1 }}><b className="t" style={{ fontSize: 15, display: "block" }}>{CHANNEL_LABEL[c]}</b><span className="xs">{WHAT[c]}</span></span><input className="st-sw" type="checkbox" role="switch" name="channel" value={c} defaultChecked={c !== "youtube"} /></label>)}
              <p className="hint">승인을 신청하면 AI가 채널마다 각색해 배포함에 담아요. 1분까지 걸릴 수 있어요. 보고 고친 뒤 회차가 공개되면 올려요.</p>
            </section>
          )}
        </aside>
      </div>
    </MkForm>
  );
}

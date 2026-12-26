"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveStudioEpisode, type WorkState } from "@/app/actions/studio-works";
import { MkForm } from "@/components/marketing/form";
import { noteSaved, tellSaved } from "@/components/studio/just-saved";
import { checkParagraphs, splitParagraphs } from "@/lib/stories-admin";
import { CHANNEL_LABEL, CHANNELS, type Channel } from "@/lib/marketing/types";

const WHAT: Record<Channel, string> = { instagram: "글을 카드 그림으로 나눠요", threads: "이어지는 글로 나눠요", x: "짧은 글로 이어서 나눠요", youtube: "제목과 설명을 만들어요" };

const clock = (t: number) => new Date(t).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Seoul" });

// 회차 올리기. first = 작품이 승인 전(작품 승인까지 함께 신청한다).
// 아직 공개한 적 없는 회차는 쓰는 동안 저절로 임시저장한다. 공개됐거나 승인을 기다리는 회차는 저절로 저장하면 독자가 보는 글이나 신청이 바뀌므로, 나가기 전에 묻기만 한다.
export function EpisodeForm({ workId, workTitle, no: firstNo, ep, admin, first, status, head, icons }: {
  workId: string; workTitle: string; no: number; ep: { id: string; title: string; access: "free" | "pass"; is_published: boolean; published_at: string | null; review_requested_at: string | null; edit: { requested_at: string | null } | null; body: string } | null; admin: boolean; first: boolean; status: string; head: React.ReactNode; icons: Record<Channel, React.ReactNode>;
}) {
  const router = useRouter();
  const firstTitle = ep && !ep.published_at && ep.title === `${firstNo}화` ? "" : (ep?.title ?? ""); // 제목 없이 저장하면 번호가 들어가 있다
  const [title, setTitle] = useState(firstTitle);
  const [body, setBody] = useState(ep?.body ?? "");
  const [access, setAccess] = useState<"free" | "pass">(ep?.access ?? "free");
  const [made, setMade] = useState<{ id: string; no: number } | null>(null); // 이 화면에서 처음 저장해 생긴 회차
  const [kept, setKept] = useState(() => JSON.stringify([firstTitle, ep?.body ?? "", ep?.access ?? "free"])); // 마지막으로 저장한 글
  const [savedAt, setSavedAt] = useState(0);
  const [old, setOld] = useState(false);
  const [auto, setAuto] = useState<"" | "on" | "fail">("");
  const [tried, setTry] = useState(0); // 올리지 못하고 돌아온 횟수. 다시 저절로 저장을 시작하게 한다
  const [leave, setLeave] = useState<{ href: string | null } | null>(null);
  const no = made?.no ?? firstNo;
  const [show, setShow] = useState(false);
  const live = !!ep?.is_published;
  const waiting = !!(ep?.review_requested_at || ep?.edit?.requested_at);
  const main = admin ? (first ? `${no}화 올리고 작품 공개하기` : `${no}화 공개하기`) : first ? `${no}화와 작품 승인 신청하기` : `${no}화 승인 신청하기`;

  const now = JSON.stringify([title, body, access]);
  const dirty = now !== kept;
  const list = splitParagraphs(body);
  const fine = !!(title.trim() || list.length) && !/[<>]/.test(title) && (!list.length || !checkParagraphs(list)); // 이대로 저장할 수 있는 글인지
  const canAuto = !live && !waiting && !ep?.published_at && fine;
  const guard = dirty && (!canAuto || auto === "fail") && !!(title.trim() || body.trim() || ep);

  const id = useRef(ep?.id ?? "");
  const line = useRef<Promise<unknown>>(Promise.resolve()); // 저장은 하나씩 차례로 한다(새 회차가 두 번 생기지 않게)
  const away = useRef(false); // 이미 나가기로 했거나 올리는 중이다
  const last = useRef({ now, dirty, canAuto, guard });
  useEffect(() => { last.current = { now, dirty, canAuto, guard }; });

  const done = useCallback((r: WorkState, snap: string) => {
    if (!r.ok) return;
    setKept(snap);
    setSavedAt(Date.now());
    setOld(false);
    if (!r.id) return;
    if (!id.current) {
      id.current = r.id;
      setMade({ id: r.id, no: r.no ?? 1 });
      window.history.replaceState(null, "", `/studio/works/${workId}/episode?ep=${r.id}`); // 새로 열어도 같은 회차가 나오게
    }
    noteSaved({ work: workId, ep: r.id, no: r.no ?? 1 });
  }, [workId]);

  const send = useCallback((prev: WorkState, fd: FormData): Promise<WorkState> => {
    const act = String(fd.get("do"));
    if (act === "publish") away.current = true; // 누른 순간부터 저절로 저장하지 않는다(올린 회차가 한 번 더 생기지 않게)
    const run = line.current.then(async () => {
      if (id.current) fd.set("episode_id", id.current);
      const snap = JSON.stringify([String(fd.get("title") ?? ""), String(fd.get("body") ?? "").replace(/\r\n/g, "\n"), String(fd.get("access") ?? "free")]);
      let r: WorkState;
      try {
        r = await saveStudioEpisode(prev, fd);
      } catch (e) {
        unstable_rethrow(e); // 올리고 다른 화면으로 옮겨 가는 중이다. 이때는 계속 막아 둔다
        away.current = false;
        setTry((n) => n + 1);
        throw e;
      }
      if (act === "publish") { away.current = false; setTry((n) => n + 1); }
      if (act === "draft") { done(r, snap); if (r.ok) setAuto(""); }
      return r;
    });
    line.current = run.catch(() => {});
    return run;
  }, [done]);

  const autosave = useCallback(async (snap: string) => {
    const [t, b, a] = JSON.parse(snap) as string[];
    const fd = new FormData();
    Object.entries({ work_id: workId, title: t, body: b, access: a, do: "draft" }).forEach(([k, v]) => fd.set(k, v));
    setAuto("on");
    try {
      const r = await send({}, fd);
      setAuto(r.ok ? "" : "fail");
      return !!r.ok;
    } catch {
      setAuto("fail");
      return false;
    }
  }, [send, workId]);

  // 손을 멈추고 2초 뒤에 저절로 임시저장
  useEffect(() => {
    if (!dirty || !canAuto || auto) return;
    const t = window.setTimeout(() => { if (!away.current) void autosave(now); }, 2000);
    return () => window.clearTimeout(t);
  }, [dirty, canAuto, auto, now, autosave, tried]);
  useEffect(() => {
    if (!savedAt) return;
    const t = window.setTimeout(() => setOld(true), 60_000);
    return () => window.clearTimeout(t);
  }, [savedAt]);
  // 저장하기 전에 다른 화면으로 옮겨 가면 그때 저장한다
  useEffect(() => () => {
    const x = last.current;
    if (x.dirty && x.canAuto && !away.current) void autosave(x.now).then((ok) => { if (ok) tellSaved(); });
  }, [autosave]);
  // 저절로 저장할 수 없는 글이 있으면 나가기 전에 묻는다. 뒤로 가기는 막을 수 없어서, 같은 주소를 한 칸 더 쌓아 두고 그 칸이 빠질 때 묻는다
  const extra = useRef(false);
  useEffect(() => {
    if (guard && !extra.current) { window.history.pushState(null, "", window.location.href); extra.current = true; }
  }, [guard]);
  useEffect(() => {
    const back = () => {
      if (!extra.current) return;
      extra.current = false;
      if (last.current.guard && !away.current) setLeave({ href: null });
      else window.history.back();
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || !last.current.guard || away.current || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      setLeave({ href: a.pathname + a.search + a.hash });
    };
    const close = (e: BeforeUnloadEvent) => { if (last.current.dirty && !away.current) e.preventDefault(); };
    window.addEventListener("popstate", back);
    document.addEventListener("click", click, true);
    window.addEventListener("beforeunload", close);
    return () => { window.removeEventListener("popstate", back); document.removeEventListener("click", click, true); window.removeEventListener("beforeunload", close); };
  }, []);
  const stay = () => {
    if (leave?.href === null) { window.history.pushState(null, "", window.location.href); extra.current = true; }
    setLeave(null);
  };
  const go = () => {
    away.current = true;
    if (leave?.href) router.push(leave.href);
    else window.history.back();
  };
  const savedText = savedAt && !dirty ? `저장됨 · ${old ? clock(savedAt) : "방금"}` : "";
  return (
    <MkForm busyText="저장하고 있어요. 채널을 골랐으면 AI가 각색하느라 1분까지 걸릴 수 있어요…" action={send} onDone={(r) => { if (r.errors) setShow(false); }} hidden={{ work_id: workId, episode_id: ep?.id ?? made?.id ?? "" }} confirmText={{ hide: "이 회차를 비공개로 바꿀까요? 독자에게 보이지 않아요. 고치지 않으면 언제든 다시 공개할 수 있어요.", cancel: "승인 신청을 거둘까요?" + (live ? " 고친 글은 사라지고 지금 공개된 글이 그대로 남아요." : "") }}>
      <div className="f ac jb w" style={{ gap: 16, marginBottom: 24 }}>
        <div className="f ac" style={{ gap: 16, minWidth: 0 }}>{head}<div style={{ minWidth: 0 }}><h1 className="serif" style={{ fontSize: 20 }}>{workTitle}</h1><p className="sm">{no}화 · {made && !ep ? "임시저장한 회차" : status}</p></div></div>
        <div className="f w ac" style={{ gap: 10 }}>
          {dirty && auto !== "on" && <span className="chip cg" role="status">{auto === "fail" ? "저장하지 못했어요" : "저장 안 됨"}</span>}
          <button type="button" className="btnq" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "글쓰기로 돌아가기" : "독자 화면으로 보기"}</button>
          {waiting && <button className="btnq" name="do" value="cancel">신청 거두기</button>}
          {live ? <><button className="btnq" name="do" value="hide">비공개로 바꾸기</button><button className="btnp" name="do" value="draft" data-ing={admin ? "저장 중" : "신청하는 중"}>{admin ? savedText || "고친 것 저장하기" : "고친 글 승인 신청하기"}</button></> : <><button className="btng" name="do" value="draft" data-ing="저장 중">{auto === "on" ? "저장 중" : savedText || "임시저장"}</button><button className="btnp" name="do" value="publish">{main}</button></>}
        </div>
      </div>
      {leave && (
        <div className="warn" role="alertdialog" aria-label="나가기 전에 확인" style={{ marginBottom: 20 }} ref={(el) => el?.scrollIntoView({ block: "center" })}>
          <b>저장하지 않은 글이 있어요. 그냥 나갈까요?</b>
          <p className="sm" style={{ marginTop: 4 }}>{!fine ? "< > 기호처럼 쓸 수 없는 글자가 있어 저절로 저장하지 못했어요." : live || waiting || ep?.published_at ? "이 회차는 저절로 저장하지 않아요. 남기려면 머물러서 저장해 주세요." : "저장하지 못했어요. 인터넷 연결을 확인해 주세요."} 나가면 고친 글이 사라져요.</p>
          <div className="f w" style={{ gap: 8, marginTop: 12 }}><button type="button" className="btnp" autoFocus onClick={stay}>머물기</button><button type="button" className="btnq" onClick={go}>저장하지 않고 나가기</button></div>
        </div>
      )}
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
            <label className="opt"><input type="radio" name="access" value="free" checked={access === "free"} onChange={() => setAccess("free")} /><b className="t" style={{ fontSize: 15 }}>누구나 무료</b><span className="xs">가입하지 않아도 바로 봐요</span></label>
            <label className="opt"><input type="radio" name="access" value="pass" checked={access === "pass"} onChange={() => setAccess("pass")} /><b className="t" style={{ fontSize: 15 }}>이용권이 있는 독자만</b><span className="xs">잠긴 회차로 보여요</span></label>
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

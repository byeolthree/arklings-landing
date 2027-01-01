"use client";

import Link from "next/link";
import { useState } from "react";
import { confirmDeleted, markSeen, pullNow, tryThreads } from "@/app/actions/studio-channels";
import { deletePost, makePosts, savePost } from "@/app/actions/studio-marketing";
import { charCount, copyText, POST_LIMIT, threadPosts, threadsHandle, threadsTopic, threadsCount, xCount } from "@/lib/marketing/editions";
import { AlertPopup } from "@/components/ui/alert-popup";
import type { AdminState } from "@/lib/admin/gate";
import { dayTimeText, num } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, postState, SEEN, type Channel, type LastStat, type Post } from "@/lib/marketing/types";
import { CopyButton, MkForm } from "./form";
import { InstaCards } from "./insta-cards";
import { sendVideo, uploadCards, useVideo, VideoAttach } from "./send";

const AT: Record<Channel, { name: string; eun: string; home: (a: string) => string }> = {
  threads: { name: "스레드", eun: "는", home: (a) => `https://www.threads.com/@${encodeURIComponent(a)}` },
  instagram: { name: "인스타그램", eun: "은", home: (a) => `https://www.instagram.com/${encodeURIComponent(a)}/` },
  x: { name: "X", eun: "는", home: (a) => `https://x.com/${encodeURIComponent(a)}` },
  youtube: { name: "유튜브", eun: "는", home: () => "https://studio.youtube.com/" },
};
const HOW = (ch: Channel, n: number) => (ch === "instagram" ? `카드 ${n + 2}장이에요` : ch === "youtube" ? "제목과 설명이에요. 영상은 직접 올려요" : `글 ${n + 1}개로 이어져요`);
// 스레드와 X는 첫 글을 넣은 쓰기 창을 바로 연다
const WRITE: Partial<Record<Channel, { href: (t: string) => string; label: string }>> = {
  threads: { href: (t) => `https://www.threads.com/intent/post?text=${encodeURIComponent(t)}`, label: "스레드에서 쓰기" },
  x: { href: (t) => `https://x.com/intent/tweet?text=${encodeURIComponent(t)}`, label: "X에서 쓰기" },
};
const OPEN: Partial<Record<Channel, { href: string; label: string }>> = {
  instagram: { href: "https://www.instagram.com/", label: "인스타그램 열기" },
  youtube: { href: "https://studio.youtube.com/", label: "유튜브 스튜디오 열기" },
};
// X에서 센 값을 한글 글자 수로 보여 준다(한글 한 글자 = 2)
const size = (ch: Channel, x: string) => (ch === "x" ? `한글 ${Math.ceil(xCount(x) / 2)}/140자` : ch === "threads" ? `${threadsCount(x)}/500자` : `${charCount(x)}자`);

// AI에게 원본의 어디까지 보여 줄지. 뒤 이야기가 미리 새어 나가지 않게 창작자가 정한다
function Upto({ count, id }: { count: number; id: string }) {
  if (count < 2) return null;
  return <label className="f ac w sm" htmlFor={id} style={{ gap: 8, margin: "8px 0" }}>원본 앞에서부터<input className="in" style={{ width: 76, minHeight: 44 }} id={id} name="upto" type="number" min={1} max={Math.min(60, count)} defaultValue={Math.min(count, 10)} />문단</label>;
}

export function PostCard({ post, link, title, subtitle, cover, planned, views, visits, scores, source, icon, count, account, blocked, preview }: {
  post: Post; link: string; title: string; subtitle: string; cover: string | null; planned: string; views: LastStat | null; visits: number | null; scores: string | null; source: Record<string, string>; icon: React.ReactNode; count: number;
  account: string | null; blocked: boolean; preview: boolean; // 이 채널에 연결한 계정 이름 / 아직 공개 전 / 미리보기 사이트
}) {
  const ch = post.channel;
  const [heading, setHeading] = useState(post.title);
  const [parts, setParts] = useState(post.parts);
  const [caption, setCaption] = useState(post.caption);
  const [tags, setTags] = useState(post.hashtags);
  // 원본에서 다시 각색하면 서버의 글이 바뀐다. 그때만 적던 칸을 새 글로 바꾼다
  const saved = JSON.stringify([post.title, post.parts, post.caption, post.hashtags]);
  const [seen, setSeen] = useState(saved);
  if (seen !== saved) {
    setSeen(saved);
    setHeading(post.title);
    setParts(post.parts);
    setCaption(post.caption);
    setTags(post.hashtags);
  }
  const e = { title: heading, parts, caption, hashtags: tags };
  const chain = ch === "threads" || ch === "x";
  const thread = chain ? threadPosts(ch, e, link) : [];
  const limit = POST_LIMIT[ch];
  const write = WRITE[ch];
  const open = OPEN[ch];
  const setPart = (i: number, v: string) => setParts(parts.map((x, n) => (n === i ? v : x)));
  const posted = post.status === "posted";
  const lastLine = caption.split("\n").filter((x) => x.trim()).pop() ?? "";
  const id = `p-${post.id.slice(0, 8)}`;
  const byUs = post.pub_ids.length > 0;
  const direct = account !== null && !(posted && byUs);
  const { name, eun, home } = AT[ch]; // 버튼으로 바로 올릴 수 있는 카드
  const redo = posted && direct; // 「직접 올렸다」고만 적힌 글: 아클링스에서 올린 적이 없으므로 올리기 버튼을 그대로 보여 준다
  const stuck = !posted && post.pub_state === "failed" && byUs; // 일부만 올라간 글: 고치지 않고 이어서 올린다
  const sending = post.pub_state === "sending";
  const queued = post.pub_state === "queued";
  const by = posted && ch === "threads" ? threadsHandle(post.external_url) : null; // 글이 올라가 있는 계정
  const [video, setVideoSent] = useState<{ busy?: boolean; ok?: boolean; message?: string; url?: string } | null>(null);
  const scheduled = !!useVideo(post.id)?.at;
  const onYouTube = ch === "youtube" && queued && byUs; // 유튜브가 예약을 들고 있어 여기서는 못 바꾼다
  const spotted = post.pub_error === SEEN.yes;
  const missing = post.pub_error === SEEN.no;
  // 올리기를 누르면 무슨 일이 일어나는지 팝업으로 보여 준다. 올라가면 카드 모양이 바뀌어 버튼 옆 글은 사라지기 때문
  const [sent, setSent] = useState<{ busy?: boolean; ok?: boolean; message?: string; url?: string } | null>(null);
  const submit = async (prev: AdminState, fd: FormData) => {
    if (fd.get("do") !== "publish" && !(ch === "instagram" && fd.get("do") === "queue")) return savePost(prev, fd);
    const busy = window.setTimeout(() => setSent({ busy: true })); // 폼 처리 안에서 바로 바꾸면 끝날 때까지 화면에 안 나온다
    if (ch === "instagram") {
      // 적은 글을 먼저 저장하고, 저장된 글로 카드 그림을 만들어 올린다
      const draft = new FormData();
      fd.forEach((v, k) => draft.append(k, v));
      draft.set("do", "save");
      const kept = await savePost(prev, draft);
      const failed = kept.ok ? await uploadCards(post.id, { title, subtitle, cover, parts: parts.map((x) => x.trim()).filter(Boolean), caption: caption.trim() }) : (kept.message ?? "저장하지 못했어요.");
      if (failed) {
        window.clearTimeout(busy);
        setSent({ message: failed });
        return { message: failed };
      }
    }
    const r = await savePost(prev, fd).catch((x) => { window.clearTimeout(busy); setSent({ message: "아클링스에서 답을 받지 못했어요. 화면을 새로 열어 됐는지 확인해 주세요." }); throw x; });
    window.clearTimeout(busy);
    setSent(r);
    return r;
  };

  return (
    <section className="panel mk-post" aria-labelledby={`${id}-h`}>
      <header>
        {icon}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="h3" id={`${id}-h`}>{CHANNEL_LABEL[ch]}</h2>
          <p className="xs">{posted ? `${dayTimeText(post.posted_at!)}에 ${byUs ? "보냈어요" : "직접 올렸다고 적었어요"}` : queued && post.planned_at ? `${dayTimeText(post.planned_at)}에 올라가요` : ch === "youtube" && direct ? "제목과 설명이에요. 영상을 붙여 올려요" : HOW(ch, parts.length)}</p>
          {post.ai_model && <p className="xs">{/^fake/i.test(post.ai_model) ? "시험용 가짜 모델이 쓴 글" : "AI가 각색함"}{post.ai_style && ` · 「${post.ai_style}」 반영`}</p>}
        </div>
        <span className={`chip ${posted && (!byUs || spotted) ? "ct" : "cg"}`}>{postState(post)}</span>
      </header>

      <div className="bd">
        {ch === "instagram" && <InstaCards title={title} subtitle={subtitle} cover={cover} parts={parts} linkLine={lastLine} />}
        {chain && (
          <div style={{ maxHeight: 440, overflow: "auto" }} tabIndex={0} role="group" aria-label="이어지는 글">
            {thread.map((x, i) => (
              <div className="mk-line" key={i}>
                <div className="d"><span className="av" aria-hidden="true">{i + 1}</span><i /></div>
                <div className="x">
                  <p className="f jb ac"><b className="t sm">{i + 1}번째 글</b><span className={`xs ${limit && limit.count(x) > limit.max ? "err" : ""}`}>{size(ch, x)}</span></p>
                  <p className="t" style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{x}</p>
                  {!posted && <CopyButton text={x} label="이 글 복사하기" className="lk" />}
                </div>
              </div>
            ))}
          </div>
        )}
        {ch === "youtube" && (
          <div className="c" style={{ gap: 10 }}>
            <div className="said"><b>{heading}</b></div>
            <div className="said">{copyText(ch, e, link)}</div>
          </div>
        )}
        {posted && byUs && (
          <div className="c" style={{ gap: 8 }}>
            <p className="t"><b>{spotted ? `${by ? `@${by}` : name}에서 직접 확인한 글이에요` : missing ? "내 휴대폰에는 안 보이는 글이에요" : "내 휴대폰에서 글이 보이나요?"}</b></p>
            {!spotted && !missing && <p className="sm">{name}{eun} {by ? `@${by}에 ` : ""}올렸다고 답했어요. 내 휴대폰에서도 보여야 올라간 거예요.</p>}
            {missing && <p className="warn">{name}{eun} 올렸다고 답했지만 실제로는 보이지 않았어요. 같은 글이 두 번 올라가지 않도록 다시 올리지 않고 멈춰 두었어요.</p>}
            <MkForm action={markSeen} hidden={{ id: post.id }}><div className="f w" style={{ gap: 8 }}>{!spotted && <button className="btnp" name="do" value="yes" style={{ flex: "1 1 130px" }}>네, 보여요</button>}{!missing && <button className="btng" name="do" value="no" style={{ flex: "1 1 130px" }}>안 보여요</button>}</div></MkForm>
            {post.external_url && <div className="f w" style={{ gap: 8 }}><a className="btnq" style={{ flex: "1 1 160px" }} href={post.external_url} target="_blank" rel="noreferrer">{name}에서 글 열기</a><CopyButton text={post.external_url} label="글 주소 복사하기" /></div>}
            <p className="sm">휴대폰에서 볼 때는 {name} 앱을 열어 주세요.{ch === "threads" && " 인스타그램 앱에는 나오지 않아요. 프로필에 고정한 글이 있으면 그 아래에 있어요."}</p>
            {preview && account && ch === "threads" && (
              <details>
                <summary className="lk">같은 글을 시험으로 다시 보내기</summary>
                <MkForm action={tryThreads} hidden={{ id: post.id }} className="c" busyText="보내고 있어요…">
                  <p className="sm">위의 글 {thread.length}개를 작품 링크까지 그대로 @{account}에 보내요. 계정을 비공개로 바꿔도 팔로워에게는 보여요.</p>
                  <label className="f ac sm" style={{ gap: 8, minHeight: 44 }}><input type="checkbox" name="private" required />계정을 비공개로 바꿨어요</label>
                  <button className="btng">다시 보내기</button>
                  <button className="btnq" name="do" value="one">짧은 글 하나에 링크만 붙여 보내기</button>
                </MkForm>
              </details>
            )}
            <details>
              <summary className="lk">글 고치기·지우기</summary>
              <div className="c" style={{ gap: 10 }}>
                <p className="sm">스레드에서 글을 열고 오른쪽 위 점 세 개(⋯)를 누르면 고치거나 지울 수 있어요. 이어진 글 {post.pub_ids.length}개가 모두 지워졌는지 확인해 주세요.</p>
                <MkForm action={confirmDeleted} hidden={{ id: post.id }} busyText="스레드에서 확인하고 있어요…"><button className="btnq" style={{ width: "100%" }}>스레드에서 다 지웠어요</button></MkForm>
                <p className="xs">지워진 것을 확인하면 이 글이 「올리기 전」으로 돌아가고, 고쳐서 다시 올릴 수 있어요.</p>
              </div>
            </details>
          </div>
        )}
        {posted && (
          <div className="tiles">
            <div className="tile" style={{ background: "var(--bg)" }}><span className="xs">조회</span><p className="num">{views ? num(views.views) : "-"}</p></div>
            <div className="tile" style={{ background: "var(--bg)" }}><span className="xs">{scores ? "작품으로 온 방문" : "소개로 온 방문"}</span><p className="num" style={{ color: "var(--jaju)" }}>{visits === null ? "-" : num(visits)}</p></div>
          </div>
        )}

        {posted && byUs && (
          <div className="c" style={{ gap: 8 }}>
            <p className="sm">좋아요 {views?.likes == null ? "-" : num(views.likes)} · 댓글 {views?.replies == null ? "-" : num(views.replies)} · 다시 올림 {views?.shares == null ? "-" : num(views.shares)}</p>
            <MkForm action={pullNow} hidden={{ id: post.id }}><button className="btnq" style={{ width: "100%" }}>성적 지금 가져오기</button></MkForm>
            <p className="xs">{views ? `${dayTimeText(views.at)}에 가져왔어요.` : "아직 가져온 성적이 없어요."} 올린 날은 1시간마다, 그 뒤 30일까지는 6시간마다 가져와요.</p>
          </div>
        )}
        {!posted && post.pub_error && <p className="warn" role="status"><b>{name}에 올리지 못했어요.</b> {post.pub_error}</p>}
        {!posted && !direct && !sending && (
          <div className="c" style={{ gap: 8 }}>
            {ch === "instagram" && <CopyButton text={copyText(ch, e, link)} label="소개 문구 복사하기" className="btng" />}
            {write && <a className="btnp" href={write.href(thread[0])} target="_blank" rel="noreferrer">{write.label}</a>}
            {write && <p className="xs" style={{ textAlign: "center" }}>첫 글이 들어간 쓰기 창이 열려요. 다음 글은 하나씩 복사해 이어 쓰세요.</p>}
            {ch === "youtube" && <><CopyButton text={heading} label="제목 복사하기" className="btng" /><CopyButton text={copyText(ch, e, link)} label="설명 복사하기" className="btnp" /></>}
            {open && <a className="lk" href={open.href} target="_blank" rel="noreferrer" style={{ justifyContent: "center" }}>{open.label}</a>}
          </div>
        )}
      </div>

      <div className="ft">
        {sending ? (
          <p className="sm">스레드에 올리고 있어요. 잠시 뒤 화면을 새로 열어 주세요. 10분이 지나도 그대로면 아클링스가 이어서 올려요.</p>
        ) : onYouTube ? (
          <div className="c" style={{ gap: 8 }}>
            <p className="sm">{post.planned_at ? `${dayTimeText(post.planned_at)}에 유튜브에서 공개돼요.` : "유튜브에 예약했어요."} 시각을 바꾸거나 거두려면 유튜브 스튜디오에서 해 주세요.</p>
            <a className="btnq" href="https://studio.youtube.com/" target="_blank" rel="noreferrer">유튜브 스튜디오 열기</a>
            <MkForm action={pullNow} hidden={{ id: post.id }}><button className="lk" style={{ width: "100%", justifyContent: "center" }}>유튜브에서 다시 확인하기</button></MkForm>
          </div>
        ) : stuck ? (
          <MkForm action={submit} hidden={{ id: post.id }} className="c" busyText="스레드에 올리고 있어요. 창을 닫지 마세요…" confirmText={{ posted: "스레드에서 글이 다 올라간 것을 직접 확인하셨나요?" }}>
            <p className="sm" style={{ marginBottom: 10 }}>글 {thread.length}개 가운데 {post.pub_ids.length}개가 올라갔어요.</p>
            <button className="btnp" name="do" value="publish" disabled={!direct}>이어서 올리기</button>
            <button className="lk" name="do" value="posted">직접 마저 올렸어요</button>
          </MkForm>
        ) : posted && !redo ? (
          <>
            {!byUs && <p className="hint">직접 올린 글은 조회수를 가져올 수 없어 비워 둬요. 링크로 들어온 방문은 아클링스가 세요.</p>}
            <MkForm action={savePost} hidden={{ id: post.id }} className="c" confirmText={{ undo: "올리기 전으로 되돌릴까요? 링크로 들어온 방문 기록은 그대로 남아요." }}>
              <label className="lb" htmlFor={`${id}-u`} style={{ marginTop: 8 }}>올린 글 주소</label>
              <div className="f" style={{ gap: 8 }}>
                <input className="in" id={`${id}-u`} name="external_url" type="url" defaultValue={post.external_url ?? ""} placeholder="https://" />
                <button className="btnq" name="do" value="url" style={{ flex: "none" }}>저장</button>
              </div>
              <div className="f w" style={{ gap: "0 16px" }}>
                {!byUs && post.external_url && <a className="lk" href={post.external_url} target="_blank" rel="noreferrer">올린 글 보기</a>}
                {!byUs && <button className="lk" name="do" value="undo">올리기 전으로</button>}
              </div>
            </MkForm>
            <CopyButton text={copyText(ch, e, link)} label="글 다시 복사하기" className="btng" />
            {scores && <Link className="btnt" href={scores}>성적 보기</Link>}
            <MkForm action={makePosts} hidden={{ ...source, channel: ch }} busyText="AI가 각색하고 있어요. 1분까지 걸릴 수 있어요…"><Upto count={count} id={`${id}-n`} /><button className="btnq" style={{ width: "100%" }}>이 채널에 한 번 더 올리기</button></MkForm>
          </>
        ) : (
          <>
            <MkForm action={submit} hidden={{ id: post.id, parts: String(parts.length) }} className="c" busyText={direct ? "처리하고 있어요. 올리는 데 몇 분 걸릴 수 있으니 창을 닫지 마세요…" : undefined}>
              <details style={{ marginBottom: 14 }}>
                <summary className="lk">글 고치기</summary>
                <div className="c" style={{ gap: 14 }}>
                  {ch === "youtube" && <div><label className="lb" htmlFor={`${id}-t`}>제목</label><input className="in" id={`${id}-t`} name="title" value={heading} onChange={(x) => setHeading(x.target.value)} maxLength={100} /></div>}
                  {parts.map((p, i) => (
                    <div key={i}>
                      <label className="lb f jb" htmlFor={`${id}-${i}`}><span>{ch === "instagram" ? `${i + 2}번째 카드` : chain ? `${i + 1}번째 글` : "설명"}</span><span style={{ color: "var(--body)", fontWeight: 400 }}>{size(ch, p)}</span></label>
                      <textarea className="in" id={`${id}-${i}`} name={`part_${i}`} rows={3} value={p} onChange={(x) => setPart(i, x.target.value)} />
                    </div>
                  ))}
                  {ch !== "youtube" ? <p className="xs">칸을 비우고 저장하면 그 {ch === "instagram" ? "카드" : "글"}가 빠져요.{ch === "threads" && " 작품 링크는 첫 글과 마지막 글에 저절로 붙어요."}</p> : null}
                  <div><label className="lb" htmlFor={`${id}-c`}>{ch === "instagram" ? "소개 문구 (마지막 줄은 마지막 카드에도 들어가요)" : "링크 문구"}</label><textarea className="in" id={`${id}-c`} name="caption" rows={2} value={caption} onChange={(x) => setCaption(x.target.value)} /></div>
                  {!chain && <div><label className="lb" htmlFor={`${id}-g`}>해시태그</label><input className="in" id={`${id}-g`} name="hashtags" value={tags} onChange={(x) => setTags(x.target.value)} /></div>}
                  {chain && <input type="hidden" name="hashtags" value={tags} />}
                  {!direct && <div><label className="lb" htmlFor={`${id}-w`}>올릴 시각 (비워 둬도 돼요)</label><input className="in" id={`${id}-w`} name="planned_at" type="datetime-local" defaultValue={planned} /><p className="hint">시각이 되면 배포함 위에 알려 드려요. 자동으로 올라가지는 않아요.</p></div>}
                  <button className="btng" name="do" value="save">고친 것 저장하기</button>
                  <button className="btnq" name="do" value="rule">다음에도 이렇게</button>
                </div>
              </details>
              {direct && ch === "youtube" ? (
                <p className="sm">고친 것을 저장한 뒤 아래에서 영상을 붙여 올려 주세요.</p>
              ) : direct ? (
                <div className="c" style={{ gap: 8 }}>
                  <p className="t">올라갈 계정 <a className="lk" style={{ display: "inline" }} href={home(account)} target="_blank" rel="noreferrer">@{account}</a></p>
                  <button className="btnp" name="do" value="publish" disabled={blocked}>{name}에 지금 올리기</button>
                  <label className="lb" htmlFor={`${id}-w`} style={{ margin: "8px 0 0" }}>올릴 시각</label>
                  <div className="f" style={{ gap: 8 }}><input className="in" style={{ minWidth: 0 }} id={`${id}-w`} name="planned_at" type="datetime-local" defaultValue={planned} /><button className="btng" name="do" value="queue" disabled={blocked || preview} style={{ flex: "none" }}>{queued ? "시각 바꾸기" : "예약하기"}</button></div>
                  {queued && <button className="btnq" name="do" value="unqueue">예약 거두기</button>}
                  {!queued && !posted && <button className="lk" name="do" value="posted">직접 올렸어요</button>}
                  <p className="xs">{blocked ? "공개된 뒤에 올리거나 예약할 수 있어요." : `@${account}에 ${ch === "instagram" ? `카드 ${Math.min(parts.filter((x) => x.trim()).length, 8) + 2}장이` : `위의 글 ${thread.length}개가`} 누구나 볼 수 있게 올라가요.${ch === "threads" && threadsTopic(tags) ? ` 첫 글에는 주제 「${threadsTopic(tags)}」도 붙어요.` : ""}${preview ? " 예약은 실제 사이트에서만 돼요." : ""}`}</p>
                </div>
              ) : (
                <>
                  <label className="lb" htmlFor={`${id}-u`}>올린 글 주소 (나중에 적어도 돼요)</label>
                  <input className="in" id={`${id}-u`} name="external_url" type="url" placeholder="https://" />
                  <button className="btnt" name="do" value="posted" style={{ marginTop: 10 }}>채널에 올렸어요</button>
                </>
              )}
            </MkForm>
            {direct && ch === "youtube" && (
              <div className="c" style={{ gap: 8, marginTop: 12 }}>
                <VideoAttach id={post.id} />
                <button type="button" className="btnp" disabled={blocked || video?.busy} onClick={async () => { setVideoSent({ busy: true }); setVideoSent(await sendVideo(post.id)); }}>{video?.busy ? "올리고 있어요…" : scheduled ? "유튜브에 예약하기" : "유튜브에 지금 올리기"}</button>
                {video?.busy && <p className="xs">창을 닫지 마세요.</p>}
                {video?.message && <p role="status" className={`sm ${video.ok ? "ok" : "err"}`}>{video.message}</p>}
              </div>
            )}
            {!queued && !posted && <MkForm action={makePosts} hidden={{ ...source, channel: ch }} busyText="AI가 각색하고 있어요. 1분까지 걸릴 수 있어요…" confirmText={{ default: "이 채널의 글만 원본에서 다시 각색해요. 고친 글은 사라져요. 계속할까요?" }}><Upto count={count} id={`${id}-n`} /><button className="btnq" style={{ width: "100%" }}>이 채널만 다시 각색하기</button></MkForm>}
            {!posted && <MkForm action={deletePost} hidden={{ id: post.id }} confirmText={{ default: `${CHANNEL_LABEL[ch]}에는 올리지 않을까요? 지금 글은 지워져요. 나중에 「다시 만들기」로 새로 각색할 수 있어요.` }}><button className="lk" data-ing="빼는 중" style={{ width: "100%", justifyContent: "center", color: "var(--body)", fontWeight: 400 }}>이 채널에는 올리지 않기</button></MkForm>}
          </>
        )}
      </div>

      {sent && (
        <AlertPopup
          key={sent.busy ? "busy" : "end"}
          onClose={() => setSent(null)}
          actions={sent.ok && <a style={{ height: 40, padding: "0 20px", display: "inline-flex", alignItems: "center", border: "1px solid #a61e5c", borderRadius: 999, color: "#a61e5c", fontSize: 14, fontWeight: 700, textDecoration: "none" }} href={sent.url ?? home(account ?? "")} target="_blank" rel="noreferrer">{sent.url ? `${name}에서 글 보기` : `${name} 내 프로필 열기`}</a>}
        >
          {sent.busy ? `${name}에 올리고 있어요…\n몇 분 걸릴 수 있어요. 창을 닫지 마세요.` : sent.ok ? `${name} @${account}에 올렸어요.\n휴대폰 앱에서도 확인해 주세요.` : `올리지 못했어요.\n${sent.message ?? ""}`}
        </AlertPopup>
      )}
    </section>
  );
}

"use client";

import { useState } from "react";
import { deletePost, makePosts, savePost, saveViews } from "@/app/actions/admin-marketing";
import { blogHtml, charCount, copyText, threadPosts } from "@/lib/marketing/editions";
import { dayTimeText, num } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, type Channel, type Post } from "@/lib/marketing/types";
import { CopyButton, MkForm } from "./form";
import { InstaCards } from "./insta-cards";

const HOW: Record<Channel, string> = {
  instagram: "카드 그림과 소개 문구로 나눴어요",
  threads: "문장이 끊기지 않게 나눴어요",
  youtube: "제목과 설명을 만들었어요. 영상은 직접 올려요",
  naver: "붙여 넣을 완성본을 만들었어요",
  tistory: "붙여 넣을 완성본을 만들었어요",
};
const OPEN: Record<Channel, { href: string; label: string }> = {
  instagram: { href: "https://www.instagram.com/", label: "인스타그램 열기" },
  threads: { href: "https://www.threads.com/", label: "스레드 열기" },
  youtube: { href: "https://studio.youtube.com/", label: "유튜브 스튜디오 열기" },
  naver: { href: "https://blog.naver.com/", label: "네이버 블로그 열기" },
  tistory: { href: "https://www.tistory.com/", label: "티스토리 열기" },
};

export function PostCard({ post, link, title, subtitle, cover, planned, views, source, icon }: {
  post: Post; link: string; title: string; subtitle: string; cover: string | null; planned: string; views: { views: number; at: string } | null; source: Record<string, string>; icon: React.ReactNode;
}) {
  const ch = post.channel;
  const [heading, setHeading] = useState(post.title);
  const [parts, setParts] = useState(post.parts);
  const [caption, setCaption] = useState(post.caption);
  const [tags, setTags] = useState(post.hashtags);
  // 원본에서 다시 나누면 서버의 글이 바뀐다. 그때만 적던 칸을 새 글로 바꾼다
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
  const blog = ch === "naver" || ch === "tistory";
  const thread = ch === "threads" ? threadPosts(e, link) : [];
  const setPart = (i: number, v: string) => setParts(parts.map((x, n) => (n === i ? v : x)));
  const posted = post.status === "posted";
  const lastLine = caption.split("\n").filter((x) => x.trim()).pop() ?? "";
  const id = `p-${post.id.slice(0, 8)}`;

  return (
    <section className="panel mk-post" aria-labelledby={`${id}-h`}>
      <header>
        {icon}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="h3" id={`${id}-h`}>{CHANNEL_LABEL[ch]}</h2>
          <p className="xs">{posted ? `${dayTimeText(post.posted_at!)}에 올렸어요` : HOW[ch]}</p>
        </div>
        <span className={`chip ${posted ? "ct" : "cg"}`}>{posted ? "올림" : "올리기 전"}</span>
      </header>

      <div className="bd">
        {ch === "instagram" && <InstaCards title={title} subtitle={subtitle} cover={cover} parts={parts} linkLine={lastLine} />}
        {ch === "threads" && (
          <div style={{ maxHeight: 440, overflow: "auto" }} tabIndex={0} role="group" aria-label="이어지는 글">
            {thread.map((x, i) => (
              <div className="mk-line" key={i}>
                <div className="d"><span className="av" aria-hidden="true">{i + 1}</span><i /></div>
                <div className="x">
                  <p className="f jb ac"><b className="t sm">{i + 1}번째 글</b><span className={`xs ${charCount(x) > 500 ? "err" : ""}`}>{charCount(x)}자</span></p>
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
        {blog && (
          <div style={{ border: "1px solid var(--line)", borderRadius: 14, overflow: "hidden" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cover && <img src={cover} alt="" crossOrigin="anonymous" style={{ display: "block", width: "100%", height: 160, objectFit: "cover" }} />}
            <div style={{ padding: "16px 18px 18px" }}>
              <b className="serif t" style={{ fontSize: 17 }}>{heading}</b>
              <div className="sm" style={{ marginTop: 8, lineHeight: 1.8, maxHeight: 200, overflow: "auto", whiteSpace: "pre-wrap" }}>{parts.join("\n\n")}</div>
              <p className="sm" style={{ marginTop: 8, color: "var(--teal)", fontWeight: 700 }}>{caption}</p>
            </div>
          </div>
        )}

        {!posted && (
          <div className="c" style={{ gap: 8 }}>
            {ch === "instagram" && <CopyButton text={copyText(ch, e, link)} label="소개 문구 복사하기" className="btng" />}
            {ch === "threads" && <a className="btnp" href={`https://www.threads.com/intent/post?text=${encodeURIComponent(thread[0])}`} target="_blank" rel="noreferrer">첫 글을 넣어 스레드 열기</a>}
            {ch === "youtube" && <><CopyButton text={heading} label="제목 복사하기" className="btng" /><CopyButton text={copyText(ch, e, link)} label="설명 복사하기" className="btnp" /></>}
            {blog && <><CopyButton text={heading} label="제목 복사하기" className="btng" /><CopyButton text={copyText(ch, e, link)} html={blogHtml(e, link)} label="완성본 복사하기" className="btnp" /></>}
            {ch !== "threads" && <a className="lk" href={OPEN[ch].href} target="_blank" rel="noreferrer" style={{ justifyContent: "center" }}>{OPEN[ch].label}</a>}
          </div>
        )}
      </div>

      <div className="ft">
        {posted ? (
          <>
            <MkForm action={saveViews} hidden={{ post_id: post.id }} className="c">
              <label className="lb" htmlFor={`${id}-v`}>{CHANNEL_LABEL[ch]}에서 보이는 조회수</label>
              <div className="f" style={{ gap: 8 }}>
                <input className="in" id={`${id}-v`} name="views" inputMode="numeric" placeholder="예: 1200" />
                <button className="btnp" type="submit" style={{ flex: "none" }}>적기</button>
              </div>
              <p className="hint">{views ? `마지막으로 적은 값은 ${num(views.views)}번이에요 (${dayTimeText(views.at)})` : "적어 두면 본 횟수 중 몇 번이 방문으로 이어졌는지 나와요"}</p>
            </MkForm>
            <MkForm action={savePost} hidden={{ id: post.id }} className="c" confirmText={{ undo: "올리기 전으로 되돌릴까요? 링크로 들어온 방문 기록은 그대로 남아요." }}>
              <label className="lb" htmlFor={`${id}-u`} style={{ marginTop: 8 }}>올린 글 주소</label>
              <div className="f" style={{ gap: 8 }}>
                <input className="in" id={`${id}-u`} name="external_url" type="url" defaultValue={post.external_url ?? ""} placeholder="https://" />
                <button className="btnq" name="do" value="url" style={{ flex: "none" }}>저장</button>
              </div>
              <div className="f w" style={{ gap: "0 16px" }}>
                {post.external_url && <a className="lk" href={post.external_url} target="_blank" rel="noreferrer">올린 글 보기</a>}
                <button className="lk" name="do" value="undo">올리기 전으로</button>
              </div>
            </MkForm>
            <MkForm action={makePosts} hidden={{ ...source, channel: ch }}><button className="btnq" style={{ width: "100%" }}>이 채널에 한 번 더 올리기</button></MkForm>
          </>
        ) : (
          <>
            <MkForm action={savePost} hidden={{ id: post.id, parts: String(parts.length) }} className="c">
              <details style={{ marginBottom: 14 }}>
                <summary className="lk">글 고치기</summary>
                <div className="c" style={{ gap: 14 }}>
                  {(blog || ch === "youtube") && <div><label className="lb" htmlFor={`${id}-t`}>제목</label><input className="in" id={`${id}-t`} name="title" value={heading} onChange={(x) => setHeading(x.target.value)} maxLength={ch === "youtube" ? 100 : 120} /></div>}
                  {parts.map((p, i) => (
                    <div key={i}>
                      <label className="lb f jb" htmlFor={`${id}-${i}`}><span>{ch === "instagram" ? `${i + 2}번째 카드` : ch === "threads" ? `${i + 1}번째 글` : ch === "youtube" ? "설명" : `${i + 1}번째 문단`}</span><span style={{ color: "var(--body)", fontWeight: 400 }}>{charCount(p)}자</span></label>
                      <textarea className="in" id={`${id}-${i}`} name={`part_${i}`} rows={3} value={p} onChange={(x) => setPart(i, x.target.value)} />
                    </div>
                  ))}
                  {ch === "instagram" || ch === "threads" ? <p className="xs">칸을 비우고 저장하면 그 {ch === "instagram" ? "카드" : "글"}가 빠져요.</p> : null}
                  <div><label className="lb" htmlFor={`${id}-c`}>{ch === "instagram" ? "소개 문구 (마지막 줄은 마지막 카드에도 들어가요)" : "링크 문구"}</label><textarea className="in" id={`${id}-c`} name="caption" rows={2} value={caption} onChange={(x) => setCaption(x.target.value)} /></div>
                  {ch !== "threads" && <div><label className="lb" htmlFor={`${id}-g`}>해시태그</label><input className="in" id={`${id}-g`} name="hashtags" value={tags} onChange={(x) => setTags(x.target.value)} /></div>}
                  {ch === "threads" && <input type="hidden" name="hashtags" value={tags} />}
                  <div><label className="lb" htmlFor={`${id}-w`}>올릴 시각 (비워 둬도 돼요)</label><input className="in" id={`${id}-w`} name="planned_at" type="datetime-local" defaultValue={planned} /><p className="hint">시각이 되면 배포함 위에 알려 드려요. 자동으로 올라가지는 않아요.</p></div>
                  <button className="btng" name="do" value="save">고친 것 저장하기</button>
                  <button className="btnq" name="do" value="rule">다음에도 이렇게</button>
                </div>
              </details>
              <label className="lb" htmlFor={`${id}-u`}>올린 글 주소 (나중에 적어도 돼요)</label>
              <input className="in" id={`${id}-u`} name="external_url" type="url" placeholder="https://" />
              <button className="btnt" name="do" value="posted" style={{ marginTop: 10 }}>채널에 올렸어요</button>
            </MkForm>
            <MkForm action={deletePost} hidden={{ id: post.id }} confirmText={{ default: "이 채널의 판을 지울까요?" }}><button className="lk" style={{ width: "100%", justifyContent: "center", color: "var(--body)", fontWeight: 400 }}>이 채널에는 올리지 않기</button></MkForm>
          </>
        )}
      </div>
    </section>
  );
}

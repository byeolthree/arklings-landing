"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { savePost } from "@/app/actions/studio-marketing";
import { copyText, threadPosts } from "@/lib/marketing/editions";
import { CHANNEL_LABEL, type Channel, type Post } from "@/lib/marketing/types";
import { CopyButton } from "./form";
import { sendVideo, uploadCards, useVideo, type CardMeta } from "./send";

export type BulkItem = { post: Post; link: string; planned: string; direct: boolean; card?: CardMeta };
type Result = { busy?: boolean; ok?: boolean; message?: string; url?: string; at?: string };

const OPEN: Record<Channel, { href: (t: string) => string; label: string }> = {
  threads: { href: (t) => `https://www.threads.com/intent/post?text=${encodeURIComponent(t)}`, label: "스레드에서 쓰기" },
  x: { href: (t) => `https://x.com/intent/tweet?text=${encodeURIComponent(t)}`, label: "X에서 쓰기" },
  instagram: { href: () => "https://www.instagram.com/", label: "인스타그램 열기" },
  youtube: { href: () => "https://studio.youtube.com/", label: "유튜브 스튜디오 열기" },
};

const ORDER: Channel[] = ["threads", "instagram", "x", "youtube"];
const NAME = (c: Channel) => (c === "threads" ? "스레드" : CHANNEL_LABEL[c]);

// 채널을 골라 한 번에 배포한다. 연결한 채널은 바로 올리고, 연결 전인 채널은 한 창에 모아 복사해 올리게 한다.
export function BulkBar({ items }: { items: BulkItem[] }) {
  const [off, setOff] = useState<Channel[]>([]);
  const [run, setRun] = useState<{ list: BulkItem[]; res: Partial<Record<Channel, Result>> } | null>(null);
  const has = (c: Channel) => items.find((x) => x.post.channel === c);
  const video = useVideo(has("youtube")?.post.id ?? "");
  const noVideo = (x?: BulkItem) => !!x && x.direct && x.post.channel === "youtube" && !video; // 연결했으면 영상을 붙여야 고를 수 있다
  const picked = items.filter((x) => !off.includes(x.post.channel) && !noVideo(x));
  const busy = !!run && Object.values(run.res).some((r) => r?.busy);

  const send = async (x: BulkItem, how: "publish" | "posted") => {
    const p = x.post;
    const set = (r: Result) => setRun((v) => v && { ...v, res: { ...v.res, [p.channel]: r } });
    set({ busy: true });
    if (how === "publish" && p.channel === "youtube") return set(await sendVideo(p.id));
    if (how === "publish" && p.channel === "instagram") {
      const failed = x.card ? await uploadCards(p.id, { ...x.card, parts: p.parts, caption: p.caption }) : "카드 그림을 만들지 못했어요.";
      if (failed) return set({ message: failed });
    }
    const fd = new FormData();
    const fields: Record<string, string> = { id: p.id, do: how, parts: String(p.parts.length), caption: p.caption, hashtags: p.hashtags, title: p.title, planned_at: x.planned };
    p.parts.forEach((t, i) => (fields[`part_${i}`] = t));
    Object.entries(fields).forEach(([k, v]) => fd.set(k, v));
    try {
      set(await savePost({}, fd));
    } catch {
      set({ message: "아클링스에서 답을 받지 못했어요. 화면을 새로 열어 됐는지 확인해 주세요." });
    }
  };
  const go = () => {
    setRun({ list: picked, res: {} });
    picked.filter((x) => x.direct).forEach((x) => void send(x, "publish"));
  };

  return (
    <>
      {ORDER.map((c) => {
        const can = !!has(c) && !noVideo(has(c));
        const on = can && !off.includes(c);
        return (
          <label key={c} className="k-chip k-ch" data-on={on || undefined} data-none={!can || undefined}>
            <input type="checkbox" checked={on} disabled={!can} onChange={() => setOff(on ? [...off, c] : off.filter((x) => x !== c))} />
            {on && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>}
            {NAME(c)}
          </label>
        );
      })}
      <button type="button" className="btnp k-go gap" disabled={!picked.length} onClick={go}>{picked.length ? `${picked.length}곳에 한 번에 배포` : "올릴 글이 없어요"}</button>

      {run && createPortal(
        <div className="mk k-over" role="dialog" aria-modal="true" aria-label="한 번에 배포">
          <div className="card pad">
            <h2 className="h2">{run.list.length}곳에 배포</h2>
            {run.list.map((x) => {
              const p = x.post;
              const r = run.res[p.channel];
              const first = p.channel === "threads" || p.channel === "x" ? threadPosts(p.channel, p, x.link)[0] : "";
              return (
                <section key={p.channel} className="k-art" style={{ marginTop: 8 }}>
                  <div className="f ac jb" style={{ gap: 8 }}>
                    <b className="t">{NAME(p.channel)}</b>
                    <span className="sm" role="status">{r?.busy ? "올리는 중…" : r?.ok ? (x.direct ? (r.at ? "예약했어요" : "올렸어요") : "올렸다고 적었어요") : r ? "올리지 못했어요" : "직접 올려 주세요"}</span>
                  </div>
                  {r?.message && <p className={`sm ${r.ok ? "ok" : "err"}`}>{r.message}</p>}
                  {x.direct && r?.ok && r.url && <a className="lk" href={r.url} target="_blank" rel="noreferrer">{NAME(p.channel)}에서 보기</a>}
                  {!x.direct && !r?.ok && (
                    <div className="f w" style={{ gap: 8, marginTop: 8 }}>
                      <CopyButton text={copyText(p.channel, p, x.link)} label="글 복사하기" className="btng" />
                      <a className="btnq" href={OPEN[p.channel].href(first)} target="_blank" rel="noreferrer">{OPEN[p.channel].label}</a>
                      <button type="button" className="lk" disabled={r?.busy} onClick={() => void send(x, "posted")}>올렸어요</button>
                    </div>
                  )}
                </section>
              );
            })}
            {busy && <p className="sm">창을 닫지 마세요.</p>}
            <button type="button" className="btnq" style={{ width: "100%", marginTop: 12 }} disabled={busy} autoFocus onClick={() => setRun(null)}>닫기</button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { createPost, type WriteState } from "@/app/actions/kingdom";
import { AVATAR_BG, NATION_STYLE, ytThumb } from "@/components/stories/shared";
import type { MyWriterCard } from "@/lib/kingdom";
import { compressToWebp } from "@/lib/image-compress";
import { parseYoutubeId } from "@/lib/youtube-id";

type Pic = { full: Blob; thumb: Blob; url: string };

// 킹덤 글쓰기 칸. 그림은 올리기 전에 브라우저에서 줄이고(큰 그림 가로 1280px·작은 그림 480px, WebP), 영상은 유튜브 링크만 받는다.
export function KingdomWrite({ works, me }: { works: { id: string; title: string }[]; me: MyWriterCard }) {
  const [state, act, pending] = useActionState<WriteState, FormData>(createPost, {});
  const [pics, setPics] = useState<Pic[]>([]);
  const [yt, setYt] = useState("");
  const [body, setBody] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [kind, setKind] = useState<"meme" | "post">("meme"); // 올리지 못했을 때도 고른 종류가 남아 있게 직접 기억한다
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false); // 그림을 끌어 칸 위에 올린 상태
  const input = useRef<HTMLInputElement>(null);

  async function addFiles(files: File[]) {
    if (!files.length || busy) return;
    if (files.some((f) => !f.type.startsWith("image/"))) return setErr("그림 파일만 놓을 수 있어요. 영상은 유튜브 링크로 붙여 주세요.");
    setErr("");
    setBusy(true);
    try {
      const room = 4 - pics.length - (yt.trim() ? 1 : 0);
      if (files.length > room) throw new Error("그림과 영상은 합쳐서 네 개까지 올릴 수 있어요.");
      const next: Pic[] = [];
      for (const f of files) {
        const [full, thumb] = await Promise.all([compressToWebp(f, 1280, 0.82), compressToWebp(f, 480, 0.8)]);
        if (full.size > 1024 * 1024) throw new Error("압축해도 1MB가 넘는 그림이 있어요. 더 작은 그림을 골라 주세요.");
        next.push({ full, thumb, url: URL.createObjectURL(thumb) });
      }
      setPics((p) => [...p, ...next]);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "그림을 줄이지 못했어요.");
    } finally {
      setBusy(false);
    }
  }
  // React가 폼을 저절로 비우면 고른 종류와 태그가 화면에서 풀린다. 그래서 action 대신 직접 보낸다
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr("");
    pics.forEach((p, i) => {
      fd.set(`full_${i}`, new File([p.full], `full_${i}.webp`, { type: "image/webp" }));
      fd.set(`thumb_${i}`, new File([p.thumb], `thumb_${i}.webp`, { type: "image/webp" }));
    });
    startTransition(() => act(fd));
  }
  const toggleWork = (id: string) => setPicked((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));
  const msg = err || state.message;
  const word = kind === "meme" ? "밈" : "글";
  const nat = NATION_STYLE[me.nation?.lineage ?? "etc"] ?? NATION_STYLE.etc;
  const avBg = AVATAR_BG[me.nation?.lineage ?? "etc"] ?? AVATAR_BG.etc;
  const natName = me.nation?.name ?? "소속 없음";
  const ytId = parseYoutubeId(yt.trim());
  const cover = pics[0]?.url ?? (ytId ? ytThumb(ytId) : null);
  const tags = works.filter((w) => picked.includes(w.id));
  return (
    <form onSubmit={submit}>
      <div className="kw-top">
        <h1>글쓰기</h1>
        <div className="kw-actions">
          <Link href="/kingdom" className="kd-btng cancel">취소</Link>
          <button type="submit" className="kd-btn" disabled={pending || busy}>{pending ? "올리는 중…" : "올리기"}</button>
        </div>
      </div>
      {msg && <p role="alert" className="kw-err">{msg}</p>}
      <div className="kw-grid">
        <div className="kw-col">
          <section className="kw-card">
            <h2>무엇을 올리나요?</h2>
            <div className="kw-kinds" role="radiogroup" aria-label="글 종류">
              <label><input type="radio" name="kind" value="meme" checked={kind === "meme"} onChange={() => setKind("meme")} /><b>밈</b><span>짤·짧은 영상</span></label>
              <label><input type="radio" name="kind" value="post" checked={kind === "post"} onChange={() => setKind("post")} /><b>글</b><span>감상·고증 이야기</span></label>
            </div>
          </section>
          <section className="kw-card kw-body">
            <div className="kw-media">
              <button
                type="button"
                className={over ? "kw-drop over" : "kw-drop"}
                disabled={busy}
                onClick={() => input.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); void addFiles(Array.from(e.dataTransfer.files)); }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 15l5-5 4 4 3-3 6 5" /></svg>
                <b>{busy ? "그림을 줄이는 중…" : `${word} 이미지를 끌어다 놓으세요`}</b>
                <span>눌러서 고를 수도 있어요. 영상과 합쳐 네 개까지</span>
              </button>
              <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; void addFiles(f); }} aria-label="그림 고르기" />
              <div className="kw-att">
                <div className={pics.length < 2 ? "kw-thumbs one" : "kw-thumbs"}>
                  {pics.length === 0 && <div>붙인 그림이 여기에 보여요</div>}
                  {pics.map((p, i) => (
                    <div key={p.url}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={`올릴 그림 ${i + 1}`} />
                      <button type="button" aria-label={`그림 ${i + 1} 빼기`} onClick={() => setPics((l) => l.filter((_, k) => k !== i))}><span aria-hidden="true">×</span></button>
                    </div>
                  ))}
                </div>
                <input type="url" name="youtube" value={yt} onChange={(e) => setYt(e.target.value)} placeholder="영상은 유튜브 링크" aria-label="유튜브 링크(영상 파일은 올릴 수 없어요)" />
              </div>
            </div>
            <textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} placeholder={kind === "meme" ? "밈에 붙일 한마디를 적어 보세요." : "떠오른 생각을 적어 보세요."} aria-label="글 내용" required />
            <span className="kw-count">{body.length}/2000자</span>
            {works.length > 0 && (
              <>
                <h2 className="s">어느 스토리 {kind === "meme" ? "밈인가요?" : "이야기인가요?"} <span>세 개까지</span></h2>
                <div className="kw-chips">
                  {works.map((w) => (
                    <label key={w.id}>
                      <input type="checkbox" name="works" value={w.id} checked={picked.includes(w.id)} onChange={() => toggleWork(w.id)} />
                      #{w.title}
                    </label>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
        <aside className="kw-col" style={{ gap: 16 }} aria-label="내 정보와 미리 보기">
          <section className="kw-side">
            <div className="who">
              <span className="av" aria-hidden="true" style={{ borderColor: nat.c, background: avBg }} />
              <span><b>{me.nickname}</b><span className="role">{natName} 프로듀서</span></span>
            </div>
            <div className="nums">
              <div><span>올린 밈</span><b>{me.memes}</b></div>
              <div><span>받은 좋아요</span><b>{me.likes}</b></div>
            </div>
            {me.faction && (
              <div className="kd-line">
                <span>이번 주 진영전</span>
                <span className="bar"><i style={{ width: `${me.faction.ratio}%` }} /></span>
                <span>{me.faction.rank ? `${natName} ${me.faction.rank}위` : "활동 없음"}</span>
              </div>
            )}
            <span className="tip">이 {word}을 올리면 {natName} 점수에 더해지고, 내 프로필에 쌓여요.</span>
          </section>
          <section className="kw-card kw-prev">
            <h2 className="s">미리 보기</h2>
            <article>
              <div className="hd">
                <span className="av" aria-hidden="true" style={{ borderColor: nat.c, background: avBg }} />
                <b>{me.nickname}</b>
                <span className="kd-nat sm" style={{ borderColor: nat.c, color: nat.t }}>{natName}</span>
                <span className="t">방금</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <div className="m">{cover ? <img src={cover} alt="" /> : "이미지·영상"}</div>
              <p>{body.trim() || "적고 있는 글이 여기에 보여요."}</p>
              {tags.length > 0 && <span className="tags">{tags.map((w) => `#${w.title}`).join("  ")}</span>}
            </article>
          </section>
        </aside>
      </div>
    </form>
  );
}

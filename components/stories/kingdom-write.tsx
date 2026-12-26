"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { createPost, type WriteState } from "@/app/actions/kingdom";
import { compressToWebp } from "@/lib/image-compress";

type Pic = { full: Blob; thumb: Blob; url: string };

// 킹덤 글쓰기 칸. 그림은 올리기 전에 브라우저에서 줄이고(큰 그림 가로 1280px·작은 그림 480px, WebP), 영상은 유튜브 링크만 받는다.
export function KingdomWrite({ works, nickname, natName }: { works: { id: string; title: string }[]; nickname: string; natName: string }) {
  const [state, act, pending] = useActionState<WriteState, FormData>(createPost, {});
  const [pics, setPics] = useState<Pic[]>([]);
  const [yt, setYt] = useState("");
  const [body, setBody] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [kind, setKind] = useState<"meme" | "post">("meme"); // 올리지 못했을 때도 고른 종류가 남아 있게 직접 기억한다
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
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
  return (
    <form onSubmit={submit} className="kw-main" style={{ padding: 0 }}>
      <div className="kw-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="kw-card">
            <h2>무엇을 올리나요?</h2>
            <div className="kw-kinds" role="radiogroup" aria-label="글 종류">
              <label><input type="radio" name="kind" value="meme" checked={kind === "meme"} onChange={() => setKind("meme")} />밈</label>
              <label><input type="radio" name="kind" value="post" checked={kind === "post"} onChange={() => setKind("post")} />글</label>
            </div>
          </section>
          <section className="kw-card">
            <h2>그림과 영상 <span style={{ fontWeight: 400, fontSize: 12 }}>(합쳐서 최대 4개)</span></h2>
            <button type="button" className="kw-drop" onClick={() => input.current?.click()} disabled={busy}>
              <b>{busy ? "그림을 줄이는 중…" : "그림 올리기"}</b>
              <span>올리기 전에 브라우저에서 자동으로 줄여요</span>
            </button>
            <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={onFiles} aria-label="그림 고르기" />
            {pics.length > 0 && (
              <div className="kw-thumbs">
                {pics.map((p, i) => (
                  <div key={p.url}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={`올릴 그림 ${i + 1}`} />
                    <button type="button" aria-label={`그림 ${i + 1} 빼기`} onClick={() => setPics((l) => l.filter((_, k) => k !== i))}>✕</button>
                  </div>
                ))}
              </div>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              유튜브 링크 (영상 파일은 올릴 수 없고 링크만 붙일 수 있어요)
              <input type="url" name="youtube" value={yt} onChange={(e) => setYt(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
            </label>
          </section>
          <section className="kw-card">
            <h2>글 내용</h2>
            <textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} placeholder="떠오른 생각을 적어 주세요" aria-label="글 내용" required />
            <span className="kw-count">{body.length} / 2000</span>
          </section>
          {works.length > 0 && (
            <section className="kw-card">
              <h2>어느 스토리 이야기인가요? <span style={{ fontWeight: 400, fontSize: 12 }}>(최대 3개)</span></h2>
              <div className="kw-chips">
                {works.map((w) => (
                  <label key={w.id}>
                    <input type="checkbox" name="works" value={w.id} checked={picked.includes(w.id)} onChange={() => toggleWork(w.id)} />
                    #{w.title}
                  </label>
                ))}
              </div>
            </section>
          )}
          {msg && <p role="alert" className="kw-err">{msg}</p>}
          <div className="kw-actions">
            <Link href="/kingdom" className="cancel">취소</Link>
            <button type="submit" className="kd-btnp" disabled={pending || busy}>{pending ? "올리는 중…" : "올리기"}</button>
          </div>
        </div>
        <aside className="kw-side" aria-label="내 정보">
          <b>{nickname}</b>
          <span>{natName} 프로듀서</span>
          <span>올린 글은 킹덤 피드와 내 프로필에 모여요.</span>
          <Link href="/producers/edit">프로필 꾸미기</Link>
        </aside>
      </div>
    </form>
  );
}

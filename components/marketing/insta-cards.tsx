"use client";

import { useEffect, useRef, useState } from "react";
import { CARD_TEXT_MAX } from "@/lib/marketing/editions";

// 인스타그램 카드 그림(1080×1350). 표지 1장 + 글 여러 장 + 마지막 1장을 브라우저에서 그려 그림 파일로 저장한다.
const W = 1080;
const H = 1350;
type Card = { kind: "cover" | "text" | "end"; text: string };
type Font = { serif: string; sans: string };

const fonts = (): Font => {
  const s = getComputedStyle(document.documentElement);
  const pick = (v: string, d: string) => s.getPropertyValue(v).trim() || d;
  return { serif: pick("--font-noto-sans", "sans-serif"), sans: pick("--font-noto-sans", "sans-serif") };
};

// 낱말이 끊기지 않게 줄을 나눈다. 한 낱말이 한 줄보다 길 때만 글자에서 나눈다.
function wrapLines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  for (const raw of text.split("\n")) {
    let line = "";
    for (const word of raw.split(/(\s+)/)) {
      if (ctx.measureText(line + word).width <= width) { line += word; continue; }
      if (line.trim()) out.push(line.trimEnd());
      line = word.trimStart();
      while (ctx.measureText(line).width > width) {
        let n = line.length;
        while (n > 1 && ctx.measureText(line.slice(0, n)).width > width) n -= 1;
        out.push(line.slice(0, n));
        line = line.slice(n);
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}

const images = new Map<string, Promise<HTMLImageElement | null>>();
const loadImage = (url: string) => {
  const have = images.get(url);
  if (have) return have;
  const p = new Promise<HTMLImageElement | null>((done) => {
    const im = new Image();
    im.crossOrigin = "anonymous"; // 이 값이 있어야 그린 그림을 파일로 저장할 수 있다
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = url;
  });
  images.set(url, p);
  return p;
};

async function draw(cv: HTMLCanvasElement, card: Card, p: { title: string; subtitle: string; cover: string | null; page: string }) {
  const f = fonts();
  // 대체 글꼴(이름 뒤쪽)은 기기에 없으면 오류를 내므로 첫 글꼴만 부른다. 글자 조각이 모두 와야 한 장 안에서 글꼴이 섞이지 않는다
  const first = (x: string) => x.split(",")[0];
  await Promise.allSettled([document.fonts.load(`700 56px ${first(f.serif)}`, card.text + p.title), document.fonts.load(`700 34px ${first(f.sans)}`, `${p.title}${p.subtitle}${p.page}`)]);
  const im = card.kind === "cover" && p.cover ? await loadImage(p.cover) : null;
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  cv.width = W;
  cv.height = H;
  ctx.textBaseline = "alphabetic";
  if (card.kind === "cover") {
    ctx.fillStyle = "#2a2025";
    ctx.fillRect(0, 0, W, H);
    if (im) {
      const k = Math.max(W / im.width, H / im.height);
      ctx.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
      const g = ctx.createLinearGradient(0, H * 0.35, 0, H);
      g.addColorStop(0, "rgba(42,32,37,0)");
      g.addColorStop(1, "rgba(42,32,37,.88)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = "#fff";
    ctx.font = `700 84px ${f.serif}`;
    const lines = wrapLines(ctx, p.title, W - 180).slice(0, 4);
    const top = im ? H - 190 - (lines.length - 1) * 112 : H / 2 - ((lines.length - 1) * 112) / 2;
    lines.forEach((l, i) => ctx.fillText(l, 90, top + i * 112));
    ctx.font = `700 40px ${f.sans}`;
    ctx.fillStyle = "#f5ecf0";
    ctx.fillText(p.subtitle, 90, top + (lines.length - 1) * 112 + 84);
    return;
  }
  const end = card.kind === "end";
  ctx.fillStyle = end ? "#a61e5c" : "#faf7f8";
  ctx.fillRect(0, 0, W, H);
  let size = end ? 60 : 52;
  let lines: string[] = [];
  for (; size > 26; size -= 2) {
    ctx.font = `700 ${size}px ${f.serif}`;
    lines = wrapLines(ctx, card.text, W - 200);
    if (lines.length * size * 1.75 <= H - 340) break;
  }
  const lh = size * 1.75;
  ctx.fillStyle = end ? "#fff" : "#2a2025";
  const y = (H - 80 - (lines.length - 1) * lh) / 2 + size / 3;
  lines.forEach((l, i) => ctx.fillText(l, 100, y + i * lh));
  ctx.font = `700 30px ${f.sans}`;
  ctx.fillStyle = end ? "#f5ecf0" : "#a61e5c";
  ctx.fillText(p.title, 100, H - 90, W - 320);
  ctx.textAlign = "right";
  ctx.fillText(p.page, W - 100, H - 90);
  ctx.textAlign = "left";
}

// 인스타그램에 올릴 JPEG 그림들. 서버의 자리 이름·장수와 같게 만든다(표지 1 + 글 최대 8 + 마지막 1)
export async function cardBlobs({ title, subtitle, cover, parts, caption }: { title: string; subtitle: string; cover: string | null; parts: string[]; caption: string }): Promise<Blob[]> {
  const linkLine = caption.split("\n").filter((x) => x.trim()).pop() ?? "";
  const cards: Card[] = [{ kind: "cover", text: "" }, ...parts.filter((x) => x.trim()).slice(0, CARD_TEXT_MAX).map((text): Card => ({ kind: "text", text })), { kind: "end", text: linkLine }];
  const out: Blob[] = [];
  for (let n = 0; n < cards.length; n += 1) {
    const cv = document.createElement("canvas");
    await draw(cv, cards[n], { title, subtitle, cover, page: `${n + 1}/${cards.length}` });
    const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/jpeg", 0.9));
    if (!blob) throw new Error("blob");
    out.push(blob);
  }
  return out;
}

export function InstaCards({ title, subtitle, cover, parts, linkLine }: { title: string; subtitle: string; cover: string | null; parts: string[]; linkLine: string }) {
  const cards: Card[] = [{ kind: "cover", text: "" }, ...parts.filter((x) => x.trim()).map((text): Card => ({ kind: "text", text })), { kind: "end", text: linkLine }];
  const [at, setAt] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const i = Math.min(at, cards.length - 1);
  const card = cards[i];
  const page = `${i + 1}/${cards.length}`;
  useEffect(() => {
    // 화면 밖 캔버스에 다 그린 뒤 한 번에 옮긴다(빠르게 넘겨도 앞 장이 뒤늦게 덮어쓰지 않게)
    let live = true;
    const off = document.createElement("canvas");
    void draw(off, { kind: card.kind, text: card.text }, { title, subtitle, cover, page }).then(() => {
      const cv = ref.current;
      if (!live || !cv) return;
      cv.width = W;
      cv.height = H;
      cv.getContext("2d")?.drawImage(off, 0, 0);
    });
    return () => { live = false; };
  }, [card.kind, card.text, title, subtitle, cover, page]);

  const save = async () => {
    setBusy(true);
    setNote("");
    try {
      const files: File[] = [];
      for (let n = 0; n < cards.length; n += 1) {
        const cv = document.createElement("canvas");
        await draw(cv, cards[n], { title, subtitle, cover, page: `${n + 1}/${cards.length}` });
        const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/png"));
        if (!blob) throw new Error("blob");
        files.push(new File([blob], `${title.replace(/[^\p{L}\p{N}]+/gu, "-")}-${String(n + 1).padStart(2, "0")}.png`, { type: "image/png" }));
      }
      // 휴대폰은 공유 창에서 사진첩이나 인스타그램으로 바로 보내고, 컴퓨터는 파일로 내려받는다
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) {
        await navigator.share({ files });
      } else {
        for (const f of files) {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(f);
          a.download = f.name;
          a.click();
          await new Promise((ok) => window.setTimeout(ok, 250));
          URL.revokeObjectURL(a.href);
        }
        setNote(`카드 ${files.length}장을 저장했어요. 브라우저가 여러 파일을 받아도 되는지 물으면 허용해 주세요.`);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("그림을 저장하지 못했어요. 다시 눌러 주세요.");
    }
    setBusy(false);
  };

  return (
    <div className="c" style={{ gap: 10 }}>
      <div className="mk-canvas">
        <canvas ref={ref} role="img" aria-label={`카드 ${page}. ${card.kind === "cover" ? `${title} ${subtitle}` : card.text}`} />
        <span>{page}</span>
        <button type="button" aria-label="앞 카드" style={{ left: 10 }} disabled={i === 0} onClick={() => setAt(i - 1)}><svg className="sv" width="20" height="20" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6" /></svg></button>
        <button type="button" aria-label="다음 카드" style={{ right: 10 }} disabled={i === cards.length - 1} onClick={() => setAt(i + 1)}><svg className="sv" width="20" height="20" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" /></svg></button>
      </div>
      <button type="button" className="btnp" onClick={save} disabled={busy}>{busy ? "그리고 있어요…" : `카드 그림 ${cards.length}장 저장하기`}</button>
      {note && <p role="status" className="xs">{note}</p>}
    </div>
  );
}

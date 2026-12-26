// 채널별 판의 모양과 한도. 글은 AI가 채널에 맞게 각색하고(lib/ai/adapt.ts), 여기서는 그 결과를 채널 한도에 맞춘다(fitEdition).
// 화면·서버가 함께 쓰는 순수 함수라 DB나 네트워크를 부르지 않는다(tests/unit/marketing-editions.test.ts).
import type { Channel, ChannelRule } from "./types";

export const CARD_CHARS = 170; // 인스타그램 카드 한 장에 읽기 편하게 들어가는 글자 수
export const CARD_TEXT_MAX = 8; // 표지 1장 + 글 8장 + 마지막 1장 = 10장
export const THREAD_CHARS = 480; // 스레드(Threads)는 글 하나에 500자까지라 여유를 둔다
export const THREAD_FIRST = 390; // 첫 글에는 추적 링크도 들어가 그만큼 비워 둔다(미리보기 사이트 주소는 80자를 넘는다)
export const THREAD_MAX = 10;
export const X_CHARS = 280; // X는 글 하나에 280까지이고 한글은 한 글자를 2로, 주소는 길이와 상관없이 23으로 센다(docs.x.com/fundamentals/counting-characters)
export const X_MAX = 10;
export const YOUTUBE_TITLE = 100;
export const DEFAULT_LINK_TEXT: Record<Channel, string> = {
  instagram: "이어지는 이야기는 프로필 링크에서 볼 수 있어요.",
  threads: "이어지는 이야기는 여기에서 볼 수 있어요.",
  youtube: "이어지는 이야기는 여기에서 볼 수 있어요.",
  x: "이어지는 이야기는 여기에서 볼 수 있어요.",
};

export type Source = { heading: string; workTitle: string; subtitle: string; intro: string; paragraphs: string[]; genres: string[] };
export type Edition = { channel: Channel; title: string; parts: string[]; caption: string; hashtags: string };

export const charCount = (s: string) => Array.from(s).length;
// 스레드가 세는 방식: 이모지는 글자 수가 아니라 바이트 수로 센다(developers.facebook.com/docs/threads/posts)
const EMOJI = /\p{Extended_Pictographic}/u;
export const threadsCount = (s: string) => Array.from(s).reduce((n, ch) => n + (ch > "\u00ff" && EMOJI.test(ch) ? new TextEncoder().encode(ch).length : 1), 0);

// X가 세는 방식(twitter-text 기본 설정): 영문·숫자·기본 문장부호는 1, 한글을 포함한 나머지는 2, 주소는 23.
// 이모지 여러 글자가 합쳐진 것은 X보다 많이 셀 수 있다(넘치는 일이 없게 넉넉한 쪽이다).
const xLight = (c: number) => c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247);
export function xCount(s: string): number {
  const text = s.normalize("NFC").replace(/https?:\/\/[^\s]+/g, "a".repeat(23));
  return Array.from(text).reduce((n, ch) => n + (xLight(ch.codePointAt(0)!) ? 1 : 2), 0);
}
// 이어지는 글로 올리는 채널의 글 하나 한도. 없는 채널은 null
export const POST_LIMIT: Partial<Record<Channel, { max: number; count: (s: string) => number }>> = {
  threads: { max: 500, count: threadsCount },
  x: { max: X_CHARS, count: xCount },
};

// 문장 끝(마침표·물음표·느낌표·말줄임표와 뒤따르는 닫는 따옴표) 뒤에서 자른다. 붙이면 원문이 그대로 나온다.
export function sentences(text: string): string[] {
  return text.match(/[^.!?…\n]*(?:[.!?…]+[」』”’"')\]]*\s*|\n+|$)/g)?.filter((s) => s !== "") ?? [];
}

// 문장이 끊기지 않게 limit 안으로 묶는다(count = 그 채널이 글자를 세는 방식). 한 문장이 limit보다 길 때만 띄어쓰기에서(없으면 글자 수로) 나눈다.
export function splitText(paragraphs: string[], limit: number, count: (s: string) => number = charCount): string[] {
  const out: string[] = [];
  let cur = "";
  const flush = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = "";
  };
  for (const p of paragraphs) {
    const para = p.trim();
    if (!para) continue;
    if (cur && count(`${cur}\n\n${para}`) <= limit) {
      cur = `${cur}\n\n${para}`;
      continue;
    }
    if (count(para) <= limit) {
      flush();
      cur = para;
      continue;
    }
    flush();
    for (const s of sentences(para)) {
      if (count(cur + s.trimEnd()) <= limit) {
        cur += s;
        continue;
      }
      flush();
      let rest = s;
      while (count(rest.trimEnd()) > limit) {
        const chars = Array.from(rest);
        let n = Math.min(limit, chars.length);
        while (n > 1 && count(chars.slice(0, n).join("")) > limit) n -= 1;
        const head = chars.slice(0, n).join("");
        const cut = head.lastIndexOf(" ") > head.length / 2 ? head.lastIndexOf(" ") : head.length;
        out.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trimStart();
      }
      cur = rest;
    }
  }
  flush();
  return out;
}

// 작품 제목과 장르만으로 해시태그를 만든다(새 말을 지어내지 않는다)
export function defaultHashtags(src: Pick<Source, "workTitle" | "genres">): string {
  const tag = (s: string) => s.replace(/[^\p{L}\p{N}_]/gu, "");
  return Array.from(new Set([src.workTitle, ...src.genres].map(tag).filter(Boolean))).slice(0, 8).map((t) => `#${t}`).join(" ");
}

const cut = (s: string, n: number) => Array.from(s).slice(0, n).join("");

// AI가 쓴 글을 채널 한도에 맞춘다: 주소와 쓸 수 없는 글자를 빼고, 한도를 넘는 글만 문장에서 나눈다.
// 링크 문구와 해시태그는 창작자가 저장해 둔 채널 규칙(「다음에도 이렇게」)이 있으면 그것을 먼저 쓴다.
export type Draft = { title: string; parts: string[]; caption: string; hashtags: string[] };
const tidy = (s: string) => s.replace(/\r\n?/g, "\n").replace(/。/g, ".").replace(/，/g, ",").replace(/https?:\/\/\S+|www\.\S+/gi, "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
export function fitEdition(channel: Channel, src: Pick<Source, "heading" | "workTitle" | "genres">, d: Draft, rule?: Pick<ChannelRule, "link_text" | "hashtags">): Edition {
  const parts = d.parts.map(tidy).filter(Boolean);
  const each = (limit: number, max: number, count = charCount, first = limit) => parts.flatMap((p, i) => splitText(p.split(/\n{2,}/), i ? limit : first, count)).slice(0, max);
  const lines = tidy(d.caption).split("\n").map((x) => x.trim()).filter(Boolean);
  const link = rule?.link_text || lines.pop() || DEFAULT_LINK_TEXT[channel];
  const tag = (s: string) => s.replace(/[^\p{L}\p{N}_]/gu, "");
  const tags = [...defaultHashtags(src).split(" "), ...(rule?.hashtags ?? "").split(/\s+/), ...d.hashtags.map((t) => `#${tag(t)}`)].filter((t) => t.length > 1);
  const hashtags = cut(Array.from(new Set(tags)).slice(0, 15).join(" "), 500);
  const title = channel === "youtube" ? cut(tidy(d.title).replace(/\n/g, " ") || src.heading, YOUTUBE_TITLE) : cut(src.heading, 120);
  if (channel === "instagram") return { channel, title, parts: each(CARD_CHARS, CARD_TEXT_MAX), caption: cut([...lines, cut(link, 200)].join("\n"), 2000), hashtags };
  const one = cut(link, 100).replace(/\n/g, " ");
  if (channel === "threads") return { channel, title, parts: each(THREAD_CHARS, THREAD_MAX, threadsCount, THREAD_FIRST), caption: one, hashtags };
  if (channel === "x") return { channel, title, parts: each(X_CHARS, X_MAX, xCount), caption: one, hashtags };
  return { channel, title, parts: [cut(parts.join("\n\n"), 3000)].filter(Boolean), caption: one, hashtags };
}

// 채널에 붙여 넣을 완성본 글. link = 추적 링크 주소
export function copyText(channel: Channel, e: Pick<Edition, "title" | "parts" | "caption" | "hashtags">, link: string): string {
  const join = (...x: string[]) => x.filter((s) => s.trim()).join("\n\n");
  if (channel === "instagram") return join(e.caption, e.hashtags); // 인스타그램 소개 문구의 주소는 눌리지 않아 넣지 않는다
  if (channel === "threads" || channel === "x") return threadPosts(channel, e, link).join("\n\n");
  return join(...e.parts, `${e.caption}\n${link}`, e.hashtags);
}

// 스레드 첫 글에 함께 붙는 주제 태그(첫 해시태그). 카드에 보이는 것과 실제로 올리는 것이 같도록 여기서만 만든다
export const threadsTopic = (hashtags: string) => (hashtags.trim().split(/\s+/)[0] ?? "").replace(/[#.&]/g, "").slice(0, 50);

// 스레드와 X: 이어지는 글들. 마지막 글에 링크 문구와 추적 링크를 붙인다.
// 스레드는 첫 글에도 같은 링크를 붙인다. 끝에만 있으면 글을 한 번 눌러 펼쳐야 링크가 보인다(2026-12-26 아키텍터 결정)
export function threadPosts(channel: Channel, e: Pick<Edition, "parts" | "caption">, link: string): string[] {
  const parts = channel === "threads" ? e.parts.map((p, i) => (i ? p : `${p}\n\n${link}`)) : e.parts;
  return [...parts, `${e.caption}\n${link}`.trim()];
}

// 올린 글 주소에서 계정 이름(@ 없이). 스레드 글 주소가 아니면 null
export const threadsHandle = (url: string | null): string | null => /^https:\/\/(?:www\.)?threads\.(?:com|net)\/@([A-Za-z0-9._]{1,60})\/post\//.exec(url ?? "")?.[1] ?? null;

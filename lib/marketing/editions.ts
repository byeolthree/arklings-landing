// 채널별 판 만들기. 원문의 문장과 순서를 그대로 두고 채널에 맞게 나누기만 한다(문장을 새로 쓰거나 고치지 않는다).
// 화면·서버가 함께 쓰는 순수 함수라 DB나 네트워크를 부르지 않는다(tests/unit/marketing-editions.test.ts).
import type { Channel, ChannelRule } from "./types";

export const CARD_CHARS = 170; // 인스타그램 카드 한 장에 읽기 편하게 들어가는 글자 수
export const CARD_TEXT_MAX = 8; // 표지 1장 + 글 8장 + 마지막 1장 = 10장
export const THREAD_CHARS = 480; // 스레드(Threads)는 글 하나에 500자까지라 여유를 둔다
export const THREAD_MAX = 6;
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

// X가 세는 방식(twitter-text 기본 설정): 영문·숫자·기본 문장부호는 1, 한글을 포함한 나머지는 2, 주소는 23.
// 이모지 여러 글자가 합쳐진 것은 X보다 많이 셀 수 있다(넘치는 일이 없게 넉넉한 쪽이다).
const xLight = (c: number) => c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247);
export function xCount(s: string): number {
  const text = s.normalize("NFC").replace(/https?:\/\/[^\s]+/g, "a".repeat(23));
  return Array.from(text).reduce((n, ch) => n + (xLight(ch.codePointAt(0)!) ? 1 : 2), 0);
}
// 이어지는 글로 올리는 채널의 글 하나 한도. 없는 채널은 null
export const POST_LIMIT: Partial<Record<Channel, { max: number; count: (s: string) => number }>> = {
  threads: { max: 500, count: charCount },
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

// upto: 앞에서부터 몇 문단까지 실을지(창작자가 정한다)
export function makeEdition(channel: Channel, src: Source, upto: number, rule?: Pick<ChannelRule, "link_text" | "hashtags">): Edition {
  const body = src.paragraphs.slice(0, Math.max(0, upto));
  const link = rule?.link_text || DEFAULT_LINK_TEXT[channel];
  const own = defaultHashtags(src);
  const hashtags = cut(Array.from(new Set([...own.split(" "), ...(rule?.hashtags ?? "").split(/\s+/)].filter(Boolean))).join(" "), 500);
  const title = cut(src.heading, channel === "youtube" ? YOUTUBE_TITLE : 120);
  const text = body.length ? body : src.intro ? [src.intro] : [];
  if (channel === "instagram") return { channel, title, parts: splitText(text, CARD_CHARS).slice(0, CARD_TEXT_MAX), caption: [src.heading, link].filter(Boolean).join("\n"), hashtags };
  if (channel === "threads") return { channel, title, parts: splitText(text, THREAD_CHARS).slice(0, THREAD_MAX), caption: link, hashtags };
  if (channel === "x") return { channel, title, parts: splitText(text, X_CHARS, xCount).slice(0, X_MAX), caption: link, hashtags };
  return { channel, title, parts: src.intro ? [cut(src.intro, 1000)] : [], caption: link, hashtags };
}

// 채널에 붙여 넣을 완성본 글. link = 추적 링크 주소
export function copyText(channel: Channel, e: Pick<Edition, "title" | "parts" | "caption" | "hashtags">, link: string): string {
  const join = (...x: string[]) => x.filter((s) => s.trim()).join("\n\n");
  if (channel === "instagram") return join(e.caption, e.hashtags); // 인스타그램 소개 문구의 주소는 눌리지 않아 넣지 않는다
  if (channel === "threads" || channel === "x") return threadPosts(e, link).join("\n\n");
  return join(...e.parts, `${e.caption}\n${link}`, e.hashtags);
}

// 스레드와 X: 이어지는 글들. 마지막 글에 링크 문구와 추적 링크를 붙인다
export function threadPosts(e: Pick<Edition, "parts" | "caption">, link: string): string[] {
  return [...e.parts, `${e.caption}\n${link}`.trim()];
}

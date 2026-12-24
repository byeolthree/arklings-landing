import { describe, expect, it } from "vitest";
import { CARD_CHARS, CARD_TEXT_MAX, charCount, copyText, defaultHashtags, makeEdition, sentences, splitText, THREAD_CHARS, threadPosts, X_CHARS, xCount, type Source } from "@/lib/marketing/editions";

const squash = (s: string) => s.replace(/\s+/g, "");
const src: Source = {
  heading: "시험 작품 1화 · 첫 장",
  workTitle: "시험 작품",
  subtitle: "1화",
  intro: "시험 소개",
  paragraphs: Array.from({ length: 12 }, (_, i) => `${i}번 문단이에요. ${"바람이 불었다. ".repeat(12)}「누구냐?」 아무도 답하지 않았다…`),
  genres: ["역사", "로맨스 판타지"],
};

describe("채널별 판", () => {
  it("문장을 나눴다 붙이면 원문 그대로다", () => {
    const t = "첫 문장. 「둘째?」 셋째!\n넷째… 끝에 마침표 없음";
    expect(sentences(t).join("")).toBe(t);
  });
  it("글자를 바꾸거나 빼지 않고 순서대로 나누며 글자 수를 지킨다", () => {
    for (const limit of [CARD_CHARS, THREAD_CHARS, 40]) {
      const parts = splitText(src.paragraphs, limit);
      expect(squash(parts.join(""))).toBe(squash(src.paragraphs.join("")));
      expect(Math.max(...parts.map(charCount))).toBeLessThanOrEqual(limit);
    }
  });
  it("한 문장이 한도보다 길면 띄어쓰기에서, 띄어쓰기가 없으면 글자에서 나눈다", () => {
    expect(splitText([`${"가나다 ".repeat(20)}끝`], 30).every((p) => charCount(p) <= 30)).toBe(true);
    expect(splitText(["가".repeat(100)], 30).map(charCount)).toEqual([30, 30, 30, 10]);
  });
  it("인스타그램은 표지와 마지막 장을 더해 10장을 넘지 않는다", () => {
    expect(makeEdition("instagram", src, 60).parts.length).toBeLessThanOrEqual(CARD_TEXT_MAX);
  });
  it("창작자가 정한 문단까지만 싣는다", () => {
    expect(squash(makeEdition("x", src, 2).parts.join(""))).toBe(squash(src.paragraphs.slice(0, 2).join("")));
    expect(makeEdition("threads", src, 1).parts.join("")).not.toContain("1번 문단");
  });
  it("본문이 없으면 소개를 쓴다", () => {
    expect(makeEdition("x", { ...src, paragraphs: [] }, 5).parts).toEqual(["시험 소개"]);
  });
  it("저장한 규칙의 링크 문구와 해시태그를 쓴다", () => {
    const e = makeEdition("threads", src, 1, { link_text: "다음은 여기", hashtags: "#연재 #역사" });
    expect(e.caption).toBe("다음은 여기");
    expect(e.hashtags).toBe("#시험작품 #역사 #로맨스판타지 #연재");
  });
  it("추적 링크는 스레드·X 마지막 글과 유튜브 설명에 들어가고 인스타그램 문구에는 없다", () => {
    const link = "https://example.test/go/abcdefg";
    const t = makeEdition("threads", src, 2);
    expect(threadPosts(t, link).at(-1)).toContain(link);
    expect(threadPosts(t, link).every((p) => charCount(p) <= 500)).toBe(true);
    const x = threadPosts(makeEdition("x", src, 12), link);
    expect(x.at(-1)).toContain(link);
    expect(x.every((p) => xCount(p) <= X_CHARS)).toBe(true);
    expect(copyText("youtube", makeEdition("youtube", src, 1), link)).toContain(link);
    expect(copyText("instagram", makeEdition("instagram", src, 1), link)).not.toContain(link);
  });
  it("X는 한글을 2, 영문을 1, 주소를 23으로 센다", () => {
    expect(xCount("가".repeat(140))).toBe(280);
    expect(xCount("abc 가")).toBe(6);
    expect(xCount("https://example.test/go/abcdefghijklmnopqrstuvwxyz 가")).toBe(26);
    expect(splitText(["가".repeat(300)], X_CHARS, xCount).map(charCount)).toEqual([140, 140, 20]);
  });
  it("해시태그는 작품 제목과 장르로만 만든다", () => {
    expect(defaultHashtags({ workTitle: "단 하나의 꿈!", genres: ["역사", "역사", ""] })).toBe("#단하나의꿈 #역사");
  });
});

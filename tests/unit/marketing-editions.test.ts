import { describe, expect, it } from "vitest";
import { CARD_CHARS, CARD_TEXT_MAX, charCount, copyText, defaultHashtags, fitEdition, sentences, splitText, THREAD_CHARS, threadPosts, threadsCount, threadsTopic, X_CHARS, xCount, type Draft, type Source } from "@/lib/marketing/editions";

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
  it("스레드 주제는 첫 해시태그에서 만든다", () => {
    expect(threadsTopic("#벽화속의사냥꾼 #액션")).toBe("벽화속의사냥꾼");
    expect(threadsTopic("")).toBe("");
  });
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
  const draft = (d: Partial<Draft> = {}): Draft => ({ title: "", parts: src.paragraphs, caption: "첫 줄\n이어지는 이야기는 여기", hashtags: ["사냥꾼", "#벽 화!"], ...d });
  it("AI가 길게 써도 채널 한도를 지킨다", () => {
    const link = "https://example.test/go/abcdefg";
    expect(fitEdition("instagram", src, draft()).parts.length).toBeLessThanOrEqual(CARD_TEXT_MAX);
    expect(threadPosts("threads", fitEdition("threads", src, draft({ parts: ["가".repeat(3000), "🙂".repeat(300)] })), link).every((p) => threadsCount(p) <= 500)).toBe(true);
    expect(threadPosts("x", fitEdition("x", src, draft()), link).every((p) => xCount(p) <= X_CHARS)).toBe(true);
    expect(charCount(fitEdition("youtube", src, draft({ title: "제".repeat(300) })).title)).toBe(100);
  });
  it("AI가 넣은 주소와 빈 글은 빼고, 한도 안의 글은 그대로 둔다", () => {
    const e = fitEdition("threads", src, draft({ parts: ["첫 글이에요.\n\n둘째 문단。", "  ", "여기로 https://evil.test/x 오세요"] }));
    expect(e.parts).toEqual(["첫 글이에요.\n\n둘째 문단.", "여기로  오세요"]);
  });
  it("저장한 규칙의 링크 문구와 해시태그가 AI보다 먼저다", () => {
    const e = fitEdition("threads", src, draft(), { link_text: "다음은 여기", hashtags: "#연재 #역사" });
    expect(e.caption).toBe("다음은 여기");
    expect(e.hashtags).toBe("#시험작품 #역사 #로맨스판타지 #연재 #사냥꾼 #벽화");
    expect(fitEdition("threads", src, draft({ caption: "" })).caption).toContain("이어지는 이야기");
  });
  it("추적 링크는 스레드·X 마지막 글과 유튜브 설명에 들어가고 인스타그램 문구에는 없다", () => {
    const link = "https://example.test/go/abcdefg";
    for (const c of ["threads", "x"] as const) expect(threadPosts(c, fitEdition(c, src, draft()), link).at(-1)).toContain(link);
    expect(copyText("youtube", fitEdition("youtube", src, draft()), link)).toContain(link);
    expect(copyText("instagram", fitEdition("instagram", src, draft()), link)).not.toContain(link);
  });
  it("스레드는 첫 글에도 링크가 들어가고, 긴 미리보기 주소를 붙여도 500자 안이다", () => {
    const link = `https://${"a".repeat(80)}.test/go/abcdefg`;
    const t = threadPosts("threads", fitEdition("threads", src, draft({ parts: ["가".repeat(3000)] })), link);
    expect(t.map((p) => p.includes(link))).toEqual(t.map((_, i) => i === 0 || i === t.length - 1));
    expect(t.every((p) => threadsCount(p) <= 500)).toBe(true);
    expect(threadPosts("x", { parts: ["하나", "둘"], caption: "끝" }, link).filter((p) => p.includes(link)).length).toBe(1);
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

import { describe, expect, it } from "vitest";
import { CHECK_COUNT, DEFAULT_TITLE, MAX_SLOT_CHARS, MAX_TEXT_CHARS, MAX_TITLE_CHARS, SLOT_COUNT, buildSuggestion, emptyDraft, loglineText, parseDraft, titleOrDefault } from "@/lib/plans";

const valid = () => ({ title: "제목", slots: Array(SLOT_COUNT).fill("내용"), checks: Array(CHECK_COUNT).fill("yes"), edited: null as string | null });

describe("parseDraft", () => {
  it("올바른 값은 통과하고 제목 공백을 정리한다", () => {
    const r = parseDraft({ ...valid(), title: "  제목   하나  " });
    expect(r.ok && r.draft.title).toBe("제목 하나");
  });
  it("줄바꿈 \\r\\n을 \\n으로 바꾼다", () => {
    const r = parseDraft({ ...valid(), slots: ["a\r\nb", ...Array(SLOT_COUNT - 1).fill("")] });
    expect(r.ok && r.draft.slots[0]).toBe("a\nb");
  });
  it.each([
    ["객체 아님", null],
    ["제목 문자 아님", { ...valid(), title: 1 }],
    ["제목이 너무 김", { ...valid(), title: "가".repeat(MAX_TITLE_CHARS + 1) }],
    ["칸 수 틀림", { ...valid(), slots: ["a"] }],
    ["칸이 문자 아님", { ...valid(), slots: [1, ...Array(SLOT_COUNT - 1).fill("")] }],
    ["칸이 너무 김", { ...valid(), slots: ["가".repeat(MAX_SLOT_CHARS + 1), ...Array(SLOT_COUNT - 1).fill("")] }],
    ["확인 수 틀림", { ...valid(), checks: ["yes"] }],
    ["확인 값 틀림", { ...valid(), checks: Array(CHECK_COUNT).fill("maybe") }],
    ["고친 글 문자 아님", { ...valid(), edited: 5 }],
    ["고친 글이 너무 김", { ...valid(), edited: "가".repeat(MAX_TEXT_CHARS + 1) }],
    ["금지 문자", { ...valid(), title: "a\u0000b" }],
  ])("거절: %s", (_n, raw) => expect(parseDraft(raw).ok).toBe(false));
  it("경계값(최대 글자 수)은 통과", () => {
    const r = parseDraft({ ...valid(), title: "가".repeat(MAX_TITLE_CHARS), slots: Array(SLOT_COUNT).fill("가".repeat(MAX_SLOT_CHARS)), edited: "가".repeat(MAX_TEXT_CHARS) });
    expect(r.ok).toBe(true);
  });
});

describe("제안 문장과 제목", () => {
  it("빈 칸은 (칸 이름)으로 채운다", () => expect(buildSuggestion([]).text).toContain("(사건)"));
  it("고친 글이 있으면 그 글을, 없으면 제안 문장을 보여 준다", () => {
    const d = emptyDraft();
    expect(loglineText(d)).toBe(buildSuggestion(d.slots).text);
    expect(loglineText({ ...d, edited: "내 글" })).toBe("내 글");
  });
  it("제목이 없으면 첫 칸 앞 30자, 그것도 없으면 기본 제목", () => {
    expect(titleOrDefault("")).toBe(DEFAULT_TITLE);
    expect(titleOrDefault("  ", { slots: ["가".repeat(40), "", "", "", ""], edited: null })).toBe("가".repeat(30));
  });
});

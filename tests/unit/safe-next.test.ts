import { describe, expect, it } from "vitest";
import { DEFAULT_NEXT, safeNext } from "@/lib/safe-next";

describe("safeNext", () => {
  it.each(["/", "/mypage", "/collab/new?plan=abc", "/portfolio/123#top"])("같은 사이트 안 경로는 통과: %s", (v) => expect(safeNext(v)).toBe(v));
  it.each([
    "https://evil.com", "//evil.com", "/\\evil.com", "\\evil.com", "javascript:alert(1)", "/javascript:alert(1)",
    "%2F%2Fevil.com", "%252F%252Fevil.com", "/a\nb", "", "mypage", "http://evil.com/x",
  ])("다른 곳으로 보낼 수 있는 값은 기본 주소로: %j", (v) => expect(safeNext(v)).toBe(DEFAULT_NEXT));
  it("비었거나 너무 길거나 잘못 인코딩된 값은 기본 주소로", () => {
    expect(safeNext(null)).toBe("/");
    expect(safeNext(undefined)).toBe("/");
    expect(safeNext("/" + "a".repeat(300))).toBe("/");
    expect(safeNext("/%E0%A4%A")).toBe("/");
  });
  it("기본 주소를 바꿀 수 있다", () => expect(safeNext("https://evil.com", "/mypage")).toBe("/mypage"));
});

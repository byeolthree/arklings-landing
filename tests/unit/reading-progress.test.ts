import { describe, expect, it } from "vitest";
import { readingPercent } from "@/lib/reading-progress";

describe("readingPercent", () => {
  it("맨 위는 5, 맨 아래는 100", () => {
    expect(readingPercent(0, 3000, 1000)).toBe(5);
    expect(readingPercent(2000, 3000, 1000)).toBe(100);
  });
  it("가운데는 비율대로(반이면 53)", () => expect(readingPercent(1000, 3000, 1000)).toBe(53));
  it("범위를 넘는 스크롤(바운스)은 5~100 안으로 묶는다", () => {
    expect(readingPercent(-50, 3000, 1000)).toBe(5);
    expect(readingPercent(5000, 3000, 1000)).toBe(100);
  });
  it("글이 화면보다 짧으면 5", () => expect(readingPercent(0, 800, 1000)).toBe(5));
});

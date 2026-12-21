import { describe, expect, it } from "vitest";
import { periodText, priceText } from "@/lib/passes";

describe("이용권 값 글자", () => {
  it("가격은 쉼표와 원, 기간 없으면 제한 없음", () => {
    expect(priceText(0)).toBe("0원");
    expect(priceText(12345)).toBe("12,345원");
    expect(periodText(null)).toBe("기간 제한 없음");
    expect(periodText(30)).toBe("30일");
  });
});

import { describe, expect, it } from "vitest";
import { isStale, parseAnswer, parseFaq, parseLegal, parseProduct, parseShareReward, parseText } from "@/lib/admin/settings";

const mk = (o: Record<string, string>) => (k: string) => o[k] ?? "";

describe("이용권 상품 칸", () => {
  it("정상 값 통과, 기간은 비워도 된다", () => {
    const v = parseProduct(mk({ name: "한 달 이용권", price_won: "3900", credits: "10", sort_order: "1" })).value;
    expect(v?.duration_days).toBeNull();
    expect(v?.price_won).toBe(3900);
  });
  it("오류를 거른다", () => {
    expect(parseProduct(mk({ name: "", price_won: "1" })).error).toBeTruthy();
    expect(parseProduct(mk({ name: "a", price_won: "-1" })).error).toMatch(/가격/);
    expect(parseProduct(mk({ name: "a", price_won: "1.5" })).error).toMatch(/가격/);
    expect(parseProduct(mk({ name: "a", price_won: "1", duration_days: "0" })).error).toMatch(/기간/);
    expect(parseProduct(mk({ name: "a<", price_won: "1" })).error).toBeTruthy();
    expect(parseProduct(mk({ name: "a", price_won: "1", credits: "-3" })).error).toMatch(/크레딧/);
  });
});

describe("FAQ·고정 문구·약관·답변", () => {
  it("FAQ", () => {
    expect(parseFaq(mk({ question: "Q", answer: "A" })).value?.sort_order).toBe(0);
    expect(parseFaq(mk({ question: "Q", answer: "" })).error).toBeTruthy();
  });
  it("고정 문구: 자리 이름 규칙, 이어보기 문구는 A2로", () => {
    expect(parseText(mk({ key: "capture_warning", body: "캡처 금지" })).value?.key).toBe("capture_warning");
    expect(parseText(mk({ key: "Bad Key", body: "x" })).error).toMatch(/자리 이름/);
    expect(parseText(mk({ key: "home_resume_prompt", body: "x" })).error).toMatch(/홈 화면/);
  });
  it("약관: 종류와 본문", () => {
    expect(parseLegal(mk({ kind: "terms", body: "본문" })).value?.kind).toBe("terms");
    expect(parseLegal(mk({ kind: "x", body: "본문" })).error).toBeTruthy();
    expect(parseLegal(mk({ kind: "terms", body: "" })).error).toBeTruthy();
  });
  it("답변", () => {
    expect(parseAnswer(mk({ answer: "감사합니다" })).value).toBe("감사합니다");
    expect(parseAnswer(mk({ answer: "<b>" })).error).toBeTruthy();
  });
});

describe("오래된 문의", () => {
  it("3일 넘으면 true", () => {
    const now = new Date("2026-12-20T00:00:00Z");
    expect(isStale("2026-12-16T00:00:00Z", now)).toBe(true);
    expect(isStale("2026-12-18T00:00:00Z", now)).toBe(false);
  });
});

describe("공유 보상 두 칸", () => {
  it("정상 값 통과, 0은 지급 안 함, 상한 비우면 제한 없음(null)", () => {
    expect(parseShareReward(mk({ credits: "5", daily_cap: "3" })).value).toEqual({ credits: 5, daily_cap: 3 });
    expect(parseShareReward(mk({ credits: "0", daily_cap: "" })).value).toEqual({ credits: 0, daily_cap: null });
  });
  it("음수·소수·빈칸·글자를 칸별로 거른다", () => {
    expect(parseShareReward(mk({ credits: "-1" })).errors?.credits).toBeTruthy();
    expect(parseShareReward(mk({ credits: "1.5" })).errors?.credits).toBeTruthy();
    expect(parseShareReward(mk({ credits: "" })).errors?.credits).toBeTruthy();
    expect(parseShareReward(mk({ credits: "abc" })).errors?.credits).toBeTruthy();
    expect(parseShareReward(mk({ credits: "1", daily_cap: "0" })).errors?.daily_cap).toBeTruthy();
    expect(parseShareReward(mk({ credits: "1", daily_cap: "-2" })).errors?.daily_cap).toBeTruthy();
    expect(parseShareReward(mk({ credits: "1", daily_cap: "2.5" })).errors?.daily_cap).toBeTruthy();
    expect(parseShareReward(mk({ credits: "1000001" })).errors?.credits).toBeTruthy();
    expect(parseShareReward(mk({ credits: "-1", daily_cap: "0" })).errors).toHaveProperty("daily_cap");
  });
});

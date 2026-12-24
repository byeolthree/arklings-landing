import { describe, expect, it } from "vitest";
import { compareText, dayTimeText, farthestGoal, goalText, isQuietHour, lastDays, metricRate, monthRange, prevMonth, rangeText, rate, rateText } from "@/lib/marketing/numbers";
import type { Report } from "@/lib/marketing/types";

const r: Report = { visits: 920, visitors: 700, opened: 690, finished: 414, finishedWithNext: 384, wentNext: 207, joined: 42, again: 140, views: null, viewVisits: 0, channels: [], posts: [] };

describe("성적 숫자", () => {
  it("분모가 100 미만이면 %로 말하지 않는다", () => {
    expect(rateText(rate(45, 78))).toBe("78 중 45");
    expect(rateText(rate(60, 100))).toBe("60.0%");
  });
  it("적지 않은 조회수는 0이 아니라 빈칸이다", () => {
    expect(metricRate(r, "inflow")).toBeNull();
    expect(rateText(metricRate(r, "inflow"))).toBe("-");
    expect(rateText(rate(0, 0))).toBe("-");
  });
  it("지표마다 정한 분모로 나눈다", () => {
    expect(metricRate(r, "complete")?.pct).toBe(60);
    expect(metricRate(r, "next")?.pct).toBe(53.9);
    expect(metricRate(r, "fan")?.pct).toBe(6);
    expect(metricRate(r, "revisit")?.pct).toBe(20);
  });
  it("목표와 가장 먼 지표를 고르되, 넘은 지표와 아직 이른 지표는 고르지 않는다", () => {
    expect(farthestGoal(r, { complete: 55, next: 60, revisit: 40 })).toBe("revisit");
    expect(farthestGoal(r, { complete: 55 })).toBeNull();
    expect(farthestGoal({ ...r, finishedWithNext: 50, wentNext: 1 }, { next: 60 })).toBeNull();
  });
  it("목표와의 차이, 앞뒤 비교를 말로 바꾼다", () => {
    expect(goalText(rate(572, 1000), 55)).toBe("목표 55.0%보다 2.2%p 높아요");
    expect(goalText(rate(5, 10), 55)).toContain("일러요");
    expect(compareText(rate(27, 1000), rate(43, 1000))).toBe("2.7%에서 4.3%로 올랐어요");
    expect(compareText(rate(1, 10), rate(43, 1000))).toBe("아직 비교하기 일러요");
    expect(compareText(null, rate(1, 1000))).toBe("견줄 숫자가 아직 없어요");
  });
  it("날짜는 한국 시간으로 자른다", () => {
    const now = new Date("2026-12-24T16:00:00Z"); // 한국은 25일 새벽 1시
    expect(rangeText(lastDays(7, now))).toBe("12월 19일 ~ 12월 25일");
    expect(rangeText(monthRange("2026-11")!)).toBe("11월 1일 ~ 11월 30일");
    expect(monthRange("2026-13")).toBeNull();
    expect(prevMonth(new Date("2026-12-31T16:00:00Z"))).toBe("2026-12");
    expect(dayTimeText("2026-12-27T09:00:00Z")).toBe("12월 27일 오후 6시");
  });
  it("밤 9시부터 아침 8시까지는 홍보성 소식을 보내지 않는다", () => {
    const at = (kst: string) => isQuietHour(new Date(`2026-12-24T${kst}:00+09:00`));
    expect([at("20:59"), at("21:00"), at("03:00"), at("07:59"), at("08:00")]).toEqual([false, true, true, true, false]);
  });
});

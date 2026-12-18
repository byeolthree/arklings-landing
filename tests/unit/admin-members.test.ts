import { describe, expect, it } from "vitest";
import { canRefundMove, parseAdjust, parseGrantPass, parseRevokePass, rpcMessage } from "@/lib/admin/members";

const U = "f8a9ef97-af67-4b8a-874c-c9f8502fd2e7";
const mk = (o: Record<string, string>) => (k: string) => o[k] ?? "";
const kst = (v: string) => (v ? "2099-01-01T00:00:00.000Z" : null);

describe("크레딧 지급·회수", () => {
  it("정상 값 통과, 회수는 음수", () => {
    expect(parseAdjust(mk({ user_id: U, amount: "10", reason: "이벤트" })).value?.amount).toBe(10);
    expect(parseAdjust(mk({ user_id: U, amount: "-5", reason: "오지급" })).value?.amount).toBe(-5);
  });
  it("0·소수·한도 초과·이유 없음·회원 없음을 거른다", () => {
    expect(parseAdjust(mk({ user_id: U, amount: "0", reason: "x" })).error).toMatch(/양/);
    expect(parseAdjust(mk({ user_id: U, amount: "1.5", reason: "x" })).error).toMatch(/양/);
    expect(parseAdjust(mk({ user_id: U, amount: "100001", reason: "x" })).error).toMatch(/양/);
    expect(parseAdjust(mk({ user_id: U, amount: "5", reason: " " })).error).toMatch(/이유/);
    expect(parseAdjust(mk({ user_id: "abc", amount: "5", reason: "x" })).error).toMatch(/회원/);
  });
});

describe("이용권 지급·회수", () => {
  it("지급: 수 1~100, 만료는 비우거나 미래", () => {
    expect(parseGrantPass(mk({ user_id: U, count: "3", reason: "보상" }), kst).value?.expires).toBeNull();
    expect(parseGrantPass(mk({ user_id: U, count: "3", reason: "보상", expires_at: "x" }), kst).value?.expires).toBe("2099-01-01T00:00:00.000Z");
    expect(parseGrantPass(mk({ user_id: U, count: "0", reason: "보상" }), kst).error).toBeTruthy();
    expect(parseGrantPass(mk({ user_id: U, count: "1", reason: "보상", expires_at: "x" }), () => "2000-01-01T00:00:00.000Z").error).toMatch(/뒤/);
    expect(parseGrantPass(mk({ user_id: U, count: "1", reason: "보상", expires_at: "x" }), () => undefined).error).toMatch(/형식/);
  });
  it("회수", () => {
    expect(parseRevokePass(mk({ user_id: U, count: "2", reason: "회수" })).value?.count).toBe(2);
    expect(parseRevokePass(mk({ user_id: U, count: "101", reason: "회수" })).error).toBeTruthy();
  });
});

describe("환불 상태 이동·실패 안내", () => {
  it("요청→승인/거절, 승인→완료만", () => {
    expect(canRefundMove("requested", "approved")).toBe(true);
    expect(canRefundMove("requested", "done")).toBe(false);
    expect(canRefundMove("approved", "done")).toBe(true);
    expect(canRefundMove("done", "requested")).toBe(false);
  });
  it("SQL 실패 이유를 한국어로", () => {
    expect(rpcMessage("insufficient_credit")).toMatch(/모자라/);
    expect(rpcMessage("zzz")).toMatch(/처리하지 못했/);
  });
});

import { describe, expect, it } from "vitest";
import { notifyStatus, parseNotification } from "@/lib/admin/notify";

const U = "f8a9ef97-af67-4b8a-874c-c9f8502fd2e7";
const mk = (o: Record<string, string>) => (k: string) => o[k] ?? "";
const kst = (v: string) => (v === "bad" ? undefined : v ? "2099-01-01T00:00:00.000Z" : null);

describe("알림 칸 검사", () => {
  it("전체 알림 통과", () => {
    const v = parseNotification(mk({ title: "안내", body: "내용", audience: "all" }), kst).value;
    expect(v?.audience_ref).toBeNull();
  });
  it("특정 회원·작품 추천자는 번호가 있어야 한다", () => {
    expect(parseNotification(mk({ title: "a", body: "b", audience: "user" }), kst).error).toMatch(/회원 번호/);
    expect(parseNotification(mk({ title: "a", body: "b", audience: "work_recommenders" }), kst).error).toMatch(/작품/);
    expect(parseNotification(mk({ title: "a", body: "b", audience: "user", audience_ref: U }), kst).value?.audience_ref).toBe(U);
  });
  it("제목·내용·주소·시각 오류를 거른다", () => {
    expect(parseNotification(mk({ title: "", body: "b", audience: "all" }), kst).error).toMatch(/제목/);
    expect(parseNotification(mk({ title: "a", body: "<b>", audience: "all" }), kst).error).toMatch(/내용/);
    expect(parseNotification(mk({ title: "a", body: "b", audience: "all", link_url: "//x.com" }), kst).error).toMatch(/이동/);
    expect(parseNotification(mk({ title: "a", body: "b", audience: "all", scheduled_at: "bad" }), kst).error).toMatch(/시각/);
    expect(parseNotification(mk({ title: "a", body: "b", audience: "nobody" }), kst).error).toMatch(/받는 사람/);
  });
});

describe("알림 상태", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  it("보냄·시각 적어 둠·적어 둔 시각 지남·보내기 전", () => {
    expect(notifyStatus({ sent_at: "2026-12-19T00:00:00Z", scheduled_at: null }, now)).toBe("보냄");
    expect(notifyStatus({ sent_at: null, scheduled_at: "2026-12-25T00:00:00Z" }, now)).toBe("시각 적어 둠");
    expect(notifyStatus({ sent_at: null, scheduled_at: "2026-12-10T00:00:00Z" }, now)).toBe("적어 둔 시각 지남");
    expect(notifyStatus({ sent_at: null, scheduled_at: null }, now)).toBe("보내기 전");
  });
});

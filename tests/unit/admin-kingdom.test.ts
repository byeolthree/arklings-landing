import { describe, expect, it } from "vitest";
import { parseFaction, sinceIso } from "@/lib/admin/kingdom";

const mk = (o: Record<string, string>) => (k: string) => o[k] ?? "";
describe("기간 필터", () => {
  it("목록에 있는 값만 기준 시각을 만든다", () => {
    const now = new Date("2026-12-20T00:00:00Z");
    expect(sinceIso("7", now)).toBe("2026-12-13T00:00:00.000Z");
    expect(sinceIso("", now)).toBeNull();
    expect(sinceIso("1; drop", now)).toBeNull();
  });
});
describe("진영전 칸 검사", () => {
  it("정상 값 통과", () => {
    expect(parseFaction(mk({ week_start: "2026-12-14", nation_id: "2", score: "120", rule_memo: "임시" })).value?.score).toBe(120);
  });
  it("날짜·나라·점수·메모 오류를 거른다", () => {
    expect(parseFaction(mk({ week_start: "2026-02-30", nation_id: "2", score: "1" })).error).toBeTruthy();
    expect(parseFaction(mk({ week_start: "2026-12-14", nation_id: "", score: "1" })).error).toMatch(/나라/);
    expect(parseFaction(mk({ week_start: "2026-12-14", nation_id: "2", score: "-1" })).error).toMatch(/점수/);
    expect(parseFaction(mk({ week_start: "2026-12-14", nation_id: "2", score: "1.5" })).error).toMatch(/점수/);
    expect(parseFaction(mk({ week_start: "2026-12-14", nation_id: "2", score: "1", rule_memo: "<b>" })).error).toMatch(/메모/);
  });
});

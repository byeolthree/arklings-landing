import { describe, expect, it } from "vitest";
import { kstDayStartIso, latestByScreen, publishState, RULES, staleCutoffIso } from "@/lib/admin/dashboard";

describe("한국 시간 오늘 0시", () => {
  it("UTC 15시 이후는 한국 다음 날로 계산", () => {
    expect(kstDayStartIso(new Date("2026-12-18T14:59:00Z"))).toBe("2026-12-17T15:00:00.000Z");
    expect(kstDayStartIso(new Date("2026-12-18T15:00:00Z"))).toBe("2026-12-18T15:00:00.000Z");
  });
  it("3일 기준", () => {
    expect(staleCutoffIso(new Date("2026-12-20T00:00:00Z"))).toBe("2026-12-17T00:00:00.000Z");
  });
});

describe("화면별 마지막 고친 때", () => {
  it("화면마다 가장 최근 줄을 고르고 없으면 null", () => {
    const r = latestByScreen([
      { target_table: "home_banners", at: "2026-12-10T00:00:00Z", action: "create" },
      { target_table: "home_banners", at: "2026-12-12T00:00:00Z", action: "publish" },
      { target_table: "kingdom_reports", at: "2026-12-11T00:00:00Z", action: "process" },
      { target_table: "kingdom_posts", at: "2026-12-13T00:00:00Z", action: "hide" },
    ]);
    expect(r.find((s) => s.href === "/admin/home")?.last?.action).toBe("publish");
    expect(r.find((s) => s.href === "/admin/kingdom")?.last?.action).toBe("hide");
    expect(r.find((s) => s.href === "/admin/filters")?.last).toBeNull();
  });
});

describe("게시 상태와 운영 규칙", () => {
  it("게시 표를 합쳐 글자로 만들고, 게시 칸 없는 화면은 null", () => {
    expect(publishState({ published: ["story_works", "story_episodes"] }, { story_works: { on: 2, off: 1 }, story_episodes: { on: 5, off: 0 } })).toBe("게시 7 · 숨김 1");
    expect(publishState({}, {})).toBeNull();
  });
  it("고친 사람 번호가 마지막 줄에 담겨 온다", () => {
    const r = latestByScreen([{ target_table: "home_banners", at: "2026-12-12T00:00:00Z", action: "update", admin_id: "a-1" }]);
    expect(r[0].last?.admin_id).toBe("a-1");
  });
  it("되돌리기 안내 문장은 없다", () => {
    expect(RULES.join(" ")).not.toContain("되돌리려면");
  });
});

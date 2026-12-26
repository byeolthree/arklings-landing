import { afterEach, describe, expect, it, vi } from "vitest";
import { publicBase } from "@/lib/marketing/link";

const host = vi.hoisted(() => ({ now: "" }));
vi.mock("@/lib/origin", () => ({ getOrigin: async () => host.now }));
afterEach(() => vi.unstubAllEnvs());

describe("채널에 나가는 링크의 주소", () => {
  it("미리보기 주소는 쓰지 않고 실제 사이트 주소로 바꾸며 올리기를 막는다", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "real.vercel.app");
    host.now = "https://site-git-dev-someone-projects.vercel.app";
    expect(await publicBase()).toEqual({ url: "https://real.vercel.app", live: false });
  });
  it("미리보기에 다른 주소를 붙여도 올리기를 막는다", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "real.vercel.app");
    host.now = "https://clean.vercel.app";
    expect(await publicBase()).toEqual({ url: "https://real.vercel.app", live: false });
  });
  it("실제 사이트 주소마저 드러나면 안 되는 주소이면 그것도 쓰지 않는다", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "site-someone-projects.vercel.app");
    host.now = "https://any.test";
    expect(await publicBase()).toEqual({ url: "https://example.com", live: false });
  });
  it("실제 사이트에서는 대표 주소로 올릴 수 있다", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "real.vercel.app");
    host.now = "https://site-abc-someone-projects.vercel.app";
    expect(await publicBase()).toEqual({ url: "https://real.vercel.app", live: true });
  });
});

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { COVER_PATH_RE, MEDIA_PATH_RE, coverObjectName, isWebp, kingdomMediaUrl, mediaObjectName, storyCoverUrl } from "@/lib/story-files";

const UUID = "f8a9ef97-af67-4b8a-874c-c9f8502fd2e7";
const saved = process.env.NEXT_PUBLIC_SUPABASE_URL;
beforeEach(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.test"; });
afterEach(() => { if (saved === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = saved; });

describe("표지 경로·주소", () => {
  it("규칙에 맞는 경로만 통과", () => {
    expect(COVER_PATH_RE.test(`${UUID}/1765000000000`)).toBe(true);
    expect(COVER_PATH_RE.test(`${UUID}/123`)).toBe(false);
    expect(COVER_PATH_RE.test(`../${UUID}/1765000000000`)).toBe(false);
    expect(COVER_PATH_RE.test(`${UUID}/1765000000000/full.webp`)).toBe(false);
  });
  it("파일 이름과 공개 주소를 한 곳에서 만든다", () => {
    const p = `${UUID}/1765000000000`;
    expect(coverObjectName(p, "thumb")).toBe(`${p}/thumb.webp`);
    expect(storyCoverUrl(p, "full")).toBe(`https://example.supabase.test/storage/v1/object/public/story-covers/${p}/full.webp`);
  });
});

describe("킹덤 그림 경로·주소", () => {
  it("규칙에 맞는 경로만 통과", () => {
    expect(MEDIA_PATH_RE.test(`${UUID}.webp`)).toBe(true);
    expect(MEDIA_PATH_RE.test(`${UUID}.png`)).toBe(false);
    expect(MEDIA_PATH_RE.test(`t/${UUID}.webp`)).toBe(false);
  });
  it("작은 그림은 t/ 아래에 둔다", () => {
    expect(mediaObjectName(`${UUID}.webp`, "thumb")).toBe(`t/${UUID}.webp`);
    expect(kingdomMediaUrl(`${UUID}.webp`, "full")).toBe(`https://example.supabase.test/storage/v1/object/public/kingdom-media/${UUID}.webp`);
  });
});

describe("isWebp", () => {
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
  it("RIFF....WEBP 머리글자를 확인한다", () => expect(isWebp(webp)).toBe(true));
  it("다른 형식과 짧은 파일은 거절", () => {
    expect(isWebp(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(false);
    expect(isWebp(new Uint8Array([0x52, 0x49]))).toBe(false);
  });
});

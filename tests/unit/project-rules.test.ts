import { describe, expect, it } from "vitest";
import { checkText, isMediaPath, isRecordId, mediaExt, mediaKind, recordDate } from "@/lib/project-rules";

const U = "10000000-0000-4000-8000-000000000001";

describe("프로젝트 입력 규칙", () => {
  it("기록 번호와 파일 이름은 정해진 모양만 받는다", () => {
    expect(isRecordId(`post-${U}`)).toBe(true);
    expect(isRecordId(U)).toBe(false);
    expect(isRecordId(`post-${U}/x`)).toBe(false);
    expect(isMediaPath(`${U}.webp`)).toBe(true);
    expect(isMediaPath(`../${U}.webp`)).toBe(false);
    expect(isMediaPath(`${U}.svg`)).toBe(false);
  });
  it("올릴 수 있는 파일 종류만 확장자를 준다", () => {
    expect(mediaExt("video/quicktime")).toBe("mov");
    expect(mediaExt("image/svg+xml")).toBeNull();
    expect(mediaExt("toString")).toBeNull();
    expect([mediaKind(`${U}.webp`), mediaKind(`${U}.mov`)]).toEqual(["image", "video"]);
  });
  it("빈 글과 너무 긴 글을 막고, 글자 수는 이모지도 하나로 센다", () => {
    expect(checkText("  ", 5).ok).toBe(false);
    expect(checkText("가나다라마바", 5).ok).toBe(false);
    expect(checkText(" 😀😀😀😀😀 ", 5)).toEqual({ ok: true, text: "😀😀😀😀😀" });
  });
  it("날짜는 한국 시간으로 적고 올해가 아니면 해를 붙인다", () => {
    const now = new Date("2027-01-01T03:00:00Z");
    expect(recordDate("2026-12-31T15:30:00Z", now)).toBe("1월 1일");
    expect(recordDate("2026-12-31T14:30:00Z", now)).toBe("2026년 12월 31일");
  });
});

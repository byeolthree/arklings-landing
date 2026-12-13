import { describe, expect, it } from "vitest";
import { checkComment, checkPostInput } from "@/lib/kingdom-rules";

const base = { body: "안녕", youtubeRaw: "", imageCount: 0, workCount: 0 };
const msg = (r: { ok: boolean; message?: string }) => (r.ok ? "" : r.message);

describe("킹덤 글 입력 검사", () => {
  it("올바른 글은 통과한다", () => expect(checkPostInput(base).ok).toBe(true));
  it("글자 수: 비면 거절, 2000자는 통과, 2001자는 거절", () => {
    expect(msg(checkPostInput({ ...base, body: "   " }))).toContain("적어 주세요");
    expect(checkPostInput({ ...base, body: "가".repeat(2000) }).ok).toBe(true);
    expect(msg(checkPostInput({ ...base, body: "가".repeat(2001) }))).toContain("2000자");
  });
  it("< > 기호와 제어 문자는 거절", () => {
    expect(checkPostInput({ ...base, body: "<b>" }).ok).toBe(false);
    expect(checkPostInput({ ...base, body: "a\u0001b" }).ok).toBe(false);
    expect(checkPostInput({ ...base, body: "줄\n바꿈" }).ok).toBe(true);
  });
  it("그림+영상 합계 4개까지", () => {
    expect(checkPostInput({ ...base, imageCount: 4 }).ok).toBe(true);
    expect(checkPostInput({ ...base, imageCount: 5 }).ok).toBe(false);
    const yt = "https://youtu.be/dQw4w9WgXcQ";
    expect(checkPostInput({ ...base, imageCount: 3, youtubeRaw: yt }).ok).toBe(true);
    expect(msg(checkPostInput({ ...base, imageCount: 4, youtubeRaw: yt }))).toContain("네 개");
  });
  it("유튜브 링크가 틀리면 거절, 맞으면 번호를 돌려준다", () => {
    expect(msg(checkPostInput({ ...base, youtubeRaw: "https://example.com" }))).toContain("유튜브");
    const r = checkPostInput({ ...base, youtubeRaw: "https://youtu.be/dQw4w9WgXcQ" });
    expect(r.ok && r.youtubeId).toBe("dQw4w9WgXcQ");
  });
  it("스토리 태그는 3개까지", () => {
    expect(checkPostInput({ ...base, workCount: 3 }).ok).toBe(true);
    expect(msg(checkPostInput({ ...base, workCount: 4 }))).toContain("세 개");
  });
});

describe("댓글 검사", () => {
  it("1~500자만 통과", () => {
    expect(checkComment("").ok).toBe(false);
    expect(checkComment("가".repeat(500)).ok).toBe(true);
    expect(checkComment("가".repeat(501)).ok).toBe(false);
  });
  it("< >는 거절", () => expect(checkComment("<script>").ok).toBe(false));
});

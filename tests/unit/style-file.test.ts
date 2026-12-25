import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildAdaptPrompt } from "@/lib/prompts/adapt-channel";
import { readStyleFile, STYLE_MAX_BYTES } from "@/lib/marketing/style-file";

const enc = (s: string) => new TextEncoder().encode(s);
// 파일 여러 개가 든 작은 zip을 손으로 만든다(검사값은 읽지 않으므로 0)
function zip(files: [string, Buffer][]): Uint8Array {
  const local: Buffer[] = [];
  const dir: Buffer[] = [];
  let at = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name);
    const z = deflateRawSync(data);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(z.length, 18); l.writeUInt32LE(data.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    local.push(l, n, z); dir.push(c, n); at += 30 + n.length + z.length;
  }
  const d = Buffer.concat(dir);
  const e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...local, d, e]));
}

describe("작가의 스타일 파일", () => {
  it("글 파일을 읽는다", () => {
    expect(readStyleFile("내 문체.md", enc("\ufeff짧게 끊어 쓴다.\r\n이모지는 안 쓴다."))).toEqual({ ok: true, name: "내 문체.md", body: "짧게 끊어 쓴다.\n이모지는 안 쓴다." });
  });
  it("스킬 묶음에서 가장 바깥쪽 SKILL.md만 꺼낸다", () => {
    const z = zip([["my/ref/SKILL.md", Buffer.from("안쪽")], ["my/SKILL.md", Buffer.from("바깥쪽 문체")], ["my/run.py", Buffer.from("print(1)")]]);
    expect(readStyleFile("style.skill", z)).toMatchObject({ ok: true, body: "바깥쪽 문체" });
    expect(readStyleFile("style.zip", zip([["run.py", Buffer.from("x")]])).ok).toBe(false);
  });
  it("쓸 수 없는 파일은 막는다", () => {
    expect(readStyleFile("a.exe", enc("x")).ok).toBe(false);
    expect(readStyleFile("a.md", new Uint8Array([0xff, 0xfe, 0x00])).ok).toBe(false);
    expect(readStyleFile("a.md", enc("  \n ")).ok).toBe(false);
    expect(readStyleFile("a.md", enc("가".repeat(20_001))).ok).toBe(false);
    expect(readStyleFile("a.zip", enc("not a zip")).ok).toBe(false);
    expect(readStyleFile("bomb.zip", zip([["SKILL.md", Buffer.alloc(STYLE_MAX_BYTES * 3, 97)]])).ok).toBe(false);
  });
  it("스타일은 자료 울타리 안에만 들어가고, 없으면 칸이 생기지 않는다", () => {
    const src = { heading: "작품 1화", workTitle: "작품", subtitle: "", intro: "", paragraphs: ["본문"], genres: [] };
    expect(buildAdaptPrompt("x", src, "본문", "짧게 쓴다")).toContain("[창작자의 스타일]");
    expect(buildAdaptPrompt("x", src, "본문", "")).not.toContain("[창작자의 스타일]");
  });
});

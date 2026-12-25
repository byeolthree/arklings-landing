// 작가의 스타일 파일(스킬 파일) 읽기. 글 파일(.md·.txt)과 스킬 묶음(.skill·.zip 안의 SKILL.md)을 받는다. 서버 전용.
// 글자만 꺼내 쓴다. 묶음 안의 다른 파일(코드 등)은 열지도 실행하지도 않는다.
import { inflateRawSync } from "node:zlib";

export const STYLE_MAX_BYTES = 1_000_000;
export const STYLE_MAX_CHARS = 20_000;
type Read = { ok: true; name: string; body: string } | { ok: false; error: string };
const no = (error: string): Read => ({ ok: false, error });

const decode = (b: Uint8Array): string | null => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    return null;
  }
};

// zip의 목차에서 가장 바깥쪽 SKILL.md(없으면 하나뿐인 .md)를 찾아 푼다
function skillInZip(b: Buffer): Buffer | null {
  let end = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65_557); i--) if (b.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) return null;
  const count = Math.min(b.readUInt16LE(end + 10), 500);
  let at = b.readUInt32LE(end + 16);
  const md: { name: string; method: number; size: number; from: number }[] = [];
  for (let i = 0; i < count && at + 46 <= b.length && b.readUInt32LE(at) === 0x02014b50; i++) {
    const nameLen = b.readUInt16LE(at + 28);
    const name = b.toString("utf8", at + 46, at + 46 + nameLen);
    if (/\.md$/i.test(name) && !name.startsWith("__MACOSX/")) md.push({ name, method: b.readUInt16LE(at + 10), size: b.readUInt32LE(at + 20), from: b.readUInt32LE(at + 42) });
    at += 46 + nameLen + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  const skill = md.filter((x) => /(^|\/)SKILL\.md$/i.test(x.name)).sort((x, y) => x.name.split("/").length - y.name.split("/").length)[0] ?? (md.length === 1 ? md[0] : undefined);
  if (!skill || skill.from + 30 > b.length || b.readUInt32LE(skill.from) !== 0x04034b50) return null;
  const from = skill.from + 30 + b.readUInt16LE(skill.from + 26) + b.readUInt16LE(skill.from + 28);
  const raw = b.subarray(from, from + skill.size);
  if (skill.method === 0) return raw.length <= STYLE_MAX_BYTES ? raw : null;
  return skill.method === 8 ? inflateRawSync(raw, { maxOutputLength: STYLE_MAX_BYTES }) : null; // 풀었을 때 너무 커지는 파일은 오류가 난다
}

export function cleanStyle(text: string): Read {
  const body = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
  if (!body) return no("파일에 글이 없어요.");
  if (Array.from(body).length > STYLE_MAX_CHARS) return no(`스타일은 ${STYLE_MAX_CHARS.toLocaleString("ko-KR")}자까지 쓸 수 있어요. 글 쓰는 방식만 남기고 줄여 주세요.`);
  return { ok: true, name: "", body };
}

export function readStyleFile(fileName: string, bytes: Uint8Array): Read {
  if (bytes.length > STYLE_MAX_BYTES) return no("파일은 1MB까지 올릴 수 있어요.");
  const name = Array.from(fileName.replace(/[\u0000-\u001f\u007f<>]/g, "").trim() || "스타일 파일").slice(-120).join("");
  let data: Uint8Array = bytes;
  if (/\.(zip|skill)$/i.test(fileName)) {
    try {
      const found = skillInZip(Buffer.from(bytes));
      if (!found) return no("묶음 안에서 SKILL.md를 찾지 못했어요. SKILL.md 파일만 따로 올려 주세요.");
      data = found;
    } catch {
      return no("묶음을 열지 못했어요. SKILL.md 파일만 따로 올려 주세요.");
    }
  } else if (!/\.(md|markdown|txt)$/i.test(fileName)) return no("스타일 파일은 .md, .txt, .skill, .zip으로 올려 주세요.");
  const text = decode(data);
  if (text === null) return no("글자를 읽지 못했어요. UTF-8로 저장한 글 파일을 올려 주세요.");
  const r = cleanStyle(text);
  return r.ok ? { ...r, name } : r;
}

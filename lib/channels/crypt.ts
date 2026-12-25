// 채널 계정의 출입증(토큰)을 잠그고 푼다(서버 전용). 열쇠는 스레드 앱의 비밀값에서 만들어 새 환경 변수를 늘리지 않는다.
// 누구의 어느 채널인지(owner:channel)를 함께 묶어, 다른 사람 줄에 옮겨 넣은 값은 풀리지 않는다.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

const key = (secret: string) => Buffer.from(hkdfSync("sha256", secret, "arklings", "channel-token-v1", 32));

export function lock(text: string, bound: string, secret: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(secret), iv).setAAD(Buffer.from(bound));
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return `v1.${Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url")}`;
}

export function unlock(value: string, bound: string, secret: string): string | null {
  try {
    const b = Buffer.from(value.replace(/^v1\./, ""), "base64url");
    const d = createDecipheriv("aes-256-gcm", key(secret), b.subarray(0, 12)).setAAD(Buffer.from(bound));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

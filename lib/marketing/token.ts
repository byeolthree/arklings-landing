// 알림 신청 메일의 확인·수신거부 링크에 싣는 비밀 값(서버 전용). DB에는 해시만 둔다.
// 신청 번호를 적어 두지 않고도 시작 소식 메일에서 같은 값을 다시 만들 수 있게, 서버 비밀값으로 계산한다.
import { createHash, createHmac } from "node:crypto";

export function signupToken(demandId: string, email: string): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("서버 전용 Supabase 설정(SUPABASE_SERVICE_ROLE_KEY)이 없습니다.");
  return createHmac("sha256", key).update(`soon:${demandId}:${email}`).digest("base64url");
}
export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

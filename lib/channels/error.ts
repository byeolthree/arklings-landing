// 채널 API 호출의 공통 오류와 요청. 주소와 응답에 출입증이 들어 있으므로 로그에는 종류와 번호만 남긴다.

// token: 연결이 끊김 / limit: 한도 / refused: 채널이 거절함 / unknown: 답을 못 받아 됐는지 모름
export type FailKind = "token" | "limit" | "refused" | "unknown";
export class ChannelError extends Error {
  constructor(public kind: FailKind, public code = 0) {
    super(`channel_${kind}_${code}`);
  }
}
export type Account = { id: string; token: string };
export type Insight = { views: number; likes: number | null; replies: number | null; shares: number | null };
export const count = (v: unknown): number | null => {
  const n = typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v;
  return typeof n === "number" && n >= 0 ? Math.min(2_000_000_000, Math.floor(n)) : null;
};

// HTTP 상태만으로 가린다(Meta는 코드가 따로 있어 instagram.ts에서 한 번 더 가린다)
const kindOf = (status: number): FailKind => (status === 401 ? "token" : status === 429 ? "limit" : status >= 500 ? "unknown" : "refused");

export async function request(url: string, init: RequestInit & { kind?: (status: number, body: Record<string, unknown>) => FailKind | null } = {}): Promise<{ body: Record<string, unknown>; headers: Headers }> {
  const { kind, ...rest } = init;
  let res: Response;
  let body: Record<string, unknown> = {};
  try {
    res = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30_000), ...rest });
    const text = await res.text();
    if (text) body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new ChannelError("unknown");
  }
  if (res.ok && !body.error) return { body, headers: res.headers };
  throw new ChannelError(kind?.(res.status, body) ?? kindOf(res.status), res.status);
}

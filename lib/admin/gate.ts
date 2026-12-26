// 운영자 화면 서버 동작의 공통 문지기. 모든 서버 동작은 맨 위에서 gate()를 불러
// 로그인 → 이메일 확인 → app_is_admin() 순서로 다시 확인한다(app/actions/admin-stories.ts와 같은 순서).
// 서버 전용 열쇠는 쓰지 않는다. 로그인한 본인 연결(createAuthClient)과 RLS로 읽고 쓴다.
import { CONFIRM_FIRST_MESSAGE, getCurrentUser, isConfirmed } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";

export type AdminSb = Awaited<ReturnType<typeof createAuthClient>>;
export type AdminState = { ok?: boolean; message?: string; errors?: Record<string, string> };
// 칸 검사에서 걸린 것을 화면에 돌려줄 때: 어느 칸인지 알면 그 칸 아래에 이유를 보여 준다
export const inputError = (r: { error?: string; field?: string }): AdminState =>
  r.error && r.field ? { message: "빨간 글자가 있는 칸을 고쳐 주세요.", errors: { [r.field]: r.error } } : { message: r.error ?? "입력을 확인해 주세요." };
export type Gate = { sb: AdminSb; userId: string } | { error: string };

export async function gate(): Promise<Gate> {
  const user = await getCurrentUser();
  if (!user) return { error: "로그인이 필요해요." };
  if (!isConfirmed(user)) return { error: CONFIRM_FIRST_MESSAGE };
  const sb = await createAuthClient();
  const { data, error } = await sb.rpc("app_is_admin");
  if (error || data !== true) return { error: "운영자만 쓸 수 있어요." };
  return { sb, userId: user.id };
}

export type AuditAction = "create" | "update" | "delete" | "hide" | "publish" | "grant" | "revoke" | "reply" | "send" | "process";

// 운영 기록(admin_audit)에 한 줄 남긴다. 표를 직접 고치는 동작이 부른다(SQL 함수는 스스로 남긴다).
// 기록에 실패해도 이미 끝난 저장을 되돌리지 않는다.
export async function audit(g: { sb: AdminSb; userId: string }, table: string, id: string | null, action: AuditAction, detail: Record<string, unknown> = {}) {
  await g.sb.from("admin_audit").insert({ admin_id: g.userId, target_table: table, target_id: id, action, detail });
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
export const intOr = (fd: FormData, k: string, d = 0) => {
  const n = Number(str(fd, k));
  return Number.isFinite(n) ? Math.trunc(n) : d;
};

// DB가 돌려준 오류를 한국어로 바꾼다.
export function dbError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("row-level security") || m.includes("permission denied")) return "권한이 없어 처리하지 못했어요. 운영자 계정으로 로그인했는지 확인해 주세요. (DB가 막았습니다)";
  if (m.includes("foreign key")) return "다른 곳에서 쓰고 있어서 지울 수 없어요.";
  if (m.includes("duplicate key") || m.includes("unique")) return "같은 이름이 이미 있어요.";
  if (m.includes("not valid") || m.includes("violates check constraint")) return "입력값이 규칙(길이·형식)에 맞지 않아요. 칸마다 안내를 확인해 주세요.";
  if (m.includes("does not exist") || m.includes("schema cache") || m.includes("could not find")) return "필요한 표가 아직 없어요. 0046~0050 SQL이 서울 DB에 실행됐는지 확인해 주세요.";
  if (m.includes("jwt") || m.includes("fetch failed") || m.includes("network")) return "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
  return "처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}

// 칸에 적은 날짜·시각(한국 시간, datetime-local)을 DB 시각으로 바꾼다. 비어 있으면 null, 잘못되면 undefined.
export function kstToIso(v: string): string | null | undefined {
  const t = v.trim();
  if (!t) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t)) return undefined;
  const d = new Date(`${t}:00+09:00`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}
export function isoToKstInput(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 16);
}

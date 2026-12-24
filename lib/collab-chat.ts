import type { CollabRequest } from "@/lib/collab";

// 협업 채팅(0059)의 화면·서버 공통 규칙. 읽기·쓰기 권한은 DB(RLS)가 정하고, 여기서는 화면에 무엇을 보일지만 정한다.

export const CHAT_MAX = 2000;
export const CHAT_PAGE = 100;
export const CHAT_COLS = "id, sender_id, body, created_at";
export type ChatMessage = { id: string; sender_id: string | null; body: string; created_at: string };

type Ends = Pick<CollabRequest, "status" | "applicant_id" | "recipient_kind" | "recipient_id">;

// 채팅창이 열려 있는 신청인지: 수락됐고, 신청자가 로그인하고 보냈고, 두 사람의 계정이 모두 있을 때.
export function chatOpen(r: Ends): boolean {
  return r.status === "accepted" && !!r.applicant_id && (r.recipient_kind === "arklings" || !!r.recipient_id);
}

// 이 대화에서 나는 어느 쪽인지. 둘 다 아니면 null.
export type ChatSide = "applicant" | "recipient";
export function chatSide(r: Ends, userId: string, isAdmin: boolean): ChatSide | null {
  if (r.applicant_id === userId) return "applicant";
  if (r.recipient_kind === "arklings" ? isAdmin : r.recipient_id === userId) return "recipient";
  return null;
}

// 이미 있는 글과 새로 받은 글을 합친다. 같은 글은 한 번만 두고 보낸 시각 순서로 세운다(실시간과 다시 읽기가 같은 글을 함께 가져올 수 있다).
export function mergeMessages(prev: ChatMessage[], next: ChatMessage[]): ChatMessage[] {
  const seen = new Set(prev.map((m) => m.id));
  const fresh = next.filter((m) => !seen.has(m.id));
  if (fresh.length === 0) return prev;
  return [...prev, ...new Map(fresh.map((m) => [m.id, m])).values()].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

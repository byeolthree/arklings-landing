import { sendMail } from "@/lib/mail";
import { EMAIL_RE } from "@/lib/utils";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

// 문의 답변 메일의 제목·본문. 문의 원문은 싣지 않고, 운영자가 쓴 답변만 그대로 싣는다.
export function ticketReplyMail(title: string, answer: string) {
  const t = title.trim().slice(0, 80);
  const a = answer.trim().slice(0, 3000);
  return {
    subject: "[아클링스] 문의에 답변이 도착했어요",
    text: `남겨 주신 문의「${t}」에 답변이 도착했어요.\n\n${a}\n`,
    html: `<div style="font-family:'Noto Sans KR',Arial,sans-serif;color:#574a50;line-height:1.7;max-width:520px"><h2 style="margin:0 0 12px;color:#2a2025;font-size:18px">문의에 답변이 도착했어요</h2><p style="margin:0 0 16px">남겨 주신 문의「${esc(t)}」에 답변이 도착했어요.</p><p style="margin:0;white-space:pre-wrap">${esc(a)}</p><p style="margin:24px 0 0;color:#8c8c8c;font-size:12px">아클링스 · 이 메일은 발신 전용입니다.</p></div>`,
  };
}

// 답변이 저장된 뒤에 부른다. 주소가 없거나 올바르지 않으면 보내지 않고, 실패해도 답변 저장에는 영향이 없도록 오류를 삼킨다.
// 받는 주소는 로그·화면·반환값에 남기지 않는다.
export async function sendTicketReply(replyEmail: string | null | undefined, title: string, answer: string): Promise<"sent" | "skipped" | "failed"> {
  const to = (replyEmail ?? "").trim();
  if (!to || !EMAIL_RE.test(to)) return "skipped";
  try {
    const r = await sendMail({ to, ...ticketReplyMail(title, answer) });
    return r.ok ? "sent" : "failed";
  } catch {
    console.error("[mail] 문의 답변 메일을 보내는 중 오류가 났습니다.");
    return "failed";
  }
}

import { describe, expect, it } from "vitest";
import { sendTicketReply, ticketReplyMail } from "@/lib/admin/ticket-reply-mail";

describe("문의 답변 메일", () => {
  it("답변을 그대로 싣고 태그 글자는 막는다", () => {
    const m = ticketReplyMail("결제 문의", "안녕하세요 <b>답변</b>");
    expect(m.text).toContain("안녕하세요 <b>답변</b>");
    expect(m.html).not.toContain("<b>답변</b>");
    expect(m.html).toContain("&lt;b&gt;");
    expect(m.subject).toContain("답변");
  });
  it("주소가 없거나 올바르지 않으면 보내지 않는다", async () => {
    expect(await sendTicketReply(null, "t", "a")).toBe("skipped");
    expect(await sendTicketReply("", "t", "a")).toBe("skipped");
    expect(await sendTicketReply("not-an-email", "t", "a")).toBe("skipped");
  });
});

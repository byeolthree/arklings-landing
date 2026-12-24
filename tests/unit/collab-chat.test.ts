import { describe, expect, it } from "vitest";
import { chatOpen, chatSide, mergeMessages, type ChatMessage } from "@/lib/collab-chat";
import { notificationTarget } from "@/lib/notifications";

const base = { status: "accepted", applicant_id: "a", recipient_kind: "user", recipient_id: "b" } as const;

describe("chatOpen", () => {
  it("수락됐고 두 사람의 계정이 모두 있을 때만 열린다", () => {
    expect(chatOpen(base)).toBe(true);
    expect(chatOpen({ ...base, recipient_kind: "arklings", recipient_id: null })).toBe(true);
    expect(chatOpen({ ...base, status: "received" })).toBe(false);
    expect(chatOpen({ ...base, status: "rejected" })).toBe(false);
    expect(chatOpen({ ...base, applicant_id: null })).toBe(false);
    expect(chatOpen({ ...base, recipient_id: null })).toBe(false);
  });
});

describe("chatSide", () => {
  it("신청자와 받는 사람만 들어온다. 회원끼리의 대화에는 운영자도 들어오지 못한다", () => {
    expect(chatSide(base, "a", false)).toBe("applicant");
    expect(chatSide(base, "b", false)).toBe("recipient");
    expect(chatSide(base, "c", false)).toBeNull();
    expect(chatSide(base, "c", true)).toBeNull();
    const ark = { ...base, recipient_kind: "arklings", recipient_id: null } as const;
    expect(chatSide(ark, "c", true)).toBe("recipient");
    expect(chatSide(ark, "c", false)).toBeNull();
  });
});

describe("mergeMessages", () => {
  const m = (id: string, at: string): ChatMessage => ({ id, sender_id: "a", body: id, created_at: at });
  it("같은 글은 한 번만 두고 시각 순서로 세운다", () => {
    const prev = [m("1", "2026-12-25T00:00:00.1+00:00"), m("3", "2026-12-25T00:00:03+00:00")];
    const out = mergeMessages(prev, [m("3", "2026-12-25T00:00:03+00:00"), m("2", "2026-12-25T00:00:02+00:00"), m("2", "2026-12-25T00:00:02+00:00")]);
    expect(out.map((x) => x.id)).toEqual(["1", "2", "3"]);
  });
  it("새 글이 없으면 같은 배열을 돌려준다", () => {
    const prev = [m("1", "2026-12-25T00:00:00+00:00")];
    expect(mergeMessages(prev, prev)).toBe(prev);
  });
});

describe("notificationTarget", () => {
  it("협업 알림은 채팅으로, 들어낸 프로젝트 화면의 지난 알림은 목록으로 간다", () => {
    expect(notificationTarget("collab_message", "/collab/x/chat")).toBe("/collab/x/chat");
    expect(notificationTarget("collab_accepted", "//evil.com")).toBe("/notifications");
    expect(notificationTarget("project_new_application", "/projects/x")).toBe("/notifications");
  });
});

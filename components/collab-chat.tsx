"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { markChatRead, sendChatMessage } from "@/app/actions/collab-chat";
import { primaryBtn } from "@/components/paper-card";
import { CHAT_COLS, CHAT_MAX, CHAT_PAGE, mergeMessages, type ChatMessage, type ChatSide } from "@/lib/collab-chat";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { kstIso } from "@/lib/time";

type Props = { requestId: string; userId: string; side: ChatSide; applicantId: string | null; partner: string; open: boolean; initial: ChatMessage[] };

const dayOf = (iso: string) => kstIso(new Date(iso)).slice(0, 10);
const dayLabel = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
};
const timeOf = (iso: string) => kstIso(new Date(iso)).slice(11, 16);

// 실시간 연결이 끊겨 놓친 글을 다시 읽는 간격(화면을 보고 있을 때만)
const CATCH_UP_MS = 20_000;

// 협업 채팅창. 보내기는 서버 동작으로, 받기는 실시간(0059 collab_messages INSERT, RLS로 두 사람에게만)으로 한다.
export function CollabChat({ requestId, userId, side, applicantId, partner, open, initial }: Props) {
  const [messages, setMessages] = useState(initial);
  const [hasOlder, setHasOlder] = useState(initial.length >= CHAT_PAGE);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const latest = useRef(initial);
  const stick = useRef(true); // 맨 아래를 보고 있으면 새 글이 올 때 따라 내려간다
  const keepFrom = useRef<number | null>(null); // 이전 글을 불러올 때 보던 자리를 지킨다

  // 받는 쪽이 아클링스면 운영자가 여럿일 수 있어, 신청자가 아닌 글은 모두 우리 쪽 글이다.
  const isMine = (m: ChatMessage) => (side === "recipient" ? m.sender_id !== applicantId : m.sender_id === userId);

  const add = useCallback((next: ChatMessage[]) => {
    const merged = mergeMessages(latest.current, next);
    if (merged === latest.current) return false;
    latest.current = merged;
    setMessages(merged);
    return true;
  }, []);

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (keepFrom.current !== null) {
      el.scrollTop = el.scrollHeight - keepFrom.current;
      keepFrom.current = null;
    } else if (stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    void markChatRead(requestId);
    const supabase = createBrowserSupabase();
    if (!supabase) return;
    let stopped = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const received = (rows: ChatMessage[]) => {
      if (stopped || !add(rows)) return;
      if (document.visibilityState === "visible") void markChatRead(requestId);
    };
    // 마지막으로 본 글 뒤의 것을 다시 읽는다(연결 전·끊긴 동안 온 글).
    const catchUp = async () => {
      const last = latest.current.at(-1);
      let q = supabase.from("collab_messages").select(CHAT_COLS).eq("request_id", requestId).order("created_at", { ascending: true }).limit(500);
      if (last) q = q.gte("created_at", last.created_at);
      const { data } = await q;
      if (data) received(data as ChatMessage[]);
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void catchUp();
      void markChatRead(requestId);
    };

    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (stopped || !data.session) return;
        await supabase.realtime.setAuth(); // 내 로그인으로 받아야 RLS(두 사람만)가 적용된다. 로그인 정보가 새로 바뀌면 함께 바뀐다
        if (stopped) return;
        channel = supabase
          .channel(`collab-chat-${requestId}`)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "collab_messages", filter: `request_id=eq.${requestId}` }, (p) => {
            const m = p.new as ChatMessage;
            received([{ id: m.id, sender_id: m.sender_id, body: m.body, created_at: m.created_at }]);
          })
          .subscribe((status) => {
            if (status === "SUBSCRIBED") void catchUp();
          });
      } catch {
        // 실시간이 안 되면 아래 간격마다 다시 읽는 것으로 받는다
      }
    })();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void catchUp();
    }, CATCH_UP_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [requestId, add]);

  const loadOlder = async () => {
    const supabase = createBrowserSupabase();
    const first = latest.current[0];
    if (!supabase || !first || loadingOlder) return;
    setLoadingOlder(true);
    setError(null);
    const { data, error: e } = await supabase.from("collab_messages").select(CHAT_COLS).eq("request_id", requestId).lt("created_at", first.created_at).order("created_at", { ascending: false }).limit(CHAT_PAGE);
    setLoadingOlder(false);
    if (e || !data) return setError("이전 대화를 불러오지 못했어요. 다시 눌러 주세요.");
    const el = listRef.current;
    if (el && data.length > 0) keepFrom.current = el.scrollHeight - el.scrollTop;
    setHasOlder(data.length >= CHAT_PAGE);
    add(data as ChatMessage[]);
  };

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      const r = await sendChatMessage(requestId, body);
      if (r.ok) {
        stick.current = true;
        add([r.message]);
        setText("");
      } else setError(r.error);
    } catch {
      setError("메시지를 보내지 못했어요. 연결을 확인하고 다시 보내 주세요.");
    }
    setSending(false);
    inputRef.current?.focus();
  };

  return (
    <div className="mt-6">
      <div
        ref={listRef}
        role="log"
        aria-label={`${partner}님과의 대화 내용`}
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="flex h-[52vh] min-h-[280px] flex-col gap-2 overflow-y-auto rounded-xl border border-[#e8dfe3] bg-[#faf7f8] px-3 py-4 md:px-5"
      >
        {hasOlder && (
          <button type="button" onClick={loadOlder} disabled={loadingOlder} className="self-center px-3 py-1 text-[13px] text-jaju underline disabled:opacity-60">
            {loadingOlder ? "불러오는 중…" : "이전 대화 보기"}
          </button>
        )}
        {messages.length === 0 && <p className="m-auto text-center text-[14px] text-[#574a4f]">아직 주고받은 말이 없어요. 먼저 인사를 건네 보세요.</p>}
        {messages.map((m, i) => {
          const mine = isMine(m);
          const day = dayOf(m.created_at);
          return (
            <div key={m.id} className="contents">
              {(i === 0 || dayOf(messages[i - 1].created_at) !== day) && <p className="my-2 self-center text-[12px] text-[#574a4f]">{dayLabel(day)}</p>}
              <div className={`flex max-w-[85%] items-end gap-2 md:max-w-[75%] ${mine ? "flex-row-reverse self-end" : "self-start"}`}>
                <p className={`min-w-0 whitespace-pre-wrap rounded-2xl px-4 py-2 text-[14px] leading-[1.6] [overflow-wrap:anywhere] ${mine ? "bg-jaju text-white" : "border border-[#e8dfe3] bg-white text-[#2a2025]"}`}>
                  <span className="sr-only">{mine ? "나: " : `${partner}: `}</span>
                  {m.body}
                </p>
                <time dateTime={m.created_at} className="shrink-0 text-[11px] text-[#574a4f]">{timeOf(m.created_at)}</time>
              </div>
            </div>
          );
        })}
      </div>

      {error && <p role="alert" className="mt-2 text-[13px] text-destructive">{error}</p>}
      {open ? (
        <form
          className="mt-3 flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // 한글을 조합하는 중의 Enter는 글자를 끝내는 것이라 보내지 않는다. 휴대폰에서는 Enter가 줄바꿈이다.
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia("(hover: hover)").matches) return;
              e.preventDefault();
              void send();
            }}
            rows={2}
            maxLength={CHAT_MAX}
            readOnly={sending}
            aria-label="보낼 메시지"
            placeholder="메시지를 써 주세요"
            className="min-w-0 flex-1 resize-none rounded-md border border-[#e8dfe3] bg-white px-3 py-2 text-[14px] leading-[1.6] text-[#2a2025]"
          />
          <button type="submit" disabled={sending || text.trim() === ""} className={`${primaryBtn} h-[44px] shrink-0`}>
            {sending ? "보내는 중…" : "보내기"}
          </button>
        </form>
      ) : (
        <p className="mt-3 rounded-lg bg-[#faf7f8] px-4 py-3 text-[13px] text-[#574a4f]">지금은 새 메시지를 보낼 수 없어요. 수락이 취소됐거나 상대가 탈퇴한 신청이에요. 지난 대화는 볼 수 있어요.</p>
      )}
    </div>
  );
}

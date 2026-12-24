import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CollabChat } from "@/components/collab-chat";
import { PaperCard, PaperPage } from "@/components/paper-card";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { collabTargetOf, UUID_RE, type CollabRequest } from "@/lib/collab";
import { CHAT_COLS, CHAT_PAGE, chatOpen, chatSide, type ChatMessage } from "@/lib/collab-chat";
import { creatorNames } from "@/lib/creators";
import { createAuthClient } from "@/lib/supabase/server";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "협업 대화", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const MAIL_NOTES: Record<string, string> = {
  mailfailed: " 신청자에게 가는 메일은 보내지 못했지만, 사이트 알림은 갔어요.",
  mailfailed_stored: " 신청자에게 가는 메일은 보내지 못했지만, 사이트 알림은 갔어요.",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// 수락된 협업 신청의 두 사람(신청자·받는 사람)만 여는 채팅창. 로그인한 본인의 권한(RLS)으로 읽고, 두 사람이 아니면 404.
export default async function CollabChatPage({ params, searchParams }: Props) {
  const { id } = await params;
  const valid = UUID_RE.test(id);
  const user = await requireUser(valid ? `/collab/${id}/chat` : "/mypage/collab");
  if (!valid) notFound();

  const sb = await createAuthClient();
  const { data, error } = await sb.from("collab_requests").select("*, source_works(title), plans(title)").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const r = data as CollabRequest;
  const side = chatSide(r, user.id, r.recipient_kind === "arklings" && (await isAdminUser()));
  if (!side) notFound();

  const [{ data: rows, error: msgError }, names, profile, sp] = await Promise.all([
    sb.from("collab_messages").select(CHAT_COLS).eq("request_id", id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(CHAT_PAGE),
    creatorNames([r.creator_handle]),
    side === "applicant" && r.recipient_id ? sb.from("profiles").select("display_name").eq("id", r.recipient_id).maybeSingle() : null,
    searchParams,
  ]);
  const open = chatOpen(r);
  const messages = ((rows ?? []) as ChatMessage[]).reverse();
  const detail = side === "applicant" ? `/mypage/collab/${id}` : `/collab/${id}`;
  // 수락된 적이 없어 대화가 없는 신청은 신청 내용 화면으로 보낸다.
  if (!open && !msgError && messages.length === 0) redirect(detail);

  const partner = side === "recipient" ? r.applicant_name : r.recipient_kind === "arklings" ? "아클링스" : ((profile?.data as { display_name: string | null } | null)?.display_name || (r.recipient_id ? "상대" : "탈퇴한 회원"));

  const target = collabTargetOf(r, names).text;

  return (
    <PaperPage wide>
      <PaperCard className="!px-4 !py-6 md:!p-10">
        <Link href={detail} className="text-[13px] text-jaju">← 신청 내용</Link>
        {one(sp.saved) === "accepted" && (
          <p role="status" className="mt-4 rounded-lg border border-sage bg-sage/20 px-3 py-2 text-[13px] text-title">
            협업 신청을 수락했어요. 이제 여기서 대화할 수 있어요.{MAIL_NOTES[one(sp.mail) ?? ""] ?? ""}
          </p>
        )}
        <h1 className="mt-4 text-[20px] font-bold text-[#292126] md:text-[24px]">{partner}님과의 대화</h1>
        <p className="mt-1 text-[13px] text-[#574a4f]">{target === partner ? "" : `${target} · `}두 사람만 볼 수 있어요</p>
        {msgError ? (
          <p role="alert" className="mt-6 rounded-xl border border-[#e8dfe3] bg-[#faf7f8] px-6 py-14 text-center text-[14px] text-[#292126]">대화를 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>
        ) : (
          <CollabChat requestId={id} userId={user.id} side={side} applicantId={r.applicant_id ?? null} partner={partner} open={open} initial={messages} />
        )}
      </PaperCard>
    </PaperPage>
  );
}

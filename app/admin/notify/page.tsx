import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { dbError, isoToKstInput } from "@/lib/admin/gate";
import { AUDIENCE, notifyStatus } from "@/lib/admin/notify";
import { parseTable } from "@/lib/admin/table";
import { formatKstShort } from "@/lib/time";
import { deleteNotification, saveNotification, sendNotification, sendTestToMe } from "@/app/actions/admin-notify";
import { ActionButton, AdminForm, LiveRows } from "@/components/admin/controls";
import { NotifyPreview } from "@/components/admin/notify-preview";
import { area, card, input, label, Notice, Page, PageHead, Pager } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 알림 보내기", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const SIZE = 20;
type Row = { id: string; title: string; body: string; audience: string; audience_ref: string | null; link_url: string | null; scheduled_at: string | null; sent_at: string | null; sent_count: number | null; created_at: string };

function Fields({ r, works, idp }: { r?: Row; works: { id: string; title: string }[]; idp: string }) {
  return (
    <>
      {r && <input type="hidden" name="id" value={r.id} />}
      <div><label className={label} htmlFor={`${idp}-t`}>제목 (1~80자)</label><input id={`${idp}-t`} name="title" maxLength={80} required defaultValue={r?.title ?? ""} className={input} /></div>
      <div><label className={label} htmlFor={`${idp}-b`}>내용 (1~1000자)</label><textarea id={`${idp}-b`} name="body" rows={3} maxLength={1000} required defaultValue={r?.body ?? ""} className={area} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={label} htmlFor={`${idp}-a`}>받는 사람</label><select id={`${idp}-a`} name="audience" defaultValue={r?.audience ?? "all"} className={input}>{Object.entries(AUDIENCE).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
        <div><label className={label} htmlFor={`${idp}-w`}>작품 추천자일 때: 작품</label><select id={`${idp}-w`} name="audience_ref_work" className={input} defaultValue={r?.audience === "work_recommenders" ? r.audience_ref ?? "" : ""}><option value="">(고르지 않음)</option>{works.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}</select></div>
        <div className="sm:col-span-2"><label className={label} htmlFor={`${idp}-u`}>특정 회원일 때: 회원 번호(UUID)</label><input id={`${idp}-u`} name="audience_ref_user" defaultValue={r?.audience === "user" ? r.audience_ref ?? "" : ""} placeholder="회원·크레딧 화면 주소의 user= 값" className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-l`}>누르면 이동할 곳 (https://… 또는 /…)</label><input id={`${idp}-l`} name="link_url" maxLength={500} defaultValue={r?.link_url ?? ""} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-s`}>시각 적어 두기 (한국 시간, 비워도 돼요)</label><input id={`${idp}-s`} name="scheduled_at" type="datetime-local" defaultValue={isoToKstInput(r?.scheduled_at)} className={input} /><p className="mt-1 text-[12px]">이 시각에 저절로 나가지 않아요. 목록에서 직접 보내야 나가요.</p></div>
      </div>
    </>
  );
}

// A6 알림 보내기: 만들기·시각 적어 두기·바로 보내기·나에게 먼저 보내 보기, 발송 이력(보낸 수·읽은 수).
export default async function AdminNotifyPage({ searchParams }: { searchParams: SP }) {
  await requireUser("/admin/notify");
  if (!(await isAdminUser())) notFound();
  const q = parseTable(await searchParams, ["created"], "created");
  const sb = await createAuthClient();
  const base = "/admin/notify";
  const head = <PageHead title="운영자 · 알림 보내기" desc="앱 알림 화면과 안 읽은 개수에 나갈 알림을 만들고 보냅니다." />;
  const [list, works] = await Promise.all([
    sb.from("app_notifications").select("id, title, body, audience, audience_ref, link_url, scheduled_at, sent_at, sent_count, created_at", { count: "exact" }).order("created_at", { ascending: false }).range((q.page - 1) * SIZE, q.page * SIZE - 1),
    sb.from("story_works").select("id, title").order("title").limit(500),
  ]);
  const err = list.error ?? works.error;
  if (err) return <Page wide>{head}<Notice tone="error">{dbError(err.message)}</Notice></Page>;
  const rows = (list.data ?? []) as Row[];
  const wk = (works.data ?? []) as { id: string; title: string }[];
  const reads = await Promise.all(rows.map((r) => (r.sent_at ? sb.from("app_notification_reads").select("user_id", { count: "exact", head: true }).eq("notification_id", r.id) : Promise.resolve({ count: null as number | null }))));
  const now = new Date();

  return (
    <Page wide>
      {head}
      <Notice>적어 둔 시각이 돼도 저절로 나가지 않습니다. 목록에서 「보내기」를 눌러야 나갑니다. 보낸 알림은 고치거나 지울 수 없고, 보내기 전 줄만 고치고 지울 수 있어요. 기기 푸시는 아직 연결하지 않았고 앱 안 알림 목록만 채웁니다.</Notice>
      <section className={card} aria-labelledby="nn-h">
        <h2 id="nn-h" className="mb-3 text-[16px] font-bold text-title">새 알림</h2>
        <div id="nw-wrap" className="grid gap-6"><NewForm works={wk} /><NotifyPreview formId="nw-wrap" /></div>
      </section>
      <section className={card} aria-labelledby="hl-h">
        <h2 id="hl-h" className="mb-3 text-[16px] font-bold text-title">알림 이력 ({list.count ?? 0})</h2>
        {rows.length === 0 ? <p className="text-[13px]">아직 알림이 없어요.</p> : null}
          <LiveRows key={q.page} className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3] empty:border-0" gone="알림을 지웠어요" jump={false} rows={rows.map((r, i) => {
              const st = notifyStatus(r, now);
              return { id: String(r.id), name: r.title, node: (
                <div className="grid gap-3 py-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[14px] font-medium text-title">{r.title}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${st === "보냄" ? "bg-[#16794b] text-white" : st === "적어 둔 시각 지남" ? "bg-[#D89A24] text-title" : "border border-[#e8dfe3] text-body"}`}>{st}</span>
                    <span className="text-[12px]">{AUDIENCE[r.audience] ?? r.audience} · {r.sent_at ? `${formatKstShort(r.sent_at)} · 보낸 수 ${r.sent_count ?? 0} · 읽은 수 ${reads[i].count ?? 0}` : r.scheduled_at ? `${formatKstShort(r.scheduled_at)}에 보내려고 적어 둠` : `만든 때 ${formatKstShort(r.created_at)}`}</span>{!r.sent_at && <b className="text-[13px] text-[#8a5a06]">직접 보내야 나가요</b>}
                  </div>
                  {!r.sent_at ? (
                    <>
                      <div className="flex flex-wrap gap-2">
                        <ActionButton action={sendNotification} hidden={{ id: r.id }} label="보내기" confirmText={`「${r.title}」을(를) ${AUDIENCE[r.audience]}에게 지금 보낼까요? 보내면 취소할 수 없어요.`} />
                        <ActionButton action={deleteNotification} hidden={{ id: r.id }} label="삭제" danger confirmText="이 알림을 지울까요?" />
                      </div>
                      <details><summary className="cursor-pointer text-[12px] text-jaju">고치기</summary>
                        <div className="mt-3"><EditForm r={r} works={wk} /></div></details>
                    </>
                  ) : <p className="whitespace-pre-wrap text-[12px] leading-5">{r.body}</p>}
                </div>
              ) };
            })} />
      </section>
      <Pager base={base} q={q} total={list.count ?? 0} size={SIZE} />
    </Page>
  );
}

// 받는 사람 번호는 종류에 맞는 칸(작품 또는 회원) 값 하나를 서버 동작이 읽는 audience_ref로 합친다.
function NewForm({ works }: { works: { id: string; title: string }[] }) {
  return (
    <div className="grid gap-6">
      <AdminForm action={saveNotification} submit="저장(보내기 전)"><Fields works={works} idp="nw" /><label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="send" value="1" />저장하면서 바로 보내기 (시각은 비워 두세요)</label></AdminForm>
      <AdminForm action={sendTestToMe} submit="나에게 먼저 보내 보기" confirmText="이 내용을 내 계정에만 바로 보낼까요?"><Fields works={works} idp="ts" /></AdminForm>
    </div>
  );
}
function EditForm({ r, works }: { r: Row; works: { id: string; title: string }[] }) {
  return <AdminForm action={saveNotification} submit="저장"><Fields r={r} works={works} idp={`e-${r.id}`} /></AdminForm>;
}

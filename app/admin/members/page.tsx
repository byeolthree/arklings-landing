import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { dbError } from "@/lib/admin/gate";
import { LEDGER_KIND, REFUND_NEXT, REFUND_STATUS } from "@/lib/admin/members";
import { parseTable, safeLike, tableHref } from "@/lib/admin/table";
import { formatKstShort } from "@/lib/time";
import { adjustCredit, grantPass, revokePass, setCreator, setRefundStatus } from "@/app/actions/admin-members";
import { ActionButton, AdminForm } from "@/components/admin/controls";
import { btn2, btnSmall, card, input, label, Notice, Page, PageHead } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 회원·크레딧", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROVIDER: Record<string, string> = { email: "이메일", google: "구글", kakao: "카카오" };
const cut = (s: string, n = 80) => (s.length > n ? `${s.slice(0, n)}…` : s);

type Member = { user_id: string; nickname: string; provider: string; email_confirmed: boolean; created_at: string; credit_balance: number; pass_count: number };

// A5 회원·크레딧: 회원 목록(닉네임만, 이메일·연락처는 열지 않는다), 지급·회수, 크레딧 이력, 환불 요청, 결제 실패.
export default async function AdminMembersPage({ searchParams }: { searchParams: SP }) {
  await requireUser("/admin/members");
  if (!(await isAdminUser())) notFound();
  const sp = await searchParams;
  const q = parseTable(sp, ["created"], "created", ["user"]);
  const sb = await createAuthClient();
  const base = "/admin/members";
  const sel = UUID.test(q.f.user) ? q.f.user : "";

  const [mem, today, refunds, failed, total] = await Promise.all([
    sb.rpc("admin_list_members", { p_search: safeLike(q.q) || null, p_limit: SIZE + 1, p_offset: (q.page - 1) * SIZE }),
    sb.rpc("admin_count_signups_today"),
    sb.from("refund_requests").select("id, reason, detail, status, created_at, order_id").order("created_at", { ascending: false }).limit(30),
    sb.from("pass_orders").select("id, amount_won, pass_count, created_at").eq("status", "failed").order("created_at", { ascending: false }).limit(20),
    sb.from("profiles").select("id", { count: "exact", head: true }),
  ]);
  const head = <PageHead title="운영자 · 회원·크레딧" desc="회원의 크레딧·이용권을 지급·회수하고, 환불 요청과 결제 실패를 봅니다." />;
  const err = mem.error ?? today.error ?? refunds.error ?? failed.error ?? total.error;
  if (err) return <Page wide>{head}<Notice tone="error">{dbError(err.message)}</Notice></Page>;
  const all = (mem.data ?? []) as Member[];
  const rows = all.slice(0, SIZE);
  // 공인한 크리에이터 표시(0060). 표가 아직 없으면 null이고 버튼을 감춘다
  const gr = rows.length ? await sb.from("member_grades").select("user_id").eq("grade", "certified_creator").in("user_id", rows.map((m) => m.user_id)) : null;
  const creators = gr && !gr.error ? new Set((gr.data as { user_id: string }[]).map((x) => x.user_id)) : null;
  const hasNext = all.length > SIZE;
  const t = ((today.data ?? []) as { total: number; via_email: number; via_social: number }[])[0] ?? { total: 0, via_email: 0, via_social: 0 };

  let picked: { id: string; name: string; ledger: { id: number; kind: string; amount: number; created_at: string }[] } | null = null;
  if (sel) {
    const [pp, pr, lg] = await Promise.all([
      sb.from("producer_profiles").select("nickname").eq("user_id", sel).limit(1),
      sb.from("profiles").select("display_name").eq("id", sel).limit(1),
      sb.from("credit_ledger").select("id, kind, amount, created_at").eq("user_id", sel).order("created_at", { ascending: false }).limit(30),
    ]);
    const name = (pp.data?.[0] as { nickname: string } | undefined)?.nickname ?? (pr.data?.[0] as { display_name: string } | undefined)?.display_name ?? "(이름 없음)";
    picked = { id: sel, name, ledger: (lg.data ?? []) as { id: number; kind: string; amount: number; created_at: string }[] };
  }
  const refundRows = (refunds.data ?? []) as { id: string; reason: string; detail: string; status: string; created_at: string }[];
  const failRows = (failed.data ?? []) as { id: string; amount_won: number; pass_count: number; created_at: string }[];
  const link = (over: Partial<{ page: number }>, user = q.f.user) => tableHref(base, { ...q, f: { ...q.f, user } }, over);

  return (
    <Page wide>
      {head}
      <section className={`${card} flex flex-wrap gap-6`} aria-label="오늘 가입">
        <div><p className="text-[12px]">전체 회원</p><p className="text-[22px] font-bold text-title">{total.count ?? 0}</p><p className="text-[11px]">프로필이 만들어진 회원 수</p></div>
        <div><p className="text-[12px]">오늘 가입</p><p className="text-[22px] font-bold text-title">{t.total}</p></div>
        <div><p className="text-[12px]">이메일</p><p className="text-[22px] font-bold text-title">{t.via_email}</p></div>
        <div><p className="text-[12px]">소셜</p><p className="text-[22px] font-bold text-title">{t.via_social}</p></div>
      </section>

      <form action={base} method="get" className={`${card} flex flex-wrap items-end gap-3 py-4`}>
        <div className="min-w-[180px] flex-1"><label htmlFor="m-q" className={label}>닉네임 검색</label><input id="m-q" name="q" defaultValue={q.q} className={input} /></div>
        <button type="submit" className="inline-flex min-h-11 items-center rounded-lg bg-jaju px-5 text-[13px] font-bold text-white">검색</button>
        <Link href={base} className={btn2}>처음으로</Link>
      </form>
      <Notice>회원의 이메일·연락처·비밀번호는 열지 않습니다. 닉네임·가입 방식·크레딧·이용권 수만 봅니다.</Notice>

      <section className={`${card} overflow-x-auto`}>
        {rows.length === 0 ? <p className="text-[13px]">조건에 맞는 회원이 없어요.</p> : (
          <table className="w-full min-w-[700px] text-[13px]">
            <thead><tr className="border-b border-[#e8dfe3]">{["닉네임", "가입 방식", "이메일 확인", "크리에이터", "크레딧", "이용권", "가입일", "작업"].map((h) => <th key={h} scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.user_id} className={`border-b border-[#e8dfe3] ${m.user_id === sel ? "bg-[#F5ECF0]" : ""}`}>
                  <td className="px-3 py-2">{m.nickname}</td><td className="px-3 py-2">{PROVIDER[m.provider] ?? m.provider}</td><td className="px-3 py-2">{m.email_confirmed ? "확인" : "안 함"}</td>
                  <td className="px-3 py-2">{creators?.has(m.user_id) ? <b className="text-teal">공인</b> : "-"}</td>
                  <td className="px-3 py-2">{m.credit_balance}</td><td className="px-3 py-2">{m.pass_count}</td><td className="whitespace-nowrap px-3 py-2">{formatKstShort(m.created_at)}</td>
                  <td className="px-3 py-2"><div className="flex flex-wrap gap-1.5"><Link href={link({}, m.user_id)} className={btnSmall}>지급·회수</Link>
                    {creators && <ActionButton action={setCreator} hidden={{ user_id: m.user_id, on: creators.has(m.user_id) ? "0" : "1" }} label={creators.has(m.user_id) ? "공인 풀기" : "크리에이터로 공인"} danger={creators.has(m.user_id)} confirmText={creators.has(m.user_id) ? `「${m.nickname}」님의 공인을 풀까요? 새 작품과 회차를 올릴 수 없게 돼요. 이미 공개된 작품은 그대로 있어요.` : `「${m.nickname}」님을 크리에이터로 공인할까요? 작품을 올릴 수 있게 돼요.`} />}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <nav aria-label="쪽 이동" className="flex items-center justify-center gap-3 text-[13px]">
        {q.page > 1 ? <Link className={btnSmall} href={link({ page: q.page - 1 })}>이전</Link> : <span className="w-14" />}
        <span>{q.page}쪽</span>
        {hasNext ? <Link className={btnSmall} href={link({ page: q.page + 1 })}>다음</Link> : <span className="w-14" />}
      </nav>

      {picked && (
        <section className={card} aria-labelledby="pk-h">
          <h2 id="pk-h" className="mb-1 text-[16px] font-bold text-title">지급·회수 · {picked.name}</h2>
          <p className="mb-4 text-[12px]">모든 지급·회수는 이유와 함께 이력에 남습니다. 이용권은 결제 뒤 서버가 넣는 것이 원칙이고, 운영자 지급은 예외입니다.</p>
          <div className="grid gap-6 lg:grid-cols-3">
            <AdminForm action={adjustCredit} submit="크레딧 처리" confirmText="크레딧을 처리할까요? 이력에 남아요.">
              <input type="hidden" name="user_id" value={picked.id} />
              <h3 className="text-[14px] font-bold text-title">크레딧 지급(+)·회수(−)</h3>
              <div><label className={label} htmlFor="ac-a">양 (예: 10 또는 -5)</label><input id="ac-a" name="amount" inputMode="numeric" required className={input} /></div>
              <div><label className={label} htmlFor="ac-r">이유 (필수)</label><input id="ac-r" name="reason" maxLength={200} required className={input} /></div>
            </AdminForm>
            <AdminForm action={grantPass} submit="이용권 지급" confirmText="이용권을 지급할까요?">
              <input type="hidden" name="user_id" value={picked.id} />
              <h3 className="text-[14px] font-bold text-title">이용권 지급</h3>
              <div><label className={label} htmlFor="gp-c">장 수 (1~100)</label><input id="gp-c" name="count" inputMode="numeric" required className={input} /></div>
              <div><label className={label} htmlFor="gp-e">만료 시각 (한국 시간, 비우면 기간 없음)</label><input id="gp-e" name="expires_at" type="datetime-local" className={input} /></div>
              <div><label className={label} htmlFor="gp-r">이유 (필수)</label><input id="gp-r" name="reason" maxLength={200} required className={input} /></div>
            </AdminForm>
            <AdminForm action={revokePass} submit="이용권 회수" confirmText="이용권을 회수할까요? 만료 처리되고 되돌리는 기능은 없어요.">
              <input type="hidden" name="user_id" value={picked.id} />
              <h3 className="text-[14px] font-bold text-title">이용권 회수</h3>
              <div><label className={label} htmlFor="rp-c">장 수 (1~100, 먼저 만료될 것부터)</label><input id="rp-c" name="count" inputMode="numeric" required className={input} /></div>
              <div><label className={label} htmlFor="rp-r">이유 (필수)</label><input id="rp-r" name="reason" maxLength={200} required className={input} /></div>
            </AdminForm>
          </div>
          <h3 className="mb-2 mt-6 text-[14px] font-bold text-title">크레딧 이력 (최근 30건)</h3>
          {picked.ledger.length === 0 ? <p className="text-[13px]">이력이 없어요.</p> : (
            <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3] text-[13px]">
              {picked.ledger.map((l) => <li key={l.id} className="flex flex-wrap gap-4 py-2"><span className="w-36">{formatKstShort(l.created_at)}</span><span className="flex-1">{LEDGER_KIND[l.kind] ?? l.kind}</span><span className="font-medium text-title">{l.amount > 0 ? `+${l.amount}` : l.amount}</span></li>)}
            </ul>
          )}
        </section>
      )}

      <section className={card} aria-labelledby="rf-h">
        <h2 id="rf-h" className="mb-1 text-[16px] font-bold text-title">환불 요청 ({refundRows.length})</h2>
        <p className="mb-3 text-[12px]">환불 규칙(앱 명세 9-3)은 확인 전입니다. 여기서는 처리 상태만 기록하며 실제 환불(돈)은 하지 않습니다. 상태를 바꾸면 회원에게 앱 알림이 갑니다.</p>
        {refundRows.length === 0 ? <p className="text-[13px]">환불 요청이 없어요.</p> : (
          <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3]">
            {refundRows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-[220px] flex-1"><p className="text-[13px] text-title">{r.reason}</p><p className="text-[12px]">{cut(r.detail || "(내용 없음)")} · {formatKstShort(r.created_at)}</p></div>
                <span className="rounded-full border border-[#e8dfe3] px-2.5 py-0.5 text-[11px]">{REFUND_STATUS[r.status] ?? r.status}</span>
                <div className="flex flex-wrap gap-1.5">{(REFUND_NEXT[r.status] ?? []).map((n) => <ActionButton key={n} action={setRefundStatus} hidden={{ id: r.id, status: n }} label={REFUND_STATUS[n]} danger={n === "rejected"} confirmText={n === "rejected" ? "이 환불 요청을 거절할까요?" : undefined} />)}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card} aria-labelledby="pf-h">
        <h2 id="pf-h" className="mb-3 text-[16px] font-bold text-title">결제 실패 (최근 20건)</h2>
        {failRows.length === 0 ? <p className="text-[13px]">결제 실패가 없어요.</p> : (
          <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3] text-[13px]">
            {failRows.map((o) => <li key={o.id} className="flex flex-wrap gap-4 py-2"><span className="w-36">{formatKstShort(o.created_at)}</span><span className="flex-1">이용권 {o.pass_count}장</span><span>{o.amount_won.toLocaleString("ko-KR")}원</span></li>)}
          </ul>
        )}
      </section>
    </Page>
  );
}

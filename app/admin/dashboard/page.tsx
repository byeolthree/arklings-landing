import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { dbError } from "@/lib/admin/gate";
import { ACTION_KO, kstDayStartIso, latestByScreen, recentCutoffIso, RULES, SCREENS, staleCutoffIso, type AuditLine } from "@/lib/admin/dashboard";
import { formatKstShort } from "@/lib/time";
import { btnSmall, card, Notice, Page, PageHead } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 대시보드", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// A1 대시보드(읽기 전용): 오늘 숫자, 할 일 건수, 화면별 마지막 고친 때, 운영 규칙. 모든 읽기는 운영자 본인 연결(RLS)로 한다.
export default async function AdminDashboardPage() {
  await requireUser("/admin/dashboard");
  if (!(await isAdminUser())) notFound();
  const sb = await createAuthClient();
  const now = new Date();
  const day = kstDayStartIso(now);
  const stale = staleCutoffIso(now);
  const nowIso = now.toISOString();
  const head = <PageHead title="운영자 · 대시보드" desc="오늘 숫자와 처리할 일, 앱이 읽는 화면의 마지막 고친 때를 봅니다." />;
  const head1 = { count: "exact" as const, head: true };

  const [signup, rec, ticketsOpen, ticketsStale, reports, notifDue, bannerEnded, refunds, failed, audit] = await Promise.all([
    sb.rpc("admin_count_signups_today"),
    sb.from("credit_ledger").select("user_id").eq("kind", "recommend").gte("created_at", day).limit(5000),
    sb.from("support_tickets").select("id", head1).eq("status", "open"),
    sb.from("support_tickets").select("id", head1).eq("status", "open").lt("created_at", stale),
    sb.from("kingdom_reports").select("id", head1).eq("status", "open"),
    sb.from("app_notifications").select("id", head1).is("sent_at", null).not("scheduled_at", "is", null).lt("scheduled_at", nowIso),
    sb.from("home_banners").select("id", head1).eq("is_published", true).not("ends_at", "is", null).lt("ends_at", nowIso),
    sb.from("refund_requests").select("id", head1).eq("status", "requested"),
    sb.from("pass_orders").select("id", head1).eq("status", "failed").gte("created_at", recentCutoffIso(now)),
    sb.from("admin_audit").select("target_table, at, action").in("target_table", SCREENS.flatMap((s) => s.tables)).order("at", { ascending: false }).limit(500),
  ]);
  const err = [signup, rec, ticketsOpen, ticketsStale, reports, notifDue, bannerEnded, refunds, failed, audit].find((r) => r.error)?.error;
  if (err) return <Page wide>{head}<Notice tone="error">{dbError(err.message)}</Notice></Page>;

  const t = ((signup.data ?? []) as { total: number; via_email: number; via_social: number }[])[0] ?? { total: 0, via_email: 0, via_social: 0 };
  const recommenders = new Set(((rec.data ?? []) as { user_id: string }[]).map((r) => r.user_id)).size;
  const todos: { label: string; n: number; href: string; note?: string }[] = [
    { label: "답하지 않은 문의", n: ticketsOpen.count ?? 0, href: "/admin/settings?tab=tickets&status=open", note: `3일 넘음 ${ticketsStale.count ?? 0}건` },
    { label: "신고된 킹덤 글(접수 상태)", n: reports.count ?? 0, href: "/admin/kingdom?tab=reports&status=open" },
    { label: "예약 시각이 지난 알림", n: notifDue.count ?? 0, href: "/admin/notify" },
    { label: "게시 기간이 끝난 홈 배너", n: bannerEnded.count ?? 0, href: "/admin/home" },
    { label: "환불 요청(요청 상태)", n: refunds.count ?? 0, href: "/admin/members" },
    { label: "결제 실패(최근 7일)", n: failed.count ?? 0, href: "/admin/members" },
  ];
  const screens = latestByScreen((audit.data ?? []) as AuditLine[]);

  return (
    <Page wide>
      {head}
      <section aria-label="오늘 숫자" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={card}><p className="text-[12px]">오늘 가입</p><p className="text-[24px] font-bold text-title">{t.total}</p><p className="text-[12px]">이메일 {t.via_email} · 소셜 {t.via_social}</p></div>
        <div className={card}><p className="text-[12px]">오늘 읽은 회차</p><p className="text-[16px] font-bold text-title">집계 자료 없음</p><p className="text-[12px]">읽은 기록은 회원 본인만 읽을 수 있어서 운영자 화면에서는 아직 셀 수 없어요.</p></div>
        <div className={card}><p className="text-[12px]">오늘 추천 크레딧</p><p className="text-[24px] font-bold text-title">{recommenders}</p><p className="text-[12px]">추천한 회원 수(한국 시간 0시부터)</p></div>
        <div className={card}><p className="text-[12px]">답하지 않은 문의</p><p className="text-[24px] font-bold text-title">{ticketsOpen.count ?? 0}</p><p className="text-[12px]">3일 넘은 문의 {ticketsStale.count ?? 0}건</p></div>
      </section>

      <section className={card} aria-labelledby="td-h">
        <h2 id="td-h" className="mb-3 text-[16px] font-bold text-title">할 일</h2>
        <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3]">
          {todos.map((x) => (
            <li key={x.label} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-[200px] flex-1 text-[14px] text-title">{x.label}{x.note ? <span className="ml-2 text-[12px] text-body">({x.note})</span> : null}</span>
              <span className={`min-w-8 text-right text-[16px] font-bold ${x.n > 0 ? "text-jaju" : "text-body"}`}>{x.n}</span>
              <Link href={x.href} className={btnSmall}>열기</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} overflow-x-auto`} aria-labelledby="sc-h">
        <h2 id="sc-h" className="mb-3 text-[16px] font-bold text-title">앱이 읽는 화면 · 마지막 고친 때</h2>
        <table className="w-full min-w-[560px] text-[13px]">
          <thead><tr className="border-b border-[#e8dfe3]">{["화면", "마지막 고친 때", "한 일", "바로 가기"].map((h) => <th key={h} scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">{h}</th>)}</tr></thead>
          <tbody>
            {screens.map((s) => (
              <tr key={s.label} className="border-b border-[#e8dfe3]">
                <td className="px-3 py-2">{s.label}</td>
                <td className="whitespace-nowrap px-3 py-2">{s.last ? formatKstShort(s.last.at) : "—"}</td>
                <td className="px-3 py-2">{s.last ? (ACTION_KO[s.last.action] ?? s.last.action) : "기록 없음"}</td>
                <td className="px-3 py-2"><Link href={s.href} className={btnSmall}>열기</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[12px]">운영자는 한 계정이라 고친 사람은 따로 보여 주지 않습니다. 이 기록은 운영 기록(<code>admin_audit</code>)에서 읽으며, 운영 기록이 생기기 전에 고친 것은 나오지 않습니다.</p>
      </section>

      <section className={card} aria-labelledby="ru-h">
        <h2 id="ru-h" className="mb-3 text-[16px] font-bold text-title">운영 규칙</h2>
        <ul className="grid gap-1.5 text-[13px] leading-5">{RULES.map((r) => <li key={r}>· {r}</li>)}</ul>
      </section>
    </Page>
  );
}

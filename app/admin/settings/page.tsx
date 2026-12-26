import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { dbError, isoToKstInput } from "@/lib/admin/gate";
import { A2_TEXT_KEYS, FLAGS, isStale, LEGAL_KINDS, STABS, TICKET_KIND } from "@/lib/admin/settings";
import { parseTable } from "@/lib/admin/table";
import { CONSENT_VERSION } from "@/lib/consent";
import { formatKstShort } from "@/lib/time";
import { addLegalVersion, answerTicket, deleteFaq, deleteProduct, saveFaq, saveProduct, saveText, setFaqPublished, setFlag, setProductPublished } from "@/app/actions/admin-settings";
import { ActionButton, AdminForm, LiveRows } from "@/components/admin/controls";
import { FaqFields, ProductFields, ShareRewardForm, type FaqRow, type ProductRow } from "@/components/admin/settings-forms";
import { area, btn2, card, input, label, Notice, Page, PageHead, Pager } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 앱 설정·고객센터", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const SIZE = 20;
const cut = (s: string, n = 80) => (s.length > n ? `${s.slice(0, n)}…` : s);
const pill = (on: boolean) => <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${on ? "bg-[#16794b] text-white" : "border border-[#e8dfe3] text-body"}`}>{on ? "게시 중" : "숨김"}</span>;

// A7 앱 설정·고객센터: 이용권 상품 / 고정 문구 / 약관 / 고객 문의 / 자주 묻는 질문 / 앱 동작 스위치.
export default async function AdminSettingsPage({ searchParams }: { searchParams: SP }) {
  await requireUser("/admin/settings");
  if (!(await isAdminUser())) notFound();
  const q = parseTable(await searchParams, ["created"], "created", ["tab", "status"]);
  const tab = STABS.find((t) => t.id === q.f.tab) ?? STABS[0];
  q.f.tab = tab.id;
  const sb = await createAuthClient();
  const base = "/admin/settings";
  const head = <PageHead title="운영자 · 앱 설정·고객센터" desc="이용권 상품, 앱 안 고정 문구, 약관, 고객 문의, 자주 묻는 질문, 앱 동작 스위치를 관리합니다." />;
  const tabs = (
    <nav aria-label="앱 설정 탭" className="flex flex-wrap gap-2">
      {STABS.map((t) => (
        <Link key={t.id} href={`${base}?tab=${t.id}`} aria-current={t.id === tab.id ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-lg px-4 text-[13px] ${t.id === tab.id ? "bg-jaju font-bold text-white" : "border border-[#e8dfe3] bg-white text-body"}`}>{t.label}</Link>
      ))}
    </nav>
  );
  const fail = (m: string) => <Page wide>{head}{tabs}<Notice tone="error">{dbError(m)}</Notice></Page>;

  if (tab.id === "products") {
    const r = await sb.from("pass_products").select("id, name, price_won, duration_days, credits, sort_order, is_published").order("sort_order").order("created_at");
    if (r.error) return fail(r.error.message);
    const rows = (r.data ?? []) as ProductRow[];
    return (
      <Page wide>
        {head}{tabs}
        <Notice>가격·기간·크레딧은 코드에 적지 않고 여기 값을 앱이 읽습니다. 처음 더한 상품은 숨김이고 「게시」를 눌러야 앱에 나옵니다. 숨긴 상품만 지울 수 있어요.</Notice>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">상품 더하기</h2>
          <AdminForm action={saveProduct} submit="더하기"><ProductFields idp="np" /></AdminForm></section>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">상품 목록 ({rows.length})</h2>
          {rows.length === 0 && <p className="text-[13px]">아직 상품이 없어요.</p>}
          <LiveRows className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3] empty:border-0" gone="상품을 지웠어요" added="방금 더했어요. 「게시」를 눌러야 앱에 나와요" rows={rows.map((p) => ({ id: p.id, name: p.name, node: (
                <div className="grid gap-3 py-4">
                  <div className="flex flex-wrap items-center gap-3"><span className="text-[14px] font-medium text-title">{p.name}</span>{pill(p.is_published)}
                    <ActionButton action={setProductPublished} hidden={{ id: p.id, publish: p.is_published ? "0" : "1" }} label={p.is_published ? "숨기기" : "게시"} />
                    <ActionButton action={deleteProduct} hidden={{ id: p.id }} label="삭제" danger disabled={p.is_published} title={p.is_published ? "먼저 숨겨야 지울 수 있어요" : undefined} confirmText={`「${p.name}」을(를) 지울까요? 되돌릴 수 없어요.`} /></div>
                  <AdminForm action={saveProduct} submit="저장"><ProductFields p={p} idp={`p-${p.id}`} /></AdminForm>
                </div>
          ) }))} />
        </section>
      </Page>
    );
  }

  if (tab.id === "texts") {
    const r = await sb.from("app_texts").select("key, body, updated_at").order("key");
    if (r.error) return fail(r.error.message);
    const rows = ((r.data ?? []) as { key: string; body: string; updated_at: string }[]).filter((t) => !A2_TEXT_KEYS.includes(t.key));
    return (
      <Page wide>
        {head}{tabs}
        <Notice>자리 이름은 앱이 정합니다(예: capture_warning, credit_empty, login_needed, pass_guide). 같은 자리 이름으로 저장하면 문구가 고쳐집니다. 홈의 이어보기 문구는 「홈 화면 관리」에서 고칩니다.</Notice>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">문구 더하기·고치기</h2>
          <AdminForm action={saveText}>
            <div><label className={label} htmlFor="tx-k">자리 이름 (영문 소문자·숫자·_)</label><input id="tx-k" name="key" maxLength={60} required className={input} /></div>
            <div><label className={label} htmlFor="tx-b">문구 (1~2000자)</label><textarea id="tx-b" name="body" rows={3} maxLength={2000} required className={area} /></div>
          </AdminForm></section>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">저장된 문구 ({rows.length})</h2>
          {rows.length === 0 ? <p className="text-[13px]">아직 저장된 문구가 없어요. 앱은 비어 있으면 기본 문구를 씁니다.</p> : (
            <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3]">
              {rows.map((t) => (
                <li key={t.key} className="py-4"><p className="mb-2 text-[12px]"><code>{t.key}</code> · {formatKstShort(t.updated_at)} 고침</p>
                  <AdminForm action={saveText} submit="저장"><input type="hidden" name="key" value={t.key} /><textarea name="body" aria-label={`${t.key} 문구`} rows={3} maxLength={2000} required defaultValue={t.body} className={area} /></AdminForm></li>
              ))}
            </ul>
          )}
        </section>
      </Page>
    );
  }

  if (tab.id === "legal") {
    const r = await sb.from("legal_docs").select("id, kind, version, body, effective_at, created_at").order("kind").order("version", { ascending: false }).limit(60);
    if (r.error) return fail(r.error.message);
    const rows = (r.data ?? []) as { id: string; kind: string; version: number; body: string; effective_at: string; created_at: string }[];
    const now = new Date().getTime();
    return (
      <Page wide>
        {head}{tabs}
        <Notice>약관은 고치거나 지울 수 없고, 고칠 때는 새 버전 줄을 더합니다. 시행일이 지난 줄 가운데 가장 높은 버전이 지금 약관입니다. 앱의 약관 동의 기록은 이 버전으로 남습니다.</Notice>
        <section className={card} aria-labelledby="cv-h">
          <h2 id="cv-h" className="mb-2 text-[16px] font-bold text-title">웹 가입 동의 문구 버전 (읽기 전용)</h2>
          <p className="text-[13px]">웹의 가입·협업 신청 동의(<code>lib/consent.ts</code>)는 따로 관리하며 현재 버전은 <b>{CONSENT_VERSION}</b> 입니다. 이 화면의 약관 버전과 이어져 있지 않습니다. 개인정보 수집·이용 최신 약관: {(() => { const cur = rows.find((d) => d.kind === "privacy" && new Date(d.effective_at).getTime() <= now); return cur ? `버전 ${cur.version}` : "아직 없음"; })()}</p>
        </section>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">새 버전 더하기</h2>
          <AdminForm action={addLegalVersion} submit="새 버전 더하기" confirmText="새 버전 줄을 더할까요? 더한 줄은 고치거나 지울 수 없어요.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={label} htmlFor="lg-k">종류</label><select id="lg-k" name="kind" required defaultValue="" className={input}><option value="" disabled>고르기</option>{Object.entries(LEGAL_KINDS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
              <div><label className={label} htmlFor="lg-e">시행일 (한국 시간, 비우면 지금)</label><input id="lg-e" name="effective_at" type="datetime-local" className={input} /></div>
            </div>
            <div><label className={label} htmlFor="lg-b">본문 (1~50000자)</label><textarea id="lg-b" name="body" rows={10} maxLength={50000} required className={area} /></div>
          </AdminForm></section>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">버전 기록</h2>
          {rows.length === 0 ? <p className="text-[13px]">아직 약관이 없어요.</p> : (
            <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3]">
              {rows.map((d) => (
                <li key={d.id} className="py-3"><p className="text-[13px] text-title">{LEGAL_KINDS[d.kind] ?? d.kind} · 버전 {d.version} · 시행 {formatKstShort(d.effective_at)}{new Date(d.effective_at).getTime() > now ? " (예약)" : ""}</p>
                  <details className="mt-1"><summary className="cursor-pointer text-[12px] text-jaju">본문 보기</summary><p className="mt-2 whitespace-pre-wrap text-[12px] leading-5">{d.body}</p></details></li>
              ))}
            </ul>
          )}
        </section>
      </Page>
    );
  }

  if (tab.id === "tickets") {
    let qb = sb.from("support_tickets").select("id, kind, title, body, status, answer, answered_at, created_at", { count: "exact" });
    if (q.f.status === "open" || q.f.status === "answered") qb = qb.eq("status", q.f.status);
    const r = await qb.order("created_at", { ascending: q.dir === "asc" }).range((q.page - 1) * SIZE, q.page * SIZE - 1);
    if (r.error) return fail(r.error.message);
    const rows = (r.data ?? []) as { id: string; kind: string; title: string; body: string; status: string; answer: string | null; answered_at: string | null; created_at: string }[];
    return (
      <Page wide>
        {head}{tabs}
        <form action={base} method="get" className={`${card} flex flex-wrap items-end gap-3 py-4`}>
          <input type="hidden" name="tab" value="tickets" />
          <div className="min-w-[130px]"><label htmlFor="tk-s" className={label}>상태</label><select id="tk-s" name="status" defaultValue={q.f.status ?? ""} className={input}><option value="">전체</option><option value="open">미답변</option><option value="answered">답변함</option></select></div>
          <div className="min-w-[130px]"><label htmlFor="tk-d" className={label}>정렬</label><select id="tk-d" name="dir" defaultValue={q.dir} className={input}><option value="desc">최근 먼저</option><option value="asc">오래된 먼저</option></select></div>
          <button type="submit" className="inline-flex min-h-11 items-center rounded-lg bg-jaju px-5 text-[13px] font-bold text-white">조건 적용</button>
          <Link href={`${base}?tab=tickets`} className={btn2}>처음으로</Link>
        </form>
        <Notice>답변을 저장하면 문의한 회원에게 앱 알림이 갑니다. 회원이 남긴 답변받을 이메일은 이 화면에 열지 않고, 답변을 저장하면 서버가 그 이메일로 답변 메일도 보냅니다.</Notice>
        <section className={card}>
          {rows.length === 0 ? <p className="text-[13px]">문의가 없어요.</p> : (
            <ul className="divide-y divide-[#e8dfe3]">
              {rows.map((t) => (
                <li key={t.id} className="py-4">
                  <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-[#e8dfe3] px-2.5 py-0.5 text-[11px]">{TICKET_KIND[t.kind] ?? t.kind}</span>
                    <span className="text-[14px] font-medium text-title">{t.title}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${t.status === "open" ? "bg-[#D89A24] text-title" : "bg-[#16794b] text-white"}`}>{t.status === "open" ? (isStale(t.created_at) ? "미답변 · 3일 넘음" : "미답변") : "답변함"}</span>
                    <span className="text-[12px]">{formatKstShort(t.created_at)}</span></div>
                  <p className="mt-2 whitespace-pre-wrap text-[13px] leading-5">{cut(t.body, 600)}</p>
                  <div className="mt-3"><AdminForm action={answerTicket} submit={t.status === "open" ? "답변 보내기" : "답변 고치기"}>
                    <input type="hidden" name="id" value={t.id} />
                    <div><label className={label} htmlFor={`an-${t.id}`}>답변 (1~3000자){t.answered_at ? ` · ${formatKstShort(t.answered_at)} 답함` : ""}</label><textarea id={`an-${t.id}`} name="answer" rows={3} maxLength={3000} required defaultValue={t.answer ?? ""} className={area} /></div>
                  </AdminForm></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <Pager base={base} q={q} total={r.count ?? 0} size={SIZE} />
      </Page>
    );
  }

  if (tab.id === "faq") {
    const r = await sb.from("faq_items").select("id, question, answer, sort_order, is_published").order("sort_order").order("created_at");
    if (r.error) return fail(r.error.message);
    const rows = (r.data ?? []) as FaqRow[];
    return (
      <Page wide>
        {head}{tabs}
        <Notice>자주 묻는 질문은 게시한 것만 앱에 나옵니다. 처음 더한 질문은 숨김이고, 숨긴 질문만 지울 수 있어요.</Notice>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">질문 더하기</h2><AdminForm action={saveFaq} submit="더하기"><FaqFields idp="nf" /></AdminForm></section>
        <section className={card}><h2 className="mb-3 text-[16px] font-bold text-title">질문 목록 ({rows.length})</h2>
          {rows.length === 0 && <p className="text-[13px]">아직 질문이 없어요.</p>}
          <LiveRows className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3] empty:border-0" gone="질문을 지웠어요" added="방금 더했어요. 「게시」를 눌러야 앱에 나와요" rows={rows.map((f) => ({ id: f.id, name: cut(f.question, 60), node: (
                <div className="grid gap-3 py-4">
                  <div className="flex flex-wrap items-center gap-3"><span className="text-[14px] font-medium text-title">{cut(f.question, 60)}</span>{pill(f.is_published)}
                    <ActionButton action={setFaqPublished} hidden={{ id: f.id, publish: f.is_published ? "0" : "1" }} label={f.is_published ? "숨기기" : "게시"} />
                    <ActionButton action={deleteFaq} hidden={{ id: f.id }} label="삭제" danger disabled={f.is_published} title={f.is_published ? "먼저 숨겨야 지울 수 있어요" : undefined} confirmText="이 질문을 지울까요? 되돌릴 수 없어요." /></div>
                  <AdminForm action={saveFaq} submit="저장"><FaqFields f={f} idp={`f-${f.id}`} /></AdminForm>
                </div>
          ) }))} />
        </section>
      </Page>
    );
  }

  if (tab.id === "reward") {
    const r = await sb.from("app_settings").select("key, value, updated_at").in("key", ["share_reward_credits", "share_reward_daily_cap"]);
    if (r.error) return fail(r.error.message);
    const rows = new Map(((r.data ?? []) as { key: string; value: unknown; updated_at: string }[]).map((x) => [x.key, x]));
    const num = (k: string) => { const v = rows.get(k)?.value; return typeof v === "number" ? v : null; };
    const credits = num("share_reward_credits");
    const cap = num("share_reward_daily_cap");
    const last = [...rows.values()].map((x) => x.updated_at).sort().pop();
    return (
      <Page wide>
        {head}{tabs}
        <Notice>공유 링크로 가입한 사람이 생기면 링크를 만든 회원이 받는 크레딧을 정합니다. 금액은 코드에 정해 두지 않았고 여기서 적은 값을 앱이 읽습니다. 0이면 가입 경로만 기록하고 크레딧은 주지 않습니다. 하루 상한을 비우면 제한이 없습니다.</Notice>
        <section className={card}>
          <h2 className="mb-1 text-[16px] font-bold text-title">공유 보상 설정</h2>
          <p className="mb-3 text-[12px]">지금 값: 보상 {credits === null ? "값 없음(0으로 봅니다)" : `${credits.toLocaleString("ko-KR")} 크레딧`} · 하루 상한 {cap === null ? "제한 없음" : `${cap.toLocaleString("ko-KR")}명`}{last ? ` · ${formatKstShort(last)} 고침` : ""}</p>
          <ShareRewardForm key={`${credits}-${cap}-${last ?? ""}`} credits={credits} dailyCap={cap} />
        </section>
      </Page>
    );
  }

  // flags
  const r = await sb.from("app_flags").select("key, enabled, updated_at");
  if (r.error) return fail(r.error.message);
  const cur = new Map(((r.data ?? []) as { key: string; enabled: boolean; updated_at: string }[]).map((f) => [f.key, f]));
  return (
    <Page wide>
      {head}{tabs}
      <Notice>앱이 읽는 스위치입니다. 켜고 끄면 바로 앱에 반영됩니다. 「비회원 구매 허용」 스위치는 규칙이 정해지기 전이라 두지 않았습니다.</Notice>
      <section className={card}>
        <ul className="divide-y divide-[#e8dfe3]">
          {FLAGS.map((f) => {
            const row = cur.get(f.key);
            const on = row?.enabled ?? false;
            return (
              <li key={f.key} className="flex flex-wrap items-center gap-3 py-4">
                <div className="min-w-[200px] flex-1"><p className="text-[14px] font-medium text-title">{f.label}</p><p className="text-[12px]">{f.hint}{row ? ` · ${isoToKstInput(row.updated_at).replace("T", " ")} 고침` : " · 아직 값이 없어요(꺼짐으로 봅니다)"}</p></div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${on ? "bg-[#16794b] text-white" : "border border-[#e8dfe3] text-body"}`}>{on ? "켜짐" : "꺼짐"}</span>
                <ActionButton action={setFlag} hidden={{ key: f.key, enabled: on ? "0" : "1" }} label={on ? "끄기" : "켜기"} confirmText={f.key === "maintenance" && !on ? "점검 안내를 켜면 앱 사용자에게 바로 보입니다. 켤까요?" : f.key === "signup_open" && on ? "새 회원 가입을 막습니다. 끌까요?" : undefined} />
              </li>
            );
          })}
        </ul>
      </section>
    </Page>
  );
}

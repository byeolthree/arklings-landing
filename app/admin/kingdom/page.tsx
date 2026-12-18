import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { dbError } from "@/lib/admin/gate";
import { KTABS, PERIODS, REPORT_STATUS, sinceIso } from "@/lib/admin/kingdom";
import { parseTable, safeLike } from "@/lib/admin/table";
import { formatKstShort } from "@/lib/time";
import { addPin, deleteFaction, deletePostAdmin, removePin, saveFaction, setPinOrder, setPostHidden, setReportStatus } from "@/app/actions/admin-kingdom";
import { ActionButton, AdminForm } from "@/components/admin/controls";
import { area, btn, btn2, card, input, label, Notice, Page, PageHead, Pager, SortTh } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 킹덤 관리", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const SIZE = 20;
const SORT_COL: Record<string, string> = { created: "created_at", likes: "like_count", comments: "comment_count" };
const cut = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s);

// A4 킹덤 관리: 글 목록(숨기기→삭제), 신고, 진영전 점수, 많이 이야기하는 스토리 고정. 모든 읽기는 운영자 본인 연결(RLS)로 한다.
export default async function AdminKingdomPage({ searchParams }: { searchParams: SP }) {
  await requireUser("/admin/kingdom");
  if (!(await isAdminUser())) notFound();
  const q = parseTable(await searchParams, ["created", "likes", "comments"], "created", ["tab", "nation", "status", "period"]);
  const tab = KTABS.find((t) => t.id === q.f.tab) ?? KTABS[0];
  q.f.tab = tab.id;
  const sb = await createAuthClient();
  const base = "/admin/kingdom";
  const head = <PageHead title="운영자 · 킹덤 관리" desc="킹덤 글을 숨기고 지우며, 신고·진영전 점수·많이 이야기하는 스토리를 관리합니다." />;
  const tabs = (
    <nav aria-label="킹덤 관리 탭" className="flex flex-wrap gap-2">
      {KTABS.map((t) => (
        <Link key={t.id} href={`${base}?tab=${t.id}`} aria-current={t.id === tab.id ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-lg px-4 text-[13px] ${t.id === tab.id ? "bg-jaju font-bold text-white" : "border border-[#e8dfe3] bg-white text-body"}`}>{t.label}</Link>
      ))}
    </nav>
  );
  const nat = await sb.from("nations").select("id, name").order("sort_order").order("id");
  if (nat.error) return <Page wide>{head}{tabs}<Notice tone="error">{dbError(nat.error.message)}</Notice></Page>;
  const nations = (nat.data ?? []) as { id: number; name: string }[];
  const nationName = new Map(nations.map((n) => [n.id, n.name]));
  const nationOpts: [string, string][] = nations.map((n) => [String(n.id), n.name]);

  const filterForm = (selects: { name: string; label: string; options: [string, string][] }[], search?: string) => (
    <form action={base} method="get" className={`${card} flex flex-wrap items-end gap-3 py-4`}>
      <input type="hidden" name="tab" value={tab.id} />
      <input type="hidden" name="sort" value={q.sort} />
      <input type="hidden" name="dir" value={q.dir} />
      {search && <div className="min-w-[180px] flex-1"><label htmlFor="k-q" className={label}>{search}</label><input id="k-q" name="q" defaultValue={q.q} className={input} /></div>}
      {selects.map((s) => (
        <div key={s.name} className="min-w-[130px]">
          <label htmlFor={`k-${s.name}`} className={label}>{s.label}</label>
          <select id={`k-${s.name}`} name={s.name} defaultValue={q.f[s.name] ?? ""} className={input}><option value="">전체</option>{s.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </div>
      ))}
      <button type="submit" className={btn}>조건 적용</button>
      <Link href={`${base}?tab=${tab.id}`} className={btn2}>처음으로</Link>
    </form>
  );

  if (tab.id === "posts") {
    let qb = sb.from("kingdom_posts").select("id, author_id, nation_id, kind, body, like_count, comment_count, hidden_at, created_at", { count: "exact" });
    if (q.q) qb = qb.ilike("body", `%${safeLike(q.q)}%`);
    if (/^\d+$/.test(q.f.nation)) qb = qb.eq("nation_id", Number(q.f.nation));
    if (q.f.status === "hidden") qb = qb.not("hidden_at", "is", null);
    if (q.f.status === "visible") qb = qb.is("hidden_at", null);
    const since = sinceIso(q.f.period);
    if (since) qb = qb.gte("created_at", since);
    const res = await qb.order(SORT_COL[q.sort] ?? "created_at", { ascending: q.dir === "asc" }).range((q.page - 1) * SIZE, q.page * SIZE - 1);
    if (res.error) return <Page wide>{head}{tabs}<Notice tone="error">{dbError(res.error.message)}</Notice></Page>;
    const posts = (res.data ?? []) as { id: string; author_id: string; nation_id: number; kind: string; body: string; like_count: number; comment_count: number; hidden_at: string | null; created_at: string }[];
    const ids = posts.map((p) => p.id);
    const authors = [...new Set(posts.map((p) => p.author_id))];
    const [pp, rep, pw] = await Promise.all([
      authors.length ? sb.from("producer_profiles").select("user_id, nickname").in("user_id", authors) : Promise.resolve({ data: [], error: null }),
      ids.length ? sb.from("kingdom_reports").select("post_id").in("post_id", ids) : Promise.resolve({ data: [], error: null }),
      ids.length ? sb.from("kingdom_post_works").select("post_id, story_works(title)").in("post_id", ids) : Promise.resolve({ data: [], error: null }),
    ]);
    const nick = new Map(((pp.data ?? []) as { user_id: string; nickname: string }[]).map((r) => [r.user_id, r.nickname]));
    const repCount = new Map<string, number>();
    ((rep.data ?? []) as { post_id: string }[]).forEach((r) => repCount.set(r.post_id, (repCount.get(r.post_id) ?? 0) + 1));
    const tags = new Map<string, string[]>();
    ((pw.data ?? []) as unknown as { post_id: string; story_works: { title: string } | { title: string }[] | null }[]).forEach((r) => {
      const w = Array.isArray(r.story_works) ? r.story_works[0] : r.story_works;
      if (w) tags.set(r.post_id, [...(tags.get(r.post_id) ?? []), w.title]);
    });
    return (
      <Page wide>
        {head}{tabs}
        {filterForm([{ name: "nation", label: "나라", options: nationOpts }, { name: "status", label: "상태", options: [["visible", "보임"], ["hidden", "숨김"]] }, { name: "period", label: "기간", options: PERIODS }], "글 내용 검색")}
        <Notice>삭제는 먼저 「숨기기」를 눌러 숨긴 글에만 눌립니다. 지우면 되돌릴 수 없고 올린 그림 파일도 함께 지웁니다.</Notice>
        <section className={`${card} overflow-x-auto`}>
          {posts.length === 0 ? <p className="text-[13px]">조건에 맞는 글이 없어요.</p> : (
            <table className="w-full min-w-[820px] text-[13px]">
              <thead><tr className="border-b border-[#e8dfe3]">
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">글 내용</th>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">닉네임 · 나라</th>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">작품 태그</th>
                <SortTh base={base} q={q} col="likes">좋아요</SortTh>
                <SortTh base={base} q={q} col="comments">댓글</SortTh>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">신고</th>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">상태</th>
                <SortTh base={base} q={q} col="created">올린 때</SortTh>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">작업</th>
              </tr></thead>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id} className="border-b border-[#e8dfe3] align-top">
                    <td className="max-w-[260px] px-3 py-2">{p.body ? cut(p.body, 80) : p.kind === "meme" ? "(그림 글)" : "(내용 없음)"}</td>
                    <td className="px-3 py-2">{nick.get(p.author_id) ?? "—"} · {nationName.get(p.nation_id) ?? "—"}</td>
                    <td className="px-3 py-2">{(tags.get(p.id) ?? []).join(", ") || "—"}</td>
                    <td className="px-3 py-2">{p.like_count}</td>
                    <td className="px-3 py-2">{p.comment_count}</td>
                    <td className="px-3 py-2">{repCount.get(p.id) ?? 0}</td>
                    <td className="px-3 py-2">{p.hidden_at ? "숨김" : "보임"}</td>
                    <td className="whitespace-nowrap px-3 py-2">{formatKstShort(p.created_at)}</td>
                    <td className="px-3 py-2"><div className="flex flex-wrap gap-1.5">
                      <ActionButton action={setPostHidden} hidden={{ id: p.id, hide: p.hidden_at ? "0" : "1" }} label={p.hidden_at ? "다시 보이기" : "숨기기"} />
                      <ActionButton action={deletePostAdmin} hidden={{ id: p.id }} label="삭제" danger disabled={!p.hidden_at} title={p.hidden_at ? undefined : "먼저 숨겨야 지울 수 있어요"} confirmText="이 글을 지울까요? 댓글·좋아요·그림 파일도 함께 지워지고 되돌릴 수 없어요." />
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <Pager base={base} q={q} total={res.count ?? 0} size={SIZE} />
      </Page>
    );
  }

  if (tab.id === "reports") {
    let qb = sb.from("kingdom_reports").select("id, post_id, reason, status, handled_at, created_at", { count: "exact" });
    if (q.f.status in REPORT_STATUS) qb = qb.eq("status", q.f.status);
    const res = await qb.order("created_at", { ascending: q.dir === "asc" }).range((q.page - 1) * SIZE, q.page * SIZE - 1);
    if (res.error) return <Page wide>{head}{tabs}<Notice tone="error">{dbError(res.error.message)}</Notice></Page>;
    const rows = (res.data ?? []) as { id: string; post_id: string; reason: string; status: string; handled_at: string | null; created_at: string }[];
    const pids = [...new Set(rows.map((r) => r.post_id))];
    const pr = pids.length ? await sb.from("kingdom_posts").select("id, body, hidden_at").in("id", pids) : { data: [], error: null };
    const pm = new Map(((pr.data ?? []) as { id: string; body: string; hidden_at: string | null }[]).map((p) => [p.id, p]));
    return (
      <Page wide>
        {head}{tabs}
        {filterForm([{ name: "status", label: "처리 상태", options: Object.entries(REPORT_STATUS) }])}
        <Notice>신고한 회원의 이름은 열지 않습니다. 글을 숨기려면 「글 목록」 탭에서 처리하세요.</Notice>
        <section className={card}>
          {rows.length === 0 ? <p className="text-[13px]">신고가 없어요.</p> : (
            <ul className="divide-y divide-[#e8dfe3]">
              {rows.map((r) => {
                const p = pm.get(r.post_id);
                return (
                  <li key={r.id} className="flex flex-wrap items-start gap-3 py-3">
                    <div className="min-w-[220px] flex-1">
                      <p className="text-[13px] text-title">신고 이유: {r.reason}</p>
                      <p className="mt-1 text-[12px]">글: {p ? `${cut(p.body || "(내용 없음)", 80)}${p.hidden_at ? " · 숨김" : ""}` : "이미 지워진 글"} · {formatKstShort(r.created_at)}</p>
                    </div>
                    <span className="rounded-full border border-[#e8dfe3] px-2.5 py-0.5 text-[11px]">{REPORT_STATUS[r.status] ?? r.status}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {r.status !== "done" && <ActionButton action={setReportStatus} hidden={{ id: r.id, status: "done" }} label="처리함" />}
                      {r.status !== "dismissed" && <ActionButton action={setReportStatus} hidden={{ id: r.id, status: "dismissed" }} label="문제 없음" />}
                      {r.status !== "open" && <ActionButton action={setReportStatus} hidden={{ id: r.id, status: "open" }} label="다시 접수" />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <Pager base={base} q={q} total={res.count ?? 0} size={SIZE} />
      </Page>
    );
  }

  if (tab.id === "factions") {
    const res = await sb.from("faction_weeks").select("id, week_start, nation_id, score, rule_memo").order("week_start", { ascending: false }).order("nation_id").limit(200);
    if (res.error) return <Page wide>{head}{tabs}<Notice tone="error">{dbError(res.error.message)}</Notice></Page>;
    const rows = (res.data ?? []) as { id: string; week_start: string; nation_id: number; score: number; rule_memo: string }[];
    return (
      <Page wide>
        {head}{tabs}
        <Notice>진영전 점수 계산 규칙(앱 명세 9-11)은 아직 확인 전이라, 점수는 운영자가 직접 넣습니다. 같은 주·같은 나라를 다시 저장하면 점수가 고쳐집니다.</Notice>
        <section className={card} aria-labelledby="fa-h">
          <h2 id="fa-h" className="mb-3 text-[16px] font-bold text-title">점수 넣기·고치기</h2>
          <AdminForm action={saveFaction} className="grid gap-4 sm:grid-cols-2">
            <div><label className={label} htmlFor="fa-w">주 시작일</label><input id="fa-w" name="week_start" type="date" required className={input} /></div>
            <div><label className={label} htmlFor="fa-n">나라</label><select id="fa-n" name="nation_id" required defaultValue="" className={input}><option value="" disabled>고르기</option>{nationOpts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
            <div><label className={label} htmlFor="fa-s">점수 (0 이상 정수)</label><input id="fa-s" name="score" inputMode="numeric" required className={input} /></div>
            <div><label className={label} htmlFor="fa-m">규칙 메모 (500자 이하)</label><textarea id="fa-m" name="rule_memo" rows={2} maxLength={500} className={area} /></div>
          </AdminForm>
        </section>
        <section className={`${card} overflow-x-auto`} aria-labelledby="fl-h">
          <h2 id="fl-h" className="mb-3 text-[16px] font-bold text-title">주별 점수</h2>
          {rows.length === 0 ? <p className="text-[13px]">아직 점수가 없어요.</p> : (
            <table className="w-full min-w-[560px] text-[13px]">
              <thead><tr className="border-b border-[#e8dfe3]"><th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">주 시작일</th><th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">나라</th><th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">점수</th><th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">메모</th><th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">작업</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-[#e8dfe3]">
                    <td className="px-3 py-2">{r.week_start}</td><td className="px-3 py-2">{nationName.get(r.nation_id) ?? r.nation_id}</td><td className="px-3 py-2">{r.score}</td><td className="px-3 py-2">{r.rule_memo || "—"}</td>
                    <td className="px-3 py-2"><ActionButton action={deleteFaction} hidden={{ id: r.id }} label="삭제" danger confirmText="이 점수 줄을 지울까요? 되돌릴 수 없어요." /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </Page>
    );
  }

  // pins: 많이 이야기하는 스토리
  const [pins, works, tagRows] = await Promise.all([
    sb.from("story_pins").select("id, work_id, sort_order").eq("kind", "popular").order("sort_order"),
    sb.from("story_works").select("id, title").order("title").limit(500),
    sb.from("kingdom_post_works").select("work_id").limit(5000),
  ]);
  const err = pins.error ?? works.error ?? tagRows.error;
  if (err) return <Page wide>{head}{tabs}<Notice tone="error">{dbError(err.message)}</Notice></Page>;
  const title = new Map(((works.data ?? []) as { id: string; title: string }[]).map((w) => [w.id, w.title]));
  const count = new Map<string, number>();
  ((tagRows.data ?? []) as { work_id: string }[]).forEach((r) => count.set(r.work_id, (count.get(r.work_id) ?? 0) + 1));
  const pinRows = (pins.data ?? []) as { id: string; work_id: string; sort_order: number }[];
  const pinned = new Set(pinRows.map((p) => p.work_id));
  const top = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return (
    <Page wide>
      {head}{tabs}
      <Notice>고정한 작품은 스토리 TOP의 「많이 이야기하는 스토리」 앞에 나옵니다. 글 수는 숨긴 글을 포함해 센 값입니다(최근 5000개 태그까지).</Notice>
      <section className={card} aria-labelledby="pn-h">
        <h2 id="pn-h" className="mb-3 text-[16px] font-bold text-title">고정하기</h2>
        <AdminForm action={addPin} submit="고정" className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1"><label className={label} htmlFor="pn-w">작품</label>
            <select id="pn-w" name="work_id" required defaultValue="" className={input}><option value="" disabled>고르기</option>{[...title.entries()].filter(([id]) => !pinned.has(id)).map(([id, t]) => <option key={id} value={id}>{t} ({count.get(id) ?? 0}글)</option>)}</select>
          </div>
        </AdminForm>
      </section>
      <section className={card} aria-labelledby="pl-h">
        <h2 id="pl-h" className="mb-3 text-[16px] font-bold text-title">고정한 작품 ({pinRows.length})</h2>
        {pinRows.length === 0 ? <p className="text-[13px]">고정한 작품이 없어요.</p> : (
          <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3]">
            {pinRows.map((p) => (
              <li key={p.id} className="flex flex-wrap items-end gap-3 py-3">
                <div className="min-w-[160px] flex-1"><p className="text-[14px] font-medium text-title">{title.get(p.work_id) ?? "(지워진 작품)"}</p><p className="text-[12px]">글 {count.get(p.work_id) ?? 0}개</p></div>
                <AdminForm action={setPinOrder} submit="순서 저장" className="flex items-end gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <div className="w-24"><label className={label} htmlFor={`po-${p.id}`}>순서</label><input id={`po-${p.id}`} name="sort_order" type="number" min={0} max={9999} defaultValue={p.sort_order} className={input} /></div>
                </AdminForm>
                <ActionButton action={removePin} hidden={{ id: p.id }} label="고정 풀기" danger confirmText="고정을 풀까요?" />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={card} aria-labelledby="tp-h">
        <h2 id="tp-h" className="mb-3 text-[16px] font-bold text-title">글이 많은 작품 (참고)</h2>
        {top.length === 0 ? <p className="text-[13px]">작품 태그가 달린 글이 아직 없어요.</p> : <ol className="grid gap-1 text-[13px]">{top.map(([id, n], i) => <li key={id}>{i + 1}. {title.get(id) ?? "(지워진 작품)"} · 글 {n}개{pinned.has(id) ? " · 고정됨" : ""}</li>)}</ol>}
      </section>
    </Page>
  );
}

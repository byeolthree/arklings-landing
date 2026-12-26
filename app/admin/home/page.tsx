import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { dbError, isoToKstInput } from "@/lib/admin/gate";
import { bannerStatus, RESUME_TEXT_KEY, TABS, type BannerKind, type TabId } from "@/lib/admin/home";
import { homeBannerUrl } from "@/lib/story-files";
import { formatKstShort } from "@/lib/time";
import { BannerForm, BannerList, ResumeForm, type BannerRow } from "@/components/admin/home-forms";
import { card, Notice, Page, PageHead } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 홈 화면 관리", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const COLS = "id, kind, title, summary, body, image_path, video_path, thumb_x, thumb_y, work_id, link_url, bg_color, interview, starts_at, ends_at, sort_order, is_published";

// A2 홈 화면 관리: home_banners 한 표로 공지·이벤트 / 하이라이트 / 크리에이터 인터뷰를 다루고, 이어보기 문구는 app_texts 한 줄.
export default async function AdminHomePage({ searchParams }: { searchParams: SP }) {
  await requireUser("/admin/home");
  if (!(await isAdminUser())) notFound();
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.id === one(sp.tab)) ?? TABS[0]);
  const editId = one(sp.edit);
  const sb = await createAuthClient();
  const head = <PageHead title="운영자 · 홈 화면 관리" desc="앱 홈의 공지·이벤트, 하이라이트, 크리에이터 인터뷰를 여기서 고칩니다." />;
  const tabs = (
    <nav aria-label="홈 화면 탭" className="flex flex-wrap gap-2">
      {TABS.map((t) => (
        <Link key={t.id} href={`/admin/home?tab=${t.id}`} aria-current={t.id === tab.id ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-lg px-4 text-[13px] ${t.id === tab.id ? "bg-jaju font-bold text-white" : "border border-[#e8dfe3] bg-white text-body"}`}>{t.label}</Link>
      ))}
    </nav>
  );

  if (tab.id === "resume") {
    const r = await sb.from("app_texts").select("body").eq("key", RESUME_TEXT_KEY).limit(1);
    if (r.error) return <Page>{head}{tabs}<Notice tone="error">{dbError(r.error.message)}</Notice></Page>;
    const cur = (r.data?.[0] as { body: string } | undefined)?.body ?? "";
    return (
      <Page>
        {head}{tabs}
        <section className={card}>
          <h2 className="mb-3 text-[16px] font-bold text-title">이어보기 문구</h2>
          <ResumeForm initial={cur} />
          <p className="mt-3 text-[12px] text-body">앱은 자리 이름 <code>{RESUME_TEXT_KEY}</code> 의 문구를 읽습니다. 비어 있으면 앱이 기본 문구를 씁니다.</p>
        </section>
      </Page>
    );
  }

  const kinds = tab.kinds as BannerKind[];
  const [bn, wk, newest] = await Promise.all([
    sb.from("home_banners").select(COLS).in("kind", kinds).order("sort_order").order("created_at"),
    sb.from("story_works").select("id, title").order("title").limit(500),
    sb.from("home_banners").select("id").in("kind", kinds).order("created_at", { ascending: false }).limit(1),
  ]);
  const err = bn.error ?? wk.error;
  if (err) return <Page>{head}{tabs}<Notice tone="error">{dbError(err.message)}</Notice></Page>;
  const now = new Date();
  const rows: BannerRow[] = ((bn.data ?? []) as Record<string, unknown>[]).map((r) => {
    const s = r.starts_at as string | null;
    const e = r.ends_at as string | null;
    return {
      id: String(r.id), kind: r.kind as BannerKind, title: String(r.title), summary: String(r.summary ?? ""), body: String(r.body ?? ""),
      image_url: r.image_path ? homeBannerUrl(String(r.image_path)) : null, video_path: (r.video_path as string | null) ?? null,
      thumb_x: r.thumb_x === null ? null : Number(r.thumb_x), thumb_y: r.thumb_y === null ? null : Number(r.thumb_y),
      work_id: (r.work_id as string | null) ?? null, link_url: (r.link_url as string | null) ?? null, bg_color: (r.bg_color as string | null) ?? null,
      interview: (r.interview as BannerRow["interview"]) ?? null,
      starts_at: isoToKstInput(s), ends_at: isoToKstInput(e),
      period: s || e ? `${s ? formatKstShort(s) : "처음부터"} ~ ${e ? formatKstShort(e) : "계속"}` : "기간 제한 없음",
      status: bannerStatus({ is_published: Boolean(r.is_published), starts_at: s, ends_at: e }, now), is_published: Boolean(r.is_published),
    };
  });
  const last = newest.data?.[0]?.id ? String(newest.data[0].id) : null;
  const edit = editId ? rows.find((r) => r.id === editId) ?? null : null;
  const works = ((wk.data ?? []) as { id: string; title: string }[]);
  return (
    <Page wide>
      {head}{tabs}
      <Notice>순서는 줄을 끌어서 바꿉니다(↑↓ 버튼도 됩니다). 처음 더한 줄은 숨김 상태이고, 「게시」를 눌러야 앱에 나옵니다. 숨긴 줄만 지울 수 있어요.</Notice>
      <section className={card} aria-labelledby="l-h">
        <h2 id="l-h" className="mb-3 text-[16px] font-bold text-title">{tab.label} 목록</h2>
        <BannerList key={tab.id} rows={rows} kinds={kinds} tab={tab.id as TabId} />
      </section>
      <section className={card} aria-labelledby="f-h">
        <h2 id="f-h" className="mb-3 text-[16px] font-bold text-title">{edit ? `고치기 · ${edit.title}` : "새로 더하기"}</h2>
        {editId && !edit ? <Notice tone="error">고칠 줄을 찾지 못했어요.</Notice> : <BannerForm key={`${tab.id}:${edit?.id ?? "new"}`} tab={tab.id} kind={kinds[0]} edit={edit} works={works} last={last} />}
      </section>
    </Page>
  );
}

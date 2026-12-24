import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { ReviewWorks } from "@/components/admin/review-works";
import { loadReviewWorks } from "@/lib/marketing/load";
import { loadAdminWorks } from "@/lib/stories";
import { DAY_KO } from "@/lib/stories";
import { parseTable } from "@/lib/admin/table";
import { formatKstShort } from "@/lib/time";
import { btn, btn2, card, FilterBar, Notice, Page, PageHead, Pager, SortTh } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 스토리 관리", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const SORTS = ["title", "episodes", "credit", "created"] as const;
const SIZE = 20;
const APP_URL = "https://arklings-app.vercel.app";

// A3 스토리 관리 목록: 작품명 검색, 상태·공개 필터, 머리글 정렬. 작품·회차·문단 고치기는 기존 화면(/admin/stories/<id>)을 그대로 쓴다.
export default async function AdminStoriesPage({ searchParams }: { searchParams: SP }) {
  await requireUser("/admin/stories");
  if (!(await isAdminUser())) notFound(); // 운영자가 아니면 이 화면이 있다는 것도 알리지 않는다
  const q = parseTable(await searchParams, SORTS, "created", ["status", "pub"]);
  const [r, waiting] = await Promise.all([loadAdminWorks(), loadReviewWorks()]);
  const base = "/admin/stories";
  let rows = r.ok ? r.data : [];
  const needle = q.q.toLowerCase();
  rows = rows.filter((w) => (!needle || w.title.toLowerCase().includes(needle)) && (!q.f.status || w.status === q.f.status) && (!q.f.pub || (q.f.pub === "on") === w.is_published));
  const val = (w: (typeof rows)[number]) => (q.sort === "title" ? w.title : q.sort === "episodes" ? w.episodeCount : q.sort === "credit" ? w.creditTotal : w.created_at);
  rows = [...rows].sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * (q.dir === "asc" ? 1 : -1));
  const total = rows.length;
  const page = rows.slice((q.page - 1) * SIZE, q.page * SIZE);
  return (
    <Page wide>
      <ReviewWorks works={waiting} />
      <PageHead title="운영자 · 스토리 관리" desc="작품·회차·문단을 올리고 고칩니다. 제목에 「[시험]」을 붙인 작품은 시험용입니다.">
        <div className="flex gap-2">
          <a href={APP_URL} target="_blank" rel="noopener noreferrer" className={btn2}>앱에서 미리보기</a>
          <Link href="/admin/stories/new" className={btn}>새 작품</Link>
        </div>
      </PageHead>
      <FilterBar
        base={base}
        q={q}
        search="작품명 검색"
        selects={[
          { name: "status", label: "연재 상태", options: [["serializing", "연재 중"], ["completed", "완결"]] },
          { name: "pub", label: "공개", options: [["on", "공개 중"], ["off", "비공개"]] },
        ]}
      />
      {!r.ok ? (
        <Notice tone="error">작품 목록을 읽지 못했어요. ({r.message})</Notice>
      ) : total === 0 ? (
        <Notice>{r.data.length === 0 ? "아직 올린 작품이 없어요. 「새 작품」으로 시작해 주세요." : "조건에 맞는 작품이 없어요."}</Notice>
      ) : (
        <div className={`${card} overflow-x-auto p-0`}>
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="border-b border-[#e8dfe3]">
              <tr>
                <SortTh base={base} q={q} col="title">작품</SortTh>
                <SortTh base={base} q={q} col="episodes">회차 수</SortTh>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">연재</th>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">공개</th>
                <SortTh base={base} q={q} col="credit">추천 크레딧</SortTh>
                <SortTh base={base} q={q} col="created">만든 때</SortTh>
                <th scope="col" className="px-3 py-2 text-left text-[12px] font-medium text-title">작업</th>
              </tr>
            </thead>
            <tbody>
              {page.map((w) => (
                <tr key={w.id} className="border-t border-[#e8dfe3]">
                  <td className="px-3 py-3 font-bold text-title">{w.title}</td>
                  <td className="px-3 py-3">{w.episodeCount}</td>
                  <td className="px-3 py-3">{w.status === "completed" ? "완결" : w.serial_day ? `연재 중 · 매주 ${DAY_KO[w.serial_day]}` : "연재 중"}</td>
                  <td className="px-3 py-3">{w.is_published ? "공개 중" : "비공개"}</td>
                  <td className="px-3 py-3">{w.creditTotal}</td>
                  <td className="px-3 py-3">{formatKstShort(w.created_at)}</td>
                  <td className="px-3 py-3"><Link href={`/admin/stories/${w.id}`} className="font-bold text-jaju">열기</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager base={base} q={q} total={total} size={SIZE} />
    </Page>
  );
}

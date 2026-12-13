import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { loadAdminWorks } from "@/lib/stories";
import { formatKstShort } from "@/lib/time";

export const metadata: Metadata = { title: "운영자 · 작품·회차 올리기", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminStoriesPage() {
  await requireUser("/admin/stories");
  if (!(await isAdminUser())) notFound(); // 운영자가 아니면 이 화면이 있다는 것도 알리지 않는다
  const r = await loadAdminWorks();
  return (
    <div className="mx-auto w-full max-w-[960px] px-4 py-10 md:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[20px] font-bold leading-7 text-title">작품·회차 올리기</h1>
        <Link href="/admin/stories/new" className="inline-flex min-h-11 items-center rounded-lg bg-jaju px-5 text-[13px] font-bold text-white">새 작품</Link>
      </div>
      <p className="mt-2 text-[13px]">제목에 「[시험]」을 붙인 작품은 시험용입니다. 공개를 켜면 /stories에 보입니다.</p>
      {!r.ok ? (
        <p role="alert" className="mt-6 rounded-xl bg-white p-5 text-[14px] text-[#c83a3a] shadow-[0_4px_12px_rgba(0,0,0,0.08)]">작품 목록을 읽지 못했어요. ({r.message})</p>
      ) : r.data.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white p-5 text-[14px] shadow-[0_4px_12px_rgba(0,0,0,0.08)]">아직 올린 작품이 없어요. 「새 작품」으로 시작해 주세요.</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {r.data.map((w) => (
            <li key={w.id}>
              <Link href={`/admin/stories/${w.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                <span className="font-bold text-title">{w.title}</span>
                <span className="text-[13px]">
                  {w.is_published ? "공개 중" : "비공개"} · 회차 {w.episodeCount}개 · {formatKstShort(w.created_at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

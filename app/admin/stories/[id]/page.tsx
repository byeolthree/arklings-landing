import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { loadAdminWork, loadTaxonomyOptions } from "@/lib/stories";
import { EpisodeForm, WorkForm, WorkPublish } from "@/components/stories/admin-forms";
import { CoverUpload } from "@/components/stories/cover-upload";

export const metadata: Metadata = { title: "운영자 · 작품 고치기", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminWorkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/admin/stories/${id}`);
  if (!(await isAdminUser())) notFound();
  const [r, tax] = await Promise.all([loadAdminWork(id), loadTaxonomyOptions()]);
  if (r.ok && !r.data) notFound();
  if (!r.ok) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-4 py-10">
        <p role="alert" className="text-[14px] text-[#c83a3a]">작품을 읽지 못했어요. ({r.message})</p>
      </div>
    );
  }
  const { work, nations, nationIds, episodes } = r.data!;
  const nextNo = episodes.length ? Math.max(...episodes.map((e) => e.episode_no)) + 1 : 1;
  return (
    <div className="mx-auto grid w-full max-w-[860px] gap-6 px-4 py-10 md:px-10">
      <div>
        <Link href="/admin/stories" className="text-[13px] text-teal">← 작품 목록</Link>
        <h1 className="mt-3 text-[20px] font-bold leading-7 text-title">{work.title}</h1>
        <p className="mt-1 text-[13px]">{work.is_published ? "공개 중 (처음 공개한 시각은 바뀌지 않아요)" : "비공개"}</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <WorkPublish workId={work.id} published={work.is_published} />
          {work.is_published && <Link href={`/stories/${work.id}`} className="text-[13px] font-bold text-jaju">공개 화면 보기</Link>}
        </div>
      </div>
      <CoverUpload workId={work.id} coverPath={work.cover_path} />
      <WorkForm work={work} nations={nations} nationIds={nationIds} genreOptions={tax.genres} eraOptions={tax.eras} />
      <h2 className="text-[18px] font-bold text-title">회차 ({episodes.length})</h2>
      {episodes.map((e) => (
        <div key={e.id}>
          <h3 className="mb-2 text-[15px] font-bold text-title">{e.episode_no}화 · {e.title}</h3>
          <EpisodeForm workId={work.id} ep={e} />
        </div>
      ))}
      <div>
        <h3 className="mb-2 text-[15px] font-bold text-title">새 회차</h3>
        <EpisodeForm workId={work.id} nextNo={nextNo} />
      </div>
    </div>
  );
}

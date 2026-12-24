import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoadFail, MkPage } from "@/components/marketing/bits";
import { WorkForm } from "@/components/studio/work-form";
import { requireUser } from "@/lib/auth";
import { loadEpisodeEdit, loadMyName } from "@/lib/marketing/load";
import { isUuid, loadTaxonomyOptions } from "@/lib/stories";
import { storyCoverUrl } from "@/lib/story-files";

export const metadata: Metadata = { title: "내 작품 · 작품 소개 고치기", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function EditWorkPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  await requireUser(`/studio/works/${id}`);
  if (!isUuid(id)) notFound();
  const [r, tax, author, sp] = await Promise.all([loadEpisodeEdit(id, ""), loadTaxonomyOptions(), loadMyName(), searchParams]);
  const head = { tab: "works", title: "작품 소개 고치기", desc: "고치면 독자에게도 바로 바뀌어 보여요", work: id } as const;
  if (!r.ok) return <MkPage {...head}><LoadFail message={r.message} /></MkPage>;
  if (!r.data) notFound(); // 남의 작품이면 이 화면이 있다는 것도 알리지 않는다
  const w = r.data.work;
  return (
    <MkPage {...head}>
      {sp.cover === "fail" && <p className="warn" role="alert" style={{ marginBottom: 16 }}><b>작품은 만들었는데 표지를 올리지 못했어요.</b> 표지를 다시 골라 저장해 주세요.</p>}
      <WorkForm genres={tax.genres} author={author} work={{ id, title: w.title, tagline: w.tagline, synopsis: w.synopsis, genres: w.genres ?? [], serial_day: w.serial_day, status: w.status, cover: w.cover_path ? storyCoverUrl(w.cover_path, "full") : null }} />
    </MkPage>
  );
}

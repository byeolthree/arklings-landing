import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChannelIcon, CoverThumb, LoadFail, MkPage } from "@/components/marketing/bits";
import { EpisodeForm } from "@/components/studio/episode-form";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { loadEpisodeEdit } from "@/lib/marketing/load";
import type { Channel } from "@/lib/marketing/types";
import { isUuid } from "@/lib/stories";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품 · 회차 올리기", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function EpisodePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const epId = one(sp.ep) ?? "";
  await requireUser(`/studio/works/${id}/episode${isUuid(epId) ? `?ep=${epId}` : ""}`);
  if (!isUuid(id) || (epId && !isUuid(epId))) notFound();
  const [r, admin] = await Promise.all([loadEpisodeEdit(id, epId), isAdminUser()]);
  if (!r.ok) return <MkPage tab="works" work={id}><LoadFail message={r.message} /></MkPage>;
  if (!r.data) notFound();
  const { work, ep, next } = r.data;
  const no = ep?.episode_no ?? next;
  const first = !work.is_published && !work.open_approved_at && !work.review_requested_at;
  const icons: Record<Channel, React.ReactNode> = { instagram: <ChannelIcon channel="instagram" />, threads: <ChannelIcon channel="threads" />, x: <ChannelIcon channel="x" />, youtube: <ChannelIcon channel="youtube" /> };
  return (
    <MkPage tab="works" work={id}>
      {sp.body === "fail" && <p className="warn" role="alert" style={{ marginBottom: 16 }}><b>회차는 만들었는데 본문을 저장하지 못했어요.</b> 본문을 다시 넣고 저장해 주세요.</p>}
      <EpisodeForm key={ep?.id ?? "new"} workId={id} workTitle={work.title} no={no} ep={ep} head={<CoverThumb path={work.cover_path} title={work.title} />} icons={icons}
        status={!ep ? "새 회차" : ep.is_published ? "공개 중" : sp.saved ? "방금 임시저장했어요" : "임시저장한 회차"} main={!first ? `${no}화 올리기` : admin ? `${no}화 올리고 작품 열기` : `${no}화 올리고 작품 열기 신청하기`} />
    </MkPage>
  );
}

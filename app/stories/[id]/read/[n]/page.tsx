import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/stories/reader";
import { LoadError } from "@/components/stories/shared";
import { getCurrentUser, isConfirmed } from "@/lib/auth";
import { loadPassProducts } from "@/lib/passes";
import { loadReadData } from "@/lib/stories";
import { formatKstDate } from "@/lib/time";
import "@/components/stories/stories.css";

export const dynamic = "force-dynamic";
type Params = Promise<{ id: string; n: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id, n } = await params;
  const r = await loadReadData(id, Number(n));
  return { title: r.ok && r.data ? `${r.data.work.title} ${r.data.episode.episode_no}화` : "스토리" };
}

export default async function ReadPage({ params }: { params: Params }) {
  const { id, n } = await params;
  const no = Number(n);
  const r = await loadReadData(id, no);
  if (!r.ok) return <div className="sk"><div className="sk-main" style={{ paddingTop: 80 }}><LoadError message={r.message} /></div></div>;
  if (!r.data) notFound();
  const d = r.data;
  const [user, products] = await Promise.all([getCurrentUser(), d.locked ? loadPassProducts() : Promise.resolve(null)]);
  return (
    <Reader
      workId={d.work.id}
      workTitle={d.work.title}
      episodeId={d.episode.id}
      no={d.episode.episode_no}
      title={d.episode.title}
      authorName={d.work.authorName}
      dateText={d.episode.published_at ? formatKstDate(d.episode.published_at) : ""}
      paragraphs={d.paragraphs}
      locked={d.locked}
      noticeKind={d.locked ? (user ? "ticket" : "login") : null}
      products={products}
      prevNo={d.prevNo}
      nextNo={d.nextNo}
      nextEpisodes={d.nextEpisodes}
      canSave={!!user && isConfirmed(user) && !d.locked && d.paragraphs.length > 0}
    />
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/stories/reader";
import { LoadError } from "@/components/stories/shared";
import { TrackReading } from "@/components/stories/track";
import { getCurrentUser, isConfirmed } from "@/lib/auth";
import { loadPassProducts } from "@/lib/passes";
import { loadReadData } from "@/lib/stories";
import { sharePreview } from "@/lib/share-preview";
import { formatKstDate } from "@/lib/time";
import "@/components/stories/stories.css";

export const dynamic = "force-dynamic";
type Params = Promise<{ id: string; n: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id, n } = await params;
  const r = await loadReadData(id, Number(n));
  if (!r.ok || !r.data) return { title: "스토리" };
  const { work, episode } = r.data;
  return sharePreview(`${work.title} ${episode.episode_no}화`, episode.intro || episode.title, work.coverPath);
}

export default async function ReadPage({ params }: { params: Params }) {
  const { id, n } = await params;
  const no = Number(n);
  const r = await loadReadData(id, no);
  if (!r.ok) return <div className="sk"><div className="sk-main" style={{ paddingTop: 80 }}><LoadError message={r.message} /></div></div>;
  if (!r.data) notFound();
  const d = r.data;
  const [user, products] = await Promise.all([getCurrentUser(), d.locked || d.nextEpisodes.some((e) => !e.open) ? loadPassProducts() : Promise.resolve(null)]);
  return (
    <>
    {!d.locked && d.paragraphs.length > 0 && <TrackReading workId={d.work.id} episodeId={d.episode.id} paragraphs={d.episode.paragraph_count} />}
    {!d.work.isPublished && <p role="status" style={{ margin: 0, padding: "12px 16px", background: "#2a2025", color: "#fff", fontSize: 14, fontWeight: 700, textAlign: "center" }}>숨긴 작품 · 나에게만 보여요</p>}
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
      lockedKind={user ? "ticket" : "login"}
      loggedIn={!!user}
      creditTotal={d.work.creditTotal}
      products={products}
      prevNo={d.prevNo}
      nextEpisodes={d.nextEpisodes}
      canSave={!!user && isConfirmed(user) && !d.locked && d.paragraphs.length > 0}
    />
    </>
  );
}

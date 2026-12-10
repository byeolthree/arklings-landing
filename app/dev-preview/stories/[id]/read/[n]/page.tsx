import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EpisodeRead, type ReadStage } from "@/components/story-kingdom/episode-read";
import { EPISODE_TOTAL, findWork } from "@/components/story-kingdom/sample";

export const metadata: Metadata = {
  title: "스토리",
  robots: { index: false },
};

const STAGES = ["start", "mid", "done"] as const;

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ReadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; n: string }>;
  searchParams: SP;
}) {
  const { id, n } = await params;
  const sp = await searchParams;
  const atRaw = Array.isArray(sp.at) ? sp.at[0] : sp.at;
  if (!/^\d+$/.test(n)) notFound();
  const episode = Number(n);
  if (episode < 1 || episode > EPISODE_TOTAL) notFound();
  if (atRaw !== undefined && !STAGES.includes(atRaw as ReadStage)) notFound();
  const work = findWork(id);
  if (!work) notFound();
  const locked = (atRaw as ReadStage | undefined) ?? null;
  return <EpisodeRead key={`${episode}-${locked ?? "scroll"}`} work={work} episode={episode} locked={locked} />;
}

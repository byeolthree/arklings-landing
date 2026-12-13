import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findWork } from "@/components/story-kingdom/sample";
import { StoryHome } from "@/components/story-kingdom/story-home";

export const metadata: Metadata = {
  title: "스토리",
  robots: { index: false },
};

export default async function StoryHomePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const work = findWork(id);
  if (!work) notFound();
  return <StoryHome work={work} />;
}

import type { Metadata } from "next";
import { StoryListScreen } from "@/components/story-kingdom/story-list";
import { parseStoryQuery } from "@/components/story-kingdom/sample";

export const metadata: Metadata = {
  title: "스토리",
  robots: { index: false },
};

type SP = Promise<Record<string, string | string[] | undefined>>;

// 샘플 스토리 목록. 작품 수는 ?count=1|2|3|4|5 (없으면 6편). 실제 사이트에서는 /dev-preview 가 404다.
export default async function StoriesPage({ searchParams }: { searchParams: SP }) {
  const query = parseStoryQuery(await searchParams);
  return <StoryListScreen query={query} />;
}

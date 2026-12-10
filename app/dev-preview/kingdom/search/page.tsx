import type { Metadata } from "next";
import { KingdomSearch } from "@/components/story-kingdom/kingdom-search";

export const metadata: Metadata = { title: "킹덤 검색", robots: { index: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const empty = (Array.isArray(sp.empty) ? sp.empty[0] : sp.empty) === "1";
  return <KingdomSearch empty={empty} />;
}

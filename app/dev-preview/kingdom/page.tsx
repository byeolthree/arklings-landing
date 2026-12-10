import type { Metadata } from "next";
import { KingdomHome } from "@/components/story-kingdom/kingdom";

export const metadata: Metadata = {
  title: "킹덤",
  robots: { index: false },
};

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function KingdomPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const filter = (Array.isArray(sp.filter) ? sp.filter[0] : sp.filter) === "1";
  return <KingdomHome initialFilter={filter} />;
}

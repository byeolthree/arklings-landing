import type { Metadata } from "next";
import { MkPage } from "@/components/marketing/bits";
import { WorkForm } from "@/components/studio/work-form";
import { requireUser } from "@/lib/auth";
import { loadMyName } from "@/lib/marketing/load";
import { loadTaxonomyOptions } from "@/lib/stories";

export const metadata: Metadata = { title: "내 작품 · 새 작품", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NewWorkPage() {
  await requireUser("/studio/works/new");
  const [tax, author] = await Promise.all([loadTaxonomyOptions(), loadMyName()]);
  return <MkPage tab="works" title="새 작품" desc="표지와 소개는 언제든 다시 고칠 수 있어요"><WorkForm genres={tax.genres} author={author} /></MkPage>;
}

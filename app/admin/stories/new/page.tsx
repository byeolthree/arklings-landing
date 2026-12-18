import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { listNations, loadTaxonomyOptions } from "@/lib/stories";
import { WorkForm } from "@/components/stories/admin-forms";

export const metadata: Metadata = { title: "운영자 · 새 작품", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NewWorkPage() {
  await requireUser("/admin/stories/new");
  if (!(await isAdminUser())) notFound();
  const [n, tax] = await Promise.all([listNations(), loadTaxonomyOptions()]);
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 md:px-10">
      <Link href="/admin/stories" className="text-[13px] text-teal">← 작품 목록</Link>
      <h1 className="mb-6 mt-3 text-[20px] font-bold leading-7 text-title">새 작품</h1>
      <WorkForm nations={n.ok ? n.data : []} genreOptions={tax.genres} eraOptions={tax.eras} />
    </div>
  );
}

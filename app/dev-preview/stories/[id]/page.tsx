import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findWork } from "@/components/story-kingdom/sample";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = {
  title: "스토리",
  robots: { index: false },
};

// W2 스토리 홈은 다음 작업이다. 카드가 갈 자리만 둔다.
export default async function StoryHomeStub({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const work = findWork(id);
  if (!work) notFound();
  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] text-[#574a50]">
      <TopNav />
      <main className="mx-auto box-border max-w-[1440px] px-4 py-16 min-[900px]:px-20">
        <p className="m-0">TODO: W2 스토리 홈은 이번 작업에 없음</p>
        <h1 className="mt-3 mb-0 font-serif text-[32px] leading-[1.3] font-bold text-[#2a2025]">{work.title}</h1>
        <p className="mt-4">
          <Link href="/dev-preview/stories" className="text-[#a61e5c] no-underline hover:text-[#861349]">
            스토리 목록
          </Link>
        </p>
      </main>
      <StoryFooter />
    </div>
  );
}

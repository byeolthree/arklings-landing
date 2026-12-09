import type { Metadata } from "next";
import Link from "next/link";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = {
  title: "킹덤",
  robots: { index: false },
};

// 킹덤 화면은 다음 작업이다. 상단 메뉴의 「킹덤」이 갈 자리만 둔다.
export default function KingdomStub() {
  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] text-[#574a50]">
      <TopNav />
      <main className="mx-auto box-border max-w-[1440px] px-4 py-16 min-[900px]:px-20">
        <p className="m-0">TODO: W5 킹덤은 이번 작업에 없음</p>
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

"use client";

import Link from "next/link";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

const btnP =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white";

export function KingdomSearch({ empty }: { empty: boolean }) {
  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <TopNav />
      <section className="box-border min-h-[211px] bg-[#faf7f8] px-4 pt-20 pb-12">
        <h1 className="text-center text-[32px] leading-[1.3] font-bold text-[#2a2025]">킹덤</h1>
        <p className="mt-3 text-center text-[18px]">당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="mx-auto flex max-w-[1280px] flex-col gap-7 px-4 pb-20 min-[900px]:px-20">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/dev-preview/kingdom" aria-label="킹덤 전체로" className="inline-flex min-h-11 items-center text-[#574a50] no-underline">
            ←
          </Link>
          <h2 className="text-[26px] font-bold text-[#2a2025]">
            {empty ? "「[검색어]」 결과" : "「[검색어]」 · #[태그] · [고른 조건] 결과"}
          </h2>
          <span>{empty ? "0건" : "모두 [수]건"}</span>
          {empty ? <span className="inline-flex min-h-[34px] items-center rounded-full bg-[#574a50] px-[14px] text-[13px] font-bold text-white">읍루 ×</span> : null}
        </div>
        {empty ? (
          <div className="grid gap-5 min-[900px]:grid-cols-3">
            <section className="flex flex-col gap-[14px] rounded-[28px] bg-[#2a2025] px-8 py-9 text-white min-[900px]:col-span-2">
              <b className="text-[18px]">아직 아무도 꺼내지 않은 이야기</b>
              <span>고른 조건에 맞는 글이 아직 없어요.</span>
              <span>첫 글을 남겨 보세요.</span>
              <span className="text-[13px] text-[#e8dfe3]">처음 남긴 글은 이 조건으로 찾는 사람에게 가장 먼저 보입니다.</span>
              <div className="flex gap-2">
                <Link href="/dev-preview/kingdom/write" className={btnP}>첫 글 쓰기</Link>
                <Link href="/dev-preview/kingdom" className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-[#e8dfe3] bg-transparent px-5 font-bold text-white no-underline">조건 지우기</Link>
              </div>
            </section>
            <section className="rounded-[22px] bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <h3 className="mb-2 text-[16px] font-bold text-[#2a2025]">이렇게 찾아볼 수도 있어요</h3>
              <p className="text-[13px] font-bold text-[#1f5a66]">스토리로 찾기</p>
              {["악의 꽃", "사다함의 꿈", "단 하나의 꿈"].map((title) => (
                <Link key={title} href="/dev-preview/kingdom/search" className="block py-2 font-bold text-[#1f5a66] no-underline">#{title}</Link>
              ))}
              <p className="mt-3 text-[13px] font-bold text-[#1f5a66]">글이 많은 나라</p>
              <p>사로국 · 부여 · 십제국</p>
            </section>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex min-h-10 items-center rounded-full bg-[#a61e5c] px-4 text-[14px] font-bold text-white">전체</span>
              <span className="inline-flex min-h-10 items-center rounded-full border border-[#e8dfe3] bg-white px-4">글 [수]</span>
              <span className="inline-flex min-h-10 items-center rounded-full border border-[#e8dfe3] bg-white px-4">스토리 [수]</span>
              <span className="inline-flex min-h-10 items-center rounded-full border border-[#e8dfe3] bg-white px-4">프로듀서 [수]</span>
            </div>
            <section>
              <h3 className="text-[16px] font-bold text-[#2a2025]">스토리 [수]</h3>
              <div className="mt-3 grid gap-3 min-[900px]:grid-cols-2">
                {["악의 꽃", "사다함의 꿈"].map((title) => (
                  <Link key={title} href="/dev-preview/stories/akui-kkot" className="rounded-[16px] bg-white p-4 text-[#2a2025] no-underline shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                    <b className="font-serif">{title}</b>
                    <span className="mt-1 block text-[13px]">킹덤 글 [수]개</span>
                  </Link>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-[16px] font-bold text-[#2a2025]">프로듀서 [수]</h3>
              <div className="mt-3 flex flex-wrap gap-3">
                {["사로국", "부여", "사로국"].map((nation, i) => (
                  <Link key={`${nation}-${i}`} href="/dev-preview/producers" className="rounded-[16px] bg-white px-4 py-3 text-[#2a2025] no-underline shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                    <b>[닉네임]</b>
                    <span className="ml-2 text-[12px]">{nation}</span>
                  </Link>
                ))}
              </div>
            </section>
            <p className="text-[13px]">글 [수] · 관련순 · 최신순 · 인기순</p>
          </>
        )}
        <section>
          <h3 className="mb-3 text-[16px] font-bold text-[#2a2025]">{empty ? "지금 킹덤에서 많이 본 글" : "글"}</h3>
          <div className="grid gap-4 min-[900px]:grid-cols-2">
            {(empty
              ? ["[지금 킹덤에서 많이 본 글. 두 줄쯤 되는 글입니다.]", "[많이 본 글. 한 줄 반 정도 되는 글입니다.]", "[짧은 글]", "[댓글이 많이 달린 글. 두 줄쯤 되는 글입니다.]"]
              : ["[글 내용 중 [검색어]가 들어간 부분. 두 줄쯤 되는 글입니다.]", "[짧은 글 · [검색어]]", "[짧은 글 · [검색어]]", "[아주 긴 글. 회차를 읽고 남긴 긴 감상문이라 문단이 여럿입니다.]"]
            ).map((text) => (
              <article key={text} className="rounded-[16px] bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                <p><b className="text-[#2a2025]">[닉네임]</b> <span className="text-[12px]">사로국 · [시간]</span></p>
                <p className="mt-2 text-[15px] leading-[1.7] text-[#2a2025]">{text}</p>
                <p className="mt-2 text-[13px] font-bold text-[#1f5a66]">#악의 꽃</p>
                <p className="text-[13px]">좋아요 [수] · 댓글 [수]</p>
              </article>
            ))}
          </div>
          {empty ? <Link href="/dev-preview/kingdom" className="mt-4 inline-flex min-h-11 items-center font-bold text-[#1f5a66] no-underline">킹덤 전체 보기</Link> : null}
        </section>
      </main>
      <StoryFooter />
    </div>
  );
}

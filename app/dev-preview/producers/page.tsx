import type { Metadata } from "next";
import Link from "next/link";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = { title: "프로듀서", robots: { index: false } };

const btnP = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white no-underline";

export default function ProducerPage() {
  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <TopNav />
      <main className="relative mx-auto flex max-w-[1280px] flex-col gap-7 px-4 pb-16 min-[900px]:px-20">
        <div className="flex min-h-[51px] items-end justify-end">
          <Link href="/dev-preview/kingdom/write" aria-label="글쓰기" className={btnP}>글쓰기</Link>
        </div>
        <section className="flex flex-wrap items-start gap-7 rounded-[22px] bg-white px-6 py-8 shadow-[0_4px_12px_rgba(0,0,0,0.08)] min-[900px]:px-9">
          <Link href="/dev-preview/producers/edit" aria-label="프로필 꾸미기" className="box-border block h-28 w-28 shrink-0 rounded-full border-4 border-[#a61e5c] bg-[#f5ecf0]" />
          <div className="flex min-w-0 flex-1 flex-col gap-[10px]">
            <h1 className="text-[28px] font-bold text-[#2a2025]">[닉네임]</h1>
            <p>사로국 · 프로듀서 · [가입일]부터</p>
            <p>[한 줄 소개]</p>
            <p className="text-[13px]">유튜브 [채널 이름] · 인스타 [계정] · X [계정]</p>
            <Link href="/dev-preview/producers/edit" className="font-bold text-[#1f5a66] no-underline">SNS 연결 관리</Link>
          </div>
        </section>
        <section className="grid gap-3 min-[900px]:grid-cols-4">
          {[
            ["올린 글", "[수]"],
            ["받은 좋아요", "[수]"],
            ["공유로 들어온 가입", "[수]"],
            ["추천한 크레딧", "[수]"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-[16px] bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <p className="text-[13px]">{label}</p>
              <b className="text-[22px] text-[#2a2025]">{value}</b>
            </div>
          ))}
        </section>
        <section className="rounded-[22px] bg-[#2a2025] p-6 text-white">
          <p className="text-[13px]">진영전 · 사로국</p>
          <b className="text-[20px]">이번 주 사로국 1위</b>
          <p className="mt-2 text-[13px] text-[#e8dfe3]">이번 주에 올린 글 [수]개가 사로국에 더해졌어요.</p>
        </section>
        <section>
          <h2 className="text-[18px] font-bold text-[#2a2025]">프로듀싱한 스토리 [수]편</h2>
          <div className="mt-3 grid gap-3 min-[900px]:grid-cols-3">
            {["악의 꽃", "사다함의 꿈", "단 하나의 꿈"].map((title) => (
              <Link key={title} href="/dev-preview/stories/akui-kkot" className="rounded-[16px] bg-white p-4 text-[#2a2025] no-underline shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                <b className="font-serif">{title}</b>
                <span className="mt-1 block text-[13px]">추천 크레딧 [수] · 밈 [수]개</span>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-[18px] font-bold text-[#2a2025]">올린 글</h2>
          <p className="text-[13px]">전체 [수] · 밈 [수] · 감상 [수] · 자문 [수] · 2차 창작 [수]</p>
          <div className="mt-3 grid gap-3">
            {[
              ["밈", "[밈에 붙인 한마디]", "악의 꽃", "쇼츠 · 릴스"],
              ["감상", "[회차를 읽고 남긴 감상. 세 줄 넘게 이어지는 긴 글입니다. 회차 번호와 함께 남깁니다.]", "악의 꽃", ""],
              ["자문", "[고증 이야기. 두 줄쯤 되는 글입니다.]", "단 하나의 꿈", ""],
            ].map(([kind, text, tag, where]) => (
              <article key={kind + text} className="rounded-[16px] bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                <p className="text-[12px] font-bold text-[#a61e5c]">{kind} · [시간]</p>
                <p className="mt-2 text-[15px] leading-[1.7] text-[#2a2025]">{text}</p>
                <p className="mt-2 font-bold text-[#1f5a66]">#{tag}</p>
                {where ? <p className="text-[13px]">함께 올린 곳 {where}</p> : null}
                <p className="text-[13px]">좋아요 [수] · 댓글 [수] · 공유 [수]</p>
              </article>
            ))}
          </div>
        </section>
        <p className="rounded-[18px] bg-[#2a2025] px-4 py-3 font-bold text-white">크리에이터에 도전하기</p>
      </main>
      <StoryFooter />
    </div>
  );
}

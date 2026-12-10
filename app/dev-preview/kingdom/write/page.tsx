import type { Metadata } from "next";
import Link from "next/link";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = { title: "킹덤 글쓰기", robots: { index: false } };

const btnP = "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white no-underline";
const btnG = "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-[#574a50] bg-transparent px-5 text-[14px] font-bold text-[#574a50] no-underline";

export default function WritePage() {
  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <TopNav />
      <section className="box-border min-h-[211px] bg-[#faf7f8] px-4 pt-20 pb-12">
        <h1 className="text-center text-[32px] leading-[1.3] font-bold text-[#2a2025]">킹덤</h1>
        <p className="mt-3 text-center text-[18px]">당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="mx-auto max-w-[1280px] px-4 pb-20 min-[900px]:px-20">
        <Link href="/dev-preview/kingdom" className="inline-flex min-h-11 items-center text-[#574a50] no-underline">← 킹덤</Link>
        <div className="mt-[6px] mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[32px] font-bold tracking-[-0.02em] text-[#2a2025]">글쓰기</h2>
          <div className="flex items-center gap-[10px]">
            <span className="text-[13px]">킹덤 + 2곳에 올라가요</span>
            <Link href="/dev-preview/kingdom" className={btnG}>취소</Link>
            <Link href="/dev-preview/kingdom" className={btnP}>올리기</Link>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[1_1_640px] flex-col gap-5">
            <section className="rounded-[22px] bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <h3 className="mb-3 text-[16px] font-bold text-[#2a2025]">무엇을 올리나요?</h3>
              <div className="grid gap-2 min-[900px]:grid-cols-4">
                {[
                  ["밈", "짤·짧은 영상"],
                  ["감상", "회차를 읽고 남기는 글"],
                  ["자문", "고증·해석 이야기"],
                  ["2차 창작", "그림·굿즈·팬픽"],
                ].map(([title, desc]) => (
                  <button key={title} type="button" className="cursor-pointer rounded-[16px] border border-[#e8dfe3] bg-white p-3 text-left">
                    <b className="block text-[#2a2025]">{title}</b>
                    <span className="text-[12px]">{desc}</span>
                  </button>
                ))}
              </div>
            </section>
            <section className="rounded-[22px] bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <p className="font-bold text-[#2a2025]">밈 이미지·영상을 끌어다 놓으세요</p>
              <p className="text-[13px]">세로 영상이면 쇼츠·릴스에 그대로 올라가요</p>
              <p className="mt-3">[첨부한 영상 · 0:15]</p>
              <button type="button" className="mt-2 cursor-pointer border-0 bg-transparent text-[#574a50]">회차 장면 가져오기</button>
            </section>
            <section className="rounded-[22px] bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <label className="block font-bold text-[#2a2025]" htmlFor="kingdom-body">글 내용</label>
              <textarea id="kingdom-body" rows={5} className="mt-2 w-full rounded-[12px] border border-[#e8dfe3] p-3 text-[14px]" placeholder="[적고 있는 글]" />
              <p className="mt-2 text-[13px]">X에는 앞 [최대]자까지만 올라가요 · [현재]/[최대]자</p>
              <p className="mt-4 font-bold text-[#2a2025]">어느 스토리 밈인가요?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["#악의 꽃", "#사다함의 꿈", "#단 하나의 꿈"].map((tag) => (
                  <button key={tag} type="button" className="min-h-9 cursor-pointer rounded-full border border-[#1f5a66] bg-white px-3 text-[13px] font-bold text-[#1f5a66]">{tag}</button>
                ))}
              </div>
            </section>
            <section className="rounded-[22px] bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <h3 className="font-bold text-[#2a2025]">함께 올리기</h3>
              <p className="text-[13px]">켜 둔 곳에 한 번에 올라가요</p>
              <ul className="mt-3 grid gap-2">
                <li>유튜브 쇼츠 · [채널 이름] 연결됨 · 세로 영상 9:16</li>
                <li>인스타그램 릴스 · [계정] 연결됨 · 세로 영상 9:16</li>
                <li>X · [계정] 연결됨 · 글 [최대]자</li>
                <li>틱톡 · 연결 안 됨 · 세로 영상 <button type="button" className="ml-2 cursor-pointer border-0 bg-transparent font-bold text-[#1f5a66]">연결하기</button></li>
              </ul>
              <p className="mt-3 text-[13px]">외부에 올린 글에는 이 글로 들어오는 아클링스 링크가 함께 붙어요.</p>
            </section>
          </div>
          <aside className="w-full max-w-[320px] flex-1">
            <section className="rounded-[22px] bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <b className="text-[#2a2025]">[내 닉네임]</b>
              <p>사로국 프로듀서</p>
              <p>올린 밈 [수]</p>
              <p>받은 좋아요 [수]</p>
              <p>공유로 온 가입 [수]</p>
              <p className="mt-3">이번 주 진영전 · 사로국 1위</p>
              <p className="text-[13px]">이 밈을 올리면 사로국 점수에 더해지고, 내 프로필에 쌓여요.</p>
            </section>
            <section className="mt-4 rounded-[22px] bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <h3 className="font-bold text-[#2a2025]">미리 보기</h3>
              <p className="text-[13px]">킹덤 · 쇼츠 · 릴스</p>
              <p className="mt-2"><b className="text-[#2a2025]">[내 닉네임]</b> 사로국 · 방금</p>
              <div className="mt-2 grid aspect-video place-items-center rounded-[14px] bg-[#e3edef] text-[13px] text-[#1f5a66]">[밈 이미지·영상]</div>
              <p className="mt-2 text-[#2a2025]">[적고 있는 글]</p>
              <p className="font-bold text-[#1f5a66]">#악의 꽃</p>
            </section>
          </aside>
        </div>
      </main>
      <StoryFooter />
    </div>
  );
}

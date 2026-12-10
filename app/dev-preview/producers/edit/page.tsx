import type { Metadata } from "next";
import Link from "next/link";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

export const metadata: Metadata = { title: "프로듀서 프로필 꾸미기", robots: { index: false } };

const btnP = "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white no-underline";
const btnG = "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-[#574a50] bg-transparent px-5 text-[14px] font-bold text-[#574a50] no-underline";

const NATIONS = ["사로국", "구야국", "압독국", "부여", "동옥저", "동예", "백제국", "목지국", "건마국", "탐라", "읍루"];

export default function ProducerEditPage() {
  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <TopNav />
      <main className="mx-auto max-w-[1280px] px-4 pt-4 pb-20 min-[900px]:px-20">
        <Link href="/dev-preview/producers" className="inline-flex min-h-11 items-center text-[#574a50] no-underline">← 내 프로듀서 화면</Link>
        <div className="mt-[6px] mb-6 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[32px] font-bold text-[#2a2025]">프로듀서 프로필 꾸미기</h1>
          <div className="flex gap-[10px]">
            <Link href="/dev-preview/producers" className={btnG}>취소</Link>
            <Link href="/dev-preview/producers" className={btnP}>저장</Link>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-6">
          <section className="flex w-full max-w-[420px] flex-col items-center gap-4 rounded-[28px] bg-[#2a2025] p-8 text-white">
            <span className="box-border h-[220px] w-[220px] rounded-full border-[6px] border-[#a61e5c] bg-[#f5ecf0]" aria-label="[아바타]" />
            <b className="text-[20px]">[닉네임]</b>
            <span>사로국 프로듀서</span>
            <p className="text-center text-[13px] text-[#e8dfe3]">킹덤 글, 프로듀서 화면, 진영전 순위에 이 모습으로 보여요.</p>
          </section>
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            <section className="rounded-[22px] bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <label htmlFor="producer-name" className="block font-bold text-[#2a2025]">닉네임</label>
              <input id="producer-name" defaultValue="[닉네임]" className="mt-2 h-12 w-full rounded-[8px] border border-[#e8dfe3] px-3" />
              <label htmlFor="producer-line" className="mt-4 block font-bold text-[#2a2025]">한 줄 소개</label>
              <input id="producer-line" defaultValue="[한 줄 소개]" className="mt-2 h-12 w-full rounded-[8px] border border-[#e8dfe3] px-3" />
              <p className="mt-4 font-bold text-[#2a2025]">소속 나라</p>
              <p className="text-[13px]">진영전에서 이 나라 편이 돼요</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {NATIONS.map((name) => (
                  <button key={name} type="button" className="min-h-9 cursor-pointer rounded-full border border-[#e8dfe3] bg-white px-3 text-[13px]">{name}</button>
                ))}
              </div>
            </section>
            <section className="rounded-[22px] bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <h2 className="font-bold text-[#2a2025]">아바타 · 고대 복식</h2>
              <p className="text-[13px]">따라 하고 싶은 캐릭터</p>
              <div className="mt-3 flex gap-2">{Array.from({ length: 5 }, (_, i) => <span key={i} className="grid h-16 w-16 place-items-center rounded-[12px] bg-[#f5ecf0] text-[12px]">[캐릭터]</span>)}</div>
              <div className="mt-4 flex flex-wrap gap-2">
                {["관모", "옷", "장신구", "배경"].map((name) => (
                  <span key={name} className="rounded-full border border-[#e8dfe3] px-3 py-1 text-[13px]">{name}</span>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 min-[900px]:grid-cols-4">
                {Array.from({ length: 12 }, (_, i) => <span key={i} className="grid h-16 place-items-center rounded-[12px] bg-[#faf7f8] text-[12px]">[항목]</span>)}
              </div>
            </section>
            <section className="rounded-[22px] bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <h2 className="font-bold text-[#2a2025]">SNS 연결</h2>
              <p className="text-[13px]">연결하면 글을 올릴 때 함께 올릴 수 있어요</p>
              <ul className="mt-3 grid gap-2">
                <li>유튜브 · [채널 이름] 연결됨 · <button type="button" className="cursor-pointer border-0 bg-transparent font-bold text-[#1f5a66]">연결 끊기</button></li>
                <li>인스타그램 · [계정] 연결됨 · <button type="button" className="cursor-pointer border-0 bg-transparent font-bold text-[#1f5a66]">연결 끊기</button></li>
                <li>X · [계정] 연결됨 · <button type="button" className="cursor-pointer border-0 bg-transparent font-bold text-[#1f5a66]">연결 끊기</button></li>
                <li>틱톡 · 연결 안 됨 · <button type="button" className="cursor-pointer border-0 bg-transparent font-bold text-[#1f5a66]">연결하기</button></li>
              </ul>
            </section>
          </div>
        </div>
      </main>
      <StoryFooter />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cardGridClass, topColumnCount, topGridClass, topSlice } from "@/components/story-kingdom/list-layout";
import {
  GENRES,
  NATIONS,
  cardMeta,
  filterWorks,
  nationColors,
  nationGroup,
  storyHref,
  storyUniverse,
  topMeta,
  type RankChange,
  type StoryQuery,
  type StoryWork,
} from "@/components/story-kingdom/sample";
import { StoryFooter } from "@/components/story-kingdom/story-footer";
import { TopNav } from "@/components/story-kingdom/top-nav";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function RankMark({ change }: { change: RankChange }) {
  if (change.kind === "up") {
    return (
      <span className="ml-auto shrink-0 text-[13px] font-bold whitespace-nowrap text-[#c83a3a]" aria-label={change.aria}>
        ▲ {change.amount}
      </span>
    );
  }
  if (change.kind === "down") {
    return (
      <span className="ml-auto shrink-0 text-[13px] font-bold whitespace-nowrap text-[#2463a7]" aria-label={change.aria}>
        ▼ {change.amount}
      </span>
    );
  }
  if (change.kind === "new") {
    return (
      <span className="ml-auto shrink-0 text-[12px] font-bold whitespace-nowrap text-[#a61e5c]" aria-label={change.aria}>
        NEW
      </span>
    );
  }
  return (
    <span className="ml-auto shrink-0 text-[13px] font-bold whitespace-nowrap text-[#574a50]" aria-label={change.aria}>
      –
    </span>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
      <path d="M8 5l11 7-11 7z" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...stroke}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </svg>
  );
}

function NationChip({ name }: { name: string }) {
  const c = nationColors(nationGroup(name));
  return (
    <span
      className="rounded-full border px-[10px] py-[3px] text-[12px] leading-[1.5]"
      style={{ borderColor: c.border, color: c.text }}
    >
      {name}
    </span>
  );
}

function WorkCard({ work, wide }: { work: StoryWork; wide: boolean }) {
  return (
    <li className="min-w-0 list-none">
      <Link
        href={`/dev-preview/stories/${work.id}`}
        className={`flex h-full flex-col overflow-hidden rounded-[22px] bg-white text-inherit no-underline shadow-[0_18px_40px_-24px_rgba(42,32,37,0.4),0_2px_6px_rgba(42,32,37,0.05)] ${wide ? "min-[900px]:flex-row" : ""}`}
      >
        <div
          className={
            wide
              ? "relative box-border flex aspect-video items-end p-[14px] min-[900px]:w-[55%] min-[900px]:shrink-0 min-[900px]:basis-[55%]"
              : "relative box-border flex aspect-video items-end p-[14px]"
          }
          style={{ background: work.tone }}
        >
          <span
            className="absolute top-[14px] left-[14px] grid h-11 w-11 place-items-center rounded-full bg-white/90"
            style={{ color: work.tone }}
          >
            <PlayIcon />
          </span>
          <span className="rounded-full bg-[rgba(42,32,37,0.55)] px-3 py-1 text-[13px] text-white">티저</span>
        </div>
        <div
          className={
            wide
              ? "flex flex-1 flex-col gap-3 px-6 py-5 min-[900px]:px-10 min-[900px]:py-8"
              : "flex flex-1 flex-col gap-3 px-6 pt-5 pb-[22px]"
          }
        >
          <div>
            <h3 className={`m-0 font-serif font-bold text-[#2a2025] ${wide ? "text-[20px] min-[900px]:text-[28px]" : "text-[20px]"}`}>
              {work.title}
            </h3>
            <p className="m-0 mt-0.5 text-[13px]">{cardMeta(work)}</p>
          </div>
          <div className="flex flex-wrap gap-[6px]">
            {work.genres.map((g) => (
              <span
                key={g}
                className="rounded-[6px] border border-[#e8dfe3] bg-white px-[10px] py-[3px] text-[12px] leading-[1.5] text-[#574a50]"
              >
                {g}
              </span>
            ))}
            {work.nations.map((n) => (
              <NationChip key={n} name={n} />
            ))}
          </div>
          <p className="mt-auto mb-0 flex gap-4 text-[13px]">
            <span>
              추천 크레딧 <b className="text-[#2a2025]">{work.creditsLabel}</b>
            </span>
            <span>
              추천한 프로듀서 <b className="text-[#2a2025]">{work.producersLabel}</b>
            </span>
          </p>
        </div>
      </Link>
    </li>
  );
}

function SearchField({
  initial,
  filterOpen,
  onSubmit,
  onToggleFilter,
}: {
  initial: string;
  filterOpen: boolean;
  onSubmit: (q: string) => void;
  onToggleFilter: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  return (
    <form
      className="relative mx-auto mb-5 flex max-w-[640px] gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(draft);
      }}
    >
      <label className="flex min-w-0 flex-1">
        <span className="absolute -left-[9999px]">스토리 찾기</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="제목이나 작가로 찾기"
          className="box-border h-11 min-w-0 flex-1 rounded-full border border-[#e8dfe3] bg-white px-[18px] text-[14px] font-[inherit]"
        />
      </label>
      <button
        type="submit"
        className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#a61e5c] bg-[#a61e5c] px-5 text-[14px] font-bold text-white shadow-[0_8px_24px_-10px_rgba(166,30,92,0.55)]"
      >
        검색
      </button>
      <button
        type="button"
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-[1.5px] border-[#a61e5c] bg-white px-5 text-[14px] font-bold text-[#a61e5c]"
        aria-expanded={filterOpen}
        onClick={onToggleFilter}
      >
        <FilterIcon />
        필터
      </button>
    </form>
  );
}

export function StoryListScreen({ query }: { query: StoryQuery }) {
  const router = useRouter();
  const [filterOpen, setFilterOpen] = useState(false);

  const go = (patch: Partial<StoryQuery>) => router.push(storyHref(query, patch));
  const works = filterWorks(storyUniverse(query.count), query);
  const tops = topSlice(works);
  const topCols = topColumnCount(works.length);
  const wideCard = works.length === 1;

  const toggleNation = (name: string) => {
    const nations = query.nations.includes(name) ? query.nations.filter((n) => n !== name) : [...query.nations, name];
    go({ nations });
  };

  return (
    <div className="bg-[#faf7f8] text-[14px] leading-[1.6] break-keep text-[#574a50]">
      <TopNav />
      {/* 높이 210.4px, 배경 #FAF7F8 단색. docs/handoff-creator-work.md 와 새 세션 안내. 그라데이션 없음. */}
      <section className="box-border flex h-[210.4px] flex-col items-center bg-[#faf7f8] px-4 pt-20 pb-12 text-center">
        <h1 className="m-0 text-[32px] leading-[1.3] font-bold tracking-[-0.02em] text-[#2a2025]">스토리</h1>
        <p className="m-0 mt-3 text-[18px] leading-[1.6]">당신의 스토리를 아클링스 위에 펼치세요!</p>
      </section>
      <main className="mx-auto box-border max-w-[1440px] px-4 pb-20 min-[900px]:px-20">
        <SearchField
          key={query.q}
          initial={query.q}
          filterOpen={filterOpen}
          onSubmit={(q) => go({ q })}
          onToggleFilter={() => setFilterOpen((v) => !v)}
        />

        {filterOpen ? (
          <div className="mx-auto mb-4 box-border max-w-[640px] rounded-2xl bg-white px-[18px] py-4 shadow-[0_18px_40px_-24px_rgba(42,32,37,0.4),0_2px_6px_rgba(42,32,37,0.05)]">
            <p className="m-0 mb-2.5 text-[12px] font-bold text-[#1f5a66]">소속 나라</p>
            <div className="flex flex-wrap gap-2">
              {NATIONS.map((n) => {
                const on = query.nations.includes(n.name);
                const c = nationColors(n.group);
                return (
                  <button
                    key={n.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleNation(n.name)}
                    className={
                      on
                        ? "cursor-pointer rounded-full border border-[#574a50] bg-[#574a50] px-[10px] py-[3px] text-[12px] leading-[1.5] font-bold text-white"
                        : "cursor-pointer rounded-full border bg-transparent px-[10px] py-[3px] text-[12px] leading-[1.5]"
                    }
                    style={on ? undefined : { borderColor: c.border, color: c.text }}
                  >
                    {n.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="mb-2 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => go({ genre: null })}
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-[18px] text-[14px] ${query.genre == null ? "border-[#574a50] bg-[#574a50] font-bold text-white" : "border-[#e8dfe3] bg-white text-[#574a50]"}`}
            aria-pressed={query.genre == null}
          >
            전체
          </button>
          {GENRES.map((g) => {
            const on = query.genre === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => go({ genre: g })}
                aria-pressed={on}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-[18px] text-[14px] ${on ? "border-[#574a50] bg-[#574a50] font-bold text-white" : "border-[#e8dfe3] bg-white text-[#574a50]"}`}
              >
                {g}
              </button>
            );
          })}
        </div>

        {topCols != null ? (
          <section className="mt-9">
            <h2 className="m-0 mb-3.5 text-[18px] font-bold text-[#2a2025]">TOP</h2>
            <div className={`grid gap-4 ${topGridClass(works.length)}`}>
              {tops.map((work, i) => (
                <Link
                  key={work.id}
                  href={`/dev-preview/stories/${work.id}`}
                  className="flex min-h-16 items-center gap-[14px] rounded-[14px] bg-white px-4 py-2.5 text-inherit no-underline shadow-[0_4px_12px_rgba(0,0,0,0.08)]"
                >
                  <b className="w-6 text-center text-[22px] text-[#a61e5c]">{i + 1}</b>
                  <span className="min-w-0">
                    <b className="block font-serif text-[15px] font-bold text-[#2a2025]">{work.title}</b>
                    <span className="text-[12px]">{topMeta(work)}</span>
                  </span>
                  {work.rankChange ? <RankMark change={work.rankChange} /> : null}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-11">
          <div className="mb-3.5 flex items-center justify-between pt-5">
            <h2 className="m-0 text-[18px] font-bold text-[#2a2025]">
              스토리 둘러보기 <span className="text-[13px] font-normal text-[#574a50]">{works.length}편</span>
            </h2>
            <nav aria-label="정렬" className="flex gap-2.5">
              {(["인기순", "최신순", "완결"] as const).map((name) => {
                const on = query.sort === name;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => go({ sort: name })}
                    aria-current={on ? "true" : undefined}
                    className={`inline-flex min-h-11 cursor-pointer items-center bg-transparent px-1.5 text-[14px] ${on ? "font-bold text-[#2a2025]" : "text-[#574a50]"}`}
                  >
                    {name}
                  </button>
                );
              })}
            </nav>
          </div>
          {works.length === 0 ? (
            <p className="py-10 text-center text-[14px]">TODO: 빈 목록 문구가 시안에 없음</p>
          ) : (
            <ul className={`m-0 grid gap-6 p-0 ${cardGridClass(works.length)}`}>
              {works.map((work) => (
                <WorkCard key={work.id} work={work} wide={wideCard} />
              ))}
            </ul>
          )}
        </section>
      </main>
      <StoryFooter />
    </div>
  );
}

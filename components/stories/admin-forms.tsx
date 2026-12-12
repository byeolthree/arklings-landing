"use client";

import { useActionState } from "react";
import { createWork, saveEpisode, saveParagraphs, setEpisodePublished, setWorkPublished, updateWork, type AdminState } from "@/app/actions/admin-stories";
import { DAYS, DAY_LABEL } from "@/lib/stories-admin";
import type { AdminEpisode, Nation, WorkRow } from "@/lib/stories";

const input = "h-11 w-full rounded-md border border-[#e8dfe3] bg-white px-3 text-[14px] text-title";
const area = "w-full rounded-md border border-[#e8dfe3] bg-white px-3 py-2 text-[14px] leading-6 text-title";
const label = "mb-1 block text-[12px] font-medium leading-4 text-title";
const btn = "inline-flex min-h-11 items-center justify-center rounded-lg bg-jaju px-5 text-[13px] font-bold text-white disabled:opacity-50";
const btn2 = "inline-flex min-h-11 items-center justify-center rounded-lg border-[1.5px] border-jaju px-5 text-[13px] font-bold text-jaju disabled:opacity-50";
const card = "grid gap-4 rounded-xl bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]";

function Msg({ s }: { s: AdminState }) {
  if (!s.message) return null;
  return (
    <p role={s.ok ? "status" : "alert"} className={`text-[13px] ${s.ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>
      {s.message}
    </p>
  );
}
const Err = ({ s, k }: { s: AdminState; k: string }) => (s.errors?.[k] ? <p className="mt-1 text-[12px] text-[#c83a3a]">{s.errors[k]}</p> : null);

export function WorkForm({ work, nations, nationIds }: { work?: WorkRow; nations: Nation[]; nationIds?: number[] }) {
  const [s, act, pending] = useActionState(work ? updateWork : createWork, {} as AdminState);
  const v = (k: string, d: string) => s.values?.[k] ?? d;
  return (
    <form action={act} className={card}>
      {work && <input type="hidden" name="id" value={work.id} />}
      <div>
        <label className={label} htmlFor="w-title">제목 (1~60자)</label>
        <input id="w-title" name="title" className={input} defaultValue={v("title", work?.title ?? "")} />
        <Err s={s} k="title" />
      </div>
      <div>
        <label className={label} htmlFor="w-syn">전체 줄거리 (3000자 이하)</label>
        <textarea id="w-syn" name="synopsis" rows={6} className={area} defaultValue={v("synopsis", work?.synopsis ?? "")} />
        <Err s={s} k="synopsis" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="w-status">연재 상태</label>
          <select id="w-status" name="status" className={input} defaultValue={v("status", work?.status ?? "serializing")}>
            <option value="serializing">연재 중</option>
            <option value="completed">완결</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="w-day">연재 요일 (연재 중일 때)</label>
          <select id="w-day" name="serial_day" className={input} defaultValue={v("serial_day", work?.serial_day ?? "")}>
            <option value="">없음</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>매주 {DAY_LABEL[d]}</option>
            ))}
          </select>
          <Err s={s} k="serial_day" />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="w-genres">장르 (쉼표로 구분, 13개까지)</label>
        <input id="w-genres" name="genres" className={input} defaultValue={v("genres", work?.genres.join(", ") ?? "")} />
        <Err s={s} k="genres" />
      </div>
      <div>
        <label className={label} htmlFor="w-teaser">티저 유튜브 영상 아이디 (11자, 비워도 됩니다)</label>
        <input id="w-teaser" name="teaser_youtube_id" className={input} defaultValue={v("teaser_youtube_id", work?.teaser_youtube_id ?? "")} />
        <Err s={s} k="teaser_youtube_id" />
      </div>
      <fieldset>
        <legend className={label}>소속 나라</legend>
        <div className="flex flex-wrap gap-2">
          {nations.map((n) => (
            <label key={n.id} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#e8dfe3] bg-white px-3 text-[13px]">
              <input type="checkbox" name="nation_id" value={n.id} defaultChecked={(nationIds ?? []).includes(n.id)} />
              {n.name}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-[12px] text-body">표지 그림·영상 올리기는 파일 저장소가 정해진 뒤에 붙습니다. 지금은 글만 올립니다.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button className={btn} disabled={pending}>{pending ? "저장 중…" : work ? "작품 저장" : "작품 만들기"}</button>
        <Msg s={s} />
      </div>
    </form>
  );
}

export function WorkPublish({ workId, published }: { workId: string; published: boolean }) {
  const [s, act, pending] = useActionState(setWorkPublished, {} as AdminState);
  return (
    <form action={act} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="id" value={workId} />
      <input type="hidden" name="publish" value={published ? "0" : "1"} />
      <button className={published ? btn2 : btn} disabled={pending}>{published ? "공개 끄기" : "공개하기"}</button>
      <Msg s={s} />
    </form>
  );
}

export function EpisodeForm({ workId, ep, nextNo }: { workId: string; ep?: AdminEpisode; nextNo?: number }) {
  const [s, act, pending] = useActionState(saveEpisode, {} as AdminState);
  const [p, actP, pendingP] = useActionState(setEpisodePublished, {} as AdminState);
  const [b, actB, pendingB] = useActionState(saveParagraphs, {} as AdminState);
  const v = (k: string, d: string) => s.values?.[k] ?? d;
  const id = ep?.id ?? "new";
  return (
    <div className={card}>
      <form action={act} className="grid gap-3">
        <input type="hidden" name="work_id" value={workId} />
        {ep && <input type="hidden" name="episode_id" value={ep.id} />}
        <div className="grid gap-3 sm:grid-cols-[110px_1fr_140px]">
          <div>
            <label className={label} htmlFor={`e-no-${id}`}>회차 번호</label>
            <input id={`e-no-${id}`} name="episode_no" inputMode="numeric" className={input} defaultValue={v("episode_no", String(ep?.episode_no ?? nextNo ?? 1))} />
            <Err s={s} k="episode_no" />
          </div>
          <div>
            <label className={label} htmlFor={`e-title-${id}`}>회차 제목 (1~80자)</label>
            <input id={`e-title-${id}`} name="title" className={input} defaultValue={v("title", ep?.title ?? "")} />
            <Err s={s} k="title" />
          </div>
          <div>
            <label className={label} htmlFor={`e-acc-${id}`}>열람</label>
            <select id={`e-acc-${id}`} name="access" className={input} defaultValue={v("access", ep?.access ?? "pass")}>
              <option value="free">무료</option>
              <option value="pass">이용권</option>
            </select>
          </div>
        </div>
        <div>
          <label className={label} htmlFor={`e-intro-${id}`}>회차 소개 (300자 이하)</label>
          <textarea id={`e-intro-${id}`} name="intro" rows={2} className={area} defaultValue={v("intro", ep?.intro ?? "")} />
          <Err s={s} k="intro" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className={btn} disabled={pending}>{pending ? "저장 중…" : ep ? "회차 저장" : "회차 만들기"}</button>
          <Msg s={s} />
        </div>
      </form>
      {ep && (
        <>
          <form action={actP} className="flex flex-wrap items-center gap-3 border-t border-[#e8dfe3] pt-4">
            <input type="hidden" name="work_id" value={workId} />
            <input type="hidden" name="episode_id" value={ep.id} />
            <input type="hidden" name="publish" value={ep.is_published ? "0" : "1"} />
            <span className="text-[13px]">{ep.is_published ? "공개 중" : "비공개"} · 문단 {ep.paragraph_count}개</span>
            <button className={ep.is_published ? btn2 : btn} disabled={pendingP}>{ep.is_published ? "회차 공개 끄기" : "회차 공개하기"}</button>
            <Msg s={p} />
          </form>
          <form action={actB} className="grid gap-2 border-t border-[#e8dfe3] pt-4">
            <input type="hidden" name="work_id" value={workId} />
            <input type="hidden" name="episode_id" value={ep.id} />
            <label className={label} htmlFor={`e-body-${id}`}>본문 (빈 줄로 문단을 나눕니다. 문단은 줄일 수 없고 더하거나 고칠 수만 있어요)</label>
            <textarea id={`e-body-${id}`} name="body" rows={8} className={area} defaultValue={b.values?.body ?? ep.body} />
            <Err s={b} k="body" />
            <div className="flex flex-wrap items-center gap-3">
              <button className={btn} disabled={pendingB}>{pendingB ? "저장 중…" : "문단 저장"}</button>
              <Msg s={b} />
            </div>
          </form>
        </>
      )}
    </div>
  );
}

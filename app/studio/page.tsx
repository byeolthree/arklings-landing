import type { Metadata } from "next";
import Link from "next/link";
import { setWorkOpen } from "@/app/actions/studio-works";
import { Bar, CoverThumb, Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { FlashParent } from "@/components/feedback";
import { JustSaved } from "@/components/studio/just-saved";
import { MkForm } from "@/components/marketing/form";
import { requireUser } from "@/lib/auth";
import { type EpisodeLite, loadDemands, loadEpisodesLite, loadEpisodeStats, loadMyWorks, loadPosts, type WorkLite } from "@/lib/marketing/load";
import { dayText, num, rate, rateText } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, CHANNELS, epTitle, isUp } from "@/lib/marketing/types";
import { DAY_KO } from "@/lib/stories";
import { storyCoverUrl } from "@/lib/story-files";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const line = (w: WorkLite) => (w.status === "completed" ? "완결" : w.serial_day ? `연재 중 · 매주 ${DAY_KO[w.serial_day]}요일` : "연재 중");
const state = (w: WorkLite) => (w.is_published ? "공개 중" : w.review_requested_at ? "승인을 기다리는 중" : w.open_approved_at ? "숨김" : "아직 공개 전");

// 회차가 지금 어디까지 왔는지
const epLine = (e: EpisodeLite, w: WorkLite) => {
  if (!e.is_published) {
    if (e.review_requested_at) return w.open_approved_at || w.review_requested_at ? "승인을 기다리는 중이에요" : "올려 두었어요 · 작품 승인을 신청하면 함께 확인해요";
    if (e.published_at) return "비공개 · 독자에게 안 보여요";
    return e.review_note ? "승인되지 않았어요 · 고치기에서 이유를 볼 수 있어요" : "임시저장 · 아직 공개하지 않았어요";
  }
  if (!w.is_published) return "작품이 공개되면 함께 보여요";
  const edit = e.edit ? (e.edit.requested_at ? " · 고친 글이 승인을 기다려요" : " · 고친 글이 승인되지 않았어요") : "";
  return `${e.published_at ? `${dayText(e.published_at)} 공개 · ` : ""}${e.access === "free" ? "누구나 무료" : "이용권이 있는 독자만"}${edit}`;
};

function Ratio({ part, base, none }: { part: number; base: number; none: string }) {
  if (!base) return <div className="sm st-ratio">{none}</div>;
  const r = rate(part, base)!;
  return <div className="st-ratio"><b className="num" style={{ fontSize: 18 }}>{r.enough ? rateText(r) : `${num(part)}명`}</b><Bar value={part} max={base} /><span className="xs">{num(base)}명 중 {num(part)}명</span></div>;
}

export default async function StudioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("/studio");
  const sp = await searchParams;
  const [works, demands] = await Promise.all([loadMyWorks(), loadDemands()]);
  if (!works.ok) return <MkPage tab="works" title="내 작품"><LoadFail message={works.message} /></MkPage>;
  const work = works.data.find((w) => w.id === one(sp.work)) ?? works.data[0];
  const waiting = demands.ok ? demands.data.filter((d) => !d.work_id) : [];
  const more = (
    <>
      <div className="f jb ac" style={{ margin: "48px 0 14px" }}><h2 className="h2">{work ? "다른 작품" : "수요 알아보기"}</h2>{work && <Link className="btng" href={`${MK}/works/new`}>새 작품</Link>}</div>
      <div className="c" style={{ gap: 10 }}>
        {works.data.filter((w) => w.id !== work?.id).map((w) => <Link key={w.id} href={`${MK}?work=${w.id}`} className="card st-other"><CoverThumb path={w.cover_path} title={w.title} className="thumb wide" /><span style={{ minWidth: 0 }}><span className="chip ct">{state(w)}</span><b className="serif t">{w.title}</b><span>{line(w)}</span></span></Link>)}
        {waiting.map((d) => <Link key={d.id} href={`${MK}/demand?id=${d.id}`} className="card st-other"><span style={{ minWidth: 0 }}><span className="chip cj">{d.status === "open" ? "수요 알아보는 중" : d.status === "draft" ? "소개 페이지 열기 전" : "수요 알아보기 닫음"}</span><b className="serif t">{d.title}</b><span>{d.opened_at ? `${dayText(d.opened_at)}에 열었어요` : "아직 열지 않았어요"}</span></span></Link>)}
        {works.data.length < 2 && !waiting.length && <p className="sm">시작하기 전에 반응이 궁금한 작품은 <Link className="lk" style={{ minHeight: 0 }} href={`${MK}/demand`}>수요 알아보기</Link>로 먼저 소개해 볼 수 있어요.</p>}
      </div>
    </>
  );
  if (!work) return <MkPage tab="works" title="내 작품" desc="작품을 직접 올리고 채널에 알려요"><Empty text="아직 올린 작품이 없어요" href={`${MK}/works/new`} label="새 작품 만들기" />{more}</MkPage>;

  const [eps, stats, posts] = await Promise.all([loadEpisodesLite(work.id), loadEpisodeStats(work.id), loadPosts({ work: work.id })]);
  if (!eps.ok) return <MkPage tab="works" work={work.id}><LoadFail message={eps.message} /></MkPage>;
  const done = one(sp.done) ?? "";
  const doneEp = eps.data.find((e) => e.id === one(sp.ep));
  const next = (eps.data[0]?.episode_no ?? 0) + 1;
  const ready = eps.data.some((e) => (e.is_published || e.review_requested_at) && e.paragraph_count > 0);
  const stat = new Map((stats.ok ? stats.data : []).map((x) => [x.episode_id, x]));
  const pub = eps.data.filter((e) => e.is_published).map((e) => e.episode_no);
  return (
    <MkPage tab="works" work={work.id}>
      <JustSaved work={work.id} />
      {done && doneEp && <p role="status" className="note mk-done" style={{ marginBottom: 16 }}><b>{done === "open" ? `${doneEp.episode_no}화를 공개했어요` : `${doneEp.episode_no}화의 승인을 신청했어요`}</b>{" · "}{done === "open" && work.is_published ? <Link href={`/stories/${work.id}/read/${doneEp.episode_no}`}>독자 화면 보기</Link> : "결과는 알림으로 알려 드려요."}</p>}
      {one(sp.made) === "1" && <p role="status" className="note mk-done" style={{ marginBottom: 16 }}><b>「{work.title}」을 임시저장했어요.</b> {eps.data.length ? "아래에서 이어서 고칠 수 있어요." : "이제 1화를 올려 보세요."}</p>}
      <section className="mk-hero st-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {work.cover_path && <img src={storyCoverUrl(work.cover_path, "full")} alt="" />}
        <div>
          <div style={{ minWidth: 0 }}><p style={{ fontWeight: 700 }}>{work.is_published ? line(work) : state(work)}</p><h1 className="serif">{work.title}</h1></div>
          <div className="f w" style={{ gap: 10 }}><Link className="btnq" href={`${MK}/works/${work.id}`}>작품 소개 고치기</Link><Link className="btnp" href={`${MK}/works/${work.id}/episode`}>{next}화 올리기</Link></div>
        </div>
      </section>

      {work.review_note && !work.is_published && <div className="warn" style={{ marginTop: 18 }}><b>작품이 승인되지 않았어요.</b><p style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{work.review_note}</p></div>}
      <div className="st-open">
        {work.is_published ? (
          <><p className="sm">새 회차는 승인을 받으면 독자에게 보여요.</p><div className="f w ac" style={{ gap: 16 }}><Link className="lk" href={`/stories/${work.id}`}>독자 화면 보기</Link><MkForm action={setWorkOpen} hidden={{ id: work.id }} confirmText={{ hide: "작품을 숨길까요? 독자에게 보이지 않아요. 언제든 다시 열 수 있어요." }}><button className="lk" name="do" value="hide" style={{ color: "var(--body)", fontWeight: 400 }}>작품 숨기기</button></MkForm></div></>
        ) : work.review_requested_at ? (
          <><p><b className="t">작품이 승인을 기다리고 있어요.</b> 결과는 알림으로 알려 드려요.</p><MkForm action={setWorkOpen} hidden={{ id: work.id }}><button className="lk" name="do" value="cancel">신청 거두기</button></MkForm></>
        ) : work.open_approved_at ? (
          <><p><b className="t">작품을 숨겨 두었어요.</b> 다시 열면 바로 독자에게 보여요.</p><MkForm action={setWorkOpen} hidden={{ id: work.id }}><button className="btnp" name="do" value="open">다시 열기</button></MkForm></>
        ) : (
          <><p><b className="t">아직 독자에게 보이지 않아요.</b> {ready ? "운영자의 승인을 받으면 공개돼요." : "1화를 올리면서 작품 승인을 신청할 수 있어요."}</p>{ready && <MkForm action={setWorkOpen} hidden={{ id: work.id }}><button className="btnp" name="do" value="open">작품 승인 신청하기</button></MkForm>}</>
        )}
      </div>

      <div className="st-eph"><h2 className="h2">회차</h2><div className="xs"><span style={{ width: 200 }}>나간 채널</span><span style={{ width: 130 }}>끝까지 봤어요</span><span style={{ width: 130 }}>다음 회차로 갔어요</span><span style={{ width: 60 }} /></div></div>
      {eps.data.length === 0 ? <Empty text="아직 올린 회차가 없어요" href={`${MK}/works/${work.id}/episode`} label="1화 올리기" /> : (
        <ul className="c" style={{ gap: 10 }}>
          {eps.data.map((e) => {
            const s = stat.get(e.id);
            const out = CHANNELS.filter((c) => posts.ok && posts.data.some((p) => p.episode_id === e.id && p.channel === c && p.status === "posted"));
            return (
              <li key={e.id} id={`ep-${e.id}`} className="card st-ep">{e.id === one(sp.ep) && done && <FlashParent />}
                <CoverThumb path={work.cover_path} title={String(e.episode_no)} />
                <div className="nm"><b className="t">{e.episode_no}화 · <span className="serif">{epTitle(e)}</span></b><p className="sm">{epLine(e, work)}</p></div>
                <div className="f w ch" style={{ gap: 5 }}>{out.map((c) => <span key={c} className="chip">{c === "threads" ? "스레드" : CHANNEL_LABEL[c]}{posts.ok && !posts.data.some((p) => p.episode_id === e.id && p.channel === c && p.status === "posted" && isUp(p)) ? " 확인 전" : ""}</span>)}{e.is_published && !out.length && <Link className="lk" href={`${MK}/outbox?work=${work.id}&ep=${e.id}`}>채널에 알리기</Link>}</div>
                <Ratio part={s?.finished ?? 0} base={s?.opened ?? 0} none={e.is_published ? "아직 본 사람이 없어요" : ""} />
                <Ratio part={s?.went_next ?? 0} base={pub.some((n) => n > e.episode_no) ? (s?.finished ?? 0) : 0} none={!e.is_published ? "" : pub.some((n) => n > e.episode_no) ? "아직 이어 본 사람이 없어요" : "아직 다음 회차가 없어요"} />
                <Link className="lk ed" href={`${MK}/works/${work.id}/episode?ep=${e.id}`}>고치기</Link>
              </li>
            );
          })}
        </ul>
      )}
      {more}
    </MkPage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { setWorkOpen } from "@/app/actions/studio-works";
import { Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { FlashParent } from "@/components/feedback";
import { JustSaved } from "@/components/studio/just-saved";
import { MkForm } from "@/components/marketing/form";
import { Kv, Sec } from "@/components/marketing/side";
import { requireUser } from "@/lib/auth";
import { type EpisodeLite, loadDemands, loadEpisodesLite, loadEpisodeStats, loadMyWorks, loadPosts, type WorkLite } from "@/lib/marketing/load";
import { dayText, num } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, CHANNELS, epTitle, isUp } from "@/lib/marketing/types";
import { DAY_KO } from "@/lib/stories";
import { storyCoverUrl } from "@/lib/story-files";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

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

// 회차 한 줄의 숫자
function Num({ k, v }: { k: string; v: number | null }) {
  return <div><span className="xs">{k}</span><b>{v === null ? "–" : num(v)}</b></div>;
}

export default async function StudioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("/studio");
  const sp = await searchParams;
  const [works, demands] = await Promise.all([loadMyWorks(), loadDemands()]);
  if (!works.ok) return <MkPage tab="works" title="작품"><LoadFail message={works.message} /></MkPage>;
  const work = works.data.find((w) => w.id === one(sp.work)) ?? works.data[0];
  const waiting = demands.ok ? demands.data.filter((d) => !d.work_id) : [];
  if (!work) return <MkPage tab="works" title="작품" desc="작품을 직접 올리고 채널에 알려요"><Empty text="아직 올린 작품이 없어요" href={`${MK}/works/new`} label="새 작품 만들기" />{waiting.length > 0 && <p style={{ marginTop: 16, textAlign: "center" }}><Link className="lk" href={`${MK}/demand`}>수요 알아보기 {waiting.length}건 보기</Link></p>}</MkPage>;

  const [eps, stats, posts] = await Promise.all([loadEpisodesLite(work.id), loadEpisodeStats(work.id), loadPosts({ work: work.id })]);
  if (!eps.ok) return <MkPage tab="works" work={work.id}><LoadFail message={eps.message} /></MkPage>;
  const done = one(sp.done) ?? "";
  const doneEp = eps.data.find((e) => e.id === one(sp.ep));
  const next = (eps.data[0]?.episode_no ?? 0) + 1;
  const ready = eps.data.some((e) => (e.is_published || e.review_requested_at) && e.paragraph_count > 0);
  const stat = new Map((stats.ok ? stats.data : []).map((x) => [x.episode_id, x]));
  const pub = eps.data.filter((e) => e.is_published).map((e) => e.episode_no);
  const live = works.data.filter((w) => w.is_published).length;
  const asking = works.data.filter((w) => !w.is_published && w.review_requested_at).length;
  const rest = works.data.length - live - asking;

  const chips = (
    <>
      {works.data.map((w) => <Link key={w.id} className="k-chip" href={`${MK}?work=${w.id}`} aria-current={w.id === work.id ? "page" : undefined} scroll={false}>{w.title}</Link>)}
      <Link className="btnp k-go gap" href={`${MK}/works/new`}>새 작품</Link>
    </>
  );
  const side = (
    <>
      <Sec title="작품">
        <Kv k="공개 중" v={live} />
        <Kv k="승인을 기다리는 중" v={asking} />
        {rest > 0 && <Kv k="숨김·공개 전" v={rest} />}
      </Sec>
      <Sec title={work.title}>
        <Kv k="회차" v={eps.data.length} />
        <Kv k="연재" v={work.status === "completed" ? "완결" : work.serial_day ? `매주 ${DAY_KO[work.serial_day]}요일` : "연재 중"} />
        <Kv k="공개" v={state(work)} />
        <Link className="lk" href={`${MK}/works/${work.id}`}>작품 고치기</Link>
        {work.is_published && (
          <div className="f w ac" style={{ gap: 16 }}><Link className="lk" href={`/stories/${work.id}`}>독자 화면 보기</Link><MkForm action={setWorkOpen} hidden={{ id: work.id }} confirmText={{ hide: "작품을 숨길까요? 독자에게 보이지 않아요. 언제든 다시 열 수 있어요." }}><button className="lk" name="do" value="hide" style={{ color: "var(--body)", fontWeight: 400 }}>작품 숨기기</button></MkForm></div>
        )}
      </Sec>
      <Sec title="수요 알아보기">
        {waiting.map((d) => <Link key={d.id} className="row" href={`${MK}/demand?id=${d.id}`}><span>{d.title}</span><b className="t">{d.status === "open" ? "알아보는 중" : d.status === "draft" ? "열기 전" : "닫음"}</b></Link>)}
        <Link className="lk" href={`${MK}/demand`}>{waiting.length ? "모두 보기" : "작품을 먼저 소개해 보기"}</Link>
      </Sec>
    </>
  );

  return (
    <MkPage tab="works" work={work.id} title="작품" desc={work.title} bar={chips} side={side}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <JustSaved work={work.id} />
        {done && doneEp && <p role="status" className="note mk-done" style={{ marginBottom: 16 }}><b>{done === "open" ? `${doneEp.episode_no}화를 공개했어요` : `${doneEp.episode_no}화의 승인을 신청했어요`}</b>{" · "}{done === "open" && work.is_published ? <Link href={`/stories/${work.id}/read/${doneEp.episode_no}`}>독자 화면 보기</Link> : "결과는 알림으로 알려 드려요."}</p>}
        {one(sp.made) === "1" && <p role="status" className="note mk-done" style={{ marginBottom: 16 }}><b>「{work.title}」을 임시저장했어요.</b> {eps.data.length ? "아래에서 이어서 고칠 수 있어요." : "이제 1화를 올려 보세요."}</p>}
        {work.review_note && !work.is_published && <div className="warn" style={{ marginBottom: 16 }}><b>작품이 승인되지 않았어요.</b><p style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{work.review_note}</p></div>}
        {!work.is_published && (
          <div className="st-open" style={{ marginTop: 0, marginBottom: 16 }}>
            {work.review_requested_at ? (
              <><p><b className="t">작품이 승인을 기다리고 있어요.</b> 결과는 알림으로 알려 드려요.</p><MkForm action={setWorkOpen} hidden={{ id: work.id }}><button className="lk" name="do" value="cancel">신청 거두기</button></MkForm></>
            ) : work.open_approved_at ? (
              <><p><b className="t">작품을 숨겨 두었어요.</b> 다시 열면 바로 독자에게 보여요.</p><MkForm action={setWorkOpen} hidden={{ id: work.id }}><button className="btnp" name="do" value="open">다시 열기</button></MkForm></>
            ) : (
              <><p><b className="t">아직 독자에게 보이지 않아요.</b> {ready ? "운영자의 승인을 받으면 공개돼요." : "1화를 올리면서 작품 승인을 신청할 수 있어요."}</p>{ready && <MkForm action={setWorkOpen} hidden={{ id: work.id }}><button className="btnp" name="do" value="open">작품 승인 신청하기</button></MkForm>}</>
            )}
          </div>
        )}

        <section className="panel k-panel">
          <div className="f ac jb w k-art" style={{ gap: 12 }}><h2 className="h2">회차</h2><Link className="btnp" href={`${MK}/works/${work.id}/episode`}>{next}화 올리기</Link></div>
          {eps.data.length === 0 && <p className="k-art sm">아직 올린 회차가 없어요</p>}
          <ul>
            {eps.data.map((e) => {
              const s = stat.get(e.id);
              const out = CHANNELS.filter((c) => posts.ok && posts.data.some((p) => p.episode_id === e.id && p.channel === c && p.status === "posted"));
              const later = pub.some((n) => n > e.episode_no);
              const edit = `${MK}/works/${work.id}/episode?ep=${e.id}`;
              return (
                <li key={e.id} id={`ep-${e.id}`} className="k-art k-ep">{e.id === one(sp.ep) && done && <FlashParent />}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {work.cover_path ? <img className="k-slot" src={storyCoverUrl(work.cover_path, "full")} alt="" /> : <span className="k-slot" aria-hidden="true" />}
                  <div className="nm">
                    <b className="t">{e.episode_no}화 · {epTitle(e)}</b>
                    <p className="sm">{epLine(e, work)}</p>
                    {out.length > 0 && <p className="xs">나간 곳 {out.map((c) => `${CHANNEL_LABEL[c]}${posts.ok && !posts.data.some((p) => p.episode_id === e.id && p.channel === c && p.status === "posted" && isUp(p)) ? "(확인 전)" : ""}`).join(" · ")}</p>}
                  </div>
                  {e.is_published && <div className="k-n3"><Num k="봄" v={s?.opened ?? 0} /><Num k="끝까지" v={s?.finished ?? 0} /><Num k="다음" v={later ? (s?.went_next ?? 0) : null} /></div>}
                  <div className="f ac" style={{ gap: 12 }}>
                    {e.is_published ? <><Link className="lk" href={edit}>고치기</Link><Link className="btng" href={`${MK}/outbox?work=${work.id}&ep=${e.id}`}>배포하기</Link></> : <Link className="btng" href={edit}>고치기</Link>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </MkPage>
  );
}

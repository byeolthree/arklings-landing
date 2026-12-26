import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { makePosts } from "@/app/actions/studio-marketing";
import { ChannelIcon, CoverThumb, Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { MkForm, Picker } from "@/components/marketing/form";
import { OutboxTools } from "@/components/marketing/outbox-tools";
import { MissingCard, PostCard, PostFold } from "@/components/marketing/post-card";
import { isoToKstInput } from "@/lib/admin/gate";
import { requireUser } from "@/lib/auth";
import { threadsApp } from "@/lib/channels/threads";
import { publicBase } from "@/lib/marketing/link";
import { loadDemand, loadEpisodesLite, loadLastViews, loadPosts, loadReport, loadSource, loadTools, loadMyWorks, type EpisodeLite } from "@/lib/marketing/load";
import { dayTimeText } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, CHANNELS, epTitle, type Channel, type Post } from "@/lib/marketing/types";
import { isUuid } from "@/lib/stories";
import { demandImageUrl, storyCoverUrl } from "@/lib/story-files";
import { createAuthClient } from "@/lib/supabase/server";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품 · 배포함", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const maxDuration = 300; // 각색(채널마다 최대 1분)과 이어지는 글 올리기를 기다린다

const CONNECT: Record<string, string> = { ok: "스레드 계정을 연결했어요.", no: "연결을 취소했어요.", fail: "스레드 계정을 연결하지 못했어요. 다시 시도해 주세요." };

export default async function OutboxPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  // 로그인하고 돌아올 때도 링크가 가리키던 작품·회차가 그대로 열리게 한다
  const at = new URLSearchParams(["work", "ep", "demand"].flatMap((k) => (one(sp[k]) ? [[k, one(sp[k])!]] : []))).toString();
  const user = await requireUser(`/studio/outbox${at ? `?${at}` : ""}`);
  const head = { tab: "outbox", title: "배포함", desc: "AI가 채널마다 각색해요. 보고 고친 뒤 올려 주세요" } as const;

  const demandId = one(sp.demand) ?? "";
  const works = await loadMyWorks();
  if (!works.ok) return <MkPage {...head}><LoadFail message={works.message} /></MkPage>;
  const work = works.data.find((w) => w.id === one(sp.work)) ?? works.data[0];
  const demand = isUuid(demandId) ? await loadDemand(demandId) : null;
  if (demand && !demand.ok) return <MkPage {...head}><LoadFail message={demand.message} /></MkPage>;
  if (demand && !demand.data) notFound();
  if (!demand && !work) return <MkPage {...head}><Empty text="배포할 것이 없어요. 작품을 올리면 채널마다 각색한 글이 여기에 모여요" href="/studio/works/new" label="작품 올리기" /></MkPage>;

  const [eps, posts] = await Promise.all([demand ? null : loadEpisodesLite(work.id), demand ? { ok: true as const, data: demand.data!.posts } : loadPosts({ work: work.id })]);
  if (eps && !eps.ok) return <MkPage {...head} work={work.id}><LoadFail message={eps.message} /></MkPage>;
  if (!posts.ok) return <MkPage {...head} work={work?.id}><LoadFail message={posts.message} /></MkPage>;

  const episodes: EpisodeLite[] = eps?.ok ? eps.data : [];
  const epId = one(sp.ep) ?? "";
  const isIntro = !demand && (epId === "intro" || !episodes.length);
  const ep = isIntro || demand ? null : (episodes.find((e) => e.id === epId) ?? episodes.find((e) => e.is_published) ?? episodes[0]);
  const source: Record<string, string> = demand ? { demand: demandId } : ep ? { episode: ep.id } : { work: work.id };
  const mine = posts.data.filter((p) => (demand ? true : ep ? p.episode_id === ep.id : p.kind === "work"));
  const latest = CHANNELS.map((c) => mine.find((p) => p.channel === c && p.status === "ready") ?? mine.find((p) => p.channel === c)).filter((p): p is Post => !!p);
  const missing = CHANNELS.filter((c) => !latest.some((p) => p.channel === c));

  const [src, views, rep, site, tools] = await Promise.all([
    createAuthClient().then((sb) => loadSource(sb, source, user.id)).catch(() => null),
    loadLastViews(latest.map((p) => p.id)),
    demand ? null : loadReport(work.id, { from: new Date(0), to: new Date(new Date().getTime() + 6e4) }),
    publicBase(),
    loadTools(),
  ]);
  const angle = demand?.data?.angles.find((a) => a.is_current);
  const cover = demand ? (angle?.image_path ? demandImageUrl(angle.image_path) : null) : work.cover_path ? storyCoverUrl(work.cover_path, "full") : null;
  const title = demand ? demand.data!.demand.title : work.title;
  const subtitle = ep ? [`${ep.episode_no}화`, epTitle(ep)].filter(Boolean).join(" · ") : "작품 소개";
  const opened = ep && one(sp.done) === "open"; // 방금 회차를 공개하고 넘어왔다
  const asked = ep && one(sp.done) === "ask";
  const count = src?.src.paragraphs.length ?? 0;
  const upto = Math.min(count, 10) || 1;
  // 서버에서 요청마다 한 번 그리는 화면이라 지금 시각을 읽어도 된다
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const due = posts.data.filter((p) => p.status === "ready" && !p.pub_state && p.planned_at && new Date(p.planned_at).getTime() <= now);
  const hidden = ep ? !ep.is_published || !work.is_published : !demand && !work.is_published;
  const visitsOf = (id: string) => (rep?.ok ? (rep.data.posts.find((x) => x.id === id)?.visits ?? 0) : null);
  const card = (p: Post) => <PostCard key={p.id} post={p} link={`${site.url}/go/${p.code}`} title={title} subtitle={subtitle} cover={cover} planned={isoToKstInput(p.planned_at)} views={(views.ok && views.data[p.id]) || null} visits={visitsOf(p.id)} scores={demand ? null : `${MK}/scores?work=${work.id}`} source={source} count={count} account={tools.ok && tools.data.threads && !tools.data.threads.broken && threadsApp() ? tools.data.threads.username : null} blocked={hidden || demand?.data?.demand.status === "draft"} preview={!site.live} icon={<ChannelIcon channel={p.channel} size={40} />} />;
  const none = (c: Channel) => <MissingCard key={c} channel={c} source={source} count={count} icon={<ChannelIcon channel={c} size={40} />} />;
  const tube = latest.find((p) => p.channel === "youtube");
  const href = (q: string) => `${MK}/outbox?work=${work?.id}&ep=${q}`;

  return (
    <MkPage {...head} work={work?.id}>
      {demand ? (
        <p style={{ marginBottom: 16 }}><Link className="lk" href={`${MK}/demand?id=${demandId}`}>‹ 「{title}」 수요 결과로 돌아가기</Link></p>
      ) : (
        <>
          <div className="f ac w" style={{ gap: 14, marginBottom: 24 }}>
            <div className="st-pick"><CoverThumb path={work.cover_path} title={work.title} />{works.data.length > 1 ? <Picker label="작품" value={work.id} options={works.data.map((w) => ({ id: w.id, name: w.title }))} base={`${MK}/outbox`} param="work" /> : <b className="serif t">{work.title}</b>}</div>
            <nav className="st-tabs" aria-label="올릴 것 고르기">
              {episodes.map((e) => <Link key={e.id} href={href(e.id)} aria-current={ep?.id === e.id ? "true" : undefined} scroll={false}>{e.episode_no}화 {epTitle(e)}</Link>)}
              <Link href={href("intro")} aria-current={isIntro ? "true" : undefined} scroll={false}>작품 소개</Link>
            </nav>
          </div>
        </>
      )}

      {(opened || asked) && (
        <div role="status" className="note mk-done" style={{ marginBottom: 16 }}>
          <b>{opened ? `${ep.episode_no}화를 공개했어요` : `${ep.episode_no}화의 승인을 신청했어요`}</b>{" · "}
          {opened && work.is_published ? <Link href={`/stories/${work.id}/read/${ep.episode_no}`}>독자 화면 보기</Link> : <Link href={`${MK}?work=${work.id}`}>작품 화면 보기</Link>}
          <p className="sm" style={{ marginTop: 4 }}>{opened ? "" : "결과는 알림으로 알려 드려요. "}{!latest.length ? "채널에 알릴 글은 아직 없어요. 아래에서 각색해 주세요." : one(sp.kept) ? "전에 고쳐 둔 채널 글은 그대로 두었어요. 본문을 바꿨다면 아래 「다시 각색하기」로 새로 만들 수 있어요." : "채널마다 각색한 글을 아래에 담았어요. 보고 고친 뒤 올려 주세요."}</p>
        </div>
      )}
      {CONNECT[one(sp.connect) ?? ""] && <p role="status" className="note" style={{ marginBottom: 16 }}>{CONNECT[one(sp.connect) ?? ""]}</p>}
      {tools.ok && <OutboxTools {...tools.data} canConnect={!!threadsApp()} />}
      {due.length > 0 && <div className="warn" style={{ marginBottom: 16 }}><b>올릴 시각이 된 글이 있어요.</b> {due.map((p) => `${p.title || title} · ${CHANNEL_LABEL[p.channel]} (${dayTimeText(p.planned_at!)})`).join(", ")}</div>}
      {hidden && <p className="warn" style={{ marginBottom: 16 }}><b>아직 비공개예요.</b> 링크를 누른 분은 {ep && work.is_published ? "회차 대신 작품 화면" : "스토리 목록"}으로 가요. 승인을 받아 공개된 뒤에 올려 주세요.</p>}
      {demand?.data?.demand.status === "draft" && <p className="warn" style={{ marginBottom: 16 }}><b>소개 페이지를 아직 열지 않았어요.</b> 연 뒤에 올려 주세요.</p>}
      {ep?.access === "pass" && <p className="warn" style={{ marginBottom: 16 }}><b>이 회차는 잠겨 있어요.</b> 이용권이 없는 사람은 링크로 들어와도 본문 대신 잠긴 화면을 봐요. 처음 보는 사람에게 알릴 때는 무료 회차나 작품 소개를 각색해 주세요.</p>}
      {!site.live && <p className="warn" style={{ marginBottom: 16 }}><b>여기는 미리보기 사이트예요.</b> 스레드에 지금 올리기는 여기서도 되고, 누르면 연결한 계정에 진짜로 올라가요. 예약은 실제 사이트에서만 돼요.</p>}

      {(latest.length === 0 || missing.length > 0 || latest.some((p) => p.status === "ready")) && (
        <section className="card pad" style={{ marginBottom: 24 }}>
          {!src || (!count && !src.src.intro) ? (
            <p>실을 글이 아직 없어요. <Link href={demand ? `${MK}/demand?id=${demandId}` : ep ? `${MK}/works/${work.id}/episode?ep=${ep.id}` : `${MK}/works/${work.id}`} className="lk" style={{ minHeight: 0 }}>본문이나 소개를 먼저 올려 주세요</Link></p>
          ) : (
            <MkForm action={makePosts} hidden={source} className="f w jb" busyText="AI가 각색하고 있어요. 1분까지 걸릴 수 있어요…" confirmText={latest.some((p) => p.status === "ready") ? { default: "아직 올리지 않은 글을 원본에서 다시 각색해요. 고친 글은 사라져요. 계속할까요?" } : undefined}>
              <div style={{ minWidth: 0, flex: "1 1 280px" }}>
                <h2 className="h3">{title} {ep ? `${ep.episode_no}화` : "소개"}{latest.length ? " 다시 각색하기" : " 각색하기"}</h2>
                <p className="sm" style={{ marginTop: 4 }}>원본은 바뀌지 않아요. AI가 고른 부분을 읽고 {tools.ok && tools.data.style ? "내 스타일 파일을 따라 " : ""}채널마다 다르게 써요.{ep?.access === "pass" && <b className="t"> 이 회차는 이용권이 있어야 볼 수 있어요. 여기 실은 부분은 누구나 읽어요.</b>}</p>
                <details>
                  <summary className="lk">원본 보기</summary>
                  <div className="orig">{src.src.paragraphs.map((p, i) => <p key={i} style={{ marginBottom: 12 }}><span className="k">{i + 1}</span> {p}</p>)}{!count && src.src.intro}</div>
                </details>
              </div>
              <div className="f ac w" style={{ gap: 12 }}>
                {count > 1 && <label className="f ac" style={{ gap: 8 }}><span className="sm">앞에서부터</span><input className="in" style={{ width: 84, minHeight: 44 }} name="upto" type="number" min={1} max={Math.min(60, count)} defaultValue={upto} aria-label="몇 문단까지 실을까요" /><span className="sm">문단 (모두 {count})</span></label>}
                <button className={latest.length ? "btng" : "btnp"}>{latest.length ? "다시 각색하기" : "채널별로 각색하기"}</button>
              </div>
            </MkForm>
          )}
        </section>
      )}

      <div className="mk-cards">{latest.filter((p) => p.channel !== "youtube").map(card)}{latest.length > 0 && missing.filter((c) => c !== "youtube").map(none)}</div>
      {latest.length > 0 && !tube && <div className="mk-cards" style={{ marginTop: 20 }}>{none("youtube")}</div>}
      {tube && <PostFold label={CHANNEL_LABEL.youtube} icon={<ChannelIcon channel="youtube" size={40} />} posted={tube.status === "posted"}><div className="mk-cards" style={{ marginTop: 12 }}>{card(tube)}</div></PostFold>}
    </MkPage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { makePosts } from "@/app/actions/studio-marketing";
import { ChannelIcon, Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { MkForm, Picker } from "@/components/marketing/form";
import { BulkBar, type BulkItem } from "@/components/marketing/bulk-bar";
import { InstaCards } from "@/components/marketing/insta-cards";
import { AccountsBox, StyleBox } from "@/components/marketing/outbox-tools";
import { VideoAttach } from "@/components/marketing/send";
import { Pop } from "@/components/marketing/pop";
import { PostCard } from "@/components/marketing/post-card";
import { Sec } from "@/components/marketing/side";
import { isoToKstInput } from "@/lib/admin/gate";
import { requireUser } from "@/lib/auth";
import { appOf } from "@/lib/channels/accounts";
import { refreshStats } from "@/lib/channels/publish";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicBase } from "@/lib/marketing/link";
import { loadDemand, loadEpisodesLite, loadLastViews, loadPosts, loadReport, loadChannelStyles, loadSource, loadTools, loadMyWorks, type EpisodeLite } from "@/lib/marketing/load";
import { dayTimeText } from "@/lib/marketing/numbers";
import { copyText, threadPosts } from "@/lib/marketing/editions";
import { CHANNEL_LABEL, CHANNELS, epTitle, isChannel, postState, type Channel, type Post } from "@/lib/marketing/types";
import { isUuid } from "@/lib/stories";
import { demandImageUrl, storyCoverUrl } from "@/lib/story-files";
import { createAuthClient } from "@/lib/supabase/server";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품 · 배포함", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const ORDER: Channel[] = ["threads", "instagram", "x", "youtube"];
const NAME = (c: Channel) => (c === "threads" ? "스레드" : CHANNEL_LABEL[c]);
export const maxDuration = 300; // 각색(채널마다 최대 1분)과 이어지는 글 올리기를 기다린다

const CONNECT: Record<string, string> = { ok: "계정을 연결했어요.", no: "연결을 취소했어요. 「연결」을 다시 누르면 돼요.", fail: "계정을 연결하지 못했어요. 「연결」을 다시 눌러 주세요.", type: "이 구글 계정에는 유튜브 채널이 없어요. 채널을 만들거나 다른 계정을 골라 「연결」을 다시 눌러 주세요.", noPage: "페이스북 페이지에 연결된 인스타그램 프로페셔널 계정이 없어요. 인스타그램 계정을 비즈니스나 크리에이터 계정으로 바꾸고 페이스북 페이지에 연결한 뒤 「연결」을 다시 눌러 주세요." };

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

  const [src, views, rep, site, tools] = await Promise.all([
    createAuthClient().then((sb) => loadSource(sb, source, user.id)).catch(() => null),
    loadLastViews(latest.map((p) => p.id)),
    demand ? null : loadReport(work.id, { from: new Date(0), to: new Date(new Date().getTime() + 6e4) }),
    publicBase(),
    loadTools(),
  ]);
  const mine_ = await loadChannelStyles();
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
  const accounts = tools.ok ? tools.data.accounts : {};
  const on = (c: Channel) => (accounts[c] && !accounts[c]!.broken && appOf(c) ? accounts[c]!.username : null);
  const ready_ = CHANNELS.filter((c) => !!appOf(c));
  after(() => refreshStats(createAdminClient(), user.id).catch(() => {}));
  const told = one(sp.connect) === "type" && one(sp.ch) === "instagram" ? CONNECT.noPage : CONNECT[one(sp.connect) ?? ""];
  const notice = told && isChannel(one(sp.ch)) ? `${NAME(one(sp.ch) as Channel)}: ${told}` : told;
  const blocked = hidden || demand?.data?.demand.status === "draft";
  const linkOf = (p: Post) => `${site.url}/go/${p.code}`;
  const card = (p: Post) => <PostCard key={p.id} post={p} link={linkOf(p)} title={title} subtitle={subtitle} cover={cover} planned={isoToKstInput(p.planned_at)} views={(views.ok && views.data[p.id]) || null} visits={visitsOf(p.id)} scores={demand ? null : `${MK}/scores?work=${work.id}`} source={source} count={count} account={on(p.channel)} blocked={blocked} preview={!site.live} icon={<ChannelIcon channel={p.channel} size={40} />} />;
  const ready: BulkItem[] = latest
    .filter((p) => p.status === "ready" && p.pub_state !== "sending" && p.pub_state !== "queued")
    .map((p) => ({ post: p, link: linkOf(p), planned: isoToKstInput(p.planned_at), direct: on(p.channel) !== null && !blocked && site.direct, card: p.channel === "instagram" ? { title, subtitle, cover } : undefined }));
  const fileOf = (c: Channel) => mine_[c] ?? (tools.ok ? tools.data.style?.name : undefined) ?? "지침 파일 없음";
  const adapt = !src || (!count && !src.src.intro) ? (
    <p className="sm">실을 글이 아직 없어요. <Link href={demand ? `${MK}/demand?id=${demandId}` : ep ? `${MK}/works/${work.id}/episode?ep=${ep.id}` : `${MK}/works/${work.id}`} className="lk" style={{ minHeight: 0 }}>본문이나 소개를 먼저 올려 주세요</Link></p>
  ) : (
    <MkForm action={makePosts} hidden={source} className="c" busyText="AI가 각색하고 있어요. 1분까지 걸릴 수 있어요…" confirmText={latest.some((p) => p.status === "ready") ? { default: "아직 올리지 않은 글을 원본에서 다시 각색해요. 고친 글은 사라져요. 계속할까요?" } : undefined}>
      <details>
        <summary className="lk">원본 보기</summary>
        <div className="orig">{src.src.paragraphs.map((p, i) => <p key={i} style={{ marginBottom: 12 }}><span className="k">{i + 1}</span> {p}</p>)}{!count && src.src.intro}</div>
      </details>
      {count > 1 && <label className="f ac w" style={{ gap: 8, margin: "8px 0" }}><span className="sm">앞에서부터</span><input className="in" style={{ width: 84, minHeight: 44 }} name="upto" type="number" min={1} max={Math.min(60, count)} defaultValue={upto} aria-label="몇 문단까지 실을까요" /><span className="sm">문단 (모두 {count})</span></label>}
      <button className={latest.length ? "btng" : "btnp"}>{latest.length ? "다시 각색하기" : "채널별로 각색하기"}</button>
    </MkForm>
  );

  const preview = (p: Post) => {
    if (p.channel === "instagram") {
      const last = p.caption.split("\n").filter((x) => x.trim()).pop() ?? "";
      return (
        <>
          <InstaCards title={title} subtitle={subtitle} cover={cover} parts={p.parts} linkLine={last} />
          <p className="k-tx" style={{ marginTop: 8, WebkitLineClamp: 2 }}>{p.caption}</p>
        </>
      );
    }
    if (p.channel === "youtube") {
      return (
        <>
          {on("youtube") !== null && p.status === "ready" && p.pub_state !== "queued" ? <VideoAttach id={p.id} /> : <div className="k-video">{p.status === "posted" ? "올린 영상은 유튜브에 있어요" : p.pub_state === "queued" ? "예약한 영상은 유튜브에 있어요" : "영상은 직접 올려요"}</div>}
          <p className="t" style={{ fontWeight: 700, margin: "16px 0 8px" }}>{p.title}</p>
          <p className="k-tx" style={{ WebkitLineClamp: 5 }}>{copyText("youtube", p, linkOf(p))}</p>
        </>
      );
    }
    const chain = threadPosts(p.channel, p, linkOf(p));
    const name = on(p.channel) ?? "내 계정";
    return (
      <>
        {chain.slice(0, 2).map((t, i) => (
          <div className="k-th" key={i}>
            <i aria-hidden="true" />
            <div style={{ minWidth: 0, flex: 1 }}><p className="sm"><b className="t">{name}</b></p><p className="k-tx">{t}</p></div>
          </div>
        ))}
        {chain.length > 2 && <p className="xs">이어지는 글 {chain.length - 2}개 더</p>}
      </>
    );
  };

  const desc = demand ? title : (
    <span className="f w ac" style={{ justifyContent: "center" }}>
      <Picker bare label="작품" value={work.id} options={works.data.map((w) => ({ id: w.id, name: w.title }))} base={`${MK}/outbox`} param="work" />
      <span aria-hidden="true">·</span>
      <Picker bare label="회차" value={ep ? ep.id : "intro"} options={[...episodes.map((e) => ({ id: e.id, name: `${e.episode_no}화 ${epTitle(e)}` })), { id: "intro", name: "작품 소개" }]} base={`${MK}/outbox?work=${work.id}`} param="ep" />
    </span>
  );
  const side = (
    <>
      {demand && <div className="k-sec"><Link className="lk" href={`${MK}/demand?id=${demandId}`}>‹ 수요 결과로 돌아가기</Link></div>}
      <Sec title="원본과 각색">{adapt}</Sec>
      {tools.ok && <Sec title="스타일 파일"><StyleBox style={tools.data.style} mine={mine_} /></Sec>}
      {tools.ok && <Sec title="채널 계정"><AccountsBox accounts={accounts} ready={ready_} /></Sec>}
    </>
  );

  return (
    <MkPage tab="outbox" title="배포함" desc={desc} work={work?.id} bar={<BulkBar items={ready} />} side={side} sideClosed={!notice}>
      <div style={{ flex: 1, minWidth: 0 }}>
        {(opened || asked) && (
          <div role="status" className="note mk-done" style={{ marginBottom: 16 }}>
            <b>{opened ? `${ep.episode_no}화를 공개했어요` : `${ep.episode_no}화의 승인을 신청했어요`}</b>{" · "}
            {opened && work.is_published ? <Link href={`/stories/${work.id}/read/${ep.episode_no}`}>독자 화면 보기</Link> : <Link href={`${MK}?work=${work.id}`}>작품 화면 보기</Link>}
            <p className="sm" style={{ marginTop: 4 }}>{opened ? "" : "결과는 알림으로 알려 드려요. "}{!latest.length ? "채널에 알릴 글은 아직 없어요. 아래에서 각색해 주세요." : one(sp.kept) ? "전에 고쳐 둔 채널 글은 그대로 두었어요. 본문을 바꿨다면 옆 칸의 「다시 각색하기」로 새로 만들 수 있어요." : "채널마다 각색한 글을 아래에 담았어요. 보고 고친 뒤 올려 주세요."}</p>
          </div>
        )}
        {notice && <p role="status" className="note" style={{ marginBottom: 16 }}>{notice}</p>}
        {due.length > 0 && <div className="warn" style={{ marginBottom: 16 }}><b>올릴 시각이 된 글이 있어요.</b> {due.map((p) => `${p.title || title} · ${CHANNEL_LABEL[p.channel]} (${dayTimeText(p.planned_at!)})`).join(", ")}</div>}
        {hidden && <p className="warn" style={{ marginBottom: 16 }}><b>아직 비공개예요.</b> 링크를 누른 분은 {ep && work.is_published ? "회차 대신 작품 화면" : "스토리 목록"}으로 가요. 승인을 받아 공개된 뒤에 올려 주세요.</p>}
        {demand?.data?.demand.status === "draft" && <p className="warn" style={{ marginBottom: 16 }}><b>소개 페이지를 아직 열지 않았어요.</b> 연 뒤에 올려 주세요.</p>}
        {ep?.access === "pass" && <p className="warn" style={{ marginBottom: 16 }}><b>이 회차는 잠겨 있어요.</b> 이용권이 없는 사람은 링크로 들어와도 본문 대신 잠긴 화면을 봐요.</p>}

        {!latest.length ? (
          <section className="panel k-panel" style={{ paddingTop: 24, paddingBottom: 24 }}>
            <h2 className="h3" style={{ marginBottom: 8 }}>아직 각색한 글이 없어요</h2>
            {adapt}
          </section>
        ) : (
          <div className="panel k-cols">
            {ORDER.map((c) => {
              const p = latest.find((x) => x.channel === c);
              return (
                <section className="k-col" key={c} aria-label={NAME(c)}>
                  <header>
                    <ChannelIcon channel={c} size={36} />
                    <div style={{ flex: 1, minWidth: 0 }}><h2 className="h3">{NAME(c)}</h2><span className="xs">{fileOf(c)}</span></div>
                    {p && <Pop label="⋯" name={`${NAME(c)} 글 고치기와 올리기`}>{card(p)}</Pop>}
                  </header>
                  <p style={{ margin: "8px 0 12px" }}><span className={`chip ${p?.status === "posted" ? "ct" : "cg"}`}>{p ? postState(p) : "글 없음"}</span></p>
                  {p ? preview(p) : (
                    <MkForm action={makePosts} hidden={{ ...source, channel: c }} busyText="AI가 각색하고 있어요. 1분까지 걸릴 수 있어요…">
                      <button className="btng" style={{ width: "100%" }}>다시 만들기</button>
                    </MkForm>
                  )}
                </section>
              );
            })}
          </div>
        )}
        {!site.live && <p className="xs" style={{ marginTop: 12 }}>여기는 미리보기 사이트예요. 지금 올리기는 여기서도 진짜로 올라가요. 예약은 실제 사이트에서만 돼요.</p>}
      </div>
    </MkPage>
  );
}

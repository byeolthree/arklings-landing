import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { makePosts } from "@/app/actions/admin-marketing";
import { ChannelIcon, Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { MkForm, Picker } from "@/components/marketing/form";
import { PostCard } from "@/components/marketing/post-card";
import { isoToKstInput } from "@/lib/admin/gate";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { isPreviewSite, linkBase } from "@/lib/marketing/link";
import { loadDemand, loadEpisodesLite, loadLastViews, loadPosts, loadSource, loadWorksLite, type EpisodeLite } from "@/lib/marketing/load";
import { dayText, dayTimeText } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, CHANNELS, type Post } from "@/lib/marketing/types";
import { isUuid } from "@/lib/stories";
import { homeBannerUrl, storyCoverUrl } from "@/lib/story-files";
import { createAuthClient } from "@/lib/supabase/server";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "마케팅 · 배포함", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const status = (ps: Post[]) => {
  const up = new Set(ps.filter((p) => p.status === "posted").map((p) => p.channel)).size;
  const ready = ps.filter((p) => p.status === "ready").length;
  if (!ps.length) return <span className="chip">나누기 전</span>;
  if (ready) return <span className="chip cg">올리기 전 {ready}곳</span>;
  return <span className="chip ct">{up}곳에 올림</span>;
};

export default async function OutboxPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("/admin/marketing/outbox");
  if (!(await isAdminUser())) notFound();
  const sp = await searchParams;
  const head = { tab: "outbox", title: "배포함", desc: "채널마다 맞게 나눴어요. 보고, 고치고, 올려 주세요" } as const;

  const demandId = one(sp.demand) ?? "";
  const works = await loadWorksLite();
  if (!works.ok) return <MkPage {...head}><LoadFail message={works.message} /></MkPage>;
  const work = works.data.find((w) => w.id === one(sp.work)) ?? works.data[0];
  const demand = isUuid(demandId) ? await loadDemand(demandId) : null;
  if (demand && !demand.ok) return <MkPage {...head}><LoadFail message={demand.message} /></MkPage>;
  if (demand && !demand.data) notFound();
  if (!demand && !work) return <MkPage {...head}><Empty text="배포할 것이 없어요. 작품을 올리면 채널별 판이 여기에 모여요" href="/admin/stories/new" label="작품 올리기" /></MkPage>;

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

  const [src, views, base] = await Promise.all([
    createAuthClient().then((sb) => loadSource(sb, source)).catch(() => null),
    loadLastViews(latest.map((p) => p.id)),
    linkBase(),
  ]);
  const angle = demand?.data?.angles.find((a) => a.is_current);
  const cover = demand ? (angle?.image_path ? homeBannerUrl(angle.image_path) : null) : work.cover_path ? storyCoverUrl(work.cover_path, "full") : null;
  const title = demand ? demand.data!.demand.title : work.title;
  const subtitle = ep ? [`${ep.episode_no}화`, ep.title].filter(Boolean).join(" · ") : "작품 소개";
  const count = src?.src.paragraphs.length ?? 0;
  const upto = Math.min(count, 10) || 1;
  // 서버에서 요청마다 한 번 그리는 화면이라 지금 시각을 읽어도 된다
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const due = posts.data.filter((p) => p.status === "ready" && p.planned_at && new Date(p.planned_at).getTime() <= now);
  const hidden = ep ? !ep.is_published || !work.is_published : !demand && !work.is_published;
  const href = (q: string) => `${MK}/outbox?work=${work?.id}&ep=${q}`;

  return (
    <MkPage {...head} work={work?.id}>
      {demand ? (
        <p style={{ marginBottom: 16 }}><Link className="lk" href={`${MK}/demand?id=${demandId}`}>‹ 「{title}」 수요 결과로 돌아가기</Link></p>
      ) : (
        <>
          {works.data.length > 1 && <div style={{ marginBottom: 14 }}><Picker label="작품" value={work.id} options={works.data.map((w) => ({ id: w.id, name: w.is_published ? w.title : `${w.title} (비공개)` }))} base={`${MK}/outbox`} param="work" /></div>}
          <nav className="mk-src" aria-label="올릴 것 고르기">
            {episodes.map((e) => (
              <Link key={e.id} href={href(e.id)} aria-current={ep?.id === e.id ? "true" : undefined} scroll={false}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {work.cover_path ? <img className="thumb" src={storyCoverUrl(work.cover_path, "thumb")} alt="" /> : <span className="thumb" aria-hidden="true">{e.episode_no}화</span>}
                <div><b className="t">{e.episode_no}화</b><p className="xs" style={{ margin: "2px 0 6px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.is_published && e.published_at ? `${dayText(e.published_at)} 공개` : "비공개"}</p>{status(posts.data.filter((p) => p.episode_id === e.id))}</div>
              </Link>
            ))}
            <Link href={href("intro")} aria-current={isIntro ? "true" : undefined} scroll={false}>
              <span className="thumb" aria-hidden="true">소개</span>
              <div><b className="t">작품 소개</b><p className="xs" style={{ margin: "2px 0 6px" }}>작품 전체를 알려요</p>{status(posts.data.filter((p) => p.kind === "work"))}</div>
            </Link>
          </nav>
        </>
      )}

      {due.length > 0 && <div className="warn" style={{ marginBottom: 16 }}><b>올릴 시각이 된 글이 있어요.</b> {due.map((p) => `${p.title || title} · ${CHANNEL_LABEL[p.channel]} (${dayTimeText(p.planned_at!)})`).join(", ")}</div>}
      {hidden && <p className="warn" style={{ marginBottom: 16 }}><b>아직 비공개예요.</b> 링크를 누른 분은 {ep && work.is_published ? "회차 대신 작품 화면" : "스토리 목록"}으로 가요. 공개한 뒤에 올려 주세요.</p>}
      {demand?.data?.demand.status === "draft" && <p className="warn" style={{ marginBottom: 16 }}><b>소개 페이지를 아직 열지 않았어요.</b> 연 뒤에 올려 주세요.</p>}
      {ep?.access === "pass" && <p className="warn" style={{ marginBottom: 16 }}><b>이 회차는 잠겨 있어요.</b> 이용권이 없는 사람은 링크로 들어와도 본문 대신 잠긴 화면을 봐요. 처음 보는 사람에게 알릴 때는 무료 회차나 작품 소개를 나눠 주세요.</p>}
      {isPreviewSite() && <p className="warn" style={{ marginBottom: 16 }}><b>여기는 미리보기 사이트예요.</b> 링크도 미리보기 주소로 만들어져요. 채널에 실제로 올릴 글은 실제 사이트의 배포함에서 복사해 주세요.</p>}

      {(latest.length === 0 || missing.length > 0 || latest.some((p) => p.status === "ready")) && (
        <section className="card pad" style={{ marginBottom: 24 }}>
          {!src || (!count && !src.src.intro) ? (
            <p>실을 글이 아직 없어요. <Link href={demand ? `${MK}/demand?id=${demandId}` : `/admin/stories/${work.id}`} className="lk" style={{ minHeight: 0 }}>본문이나 소개를 먼저 올려 주세요</Link></p>
          ) : (
            <MkForm action={makePosts} hidden={source} className="f w jb" confirmText={latest.some((p) => p.status === "ready") ? { default: "아직 올리지 않은 판을 원본에서 다시 나눠요. 고친 글은 사라져요. 계속할까요?" } : undefined}>
              <div style={{ minWidth: 0, flex: "1 1 280px" }}>
                <h2 className="h3">{title} {ep ? `${ep.episode_no}화` : "소개"}{latest.length ? " 다시 나누기" : " 나누기"}</h2>
                <p className="sm" style={{ marginTop: 4 }}>원본의 문장과 순서는 그대로 두고 채널에 맞게 나누기만 해요.{ep?.access === "pass" && <b className="t"> 이 회차는 이용권이 있어야 볼 수 있어요. 여기 실은 부분은 누구나 읽어요.</b>}</p>
                <details>
                  <summary className="lk">원본 보기</summary>
                  <div className="orig">{src.src.paragraphs.map((p, i) => <p key={i} style={{ marginBottom: 12 }}><span className="k">{i + 1}</span> {p}</p>)}{!count && src.src.intro}</div>
                </details>
              </div>
              <div className="f ac w" style={{ gap: 12 }}>
                {count > 1 && <label className="f ac" style={{ gap: 8 }}><span className="sm">앞에서부터</span><input className="in" style={{ width: 84, minHeight: 44 }} name="upto" type="number" min={1} max={Math.min(60, count)} defaultValue={upto} aria-label="몇 문단까지 실을까요" /><span className="sm">문단 (모두 {count})</span></label>}
                <button className={latest.length ? "btng" : "btnp"}>{latest.length ? "다시 나누기" : "채널별로 나누기"}</button>
              </div>
            </MkForm>
          )}
        </section>
      )}

      <div className="mk-cards">
        {latest.map((p) => (
          <PostCard key={p.id} post={p} link={`${base}/go/${p.code}`} title={title} subtitle={subtitle} cover={cover} planned={isoToKstInput(p.planned_at)} views={(views.ok && views.data[p.id]) || null} source={source} icon={<ChannelIcon channel={p.channel} size={40} />} />
        ))}
      </div>
    </MkPage>
  );
}

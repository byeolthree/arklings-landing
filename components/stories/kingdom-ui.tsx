import Link from "next/link";
import type { Nation } from "@/lib/stories";
import type { Faction, KingdomData, PostView } from "@/lib/kingdom";
import { conditionHref, LEAD_LABEL, type CondDrop, type Conditions } from "@/lib/kingdom-conditions";
import { ago, AVATAR_BG, NATION_FILL, NATION_STYLE, ytThumb } from "@/components/stories/shared";
import { FlashParent } from "@/components/feedback";
import { PostActions } from "@/components/stories/post-actions";
import { kingdomMediaUrl, type ImageSize } from "@/lib/story-files";

export const natColor = (n: Nation | null) => NATION_STYLE[n?.lineage ?? "etc"] ?? NATION_STYLE.etc;

// 글의 #스토리 태그를 누르면 그 스토리 이야기를 모은 킹덤 검색 결과로 간다(시안)
export const workSearchHref = (workId: string) => `/kingdom/search?work=${workId}`;

export function NatChip({ n, small }: { n: Nation | null; small?: boolean }) {
  if (!n) return null;
  const c = natColor(n);
  return (
    <span className={small ? "kd-nat sm" : "kd-nat"} style={{ borderColor: c.c, color: c.t }}>
      {n.name}
    </span>
  );
}

export function Avatar({ n, cls = "kd-av" }: { n: Nation | null; cls?: string }) {
  const c = natColor(n);
  return <span className={cls} aria-hidden="true" style={{ borderColor: c.c, background: AVATAR_BG[n?.lineage ?? "etc"] }} />;
}

export function PostMedia({ p, ratio, size = "thumb" }: { p: PostView; ratio?: string; size?: ImageSize }) {
  const m = p.media[0];
  if (!m) return null;
  const yt = m.kind === "video" && m.youtube_id ? ytThumb(m.youtube_id) : null;
  const img = m.kind === "image" && m.file_path ? kingdomMediaUrl(m.file_path, size) : null;
  const more = p.media.length - 1;
  const inner = yt || img ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={(yt ?? img)!} alt={m.kind === "video" ? "영상 미리보기" : "올린 그림"} loading="lazy" />
  ) : (
    <span>{m.kind === "video" ? "영상" : "이미지"}</span>
  );
  const href = m.kind === "video" && m.youtube_id ? `https://www.youtube.com/watch?v=${m.youtube_id}` : img ? kingdomMediaUrl(m.file_path!, "full") : null;
  return (
    <div className="kd-media" style={ratio ? { aspectRatio: ratio } : undefined}>
      {href ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={m.kind === "video" ? "유튜브에서 영상 보기" : "큰 그림 보기"}>{inner}</a> : inner}
      {more > 0 && <em className="kd-more">+{more}</em>}
    </div>
  );
}

export function Tags({ p }: { p: PostView }) {
  return (
    <>
      {p.works.map((w) => (
        <Link key={w.id} href={workSearchHref(w.id)} className="kd-tag">
          #{w.title}
        </Link>
      ))}
    </>
  );
}

export function FeedPost({ p, viewerId, fresh }: { p: PostView; viewerId?: string | null; fresh?: boolean }) {
  return (
    <article className={`kd-post ${fresh ? "new" : ""}`}>
      {fresh && <FlashParent />}
      <Avatar n={p.nation} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="hd">
          <Link href={`/producers?u=${p.authorId}`}><b>{p.nickname || "이름 없음"}</b></Link>
          <NatChip n={p.nation} />
          <span>· {ago(p.created_at)}</span>
        </p>
        {p.body && <p className="bd">{p.body}</p>}
        <PostMedia p={p} size="full" />
        <div>
          <Tags p={p} />
        </div>
        <PostActions postId={p.id} liked={p.liked} likes={p.like_count} comments={p.comment_count} mine={Boolean(viewerId) && viewerId === p.authorId} loggedIn={Boolean(viewerId)} />
      </div>
    </article>
  );
}

export const PlusIcon = ({ s = 18 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
);
export const BackIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
);
export const WriteLink = () => <Link href="/kingdom/write" className="kd-btn"><PlusIcon />글쓰기</Link>;

// 이번 주 진영전 한 줄: 막대와 순위. 활동이 없으면 순위를 매기지 않는다
export const FactionLine = ({ f, label }: { f: Faction; label: string }) => (
  <div className="kd-line">
    <span>{label}</span>
    <span className="bar"><i style={{ width: `${f.ratio}%` }} /></span>
    <span>{f.rank ? `${f.rank}위` : "활동 없음"}</span>
  </div>
);

export type CondNames = Pick<KingdomData, "nations" | "filterWorks">;
// 고른 조건 하나하나(누르면 그 조건만 빠진다). 색은 시안대로 나라 색, 작품은 청록, 나머지는 본문색
export function CondChips({ c, names, base, skipQ }: { c: Conditions; names: CondNames; base: string; skipQ?: boolean }) {
  const chip = (key: string, label: string, drop: CondDrop, color = "#574a50") => (
    <Link key={key} href={conditionHref(base, c, drop)} className="kd-x" style={{ background: color }} aria-label={`${label} 빼기`}>
      {label}
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </Link>
  );
  return (
    <>
      {c.q && !skipQ && chip("q", `「${c.q}」`, { q: true })}
      {c.lead && chip("lead", LEAD_LABEL[c.lead], { lead: true })}
      {c.genres.map((g) => chip(`g${g}`, g, { genre: g }))}
      {c.nations.map((id) => {
        const n = names.nations.find((x) => x.id === id) ?? null;
        return chip(`n${id}`, n?.name ?? String(id), { nation: id }, n?.lineage === "baekje" ? "#9a6a12" : natColor(n).c);
      })}
      {c.eras.map((e) => chip(`e${e}`, e, { era: e }))}
      {c.works.map((w) => chip(`w${w}`, `#${names.filterWorks.find((x) => x.id === w)?.title ?? "작품"}`, { work: w }, "#1f5a66"))}
    </>
  );
}

export const thumbFill = (i: number) => NATION_FILL[i % NATION_FILL.length];

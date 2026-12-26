import Link from "next/link";
import type { Nation } from "@/lib/stories";
import type { PostView } from "@/lib/kingdom";
import { ago, NATION_FILL, NATION_STYLE, ytThumb } from "@/components/stories/shared";
import { FlashParent } from "@/components/feedback";
import { PostActions } from "@/components/stories/post-actions";
import { kingdomMediaUrl } from "@/lib/story-files";

export const natColor = (n: Nation | null) => NATION_STYLE[n?.lineage ?? "etc"] ?? NATION_STYLE.etc;
const AVATAR_BG: Record<string, string> = { silla: "#f5ecf0", goguryeo: "#e3edef", baekje: "#fbf1de", etc: "#efe9ec" };

export function NatChip({ n }: { n: Nation | null }) {
  if (!n) return null;
  const c = natColor(n);
  return (
    <span className="kd-nat" style={{ borderColor: c.c, color: c.t }}>
      {n.name}
    </span>
  );
}

export function Avatar({ n, cls = "kd-av" }: { n: Nation | null; cls?: string }) {
  const c = natColor(n);
  return <span className={cls} aria-hidden="true" style={{ borderColor: c.c, background: AVATAR_BG[n?.lineage ?? "etc"] }} />;
}

export function PostMedia({ p, ratio }: { p: PostView; ratio?: string }) {
  const m = p.media[0];
  if (!m) return null;
  const yt = m.kind === "video" && m.youtube_id ? ytThumb(m.youtube_id) : null;
  const img = m.kind === "image" && m.file_path ? kingdomMediaUrl(m.file_path, "thumb") : null;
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
        <Link key={w.id} href={`/stories/${w.id}`} className="kd-tag">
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
          <b>{p.nickname || "이름 없음"}</b>
          <NatChip n={p.nation} />
          <span>· {ago(p.created_at)}</span>
        </p>
        {p.body && <p className="bd">{p.body}</p>}
        <PostMedia p={p} />
        <div style={{ marginTop: 4 }}>
          <Tags p={p} />
        </div>
        <PostActions postId={p.id} liked={p.liked} likes={p.like_count} comments={p.comment_count} mine={Boolean(viewerId) && viewerId === p.authorId} loggedIn={Boolean(viewerId)} />
      </div>
    </article>
  );
}

export const thumbFill = (i: number) => NATION_FILL[i % NATION_FILL.length];

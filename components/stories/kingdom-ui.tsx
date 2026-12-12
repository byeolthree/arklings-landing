import Link from "next/link";
import type { Nation } from "@/lib/stories";
import type { PostView } from "@/lib/kingdom";
import { ago, NATION_FILL, NATION_STYLE, ytThumb } from "@/components/stories/shared";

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
  return (
    <div className="kd-media" role="img" aria-label={m.kind === "video" ? "영상" : "이미지"} style={ratio ? { aspectRatio: ratio } : undefined}>
      {yt ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={yt} alt="" loading="lazy" />
      ) : (
        <span>{m.kind === "video" ? "영상" : "이미지"}</span>
      )}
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

export function FeedPost({ p }: { p: PostView }) {
  return (
    <article className="kd-post">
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
        <div className="kd-meta">
          <span>좋아요 {p.like_count}</span>
          <span>댓글 {p.comment_count}</span>
        </div>
      </div>
    </article>
  );
}

export const thumbFill = (i: number) => NATION_FILL[i % NATION_FILL.length];

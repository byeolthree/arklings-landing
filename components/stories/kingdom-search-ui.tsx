import Link from "next/link";
import type { PostView } from "@/lib/kingdom";
import type { ProducerHit, StoryHit } from "@/lib/kingdom-search";
import { isLongText, splitHighlight } from "@/lib/kingdom-search-rules";
import { storyCoverUrl } from "@/lib/story-files";
import { Avatar, NatChip, PostMedia, thumbFill } from "@/components/stories/kingdom-ui";
import { ago, ytThumb } from "@/components/stories/shared";

// 킹덤 검색 결과 화면의 카드들(시안 Kingdom_search.dc.html). 모두 읽기 전용이다.

export function Hl({ text, q }: { text: string; q: string }) {
  return (
    <>
      {splitHighlight(text, q).map((s, i) => (s.hit ? <mark key={i} className="ks-mark">{s.t}</mark> : <span key={i}>{s.t}</span>))}
    </>
  );
}

export function StoryCard({ s, i }: { s: StoryHit; i: number }) {
  const bg = s.cover_path ? `${thumbFill(i)} url(${storyCoverUrl(s.cover_path, "thumb")}) center/cover` : s.teaser_youtube_id ? `${thumbFill(i)} url(${ytThumb(s.teaser_youtube_id)}) center/cover` : thumbFill(i);
  return (
    <Link href={`/stories/${s.id}`} className="ks-story">
      <span className="th" aria-hidden="true" style={{ background: bg }} />
      <span className="tx">
        <b className="serif">{s.title}</b>
        <span>킹덤 글 {s.postCount}개</span>
      </span>
    </Link>
  );
}

export function ProducerCard({ p }: { p: ProducerHit }) {
  return (
    <Link href={`/producers?u=${p.userId}`} className="ks-prod">
      <Avatar n={p.nation} cls="ks-av ks-av44" />
      <span className="tx">
        <b>{p.nickname}</b>
        <NatChip n={p.nation} />
      </span>
    </Link>
  );
}

// 글 카드. 긴 글은 네 줄까지만 보이고 「더 보기」를 누르면 펼쳐진다(체크 칸 방식이라 스크립트가 필요 없다).
export function SearchPostCard({ p, q }: { p: PostView; q: string }) {
  const long = isLongText(p.body);
  return (
    <article className="ks-post">
      <div className="hd">
        <Avatar n={p.nation} cls="ks-av" />
        <Link href={`/producers?u=${p.authorId}`}><b>{p.nickname || "이름 없음"}</b></Link>
        <NatChip n={p.nation} />
        <span className="t">{ago(p.created_at)}</span>
      </div>
      <PostMedia p={p} ratio="4/3" />
      {p.body && (
        <div className="bdw">
          {long && <input type="checkbox" id={`more-${p.id}`} className="ks-chk" aria-label="글 펼치기" />}
          <p className={long ? "bd clamp" : "bd"}><Hl text={p.body} q={q} /></p>
          {long && <label htmlFor={`more-${p.id}`} className="more">더 보기</label>}
        </div>
      )}
      {p.works.length > 0 && (
        <div>
          {p.works.map((w) => (
            <Link key={w.id} href={`/stories/${w.id}`} className="tag">#{w.title}</Link>
          ))}
        </div>
      )}
      <div className="ft">
        <span>좋아요 {p.like_count}</span>
        <span>댓글 {p.comment_count}</span>
      </div>
    </article>
  );
}

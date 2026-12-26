import Link from "next/link";
import type { PostView } from "@/lib/kingdom";
import { hasCond, type Conditions } from "@/lib/kingdom-conditions";
import type { ProducerHit, SearchData, StoryHit, Suggest } from "@/lib/kingdom-search";
import { isLongText, splitHighlight } from "@/lib/kingdom-search-rules";
import { storyCoverUrl } from "@/lib/story-files";
import { Avatar, BackIcon, CondChips, natColor, NatChip, PlusIcon, PostMedia, thumbFill, workSearchHref } from "@/components/stories/kingdom-ui";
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
        <NatChip n={p.nation} small />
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
        <NatChip n={p.nation} small />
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
            <Link key={w.id} href={workSearchHref(w.id)} className="tag">#{w.title}</Link>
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

// 결과가 하나도 없을 때의 화면(시안 Kingdom_empty.dc.html). 조회수는 세지 않으므로 「많이 본 글」 대신 좋아요와 댓글이 많은 글을 보인다.
export function SearchEmpty({ hero, find, c, d, s }: { hero: React.ReactNode; find: React.ReactNode; c: Conditions; d: SearchData; s: Suggest }) {
  const cond = hasCond(c);
  return (
    <div className="kd">
      {hero}
      {find}
      <main className="ks-main">
        <div className="ks-head">
          <Link href="/kingdom" aria-label="킹덤 전체로" className="back"><BackIcon /></Link>
          <h2>{c.q ? `「${c.q}」 결과` : cond ? "고른 조건 결과" : "전체 글"}</h2>
          <span className="n">0건</span>
          <span className="chips"><CondChips c={c} names={d} base="/kingdom/search" skipQ /></span>
        </div>
        <div className="ke-top">
          <section className="ke-dark">
            <span className="k">아직 아무도 꺼내지 않은 이야기</span>
            <h3>{cond ? "고른 조건에 맞는 글이 아직 없어요." : "아직 올라온 글이 없어요."}<br />첫 글을 남겨 보세요.</h3>
            {cond && <p>처음 남긴 글은 이 조건으로 찾는 사람에게 가장 먼저 보입니다.</p>}
            <div className="acts">
              <Link href="/kingdom/write" className="w"><PlusIcon />첫 글 쓰기</Link>
              {cond && <Link href="/kingdom" className="x">조건 지우기</Link>}
            </div>
          </section>
          {(s.stories.length > 0 || s.nations.length > 0) && (
            <section className="ke-try">
              <h3>이렇게 찾아볼 수도 있어요</h3>
              {s.stories.length > 0 && <span>스토리로 찾기</span>}
              {s.stories.length > 0 && <div>{s.stories.map((w) => <Link key={w.id} href={workSearchHref(w.id)} style={{ borderColor: "#1f5a66", color: "#1f5a66" }}>#{w.title}</Link>)}</div>}
              {s.nations.length > 0 && <span>글이 많은 나라</span>}
              {s.nations.length > 0 && <div>{s.nations.map((n) => <Link key={n.id} href={`/kingdom/search?nation=${n.id}`} style={{ borderColor: natColor(n).c, color: natColor(n).t }}>{n.name}</Link>)}</div>}
            </section>
          )}
        </div>
        {s.posts.length > 0 && (
          <section>
            <div className="ks-h3"><h3>지금 킹덤에서 반응이 많은 글</h3><Link href="/kingdom" className="allk">킹덤 전체 보기</Link></div>
            <div className="ks-cols">{s.posts.map((p) => <SearchPostCard key={p.id} p={p} q="" />)}</div>
          </section>
        )}
      </main>
    </div>
  );
}

import Link from "next/link";
import type { LinkItem } from "@/lib/marketing/load";
import { demandImageUrl, storyCoverUrl } from "@/lib/story-files";

// 창작자의 프로필 링크 페이지 알맹이. 독자 화면(/links/<끝 글자>)과 「프로필 링크」의 휴대폰 미리보기가 함께 쓴다
export function LinkPageBody({ name, items, preview = false }: { name: string; items: LinkItem[]; preview?: boolean }) {
  // 같은 회차를 여러 채널에 올렸으면 가장 최근 것 하나만 보인다
  const seen = new Set<string>();
  const list = items.filter((x) => {
    const k = `${x.kind}:${x.title}:${x.episode_no ?? ""}`;
    return !seen.has(k) && seen.add(k);
  }).slice(0, 24);
  const face = list.find((x) => x.cover_path)?.cover_path;
  const H = preview ? "h2" : "h1";
  return (
    <div className="lp">
      <div style={{ textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {face && <img className="lp-face" src={storyCoverUrl(face, "thumb")} alt="" />}
        <H>{name || "아클링스 창작자"}</H>
        <p>{list.length ? "보던 게시물을 누르면 바로 이어져요" : "아직 올린 이야기가 없어요"}</p>
      </div>
      {list.length > 0 && (
        <div className="links-grid">
          {list.map((x) => {
            const img = x.cover_path ? storyCoverUrl(x.cover_path, "full") : x.image_path ? demandImageUrl(x.image_path) : null;
            const inner = (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img && <img src={img} alt="" loading="lazy" />}
                <div><b className="serif">{x.kind === "episode" ? x.episode_title || x.title : x.title}</b><span className="xs">{x.kind === "demand" ? "작품 소개 보기" : x.kind === "work" ? "작품 소개" : `${x.title} ${x.episode_no}화`}</span></div>
              </>
            );
            // 추적 링크는 미리 불러오면 방문으로 잘못 세므로 Link가 아니라 a로 건다
            return preview ? <span key={x.code}>{inner}</span> : <a key={x.code} href={`/go/${x.code}`}>{inner}</a>;
          })}
        </div>
      )}
      {preview ? <span className="btng">작품 모두 보기</span> : <Link href="/stories" className="btng">작품 모두 보기</Link>}
    </div>
  );
}

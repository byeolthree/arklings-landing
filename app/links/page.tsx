import type { Metadata } from "next";
import Link from "next/link";
import "@/components/marketing/marketing.css";
import { isChannel, type Channel } from "@/lib/marketing/types";
import { homeBannerUrl, storyCoverUrl } from "@/lib/story-files";
import { createAuthClient } from "@/lib/supabase/server";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "보던 이야기 이어 보기", description: "보던 게시물을 누르면 바로 이어져요." };
export const dynamic = "force-dynamic";
type Item = { code: string; channel: Channel; kind: "episode" | "work" | "demand"; title: string; episode_no: number | null; episode_title: string | null; cover_path: string | null; image_path: string | null };

// 인스타그램·유튜브 프로필에 걸어 두는 페이지. 올린 게시물이 최근 것부터 보이고, 누르면 그 게시물의 추적 링크로 간다.
// ?c=instagram 처럼 채널을 적으면 그 채널에 올린 것만 보인다(어느 채널에서 왔는지 세려면 채널마다 다른 주소를 건다).
export default async function LinksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const c = one((await searchParams).c);
  let items: Item[] = [];
  try {
    const r = await (await createAuthClient()).rpc("mkt_public_links", { p_channel: isChannel(c) ? c : null });
    items = (r.data ?? []) as Item[];
  } catch {
    // 못 읽으면 아래의 「작품 모두 보기」만 보인다
  }
  // 같은 회차를 여러 채널에 올렸으면 가장 최근 것 하나만 보인다
  const seen = new Set<string>();
  const list = items.filter((x) => {
    const k = `${x.kind}:${x.title}:${x.episode_no ?? ""}`;
    return !seen.has(k) && seen.add(k);
  }).slice(0, 24);
  return (
    <div className="mk soon" style={{ gap: 22 }}>
      <div style={{ textAlign: "center" }}><h1 style={{ fontSize: 24 }}>아클링스</h1><p style={{ marginTop: 6, fontSize: 15 }}>{list.length ? "보던 게시물을 누르면 바로 이어져요" : "아직 올린 이야기가 없어요"}</p></div>
      {list.length > 0 && (
        <div className="links-grid">
          {list.map((x) => {
            const img = x.cover_path ? storyCoverUrl(x.cover_path, "full") : x.image_path ? homeBannerUrl(x.image_path) : null;
            return (
              // 추적 링크는 미리 불러오면 방문으로 잘못 세므로 Link가 아니라 a로 건다
              <a key={x.code} href={`/go/${x.code}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img && <img src={img} alt="" loading="lazy" />}
                <div><b className="serif">{x.title}{x.episode_no ? ` ${x.episode_no}화` : ""}</b><span className="xs">{x.kind === "demand" ? "소개 보기" : x.kind === "work" ? "작품 보기" : "이어서 보기"}</span></div>
              </a>
            );
          })}
        </div>
      )}
      <Link href="/stories" className="btng">작품 모두 보기</Link>
    </div>
  );
}

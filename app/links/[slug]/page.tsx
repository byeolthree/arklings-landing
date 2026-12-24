import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/components/marketing/marketing.css";
import { LinkPageBody } from "@/components/studio/link-page";
import { loadLinkItems } from "@/lib/marketing/load";
import { isChannel } from "@/lib/marketing/types";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "보던 이야기 이어 보기", description: "보던 게시물을 누르면 바로 이어져요." };
export const dynamic = "force-dynamic";

// 창작자가 채널 프로필에 걸어 두는 페이지. 그 창작자가 올린 게시물이 최근 것부터 보이고, 누르면 그 게시물의 추적 링크로 간다.
// ?c=instagram 처럼 채널을 적으면 그 채널에 올린 것만 보인다(어느 채널에서 왔는지 세려면 채널마다 다른 주소를 건다).
export default async function LinksPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { slug } = await params;
  const c = one((await searchParams).c);
  const r = await loadLinkItems(slug, isChannel(c) ? c : null);
  if (r.ok && !r.data) notFound();
  return <div className="mk soon"><LinkPageBody name={r.ok ? r.data!.name : ""} items={r.ok ? r.data!.items : []} /></div>;
}

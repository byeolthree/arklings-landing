import type { Metadata } from "next";
import Link from "next/link";
import { KingdomWrite } from "@/components/stories/kingdom-write";
import { BackIcon } from "@/components/stories/kingdom-ui";
import { LoadError } from "@/components/stories/shared";
import { requireUser } from "@/lib/auth";
import { loadMyWriterCard } from "@/lib/kingdom";
import { createAuthClient } from "@/lib/supabase/server";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "킹덤 글쓰기" };
export const dynamic = "force-dynamic";

export default async function KingdomWritePage() {
  const user = await requireUser("/kingdom/write");
  const sb = await createAuthClient();
  const [card, works] = await Promise.all([
    loadMyWriterCard(user.id),
    sb.from("story_works").select("id, title").eq("is_published", true).order("title").limit(60),
  ]);
  const ready = card.ok && card.data !== null && !works.error;
  return (
    <div className="kd">
      <section className="kd-hero">
        <h1>킹덤</h1>
        <p>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="kw-main">
        <Link href="/kingdom" className="kw-back"><BackIcon />킹덤</Link>
        {!ready && <div className="kw-top"><h1>글쓰기</h1></div>}
        {!card.ok ? (
          <LoadError message={card.message} />
        ) : !card.data ? (
          <div className="kw-card kw-guide">
            <b>먼저 프로듀서 프로필을 만들어 주세요</b>
            <span style={{ fontSize: 13 }}>닉네임과 소속 나라를 정하면 글을 올릴 수 있어요.</span>
            <Link href="/producers/edit" className="kd-btnp">프로필 만들기</Link>
          </div>
        ) : works.error ? (
          <div className="kw-card kw-guide"><b>스토리 목록을 불러오지 못했어요</b><span style={{ fontSize: 13 }}>잠시 뒤 다시 열어 주세요.</span></div>
        ) : (
          <KingdomWrite works={(works.data ?? []) as { id: string; title: string }[]} me={card.data} />
        )}
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { KingdomWrite } from "@/components/stories/kingdom-write";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "킹덤 글쓰기" };
export const dynamic = "force-dynamic";

export default async function KingdomWritePage() {
  const user = await requireUser("/kingdom/write");
  const sb = await createAuthClient();
  const [prof, works] = await Promise.all([
    sb.from("producer_profiles").select("nickname, nation_id").eq("user_id", user.id).limit(1),
    sb.from("story_works").select("id, title").eq("is_published", true).order("title").limit(60),
  ]);
  const me = (prof.data?.[0] as { nickname: string; nation_id: number } | undefined) ?? null;
  let natName = "";
  if (me) {
    const n = await sb.from("nations").select("name").eq("id", me.nation_id).limit(1);
    natName = (n.data?.[0] as { name: string } | undefined)?.name ?? "";
  }
  return (
    <div className="kd">
      <section className="kd-hero">
        <h1>킹덤</h1>
        <p>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="kw-main">
        <div className="kw-top">
          <div>
            <Link href="/kingdom" className="back">← 킹덤</Link>
            <h1>글쓰기</h1>
          </div>
        </div>
        {!me ? (
          <div className="kw-card kw-guide">
            <b>먼저 프로듀서 프로필을 만들어 주세요</b>
            <span style={{ fontSize: 13 }}>닉네임과 소속 나라를 정하면 글을 올릴 수 있어요.</span>
            <Link href="/producers/edit" className="kd-btnp">프로필 만들기</Link>
          </div>
        ) : works.error ? (
          <div className="kw-card kw-guide"><b>스토리 목록을 불러오지 못했어요</b><span style={{ fontSize: 13 }}>잠시 뒤 다시 열어 주세요.</span></div>
        ) : (
          <KingdomWrite works={(works.data ?? []) as { id: string; title: string }[]} nickname={me.nickname} natName={natName} />
        )}
      </main>
    </div>
  );
}

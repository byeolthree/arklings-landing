import type { Metadata } from "next";
import Link from "next/link";
import { ProducerEdit } from "@/components/stories/producer-edit";
import { LoadError } from "@/components/stories/shared";
import { natColor } from "@/components/stories/kingdom-ui";
import { requireUser } from "@/lib/auth";
import { listNations } from "@/lib/stories";
import { createAuthClient } from "@/lib/supabase/server";
import "@/components/stories/kingdom.css";

export const metadata: Metadata = { title: "프로듀서 프로필 꾸미기" };
export const dynamic = "force-dynamic";

export default async function ProducerEditPage() {
  const user = await requireUser("/producers/edit");
  const nat = await listNations();
  const sb = await createAuthClient();
  const prof = await sb.from("producer_profiles").select("nickname, nation_id").eq("user_id", user.id).limit(1);
  const me = (prof.data?.[0] as { nickname: string; nation_id: number } | undefined) ?? null;
  return (
    <div className="kd">
      <section className="kd-hero">
        <h1>킹덤</h1>
        <p>당신의 킹덤을 아클링스 위에 펼치세요!</p>
      </section>
      <main className="kw-main">
        <div className="kw-top">
          <div>
            <Link href="/producers" className="back">← 내 프로듀서 화면</Link>
            <h1>{me ? "프로듀서 프로필 꾸미기" : "프로듀서 프로필 만들기"}</h1>
          </div>
        </div>
        {!nat.ok ? (
          <LoadError message={nat.message} />
        ) : (
          <ProducerEdit
            nations={nat.data.map((n) => ({ id: n.id, name: n.name, c: natColor(n).c, t: natColor(n).t }))}
            nickname={me?.nickname ?? ""}
            nationId={me?.nation_id ?? null}
            isNew={!me}
          />
        )}
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ProducerEdit } from "@/components/stories/producer-edit";
import { AVATAR_BG, LoadError } from "@/components/stories/shared";
import { BackIcon, natColor } from "@/components/stories/kingdom-ui";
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
        <Link href="/producers" className="kw-back"><BackIcon />내 프로듀서 화면</Link>
        {!nat.ok ? (
          <LoadError message={nat.message} />
        ) : (
          <ProducerEdit
            nations={nat.data.map((n) => ({ id: n.id, name: n.name, c: natColor(n).c, t: natColor(n).t, bg: AVATAR_BG[n.lineage] ?? AVATAR_BG.etc }))}
            nickname={me?.nickname ?? ""}
            nationId={me?.nation_id ?? null}
            isNew={!me}
          />
        )}
      </main>
    </div>
  );
}

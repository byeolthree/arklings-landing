import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { Answer, Interest, Preview, Signup, TrackSoon } from "@/components/marketing/soon-parts";
import "@/components/marketing/marketing.css";
import { dayText } from "@/lib/marketing/numbers";
import { ANON_COOKIE, anonFrom } from "@/lib/marketing/visit";
import { sharePreview } from "@/lib/share-preview";
import { isUuid } from "@/lib/stories";
import { homeBannerUrl } from "@/lib/story-files";
import { createAuthClient } from "@/lib/supabase/server";
import { one } from "@/lib/utils";

export const dynamic = "force-dynamic";
type Soon = { id: string; title: string; preview: string; question: string; starts_on: string | null; status: "draft" | "open" | "closed"; intro: string; image_path: string | null; work_id: string | null; interested: boolean; answered: boolean };
type Params = Promise<{ id: string }>;

const read = cache(async (id: string): Promise<Soon | null> => {
  if (!isUuid(id)) return null;
  const anon = anonFrom((await cookies()).get(ANON_COOKIE)?.value);
  const r = await (await createAuthClient()).rpc("mkt_public_demand", { p_id: id, p_anon: anon });
  return r.error ? null : (r.data as Soon | null);
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const d = await read((await params).id);
  return d ? { ...sharePreview(d.title, d.intro, null, d.image_path), ...(d.status === "open" ? {} : { robots: { index: false } }) } : { title: "작품 소개" };
}

// 시작 전 작품을 소개하고 반응을 받는 페이지. 작품이 공개되면 같은 주소로 온 사람을 작품으로 보낸다.
export default async function SoonPage({ params, searchParams }: { params: Params; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const d = await read((await params).id);
  if (!d) notFound();
  if (d.work_id) redirect(`/stories/${d.work_id}`);
  const done = one((await searchParams).done) === "1";
  const open = d.status === "open";
  return (
    <>
      {open && <TrackSoon id={d.id} />}
      <section className="soon-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.image_path && <img src={homeBannerUrl(d.image_path)} alt="" />}
        <div>
          <h1 className="serif" style={{ fontFamily: "var(--font-noto-serif), serif", fontWeight: 700, margin: 0 }}>{d.title}</h1>
          {d.starts_on && <p style={{ margin: "10px 0 0" }}>{dayText(`${d.starts_on}T00:00:00+09:00`)} 시작 예정</p>}
        </div>
      </section>
      <div className="mk soon">
        {done && <p role="status" className="note" style={{ borderColor: "var(--teal)", color: "var(--teal)", fontWeight: 700, textAlign: "center" }}>신청이 끝났어요. 시작하면 알려 드릴게요.</p>}
        {d.status === "draft" && <p className="warn">운영자에게만 보이는 미리보기예요. 아직 열지 않았어요.</p>}
        {d.status === "closed" && <p className="note" style={{ textAlign: "center" }}>지금은 신청을 받지 않아요. 이미 신청한 분께는 시작하면 알려 드려요.</p>}
        <p className="intro">{d.intro}</p>
        <Interest id={d.id} on={d.interested} open={open} />
        {d.preview && <Preview id={d.id} text={d.preview} />}
        {open && !done && <Signup id={d.id} />}
        {open && d.question && <Answer id={d.id} question={d.question} answered={d.answered} />}
      </div>
    </>
  );
}

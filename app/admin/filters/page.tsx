import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";
import { dbError } from "@/lib/admin/gate";
import { LiveRows } from "@/components/admin/controls";
import { NationAdd, NationLine, TaxAdd, TaxLine, type NationRow, type TaxRow } from "@/components/admin/filters-forms";
import { card, Notice, Page, PageHead } from "@/components/admin/ui";

export const metadata: Metadata = { title: "운영자 · 필터 항목 관리", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// A8 필터 항목 관리: 장르·시대(taxonomy_items)와 나라(nations). 스토리 필터와 킹덤 필터가 같은 목록을 읽는다.
export default async function AdminFiltersPage() {
  await requireUser("/admin/filters");
  if (!(await isAdminUser())) notFound();
  const sb = await createAuthClient();
  const [tax, nat, works, links] = await Promise.all([
    sb.from("taxonomy_items").select("id, kind, name, sort_order, is_active").order("sort_order").order("id"),
    sb.from("nations").select("id, code, name, lineage, sort_order, is_active, tag_color").order("sort_order").order("id"),
    sb.from("story_works").select("genres, era").limit(2000),
    sb.from("story_work_nations").select("nation_id").limit(5000),
  ]);
  const err = tax.error ?? nat.error ?? works.error ?? links.error;
  if (err) {
    return <Page><PageHead title="운영자 · 필터 항목 관리" /><Notice tone="error">{dbError(err.message)}</Notice></Page>;
  }
  const wl = (works.data ?? []) as { genres: string[] | null; era: string | null }[];
  const taxRows: TaxRow[] = ((tax.data ?? []) as Omit<TaxRow, "used">[]).map((t) => ({
    ...t,
    used: t.kind === "genre" ? wl.filter((w) => (w.genres ?? []).includes(t.name)).length : wl.filter((w) => w.era === t.name).length,
  }));
  const nationUse = new Map<number, number>();
  ((links.data ?? []) as { nation_id: number }[]).forEach((l) => nationUse.set(l.nation_id, (nationUse.get(l.nation_id) ?? 0) + 1));
  const nations: NationRow[] = ((nat.data ?? []) as Omit<NationRow, "used">[]).map((n) => ({ ...n, used: nationUse.get(n.id) ?? 0 }));
  const genres = taxRows.filter((t) => t.kind === "genre");
  const eras = taxRows.filter((t) => t.kind === "era");

  return (
    <Page>
      <PageHead title="운영자 · 필터 항목 관리" desc="앱 필터와 작품 태그에 쓰이는 장르·나라·시대를 정합니다." />
      <Notice>이름을 바꾸면 쓰인 작품의 장르·시대도 함께 바뀝니다. 지우려면 먼저 「숨기기」를 눌러야 하고, 작품이 쓰는 항목은 지울 수 없습니다. 퀸 앤 프린세스 / 킹 앤 프린스는 작품 화면의 「주인공」 칸으로 거릅니다.</Notice>

      <section className={card} aria-labelledby="g-h">
        <h2 id="g-h" className="text-[16px] font-bold text-title">장르 ({genres.filter((g) => g.is_active).length}개 켜짐 · 권장 13개)</h2>
        <div className="mt-3"><TaxAdd kind="genre" noun="장르" /></div>
        {genres.length === 0 && <p className="mt-4 text-[13px]">아직 장르가 없어요. 위에서 하나씩 더해 주세요.</p>}<LiveRows className="mt-3" gone="장르를 지웠어요" added="지금부터 필터에 보여요" rows={genres.map((r) => ({ id: String(r.id), name: r.name, node: <TaxLine r={r} /> }))} />
      </section>

      <section className={card} aria-labelledby="n-h">
        <h2 id="n-h" className="text-[16px] font-bold text-title">나라 ({nations.filter((n) => n.is_active).length}개 켜짐)</h2>
        <div className="mt-3"><NationAdd /></div>
        {nations.length === 0 && <p className="mt-4 text-[13px]">나라가 없어요.</p>}<LiveRows className="mt-3" gone="나라를 지웠어요" added="지금부터 필터에 보여요" rows={nations.map((r) => ({ id: String(r.id), name: r.name, node: <NationLine r={r} /> }))} />
      </section>

      <section className={card} aria-labelledby="e-h">
        <h2 id="e-h" className="text-[16px] font-bold text-title">시대 ({eras.filter((g) => g.is_active).length}개 켜짐 · 권장 6개)</h2>
        <div className="mt-3"><TaxAdd kind="era" noun="시대" /></div>
        {eras.length === 0 && <p className="mt-4 text-[13px]">아직 시대가 없어요. 위에서 하나씩 더해 주세요.</p>}<LiveRows className="mt-3" gone="시대를 지웠어요" added="지금부터 필터에 보여요" rows={eras.map((r) => ({ id: String(r.id), name: r.name, node: <TaxLine r={r} /> }))} />
      </section>
    </Page>
  );
}

"use client";

import { addNation, addTaxonomy, deleteNation, deleteTaxonomy, saveNation, saveTaxonomy, setNationActive, setTaxonomyActive } from "@/app/actions/admin-filters";
import { ActionButton, AdminForm } from "./controls";
import { input, label } from "./ui";

export type TaxRow = { id: number; kind: "genre" | "era"; name: string; sort_order: number; is_active: boolean; used: number };
export type NationRow = { id: number; code: string; name: string; lineage: string; sort_order: number; is_active: boolean; tag_color: string | null; used: number };
const LINEAGE_LABEL: Record<string, string> = { silla: "신라", goguryeo: "고구려", baekje: "백제", etc: "기타" };

export function TaxAdd({ kind, noun }: { kind: "genre" | "era"; noun: string }) {
  return (
    <AdminForm action={addTaxonomy} submit={`${noun} 더하기`} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="kind" value={kind} />
      <div className="min-w-[160px] flex-1">
        <label className={label} htmlFor={`add-${kind}`}>새 {noun} 이름 (1~20자)</label>
        <input id={`add-${kind}`} name="name" className={input} maxLength={20} required />
      </div>
    </AdminForm>
  );
}

export function TaxLine({ r }: { r: TaxRow }) {
  return (
    <li className="flex flex-wrap items-end gap-3 border-t border-[#e8dfe3] py-3">
      <AdminForm action={saveTaxonomy} submit="저장" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="id" value={r.id} />
        <div className="w-44"><label className={label} htmlFor={`t-${r.id}`}>이름{r.is_active ? "" : " (숨김)"}</label><input id={`t-${r.id}`} name="name" defaultValue={r.name} maxLength={20} className={input} /></div>
        <div className="w-20"><label className={label} htmlFor={`o-${r.id}`}>순서</label><input id={`o-${r.id}`} name="sort_order" type="number" min={0} max={9999} defaultValue={r.sort_order} className={input} /></div>
      </AdminForm>
      <span className="pb-3 text-[12px]">쓰는 작품 {r.used}개</span>
      <div className="flex gap-2 pb-1.5">
        <ActionButton action={setTaxonomyActive} hidden={{ id: String(r.id), active: r.is_active ? "0" : "1" }} label={r.is_active ? "숨기기" : "다시 켜기"} />
        <ActionButton action={deleteTaxonomy} hidden={{ id: String(r.id) }} label="삭제" danger disabled={r.is_active} title={r.is_active ? "먼저 숨겨야 지울 수 있어요" : undefined} confirmText={`「${r.name}」을(를) 지울까요? 되돌릴 수 없어요.`} />
      </div>
    </li>
  );
}

const LineageSelect = ({ id, value }: { id: string; value?: string }) => (
  <div className="w-28">
    <label className={label} htmlFor={id}>계열</label>
    <select id={id} name="lineage" defaultValue={value ?? "etc"} className={input}>
      {Object.entries(LINEAGE_LABEL).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  </div>
);

export function NationAdd() {
  return (
    <AdminForm action={addNation} submit="나라 더하기" className="flex flex-wrap items-end gap-3">
      <div className="w-32"><label className={label} htmlFor="n-code">코드(영문)</label><input id="n-code" name="code" className={input} placeholder="sipje" required /></div>
      <div className="w-36"><label className={label} htmlFor="n-name">이름</label><input id="n-name" name="name" maxLength={20} className={input} required /></div>
      <LineageSelect id="n-lin" />
      <div className="w-28"><label className={label} htmlFor="n-col">태그 색</label><input id="n-col" name="tag_color" placeholder="#A61E5C" className={input} /></div>
      <div className="w-20"><label className={label} htmlFor="n-ord">순서</label><input id="n-ord" name="sort_order" type="number" min={0} max={9999} defaultValue={0} className={input} /></div>
    </AdminForm>
  );
}

export function NationLine({ r }: { r: NationRow }) {
  return (
    <li className="flex flex-wrap items-end gap-3 border-t border-[#e8dfe3] py-3">
      <AdminForm action={saveNation} submit="저장" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="id" value={r.id} />
        <div className="w-36"><label className={label} htmlFor={`nn-${r.id}`}>이름{r.is_active ? "" : " (숨김)"}</label><input id={`nn-${r.id}`} name="name" defaultValue={r.name} maxLength={20} className={input} /></div>
        <LineageSelect id={`nl-${r.id}`} value={r.lineage} />
        <div className="w-28"><label className={label} htmlFor={`nc-${r.id}`}>태그 색</label><input id={`nc-${r.id}`} name="tag_color" defaultValue={r.tag_color ?? ""} placeholder="#A61E5C" className={input} /></div>
        <div className="w-20"><label className={label} htmlFor={`no-${r.id}`}>순서</label><input id={`no-${r.id}`} name="sort_order" type="number" min={0} max={9999} defaultValue={r.sort_order} className={input} /></div>
      </AdminForm>
      <span aria-hidden className="mb-3 h-5 w-5 rounded-full border border-[#e8dfe3]" style={{ background: r.tag_color ?? "transparent" }} />
      <span className="pb-3 text-[12px]">코드 {r.code} · 쓰는 작품 {r.used}개</span>
      <div className="flex gap-2 pb-1.5">
        <ActionButton action={setNationActive} hidden={{ id: String(r.id), active: r.is_active ? "0" : "1" }} label={r.is_active ? "숨기기" : "다시 켜기"} />
        <ActionButton action={deleteNation} hidden={{ id: String(r.id) }} label="삭제" danger disabled={r.is_active} title={r.is_active ? "먼저 숨겨야 지울 수 있어요" : undefined} confirmText={`나라 「${r.name}」을(를) 지울까요? 쓰이는 곳이 있으면 DB가 막아요.`} />
      </div>
    </li>
  );
}

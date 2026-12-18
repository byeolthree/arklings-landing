import { area, input, label } from "./ui";

// A7 화면의 칸 묶음(서버 화면에서 AdminForm 안에 넣어 쓴다). 칸 이름은 docs/screen-contract.md 「A7」 줄과 같다.
export type ProductRow = { id: string; name: string; price_won: number; duration_days: number | null; credits: number; sort_order: number; is_published: boolean };
export type FaqRow = { id: string; question: string; answer: string; sort_order: number; is_published: boolean };

export function ProductFields({ p, idp }: { p?: ProductRow; idp: string }) {
  return (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2"><label className={label} htmlFor={`${idp}-n`}>이름 (1~40자)</label><input id={`${idp}-n`} name="name" maxLength={40} required defaultValue={p?.name ?? ""} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-p`}>가격 (원)</label><input id={`${idp}-p`} name="price_won" inputMode="numeric" required defaultValue={p?.price_won ?? ""} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-d`}>이용 기간 (일, 비우면 제한 없음)</label><input id={`${idp}-d`} name="duration_days" inputMode="numeric" defaultValue={p?.duration_days ?? ""} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-c`}>받는 크레딧</label><input id={`${idp}-c`} name="credits" inputMode="numeric" defaultValue={p?.credits ?? 0} className={input} /></div>
        <div><label className={label} htmlFor={`${idp}-o`}>순서</label><input id={`${idp}-o`} name="sort_order" type="number" min={0} max={9999} defaultValue={p?.sort_order ?? 0} className={input} /></div>
      </div>
    </>
  );
}

export function FaqFields({ f, idp }: { f?: FaqRow; idp: string }) {
  return (
    <>
      {f && <input type="hidden" name="id" value={f.id} />}
      <div><label className={label} htmlFor={`${idp}-q`}>질문 (1~200자)</label><input id={`${idp}-q`} name="question" maxLength={200} required defaultValue={f?.question ?? ""} className={input} /></div>
      <div><label className={label} htmlFor={`${idp}-a`}>답 (1~3000자)</label><textarea id={`${idp}-a`} name="answer" rows={3} maxLength={3000} required defaultValue={f?.answer ?? ""} className={area} /></div>
      <div className="w-28"><label className={label} htmlFor={`${idp}-o`}>순서</label><input id={`${idp}-o`} name="sort_order" type="number" min={0} max={9999} defaultValue={f?.sort_order ?? 0} className={input} /></div>
    </>
  );
}

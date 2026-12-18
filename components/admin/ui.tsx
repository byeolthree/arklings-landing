import Link from "next/link";
import { tableHref, type TableQuery } from "@/lib/admin/table";

// 운영자 화면 공통 겉모양(시안과 랜딩 기준: 카드 12px 모서리·그림자, 입력 6px, 버튼 8px).
export const input = "h-11 w-full rounded-md border border-[#e8dfe3] bg-white px-3 text-[14px] text-title";
export const area = "w-full rounded-md border border-[#e8dfe3] bg-white px-3 py-2 text-[14px] leading-6 text-title";
export const label = "mb-1 block text-[12px] font-medium leading-4 text-title";
export const btn = "inline-flex min-h-11 items-center justify-center rounded-lg bg-jaju px-5 text-[13px] font-bold text-white disabled:opacity-50";
export const btn2 = "inline-flex min-h-11 items-center justify-center rounded-lg border-[1.5px] border-jaju px-5 text-[13px] font-bold text-jaju disabled:opacity-50";
export const btnDanger = "inline-flex min-h-9 items-center justify-center rounded-lg border-[1.5px] border-[#c83a3a] px-3 text-[12px] font-bold text-[#c83a3a] disabled:opacity-50";
export const btnSmall = "inline-flex min-h-9 items-center justify-center rounded-lg border-[1.5px] border-jaju px-3 text-[12px] font-bold text-jaju disabled:opacity-50";
export const card = "rounded-xl bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]";

export function PageHead({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[18px] font-bold leading-[26px] text-title md:text-[20px] md:leading-7">{title}</h1>
        {desc && <p className="text-[13px] leading-5 md:text-[14px] md:leading-[22px]">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

export function Page({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={`mx-auto flex w-full flex-col gap-5 px-4 py-6 md:px-10 md:py-8 ${wide ? "max-w-[1200px]" : "max-w-[960px]"}`}>{children}</div>;
}

export function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "error" }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl border border-[#e8dfe3] bg-white px-5 py-4 text-[13px] leading-5 ${tone === "error" ? "text-[#c83a3a]" : "text-body"}`}>
      {children}
    </p>
  );
}

// 머리글을 누르면 정렬이 바뀐다(오름차순↔내림차순). 주소(GET)로 처리해 새로고침해도 유지된다.
export function SortTh({ base, q, col, children, className = "" }: { base: string; q: TableQuery; col: string; children: React.ReactNode; className?: string }) {
  const cur = q.sort === col;
  const next = cur && q.dir === "desc" ? "asc" : "desc";
  return (
    <th scope="col" aria-sort={cur ? (q.dir === "asc" ? "ascending" : "descending") : "none"} className={`px-3 py-2 text-left text-[12px] font-medium text-title ${className}`}>
      <Link href={tableHref(base, q, { sort: col, dir: next })} className="inline-flex items-center gap-1">
        {children}
        <span aria-hidden className="text-[10px] text-body">{cur ? (q.dir === "asc" ? "▲" : "▼") : "↕"}</span>
      </Link>
    </th>
  );
}

export function Pager({ base, q, total, size }: { base: string; q: TableQuery; total: number; size: number }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  return (
    <nav aria-label="쪽 이동" className="flex items-center justify-center gap-3 text-[13px]">
      {q.page > 1 ? <Link className={btnSmall} href={tableHref(base, q, { page: q.page - 1 })}>이전</Link> : <span className="w-14" />}
      <span>{q.page} / {pages}쪽 · 모두 {total}건</span>
      {q.page < pages ? <Link className={btnSmall} href={tableHref(base, q, { page: q.page + 1 })}>다음</Link> : <span className="w-14" />}
    </nav>
  );
}

// 위쪽 필터 줄(GET 폼). fields는 name·label·선택지.
export function FilterBar({ base, q, search, selects }: { base: string; q: TableQuery; search?: string; selects?: { name: string; label: string; options: [string, string][] }[] }) {
  return (
    <form action={base} method="get" className={`${card} flex flex-wrap items-end gap-3 py-4`}>
      <input type="hidden" name="sort" value={q.sort} />
      <input type="hidden" name="dir" value={q.dir} />
      {search && (
        <div className="min-w-[180px] flex-1">
          <label htmlFor="f-q" className={label}>{search}</label>
          <input id="f-q" name="q" defaultValue={q.q} className={input} />
        </div>
      )}
      {selects?.map((s) => (
        <div key={s.name} className="min-w-[130px]">
          <label htmlFor={`f-${s.name}`} className={label}>{s.label}</label>
          <select id={`f-${s.name}`} name={s.name} defaultValue={q.f[s.name] ?? ""} className={input}>
            <option value="">전체</option>
            {s.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
      ))}
      <button type="submit" className={btn}>조건 적용</button>
      <Link href={base} className={btn2}>처음으로</Link>
    </form>
  );
}

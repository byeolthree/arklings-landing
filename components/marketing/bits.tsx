import Link from "next/link";
import { needsSql } from "@/lib/marketing/load";
import type { Channel } from "@/lib/marketing/types";
import "./marketing.css";

// 마케팅 화면이 함께 쓰는 작은 부품(서버에서 그린다)
export const MK = "/admin/marketing";
const TABS = [
  { id: "report", href: MK, label: "성적판" },
  { id: "outbox", href: `${MK}/outbox`, label: "배포함" },
  { id: "changes", href: `${MK}/changes`, label: "조정 기록" },
  { id: "demand", href: `${MK}/demand`, label: "수요 알아보기" },
] as const;

export function MkPage({ tab, title, desc, work, children }: { tab: (typeof TABS)[number]["id"]; title: string; desc: string; work?: string; children: React.ReactNode }) {
  return (
    <div className="mk">
      <nav aria-label="마케팅 메뉴" className="mk-tabs">
        {TABS.map((t) => (
          <Link key={t.id} href={work && t.id !== "demand" ? `${t.href}?work=${work}` : t.href} aria-current={t.id === tab ? "page" : undefined}>{t.label}</Link>
        ))}
        <Link href="/links" target="_blank">프로필 링크 페이지 보기</Link>
      </nav>
      <div className="mk-head">
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {children}
    </div>
  );
}

const ICON: Record<Channel, { bg: string; fg: string; d: React.ReactNode }> = {
  instagram: { bg: "#f5ecf0", fg: "#a61e5c", d: <><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.7" /><path d="M16.6 7.4h.01" /></> },
  threads: { bg: "#efe9eb", fg: "#2a2025", d: <><circle cx="12" cy="12" r="3.6" /><path d="M15.6 8.4v5a2.4 2.4 0 0 0 4.8 0V12a8.4 8.4 0 1 0-3.4 6.8" /></> },
  youtube: { bg: "#fbe9e6", fg: "#c83a3a", d: <><rect x="3" y="6" width="18" height="12" rx="4" /><path d="M10.5 9.5l4 2.5-4 2.5z" /></> },
  naver: { bg: "#e6efe9", fg: "#3d6650", d: <><path d="M4 5h16v11h-7l-4 4v-4H4z" /><path d="M8 9h8M8 12h5" /></> },
  tistory: { bg: "#fbf1de", fg: "#8a5a06", d: <><path d="M6 4h9l3 3v13H6z" /><path d="M9 10h6M9 13.5h6M9 17h3" /></> },
};
export function ChannelIcon({ channel, size = 44 }: { channel: Channel | null; size?: number }) {
  const i = channel ? ICON[channel] : { bg: "#f3eef0", fg: "#574a50", d: <><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8" /><path d="M12 16.5h.01" /></> };
  return (
    <span className="sq" aria-hidden="true" style={{ background: i.bg, color: i.fg, width: size, height: size }}>
      <svg className="sv" width={size / 2} height={size / 2} viewBox="0 0 24 24">{i.d}</svg>
    </span>
  );
}

// 못 읽었을 때. 0058 SQL을 실행하기 전이면 무엇을 해야 하는지 알려 준다
export function LoadFail({ message }: { message: string }) {
  if (needsSql(message))
    return (
      <div className="panel empty">
        <h2 className="h2">표를 한 번 만들어야 쓸 수 있어요</h2>
        <p>Supabase의 SQL Editor에서 저장소의 <b className="t">supabase/migrations/0058_marketing.sql</b> 내용을 붙여 넣고 실행해 주세요. 실행하면 이 화면이 바로 열려요.</p>
      </div>
    );
  return <p role="alert" className="note err">숫자를 가져오지 못했어요. 잠시 뒤 새로 열어 주세요.</p>;
}

export function Empty({ text, href, label }: { text: string; href?: string; label?: string }) {
  return (
    <div className="panel empty">
      <p className="t" style={{ fontSize: 16 }}>{text}</p>
      {href && <Link href={href} className="btnp">{label}</Link>}
    </div>
  );
}

export function Bar({ value, max, color }: { value: number; max: number; color?: string }) {
  return <span className="bar"><i style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`, ...(color ? { background: color } : {}) }} /></span>;
}

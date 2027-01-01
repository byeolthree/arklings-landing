import Link from "next/link";
import { needsSql } from "@/lib/marketing/load";
import type { Channel } from "@/lib/marketing/types";
import { storyCoverUrl } from "@/lib/story-files";
import { Side } from "./side";
import "./marketing.css";

// 창작자 「내 작품」 화면이 함께 쓰는 작은 부품(서버에서 그린다). 순서와 이름은 시안(2026-12-25)을 따른다
export const MK = "/studio";
const TABS = [
  { id: "works", href: MK, label: "작품" },
  { id: "outbox", href: `${MK}/outbox`, label: "배포함" },
  { id: "scores", href: `${MK}/scores`, label: "성적판" },
  { id: "changes", href: `${MK}/changes`, label: "조정 기록" },
  { id: "demand", href: `${MK}/demand`, label: "수요 알아보기" },
  { id: "links", href: `${MK}/links`, label: "프로필 링크" },
] as const;

// side를 주면 승인 시안의 틀(제목 · 고르는 줄 · 왼쪽 칸 · 패널)로, bare를 주면 제목 없이 넓은 틀로 그린다
export function MkPage({ tab, title, desc, work, bar, side, sideClosed, bare, children }: { tab: (typeof TABS)[number]["id"]; title?: string; desc?: React.ReactNode; work?: string; bar?: React.ReactNode; side?: React.ReactNode; sideClosed?: boolean; bare?: boolean; children: React.ReactNode }) {
  const wide = side !== undefined || bare;
  return (
    <div className={wide ? "mk k" : "mk"}>
      <nav aria-label="내 작품 메뉴" className="mk-tabs">
        <b className="t">내 작품</b>
        {TABS.map((t) => (
          <Link key={t.id} href={work && t.id !== "demand" && t.id !== "links" ? `${t.href}?work=${work}` : t.href} aria-current={t.id === tab ? "page" : undefined}>{t.label}</Link>
        ))}
      </nav>
      {bare ? null : title ? (
        <div className={wide ? "k-hero" : "mk-head"}>
          <h1>{title}</h1>
          {desc && (typeof desc === "string" ? <p>{desc}</p> : <div>{desc}</div>)}
        </div>
      ) : (
        <div style={{ height: 24 }} />
      )}
      {bar && <div className="k-bar">{bar}</div>}
      {side === undefined ? children : <div className="k-main"><Side closed={sideClosed}>{side}</Side>{children}</div>}
    </div>
  );
}

// 작품 하나를 가리키는 표지(없으면 제목 첫 글자)
export function CoverThumb({ path, title, className = "thumb" }: { path: string | null; title: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return path ? <img className={className} src={storyCoverUrl(path, "thumb")} alt="" /> : <span className={className} aria-hidden="true">{Array.from(title)[0]}</span>;
}

const ICON: Record<Channel, { bg: string; fg: string; d: React.ReactNode }> = {
  instagram: { bg: "#f5ecf0", fg: "#a61e5c", d: <><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.7" /><path d="M16.6 7.4h.01" /></> },
  threads: { bg: "#efe9eb", fg: "#2a2025", d: <><circle cx="12" cy="12" r="3.6" /><path d="M15.6 8.4v5a2.4 2.4 0 0 0 4.8 0V12a8.4 8.4 0 1 0-3.4 6.8" /></> },
  youtube: { bg: "#fbe9e6", fg: "#c83a3a", d: <><rect x="3" y="6" width="18" height="12" rx="4" /><path d="M10.5 9.5l4 2.5-4 2.5z" /></> },
  x: { bg: "#ecebed", fg: "#2a2025", d: <path d="M5 5l14 14M19 5L5 19" /> },
};
export function ChannelIcon({ channel, size = 44 }: { channel: Channel | null; size?: number }) {
  const i = channel ? ICON[channel] : { bg: "#f3eef0", fg: "#574a50", d: <><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8" /><path d="M12 16.5h.01" /></> };
  return (
    <span className="sq" aria-hidden="true" style={{ background: i.bg, color: i.fg, width: size, height: size }}>
      <svg className="sv" width={size / 2} height={size / 2} viewBox="0 0 24 24">{i.d}</svg>
    </span>
  );
}

// 못 읽었을 때. 필요한 SQL을 실행하기 전이면 아직 준비 중이라고 알려 준다
export function LoadFail({ message }: { message: string }) {
  if (needsSql(message)) return <div className="panel empty"><h2 className="h2">아직 준비 중이에요</h2><p>곧 여기에서 작품을 올리고 채널에 알릴 수 있어요.</p></div>;
  return <p role="alert" className="note err">내용을 가져오지 못했어요. 잠시 뒤 새로 열어 주세요.</p>;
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

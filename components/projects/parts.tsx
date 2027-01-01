import type { ReactNode } from "react";
import { STAGES, type Media, type Stage } from "./types";

const PATHS = {
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  panel: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></>,
  save: <path d="M18 7v14l-6-4l-6 4v-14a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4z" />,
  talk: <path d="M3 20l1.3-3.9a9 9 0 1 1 3.4 2.9z" />,
  share: <path d="M4 12l16-8-6 16-2.5-6.5z" />,
  bell: <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>,
  pen: <><path d="M4 20h4l10.5-10.5a2.8 2.8 0 0 0-4-4l-10.5 10.5v4" /><path d="M13.5 6.5l4 4" /></>,
  image: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M4 16l5-5 4 4 3-3 4 4" /></>,
} satisfies Record<string, ReactNode>;

export function Icon({ name, size = 18, filled = false }: { name: keyof typeof PATHS; size?: number; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}

// 다섯 점 진행 표시. 지나온 단계는 채운 점, 지금 단계는 큰 점, 남은 단계는 빈 점이다.
export function Track({ stage }: { stage: Stage }) {
  const now = STAGES.indexOf(stage);
  return (
    <span className="pj-trk" role="img" aria-label={`다섯 단계 중 ${stage}`}>
      <i className="ln" />
      <i className="ln on" style={{ width: `calc((100% - 8px) * ${now / (STAGES.length - 1)})` }} />
      {STAGES.map((s, i) => (
        <span key={s} title={s} className={i === now ? "dot now" : i < now ? "dot on" : "dot"} />
      ))}
    </span>
  );
}

export function MediaView({ media, thumb = false }: { media: Media; thumb?: boolean }) {
  const cls = thumb ? "pj-thumb" : "pj-media";
  if (media.kind === "node") return <div className={thumb ? "pj-thumb" : "pj-media-node"}>{thumb ? media.thumb : media.full}</div>;
  if (media.kind === "video") return <video className={cls} src={media.url} controls={!thumb} muted={thumb} playsInline aria-label={media.alt} />;
  const fit = thumb ? "cover" : (media.fit ?? "contain");
  // eslint-disable-next-line @next/next/no-img-element -- 창작자가 붙인 그림은 크기와 주소를 미리 알 수 없다
  return <img className={cls} src={media.url} alt={thumb ? "" : media.alt} style={{ objectFit: fit, objectPosition: media.position }} />;
}

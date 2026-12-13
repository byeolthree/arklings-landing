"use client";

import { useEffect, useRef } from "react";
import { FLOWER_KEYS } from "@/components/stories/flower-data";

// 꽃의 세 장면: 스크롤 0px은 시작(bloom0), 650px은 중간(bloom1), 맨 아래는 끝(bloom2).
// 그록 화면(components/story-kingdom/episode-flower.ts의 flowerProgress)과 같은 지점이다.
export const MID_PX = 650;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function sample(scrollY: number, maxScroll: number) {
  const end = Math.max(MID_PX + 1, maxScroll);
  const y = Math.min(Math.max(0, scrollY), end);
  const seg = y <= MID_PX ? 0 : 1;
  const t = seg === 0 ? y / MID_PX : (y - MID_PX) / (end - MID_PX);
  return { a: FLOWER_KEYS[seg], b: FLOWER_KEYS[seg + 1], t, seg };
}

// 한 장의 고정 배경 꽃. 스크롤을 내리면 피고 올리면 다시 닫힌다(그림을 바꿔 끼우지 않고 숫자를 이어서 바꾼다).
export function Flower() {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = root.current;
    if (!svg) return;
    const q = <T extends Element>(sel: string) => svg.querySelector(sel) as T;
    const petals = Array.from(svg.querySelectorAll<SVGPathElement>("[data-petal]"));
    const stamens = Array.from(svg.querySelectorAll<SVGGElement>("[data-stamen]"));
    const apply = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const { a, b, t } = sample(window.scrollY, max);
      const halo = q<SVGCircleElement>("[data-halo]");
      halo.setAttribute("r", String(lerp(a.halo[0], b.halo[0], t)));
      halo.setAttribute("opacity", String(lerp(a.halo[1], b.halo[1], t)));
      const teal = q<SVGCircleElement>("[data-teal]");
      teal.setAttribute("r", String(lerp(a.teal[0], b.teal[0], t)));
      teal.setAttribute("opacity", String(lerp(a.teal[1], b.teal[1], t)));
      q<SVGFEDisplacementMapElement>("[data-disp]").setAttribute("scale", String(lerp(a.scale, b.scale, t)));
      petals.forEach((p, i) => {
        const n = a.petals[i].n.map((v, k) => lerp(v, b.petals[i].n[k], t));
        p.setAttribute("d", `M300,520 C${n[0]},${n[1]} ${n[2]},${n[3]} ${n[4]},${n[5]} C${n[6]},${n[7]} ${n[8]},${n[9]} 300,520Z`);
        p.setAttribute("opacity", String(lerp(a.petals[i].o, b.petals[i].o, t)));
      });
      // 꽃술: 없던 것은 가운데(300,500)에서 자라 나온다
      stamens.forEach((g, i) => {
        const from = a.stamens[i] ?? [300, 500];
        const to = b.stamens[i] ?? from;
        const wasThere = i < a.stamens.length;
        const x = lerp(from[0], to[0], t);
        const y = lerp(from[1], to[1], t);
        const line = g.querySelector("line")!;
        const dot = g.querySelector("circle")!;
        line.setAttribute("x2", String(x));
        line.setAttribute("y2", String(y));
        dot.setAttribute("cx", String(x));
        dot.setAttribute("cy", String(y));
        const present = wasThere ? 1 : t;
        g.setAttribute("opacity", String(i < b.stamens.length ? present : 0));
      });
      svg.parentElement!.style.top = `${lerp(a.top, b.top, t)}px`;
    };
    apply();
    window.addEventListener("scroll", apply, { passive: true });
    window.addEventListener("resize", apply);
    return () => {
      window.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
    };
  }, []);

  const k0 = FLOWER_KEYS[0];
  return (
    <div className="rd-flower" aria-hidden="true">
      <svg ref={root} viewBox="0 0 600 1100" width="382" height="700" style={{ overflow: "visible", width: "100%", height: "100%" }}>
        <defs>
          <filter id="rdb" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" />
            <feDisplacementMap data-disp in="SourceGraphic" scale={k0.scale} />
            <feGaussianBlur stdDeviation="1.4" />
          </filter>
          <filter id="rds" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="60" />
          </filter>
          <radialGradient id="rdg" cx="50%" cy="95%" r="80%">
            <stop offset="0" stopColor="#a61e5c" stopOpacity=".55" />
            <stop offset=".7" stopColor="#a61e5c" stopOpacity=".16" />
            <stop offset="1" stopColor="#a61e5c" stopOpacity=".30" />
          </radialGradient>
        </defs>
        <circle data-halo cx="300" cy="400" r={k0.halo[0]} fill="#a61e5c" opacity={k0.halo[1]} filter="url(#rds)" />
        <circle data-teal cx="390" cy="480" r={k0.teal[0]} fill="#1f5a66" opacity={k0.teal[1]} filter="url(#rds)" />
        <path d="M300,520 C290,700 340,860 280,1080" fill="none" stroke="#a61e5c" strokeOpacity=".22" strokeWidth="7" strokeLinecap="round" filter="url(#rdb)" />
        <path d="M308,780 C370,750 420,770 450,820 C390,820 340,810 308,780Z" fill="#a61e5c" fillOpacity=".12" filter="url(#rdb)" />
        <g filter="url(#rdb)">
          {k0.petals.map((_, i) => (
            <path key={i} data-petal fill="url(#rdg)" />
          ))}
          {FLOWER_KEYS[2].stamens.map((_, i) => (
            <g key={i} data-stamen opacity="0">
              <line x1="300" y1="500" x2="300" y2="500" stroke="#a61e5c" strokeOpacity=".35" strokeWidth="1" />
              <circle cx="300" cy="500" r="2.4" fill="#a61e5c" fillOpacity=".5" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

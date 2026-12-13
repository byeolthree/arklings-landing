// 시안 Episode_bloom0/1/2 의 꽃 SVG 안쪽. 위치는 화면에서 단계별로 둔다.
export const FLOWER_INNER: Record<'start' | 'mid' | 'done', string> = {
  start: "<defs><filter id=\"bab\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.035\" numOctaves=\"3\" seed=\"7\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"10\"/><feGaussianBlur stdDeviation=\"1.4\"/></filter><filter id=\"bas\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"60\"/></filter><radialGradient id=\"bag\" cx=\"50%\" cy=\"95%\" r=\"80%\"><stop offset=\"0\" stop-color=\"#a61e5c\" stop-opacity=\".55\"/><stop offset=\".7\" stop-color=\"#a61e5c\" stop-opacity=\".16\"/><stop offset=\"1\" stop-color=\"#a61e5c\" stop-opacity=\".30\"/></radialGradient></defs><circle cx=\"300\" cy=\"400\" r=\"120\" fill=\"#a61e5c\" opacity=\"0.050\" filter=\"url(#bas)\"/><circle cx=\"390\" cy=\"480\" r=\"80\" fill=\"#1f5a66\" opacity=\"0.030\" filter=\"url(#bas)\"/><path d=\"M300,520 C290,700 340,860 280,1080\" fill=\"none\" stroke=\"#a61e5c\" stroke-opacity=\".22\" stroke-width=\"7\" stroke-linecap=\"round\" filter=\"url(#bab)\"/><path d=\"M308,780 C370,750 420,770 450,820 C390,820 340,810 308,780Z\" fill=\"#a61e5c\" fill-opacity=\".12\" filter=\"url(#bab)\"/><g filter=\"url(#bab)\"><path d=\"M300.0,520.0 C322.3,461.6 288.7,376.7 268.8,373.3 C252.1,384.5 255.8,475.7 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C328.3,464.2 303.7,376.3 284.3,370.8 C266.5,380.2 260.7,471.3 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C334.0,467.5 318.7,377.5 300.0,370.0 C281.3,377.5 266.0,467.5 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C339.3,471.3 333.5,380.2 315.7,370.8 C296.3,376.3 271.7,464.2 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C344.2,475.7 347.9,384.5 331.2,373.3 C311.3,376.7 277.7,461.6 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C325.0,473.5 302.1,402.0 284.6,398.0 C268.7,406.2 264.2,481.1 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C328.8,475.7 311.9,402.5 294.8,397.1 C278.3,404.0 267.6,478.3 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C332.4,478.3 321.7,404.0 305.2,397.1 C288.1,402.5 271.2,475.7 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C335.8,481.1 331.3,406.2 315.4,398.0 C297.9,402.0 275.0,473.5 300.0,520.0Z\" fill=\"url(#bag)\" opacity=\"0.26\"/></g>",
  mid: "<defs><filter id=\"bbb\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.035\" numOctaves=\"3\" seed=\"7\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"14\"/><feGaussianBlur stdDeviation=\"1.4\"/></filter><filter id=\"bbs\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"60\"/></filter><radialGradient id=\"bbg\" cx=\"50%\" cy=\"95%\" r=\"80%\"><stop offset=\"0\" stop-color=\"#a61e5c\" stop-opacity=\".55\"/><stop offset=\".7\" stop-color=\"#a61e5c\" stop-opacity=\".16\"/><stop offset=\"1\" stop-color=\"#a61e5c\" stop-opacity=\".30\"/></radialGradient></defs><circle cx=\"300\" cy=\"400\" r=\"205\" fill=\"#a61e5c\" opacity=\"0.075\" filter=\"url(#bbs)\"/><circle cx=\"390\" cy=\"480\" r=\"135\" fill=\"#1f5a66\" opacity=\"0.045\" filter=\"url(#bbs)\"/><path d=\"M300,520 C290,700 340,860 280,1080\" fill=\"none\" stroke=\"#a61e5c\" stroke-opacity=\".22\" stroke-width=\"7\" stroke-linecap=\"round\" filter=\"url(#bbb)\"/><path d=\"M308,780 C370,750 420,770 450,820 C390,820 340,810 308,780Z\" fill=\"#a61e5c\" fill-opacity=\".12\" filter=\"url(#bbb)\"/><g filter=\"url(#bbb)\"><path d=\"M300.0,520.0 C284.8,427.4 174.5,356.0 145.3,370.6 C131.7,400.3 207.0,508.0 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C322.1,428.9 248.5,320.0 216.0,322.1 C191.8,344.0 219.0,472.6 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C356.0,444.8 330.8,315.8 300.0,305.0 C269.2,315.8 244.0,444.8 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C381.0,472.6 408.2,344.0 384.0,322.1 C351.5,320.0 277.9,428.9 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C393.0,508.0 468.3,400.3 454.7,370.6 C425.5,356.0 315.2,427.4 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C316.1,442.0 247.0,358.7 218.3,363.8 C197.8,384.4 226.7,488.7 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C339.9,451.0 300.6,350.2 271.8,346.0 C245.9,359.1 240.4,467.1 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C359.6,467.1 354.1,359.1 328.2,346.0 C299.4,350.2 260.1,451.0 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C373.3,488.7 402.2,384.4 381.7,363.8 C353.0,358.7 283.9,442.0 300.0,520.0Z\" fill=\"url(#bbg)\" opacity=\"0.26\"/><line x1=\"300\" y1=\"500\" x2=\"288.0\" y2=\"458.6\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"288.0\" cy=\"458.6\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"293.7\" y2=\"455.5\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"293.7\" cy=\"455.5\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"303.8\" y2=\"468.7\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"303.8\" cy=\"468.7\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"274.3\" y2=\"458.2\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"274.3\" cy=\"458.2\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"291.5\" y2=\"465.6\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"291.5\" cy=\"465.6\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"320.3\" y2=\"465.5\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"320.3\" cy=\"465.5\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"314.4\" y2=\"461.5\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"314.4\" cy=\"461.5\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/></g>",
  done: "<defs><filter id=\"bcb\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.035\" numOctaves=\"3\" seed=\"7\"/><feDisplacementMap in=\"SourceGraphic\" scale=\"18\"/><feGaussianBlur stdDeviation=\"1.4\"/></filter><filter id=\"bcs\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"60\"/></filter><radialGradient id=\"bcg\" cx=\"50%\" cy=\"95%\" r=\"80%\"><stop offset=\"0\" stop-color=\"#a61e5c\" stop-opacity=\".55\"/><stop offset=\".7\" stop-color=\"#a61e5c\" stop-opacity=\".16\"/><stop offset=\"1\" stop-color=\"#a61e5c\" stop-opacity=\".30\"/></radialGradient></defs><circle cx=\"300\" cy=\"400\" r=\"290\" fill=\"#a61e5c\" opacity=\"0.100\" filter=\"url(#bcs)\"/><circle cx=\"390\" cy=\"480\" r=\"190\" fill=\"#1f5a66\" opacity=\"0.060\" filter=\"url(#bcs)\"/><path d=\"M300,520 C290,700 340,860 280,1080\" fill=\"none\" stroke=\"#a61e5c\" stroke-opacity=\".22\" stroke-width=\"7\" stroke-linecap=\"round\" filter=\"url(#bcb)\"/><path d=\"M308,780 C370,750 420,770 450,820 C390,820 340,810 308,780Z\" fill=\"#a61e5c\" fill-opacity=\".12\" filter=\"url(#bcb)\"/><g filter=\"url(#bcb)\"><path d=\"M300.0,520.0 C217.0,426.2 45.5,431.6 24.3,471.4 C30.6,516.1 189.9,579.8 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C296.8,394.8 161.9,288.7 120.0,305.5 C96.2,343.8 177.3,495.1 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C378.0,422.0 342.9,254.0 300.0,240.0 C257.1,254.0 222.0,422.0 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C422.7,495.1 503.8,343.8 480.0,305.5 C438.1,288.7 303.2,394.8 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C410.1,579.8 569.4,516.1 575.7,471.4 C554.5,431.6 383.0,426.2 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.2\"/><path d=\"M300.0,520.0 C287.3,414.1 163.7,345.4 129.4,366.4 C112.1,402.7 193.3,518.4 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C345.3,423.4 277.0,299.7 236.7,299.3 C202.8,321.0 210.4,462.1 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C389.6,462.1 397.2,321.0 363.3,299.3 C323.0,299.7 254.7,423.4 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.26\"/><path d=\"M300.0,520.0 C406.7,518.4 487.9,402.7 470.6,366.4 C436.3,345.4 312.7,414.1 300.0,520.0Z\" fill=\"url(#bcg)\" opacity=\"0.26\"/><line x1=\"300\" y1=\"500\" x2=\"276.0\" y2=\"427.2\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"276.0\" cy=\"427.2\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"287.3\" y2=\"421.0\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"287.3\" cy=\"421.0\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"307.6\" y2=\"447.4\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"307.6\" cy=\"447.4\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"248.5\" y2=\"426.3\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"248.5\" cy=\"426.3\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"282.9\" y2=\"441.2\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"282.9\" cy=\"441.2\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"340.5\" y2=\"441.1\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"340.5\" cy=\"441.1\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"328.9\" y2=\"433.1\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"328.9\" cy=\"433.1\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"309.2\" y2=\"443.4\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"309.2\" cy=\"443.4\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"315.6\" y2=\"408.1\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"315.6\" cy=\"408.1\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"302.5\" y2=\"413.0\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"302.5\" cy=\"413.0\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"310.2\" y2=\"448.0\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"310.2\" cy=\"448.0\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"324.5\" y2=\"424.9\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"324.5\" cy=\"424.9\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"288.6\" y2=\"450.0\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"288.6\" cy=\"450.0\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/><line x1=\"300\" y1=\"500\" x2=\"331.1\" y2=\"434.5\" stroke=\"#a61e5c\" stroke-opacity=\".35\" stroke-width=\"1\"/><circle cx=\"331.1\" cy=\"434.5\" r=\"2.4\" fill=\"#a61e5c\" fill-opacity=\".5\"/></g>",
};


type Petal = number[];
type Stamen = [number, number];

function petalPaths(svg: string): Petal[] {
  const out: Petal[] = [];
  const re = /M300\.0,520\.0 C([\s\S]*?)Z/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(svg))) out.push(m[1].replace(/C/g, " ").trim().split(/[\s,]+/).filter(Boolean).map(Number));
  return out;
}

function stamens(svg: string): Stamen[] {
  const out: Stamen[] = [];
  const re = /x2="([\d.]+)" y2="([\d.]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(svg))) out.push([Number(m[1]), Number(m[2])]);
  return out;
}

const PETAL_START = petalPaths(FLOWER_INNER.start);
const PETAL_MID = petalPaths(FLOWER_INNER.mid);
const PETAL_DONE = petalPaths(FLOWER_INNER.done);
const STAMEN_MID = stamens(FLOWER_INNER.mid);
const STAMEN_DONE = stamens(FLOWER_INNER.done);

function lerp(a: number, b: number, u: number) {
  return a + (b - a) * u;
}

function lerpPetal(a: Petal, b: Petal, u: number): Petal {
  return a.map((v, i) => lerp(v, b[i], u));
}

function n(v: number) {
  return v.toFixed(1);
}

/** 0은 시작(봉오리), 0.5는 중간, 1은 끝(활짝). 그 사이는 꽃잎 좌표를 이어서 조금씩 연다. 위로 스크롤하면 같은 비율로 다시 오므라든다. */
export function flowerMarkup(t: number): string {
  const u = Math.min(1, Math.max(0, t));
  const k = u <= 0.5 ? u / 0.5 : (u - 0.5) / 0.5;
  const from = u <= 0.5 ? PETAL_START : PETAL_MID;
  const to = u <= 0.5 ? PETAL_MID : PETAL_DONE;
  const petals = from.map((p, i) => lerpPetal(p, to[i], k));
  const glowR = lerp(u <= 0.5 ? 120 : 205, u <= 0.5 ? 205 : 290, k);
  const glowO = lerp(u <= 0.5 ? 0.05 : 0.075, u <= 0.5 ? 0.075 : 0.1, k);
  const mistR = lerp(u <= 0.5 ? 80 : 135, u <= 0.5 ? 135 : 190, k);
  const mistO = lerp(u <= 0.5 ? 0.03 : 0.045, u <= 0.5 ? 0.045 : 0.06, k);
  const scale = lerp(u <= 0.5 ? 10 : 14, u <= 0.5 ? 14 : 18, k);
  const stamenList: { x: number; y: number; o: number }[] = [];
  if (u <= 0.5) {
    for (const [x, y] of STAMEN_MID) stamenList.push({ x, y, o: k });
  } else {
    STAMEN_DONE.forEach(([x, y], i) => {
      if (i < STAMEN_MID.length) {
        stamenList.push({ x: lerp(STAMEN_MID[i][0], x, k), y: lerp(STAMEN_MID[i][1], y, k), o: 1 });
      } else {
        stamenList.push({ x, y, o: k });
      }
    });
  }
  const petal = (pts: Petal, opacity: number) =>
    `<path d="M300.0,520.0 C${n(pts[0])},${n(pts[1])} ${n(pts[2])},${n(pts[3])} ${n(pts[4])},${n(pts[5])} C${n(pts[6])},${n(pts[7])} ${n(pts[8])},${n(pts[9])} ${n(pts[10])},${n(pts[11])}Z" fill="url(#bfg)" opacity="${opacity}"/>`;
  const stamen = stamenList
    .map(
      (s) =>
        `<line x1="300" y1="500" x2="${n(s.x)}" y2="${n(s.y)}" stroke="#a61e5c" stroke-opacity="${(0.35 * s.o).toFixed(3)}" stroke-width="1"/><circle cx="${n(s.x)}" cy="${n(s.y)}" r="2.4" fill="#a61e5c" fill-opacity="${(0.5 * s.o).toFixed(3)}"/>`,
    )
    .join("");
  return `<defs><filter id="bfb" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="${n(scale)}"/><feGaussianBlur stdDeviation="1.4"/></filter><filter id="bfs" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter><radialGradient id="bfg" cx="50%" cy="95%" r="80%"><stop offset="0" stop-color="#a61e5c" stop-opacity=".55"/><stop offset=".7" stop-color="#a61e5c" stop-opacity=".16"/><stop offset="1" stop-color="#a61e5c" stop-opacity=".30"/></radialGradient></defs><circle cx="300" cy="400" r="${n(glowR)}" fill="#a61e5c" opacity="${glowO.toFixed(3)}" filter="url(#bfs)"/><circle cx="390" cy="480" r="${n(mistR)}" fill="#1f5a66" opacity="${mistO.toFixed(3)}" filter="url(#bfs)"/><path d="M300,520 C290,700 340,860 280,1080" fill="none" stroke="#a61e5c" stroke-opacity=".22" stroke-width="7" stroke-linecap="round" filter="url(#bfb)"/><path d="M308,780 C370,750 420,770 450,820 C390,820 340,810 308,780Z" fill="#a61e5c" fill-opacity=".12" filter="url(#bfb)"/><g filter="url(#bfb)">${petals.map((p, i) => petal(p, i < 5 ? 0.2 : 0.26)).join("")}${stamen}</g>`;
}

/** 스크롤 0은 시작, 650px은 중간, 맨 아래는 끝 시안. */
export function flowerProgress(scrollY: number, maxScroll: number): number {
  const mid = 650;
  const end = Math.max(mid + 1, maxScroll);
  const y = Math.min(Math.max(0, scrollY), end);
  if (y <= mid) return (y / mid) * 0.5;
  return 0.5 + ((y - mid) / (end - mid)) * 0.5;
}

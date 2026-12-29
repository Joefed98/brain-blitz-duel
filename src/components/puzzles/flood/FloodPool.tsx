/**
 * Colour Flood's performance box: the flood pool (signed December 2026). A pool of the round's last colour spreads out and
 * the score rises through its surface; the parts lie on its bands. The same pool for a win and a loss. Every figure is the
 * stored one from usePerformanceBox(). Look: src/polish-logic/flood.css.
 */
import { useMemo, type CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxAt, BoxButton, factOf, partsOf } from "@/components/puzzles/looksA/box";
import { lastPaint } from "./paints";

const W = 312;
const H = 302;

/** The pool's edge, as signed. */
const EDGE = [
  [155, 0.5], [203, 19], [228, 28.5], [257, 22], [289, 38], [295, 64], [285, 104], [303, 137], [311, 174], [291, 210], [264, 236], [254, 264], [233, 285], [203, 290], [177, 292.5], [133, 301], [93, 292], [70, 267], [59, 240],
  [30, 217], [2, 184], [3, 150], [23, 120], [25, 97], [17.5, 67], [23, 41], [47, 28], [87, 28.5], [117, 11],
] as const;

/** A closed smooth line through the points (Catmull-Rom as cubic curves). */
const smooth = (pts: readonly (readonly [number, number])[]): string => {
  const n = pts.length;
  const f = (v: number) => Math.round(v * 10) / 10;
  let d = `M${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [pts[(i + n - 1) % n]!, pts[i]!, pts[(i + 1) % n]!, pts[(i + 2) % n]!];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}`;
  }
  return `${d}Z`;
};
const POOL = smooth(EDGE);

/** One wave across the pool at height `y`, left to right or back. */
const wave = (y: number, back = false): string => {
  const pts = Array.from({ length: 27 }, (_, i) => i * 12).map((x) => `${x} ${Math.round((y - 7 * Math.cos((2 * Math.PI * (x - 37)) / 162)) * 10) / 10}`);
  return (back ? pts.reverse() : pts).join("L");
};

const DROPS = [[10, 22, 11], [55, 14, 5], [290, 12, 6.6], [27, 249, 12.4], [279, 256, 8.8], [301, 234, 4.6]] as const;

export function FloodPool() {
  const box = usePerformanceBox();
  const colour = lastPaint.current ?? (box.outcome.result === "win" ? 3 : 1);
  const parts = partsOf(box).slice(0, 4);
  const deep = 97 / Math.max(1, parts.length);
  const lines = useMemo(() => Array.from({ length: parts.length + 1 }, (_, i) => 109 + i * deep), [parts.length, deep]);
  // The names sway with the waves, as drawn.
  const sway = parts.length === 2 ? [0, 13] : [2, -20, 1, 0];
  return (
    <section className="la-box fld-pool" data-pool={colour % 6} data-still={box.still || undefined} style={{ width: W, height: H }} aria-label="Round score">
      <div className="fld-pool-body">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <linearGradient id="fld-pool-face" x1="0.3" y1="0" x2="0.62" y2="1">
              <stop offset="0" className="fld-s1" />
              <stop offset="0.27" className="fld-s2" />
              <stop offset="0.72" className="fld-s3" />
              <stop offset="1" className="fld-s4" />
            </linearGradient>
            <clipPath id="fld-pool-clip">
              <path d={POOL} />
            </clipPath>
            <radialGradient id="fld-pool-drop" cx="0.4" cy="0.35" r="0.7">
              <stop offset="0" className="fld-d1" />
              <stop offset="0.55" className="fld-d2" />
              <stop offset="1" className="fld-d3" />
            </radialGradient>
          </defs>
          <path d={POOL} className="fld-pool-shadow" />
          <path d={POOL} fill="url(#fld-pool-face)" />
          <g clipPath="url(#fld-pool-clip)">
            {parts.map((part, i) => (
              <path key={part.name} className="fld-pool-band" data-band={i} d={`M${wave(lines[i]!)}L${wave(lines[i + 1]!, true)}Z`} />
            ))}
            {lines.map((y) => (
              <path key={y} className="fld-pool-line" d={`M${wave(y)}`} />
            ))}
          </g>
          <path d={POOL} className="fld-pool-rim" clipPath="url(#fld-pool-clip)" />
          <path d={POOL} className="fld-pool-edge" />
          <path className="fld-pool-shine" d="M117 28Q152 0 184 23" />
          <path className="fld-pool-shine" d="M35 80Q30 40 72 42.5" />
          {DROPS.map(([x, y, r]) => (
            <g key={x}>
              <ellipse className="fld-pool-under" cx={x + 1} cy={y + r * 0.9} rx={r * 1.2} ry={r * 0.9} />
              <circle cx={x} cy={y} r={r} fill="url(#fld-pool-drop)" />
              <circle className="fld-pool-spark" cx={x - r * 0.35} cy={y - r * 0.4} r={r * 0.24} />
            </g>
          ))}
        </svg>
      </div>
      <div className="fld-pool-words">
        <BoxAt x={155} y={37} className="fld-pool-title">
          Round score
        </BoxAt>
        <BoxAt x={155} y={72} className={`fld-pool-total${box.score.pending ? " fld-pool-wait" : ""}`}>
          {box.score.text}
        </BoxAt>
        {parts.map((part, i) => (
          <div key={part.name} className="fld-pool-part" style={{ top: lines[i]! + deep / 2 - 0.5 } as CSSProperties}>
            <span style={{ left: 113 + (sway[i] ?? 0) }}>{part.name}</span>
            <b data-fact={factOf(part)}>{part.text}</b>
          </div>
        ))}
        <BoxAt x={155} y={221} w={200} className="fld-pool-result">
          {box.line}
        </BoxAt>
        <BoxButton box={box} x={155} y={261} w={160} h={48} className="fld-pool-go" />
      </div>
    </section>
  );
}

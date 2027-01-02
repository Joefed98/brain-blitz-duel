/**
 * Colour Flood's finishes (signed December 2026), drawn on the board where the round ended.
 * Win, 3.8 s: the last colour runs out from the last patch, rings ride out from it, a band of light crosses the paint and
 * the surface settles into slow ripples. Loss, 3.8 s: a drop beads on every patch the flood never reached and is ringed,
 * the light goes down and a wave ebbs over the board. Reduced motion and the box hold the settled last frame.
 * Look: src/polish-logic/flood.css; the clock is looksA/play.tsx useLookFinish.
 */
import { useId, type CSSProperties } from "react";

import { floodPatches, floodPlan } from "./floodPatches";
import { paintOf } from "./paints";

const fin = (name: string, start: number, length: number, ease?: string): CSSProperties => ({ "--a": name, "--d": `${start}ms`, "--t": `${length}ms`, ...(ease ? { "--e": ease } : {}) }) as CSSProperties;

/** The ripples over the lower part of the board: eleven lines, as signed on a 376 x 678 board. */
function Waves({ w, h, start }: { w: number; h: number; start: number }) {
  const s = h / 678;
  const x = (n: number) => (n / 376) * w;
  return (
    <g className="fld-waves">
      {Array.from({ length: 11 }, (_, i) => {
        const y = (456 + 18.2 * i) * s;
        const a = 22 * s;
        return <path key={i} className="la-fin" style={fin("fld-wave", start + (10 - i) * 70, 900)} d={`M0 ${y + a * 0.9}C${x(48)} ${y - a * 0.55} ${x(120)} ${y - a * 0.5} ${x(178)} ${y + a * 0.72}S${x(318)} ${y + a * 2.6} ${w} ${y + a * 0.95}`} />;
      })}
    </g>
  );
}

export function FloodWin({ w, h, heart }: { w: number; h: number; heart: [number, number] }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = Math.min(1, h / 678);
  return (
    <div className="fld-finish" aria-hidden="true">
      <span className="fld-band la-fin" style={fin("fld-band", 700, 1_100, "cubic-bezier(0.3, 0, 0.3, 1)")} />
      <span className="fld-glow la-fin" style={{ ...fin("fld-flash", 200, 2_300, "linear"), left: heart[0], top: heart[1], width: 130, height: 104, opacity: 0 }} />
      <span className="fld-glow la-fin" style={{ ...fin("la-in", 1_900, 900), left: w * 0.24, top: h * 0.72, width: w * 0.78, height: h * 0.46 }} />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <clipPath id={`${uid}c`}>
            <rect width={w} height={h} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${uid}c)`}>
          {Array.from({ length: 5 }, (_, i) => (
            <ellipse key={i} className="fld-ring la-fin" cx={heart[0]} cy={heart[1]} rx={43 * (i + 1)} ry={29.7 * (i + 1)} style={fin("fld-ring", 220 + i * 120 + i * i * 18, 2_100)} />
          ))}
          <g className="fld-pools la-fin" style={fin("la-in", 1_200, 700)}>
            <ellipse cx={w * 0.902} cy={305 * (h / 678)} rx={28.5} ry={11.5 * Math.max(0.6, s)} />
            <ellipse cx={w * 0.868} cy={333 * (h / 678)} rx={39} ry={17 * Math.max(0.6, s)} />
            <ellipse cx={w * 0.837} cy={360 * (h / 678)} rx={50} ry={23 * Math.max(0.6, s)} />
          </g>
          <Waves w={w} h={h} start={1_900} />
        </g>
      </svg>
    </div>
  );
}

export function FloodLoss({ w, h, cols, grid, held }: { w: number; h: number; cols: number; grid: readonly number[]; held: ArrayLike<number> }) {
  const plan = floodPlan(cols, Math.max(1, Math.round(grid.length / cols)), w, h);
  const dry = floodPatches(grid, plan, held).filter((p) => !held[p.cells[0]!]);
  const r = Math.min(5, plan.th * 0.24);
  return (
    <div className="fld-finish" aria-hidden="true">
      <span className="fld-glow fld-ebb la-fin" style={{ ...fin("la-in", 1_900, 900), left: w * 0.8, top: h * 0.7, width: w * 0.8, height: h * 0.42 }} />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <radialGradient id="fld-halo">
            <stop offset="0" stopColor="#fff" stopOpacity="0.4" />{/* design-lint-ignore: game art (a ringed drop) */}
            <stop offset="1" stopColor="#fff" stopOpacity="0" />{/* design-lint-ignore: game art (a ringed drop) */}
          </radialGradient>
          <radialGradient id="fld-glass" cx="0.4" cy="0.36" r="0.7">
            <stop offset="0" stopColor="#fff" stopOpacity="0.42" />{/* design-lint-ignore: game art (a drop of clear glass) */}
            <stop offset="0.6" stopColor="#fff" stopOpacity="0.16" />{/* design-lint-ignore: game art (a drop of clear glass) */}
            <stop offset="1" stopColor="#fff" stopOpacity="0.02" />{/* design-lint-ignore: game art (a drop of clear glass) */}
          </radialGradient>
        </defs>
        {dry.map((p) => {
          // The drop stands on the patch's first square, top row first.
          const c = Math.min(...p.cells);
          const x = (c % cols) * plan.px + plan.tw / 2;
          const y = Math.floor(c / cols) * plan.py + plan.th / 2;
          const late = 120 + ((x + y) / (w + h)) * 500;
          return (
            <g key={c}>
              <circle className="fld-halo la-fin" cx={x} cy={y} r={r * (dry.length === 1 ? 6 : 4)} style={{ ...fin("fld-flash", late + 500, dry.length === 1 ? 2_400 : 1_900, "linear"), opacity: 0 }} />
              <g className="fld-bead la-fin" style={fin("fld-bead", late, 360)}>
                <circle cx={x + 0.3} cy={y + 1.1} r={r * 1.52} className="fld-bead-seat" />
                <circle cx={x} cy={y} r={r * 1.46} fill={paintOf(p.colour).mid} />
                <circle cx={x} cy={y} r={r * 1.46} className="fld-bead-glass" />
                <circle cx={x - r * 0.5} cy={y - r * 0.5} r={r * 0.5} className="fld-bead-lit" />
              </g>
              <circle className="fld-bead-ring la-fin" cx={x} cy={y} r={r * 1.55} style={fin("fld-bead-ring", late + 500, 1_700)} />
            </g>
          );
        })}
        <Waves w={w} h={h} start={1_900} />
      </svg>
    </div>
  );
}

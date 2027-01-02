/**
 * Island Link's finish, played on the board (signed December 2026; 3.9 s won, 3.8 s lost).
 *  - Won: the last span sets off a chain of lanterns. Each island springs up and flashes gold, each span lights from the
 *    near shore to the far one, sunbeams open and a small boat raises its sail and crosses the open water.
 *  - Out of time: lanterns light along the spans that stand and go no further; rings spread where a span is still missing,
 *    the boat stays furled and the board falls to moonlight.
 * Every part is a CSS animation started from the moment's own clock (looksA/play.tsx useLookFinish); the resting style is
 * the settled last frame. It observes the board and writes nothing.
 */
import { useMemo, type CSSProperties } from "react";

import type { BridgePair } from "@/lib/duel/bridges";
import type { BridgesIsland } from "@/lib/duel/types";
import { spanOf, type IslandGeometry, type Span } from "./IslandBoard";

export interface IslandFinishState {
  win: boolean;
  /** The last pair changed, where the chain starts. */
  from: number | null;
  /** The screen under the header, in the board's own px. */
  area: { x: number; y: number; w: number; h: number };
}

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const anim = (name: string, start: number, length: number, more: Record<`--${string}`, string | number> = {}): Vars => ({ "--a": name, "--d": `${Math.round(start)}ms`, "--t": `${Math.round(length)}ms`, ...more });

/** How many steps from the last span each island stands, over the spans built. */
function steps(islands: readonly BridgesIsland[], pairs: readonly BridgePair[], counts: readonly number[], from: number | null): number[] {
  const out = islands.map(() => -1);
  const built = pairs.map((_, i) => i).filter((i) => (counts[i] ?? 0) > 0);
  const first = from !== null && (counts[from] ?? 0) > 0 ? from : built[built.length - 1];
  if (first === undefined) return out.map(() => 0);
  let edge = [pairs[first]!.a, pairs[first]!.b];
  for (const i of edge) out[i] = 0;
  for (let d = 1; edge.length; d++) {
    const next: number[] = [];
    for (const i of built) {
      const { a, b } = pairs[i]!;
      for (const [x, y] of [[a, b], [b, a]] as const) {
        if (edge.includes(x) && out[y] === -1) {
          out[y] = d;
          next.push(y);
        }
      }
    }
    edge = next;
  }
  return out.map((d) => Math.max(0, d));
}

/** The widest open water on the board: where the boat sails. */
function openWater(g: IslandGeometry, size: number, islands: readonly BridgesIsland[], pairs: readonly BridgePair[], counts: readonly number[]): { x: number; y: number; w: number; h: number } {
  const N = size * 2;
  const [ux, uy] = [g.px / 2, g.py / 2];
  const taken = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const block = (x0: number, y0: number, x1: number, y1: number) => {
    for (let r = Math.max(0, Math.floor(y0 / uy)); r < Math.min(N, Math.ceil(y1 / uy)); r++) for (let c = Math.max(0, Math.floor(x0 / ux)); c < Math.min(N, Math.ceil(x1 / ux)); c++) taken[r]![c] = true;
  };
  const m = g.r * 0.7;
  for (const isl of islands) {
    const [x, y] = g.at(isl.cell);
    block(x - m, y - m, x + m, y + m);
  }
  pairs.forEach((p, i) => {
    if ((counts[i] ?? 0) === 0) return;
    const s = spanOf(g, islands, p);
    block(Math.min(s.x1, s.x2) - 1, Math.min(s.y1, s.y2) - 1, Math.max(s.x1, s.x2) + 1, Math.max(s.y1, s.y2) + 1);
  });
  let best = { x: 0, y: 0, w: g.px * 2, h: g.py };
  let score = 0;
  for (let c0 = 0; c0 < N; c0++) {
    const run = new Array<number>(N).fill(0);
    for (let r = 0; r < N; r++) while (c0 + run[r]! < N && !taken[r]![c0 + run[r]!]) run[r]!++;
    for (let r0 = 0; r0 < N; r0++) {
      let wide = N;
      for (let r1 = r0; r1 < N && (wide = Math.min(wide, run[r1]!)) > 0; r1++) {
        const w = wide * ux;
        const h = (r1 - r0 + 1) * uy;
        const s = Math.min(w / 190, 1.4) * Math.min(h / 100, 1.3);
        if (s > score) {
          score = s;
          best = { x: c0 * ux, y: r0 * uy, w, h };
        }
      }
    }
  }
  return best;
}

/** Points along a span for its lanterns, about 40 px apart, never on an island. */
function lamps(s: Span, gap: number): [number, number][] {
  const long = Math.abs(s.x2 - s.x1) + Math.abs(s.y2 - s.y1);
  const n = Math.max(1, Math.floor((long + 8) / gap));
  return Array.from({ length: n }, (_, k) => {
    const f = (k + 0.5) / n;
    return [s.x1 + (s.x2 - s.x1) * f, s.y1 + (s.y2 - s.y1) * f];
  });
}

function Lantern() {
  return (
    <>
      <path d="M-1.4 -8.6h2.8v2h-2.8z M-6 -6.8h12v2h-12z M-6 4.6h12v1.8h-12z" fill="#FFC94A" />{/* design-lint-ignore: game art (a lantern) */}
      <rect x="-5" y="-4.8" width="10" height="9.4" rx="1.6" fill="#E08A1E" />{/* design-lint-ignore: game art (a lantern) */}
      <rect x="-2.6" y="-4.6" width="5.2" height="9" rx="1.4" fill="#FFFBE0" />{/* design-lint-ignore: game art (a lantern) */}
    </>
  );
}

/** A small car on a span, pointing along +x. */
function Car({ red }: { red: boolean }) {
  return (
    <>
      <path d="M6 -3L15 -5.5V5.5L6 3Z" fill="#FFF3A8" opacity="0.5" />{/* design-lint-ignore: game art (headlights) */}
      <rect x="-7" y="-4.4" width="14" height="8.8" rx="2.4" fill={red ? "#D5342C" : "#F0E7D2"} stroke="#231512" strokeWidth="0.8" />{/* design-lint-ignore: game art (a car) */}
      <rect x="0.4" y="-3.2" width="3" height="6.4" rx="0.8" fill="#5FB7D8" />{/* design-lint-ignore: game art (a car's glass) */}
      <rect x="-5.2" y="-3" width="2" height="6" rx="0.8" fill="#2B4B60" />{/* design-lint-ignore: game art (a car's glass) */}
    </>
  );
}

function Hull({ dark = false }: { dark?: boolean }) {
  if (dark) return <path d="M-29 -8H29L19 7H-18Z" fill="#54201C" />; // design-lint-ignore: game art (the boat at dusk)
  return (
    <>
      <path d="M-27 -7Q0 -1.5 28 -9Q26 2 16 6.5L-13 6.5Q-20 1 -27 -7Z" fill="url(#il-hull)" />
      <path d="M-27 -7Q0 -1.5 28 -9" fill="none" stroke="#FFE3B0" strokeWidth="2.6" strokeLinecap="round" />{/* design-lint-ignore: game art (the boat's rail) */}
    </>
  );
}

function Boat({ sail }: { sail: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id="il-hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F07A3C" />{/* design-lint-ignore: game art (the boat) */}
          <stop offset="1" stopColor="#8E2412" />{/* design-lint-ignore: game art (the boat) */}
        </linearGradient>
        <linearGradient id="il-sail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.35" stopColor="#FFFDF2" />{/* design-lint-ignore: game art (the sail) */}
          <stop offset="1" stopColor="#FFD98C" />{/* design-lint-ignore: game art (the sail) */}
        </linearGradient>
        <linearGradient id="il-jib" x1="1" y1="1" x2="0" y2="0.4">
          <stop offset="0" stopColor="#FFFFFF" />{/* design-lint-ignore: game art (the sail) */}
          <stop offset="1" stopColor="#9FD8F2" />{/* design-lint-ignore: game art (the sail) */}
        </linearGradient>
      </defs>
      {sail ? (
        <>
          <ellipse cx="-1" cy="6" rx="30" ry="4.6" fill="#1FA3BA" opacity="0.85" />{/* design-lint-ignore: game art (lit water) */}
          <path className="il-wake" d="M-72 -16Q-40 -15 -8 -9M-72 -12Q-40 -12 -10 -8M-72 -7.5Q-40 -8.5 -12 -7M-67 9Q-30 12 4 6M-67 15.5Q-28 16 8 6M-67 22Q-20 20 12 6" />
        </>
      ) : null}
      <Hull dark={!sail} />
      <path d={sail ? "M-6 -52V-7" : "M-2 -26V-7"} stroke={sail ? "#5C2A1C" : "#C9CBD6"} strokeWidth="2" />{/* design-lint-ignore: game art (the mast) */}
      {sail ? (
        <>
          <path d="M-6.6 -52V-42.5L-24 -46.6Z" fill="#FF6840" />{/* design-lint-ignore: game art (the flag) */}
          <path d="M-3.8 -47.5Q8 -28 23 -15L-3.8 -12.4Z" fill="url(#il-sail)" />
          <path d="M-9 -38.5Q-11 -21 -27 -13.4L-9 -11.6Z" fill="url(#il-jib)" />
          <path d="M-18 6.6Q12 9 31 -5.4" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />{/* design-lint-ignore: game art (the bow's wave) */}
        </>
      ) : (
        <path d="M-1 -26L26 -14L-1 -10Z" fill="#C9CBD6" />// design-lint-ignore: game art (the furled sail)
      )}
    </>
  );
}

/** Rings on the water, seen across it. */
function Rings({ r, n, name, start, length = 900 }: { r: number; n: number; name?: string; start?: number; length?: number }) {
  return (
    <g className={name ? "il-rings la-fin" : "il-rings"} style={name ? anim(name, start ?? 0, length) : undefined}>
      {Array.from({ length: n }, (_, k) => (
        <ellipse key={k} rx={(r * (k + 1)) / n} ry={(r * (k + 1) * 0.36) / n} />
      ))}
    </g>
  );
}

// Where each beam leaves the top, as a share of the sea's width (measured from the signed picture).
const BEAMS_WIN = [0.013, 0.192, 0.372, 0.551, 0.731];
const BEAMS_LOSS = [0.428, 0.523, 0.618, 0.713, 0.81];

export function IslandFinish({
  g,
  size,
  islands,
  pairs,
  counts,
  finish,
  uid,
}: {
  g: IslandGeometry;
  size: number;
  islands: readonly BridgesIsland[];
  pairs: readonly BridgePair[];
  counts: readonly number[];
  finish: IslandFinishState;
  uid: string;
}) {
  const { win, from, area } = finish;
  const plan = useMemo(() => {
    const at = steps(islands, pairs, counts, from);
    const far = Math.max(1, ...at);
    const pace = Math.min(win ? 430 : 240, (win ? 2_050 : 1_000) / far);
    const spans = pairs.flatMap((p, i) => {
      const k = counts[i] ?? 0;
      if (!k) return [];
      const s = spanOf(g, islands, p);
      const back = at[p.a]! > at[p.b]!;
      const line: Span = back ? { x1: s.x2, y1: s.y2, x2: s.x1, y2: s.y1 } : s;
      return [{ i, k, p, line, start: 160 + Math.min(at[p.a]!, at[p.b]!) * pace }];
    });
    return { at, pace, spans, water: openWater(g, size, islands, pairs, counts) };
  }, [g, size, islands, pairs, counts, from, win]);

  // Out of time: the first few pairs whose two islands both still wait for a span and could have had it.
  const gaps = useMemo(() => {
    if (win) return [];
    const left = islands.map((isl, i) => isl.n - pairs.reduce((n, p, j) => n + (p.a === i || p.b === i ? (counts[j] ?? 0) : 0), 0));
    const seen = new Set<number>();
    const mid = (p: BridgePair) => {
      const s = spanOf(g, islands, p);
      return { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 };
    };
    const out: { x: number; y: number }[] = [];
    pairs.forEach((p, i) => {
      if (out.length >= 3 || (counts[i] ?? 0) > 1 || left[p.a]! <= 0 || left[p.b]! <= 0 || seen.has(p.a) || seen.has(p.b)) return;
      const c = mid(p);
      const over = (counts[i] ?? 0) === 0 && pairs.some((q, j) => {
        if ((counts[j] ?? 0) === 0 || q.horizontal === p.horizontal) return false;
        const [s, t] = [spanOf(g, islands, p), spanOf(g, islands, q)];
        const [h, v] = p.horizontal ? [s, t] : [t, s];
        return v.x1 > Math.min(h.x1, h.x2) && v.x1 < Math.max(h.x1, h.x2) && h.y1 > Math.min(v.y1, v.y2) && h.y1 < Math.max(v.y1, v.y2);
      });
      if (over) return;
      seen.add(p.a);
      seen.add(p.b);
      out.push(c);
    });
    return out;
  }, [win, islands, pairs, counts, g]);

  const { water } = plan;
  const boat = Math.max(0.5, Math.min(1.05, water.w / 150, water.h / 82));
  const sail = { x0: water.x + Math.min(water.w * 0.34, 74 * boat + 6), x1: water.x + water.w - Math.min(water.w * 0.3, 36 * boat), y: water.y + water.h / 2 + 18 * boat };
  const beams = (win ? BEAMS_WIN : BEAMS_LOSS).map((f, k) => {
    const x = area.x + area.w * f;
    const top = 9;
    const lean = area.w * (win ? 0.332 : 0.08 + k * 0.098);
    const foot = area.w * (win ? 0.147 : 0.302);
    return `M${x} ${area.y}h${top}L${x + lean + foot} ${area.y + area.h}h${-foot}Z`;
  });

  return (
    <g className={`il-fin ${win ? "il-fin-win" : "il-fin-loss"}`} aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id={`${uid}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={win ? "#F3E6C3" : "#98DEFE"} stopOpacity={win ? 0.25 : 0.39} />{/* design-lint-ignore: game art (light) */}
          <stop offset="0.12" stopColor={win ? "#F3E6C3" : "#98DEFE"} stopOpacity={win ? 0.37 : 0.337} />{/* design-lint-ignore: game art (light) */}
          <stop offset="0.88" stopColor={win ? "#F3E6C3" : "#98DEFE"} stopOpacity={win ? 0.026 : 0} />{/* design-lint-ignore: game art (light) */}
        </linearGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor="#FFF3C0" stopOpacity="0.9" />{/* design-lint-ignore: game art (lantern light) */}
          <stop offset="0.45" stopColor="#FFDC84" stopOpacity="0.42" />{/* design-lint-ignore: game art (lantern light) */}
          <stop offset="1" stopColor="#FFC93C" stopOpacity="0" />{/* design-lint-ignore: game art (lantern light) */}
        </radialGradient>
        <radialGradient id={`${uid}-halo`}>
          <stop offset="0.5" stopColor="#FFE9A8" stopOpacity="0.62" />{/* design-lint-ignore: game art (a lit island's light on the water) */}
          <stop offset="0.72" stopColor="#FFDF90" stopOpacity="0.3" />{/* design-lint-ignore: game art (a lit island's light on the water) */}
          <stop offset="1" stopColor="#FFDF90" stopOpacity="0" />{/* design-lint-ignore: game art (a lit island's light on the water) */}
        </radialGradient>
        <radialGradient id={`${uid}-sheen`}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.62" />{/* design-lint-ignore: game art (a flash on a coin) */}
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />{/* design-lint-ignore: game art (a flash on a coin) */}
        </radialGradient>
        <linearGradient id={`${uid}-coin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF3A6" />{/* design-lint-ignore: game art (an island lit gold) */}
          <stop offset="0.5" stopColor="#FFD24A" />{/* design-lint-ignore: game art (an island lit gold) */}
          <stop offset="1" stopColor="#F3A71F" />{/* design-lint-ignore: game art (an island lit gold) */}
        </linearGradient>
        <linearGradient id={`${uid}-bright`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E6FCE0" />{/* design-lint-ignore: game art (an island at rest, won) */}
          <stop offset="0.5" stopColor="#A2FFE0" />{/* design-lint-ignore: game art (an island at rest, won) */}
          <stop offset="1" stopColor="#5FDDC0" />{/* design-lint-ignore: game art (an island at rest, won) */}
        </linearGradient>
      </defs>
      {win ? (
        <>
          <g className="il-boat la-fin" style={anim("il-sail", 260, 3_300, { "--x0": `${sail.x0}px`, "--x1": `${sail.x1}px`, "--y0": `${sail.y - 8 * boat}px`, "--y1": `${sail.y + 6 * boat}px`, "--s": boat })}>
            <Boat sail />
          </g>
          {plan.spans.map(({ i, line, start, p }, n) => {
            const wait = Math.max(200, start - 40);
            const turn = (Math.atan2(line.y2 - line.y1, line.x2 - line.x1) * 180) / Math.PI;
            return start > 300 ? (
              <g key={`c${i}`} transform={`translate(${line.x2} ${line.y2}) rotate(${turn + 180})`}>
                <g className="il-car la-fin" style={anim("il-drive", 60, wait, { "--far": `${(Math.abs(line.x2 - line.x1) + Math.abs(line.y2 - line.y1)) * 0.8}px` })}>
                  <Car red={(n + (p.horizontal ? 1 : 0)) % 2 === 0} />
                </g>
              </g>
            ) : null;
          })}
          {plan.spans.map(({ i, k, line, start, p }) => {
            const flat = p.horizontal;
            const len = plan.pace;
            return (
              <g key={`s${i}`}>
                <line className="il-lit-wash la-fin" pathLength={1} {...line} strokeWidth={k >= 2 ? 13 : 11.5} style={anim("il-run", start, len)} />
                <line className="il-lit-glow la-fin" pathLength={1} {...line} style={anim("il-run", start, len)} />
                <line className="il-lit-line la-fin" pathLength={1} {...line} style={anim("il-run", start, len)} />
                {lamps(line, 40).map(([x, y], j, all) => {
                  const t = start + ((j + 0.5) / all.length) * len;
                  return (
                    <g key={j} transform={`translate(${x} ${flat ? y - 5 : y})`}>
                      <g className="la-fin" style={anim("la-in", t, 120)}>
                        <circle r={21} fill={`url(#${uid}-glow)`} opacity="0.9" />
                        <Lantern />
                      </g>
                      <path className="il-star la-fin" d="M0 -15L1.4 -1.4L15 0L1.4 1.4L0 15L-1.4 1.4L-15 0L-1.4 -1.4Z" style={anim("il-flash", t, 620)} />
                    </g>
                  );
                })}
              </g>
            );
          })}
          {islands.map((isl, i) => {
            const [x, y] = g.at(isl.cell);
            const { r } = g;
            const t = 160 + plan.at[i]! * plan.pace;
            const up = r * (plan.at[i] === 0 ? 0.8 : 0.62);
            return (
              <g key={isl.cell} transform={`translate(${x} ${y})`}>
                <g className="la-fin" style={anim("la-in", t, 60)}>
                  <circle r={r * 1.75} fill={`url(#${uid}-halo)`} />
                  <circle cy={1.4} r={r + 0.4} fill="#8A4A14" />{/* design-lint-ignore: game art (under a lit island) */}
                  {/* The coins under it: each springs a little less than the one above, so the stack opens and shuts. */}
                  {[0.04, 0.24, 0.44, 0.64, 0.84].map((f) => (
                    <g key={f} className="la-fin" style={anim("il-hop", t, 640, { "--up": `${-up * f}px` })}>
                      <circle r={r - 0.4} fill="#E9971F" stroke="#FFE28A" strokeWidth="1.1" />{/* design-lint-ignore: game art (a lit island's side) */}
                    </g>
                  ))}
                  <g className="il-coin la-fin" style={anim("il-hop", t, 640, { "--up": `${-up}px` })}>
                    <circle r={r} fill="#F6B93E" stroke="#B5670F" strokeWidth="0.8" />{/* design-lint-ignore: game art (a lit rim) */}
                    <circle r={r - 1.7} fill="none" stroke="#FFF0B4" strokeWidth="1.7" />{/* design-lint-ignore: game art (a lit rim) */}
                    <circle r={r - 3.4} fill="#E58E16" />{/* design-lint-ignore: game art (a lit rim) */}
                    <circle r={r - 6} fill={`url(#${uid}-bright)`} />
                    <circle className="il-gold la-fin" r={r - 5} fill={`url(#${uid}-coin)`} style={anim("il-cool", 2_750, 520)} />
                    <circle className="il-star la-fin" cx={-r * 0.36} cy={-r * 0.42} r={r * 0.5} fill={`url(#${uid}-sheen)`} style={anim("il-flash", t, 900)} />
                    <text className="il-num il-num-lit" dy="0.355em" textAnchor="middle" fontSize={Math.max(16, r * 0.78)}>
                      {isl.n}
                    </text>
                    <g className="il-star la-fin" style={anim("il-flash", t, 760)}>
                      <path d={`M0 ${-r * 0.75}L1.6 -1.6L${r * 0.75} 0L1.6 1.6L0 ${r * 0.75}L-1.6 1.6L${-r * 0.75} 0L-1.6 -1.6Z`} transform={`translate(${-r * 0.5} ${-r * 0.66})`} />
                      <path className="il-rays" d={[-65, -25, 15, 60, 115, 160, 205, 250].map((a) => { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `M${(c * r * 1.2).toFixed(1)} ${(s * r * 1.2).toFixed(1)}L${(c * r * 1.46).toFixed(1)} ${(s * r * 1.46).toFixed(1)}`; }).join("")} />
                    </g>
                  </g>
                </g>
              </g>
            );
          })}
          <g className="il-beams la-fin" style={anim("il-beams", 1_750, 1_300)}>
            {beams.map((d, k) => (
              <path key={k} d={d} fill={`url(#${uid}-beam)`} />
            ))}
          </g>
        </>
      ) : (
        <>
          <rect className="il-dusk la-fin" x={area.x - 4} y={area.y} width={area.w + 8} height={area.h} style={anim("la-in", 1_300, 1_500)} />
          {plan.spans.map(({ i, line, start, p }) =>
            lamps(line, p.horizontal ? 22 : 40).map(([x, y], j, all) => (
              <g key={`${i}-${j}`} transform={`translate(${x} ${y})`}>
                <g className="il-ember la-fin" style={anim("il-ember", start + (j / all.length) * plan.pace, 2_600)}>
                  <circle r={8.5} fill={`url(#${uid}-glow)`} />
                  <circle r={2.1} fill="#FFF6D2" />{/* design-lint-ignore: game art (a lantern seen from above) */}
                </g>
              </g>
            )),
          )}
          {gaps.map((c, k) => (
            <g key={k} transform={`translate(${c.x} ${c.y})`}>
              <Rings r={gaps.length === 1 ? 44 : 34} n={3} name="il-ring" start={700 + k * 240} length={gaps.length === 1 ? 2_100 : 1_500} />
            </g>
          ))}
          <g transform={`translate(${sail.x0 + (sail.x1 - sail.x0) * 0.4} ${water.y + water.h / 2})`}>
            <g className="la-fin" style={anim("la-in", 0, 260)}>
              <Rings r={20} n={3} />
              <Rings r={Math.min(88, water.w * 0.46)} n={11} name="il-ring" start={1_200} length={1_900} />
              <g transform="scale(0.44)">
                <Boat sail={false} />
              </g>
            </g>
          </g>
          <g className="il-beams la-fin" style={anim("il-beams", 1_500, 1_500)}>
            {beams.map((d, k) => (
              <path key={k} d={d} fill={`url(#${uid}-beam)`} />
            ))}
          </g>
        </>
      )}
    </g>
  );
}

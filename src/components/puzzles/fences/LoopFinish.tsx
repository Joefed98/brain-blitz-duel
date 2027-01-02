/**
 * Loopline's finishes (signed December 2026), drawn on the board where the round ended.
 * Win, 3.8 s: the last line closes; light races round the loop from it and turns the wire and its pegs gold; then the
 * ground inside the loop rises, lit gold. Loss, 3.2 s: a pulse runs out along the wire to its open ends, which flare and
 * stay marked; the missing edges stay dark. Every part is a CSS animation started from the moment's own clock
 * (looksA/play.tsx useLookFinish); the resting style is the settled last frame. Look: src/polish-logic/fences.css.
 */
import { useMemo } from "react";

import { FENCES_LINE, cellLineCount, dotEdges, edgeDots, isSingleLoop } from "@/lib/duel/fences";
import { dotXY, fencesDotDegrees, insideLoop, type LoopGeo, type Vars } from "./LoopBoard";

const anim = (name: string, start: number, length: number, more: Record<`--${string}`, string | number> = {}): Vars =>
  ({ "--a": name, "--d": `${Math.round(start)}ms`, "--t": `${Math.round(length)}ms`, ...more }) as Vars;

/** The win's race round the loop. */
const RACE = { at: 160, ms: 1_150 };
const RISE = { at: 1_700, ms: 900 };

/** The loop's pegs in order round it, starting along `from` (its lowest line without one). */
export function loopDots(size: number, lines: readonly number[], from: number | null): number[] | null {
  if (!isSingleLoop(size, lines)) return null;
  const set = new Set(lines);
  const first = from !== null && set.has(from) ? from : Math.min(...lines);
  const [start, second] = edgeDots(size, first);
  const out = [start, second];
  let prev = first;
  let dot = second;
  while (dot !== start && out.length <= lines.length + 1) {
    const next = dotEdges(size, dot).find((e) => e !== prev && set.has(e));
    if (next === undefined) return null;
    const [p, q] = edgeDots(size, next);
    dot = p === dot ? q : p;
    prev = next;
    out.push(dot);
  }
  out.pop();
  return out;
}

const linesOf = (states: readonly number[]) => states.flatMap((s, e) => (s === FENCES_LINE ? [e] : []));

/** The ground inside the loop, under the numbers. */
export function LoopGround({ geo, states, from }: { geo: LoopGeo; states: readonly number[]; from: number | null }) {
  const path = useMemo(() => {
    const dots = loopDots(geo.size, linesOf(states), from);
    if (!dots) return null;
    const round = (dx: number, dy: number) => `${dots.map((d, i) => { const [x, y] = dotXY(geo, d); return `${i ? "L" : "M"}${x + dx} ${y + dy}`; }).join("")}Z`;
    return { all: round(0, 0), lip: `${round(0, 0)}${round(14, 11)}` };
  }, [geo, states, from]);
  if (!path) return null;
  return (
    <g aria-hidden="true">
      <path d={path.all} className="ll-ground-side la-fin" style={anim("ll-side", RISE.at, RISE.ms)} />
      <path d={path.all} className="ll-ground la-fin" style={anim("la-in", RISE.at, RISE.ms * 0.7)} />
      {/* The risen ground's lit lip: what of it the step behind does not cover, down its left and along its top. */}
      <clipPath id="ll-lip">
        <path d={path.all} />
      </clipPath>
      <path d={path.lip} clipPath="url(#ll-lip)" fillRule="evenodd" className="ll-ground-lip la-fin" style={anim("la-in", RISE.at + RISE.ms * 0.6, RISE.ms * 0.4)} />
    </g>
  );
}

/** A flare at a peg: a glow, a ring and a four-point star that shrink to a small marker. */
function Flare({ x, y, at, settle }: { x: number; y: number; at: number; settle: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle r="38" className="ll-flare-glow la-fin" style={anim("ll-flare-glow", at, settle)} />
      <circle r="7.8" className="ll-flare-ring la-fin" style={anim("ll-flare-ring", at, settle)} />
      <circle r="6.4" className="ll-flare-core la-fin" style={anim("la-in", at, 160)} />
      <path d="M0 -16.5L2.4 -2.4L16.5 0L2.4 2.4L0 16.5L-2.4 2.4L-16.5 0L-2.4 -2.4Z" className="ll-flare-star la-fin" style={anim("ll-flare-star", at, settle)} />
    </g>
  );
}

function FlareInk({ id }: { id: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor="#fff3b0" stopOpacity="0.95" />{/* design-lint-ignore: game art (a flare) */}
      <stop offset="0.35" stopColor="#ffe28a" stopOpacity="0.5" />{/* design-lint-ignore: game art (a flare) */}
      <stop offset="1" stopColor="#ffd25e" stopOpacity="0" />{/* design-lint-ignore: game art (a flare) */}
    </radialGradient>
  );
}

function WinLight({ geo, states, from }: { geo: LoopGeo; states: readonly number[]; from: number | null }) {
  const dots = useMemo(() => loopDots(geo.size, linesOf(states), from), [geo.size, states, from]);
  if (!dots) return null;
  const d = `${dots.map((n, i) => `${i ? "L" : "M"}${dotXY(geo, n).join(" ")}`).join("")}Z`;
  // The pegs stand a cell apart up or across, so each lights by the length run to it.
  const at = [0];
  dots.forEach((n, i) => {
    const [ax, ay] = dotXY(geo, n);
    const [bx, by] = dotXY(geo, dots[(i + 1) % dots.length]!);
    at.push(at[i]! + Math.abs(ax - bx) + Math.abs(ay - by));
  });
  const whole = at[dots.length]!;
  // The pegs standing on the lit ground: off the loop, with an inside cell at their lower right.
  const { size } = geo;
  const lines = new Set(linesOf(states));
  const onLoop = new Set(dots);
  const warm = Array.from({ length: size * size }, (_, c) => c).flatMap((c) => {
    const dot = Math.floor(c / size) * (size + 1) + (c % size);
    return !onLoop.has(dot) && insideLoop(size, c, lines) ? [dot] : [];
  });
  return (
    <g>
      <path d={d} pathLength={1} className="ll-gold-glow la-fin" style={anim("ll-race", RACE.at, RACE.ms, { "--e": "linear" })} />
      <path d={d} pathLength={1} className="ll-gold-glow ll-gold-near la-fin" style={anim("ll-race", RACE.at, RACE.ms, { "--e": "linear" })} />
      <path d={d} pathLength={1} className="ll-gold-glow ll-gold-edge la-fin" style={anim("ll-race", RACE.at, RACE.ms, { "--e": "linear" })} />
      <path d={d} pathLength={1} className="ll-gold la-fin" style={anim("ll-race", RACE.at, RACE.ms, { "--e": "linear" })} />
      <path d={d} className="ll-gold-wide la-fin" style={anim("ll-wide", RACE.at + RACE.ms - 120, 1_000)} />
      <path d={d} pathLength={1} className="ll-gold-core la-fin" style={anim("ll-race", RACE.at, RACE.ms, { "--e": "linear" })} />
      <path d={d} pathLength={1} className="ll-head la-fin" style={anim("ll-head", RACE.at, RACE.ms, { "--e": "linear" })} />
      {dots.map((n, i) => {
        const [x, y] = dotXY(geo, n);
        return <circle key={n} cx={x} cy={y} r={i === 0 ? 6.2 : 4.9} className="ll-gold-peg la-fin" style={anim("la-in", RACE.at + (at[i]! / whole) * RACE.ms, 120)} />;
      })}
      {warm.map((n) => {
        const [x, y] = dotXY(geo, n);
        return <circle key={`w${n}`} cx={x} cy={y} r="7.4" className="ll-warm-peg la-fin" style={anim("la-in", RISE.at, RISE.ms * 0.7)} />;
      })}
      {dots.slice(0, 2).map((n, i) => {
        const [x, y] = dotXY(geo, n);
        return <Flare key={`f${n}`} x={x} y={y} at={i ? 40 : RACE.at + RACE.ms - 80} settle={i ? RACE.at + RACE.ms + 700 : 900} />;
      })}
    </g>
  );
}

function LossLight({ geo, states, clues }: { geo: LoopGeo; states: readonly number[]; clues: readonly number[] }) {
  const { size } = geo;
  const { lines, ends, far, reach, pegs } = useMemo(() => {
    const lines = linesOf(states);
    const deg = fencesDotDegrees(size, lines);
    const ends = [...deg].flatMap(([d, n]) => (n === 1 ? [d] : []));
    // Each line's distance from its nearest open end: the pulse starts deepest in and reaches the ends together.
    const set = new Set(lines);
    const far = new Map<number, number>();
    let edge = ends.flatMap((d) => dotEdges(size, d).filter((e) => set.has(e)));
    for (let k = 0; edge.length; k++) {
      const next: number[] = [];
      for (const e of edge) {
        if (far.has(e)) continue;
        far.set(e, k);
        for (const d of edgeDots(size, e)) next.push(...dotEdges(size, d).filter((o) => set.has(o) && !far.has(o)));
      }
      edge = next;
    }
    const reach = Math.max(0, ...far.values());
    const near = new Map<number, number>();
    for (const e of lines) for (const d of edgeDots(size, e)) near.set(d, Math.max(near.get(d) ?? 0, far.get(e) ?? reach));
    return { lines, ends, far, reach, pegs: [...near].filter(([d]) => !ends.includes(d)) };
  }, [size, states]);
  const step = reach ? Math.min(150, 850 / reach) : 0;
  const set = new Set(lines);
  // Nothing drawn, or a loop closed on the wrong edges: the numbers still unmet carry the marks instead.
  const short = ends.length ? [] : clues.flatMap((n, c) => (n >= 0 && cellLineCount(size, c, set) !== n ? [c] : []));
  return (
    <g>
      {lines.map((e) => {
        const [a, b] = edgeDots(size, e).map((d) => dotXY(geo, d));
        const t = 150 + (reach - (far.get(e) ?? reach)) * step;
        const at = { x1: a![0], y1: a![1], x2: b![0], y2: b![1] };
        return (
          <g key={e}>
            <g className="ll-pulse la-fin" style={anim("ll-pulse", t, 900)}>
              {[27, 21, 15, 10].map((w) => (
                <line key={w} {...at} strokeWidth={w} />
              ))}
            </g>
            <line {...at} className="ll-spent la-fin" style={anim("la-in", t, 300)} />
          </g>
        );
      })}
      {pegs.map(([d, k]) => {
        const [x, y] = dotXY(geo, d);
        return <circle key={`p${d}`} cx={x} cy={y} r="4.7" className="ll-spent-peg la-fin" style={anim("la-in", 150 + (reach - k) * step, 300)} />;
      })}
      {ends.map((d) => {
        const [x, y] = dotXY(geo, d);
        return <Flare key={d} x={x} y={y} at={1_050} settle={ends.length === 2 ? 1_700 : 1_100} />;
      })}
      {short.map((c) => (
        <circle key={c} cx={geo.x0 + ((c % size) + 0.5) * geo.cw} cy={geo.y0 + (Math.floor(c / size) + 0.5) * geo.ch} r="16" className="ll-short la-fin" style={anim("la-in", 700, 500)} />
      ))}
    </g>
  );
}

export function LoopFinish({ win, geo, states, clues, from }: { win: boolean; geo: LoopGeo; states: readonly number[]; clues: readonly number[]; from: number | null }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <FlareInk id="ll-flare" />
      </defs>
      {win ? <WinLight geo={geo} states={states} from={from} /> : <LossLight geo={geo} states={states} clues={clues} />}
    </g>
  );
}

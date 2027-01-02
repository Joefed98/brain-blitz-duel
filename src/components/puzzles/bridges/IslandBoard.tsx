/**
 * Island Link's board (the signed look, December 2026): round gold-rimmed islands on open water, brown timber spans, and
 * a reef's string of floats. A finished island turns from sand to mint; nothing is ticked. Display only: it draws the
 * counts it is given, in the board's own px (`px` across and `py` down a cell), so the play screen, the answer reveal,
 * the intro still and the desktop board share one drawing. Look: src/polish-logic/bridges.css.
 */
import { useId, useMemo, type CSSProperties, type SVGProps } from "react";

import { bridgePairs, islandDegrees, reefPlanks, reefTable, type BridgePair } from "@/lib/duel/bridges";
import type { BridgesIsland, BridgesReef } from "@/lib/duel/types";
import { IslandFinish, type IslandFinishState } from "./IslandFinish";

/** A cell's side where nothing measures the board (the reveal, the intro still, the tiles). */
export const ISLE_CELL = 48;
/** An island's radius against its cell. */
export const ISLE_R = 0.487;

export interface IslandGeometry {
  px: number;
  py: number;
  r: number;
  at: (cell: number) => [number, number];
}

export function islandGeometry(size: number, px: number = ISLE_CELL, py: number = px): IslandGeometry {
  return { px, py, r: px * ISLE_R, at: (cell) => [((cell % size) + 0.5) * px, (Math.floor(cell / size) + 0.5) * py] };
}

export interface Span {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** A pair's span from shore to shore, moved `off` across itself. */
export function spanOf(g: IslandGeometry, islands: readonly BridgesIsland[], p: BridgePair, off = 0): Span {
  const [x1, y1] = g.at(islands[p.a]!.cell);
  const [x2, y2] = g.at(islands[p.b]!.cell);
  const e = g.r - 2;
  return p.horizontal ? { x1: x1 + e, y1: y1 + off, x2: x2 - e, y2: y2 + off } : { x1: x1 + off, y1: y1 + e, x2: x2 + off, y2: y2 - e };
}

/** Half a plank bridge's width: where a double's two spans sit either side of the line. */
const HALF = 6;
const lanes = (k: number) => (k >= 2 ? [-HALF, HALF] : [0]);

/** One span: its shadow on the water, the dark sides, the timber, its lit rail and the stitched boards' ends. */
function Timber({ at, horizontal, wrong = false, lay = false }: { at: Span; horizontal: boolean; wrong?: boolean; lay?: boolean }) {
  const to = (o: number): Span => (horizontal ? { ...at, y1: at.y1 + o, y2: at.y2 + o } : { ...at, x1: at.x1 + o, x2: at.x2 + o });
  return (
    <g className={`il-span ${horizontal ? "il-h" : "il-v"}`} data-lay={lay ? "" : undefined}>
      <line className="il-span-shade il-span-soft" {...at} />
      <line className="il-span-shade" {...at} />
      <line className="il-span-side" {...at} />
      <line className={`bridges-line il-span-deck${wrong ? " logic2-bridge-wrong" : ""}${lay ? " logic2-lay" : ""}`} {...(lay ? { pathLength: 1 } : {})} {...at} />
      <line className="il-span-rail" {...to(-1.5)} />
      <line className="il-span-stitch" {...to(-4.7)} />
      <line className="il-span-stitch" {...to(3.9)} />
    </g>
  );
}

/** A reef: its rope and floats (gold where a span crosses it), and its count straight on the water. */
function Reefs({ g, size, islands, pairs, counts, reefs }: { g: IslandGeometry; size: number; islands: readonly BridgesIsland[]; pairs: readonly BridgePair[]; counts: readonly number[]; reefs: readonly BridgesReef[] }) {
  const table = reefTable(pairs, islands, size, reefs);
  const planks = reefPlanks(table, counts);
  /** Where each reef's count stands: no other reef's float is drawn over it. */
  const labels = reefs.map((reef) => {
    const line = (reef.line + 1) * (reef.across ? g.py : g.px);
    const along = (reef.from + 1) * (reef.across ? g.px : g.py);
    return reef.across ? { x: along, y: line } : { x: line, y: along };
  });
  return (
    <g className="il-reefs">
      {reefs.map((reef, r) => {
        const cell = reef.across ? g.px : g.py;
        const line = (reef.line + 1) * (reef.across ? g.py : g.px);
        const each = Math.max(3, 2 * Math.floor(cell / 32) + 1);
        const step = cell / each;
        const start = reef.from * cell;
        const n = (reef.to - reef.from + 1) * each;
        const crossed = new Set(
          table[r]!.filter((i) => (counts[i] ?? 0) > 0).map((i) => {
            const c = islands[pairs[i]!.a]!.cell;
            return ((reef.across ? c % size : Math.floor(c / size)) - reef.from) * each + (each - 1) / 2;
          }),
        );
        const state = planks[r]! > reef.need ? "over" : planks[r] === reef.need ? "met" : "short";
        const label = start + cell;
        const clear = reef.across ? 19 : 13;
        // Down the screen a reef ends with the last row's islands, clear of the buttons.
        const end = reef.across ? Infinity : (size - 0.5) * g.py + g.r;
        const floats = Array.from({ length: n }, (_, k) => {
          const along = start + (k + 0.5) * step;
          const sway = [0, 2, 0.6, -1.6, 1.4, -0.8][k % 6]!;
          return { k, along, x: reef.across ? along : line + sway * 0.6, y: reef.across ? line + sway : along, gold: crossed.has(k) };
        }).filter((f) => f.gold || (f.along > label + clear && f.along < end && !labels.some((l, k) => k !== r && Math.abs(f.x - l.x) < 18 && Math.abs(f.y - l.y) < 11)));
        const shown = floats.filter((f) => f.along > label + clear);
        const rope = shown.map((f, k) => `${k ? "L" : "M"}${f.x.toFixed(1)} ${f.y.toFixed(1)}`).join("");
        return (
          <g key={r} data-reef={r} data-state={state} aria-label={`Reef: ${planks[r]} of ${reef.need} planks`} role="img">
            <path className="il-rope" d={rope} />
            {floats.map((f) => (
              <g key={f.k} data-reef-crossing={f.gold ? "" : undefined} className={`il-float ${f.gold ? "il-float-gold" : f.k % 2 ? "il-float-red" : "il-float-white"}`}>
                <circle cx={f.x} cy={f.y} r={f.gold ? 4 : 3.7} />
                <circle className="il-float-shine" cx={f.x - 1} cy={f.y - 1.1} r={1.3} />
              </g>
            ))}
            <text className="il-reef-count" x={reef.across ? label : line} y={reef.across ? line : label} dy="0.36em" textAnchor="middle">
              {planks[r]}/{reef.need}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-shade`}>
        <stop offset="0.8" stopColor="#031E2C" stopOpacity="0.72" />{/* design-lint-ignore: game art (an island's shadow) */}
        <stop offset="0.9" stopColor="#031E2C" stopOpacity="0.4" />{/* design-lint-ignore: game art (an island's shadow) */}
        <stop offset="1" stopColor="#031E2C" stopOpacity="0" />{/* design-lint-ignore: game art (an island's shadow) */}
      </radialGradient>
      <linearGradient id={`${uid}-rim`} x1="0.55" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#F3DDB4" />{/* design-lint-ignore: game art (an island's brass rim) */}
        <stop offset="0.24" stopColor="#8E5A22" />{/* design-lint-ignore: game art (an island's brass rim) */}
        <stop offset="0.5" stopColor="#9A6228" />{/* design-lint-ignore: game art (an island's brass rim) */}
        <stop offset="0.82" stopColor="#D8933A" />{/* design-lint-ignore: game art (an island's brass rim) */}
        <stop offset="1" stopColor="#F2C468" />{/* design-lint-ignore: game art (an island's brass rim) */}
      </linearGradient>
      <linearGradient id={`${uid}-sand`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FCEFC0" />{/* design-lint-ignore: game art (sand) */}
        <stop offset="0.35" stopColor="#F5DC9E" />{/* design-lint-ignore: game art (sand) */}
        <stop offset="1" stopColor="#DEA453" />{/* design-lint-ignore: game art (sand) */}
      </linearGradient>
      <linearGradient id={`${uid}-mint`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E2F6CD" />{/* design-lint-ignore: game art (a finished island) */}
        <stop offset="0.45" stopColor="#A8E2BD" />{/* design-lint-ignore: game art (a finished island) */}
        <stop offset="1" stopColor="#68B49D" />{/* design-lint-ignore: game art (a finished island) */}
      </linearGradient>
      <linearGradient id={`${uid}-over`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFD9C8" />{/* design-lint-ignore: game art (an island with too many) */}
        <stop offset="0.4" stopColor="#FF9A82" />{/* design-lint-ignore: game art (an island with too many) */}
        <stop offset="1" stopColor="#D9523F" />{/* design-lint-ignore: game art (an island with too many) */}
      </linearGradient>
    </defs>
  );
}

export interface BridgesBoardProps {
  size: number;
  islands: readonly BridgesIsland[];
  counts: readonly number[];
  /** A cell's width and height on the play screen; a 48 px square elsewhere. */
  px?: number;
  py?: number;
  /** A pair the finger is dragging along (drawn as a faint guide). */
  preview?: number | null;
  small?: boolean;
  /** The play screen's board: its sea is the screen's. */
  open?: boolean;
  boardRef?: React.RefObject<SVGSVGElement | null>;
  handlers?: SVGProps<SVGSVGElement>;
  /** Reveal: the solution's counts; bridges beyond them are red, missing ones dashed. */
  compare?: readonly number[] | undefined;
  /** Live play: the bridge just built, whose planks lay in from island to island. */
  justBuilt?: { pair: number; key: number } | null | undefined;
  /** Live play: lanes just taken away (drawn once more, lifting off; display only). */
  ghost?: { pair: number; lanes: number[]; key: number } | null | undefined;
  /** Live play: a bridge refused for crossing another, flashed red where it would have gone. */
  refused?: { pair: number; key: number } | null | undefined;
  /** The round's end, played on the board. */
  finish?: IslandFinishState | null | undefined;
  /** bridgesRev 2: the reefs. */
  reefs?: readonly BridgesReef[] | undefined;
}

export function BridgesBoard({ size, islands, counts, px, py, preview, small = false, open = false, boardRef, handlers, compare, justBuilt, ghost, refused, finish, reefs }: BridgesBoardProps) {
  const pairs = useMemo(() => bridgePairs(islands, size), [islands, size]);
  const uid = `il${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const g = useMemo(() => islandGeometry(size, px, py), [size, px, py]);
  const deg = islandDegrees(islands, pairs, counts);
  const [w, h] = [size * g.px, size * g.py];
  const { style, ...rest } = handlers ?? {};
  const type = small ? g.r * 1.12 : Math.max(17, g.r * 0.89);
  return (
    <svg
      ref={boardRef}
      viewBox={`0 0 ${w} ${h}`}
      className="bridges-board il-board block select-none"
      data-logic2="bridges"
      data-open={open ? "" : undefined}
      data-small={small ? "" : undefined}
      data-bri-finish={finish ? (finish.win ? "win" : "loss") : undefined}
      style={open ? { width: w, height: h, ...style } : { width: "100%", height: "100%", ...style }}
      {...rest}
    >
      <Defs uid={uid} />
      {preview !== null && preview !== undefined && pairs[preview] ? <line className="bridges-preview" {...spanOf(g, islands, pairs[preview]!)} /> : null}
      {refused && pairs[refused.pair] ? <line key={`refused${refused.key}`} className="il-refused" {...spanOf(g, islands, pairs[refused.pair]!)} /> : null}
      <g className="bridges-lines">
        {pairs.flatMap((p, i) => {
          const k = counts[i] ?? 0;
          const want = compare ? (compare[i] ?? 0) : k;
          // The reveal: right planks timber, extra ones red, the solution's missing ones dashed.
          const slots = Math.max(k, want);
          if (!slots) return [];
          const fresh = !compare && justBuilt?.pair === i;
          return lanes(slots).map((o, j) => {
            const at = spanOf(g, islands, p, o);
            if (j >= k) return <line key={`m${i}${j}`} className="logic2-bridge-missed" style={{ strokeWidth: 5, strokeLinecap: "round", strokeDasharray: "5 9", strokeOpacity: 1 }} {...at} />;
            // A double just made lays its second lane only (the first was already there).
            const lay = fresh && (k === 1 || j === 1);
            return <Timber key={`b${i}${j}${k}${lay ? `:${justBuilt!.key}` : ""}`} at={at} horizontal={p.horizontal} wrong={j >= want} lay={lay} />;
          });
        })}
      </g>
      {ghost && pairs[ghost.pair] ? (
        <g key={`ghost${ghost.key}`} className="il-ghost" data-bri-ghost="">
          {ghost.lanes.map((o, j) => (
            <Timber key={j} at={spanOf(g, islands, pairs[ghost.pair]!, o)} horizontal={pairs[ghost.pair]!.horizontal} />
          ))}
        </g>
      ) : null}
      {islands.map((isl, i) => {
        const [x, y] = g.at(isl.cell);
        const left = isl.n - deg[i]!;
        const tone = left === 0 ? "done" : left < 0 ? "over" : "open";
        const { r } = g;
        return (
          <g key={isl.cell} transform={`translate(${x} ${y})`}>
            <g data-island={i} data-short={finish && !finish.win && left > 0 ? "" : undefined} className={`bridges-island il-isle il-isle-${tone}`} style={{ "--logic-i": i } as CSSProperties}>
              <circle cy={2.6} r={r + 5} fill={`url(#${uid}-shade)`} />
              <circle className="il-isle-side" cy={1} r={r + 0.4} />
              <circle r={r - 2} fill="none" stroke={`url(#${uid}-rim)`} strokeWidth={2.6} />
              <path className="il-isle-lit" d={`M${-(r - 1.8) * 0.96} ${-(r - 1.8) * 0.26}A${r - 1.8} ${r - 1.8} 0 0 1 ${(r - 1.8) * 0.42} ${-(r - 1.8) * 0.907}`} />
              <circle className={`il-isle-face${tone === "done" ? " bridges-coin-met" : ""}`} r={r - 4} fill={`url(#${uid}-${tone === "done" ? "mint" : tone === "over" ? "over" : "sand"})`} />
              <ellipse className="il-isle-gloss" cx={-r * 0.18} cy={-r * 0.56} rx={r * 0.34} ry={r * 0.07} />
              <text className="il-num" y={0} dy="0.355em" textAnchor="middle" fontSize={type}>
                {/* An island counts down the spans it still needs; finished, it shows its own number; over it, how many too many. */}
                {left > 0 ? left : left < 0 ? `−${-left}` : isl.n}
              </text>
            </g>
          </g>
        );
      })}
      {reefs?.length ? <Reefs g={g} size={size} islands={islands} pairs={pairs} counts={counts} reefs={reefs} /> : null}
      {finish ? <IslandFinish g={g} size={size} islands={islands} pairs={pairs} counts={counts} finish={finish} uid={uid} /> : null}
    </svg>
  );
}

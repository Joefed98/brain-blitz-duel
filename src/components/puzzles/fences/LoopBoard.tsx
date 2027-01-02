/**
 * Loopline's board (signed December 2026): a dark panel of blue cells between pegs, a neon wire laid from peg to peg, and
 * gold tags on the paired edges. Drawn in px: the live round gives the panel its box, a small board (the reveal, the intro
 * still, a tile) stands on square cells at the Expert board's proportions. Presentation only: the edges, the clues and
 * the pairs come from the round. Look: src/polish-logic/fences.css.
 */
import { memo, useId, useMemo, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import "@/polish-logic/fences.css";
import { FENCES_CROSS, FENCES_LINE, cellLineCount, edgeDots, fencesEdgeCount, vEdge } from "@/lib/duel/fences";
import { loopTieBroken, type LoopTie } from "@/lib/duel/agreed/loopTies";
import { squareBoard } from "@/lib/gameFrame/placement";

/** The panel's size in px, its first peg and its cells. */
export interface LoopGeo {
  size: number;
  w: number;
  h: number;
  x0: number;
  y0: number;
  cw: number;
  ch: number;
}

/** The live panel's rims: the pegs stand 9.5 px from its sides, 17.5 from its top and 16.5 from its foot. */
const SIDE = 9.5;
const TOP = 17.5;
const FOOT = 16.5;

/** The largest square cell (px): the Easy board on a wide screen. */
const MAX_SQUARE = 110;

/** A panel filling a box, or (square) as wide as the box with square cells, never taller than it. */
export function panelGeo(size: number, w: number, h: number, square: boolean): LoopGeo {
  let cw = (w - 2 * SIDE) / size;
  let ch = (h - TOP - FOOT) / size;
  if (square) cw = ch = squareBoard(size, size, { width: w - 2 * SIDE, height: h - TOP - FOOT }, MAX_SQUARE).cell;
  return { size, w: size * cw + 2 * SIDE, h: size * ch + TOP + FOOT, x0: SIDE, y0: TOP, cw, ch };
}

/** A small board: square, the same rim all round. */
export function smallGeo(size: number, small: boolean): LoopGeo {
  const cell = small ? 34 : 45.25;
  const rim = 13;
  return { size, w: size * cell + 2 * rim, h: size * cell + 2 * rim, x0: rim, y0: rim, cw: cell, ch: cell };
}

export const dotXY = (g: LoopGeo, dot: number): [number, number] => {
  const w = g.size + 1;
  return [g.x0 + (dot % w) * g.cw, g.y0 + Math.floor(dot / w) * g.ch];
};

/** Whether a cell lies inside the closed loop: an odd number of upright lines to its left. */
export const insideLoop = (size: number, cell: number, lines: ReadonlySet<number>): boolean => {
  const row = Math.floor(cell / size);
  let crossed = 0;
  for (let c = 0; c <= cell % size; c++) if (lines.has(vEdge(size, row, c))) crossed++;
  return crossed % 2 === 1;
};

/** How many lines meet at each dot. */
export function fencesDotDegrees(size: number, lines: Iterable<number>): Map<number, number> {
  const deg = new Map<number, number>();
  for (const e of lines) for (const d of edgeDots(size, e)) deg.set(d, (deg.get(d) ?? 0) + 1);
  return deg;
}

/** A change just made on the live board, for its small effect (display only). */
export interface FencesFresh {
  key: number;
  /** Edges that just became lines (the wire lights along them). */
  drawn: readonly number[];
  /** Edges that just took a ✕ (it pops in). */
  crossed: readonly number[];
}

const PEG = 5.6;
/** A tag's radius. */
const TAG = 11.2;

/** A pair's tag: "=" for a single matching pair, letters when there are more, "≠" for the pair that uses exactly one. */
export const tieLabel = (ties: readonly LoopTie[], i: number): string => (ties[i]!.opposite ? "≠" : ties.filter((t) => !t.opposite).length > 1 ? "ABC"[i % 3]! : "=");

/** The panel, its cells and the pegs' seats: drawn once a board. */
const Panel = memo(function Panel({ g, uid }: { g: LoopGeo; uid: string }) {
  const { size, w, h, x0, y0, cw, ch } = g;
  return (
    <>
      <rect className="fences-slate" x="0.5" y="0.5" width={w - 1} height={h - 1} rx="10" fill={`url(#${uid}-panel)`} stroke={`url(#${uid}-rim)`} />
      <rect x="2" y="2" width={w - 4} height={h - 4} rx="8.6" fill="none" stroke="#070d1d" strokeWidth="2" />{/* design-lint-ignore: game art (the panel's inner edge) */}
      <g id={`${uid}-cells`}>
        {Array.from({ length: size * size }, (_, i) => {
          const x = x0 + (i % size) * cw + 3.7;
          const y = y0 + Math.floor(i / size) * ch + 3.7;
          const [cwIn, chIn] = [cw - 7.7, ch - 7.7];
          return (
            <g key={i}>
              <rect x={x - 1} y={y - 1} width={cwIn + 2} height={chIn + 2} rx="1" fill="#050e20" />{/* design-lint-ignore: game art (a cell's groove) */}
              <rect x={x} y={y} width={cwIn} height={chIn} fill={`url(#${uid}-cell)`} />
              <path d={`M${x + 0.5} ${y + chIn}V${y + 0.5}H${x + cwIn}`} fill="none" stroke="#2c455e" />{/* design-lint-ignore: game art (a cell's lit edge) */}
            </g>
          );
        })}
      </g>
    </>
  );
});

/** A peg: a steel ball in a ring; mint once a line reaches it, coral where three or four lines meet. */
function Peg({ x, y, lines, uid, dot }: { x: number; y: number; lines: number; uid: string; dot: number }) {
  const lit = lines > 0;
  return (
    <g transform={`translate(${x} ${y})`} className="fences-dot fences-peg" data-dot={dot} data-branch={lines > 2 ? "" : undefined}>
      <circle cy="1.2" r="8" className="ll-peg-shade" />
      <circle r="7.2" className={lit ? "ll-seat-lit" : "ll-seat"} />
      <circle r={PEG + 0.4} className="ll-peg-rim" />
      <circle r={PEG - 0.4} fill={`url(#${uid}-${lines > 2 ? "peg-bad" : lit ? "peg-lit" : "peg"})`} />
    </g>
  );
}

/** One line of the wire: a soft edge, the tube and its bright core. */
function Wire({ s, wrong, litKey }: { s: { x1: number; y1: number; x2: number; y2: number }; wrong: boolean; litKey: number | null }) {
  const tone = wrong ? "" : undefined;
  return (
    <g key={litKey ?? "still"} className="ll-wire" data-wrong={tone} data-lit={litKey !== null ? "" : undefined}>
      <line className="ll-halo" {...s} />
      <line className="ll-soft" {...s} />
      <line className="fences-line" data-wrong={tone} {...s} />
      <line className="ll-core" {...s} />
    </g>
  );
}

export function FencesBoard({
  size,
  clues,
  states,
  small = false,
  geo,
  handlers,
  svgRef,
  wrongEdges,
  missedEdges,
  fresh,
  ties,
  picked = null,
  clash = false,
  under,
  children,
  finish,
}: {
  size: number;
  clues: readonly number[];
  states: readonly number[];
  small?: boolean;
  /** The live panel's geometry; without one, a small square board. */
  geo?: LoopGeo | undefined;
  handlers?: {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<SVGSVGElement>) => void;
  };
  svgRef?: React.RefObject<SVGSVGElement | null>;
  /** Reveal: lines the player drew off the loop (coral). */
  wrongEdges?: ReadonlySet<number> | undefined;
  /** Reveal: the loop's lines the player didn't draw (dashed). */
  missedEdges?: ReadonlySet<number> | undefined;
  /** Live play: the change just made (its wire lights, its ✕ pops in). */
  fresh?: FencesFresh | null | undefined;
  /** fencesRev 2: the tagged pairs. */
  ties?: readonly LoopTie[] | undefined;
  /** The tagged edge touched last: it and its partner light up (nothing is drawn). */
  picked?: number | null;
  /** A closed loop that is not the answer: its numbers still unmet show coral for a moment. */
  clash?: boolean;
  /** The finish: its raised surface (under the numbers) and its light (over the wire). */
  under?: ReactNode;
  children?: ReactNode;
  finish?: "win" | "loss" | undefined;
}) {
  const g = useMemo(() => geo ?? smallGeo(size, small), [geo, size, small]);
  const uid = `ll${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const lineList = useMemo(() => states.flatMap((s, e) => (s === FENCES_LINE ? [e] : [])), [states]);
  const lines = useMemo(() => new Set(lineList), [lineList]);
  const deg = useMemo(() => fencesDotDegrees(size, lineList), [size, lineList]);
  const drawnNow = new Set(fresh?.drawn ?? []);
  const crossedNow = new Set(fresh?.crossed ?? []);
  const seg = (e: number) => {
    const [a, b] = edgeDots(size, e).map((d) => dotXY(g, d));
    return { x1: a![0], y1: a![1], x2: b![0], y2: b![1] };
  };
  const mid = (e: number): [number, number] => {
    const s = seg(e);
    return [(s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2];
  };
  const tagged = new Set((ties ?? []).flatMap((t) => [t.a, t.b]));
  // 23 px on the Expert board's 45 px cells, 27 on Easy's 72.
  const font = small ? 20 : Math.max(17, Math.min(27, 23 + (g.cw - 45) * 0.148));
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${g.w} ${g.h}`}
      className="fences-board ll-board block h-full w-full select-none"
      data-logic2="fences"
      data-ll-finish={finish}
      style={handlers ? { touchAction: "none", overscrollBehavior: "none" } : undefined}
      {...(handlers ?? {})}
      role="img"
      aria-label="Loopline board"
    >
      <defs>
        {/* design-lint-ignore: game art (the panel, its cells and the pegs, as signed) */}
        <linearGradient id={`${uid}-panel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#080e1e" />{/* design-lint-ignore: game art */}
          <stop offset="0.02" stopColor="#0a1427" />{/* design-lint-ignore: game art */}
          <stop offset="0.25" stopColor="#0e1a2f" />{/* design-lint-ignore: game art */}
          <stop offset="0.55" stopColor="#0f1f38" />{/* design-lint-ignore: game art */}
          <stop offset="1" stopColor="#0a1426" />{/* design-lint-ignore: game art */}
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b6d87" />{/* design-lint-ignore: game art */}
          <stop offset="0.3" stopColor="#46566f" />{/* design-lint-ignore: game art */}
          <stop offset="1" stopColor="#384b6d" />{/* design-lint-ignore: game art */}
        </linearGradient>
        <linearGradient id={`${uid}-cell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#243d57" />{/* design-lint-ignore: game art */}
          <stop offset="0.5" stopColor="#172d45" />{/* design-lint-ignore: game art */}
          <stop offset="1" stopColor="#0c1d32" />{/* design-lint-ignore: game art */}
        </linearGradient>
        <radialGradient id={`${uid}-peg`} cx="0.34" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#f6fbff" />{/* design-lint-ignore: game art */}
          <stop offset="0.25" stopColor="#dceaf6" />{/* design-lint-ignore: game art */}
          <stop offset="1" stopColor="#9eb8d2" />{/* design-lint-ignore: game art */}
        </radialGradient>
        <radialGradient id={`${uid}-peg-lit`} cx="0.34" cy="0.28" r="0.75">
          <stop offset="0.1" stopColor="#ffffff" />{/* design-lint-ignore: game art */}
          <stop offset="0.34" stopColor="#b4ffea" />{/* design-lint-ignore: game art */}
          <stop offset="1" stopColor="#6be6ca" />{/* design-lint-ignore: game art */}
        </radialGradient>
        <radialGradient id={`${uid}-peg-bad`} cx="0.34" cy="0.28" r="0.75">
          <stop offset="0" stopColor="#fff1ee" />{/* design-lint-ignore: game art */}
          <stop offset="0.4" stopColor="#ff9384" />{/* design-lint-ignore: game art */}
          <stop offset="1" stopColor="#f25c50" />{/* design-lint-ignore: game art */}
        </radialGradient>
        <radialGradient id={`${uid}-tag`}>
          <stop offset="0.45" stopColor="#ffc24d" stopOpacity="0.42" />{/* design-lint-ignore: game art */}
          <stop offset="1" stopColor="#ffc24d" stopOpacity="0" />{/* design-lint-ignore: game art */}
        </radialGradient>
      </defs>
      <Panel g={g} uid={uid} />
      {under}
      {/* A ✕ where the player ruled a side out (on a tagged edge it stands behind the tag, its arms showing). */}
      {Array.from({ length: fencesEdgeCount(size) }, (_, e) => {
        if (states[e] !== FENCES_CROSS) return null;
        const [x, y] = mid(e);
        const pop = crossedNow.has(e);
        const k = tagged.has(e) ? 11.6 : 4.4;
        return (
          <path key={`x${e}${pop ? `:${fresh!.key}` : ""}`} className="fences-cross" data-pop={pop ? "" : undefined} d={`M${x - k} ${y - k}L${x + k} ${y + k}M${x - k} ${y + k}L${x + k} ${y - k}`} />
        );
      })}
      {clues.map((n, cell) => {
        if (n < 0) return null;
        const k = cellLineCount(size, cell, lines);
        const inside = finish === "win" && insideLoop(size, cell, lines);
        const tone = k === n ? "met" : k > n ? "over" : "open";
        return (
          <text
            key={`n${cell}`}
            className={inside ? "fences-clue la-fin" : "fences-clue"}
            data-clue={cell}
            data-tone={tone}
            data-in={inside ? "" : undefined}
            data-unmet={clash && tone !== "met" ? "" : undefined}
            x={g.x0 + (cell % size) * g.cw + g.cw / 2}
            y={g.y0 + Math.floor(cell / size) * g.ch + g.ch / 2 + font * 0.32}
            textAnchor="middle"
            fontSize={font}
          >
            {n}
          </text>
        );
      })}
      {lineList.map((e) => (
        <Wire key={`w${e}${drawnNow.has(e) ? `:${fresh!.key}` : ""}`} s={seg(e)} wrong={wrongEdges?.has(e) ?? false} litKey={drawnNow.has(e) ? fresh!.key : null} />
      ))}
      {missedEdges && missedEdges.size > 0 ? (
        <g className="logic2-fences-missed ll-missed" data-missed-edges={missedEdges.size}>
          {[...missedEdges].map((e) => (
            <line key={`m${e}`} {...seg(e)} style={{ strokeWidth: 4, strokeLinecap: "round", strokeDasharray: "4 8", strokeOpacity: 1 }} />
          ))}
        </g>
      ) : null}
      {Array.from({ length: (size + 1) * (size + 1) }, (_, d) => {
        const [x, y] = dotXY(g, d);
        return <Peg key={`d${d}`} x={x} y={y} lines={deg.get(d) ?? 0} uid={uid} dot={d} />;
      })}
      {children}
      {(ties ?? []).flatMap((tie, i) =>
        [tie.a, tie.b].map((e) => {
          const [x, y] = mid(e);
          const on = picked === tie.a || picked === tie.b;
          const broken = loopTieBroken(tie, states);
          const label = tieLabel(ties!, i);
          return (
            <g key={`t${e}`} transform={`translate(${x} ${y})`} className="ll-tag" data-loop-tie={i} data-tie-broken={broken ? "" : undefined} data-tie-lit={on ? "" : undefined} pointerEvents="none">
              <circle r={on ? 27 : 21} fill={`url(#${uid}-tag)`} />
              <circle r={TAG} className="ll-tag-face" />
              {label === "=" || label === "≠" ? (
                <path className="ll-tag-sign" d={`M-4.2 -2H4.2M-4.2 2.2H4.2${label === "≠" ? "M-2.6 4.9L2.6 -4.7" : ""}`} />
              ) : (
                <text className="ll-tag-word" textAnchor="middle" y="4.8">
                  {label}
                </text>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}

export type Vars = CSSProperties & Record<`--${string}`, string | number>;

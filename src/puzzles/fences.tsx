import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import {
  FENCES_CROSS,
  FENCES_EMPTY,
  FENCES_LINE,
  cellLineCount,
  decodeFences,
  dotEdges,
  edgeBetween,
  edgeDots,
  encodeFences,
  fencesEdgeCount,
  fencesLines,
  fencesSolved,
  hEdge,
  isHorizontal,
  isSingleLoop,
  vEdge,
} from "@/lib/duel/fences";
import { FENCES_SIZE, FENCES_TIME_MS, type FencesPuzzleData } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";

import { useSolveFx } from "./logicFx";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";
import { LiveSummary, SummaryItem, useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { LOGIC_DOCK_CLASS, LOGIC_DOCK_NOTED_CLASS, LogicDock, LogicNote } from "@/components/puzzles/LogicDock";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import { prefersReducedMotion } from "@/lib/motion";
import { usesLooplineAgreed } from "@/lib/duel/agreed/loopline";
import { loopTieBroken, type LoopTie } from "@/lib/duel/agreed/loopTies";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** SVG units: one cell's width, and the margin round the dots (today's board, intros, demos and reveals). */
const U = 100;
const PAD = 22;
/** The live round's board (the redesign, 14 Dec 2026): a slimmer margin, so the wire reaches nearer the edge. */
const LIVE_PAD = 16;
/** Squares may stand up to this much taller than wide (Joe's round 3: the board grows into the free space). */
export const FENCES_MAX_CELL_RATIO = 1.59;

/** The board's geometry in SVG units: a cell `U` wide and `uh` tall, `pad` round the dots. */
export interface FencesGeo {
  size: number;
  uh: number;
  pad: number;
}

const geoOf = (size: number, uh = U, pad = PAD): FencesGeo => ({ size, uh, pad });
const viewW = (g: FencesGeo) => g.size * U + 2 * g.pad;
const viewH = (g: FencesGeo) => g.size * g.uh + 2 * g.pad;
const dotXY = (g: FencesGeo, dot: number): [number, number] => {
  const w = g.size + 1;
  return [g.pad + (dot % w) * U, g.pad + Math.floor(dot / w) * g.uh];
};

/**
 * The edge nearest a point (SVG units): the closer grid line by its drawn distance (a tall square's sides are further
 * from its middle than its top and bottom), the cell span it sits in. So a touch lands on the edge drawn nearest it.
 */
export function nearestEdge(g: FencesGeo, x: number, y: number): number {
  const { size } = g;
  const fx = (x - g.pad) / U;
  const fy = (y - g.pad) / g.uh;
  const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
  const dy = Math.abs(fy - Math.round(fy)) * g.uh;
  const dx = Math.abs(fx - Math.round(fx)) * U;
  if (dy <= dx) return hEdge(size, clamp(Math.round(fy), size), clamp(Math.floor(fx), size - 1));
  return vEdge(size, clamp(Math.floor(fy), size - 1), clamp(Math.round(fx), size));
}

/** The dot nearest a point, and its drawn distance in cell widths. */
function nearestDot(g: FencesGeo, x: number, y: number): { dot: number; dist: number } {
  const { size } = g;
  const fx = (x - g.pad) / U;
  const fy = (y - g.pad) / g.uh;
  const c = Math.max(0, Math.min(size, Math.round(fx)));
  const r = Math.max(0, Math.min(size, Math.round(fy)));
  return { dot: r * (size + 1) + c, dist: Math.hypot(fx - c, ((fy - r) * g.uh) / U) };
}

/** The edges on the straight run between two dots on one grid line (empty when they are not in line). */
function edgesAlong(size: number, a: number, b: number): number[] {
  const w = size + 1;
  const [ar, ac, br, bc] = [Math.floor(a / w), a % w, Math.floor(b / w), b % w];
  if (ar !== br && ac !== bc) return [];
  const step = ar === br ? Math.sign(bc - ac) : Math.sign(br - ar) * w;
  const out: number[] = [];
  for (let d = a; d !== b; d += step) {
    const e = edgeBetween(size, d, d + step);
    if (e === null) break;
    out.push(e);
  }
  return out;
}

/** Stage 12 F3: the solve's trace goes once round the loop in this long (ms). */
export const FENCES_TRACE_MS = 460;

/** Each line's place going once round the loop from its first line (lines off a single loop keep edge order). */
export function fencesLoopOrder(size: number, lines: ReadonlySet<number>): Map<number, number> {
  const at = new Map<number, number>();
  if (!lines.size) return at;
  const byDot = new Map<number, number[]>();
  for (const e of lines) for (const d of edgeDots(size, e)) byDot.set(d, [...(byDot.get(d) ?? []), e]);
  const sorted = [...lines].sort((a, b) => a - b);
  for (const first of sorted) {
    if (at.has(first)) continue;
    let edge: number | undefined = first;
    let dot = edgeDots(size, first)[1];
    while (edge !== undefined && !at.has(edge)) {
      at.set(edge, at.size);
      const next: number | undefined = (byDot.get(dot) ?? []).find((n) => n !== edge && !at.has(n));
      if (next === undefined) break;
      const [p, q] = edgeDots(size, next);
      dot = p === dot ? q : p;
      edge = next;
    }
  }
  return at;
}

/** The loop's dots in order round it, from its lowest line (null unless the lines are one closed loop). */
export function fencesLoopDots(size: number, lines: readonly number[]): number[] | null {
  if (!isSingleLoop(size, lines)) return null;
  const set = new Set(lines);
  const first = Math.min(...lines);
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
  return out;
}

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

/** A pair's tag: A, B, C; the pair that uses exactly one is "≠". */
const tieLabel = (tie: LoopTie, i: number) => (tie.opposite ? "≠" : "ABC"[i % 3]!);

export function FencesBoard({
  size,
  clues,
  states,
  small = false,
  solved = false,
  handlers,
  svgRef,
  wrongEdges,
  missedEdges,
  cellH = U,
  pad = PAD,
  fresh,
  finish,
  still = false,
  ties,
  picked = null,
}: {
  size: number;
  clues: readonly number[];
  states: readonly number[];
  small?: boolean;
  solved?: boolean;
  handlers?: {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<SVGSVGElement>) => void;
  };
  svgRef?: React.RefObject<SVGSVGElement | null>;
  /** Reveal: lines the player drew off the loop (red). */
  wrongEdges?: ReadonlySet<number> | undefined;
  /** Reveal: the loop's lines the player didn't draw (dashed). */
  missedEdges?: ReadonlySet<number> | undefined;
  /** A cell's height in SVG units (its width is 100): the live board's squares stand up to 1.3 times taller. */
  cellH?: number;
  /** The margin round the dots in SVG units. */
  pad?: number;
  /** Live play: the change just made (its wire lights, its ✕ pops in). */
  fresh?: FencesFresh | null | undefined;
  /** The board's own finish (useBoardFinish): the loss's broken ends spark red and short numbers turn red. */
  finish?: "win" | "loss" | null | undefined;
  /** Reduced motion: the current and the sparks drawn still. */
  still?: boolean;
  /** fencesRev 2: the tagged pairs, a letter on both edges ("≠" on the pair that uses exactly one). */
  ties?: readonly LoopTie[] | undefined;
  /** The tagged edge touched last: it and its partner are ringed (nothing is drawn). */
  picked?: number | null;
}) {
  const geo = geoOf(size, cellH, pad);
  const vw = viewW(geo);
  const vh = viewH(geo);
  const uid = `ll${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const lineList = useMemo(() => states.flatMap((s, e) => (s === FENCES_LINE ? [e] : [])), [states]);
  const lines = useMemo(() => new Set(lineList), [lineList]);
  const edges = fencesEdgeCount(size);
  const dots = (size + 1) * (size + 1);
  // The wire (the redesign, 14 Dec 2026, Joe's round 3 pick): a wide soft sleeve, the neon tube and a white-hot core,
  // all crisp strokes. Stage 12 F3's place round the loop stays on each line for the solve.
  const tube = small ? 14 : 12;
  const loopAt = useMemo(() => fencesLoopOrder(size, lines), [size, lines]);
  const loopStep = loopAt.size > 1 ? Math.min(12, FENCES_TRACE_MS / loopAt.size) : 0;
  const deg = useMemo(() => fencesDotDegrees(size, lineList), [size, lineList]);
  const drawnNow = new Set(fresh?.drawn ?? []);
  const crossedNow = new Set(fresh?.crossed ?? []);
  const loopDots = useMemo(() => (solved && !wrongEdges ? fencesLoopDots(size, lineList) : null), [solved, wrongEdges, size, lineList]);
  const loopPath = loopDots ? loopDots.map((d, i) => `${i ? "L" : "M"}${dotXY(geo, d).join(" ")}`).join("") + "Z" : null;
  const seg = (e: number) => {
    const [a, b] = edgeDots(size, e).map((d) => dotXY(geo, d));
    return { x1: a![0], y1: a![1], x2: b![0], y2: b![1] };
  };
  const studR = small ? 9 : 7.5;
  // The head runs once round the loop, then goes (the gold it leaves stays).
  const [headDone, setHeadDone] = useState(false);
  useEffect(() => {
    if (!loopPath || still) return;
    setHeadDone(false);
    const timer = window.setTimeout(() => setHeadDone(true), 1_150);
    return () => window.clearTimeout(timer);
  }, [loopPath, still]);
  // The win: a current runs once round the loop, leaving it lit gold (under the wire's white-hot cores).
  const currentLayer = loopPath ? (
        <g key="current" className="ll-current" data-still={still ? "" : undefined} aria-hidden="true">
          <path className="ll-current-trail" d={loopPath} pathLength={1} strokeWidth={tube} />
          {headDone ? null : <path className="ll-current-head" d={loopPath} pathLength={1} strokeWidth={tube * 1.6} />}
        </g>
      ) : null;
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vw} ${vh}`}
      className={`fences-board ll-board block h-full w-full select-none ${small ? "fences-small" : ""}`}
      data-logic2="fences"
      data-fences-solved={solved ? "" : undefined}
      data-ll-finish={finish ?? undefined}
      style={handlers ? { touchAction: "none", overscrollBehavior: "none" } : undefined}
      {...(handlers ?? {})}
      role="img"
      aria-label="Loopline board"
    >
      <defs>
        <linearGradient id={`${uid}-panel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ll-stop-panel-1" />
          <stop offset="1" className="ll-stop-panel-2" />
        </linearGradient>
        <radialGradient id={`${uid}-stud`} cx="35%" cy="30%" r="70%">
          <stop offset="0" className="ll-stop-stud-1" />
          <stop offset="1" className="ll-stop-stud-2" />
        </radialGradient>
      </defs>
      {/* The dark board (it keeps today's `fences-slate` name; the cream render is retired). */}
      <rect className="fences-slate ll-panel" x={0} y={0} width={vw} height={vh} rx={14} fill={`url(#${uid}-panel)`} />
      <rect className="ll-panel-edge" x={1.5} y={1.5} width={vw - 3} height={vh - 3} rx={13} />
      {/* Empty edges: faint guides; a ✕ where the player ruled a side out. */}
      {Array.from({ length: edges }, (_, e) => {
        if (states[e] === FENCES_LINE) return null;
        const s = seg(e);
        if (states[e] === FENCES_CROSS) {
          const mx = (s.x1 + s.x2) / 2;
          const my = (s.y1 + s.y2) / 2;
          const k = small ? 10 : 8;
          const pop = crossedNow.has(e);
          return (
            <g key={`x${e}${pop ? `:${fresh!.key}` : ""}`} className="fences-cross" data-pop={pop ? "" : undefined}>
              <line x1={mx - k} y1={my - k} x2={mx + k} y2={my + k} />
              <line x1={mx - k} y1={my + k} x2={mx + k} y2={my - k} />
            </g>
          );
        }
        return <line key={`g${e}`} className="fences-guide" {...s} />;
      })}
      {/* Numbers: white, gold when met, red (and ringed) when over; at a loss the ones not met turn red. */}
      {clues.map((n, cell) => {
        if (n < 0) return null;
        const k = cellLineCount(size, cell, lines);
        const tone = k === n ? "met" : k > n ? "over" : "open";
        const x = geo.pad + (cell % size) * U + U / 2;
        const y = geo.pad + Math.floor(cell / size) * geo.uh + geo.uh / 2;
        return (
          <g key={`n${cell}`} className="ll-clue">
            {tone === "over" ? <circle className="ll-over-ring" cx={x} cy={y} r={U * 0.3} /> : null}
            <text
              className="fences-clue"
              data-clue={cell}
              data-tone={tone}
              data-idle={tone === "met" && k === 0 ? "" : undefined}
              data-short={finish === "loss" && tone !== "met" ? "" : undefined}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={small ? 62 : 52}
            >
              {n}
            </text>
          </g>
        );
      })}
      {/* The wire: sleeves, then tubes, then cores, so every join reads as one bent wire. */}
      {(["ll-sleeve", "fences-line", "ll-core"] as const).map((layer) => [
        layer === "ll-core" ? currentLayer : null,
        <g key={layer} className={`ll-wire ${layer}-layer`} aria-hidden={layer === "fences-line" ? undefined : "true"}>
          {lineList.map((e) => {
            const wrong = wrongEdges?.has(e) ?? false;
            if (layer === "ll-core" && wrong) return null;
            const width = layer === "ll-sleeve" ? tube * 2.2 : layer === "fences-line" ? tube : Math.max(3, tube * 0.32);
            const lit = drawnNow.has(e);
            return (
              <line
                key={`${layer}${e}${lit ? `:${fresh!.key}` : ""}`}
                className={layer}
                data-wrong={wrong ? "" : undefined}
                data-lit={lit ? "" : undefined}
                {...seg(e)}
                strokeWidth={width}
                style={{ "--fences-loop-at": `${Math.round((loopAt.get(e) ?? 0) * loopStep)}ms`, "--fences-sw": width } as CSSProperties}
              />
            );
          })}
        </g>,
      ])}
      {missedEdges && missedEdges.size > 0 ? (
        <g className="logic2-fences-missed ll-missed" data-missed-edges={missedEdges.size}>
          {[...missedEdges].map((e) => (
            <line key={`m${e}`} {...seg(e)} strokeWidth={tube * 0.8} />
          ))}
        </g>
      ) : null}
      {/* Studs at the dots, over the wire; a branch (three or four lines at one dot) shows red. */}
      {Array.from({ length: dots }, (_, d) => {
        const [x, y] = dotXY(geo, d);
        const n = deg.get(d) ?? 0;
        return (
          <circle
            key={`d${d}`}
            className="fences-dot fences-peg ll-stud"
            data-dot={d}
            data-branch={n > 2 ? "" : undefined}
            cx={x}
            cy={y}
            r={n > 2 ? studR * 1.35 : studR}
            fill={n > 2 ? undefined : `url(#${uid}-stud)`}
          />
        );
      })}
      {/* The tagged pairs, a third of the way along each edge so a ✕ in its middle still shows. */}
      {(ties ?? []).flatMap((tie, i) =>
        [tie.a, tie.b].map((e) => {
          const { x1, y1, x2, y2 } = seg(e);
          const [x, y] = [x1 + (x2 - x1) * 0.3, y1 + (y2 - y1) * 0.3];
          const broken = loopTieBroken(tie, states);
          const on = picked === tie.a || picked === tie.b;
          return (
            <g key={`t${e}`} data-loop-tie={i} data-tie-broken={broken ? "" : undefined} data-tie-lit={on ? "" : undefined} pointerEvents="none">
              {on ? <line {...seg(e)} stroke="var(--jz-gold)" strokeWidth={tube * 0.6} strokeDasharray="10 8" opacity={0.9} /> : null}
              <circle cx={x} cy={y} r={15} fill={broken ? "var(--jz-red)" : "var(--jz-text)"} stroke={on ? "var(--jz-gold)" : "var(--jz-bg)"} strokeWidth={on ? 5 : 3} />
              <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={22} fontWeight={800} fill={broken ? "var(--jz-text)" : "var(--jz-bg)"}>
                {tieLabel(tie, i)}
              </text>
            </g>
          );
        }),
      )}
      {/* The loss: the wire's broken ends spark red. */}
      {finish === "loss"
        ? [...deg].flatMap(([d, n]) => {
            if (n !== 1) return [];
            const [cx, cy] = dotXY(geo, d);
            return [
              <g key={`s${d}`} className="ll-spark" data-still={still ? "" : undefined} aria-hidden="true">
                {Array.from({ length: 8 }, (_, i) => {
                  const a = (i / 8) * Math.PI * 2 + 0.3;
                  const r1 = U * 0.12;
                  const r2 = U * (i % 2 ? 0.22 : 0.3);
                  return (
                    <line
                      key={i}
                      className={i % 2 ? "ll-spark-pale" : "ll-spark-red"}
                      x1={cx + Math.cos(a) * r1}
                      y1={cy + Math.sin(a) * r1}
                      x2={cx + Math.cos(a) * r2}
                      y2={cy + Math.sin(a) * r2}
                    />
                  );
                })}
                <circle className="ll-spark-core" cx={cx} cy={cy} r={U * 0.1} />
              </g>,
            ];
          })
        : null}
    </svg>
  );
}

/* --------------------------------------------------------------- the fixed intro example */

/** A fixed loop (the outline of these cells) on the real 6 × 6 board, half drawn, with a few numbers. */
const EXAMPLE_CELLS = [7, 8, 9, 13, 14, 15, 19, 20, 21, 22, 25, 26];

function exampleOutline(size: number, cells: readonly number[]): number[] {
  const inside = new Set(cells);
  const out: number[] = [];
  for (let e = 0; e < fencesEdgeCount(size); e++) {
    const [a, b] = edgeDots(size, e);
    const w = size + 1;
    const ar = Math.floor(a / w);
    const ac = a % w;
    const sides: number[] = [];
    if (isHorizontal(size, e)) {
      if (ar > 0) sides.push((ar - 1) * size + ac);
      if (ar < size) sides.push(ar * size + ac);
    } else {
      if (ac > 0) sides.push(ar * size + ac - 1);
      if (ac < size) sides.push(ar * size + ac);
    }
    void b;
    if (sides.filter((c) => inside.has(c)).length === 1) out.push(e);
  }
  return out;
}

function IntroExample() {
  const size = FENCES_SIZE;
  const loop = exampleOutline(size, EXAMPLE_CELLS);
  const on = new Set(loop);
  const clues = Array.from({ length: size * size }, (_, cell) =>
    [1, 8, 14, 15, 20, 28, 33].includes(cell) ? cellLineCount(size, cell, on) : -1,
  );
  // About two thirds of the loop drawn, and one ✕.
  const states = new Array<number>(fencesEdgeCount(size)).fill(FENCES_EMPTY);
  loop.slice(0, Math.ceil(loop.length * 0.65)).forEach((e) => (states[e] = FENCES_LINE));
  states[hEdge(size, 0, 0)] = FENCES_CROSS;
  return (
    <div style={{ width: 164 }}>
      <FencesBoard size={size} clues={clues} states={states} small />
    </div>
  );
}

/* --------------------------------------------------------------- the stage */

/** The cue for an edge's new state (Logic review, 15 Nov 2026): a line draws, a ✕ crosses, clearing clears. */
export function fencesEdgeCue(to: number): "fences.draw" | "fences.cross" | "fences.clear" {
  return to === FENCES_LINE ? "fences.draw" : to === FENCES_CROSS ? "fences.cross" : "fences.clear";
}

/** A drag's paint cue: none when every edge already holds the state (nothing changes). */
export function fencesPaintCue(states: readonly number[], edges: readonly number[], to: number): "fences.draw" | "fences.cross" | "fences.clear" | null {
  return edges.length === 0 || edges.every((e) => states[e] === to) ? null : fencesEdgeCue(to);
}

/** How long the board's own win and loss run (ms; the redesign, 14 Dec 2026). */
export const FENCES_WIN_MS = 1_300;
export const FENCES_LOSS_MS = 1_000;
/** The live board's frame padding (px; the rim round the dark board). */
const FRAME_PAD = 3;

/**
 * The live board's box in its free space (px), and its squares' height in SVG units (Joe's round 3, 14 Dec 2026): as
 * wide as the space allows (square when the height is short), then taller, its squares up to 1.3 times taller than wide,
 * into the whole height between the goal line and the controls. The frame's figure slot shows above it only where the
 * board leaves room for it (a tall phone); otherwise the figure's twin sits between Undo and Reset, as in the gallery.
 */
export function fencesLiveBox(size: number, arenaW: number, arenaH: number): { width: number; height: number; cellH: number } {
  const width = Math.max(0, Math.floor(Math.min(arenaW, arenaH)));
  const maxH = width * FENCES_MAX_CELL_RATIO;
  const want = Math.max(width, Math.min(arenaH, maxH));
  const inner = Math.max(1, width - 2 * FRAME_PAD);
  const vw = size * U + 2 * LIVE_PAD;
  const wantVh = ((want - 2 * FRAME_PAD) / inner) * vw;
  const cellH = Math.max(U, Math.min(U * FENCES_MAX_CELL_RATIO, (wantVh - 2 * LIVE_PAD) / size));
  const height = Math.round(((size * cellH + 2 * LIVE_PAD) / vw) * inner + 2 * FRAME_PAD);
  return { width, height, cellH };
}

/** The line above Undo: what the pairs mean, the one touched, or the one whose edges cannot both stand. */
function tieNote(ties: readonly LoopTie[], states: readonly number[], picked: number | null): string {
  const says = (t: LoopTie) => (t.opposite ? "exactly one of the two is on the loop" : "both on the loop, or both off");
  const broken = ties.findIndex((t) => loopTieBroken(t, states));
  if (broken >= 0) return `Pair ${tieLabel(ties[broken]!, broken)} disagrees: ${says(ties[broken]!)}`;
  const at = ties.findIndex((t) => t.a === picked || t.b === picked);
  if (at >= 0) return `Pair ${tieLabel(ties[at]!, at)}: ${says(ties[at]!)}`;
  return ties[0]?.opposite ? "≠ pair: exactly one is on the loop" : "Same letter: both on the loop, or both off";
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: FencesPuzzleData | null = puzzle.type === "fences" ? puzzle : null;
  const size = data?.size ?? FENCES_SIZE;
  const clues = data?.clues ?? [];
  const [states, setStates] = useStageState<number[]>(stateKey ?? "fences", "fencesEdges", () =>
    new Array<number>(fencesEdgeCount(size)).fill(FENCES_EMPTY),
  );
  const svgRef = useRef<SVGSVGElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const submitted = useRef(false);
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    edge: number;
    dot: number;
    dragging: boolean;
    mode: number | null;
    /** The board when the gesture began: one Undo step per tap or drag. */
    before: number[];
    /** Set once the drag has changed an edge (a drag only moves edges towards its one mode). */
    changed: boolean;
  } | null>(null);
  /** Boards before each change (a tap, a whole drag, a reset), newest last; device memory only. */
  const [history, setHistory] = useState<number[][]>([]);

  // The live round (the puzzle frame): the board grows into the free space, the figure goes to the frame's slot. An
  // intro demo or a reveal keeps today's square board, so recorded demo touches land where they did.
  const live = useInFrame();
  const [box, setBox] = useState<{ width: number; height: number; cellH: number } | null>(null);
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!live || !arena) return;
    // The arena hugs the board, so its own height is the board's: the height the board may take is the stage column's,
    // less its padding, the controls below and the gap between them (the space the frame centres the board in).
    const column = arena.parentElement;
    const controls = column?.querySelector<HTMLElement>(":scope > [data-game-controls]") ?? null;
    const measure = () => {
      const cs = getComputedStyle(arena);
      const w = arena.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      let h = arena.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      if (column) {
        const ccs = getComputedStyle(column);
        // The live round keeps the board 12 px clear of the controls (game-fx.css), whatever the column's gap.
        const gap = Math.max(parseFloat(ccs.rowGap) || 0, 12);
        const c = column.getBoundingClientRect();
        const top = c.top + (parseFloat(ccs.paddingTop) || 0);
        const foot = controls ? controls.getBoundingClientRect().top - gap : c.bottom - (parseFloat(ccs.paddingBottom) || 0);
        const free = foot - top - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
        if (free > 0) h = free;
      }
      if (w <= 0 || h <= 0) return;
      const next = fencesLiveBox(size, w, h);
      setBox((b) => (b && b.width === next.width && b.height === next.height && Math.abs(b.cellH - next.cellH) < 0.01 ? b : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(arena);
    if (column) ro.observe(column);
    if (controls) ro.observe(controls);
    return () => ro.disconnect();
  }, [live, size]);
  const geo = live && box ? geoOf(size, box.cellH, LIVE_PAD) : geoOf(size);

  const encoded = encodeFences(states);
  const solved = Boolean(data && fencesSolved(data, encoded));
  const solving = useSolveFx("fences", solved);
  const lineCount = states.filter((s) => s === FENCES_LINE).length;
  const lineSet = new Set(fencesLines(encoded, size));
  const met = clues.filter((n, cell) => n >= 0 && cellLineCount(size, cell, lineSet) === n).length;
  const numbered = clues.filter((n) => n >= 0).length;

  /** The change just made, for its small effect (a wire lighting along, a ✕ popping in). */
  const [fresh, setFresh] = useState<FencesFresh | null>(null);
  /** The board's own finish (the redesign, 14 Dec 2026). */
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const figureShown = useLogicCounter(finish === "win" ? "Loop closed" : finish === "loss" ? "Time · Loop still open" : `Numbers met ${met}/${numbered}`);
  const [still, setStill] = useState(false);

  /** The small effect for a change: lines lit and ✕ popped, lines and ✕ taken away lifting off (drawn by script). */
  const markChange = (before: readonly number[], after: readonly number[]) => {
    const drawn: number[] = [];
    const crossed: number[] = [];
    const gone: { e: number; was: number }[] = [];
    after.forEach((s, e) => {
      const was = before[e] ?? FENCES_EMPTY;
      if (s === was) return;
      if (s === FENCES_LINE) drawn.push(e);
      else if (s === FENCES_CROSS) crossed.push(e);
      if (was !== FENCES_EMPTY) gone.push({ e, was });
    });
    setFresh((f) => ({ key: (f?.key ?? 0) + 1, drawn, crossed }));
    if (gone.length && !prefersReducedMotion()) liftOff(gone);
  };

  /** Lines and ✕ taken away: drawn once more over the board and faded up and out by script (never resting hidden in CSS). */
  const liftOff = (gone: { e: number; was: number }[]) => {
    const svg = svgRef.current;
    if (!svg || typeof document === "undefined") return;
    const ns = "http://www.w3.org/2000/svg";
    const g = document.createElementNS(ns, "g");
    g.setAttribute("class", "ll-ghost");
    g.setAttribute("aria-hidden", "true");
    for (const { e, was } of gone.slice(0, 40)) {
      const [a, b] = edgeDots(size, e).map((d) => dotXY(geo, d));
      if (was === FENCES_LINE) {
        const l = document.createElementNS(ns, "line");
        l.setAttribute("class", "ll-ghost-line");
        l.setAttribute("x1", String(a![0]));
        l.setAttribute("y1", String(a![1]));
        l.setAttribute("x2", String(b![0]));
        l.setAttribute("y2", String(b![1]));
        g.appendChild(l);
      } else {
        const mx = (a![0] + b![0]) / 2;
        const my = (a![1] + b![1]) / 2;
        const c = document.createElementNS(ns, "path");
        c.setAttribute("class", "ll-ghost-cross");
        c.setAttribute("d", `M${mx - 8} ${my - 8}l16 16m0 -16l-16 16`);
        g.appendChild(c);
      }
    }
    svg.appendChild(g);
    const done = () => g.remove();
    try {
      const a = g.animate(
        [
          { opacity: 0.85, transform: "translate(0px, 0px)" },
          { opacity: 0, transform: "translate(0px, -6px)" },
        ],
        { duration: 220, easing: "ease-out", fill: "forwards" },
      );
      a.finished.then(done, done);
    } catch {
      done();
    }
    window.setTimeout(done, 400);
  };

  // The Logic overhaul's effects (15 Nov 2026, the effects kit), after each change: a number newly met pops gold with a
  // tick; a mistake (a number newly over, or a branch: three or four lines at one dot) gives the board a small shake (none
  // under reduced motion, the kit's flicker instead) with its low tone; a loop that closes but isn't the answer flashes
  // once with its failing numbers lit (the right loop is the solve).
  const fxSeen = useRef<{ met: Set<number>; over: Set<number>; branch: Set<number>; loop: boolean } | null>(null);
  const [loopWrong, setLoopWrong] = useState(0);
  useEffect(() => {
    const svg = svgRef.current;
    const metNow = new Set<number>();
    const overNow = new Set<number>();
    clues.forEach((n, cell) => {
      if (n < 0) return;
      const k = cellLineCount(size, cell, lineSet);
      if (k === n) metNow.add(cell);
      else if (k > n) overNow.add(cell);
    });
    const lines = [...lineSet];
    const branchNow = new Set([...fencesDotDegrees(size, lines)].flatMap(([d, n]) => (n > 2 ? [d] : [])));
    const loop = lines.length > 0 && isSingleLoop(size, lines);
    const before = fxSeen.current;
    fxSeen.current = { met: metNow, over: overNow, branch: branchNow, loop };
    if (!before || !svg) return;
    const clueEl = (cell: number) => svg.querySelector(`[data-clue="${cell}"]`);
    const newMet = [...metNow].filter((c) => !before.met.has(c));
    const newOver = [...overNow].filter((c) => !before.over.has(c));
    const newBranch = [...branchNow].filter((d) => !before.branch.has(d));
    if (newOver.length || newBranch.length) {
      soundCue(newOver.length ? "fences.over" : "fences.branchMade");
      for (const c of newOver) gameFx("wrong", clueEl(c), { silent: true, noHaptic: true });
      gameFx("wrong", frameRef.current, { silent: true, noHaptic: true });
    } else if (newMet.length) {
      soundCue("fences.numberMet");
      for (const c of newMet) gameFx("tap", clueEl(c), { silent: true });
    }
    if (loop && !before.loop && !solved) {
      soundCue("fences.loopWrong");
      setLoopWrong((n) => n + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded]);
  useEffect(() => {
    if (!loopWrong) return;
    const timer = window.setTimeout(() => setLoopWrong(0), 700);
    return () => window.clearTimeout(timer);
  }, [loopWrong]);

  // fencesRev 2 charges a whole stroke once, so its draft is sent when the finger lifts; the stamp before sends every edge.
  const agreed = usesLooplineAgreed(data);
  const [lifted, setLifted] = useState(0);
  useEffect(() => {
    if (agreed && gesture.current?.dragging && !solved) return;
    onDraftAnswer?.(encoded);
    // `lifted`: a drag's end sends what the drag held back.
  }, [agreed, encoded, lifted, onDraftAnswer, solved]);
  /** The tagged edge touched last. */
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (edges: readonly number[]) => {
    const ties = data?.ties;
    if (ties) setPicked(edges.find((e) => ties.some((t) => t.a === e || t.b === e)) ?? null);
  };

  useEffect(() => {
    if (!data || locked || submitted.current || !solved) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  // The board's own finish (the redesign, 14 Dec 2026): a win runs a current once round the loop (drawn from the solve
  // moment, the board's `solved`) and leaves it lit gold, with sparks off the studs along it; at the buzzer the wire's
  // broken ends spark red and the numbers not met turn red. Both stay drawn until the round's screen goes.
  useBoardFinish({
    win: ({ reduced }) => {
      setStill(reduced);
      setFinish("win");
      soundCue("fences.loopCurrent");
      const svg = svgRef.current;
      const path = fencesLoopDots(size, [...lineSet]) ?? [];
      const step = Math.max(1, Math.floor(path.length / 6));
      path
        .filter((_, i) => i % step === 0)
        .slice(0, 6)
        .forEach((d, k) => gameFx("combo", svg?.querySelector(`[data-dot="${d}"]`), { silent: true, count: 2 + k, delayMs: Math.round((k / 6) * 1000) }));
      return reduced ? BOARD_FINISH_REDUCED_MS : FENCES_WIN_MS;
    },
    loss: ({ reduced }) => {
      setStill(reduced);
      setFinish("loss");
      soundCue("fences.endsSpark");
      return reduced ? BOARD_FINISH_REDUCED_MS : FENCES_LOSS_MS;
    },
  });

  const active = !locked && data !== null;

  const point = (e: ReactPointerEvent<SVGSVGElement>): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [((e.clientX - rect.left) / rect.width) * viewW(geo), ((e.clientY - rect.top) / rect.height) * viewH(geo)];
  };

  /** Sets edges to a state (a drag's draw or erase); a paint that changes nothing makes no sound. */
  const paint = (edges: number[], to: number) => {
    if (!edges.length) return;
    const cue = fencesPaintCue(states, edges, to);
    if (edges.every((e) => states[e] === to)) return;
    const next = [...states];
    for (const e of edges) next[e] = to;
    markChange(states, next);
    setStates((current) => {
      if (edges.every((e) => current[e] === to)) return current;
      const out = [...current];
      for (const e of edges) out[e] = to;
      return out;
    });
    if (cue) soundCue(cue);
  };

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => {
      if (!active || submitted.current) return;
      const p = point(e);
      if (!p) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Capture is a nicety.
      }
      gesture.current = { id: e.pointerId, x: p[0], y: p[1], edge: nearestEdge(geo, p[0], p[1]), dot: nearestDot(geo, p[0], p[1]).dot, dragging: false, mode: null, before: states, changed: false };
    },
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
      const g = gesture.current;
      if (!g || g.id !== e.pointerId || !active) return;
      const p = point(e);
      if (!p) return;
      if (!g.dragging && Math.hypot(p[0] - g.x, p[1] - g.y) < U * 0.35) return;
      g.dragging = true;
      const near = nearestDot(geo, p[0], p[1]);
      if (near.dist > 0.36 || near.dot === g.dot) return;
      const along = edgesAlong(size, g.dot, near.dot);
      if (!along.length) return;
      // The first edge decides: dragging over a line erases, anything else draws.
      if (g.mode === null) g.mode = states[along[0]!] === FENCES_LINE ? FENCES_EMPTY : FENCES_LINE;
      if (along.some((edge) => g.before[edge] !== g.mode)) g.changed = true;
      pick(along);
      paint(along, g.mode);
      g.dot = near.dot;
    },
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => {
      const g = gesture.current;
      gesture.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Already released.
      }
      if (g?.dragging) {
        endDrag(g);
        return;
      }
      if (!g || !active || submitted.current) return;
      // A tap cycles the nearest edge: empty → line → ✕ → empty.
      pick([g.edge]);
      const now = states[g.edge] ?? FENCES_EMPTY;
      const next = now === FENCES_EMPTY ? FENCES_LINE : now === FENCES_LINE ? FENCES_CROSS : FENCES_EMPTY;
      setHistory((h) => [...h, states]);
      markChange(states, states.map((s, i) => (i === g.edge ? next : s)));
      setStates((current) => current.map((s, i) => (i === g.edge ? next : s)));
      soundCue(fencesEdgeCue(next));
    },
    onPointerCancel: () => {
      const g = gesture.current;
      gesture.current = null;
      if (g?.dragging) endDrag(g);
    },
  };

  /** A drag that changed the board is one Undo step. */
  function endDrag(g: { before: number[]; changed: boolean }) {
    if (g.changed) setHistory((h) => [...h, g.before]);
    setLifted((n) => n + 1);
  }

  const marked = states.some((s) => s !== FENCES_EMPTY);
  const canUndo = active && !submitted.current && history.length > 0;
  const canReset = active && !submitted.current && marked;
  const undo = () => {
    if (!canUndo) return;
    soundCue("fences.undo");
    gesture.current = null;
    const back = history[history.length - 1]!;
    markChange(states, back);
    setStates(back);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("fences.reset");
    gesture.current = null;
    setHistory((h) => [...h, states]);
    const cleared = new Array<number>(fencesEdgeCount(size)).fill(FENCES_EMPTY);
    markChange(states, cleared);
    setStates(cleared);
  };

  // Desktop keys: Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  });

  if (!data) return null;

  const board = (
    <FencesBoard
      size={size}
      clues={clues}
      states={states}
      solved={solved}
      handlers={handlers}
      svgRef={svgRef}
      cellH={geo.uh}
      pad={geo.pad}
      fresh={fresh}
      finish={finish}
      still={still}
      ties={data.ties}
      picked={finish ? null : picked}
    />
  );
  const button = "gf-glass h-11 flex-1 rounded-lg border border-border bg-card font-display text-sm font-bold uppercase tracking-widest disabled:opacity-40";

  return (
    <div data-logic-stage="fences" data-logic-result={finish ?? undefined} data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      {live ? (
        <div ref={arenaRef} data-game-arena="logic" data-ll-arena="" className="-mx-2" style={{ width: "calc(100% + 16px)", maxWidth: "none" }}>
          <div
            ref={frameRef}
            className={`ll-frame ${box ? "" : "logic-square"}`}
            data-ll-room=""
            data-loop-wrong={loopWrong ? "" : undefined}
            style={box ? { width: box.width, height: box.height } : undefined}
          >
            {board}
          </div>
        </div>
      ) : (
        <div data-game-arena="logic" className="px-3">
          <p className="logic-status font-mono text-xs uppercase tracking-widest text-muted-foreground">
            numbers met <span className="text-primary">{met}</span> / {numbered}
          </p>
          <div ref={frameRef} className="logic-square logic-glass-frame fences-frame" data-ll-room="" data-loop-wrong={loopWrong ? "" : undefined}>
            {board}
          </div>
          <LiveSummary inArena className="logic-status" items={[<SummaryItem key="lines" label="Lines" value={lineCount} />]} />
        </div>
      )}
      <div data-game-controls="actions" data-logic-dock="fences" className={agreed ? LOGIC_DOCK_NOTED_CLASS : LOGIC_DOCK_CLASS}>
        {agreed ? <LogicNote text={tieNote(data.ties ?? [], states, picked)} /> : null}
        <LogicDock
          undoCost={agreed ? "free" : undefined}
          canUndo={canUndo}
          canReset={canReset}
          onUndo={undo}
          onReset={reset}
          middle={live && !figureShown ? <span data-figure-twin="">Met {met} / {numbered}</span> : null}
        />
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- the reveal */

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "fences") return null;
  // Lines on the loop (the reveal's tally); the public half (no loop) counts the numbers met.
  const mine = decodeFences(answer, puzzle.size);
  const myEdges = mine.flatMap((s, e) => (s === FENCES_LINE ? [e] : []));
  if (puzzle.solution?.length) {
    const of = new Set(puzzle.solution).size;
    // Lines on the loop less lines off it, as the grader's credit: drawing every edge never reads as the loop.
    const t = tallySets(myEdges, puzzle.solution, "lines");
    return count(fencesSolved(puzzle, answer) ? of : t.right - t.wrong, of, "lines right", { one: "line right" });
  }
  const mySet = new Set(myEdges);
  const met = puzzle.clues.filter((c, cell) => c >= 0 && cellLineCount(puzzle.size, cell, mySet) === c).length;
  return count(met, puzzle.clues.filter((c) => c >= 0).length, "numbers met", { one: "number met" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "fences") return null;
  const n = fencesEdgeCount(puzzle.size);
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length > 0;
  const solEdges = new Set(puzzle.solution ?? []);
  const solution = new Array<number>(n).fill(FENCES_EMPTY);
  for (const e of solEdges) solution[e] = FENCES_LINE;
  // The player's lines only (their ✕ notes are not shown).
  const mine = decodeFences(myAnswer ?? "", puzzle.size).map((s) => (s === FENCES_LINE ? FENCES_LINE : FENCES_EMPTY));
  const myEdges = mine.flatMap((s, e) => (s === FENCES_LINE ? [e] : []));
  const mySet = new Set(myEdges);
  const wrong = new Set(hasSolution ? myEdges.filter((e) => !solEdges.has(e)) : []);
  const missed = new Set(hasSolution ? [...solEdges].filter((e) => !mySet.has(e)) : []);
  const met = puzzle.clues.filter((c, cell) => c >= 0 && cellLineCount(puzzle.size, cell, mySet) === c).length;
  const clues = puzzle.clues.filter((c) => c >= 0).length;
  const board = (states: number[], compare: boolean) => (
    <div className="logic-glass-frame fences-frame w-full" data-ll-room="" style={{ aspectRatio: "1" }}>
      <FencesBoard size={puzzle.size} clues={puzzle.clues} ties={puzzle.ties} states={states} wrongEdges={compare ? wrong : undefined} missedEdges={compare ? missed : undefined} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="fences"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(mine, true)}
      solution={board(solution, false)}
      tally={tallySets(myEdges, solEdges, "lines")}
      facts={[
        ...(myCorrect ? [] : [{ label: "Numbers met", value: `${met} of ${clues}` }]),
        ...(mistakes !== null ? [{ label: usesLooplineAgreed(puzzle) ? "Strokes that broke a rule" : "Mistakes", value: String(mistakes) }] : []),
      ]}
    />
  );
}

export const fencesPuzzle: PuzzleDefinition = {
  key: "fences",
  name: gameDisplayName("fences"),
  category: "logic",
  timeLimitMs: FENCES_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "fences", fencesRev: 1, size: FENCES_SIZE, clues: new Array(FENCES_SIZE * FENCES_SIZE).fill(-1) }) satisfies FencesPuzzleData,
  check: (answer, puzzle) => puzzle.type === "fences" && fencesSolved(puzzle, answer),
  revealHeading: "The loop",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};

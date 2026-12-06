import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { Button } from "@/components/ui/button";
import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import {
  FENCES_CROSS,
  FENCES_EMPTY,
  FENCES_LINE,
  cellLineCount,
  decodeFences,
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
import { logicArt } from "./logicArt";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";
import { LiveSummary, SummaryItem, useFrameProgress } from "@/components/puzzles/batchP/LiveSummary";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** SVG units: one cell, and the margin round the dots. */
const U = 100;
const PAD = 22;

const view = (size: number) => size * U + 2 * PAD;
const dotXY = (size: number, dot: number): [number, number] => {
  const w = size + 1;
  return [PAD + (dot % w) * U, PAD + Math.floor(dot / w) * U];
};

/** The edge nearest a point (SVG units): the closer grid line, the cell span it sits in. */
function nearestEdge(size: number, x: number, y: number): number {
  const fx = (x - PAD) / U;
  const fy = (y - PAD) / U;
  const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
  const dy = Math.abs(fy - Math.round(fy));
  const dx = Math.abs(fx - Math.round(fx));
  if (dy <= dx) return hEdge(size, clamp(Math.round(fy), size), clamp(Math.floor(fx), size - 1));
  return vEdge(size, clamp(Math.floor(fy), size - 1), clamp(Math.round(fx), size));
}

/** The dot nearest a point, and its distance in cells. */
function nearestDot(size: number, x: number, y: number): { dot: number; dist: number } {
  const fx = (x - PAD) / U;
  const fy = (y - PAD) / U;
  const c = Math.max(0, Math.min(size, Math.round(fx)));
  const r = Math.max(0, Math.min(size, Math.round(fy)));
  return { dot: r * (size + 1) + c, dist: Math.hypot(fx - c, fy - r) };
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
}) {
  const vb = view(size);
  const lines = useMemo(() => new Set(states.flatMap((s, e) => (s === FENCES_LINE ? [e] : []))), [states]);
  const edges = fencesEdgeCount(size);
  const dots = (size + 1) * (size + 1);
  const stroke = small ? 14 : 12;
  let order = 0;
  // Stage 12 F3 (Joe, 5 Dec 2026; display only): each line's place going once round the loop, so the solve traces it in
  // bold gold (CSS under [data-logic-solved]).
  const loopAt = useMemo(() => fencesLoopOrder(size, lines), [size, lines]);
  const loopStep = loopAt.size > 1 ? Math.min(12, FENCES_TRACE_MS / loopAt.size) : 0;
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vb} ${vb}`}
      className={`fences-board logic2-fences block h-full w-full select-none ${small ? "fences-small" : ""}`}
      data-logic2="fences"
      data-fences-solved={solved ? "" : undefined}
      style={handlers ? { touchAction: "none", overscrollBehavior: "none" } : undefined}
      {...(handlers ?? {})}
      role="img"
      aria-label="Loopline board"
    >
      {/* The Logic overhaul (15 Nov 2026): a black slate board (a Blender render) under everything. */}
      <image href={logicArt("fences-slate")} x={0} y={0} width={vb} height={vb} preserveAspectRatio="none" className="fences-slate" />
      {/* Cell wells. */}
      {Array.from({ length: size * size }, (_, cell) => (
        <rect
          key={`c${cell}`}
          className="fences-cell"
          x={PAD + (cell % size) * U + 6}
          y={PAD + Math.floor(cell / size) * U + 6}
          width={U - 12}
          height={U - 12}
          rx={10}
        />
      ))}
      {/* Empty edges: faint guides. */}
      {Array.from({ length: edges }, (_, e) => {
        if (states[e] === FENCES_LINE) return null;
        const [a, b] = edgeDots(size, e).map((d) => dotXY(size, d));
        if (states[e] === FENCES_CROSS) {
          const mx = (a![0] + b![0]) / 2;
          const my = (a![1] + b![1]) / 2;
          const k = small ? 10 : 9;
          return (
            <g key={`x${e}`} className="fences-cross">
              <line x1={mx - k} y1={my - k} x2={mx + k} y2={my + k} />
              <line x1={mx - k} y1={my + k} x2={mx + k} y2={my - k} />
            </g>
          );
        }
        return <line key={`g${e}`} className="fences-guide" x1={a![0]} y1={a![1]} x2={b![0]} y2={b![1]} />;
      })}
      {/* Lines. */}
      {Array.from({ length: edges }, (_, e) => {
        if (states[e] !== FENCES_LINE) return null;
        const [a, b] = edgeDots(size, e).map((d) => dotXY(size, d));
        return (
          <line
            key={`l${e}`}
            className="fences-line"
            data-wrong={wrongEdges?.has(e) ? "" : undefined}
            x1={a![0]}
            y1={a![1]}
            x2={b![0]}
            y2={b![1]}
            strokeWidth={stroke}
            style={{
              "--fences-i": order++ % 40,
              "--fences-h": isHorizontal(size, e) ? 0 : 1,
              "--fences-loop-at": `${Math.round((loopAt.get(e) ?? 0) * loopStep)}ms`,
              "--fences-sw": stroke,
            } as CSSProperties}
          />
        );
      })}
      {/* The Logic overhaul (15 Nov 2026): a narrow highlight along each line, so the loop reads as round gold wire. */}
      <g className="logic2-wire-hl" aria-hidden="true">
        {Array.from({ length: edges }, (_, e) => {
          if (states[e] !== FENCES_LINE || wrongEdges?.has(e)) return null;
          const [a, b] = edgeDots(size, e).map((d) => dotXY(size, d));
          const off = -stroke * 0.16;
          return <line key={`h${e}`} x1={a![0] + off} y1={a![1] + off} x2={b![0] + off} y2={b![1] + off} strokeWidth={stroke * 0.3} />;
        })}
      </g>
      {missedEdges && missedEdges.size > 0 ? (
        <g className="logic2-fences-missed" data-missed-edges={missedEdges.size}>
          {[...missedEdges].map((e) => {
            const [a, b] = edgeDots(size, e).map((d) => dotXY(size, d));
            return <line key={`m${e}`} x1={a![0]} y1={a![1]} x2={b![0]} y2={b![1]} strokeWidth={stroke} />;
          })}
        </g>
      ) : null}
      {/* Dots. */}
      {Array.from({ length: dots }, (_, d) => {
        const [x, y] = dotXY(size, d);
        const r = small ? 12 : 11;
        return <image key={`d${d}`} className="fences-dot logic2-peg" href={logicArt("fences-peg")} x={x - r} y={y - r} width={2 * r} height={2 * r} />;
      })}
      {/* Numbers. */}
      {clues.map((n, cell) => {
        if (n < 0) return null;
        const k = cellLineCount(size, cell, lines);
        const tone = k === n ? "met" : k > n ? "over" : "open";
        return (
          <text
            key={`n${cell}`}
            className="fences-clue"
            data-clue={cell}
            data-tone={tone}
            x={PAD + (cell % size) * U + U / 2}
            y={PAD + Math.floor(cell / size) * U + U / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={small ? 66 : 60}
          >
            {n}
          </text>
        );
      })}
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

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: FencesPuzzleData | null = puzzle.type === "fences" ? puzzle : null;
  const size = data?.size ?? FENCES_SIZE;
  const clues = data?.clues ?? [];
  const [states, setStates] = useStageState<number[]>(stateKey ?? "fences", "fencesEdges", () =>
    new Array<number>(fencesEdgeCount(size)).fill(FENCES_EMPTY),
  );
  const svgRef = useRef<SVGSVGElement | null>(null);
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

  const encoded = encodeFences(states);
  const solved = Boolean(data && fencesSolved(data, encoded));
  const solving = useSolveFx("fences", solved);
  const lineCount = states.filter((s) => s === FENCES_LINE).length;
  const lineSet = new Set(fencesLines(encoded, size));
  const met = clues.filter((n, cell) => n >= 0 && cellLineCount(size, cell, lineSet) === n).length;
  const numbered = clues.filter((n) => n >= 0).length;
  const inFrame = useFrameProgress(met, numbered, "numbers met");

  // The Logic overhaul's effects (15 Nov 2026, the effects kit), after each change: a number newly met pops gold with a
  // tick, one newly over shakes red with a low tick, and a loop that closes but isn't the answer flashes once with its
  // failing numbers lit (the right loop is the solve).
  const fxSeen = useRef<{ met: Set<number>; over: Set<number>; loop: boolean } | null>(null);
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
    const loop = lines.length > 0 && isSingleLoop(size, lines);
    const before = fxSeen.current;
    fxSeen.current = { met: metNow, over: overNow, loop };
    if (!before || !svg) return;
    const clueEl = (cell: number) => svg.querySelector(`[data-clue="${cell}"]`);
    const newMet = [...metNow].filter((c) => !before.met.has(c));
    const newOver = [...overNow].filter((c) => !before.over.has(c));
    if (newOver.length) {
      soundCue("fences.over");
      for (const c of newOver) gameFx("wrong", clueEl(c), { silent: true, noHaptic: true });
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

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  useEffect(() => {
    if (!data || locked || submitted.current || !solved) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  const active = !locked && data !== null;

  const point = (e: ReactPointerEvent<SVGSVGElement>): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const vb = view(size);
    return [((e.clientX - rect.left) / rect.width) * vb, ((e.clientY - rect.top) / rect.height) * vb];
  };

  /** Sets edges to a state (a drag's draw or erase); a paint that changes nothing makes no sound. */
  const paint = (edges: number[], to: number) => {
    if (!edges.length) return;
    const cue = fencesPaintCue(states, edges, to);
    setStates((current) => {
      if (edges.every((e) => current[e] === to)) return current;
      const next = [...current];
      for (const e of edges) next[e] = to;
      return next;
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
      gesture.current = { id: e.pointerId, x: p[0], y: p[1], edge: nearestEdge(size, p[0], p[1]), dot: nearestDot(size, p[0], p[1]).dot, dragging: false, mode: null, before: states, changed: false };
    },
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
      const g = gesture.current;
      if (!g || g.id !== e.pointerId || !active) return;
      const p = point(e);
      if (!p) return;
      if (!g.dragging && Math.hypot(p[0] - g.x, p[1] - g.y) < U * 0.35) return;
      g.dragging = true;
      const near = nearestDot(size, p[0], p[1]);
      if (near.dist > 0.36 || near.dot === g.dot) return;
      const along = edgesAlong(size, g.dot, near.dot);
      if (!along.length) return;
      // The first edge decides: dragging over a line erases, anything else draws.
      if (g.mode === null) g.mode = states[along[0]!] === FENCES_LINE ? FENCES_EMPTY : FENCES_LINE;
      if (along.some((edge) => g.before[edge] !== g.mode)) g.changed = true;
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
      const now = states[g.edge] ?? FENCES_EMPTY;
      const next = now === FENCES_EMPTY ? FENCES_LINE : now === FENCES_LINE ? FENCES_CROSS : FENCES_EMPTY;
      setHistory((h) => [...h, states]);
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
  }

  const marked = states.some((s) => s !== FENCES_EMPTY);
  const canUndo = active && !submitted.current && history.length > 0;
  const canReset = active && !submitted.current && marked;
  const undo = () => {
    if (!canUndo) return;
    soundCue("fences.undo");
    gesture.current = null;
    setStates(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("fences.reset");
    gesture.current = null;
    setHistory((h) => [...h, states]);
    setStates(new Array<number>(fencesEdgeCount(size)).fill(FENCES_EMPTY));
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

  return (
    <div data-logic-stage="fences" data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div data-game-arena="logic" className="px-3">
        {inFrame ? null : (
          <p className="logic-status font-mono text-xs uppercase tracking-widest text-muted-foreground">
            numbers met <span className="text-primary">{met}</span> / {numbered}
          </p>
        )}
        <div className="logic-square logic-glass-frame fences-frame" data-loop-wrong={loopWrong ? "" : undefined}>
          <FencesBoard size={size} clues={clues} states={states} solved={solving} handlers={handlers} svgRef={svgRef} />
        </div>
        <LiveSummary inArena className="logic-status" items={[<SummaryItem key="lines" label="Lines" value={lineCount} />]} />
      </div>
      <div data-game-controls="actions" data-logic2-actions="" className="flex shrink-0 gap-3 px-3">
        <Button variant="outline"
          type="button"
          disabled={!canUndo}
          onClick={undo}
          className="gf-glass h-11 flex-1 rounded-lg border border-border bg-card font-display text-sm font-bold uppercase tracking-widest text-foreground disabled:opacity-40"
        >
          Undo
        </Button>
        <Button variant="outline"
          type="button"
          disabled={!canReset}
          onClick={reset}
          className="gf-glass h-11 flex-1 rounded-lg border border-border bg-card font-display text-sm font-bold uppercase tracking-widest text-muted-foreground disabled:opacity-40"
        >
          Reset
        </Button>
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
    <div className="logic-glass-frame fences-frame w-full" style={{ aspectRatio: "1" }}>
      <FencesBoard size={puzzle.size} clues={puzzle.clues} states={states} wrongEdges={compare ? wrong : undefined} missedEdges={compare ? missed : undefined} />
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
        ...(mistakes !== null ? [{ label: "Mistakes", value: String(mistakes) }] : []),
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

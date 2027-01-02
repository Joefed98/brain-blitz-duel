import { sameLockedBoard } from "./sameLockedBoard";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useGameKeys } from "@/lib/desktop";
import { useShownState, useShownValue, useStageState } from "@/lib/duel/stageState";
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

import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { pointsBetween } from "@/components/puzzles/touch";
import { FencesBoard, dotXY, fencesDotDegrees, panelGeo, tieLabel, type FencesFresh, type LoopGeo } from "@/components/puzzles/fences/LoopBoard";
import { LoopFinish, LoopGround } from "@/components/puzzles/fences/LoopFinish";
import { LoopSign } from "@/components/puzzles/fences/LoopSign";
import { PlayActions, PlayButton, PlayCount } from "@/components/frame/Placement";
import { fencesLine } from "@/components/puzzles/looksA/lines";
import { useLookFinish } from "@/components/puzzles/looksA/play";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { prefersReducedMotion } from "@/lib/motion";
import { usesLooplineAgreed } from "@/lib/duel/agreed/loopline";
import { loopTieBroken, type LoopTie } from "@/lib/duel/agreed/loopTies";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

export { FencesBoard };

/**
 * The edge nearest a point (board px): the closer grid line by its drawn distance (a tall square's sides are further
 * from its middle than its top and bottom), the cell span it sits in. So a touch lands on the edge drawn nearest it.
 */
export function nearestEdge(g: LoopGeo, x: number, y: number): number {
  const { size } = g;
  const fx = (x - g.x0) / g.cw;
  const fy = (y - g.y0) / g.ch;
  const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
  const dy = Math.abs(fy - Math.round(fy)) * g.ch;
  const dx = Math.abs(fx - Math.round(fx)) * g.cw;
  if (dy <= dx) return hEdge(size, clamp(Math.round(fy), size), clamp(Math.floor(fx), size - 1));
  return vEdge(size, clamp(Math.floor(fy), size - 1), clamp(Math.round(fx), size));
}

/** The dot nearest a point, and its drawn distance in cell widths. */
function nearestDot(g: LoopGeo, x: number, y: number): { dot: number; dist: number } {
  const { size } = g;
  const fx = (x - g.x0) / g.cw;
  const fy = (y - g.y0) / g.ch;
  const c = Math.max(0, Math.min(size, Math.round(fx)));
  const r = Math.max(0, Math.min(size, Math.round(fy)));
  return { dot: r * (size + 1) + c, dist: Math.hypot(fx - c, ((fy - r) * g.ch) / g.cw) };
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

/** Boards up to this size keep square cells on the background (Joe, 24 Dec 2026); larger ones fill the panel as signed. */
const SQUARE_SIZE = 5;
/** The widest the panel grows (a computer's arena). */
const MAX_W = 560;

/** The cue for an edge's new state (Logic review, 15 Nov 2026): a line draws, a ✕ crosses, clearing clears. */
export function fencesEdgeCue(to: number): "fences.draw" | "fences.cross" | "fences.clear" {
  return to === FENCES_LINE ? "fences.draw" : to === FENCES_CROSS ? "fences.cross" : "fences.clear";
}

/** A drag's paint cue: none when every edge already holds the state (nothing changes). */
export function fencesPaintCue(states: readonly number[], edges: readonly number[], to: number): "fences.draw" | "fences.cross" | "fences.clear" | null {
  return edges.length === 0 || edges.every((e) => states[e] === to) ? null : fencesEdgeCue(to);
}

/** For screen readers: what the pairs mean, the one touched, or the one whose edges cannot both stand. */
function tieNote(ties: readonly LoopTie[], states: readonly number[], picked: number | null): string {
  if (!ties.length) return "";
  const says = (t: LoopTie) => (t.opposite ? "exactly one of the two is on the loop" : "both on the loop, or both off");
  const broken = ties.findIndex((t) => loopTieBroken(t, states));
  if (broken >= 0) return `Pair ${tieLabel(ties, broken)} disagrees: ${says(ties[broken]!)}`;
  const at = ties.findIndex((t) => t.a === picked || t.b === picked);
  if (at >= 0) return `Pair ${tieLabel(ties, at)}: ${says(ties[at]!)}`;
  return ties[0]!.opposite ? "≠ pair: exactly one is on the loop" : "Matching tags: both on the loop, or both off";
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
    /** Where the finger was last read (client px), and the next dot it passed by without reaching. */
    at: { x: number; y: number };
    via: number | null;
  } | null>(null);
  /** The board as last changed (a fast drag crosses several dots between renders). */
  const board = useRef(states);
  board.current = states;
  /** Boards before each change (a tap, a whole drag, a reset), newest last; device memory only. */
  const [history, setHistory] = useState<number[][]>([]);

  // The live round's panel fills the arena as signed; the Easy board keeps square cells and stands on the background, and
  // so does a recorded demo's (its touches were made on square cells).
  const live = useInFrame();
  const [room, setRoom] = useState({ w: 382, h: 688 });
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return;
    const measure = () => {
      const next = { w: Math.max(160, Math.min(MAX_W, arena.clientWidth)), h: Math.max(160, arena.clientHeight) };
      setRoom((r) => (r.w === next.w && r.h === next.h ? r : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(arena);
    return () => ro.disconnect();
  }, []);
  const square = !live || size <= SQUARE_SIZE;
  const geo = useMemo(() => panelGeo(size, room.w, room.h - (square ? 2 : 4), square), [size, room.w, room.h, square]);

  const encoded = encodeFences(states);
  const solved = Boolean(data && fencesSolved(data, encoded));
  const lineSet = new Set(fencesLines(encoded, size));
  const met = clues.filter((n, cell) => n >= 0 && cellLineCount(size, cell, lineSet) === n).length;
  const numbered = clues.filter((n) => n >= 0).length;

  /** The change just made, for its small effect (a wire lighting along, a ✕ popping in). */
  const [fresh, setFresh] = useState<FencesFresh | null>(null);
  const end = useLookFinish("fences");
  /** Changes made and still standing: Undo takes one back. Kept with the board, so a reload shows the same count. */
  const [moves, setMoves] = useStageState<number>(stateKey ?? "fences", "fencesMoves", () => 0);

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
        c.setAttribute("d", `M${mx - 4.4} ${my - 4.4}l8.8 8.8m0 -8.8l-8.8 8.8`);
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
  const [picked, setPicked] = useShownState<number | null>(stateKey, "picked", null);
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

  const active = !locked && data !== null && end === null;

  const point = (e: { clientX: number; clientY: number }): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [((e.clientX - rect.left) / rect.width) * geo.w, ((e.clientY - rect.top) / rect.height) * geo.h];
  };

  /** Sets edges to a state (a drag's draw or erase); a paint that changes nothing makes no sound. */
  const paint = (edges: number[], to: number) => {
    if (!edges.length) return;
    const now = board.current;
    const cue = fencesPaintCue(now, edges, to);
    if (edges.every((e) => now[e] === to)) return;
    const next = [...now];
    for (const e of edges) next[e] = to;
    markChange(now, next);
    board.current = next;
    setStates(next);
    if (cue) soundCue(cue);
  };

  type Gesture = NonNullable<typeof gesture.current>;
  /** A tap cycles the nearest edge: empty → line → ✕ → empty. */
  const tap = (g: Gesture) => {
    if (!active || submitted.current) return;
    pick([g.edge]);
    const was = board.current;
    const now = was[g.edge] ?? FENCES_EMPTY;
    const next = now === FENCES_EMPTY ? FENCES_LINE : now === FENCES_LINE ? FENCES_CROSS : FENCES_EMPTY;
    const after = was.map((s, i) => (i === g.edge ? next : s));
    setHistory((h) => [...h, was]);
    setMoves((n) => n + 1);
    markChange(was, after);
    board.current = after;
    setStates(after);
    soundCue(fencesEdgeCue(next));
  };

  /** One point of a drag: the edges to the dot it is at, round the corner it passed by if it cut one. */
  const dragTo = (g: Gesture, clientX: number, clientY: number) => {
    const p = point({ clientX, clientY });
    if (!p) return;
    if (!g.dragging && Math.hypot(p[0] - g.x, p[1] - g.y) < geo.cw * 0.35) return;
    g.dragging = true;
    const near = nearestDot(geo, p[0], p[1]);
    if (near.dot === g.dot) {
      if (near.dist <= 0.36) g.via = null;
      return;
    }
    if (near.dist > 0.36) {
      if (near.dist < 0.5 && edgesAlong(size, g.dot, near.dot).length === 1) g.via = near.dot;
      return;
    }
    // A fast drag can run on before the closed loop is sent in: it never undoes it.
    if (data && fencesSolved(data, encodeFences(board.current))) return;
    const straight = edgesAlong(size, g.dot, near.dot);
    const first = g.via === null ? [] : edgesAlong(size, g.dot, g.via);
    const then = g.via === null ? [] : edgesAlong(size, g.via, near.dot);
    const along = straight.length ? straight : first.length === 1 && then.length === 1 ? [...first, ...then] : [];
    if (!along.length) return;
    // The first edge decides: dragging over a line erases, anything else draws.
    if (g.mode === null) g.mode = board.current[along[0]!] === FENCES_LINE ? FENCES_EMPTY : FENCES_LINE;
    if (along.some((edge) => g.before[edge] !== g.mode)) g.changed = true;
    pick(along);
    paint(along, g.mode);
    g.dot = near.dot;
    g.via = null;
  };

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => {
      if (!active || submitted.current) return;
      const p = point(e);
      if (!p) return;
      e.preventDefault();
      // Two quick thumbs: the first one's tap counts as the next lands; a line being drawn keeps its finger.
      const held = gesture.current;
      if (held && held.id !== e.pointerId) {
        if (!held.dragging) tap(held);
        else if (!e.isPrimary) return;
        else endDrag(held);
      }
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Capture is a nicety.
      }
      gesture.current = { id: e.pointerId, x: p[0], y: p[1], edge: nearestEdge(geo, p[0], p[1]), dot: nearestDot(geo, p[0], p[1]).dot, dragging: false, mode: null, before: board.current, changed: false, at: { x: e.clientX, y: e.clientY }, via: null };
    },
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
      const g = gesture.current;
      if (!g || g.id !== e.pointerId || !active) return;
      const from = g.at;
      g.at = { x: e.clientX, y: e.clientY };
      for (const at of pointsBetween(from, g.at, geo.cw / 5)) dragTo(g, at.x, at.y);
    },
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => {
      const g = gesture.current;
      if (g?.id !== e.pointerId) return;
      gesture.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Already released.
      }
      if (g.dragging) endDrag(g);
      else tap(g);
    },
    onPointerCancel: (e: ReactPointerEvent<SVGSVGElement>) => {
      const g = gesture.current;
      if (g?.id !== e.pointerId) return;
      gesture.current = null;
      if (g.dragging) endDrag(g);
    },
  };

  /** A drag that changed the board is one Undo step. */
  function endDrag(g: { before: number[]; changed: boolean }) {
    if (g.changed) {
      setHistory((h) => [...h, g.before]);
      setMoves((n) => n + 1);
    }
    setLifted((n) => n + 1);
  }

  const marked = states.some((s) => s !== FENCES_EMPTY);
  const canUndo = useShownValue(stateKey, "undo", active && !submitted.current && history.length > 0);
  const canReset = active && !submitted.current && marked;
  const undo = () => {
    if (!canUndo) return;
    soundCue("fences.undo");
    gesture.current = null;
    const back = history[history.length - 1]!;
    markChange(states, back);
    setStates(back);
    setHistory((h) => h.slice(0, -1));
    setMoves((n) => Math.max(0, n - 1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("fences.reset");
    gesture.current = null;
    setHistory((h) => [...h, states]);
    setMoves((n) => n + 1);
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

  const moveWords = `${moves} move${moves === 1 ? "" : "s"}`;
  const last = fresh?.drawn.at(-1) ?? null;
  return (
    <div data-logic-stage="fences" data-look-a="fences" data-square={square ? "" : undefined} data-end-lit={end ? "" : undefined} data-stage-column="2" className="ll-stage relative flex min-h-0 flex-1 flex-col" style={end?.style}>
      <PlayCount>{moveWords}</PlayCount>
      <div ref={arenaRef} data-game-arena="logic" className="ll-arena relative min-h-0 w-full flex-1">
        <div ref={frameRef} className="ll-frame" data-loop-wrong={loopWrong ? "" : undefined} style={{ width: geo.w, height: geo.h }}>
          <FencesBoard
            size={size}
            clues={clues}
            states={states}
            geo={geo}
            handlers={handlers}
            svgRef={svgRef}
            fresh={end ? null : fresh}
            ties={data.ties}
            picked={end ? null : picked}
            clash={loopWrong > 0 && !end}
            finish={end ? (end.win ? "win" : "loss") : undefined}
            under={end?.win ? <LoopGround geo={geo} states={states} from={last} /> : null}
          >
            {end ? <LoopFinish win={end.win} geo={geo} states={states} clues={clues} from={last} /> : null}
          </FencesBoard>
        </div>
      </div>
      <PlayActions>
        <PlayButton tone="blue" className="la-btn" data-puzzle-label="" disabled={!canUndo} onClick={undo}>
          Undo
        </PlayButton>
        <PlayButton tone="blue" className="la-btn" data-puzzle-label="" disabled={!canReset} onClick={reset}>
          Reset
        </PlayButton>
      </PlayActions>
      <p className="sr-only" aria-live="polite">
        {`Numbers met ${met} of ${numbered}. ${agreed ? tieNote(data.ties ?? [], states, picked) : ""}`}
      </p>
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
        ...(myCorrect ? [] : [{ label: "Clues met", value: `${met} of ${clues}` }]),
        ...(mistakes !== null ? [{ label: usesLooplineAgreed(puzzle) ? "Invalid strokes" : "Mistakes", value: String(mistakes) }] : []),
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
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3_800, loss: 3_200 }, Box: LoopSign, line: fencesLine }),
};

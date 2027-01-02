import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { devDiagnosticsOn } from "@/lib/arcade/diagnostics";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";

/** A major scale (semitones): each step's note climbs it, wrapping every octave (the Logic overhaul, 15 Nov 2026). */
const STEP_SCALE = [0, 2, 4, 5, 7, 9, 11];
export function trailStepRate(step: number): number {
  return 2 ** (STEP_SCALE[(Math.max(1, step) - 1) % STEP_SCALE.length]! / 12);
}
import { trCanStep, trComplete, trCrossingsUsed, trCorrectPrefix, trCorrectTiles, trCountSolutions, trDecode, trDragPath, trEncode, trRules, trSide, trTapPath, trUndoPlayer, trSlots, type TrailRules } from "@/lib/duel/trail";
import { usesPuzzlesB } from "@/lib/duel/puzzlesB";
import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import { TRAIL_TIME_MS, type TrailPuzzleData } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { pointsBetween, TAP_SLIP_PX } from "@/components/puzzles/touch";
import { LogicReveal, extraCount } from "./logic2Reveal";
import { useStageGoal } from "@/components/duel/GameFrame";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { LookActions, LookButton, LookStage, useLookEnd } from "./logicC/LookStage";
import { Grid } from "./logicC/TrailBoard";
import { TrailBox } from "./logicC/TrailBox";

const NO_TOUCH: CSSProperties = {
  touchAction: "none",
  overscrollBehavior: "none",
  userSelect: "none",
  WebkitUserSelect: "none",
};

/** The finish, last input to box (the signed sheet's own lengths, ms). */
export const TRAIL_WIN_MS = 3_700;
export const TRAIL_LOSS_MS = 3_500;

/** The tile scene draws a corner of this board. */
export { Grid } from "./logicC/TrailBoard";

/** trailRev 1: each region's letter; its colour is the board's (trail-dec24.css, `data-region`). */
const REGION_NAMES = ["A", "B", "C", "D"];

/** trailRev 1: the crossings used and needed, one a region: green when exact, red when over. A drag about to cross shows the count it would make. */
function CrossingCounts({ rules, path, preview }: { rules: TrailRules; path: readonly number[]; preview?: { from: number; to: number } | null }) {
  const used = trCrossingsUsed(rules, path);
  return (
    <span data-trail-crossings="" className="trb-counts">
      {rules.crossings.map((need, r) => {
        const next = preview && (preview.from === r || preview.to === r);
        const now = used[r]! + (next ? 1 : 0);
        return (
          <span
            key={r}
            role="img"
            data-region={r}
            data-state={need < 0 ? "hidden" : now > need ? "over" : now === need ? "met" : "short"}
            data-preview={next ? "" : undefined}
            aria-label={`Region ${REGION_NAMES[r]}: ${now} of ${need < 0 ? "an unknown number of" : need} crossings${next ? " if you cross here" : ""}`}
          >
            <i aria-hidden="true" />
            {now}
            <em>/</em>
            {need < 0 ? "?" : need}
          </span>
        );
      })}
    </span>
  );
}

/**
 * A 5×5 board with six fixed numbers, three regions and one solution, the path drawn once a step at a time. It is never
 * dealt (Logic review, 15 Nov 2026: it used to be the bank's first board): made by the bank's own method from a seed of its
 * own (tryTrailTurns("normal") on seed 26122605), and logic-review-fixes-check proves it is no bank board and has exactly one path.
 */
export const EX_GIVENS: (number | null)[] = [null, null, null, null, 8, null, null, 25, 6, null, null, null, null, null, null, null, null, 22, 1, null, null, null, null, null, 2];
export const EX_PATH = [18, 24, 23, 19, 14, 8, 3, 4, 9, 13, 12, 6, 2, 1, 0, 5, 10, 15, 20, 21, 22, 17, 16, 11, 7];
export const EX_RULES: TrailRules = { regions: [1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 2, 2, 2, 0, 0, 2, 2, 2, 0, 0], crossings: [1, 3, 2] };

function IntroExample() {
  const [n, setN] = useState(1);
  useEffect(() => {
    if (n >= EX_PATH.length) return;
    const t = setTimeout(() => setN((v) => v + 1), n === 1 ? 700 : 150);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="trb-reveal-counts">
        <CrossingCounts rules={EX_RULES} path={EX_PATH.slice(0, n)} />
      </div>
      <Grid size={5} givens={EX_GIVENS} path={EX_PATH.slice(0, n)} cell={36} rules={EX_RULES} />
      <p className="max-w-[260px] text-center text-xs text-muted-foreground">
        Diagonal steps count. Reach each fixed number on its own step, and match each region’s crossings.
      </p>
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: TrailPuzzleData | null = puzzle.type === "trail" ? puzzle : null;
  const startCell = data ? data.givens.indexOf(1) : 0;
  const [path, setPath] = useStageState<number[]>(stateKey ?? "trail", "trailPath", () => [startCell]);
  const drawing = useRef(false);
  /** The finger on the board: where it landed and was last read, whether it slid past a tap, and whether it has drawn. */
  const press = useRef<{ id: number; cell: number; x: number; y: number; lx: number; ly: number; moved: boolean; drew: boolean } | null>(null);
  /** The path as last drawn (a fast drag makes several steps between renders). */
  const latest = useRef(path);
  latest.current = path;
  const lastRefused = useRef<number | null>(null);
  const submitted = useRef(false);
  const grid = useRef<HTMLDivElement | null>(null);
  const encoded = trEncode(path);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  // Non-passive: stop the page scrolling while a finger is on the grid.
  useEffect(() => {
    const node = grid.current;
    if (!node) return;
    const stop = (e: TouchEvent) => e.cancelable && e.preventDefault();
    node.addEventListener("touchmove", stop, { passive: false });
    node.addEventListener("touchstart", stop, { passive: false });
    return () => {
      node.removeEventListener("touchmove", stop);
      node.removeEventListener("touchstart", stop);
    };
  }, []);

  const slots = data ? trSlots(data.givens, path) : path;
  const rules = useMemo(() => (data ? trRules(data) : undefined), [data]);
  const complete = data ? trComplete(data.givens, slots, undefined, rules) : false;
  /** trailRev 1: the crossing a drag is about to make (the finger is over the next square, not yet at its centre). */
  const [preview, setPreview] = useState<{ from: number; to: number } | null>(null);
  useEffect(() => {
    if (!complete || submitted.current || locked) return;
    submitted.current = true;
    playCorrect();
    onSubmit(trEncode(slots));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete, locked]);
  const stoneAt = (c: number) => grid.current?.querySelector<HTMLElement>(`[data-trail-stone="${c}"]`);
  const numberAt = (c: number) => grid.current?.querySelector<HTMLElement>(`[data-trail-cell="${c}"]`);
  // Each step's sound and small effect (the stone it reached drops in); a step back lifts the end; a fixed number
  // reached on its own step glows gold with a chime and a few sparks. Never on the first render.
  const steps = slots.filter((c) => c >= 0).length;
  const lastSteps = useRef(steps);
  useEffect(() => {
    const endNow = data ? trDragPath(data.givens, path).at(-1) : undefined;
    if (steps > lastSteps.current) {
      soundCue("trail.step", trailStepRate(steps));
      if (endNow !== undefined) gameFx("drop", stoneAt(endNow), { silent: true });
      const reached = data ? slots.filter((c, i) => c >= 0 && data.givens[c] === i + 1 && i + 1 > lastSteps.current && i + 1 <= steps) : [];
      if (reached.length) {
        soundCue("trail.fixed");
        for (const c of reached) {
          gameFx("combo", stoneAt(c), { silent: true, count: 1 });
          const el = numberAt(c);
          el?.setAttribute("data-reached", "");
          window.setTimeout(() => el?.removeAttribute("data-reached"), 700);
        }
      }
    } else if (steps < lastSteps.current && steps > 1) {
      soundCue("trail.undo");
      if (endNow !== undefined) gameFx("tap", stoneAt(endNow), { silent: true });
    }
    lastSteps.current = steps;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);
  // The path whitens as the board completes (set before the paint), then the finish takes over.
  const ran = useRef(false);
  useBeforePaint(() => {
    if (!complete || ran.current) return;
    ran.current = true;
    soundCue("trail.solve");
  }, [complete]);
  const total = data ? data.givens.length : 36;
  const dragLength = data ? trDragPath(data.givens, path).length : 1;
  // The puzzle frame's own figure (the desktop's side panel): the path's length of the whole board.
  useLogicCounter(`Path ${dragLength}/${total}`);
  // The goal names the level's own last number (1 to 25 on Easy, 49 on Hard and Expert); the desktop's side panel shows it.
  useStageGoal("trail", data ? `Join 1 to ${total} through every square` : null);

  // The signed finishes: a pulse runs back along the path from its last number and lifts each stone; at the buzzer the
  // hills darken and the path stays lit to its last step. All of it is css on `data-trail-finish`.
  const end = useLookEnd("trail");

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's path on the board, worked
  // out from the public half by the shared solver, without sending it.
  useEffect(() => {
    if (!import.meta.env?.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      let found: number[] | null = null;
      trCountSolutions(data.givens, 1, trSide(data.givens.length), (p) => (found = [...p]), undefined, trRules(data));
      if (!found) return;
      submitted.current = true;
      setPath(found);
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Desktop keys: Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    if (!data) return false;
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (busy || slots.every((c, i) => c < 0 || data.givens.includes(i + 1))) return true;
    if (key === "r") reset();
    else undo();
    return true;
  });

  if (!data) return null;
  const busy = locked || complete;
  // The board's own size (5 × 5 to 7 × 7).
  const side = trSide(data.givens.length);

  const refuse = (c: number) => {
    if (lastRefused.current === c) return;
    lastRefused.current = c;
    // The kit's short shake on the refused stone and its number, and a low tick (a dim flicker under reduced motion).
    soundCue("trail.refused");
    gameFx("wrong", stoneAt(c), { silent: true, noHaptic: true });
    gameFx("wrong", numberAt(c), { silent: true, noHaptic: true });
  };

  /** The cell under the finger, only near its centre so diagonals are easy to hit. */
  const cellAt = (x: number, y: number, strict: boolean): number | null => {
    const rect = grid.current?.getBoundingClientRect();
    if (!rect) return null;
    // The board is square and its squares are even, so its own drawn size gives the pitch (a scaled intro demo too).
    const pitch = rect.width / side;
    const px = x - rect.left;
    const py = y - rect.top;
    const col = Math.floor(px / pitch);
    const row = Math.floor(py / pitch);
    if (col < 0 || row < 0 || col >= side || row >= side) return null;
    if (strict) {
      // Near the centre only, so diagonals are easy to hit.
      const dx = (px - (col + 0.5) * pitch) / (pitch * 0.4);
      const dy = (py - (row + 0.5) * pitch) / (pitch * 0.4);
      if (dx * dx + dy * dy > 1) return null;
    }
    return row * side + col;
  };

  const visit = (c: number) => {
    const path = latest.current;
    const slots = trSlots(data.givens, path);
    // A fast drag can run on before the finished path is sent in: it never undoes it.
    if (trComplete(data.givens, slots, undefined, rules)) return;
    const draw = (next: number[]) => {
      latest.current = next;
      setPath(next);
      if (press.current) press.current.drew = true;
      lastRefused.current = null;
    };
    const dragPath = trDragPath(data.givens, path);
    const end = dragPath[dragPath.length - 1];
    if (c === end) return;
    if (dragPath.length > 1 && c === dragPath[dragPath.length - 2]) {
      const next = path.length < data.givens.length ? path.slice(0, -1) : [...slots];
      if (path.length === data.givens.length) {
        if (end !== undefined && data.givens[end] == null) next[dragPath.length - 1] = -1;
        else { drawing.current = false; return; }
      }
      draw(next);
      return;
    }
    if (trCanStep(data.givens, dragPath, c) && (!slots.includes(c) || slots[dragPath.length] === c)) {
      const next = path.length < data.givens.length ? [...dragPath, c] : [...slots];
      if (path.length === data.givens.length) next[dragPath.length] = c;
      draw(next);
    } else refuse(c);
  };

  const down = (e: React.PointerEvent) => {
    if (busy) return;
    e.preventDefault();
    const c = cellAt(e.clientX, e.clientY, false);
    if (c === null) return;
    // Two quick thumbs: the first one's tap counts as the next lands; a path being drawn keeps its finger.
    const held = press.current;
    if (held && held.id !== e.pointerId) {
      if (held.drew && !e.isPrimary) return;
      if (!held.drew && !held.moved) tap(held.cell);
    }
    lastRefused.current = null;
    press.current = { id: e.pointerId, cell: c, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, drew: false };
    const dragPath = trDragPath(data.givens, latest.current);
    drawing.current = c === dragPath[dragPath.length - 1];
  };

  const move = (e: React.PointerEvent) => {
    const p = press.current;
    if (p?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_SLIP_PX) p.moved = true;
    const points = pointsBetween({ x: p.lx, y: p.ly }, { x: e.clientX, y: e.clientY }, (grid.current?.getBoundingClientRect().width ?? 0) / side / 4);
    [p.lx, p.ly] = [e.clientX, e.clientY];
    if (!drawing.current || busy) return;
    for (const at of points) {
      const passed = cellAt(at.x, at.y, true);
      if (passed !== null && drawing.current) visit(passed);
    }
    if (!rules) return;
    const over = cellAt(e.clientX, e.clientY, true) === null ? cellAt(e.clientX, e.clientY, false) : null;
    const walked = trDragPath(data.givens, latest.current);
    const end = walked[walked.length - 1];
    const cross = over !== null && end !== undefined && trCanStep(data.givens, walked, over) && rules.regions[over] !== rules.regions[end];
    const next = cross ? { from: rules.regions[end]!, to: rules.regions[over]! } : null;
    setPreview((was) => (was?.from === next?.from && was?.to === next?.to ? was : next));
  };

  const tap = (cell: number) => {
    if (busy) return;
    const next = trTapPath(data.givens, latest.current, cell);
    if (!next) return;
    latest.current = next;
    setPath(next);
    lastRefused.current = null;
  };
  const up = (e: React.PointerEvent) => {
    const p = press.current;
    if (p?.id !== e.pointerId) return;
    const started = drawing.current;
    press.current = null;
    drawing.current = false;
    setPreview(null);
    // A tap may slide, as long as it is let go of on its own square; one on the path's end is a drag once it slides away.
    if (!p.drew && (!p.moved || (!started && cellAt(e.clientX, e.clientY, false) === p.cell))) tap(p.cell);
  };
  const cancel = (e: React.PointerEvent) => {
    if (press.current?.id !== e.pointerId) return;
    drawing.current = false;
    press.current = null;
    setPreview(null);
  };

  const undo = () => {
    if (busy) return;
    setPath(trUndoPlayer(data.givens, path));
    lastRefused.current = null;
  };
  const reset = () => {
    if (busy) return;
    soundCue("trail.reset");
    lastSteps.current = 1;
    setPath([startCell]);
    lastRefused.current = null;
  };

  const idle = busy || slots.every((c, i) => c < 0 || data.givens.includes(i + 1));
  return (
    <LookStage
      game="trail"
      end={end}
      easy={side === 5 ? { cols: side, rows: side, maxCell: 76, around: [8, 0] } : undefined}
      attrs={{ "data-polish": "trail", "data-play-area": "" }}
      style={NO_TOUCH}
      count={rules ? <CrossingCounts rules={rules} path={slots} preview={end ? null : preview} /> : `Path ${dragLength} / ${total}`}
      actions={
        <LookActions dock="trail" data-game-controls="actions" className="gap-3">
          <LookButton tone="violet" disabled={idle} onPress={undo}>
            Undo
          </LookButton>
          <LookButton tone="violet" disabled={idle} onPress={reset}>
            Reset
          </LookButton>
        </LookActions>
      }
    >
      <div
        ref={grid}
        className="trb-touch"
        style={NO_TOUCH}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
      >
        <Grid size={side} givens={data.givens} path={slots} endCell={trDragPath(data.givens, path).at(-1)} glow={complete} end={end?.result} rules={rules} />
      </div>
    </LookStage>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "trail") return null;
  // The reveal's tally of path squares right; the public half (no solution) counts the squares placed.
  const mine = trDecode(answer, puzzle.givens.length);
  const toPlace = puzzle.givens.filter((g) => g === null).length;
  const solution = puzzle.solution ?? [];
  if (solution.length) return count(trComplete(puzzle.givens, mine, undefined, trRules(puzzle)) ? toPlace : trCorrectTiles(puzzle.givens, mine, solution), toPlace, "squares right", { one: "square right" });
  const placed = mine.filter((c, i) => c >= 0 && i < puzzle.givens.length && puzzle.givens[c] == null).length;
  return count(trComplete(puzzle.givens, mine, undefined, trRules(puzzle)) ? toPlace : placed, toPlace, "squares placed", { one: "square placed" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  const [dev, setDev] = useState(false);
  useEffect(() => setDev(devDiagnosticsOn()), []);
  // One board, as large as the shared reveal frame's box allows (the Logic overhaul, 15 Nov 2026).
  const root = useRef<HTMLDivElement | null>(null);
  const [space, setSpace] = useState({ w: 343, h: 440, around: 150 });
  useBeforePaint(() => {
    // The polish plan's G5 (A2, 21 Nov 2026): width from the board's own column, height from the reveal template's
    // stage (P2's RevealScreen, `[data-reveal-stage]`), less what this reveal draws round the board (the switch, the
    // tally and the chips), measured instead of a fixed 150 px guess.
    const column = root.current?.parentElement;
    const reveal = root.current?.closest<HTMLElement>(".logic2-reveal") ?? null;
    const host = root.current?.closest<HTMLElement>("[data-reveal-stage]") ?? reveal?.parentElement ?? column;
    if (!host || !column) return;
    const read = () => {
      // Everything in the reveal but the board's own box (which flexes to the space left).
      const box = root.current?.closest<HTMLElement>(".logic2-reveal-board") ?? root.current;
      const around = reveal && box ? Math.max(0, Math.round(reveal.offsetHeight - box.offsetHeight)) + 24 : 150;
      setSpace((s) => (s.w === column.clientWidth && s.h === host.clientHeight && s.around === around ? s : { w: column.clientWidth, h: host.clientHeight, around }));
    };
    const ro = new ResizeObserver(read);
    ro.observe(host);
    ro.observe(column);
    read();
    return () => ro.disconnect();
  }, []);
  if (puzzle.type !== "trail") return null;
  const solution = puzzle.solution ?? [];
  const hasSolution = solution.length > 0;
  const mine = trDecode(myAnswer ?? "", puzzle.givens.length);
  const gap = 3;
  // Leave room for the switch, the tally and the chips (measured above) under the stage's own rows.
  const side = trSide(puzzle.givens.length);
  const cell = Math.max(30, Math.min(56, Math.floor((space.w - 8 - (side - 1) * gap) / side), Math.floor((space.h - space.around - (puzzle.regions ? 40 : 0) - (side - 1) * gap) / side)));
  const toPlace = puzzle.givens.filter((g) => g === null).length;
  const placed = mine.filter((c, i) => c >= 0 && i < puzzle.givens.length && puzzle.givens[c] == null).length;
  const right = hasSolution ? trCorrectTiles(puzzle.givens, mine, solution) : 0;
  const prefix = hasSolution ? trCorrectPrefix(mine, solution) : 0;
  const undos = extraCount(myExtra, "undos");
  const rules = trRules(puzzle);
  const taken = rules ? extraCount(myExtra, "mistakes") : null;
  const board = (path: readonly number[], compare: boolean) => (
    <div ref={root} data-reveal-board="" className="flex flex-col items-center gap-2">
      {rules ? (
        <div className="trb-reveal-counts">
          <CrossingCounts rules={compare || !hasSolution ? rules : { ...rules, crossings: trCrossingsUsed(rules, solution) }} path={path} />
        </div>
      ) : null}
      <Grid
        size={side}
        givens={puzzle.givens}
        path={path}
        cell={cell}
        gap={gap}
        marks={hasSolution ? solution : undefined}
        ghosts={compare && hasSolution ? solution : undefined}
        animate={false}
        rules={rules}
      />
    </div>
  );
  return (
    <>
      <LogicReveal
        game="trail"
        solved={myCorrect}
        hasSolution={hasSolution}
        yours={board(mine, true)}
        solution={board(solution, false)}
        tally={hasSolution ? { right, wrong: placed - right, missed: toPlace - placed, unit: "squares" } : null}
        facts={[
          ...(myCorrect || !hasSolution ? [] : [{ label: "Path right up to", value: String(Math.max(1, prefix)) }]),
          ...(taken !== null ? [{ label: usesPuzzlesB(puzzle, "trail") ? "Times turned back" : "Squares taken back", value: String(taken) }] : []),
          ...(undos !== null ? [{ label: "Undos", value: String(undos) }] : []),
        ]}
      />
      {dev && <p className="max-w-[340px] break-all font-mono text-[10px] text-muted-foreground">dev · solution [{solution.join(", ")}]</p>}
    </>
  );
}

export const trailPuzzle: PuzzleDefinition = {
  key: "trail",
  name: gameDisplayName("trail"),
  // Logic since Joe's phone notes (27 Oct 2026; Number before). Display and the room's category mix only.
  category: "logic",
  timeLimitMs: TRAIL_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "trail", givens: [1, ...new Array(34).fill(null), 36] }) satisfies TrailPuzzleData,
  check: (answer, puzzle) => puzzle.type === "trail" && trComplete(puzzle.givens, trDecode(answer, puzzle.givens.length), undefined, trRules(puzzle)),
  revealHeading: "The solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: TRAIL_WIN_MS, loss: TRAIL_LOSS_MS }, Box: TrailBox }),
};

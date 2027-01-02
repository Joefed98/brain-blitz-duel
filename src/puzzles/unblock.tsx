import { gameDisplayName } from "@/lib/duel/gameNames";
import { solvedMovesText } from "@/lib/duel/scoring";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { gameFx } from "@/lib/fx/kit";
import { usePrefersReducedMotion } from "@/components/puzzles/GridDrag";
import { useRevealHosted, useRevealViews } from "@/components/duel/revealContext";
import { useRevealBoardWidth } from "@/components/puzzles/pattern/revealBoard";

import { GRIDLOCK_FINISH_MS, UnblockBoard, UnblockPuzzle, gridlockAspect, litAspect, unblockLook } from "@/components/puzzles/UnblockPuzzle";
import { LitCar } from "@/components/puzzles/pattern/unblockLit";
import { GridlockCar } from "@/components/puzzles/pattern/looks/GridlockLot";
import { GridlockBox } from "@/components/puzzles/pattern/looks/GridlockBox";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { prePatternDec22Pinned, usesPatternDec22 } from "@/lib/duel/patternDec22";
import { applyMove, countedMoves, decodeMoves, gateHome, position, replayUnblock, vehicleCells } from "@/lib/duel/unblock";
import { unblockCarSprite } from "@/components/puzzles/pattern/unblockArt";
import { usesPatternNov15 } from "@/lib/duel/patternNov15";
import "@/polish-layout/polish-nov3-pattern.css";
import { UNBLOCK_COLS, UNBLOCK_TIME_MS, lotOf, unblockLot, type UnblockLotArg, type UnblockPuzzleData, type UnblockVehicle } from "@/lib/duel/types";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** Fixed intro example — never randomised. */
const EXAMPLE_VEHICLES: UnblockVehicle[] = [
  { id: 0, axis: "h", len: 2, row: 2, col: 0 },
  { id: 1, axis: "v", len: 3, row: 0, col: 3 },
  { id: 2, axis: "v", len: 2, row: 2, col: 5 },
];

/** unblockRev 6's example: two marked cars whose lanes cross (22 Dec 2026). */
const JOINT_VEHICLES: UnblockVehicle[] = [
  { id: 0, axis: "h", len: 2, row: 2, col: 0 },
  { id: 1, axis: "v", len: 2, row: 0, col: 4 },
  { id: 2, axis: "h", len: 2, row: 5, col: 3 },
];
const JOINT_GATES = [{ id: 0, side: 1 as const }, { id: 1, side: 1 as const }];

function IntroExample() {
  if (!prePatternDec22Pinned())
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-sm text-muted-foreground">Slide the cars. Bring every glowing car to the gate in its colour, all at the same time.</p>
        <div className="relative" style={{ width: 190 }}>
          <UnblockBoard yard cols={6} vehicles={JOINT_VEHICLES} size={190} gates={JOINT_GATES} />
        </div>
        <p className="text-xs text-muted-foreground">Fewer moves earn a bonus; Undo gives a move back. Beat the clock.</p>
      </div>
    );
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Slide the cars out of the way. Get the gold car to the exit.
      </p>
      <div className="relative" style={{ width: 150 }}>
        <UnblockBoard vehicles={EXAMPLE_VEHICLES} size={150} />
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <line
            x1={31}
            y1={37}
            x2={94}
            y2={37}
            stroke="var(--primary)"
            strokeWidth={2}
            strokeDasharray="4 3"
          />
          <polyline
            points="88,31.5 96,37 88,42.5"
            fill="none"
            stroke="var(--primary)"
            strokeWidth={2}
          />
        </svg>
      </div>
      <p className="text-xs text-muted-foreground">
        Fewer moves earn a bonus; Undo gives a move back. Beat the clock.
      </p>
    </div>
  );
}

function Stage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  if (puzzle.type !== "unblock") return null;
  return (
    <UnblockPuzzle
      puzzle={puzzle}
      phaseStartedAt={phaseStartedAt}
      now={now}
      locked={locked}
      onSubmit={onSubmit}
      onDraftAnswer={onDraftAnswer}
      stateKey={stateKey}
    />
  );
}

/** A position in bays as a % of the lot's grid (`n` bays a side). */
const pct = (value: number, n: number) => `${(value * 100) / n}%`;

/** The cars standing in the gold car's lane, between its nose and the exit (an unfinished board's blockers). */
export function laneBlockers(vehicles: UnblockVehicle[], lot: UnblockLotArg = UNBLOCK_COLS): number[] {
  const gold = vehicles.find((v) => v.id === 0);
  if (!gold || gold.axis !== "h") return [];
  const n = lotOf(lot).cols;
  const out: number[] = [];
  for (const v of vehicles) {
    if (v.id === 0) continue;
    const cells = vehicleCells(v, n);
    for (let col = gold.col + gold.len; col < n; col++) {
      if (cells.includes(gold.row * n + col)) {
        out.push(v.id);
        break;
      }
    }
  }
  return out;
}

/** One move of the par route as a chip: the car's own sprite, the way it slides and how far. */
export interface RouteChip {
  id: number;
  axis: "h" | "v";
  len: number;
  arrow: "←" | "→" | "↑" | "↓";
  bays: number;
}

/** The par route as chips, walked on the stored layout (null if the stored solution doesn't play). */
export function routeChips(start: UnblockVehicle[], moves: { id: number; to: number }[], n: UnblockLotArg = UNBLOCK_COLS): RouteChip[] | null {
  let state = start;
  const out: RouteChip[] = [];
  for (const m of moves) {
    const v = state.find((x) => x.id === m.id);
    const next = applyMove(state, m, n);
    if (!v || !next) return null;
    const from = position(v);
    const forward = m.to > from;
    out.push({ id: v.id, axis: v.axis, len: v.len, arrow: v.axis === "h" ? (forward ? "→" : "←") : forward ? "↓" : "↑", bays: Math.abs(m.to - from) });
    state = next;
  }
  return out;
}

/** Red outlines over an unfinished board's blockers (drawn inside the board's grid, on each car's box). */
function BlockerMarks({ vehicles, ids, n, rows = n }: { vehicles: UnblockVehicle[]; ids: number[]; n: number; rows?: number }) {
  return (
    <>
      {vehicles
        .filter((v) => ids.includes(v.id))
        .map((v) => (
          <div
            key={v.id}
            aria-hidden="true"
            className="unblock-blocker pointer-events-none absolute"
            data-unblock-blocker={v.id}
            style={{
              left: pct(v.col, n),
              top: pct(v.row, rows),
              width: pct(v.axis === "h" ? v.len : 1, n),
              height: pct(v.axis === "v" ? v.len : 1, rows),
            }}
          />
        ))}
    </>
  );
}

/** The par route: one chip a move, the chip of the move the board has just played lit. */
function RouteStrip({ chips, step, lit = false, marks, tail }: { chips: RouteChip[]; step: number; lit?: boolean; marks?: readonly number[] | null; tail?: ReactNode }) {
  return (
    <ol className="unblock-route" aria-label={`Par route, ${chips.length} moves`} data-unblock-route={chips.length}>
      {chips.map((c, i) => (
        <li key={i} className="unblock-route-chip" data-active={i === step - 1 ? "" : undefined} data-done={i < step - 1 ? "" : undefined}>
          {marks ? (
            <span className="gl-route-car" data-axis={c.axis} aria-hidden="true">
              <GridlockCar vehicle={{ id: c.id, axis: c.axis, len: c.len as 2 | 3, row: 0, col: 0 }} mark={marks.indexOf(c.id)} cw={(c.axis === "h" ? 27 : 23) / c.len} ch={(c.axis === "h" ? 27 : 23) / c.len} />
            </span>
          ) : lit ? (
            <span className={`unblock-route-car unblock-route-car--${c.axis}`} aria-hidden="true">
              <LitCar id={c.id} axis={c.axis} len={c.len} small />
            </span>
          ) : (
            <img
              src={unblockCarSprite(c.id, c.axis, c.len)}
              alt=""
              aria-hidden="true"
              className={`unblock-route-car unblock-route-car--${c.axis}`}
              draggable={false}
            />
          )}
          {marks ? (
            // Straight in the chip, so the reveal's fit keeps the board off the whole chip, not only off its words.
            `${c.arrow}${c.bays > 1 ? c.bays : ""}`
          ) : (
            <span className="unblock-route-move">
              {c.arrow}
              {c.bays > 1 ? c.bays : ""}
            </span>
          )}
        </li>
      ))}
      {tail ? <li className="unblock-route-tail">{tail}</li> : null}
    </ol>
  );
}

/**
 * The answer reveal (the Pattern overhaul, 15 Nov 2026; Joe's reveal brief): the shortest solution large and playing
 * back, with the par route as a strip of move chips under it; Yours is the board the player left, its gold car's
 * blockers outlined red when unfinished; the key numbers (Par, the player's moves from the stored grade, time left on a
 * solve) as pills, the player's own only under Yours. Every stamp takes this look; older stamps count their moves as
 * their grader did (every slide; unblockRev 4 the slides left on the board).
 */
/** The reveal's two views on the template's control (G4). */
const UNBLOCK_REVEAL_VIEWS = [
  { id: "solution", label: "Solution" },
  { id: "yours", label: "Yours" },
] as const;

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "unblock") return null;
  // The cars cleared out of the gold car's lane (the reveal's "still in the gold car's way"), from the grader's replay.
  const start = (puzzle.vehicles ?? []).map((vehicle) => ({ ...vehicle }));
  const n = unblockLot(puzzle);
  const before = laneBlockers(start, n).length;
  const replay = safeReplay(start, answer, n);
  if (puzzle.gates) {
    const home = replay ? puzzle.gates.filter((g) => gateHome(replay.vehicles, g, n)).length : 0;
    return count(home, puzzle.gates.length, "cars lined up", { one: "car lined up" });
  }
  const left = replay ? laneBlockers(replay.vehicles, n).length : before;
  const of = Math.max(1, before);
  return count(replay?.solved ? of : before - left, of, "cars cleared", { one: "car cleared" });
}

function Reveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining, scoreParts, myExtra }: PuzzleRevealProps) {
  const solution = decodeMoves(puzzle.type === "unblock" ? (puzzle.solution ?? "") : "");
  const [step, setStep] = useState(0);
  const keysRef = useRef<HTMLDivElement>(null);
  // Solution and Yours on the template's views control (the polish plan's G4, 27 Nov 2026), one board at a time at the
  // stage's size.
  // Follow a successful drive-out with the player's own solved lot. Don't run
  // the par route behind it while the Solution tab is hidden.
  const won = myCorrect && myAnswer && puzzle.type === "unblock" && unblockLook(puzzle) === "lit";
  const view = useRevealViews(UNBLOCK_REVEAL_VIEWS, { initial: won ? "yours" : "solution" });
  const reduced = usePrefersReducedMotion();
  // Outside the template (a replay, a bare render) there is no control: both boards are drawn, as before G4.
  const hosted = useRevealHosted();
  const rootRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  // A tall lot (unblockRev 5's Hard 7×8 and Expert 7×9) is narrower than high: the fit takes its own shape.
  const shape = puzzle.type === "unblock" ? unblockLot(puzzle) : null;
  // unblockRev 6: the December 2026 looks build's lot.
  const yard = puzzle.type === "unblock" && usesPatternDec22(puzzle, "unblock");
  const fitAspect = shape && yard ? gridlockAspect(shape.cols, shape.rows) : shape && unblockLook(puzzle as UnblockPuzzleData) === "lit" ? 1 / litAspect(shape.cols, shape.rows) : 1;
  const fitWidth = useRevealBoardWidth(rootRef, boardRef, { max: 380, aspect: fitAspect });
  const fitStyle = fitWidth ? { width: fitWidth } : undefined;

  // Stage 2: on a solve, the effects kit's `win` lands on the result (the key numbers row; scale in with a gold burst;
  // silent, the reveal plays its own sounds; no haptic outside a live round). Asked a frame after mount, so the burst
  // comes from the row's laid-out box; it never wraps a board (the reveal's fit measures the boards).
  useEffect(() => {
    if (!myCorrect || typeof window === "undefined") return;
    const frame = window.requestAnimationFrame(() => {
      const el = keysRef.current;
      if (el && el.getClientRects().length > 0) gameFx("win", el, { silent: true, inGame: false });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [myCorrect]);

  const visible = !hosted || view === "solution";
  // The reveal plays the stored shortest solution back (about three seconds, after a short pause on the start).
  useEffect(() => {
    setStep(0);
    if (!visible || reduced || solution.length === 0) return;
    const gap = Math.max(220, Math.round(3000 / solution.length));
    let played = 0;
    let id: ReturnType<typeof setInterval> | null = null;
    const wait = setTimeout(() => {
      id = setInterval(() => {
        setStep((current) => Math.min(solution.length, current + 1));
        if (++played >= solution.length && id !== null) clearInterval(id);
      }, gap);
    }, 600);
    return () => {
      clearTimeout(wait);
      if (id !== null) clearInterval(id);
    };
  }, [solution.length, visible, reduced]);

  if (puzzle.type !== "unblock") return null;

  // Guarded: a missing or unreadable solution must never break the round (the player's own board stands in).
  const start = (puzzle.vehicles ?? []).map((vehicle) => ({ ...vehicle }));
  // The lot (the difficulty levels: Easy's 6×6; absent = 7×7; unblockRev 5's tall lots their rows and exit row).
  const lot = unblockLot(puzzle);
  const n = lot.cols;
  const look = unblockLook(puzzle);
  const marks = yard ? (puzzle.gates?.map((g) => g.id) ?? [0]) : null;
  const playOut = (moves: ReturnType<typeof decodeMoves>) => {
    let vehicles = start;
    try {
      for (const move of moves) {
        const next = applyMove(vehicles, move, lot);
        if (!next) return null;
        vehicles = next;
      }
    } catch {
      return null;
    }
    return vehicles;
  };
  const chips = solution.length > 0 && start.length > 0 ? routeChips(start, solution, lot) : null;
  const available = chips !== null;
  const frame = reduced ? solution.length : step;
  const shown = available ? (playOut(solution.slice(0, frame)) ?? start) : start;
  // The player's board as the grader left it (Undo -1:0 and Reset -2:0 replayed as replayUnblock does).
  const replay = start.length > 0 && myAnswer !== null ? safeReplay(start, myAnswer, lot) : null;
  const overhaul = usesPatternNov15(puzzle, "unblock");
  const yours = replay?.vehicles ?? null;
  const blockers = yours && !myCorrect && !puzzle.gates ? laneBlockers(yours, lot) : [];
  const homeCount = yours && puzzle.gates ? puzzle.gates.filter((g) => gateHome(yours, g, lot)).length : 0;

  // The key numbers from the stored grade (its `moves`, par and time left); the replay only stands in on a row
  // stored without them.
  const storedMoves = typeof myExtra?.["moves"] === "number" ? (myExtra["moves"] as number) : null;
  const mine = storedMoves ?? (replay ? countedMoves(replay, overhaul) : 0);
  const storedPar = typeof myExtra?.["par"] === "number" ? (myExtra["par"] as number) : null;
  const min = storedPar ?? puzzle.par ?? puzzle.minMoves ?? 0;
  const parLabel = (puzzle.unblockRev ?? 0) >= 1 ? "Par" : "Fewest";
  const timeLeft = myCorrect && typeof myMsRemaining === "number" ? Math.max(0, Math.round(myMsRemaining / 1000)) : null;
  // The player's own numbers sit under Yours only, so nothing below the solution reads as the solution's.
  const yoursHidden = Boolean(hosted && available && yours && view === "solution");

  const parKey = min > 0 ? (
    <span className="unblock-key" data-unblock-key="par">
      {parLabel} <span className="unblock-key-value">{min}</span>
    </span>
  ) : null;
  // Under Solution the par is the only number, so it ends the route's own row: a row to itself took its height from the lot.
  const parInRoute = Boolean(hosted && available && view === "solution");

  const solutionBoard = (
    <div className="unblock-reveal-space">
      <div ref={view === "solution" ? boardRef : undefined} className="unblock-reveal-board" data-unblock-reveal-step={frame} style={fitStyle}>
        <UnblockBoard yard={yard} vehicles={shown} cols={n} rows={lot.rows} exit={lot.exit} look={look} gates={puzzle.gates} />
      </div>
    </div>
  );
  const yoursBoard = yours ? (
    <div className="unblock-reveal-space">
      <div ref={view === "yours" || !available ? boardRef : undefined} className="unblock-reveal-board" data-unblock-yours-board={myCorrect ? "solved" : "unfinished"} style={fitStyle}>
        <UnblockBoard yard={yard} vehicles={yours} cols={n} rows={lot.rows} exit={lot.exit} look={look} gates={puzzle.gates}>{blockers.length ? <BlockerMarks vehicles={yours} ids={blockers} n={n} rows={lot.rows} /> : null}</UnblockBoard>
      </div>
    </div>
  ) : null;

  return (
    <div ref={rootRef} className="unblock-reveal flex w-full flex-col items-center gap-2">
      {available && yoursBoard ? (
        // Two labelled columns: the template's Solution / Yours views show one at a time, at full size, the solution
        // first; the time-lapse (data-timelapse) shows only the player's board.
        <div className="unblock-reveal-pair flex w-full items-start justify-center gap-3">
          <div hidden={hosted && view !== "solution"} className="flex min-w-0 flex-1 flex-col items-center gap-2" data-unblock-solution="">
            <span className={`unblock-reveal-label${hosted ? " sr-only" : ""}`}>Solution</span>
            {solutionBoard}
            <RouteStrip chips={chips!} step={frame} lit={look === "lit"} marks={marks} tail={parInRoute ? parKey : null} />
          </div>
          <div hidden={hosted && view !== "yours"} className="flex min-w-0 flex-1 flex-col items-center gap-2" data-unblock-yours="">
            <span className={`unblock-reveal-label${hosted ? " sr-only" : ""}`}>Yours</span>
            {yoursBoard}
            {blockers.length ? (
              <p className="unblock-reveal-note" data-unblock-blockers={blockers.length}>
                {blockers.length === 1 ? "1 car" : `${blockers.length} cars`} still in the gold car’s way
              </p>
            ) : puzzle.gates && !myCorrect ? (
              <p className="unblock-reveal-note">
                {homeCount} of {puzzle.gates.length} glowing cars at their gates
              </p>
            ) : null}
          </div>
        </div>
      ) : available ? (
        <>
          {solutionBoard}
          <RouteStrip chips={chips!} step={frame} lit={look === "lit"} marks={marks} />
        </>
      ) : yoursBoard ? (
        yoursBoard
      ) : start.length > 0 ? (
        <div className="unblock-reveal-space">
          <div ref={boardRef} className="unblock-reveal-board" style={fitStyle}>
            <UnblockBoard yard={yard} vehicles={start} cols={n} rows={lot.rows} exit={lot.exit} look={look} gates={puzzle.gates} />
          </div>
        </div>
      ) : null}
      {!available && <p className="unblock-reveal-note">Solution unavailable</p>}
      <div ref={keysRef} className="unblock-reveal-keys" data-unblock-keys="" hidden={parInRoute && yoursHidden} data-unblock-result={myCorrect ? "solved" : "unfinished"}>
        {parInRoute ? null : parKey}
        {replay ? (
          <span className="unblock-key" data-unblock-key="you" data-yours-only="" hidden={yoursHidden}>
            your moves: <span className="unblock-key-value">{mine}</span>
          </span>
        ) : null}
        {timeLeft !== null ? (
          <span className="unblock-key" data-unblock-key="time" data-yours-only="" hidden={yoursHidden}>
            Time left <span className="unblock-key-value">{timeLeft} s</span>
          </span>
        ) : null}
      </div>
      {myCorrect && scoreParts?.kind !== "finish" ? (
        <p className="unblock-reveal-note" data-yours-only="" hidden={yoursHidden}>
          {solvedMovesText(mine, min, myMsRemaining, timeLimitMs, "B", scoreParts)}
        </p>
      ) : null}
    </div>
  );
}

/** The grader's own replay of a stored answer (undo and reset markers included); null if it can't be read. */
export function safeReplay(start: UnblockVehicle[], answer: string, n: UnblockLotArg = UNBLOCK_COLS) {
  try {
    return replayUnblock(start, decodeMoves(answer), n);
  } catch {
    return null;
  }
}

/** Layouts come from a verified bank; the minimum and its solution stay server-side. */
export const unblockPuzzle: PuzzleDefinition = {
  key: "unblock",
  name: gameDisplayName("unblock"),
  category: "pattern",
  timeLimitMs: UNBLOCK_TIME_MS,
  generate: () => ({ type: "unblock", vehicles: [] }) satisfies UnblockPuzzleData,
  check: () => false,
  revealHeading: "The shortest solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // Its only loss is the clock, though the stage hands in the lot as it stands 600 ms before the end.
  roundEnd: puzzleRoundEnd({
    finishMs: GRIDLOCK_FINISH_MS,
    Box: GridlockBox,
    outcome: (end) => (end.correct === null ? null : end.correct ? { result: "win" } : { result: "loss", cause: "clock" }),
  }),
};

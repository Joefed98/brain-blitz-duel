import { usePatternCounter } from "@/components/puzzles/pattern/PatternCounter";
import { useShownState, useShownValue } from "@/lib/duel/stageState";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useGameKeys } from "@/lib/desktop";

import {
  liftStyle,
  useDragSnap,
  usePrefersReducedMotion,
} from "@/components/puzzles/GridDrag";
import { UnblockCarArt, UnblockExitFx, UnblockLot, useUnblockShape, type UnblockLook } from "@/components/puzzles/pattern/unblockArt";

import { GridlockLot, MARK_NAMES, lotGates } from "@/components/puzzles/pattern/looks/GridlockLot";
import { useStageGoal } from "@/components/duel/GameFrame";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { PlayActions, PlayCount } from "@/components/frame/Placement";
import { CornerButton, LookStage } from "@/components/puzzles/pattern/looks/LookStage";
import { useStill } from "@/components/puzzles/pattern/looks/TrioTable";
import { useLookFinish, type LookFinish } from "@/components/puzzles/pattern/looks/useLookFinish";
import { UnblockGates, UnblockMark } from "@/components/puzzles/pattern/unblockGates";
import { CostLabel } from "@/components/puzzles/CostLabel";
import { usesPatternDec22 } from "@/lib/duel/patternDec22";
import { usesPatternDec14 } from "@/lib/duel/patternDec14";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { FramePills, parPills } from "@/components/puzzles/pattern/framePills";
import { soundCue, useSolveMoment } from "@/lib/fx/patternFx";
import { gameFx } from "@/lib/fx/kit";
import type { BoardFinishContext } from "@/lib/frame/puzzleFrame";
import { lightPatternBoard } from "./pattern/boardLight";
import { applyMove, clampSlide, decodeMoves, encodeMoves, gateHome, isSolved, occupancy, position, vehicleCells, type UnblockMove } from "@/lib/duel/unblock";
import { litLotSize } from "@/components/puzzles/pattern/unblockLit";
import { useNoClockAnswer } from "@/lib/duel/noClockAnswer";
import { usesPatternNov15 } from "@/lib/duel/patternNov15";
import {
  UNBLOCK_COLS,
  UNBLOCK_TIME_MS,
  lotOf,
  unblockLot,
  type UnblockGate,
  type UnblockLotArg,
  type UnblockPuzzleData,
  type UnblockVehicle,
} from "@/lib/duel/types";

/** The signed finishes from unblockRev 6: light runs back down the lanes; the lot dims round its shut gate. */
export const GRIDLOCK_FINISH_MS = { win: 3500, loss: 3700 };
/** Easy's cells are square; a taller lot's fill the screen, and stand this tall in a reveal. */
export const gridlockCell = (cols: number, reveal = false): number | undefined => (cols === 6 ? 1 : reveal ? 1.3 : undefined);

/** A position in bays as a % of the lot's grid (`N` bays along that axis: 7, Easy's 6, or a tall lot's rows). */
const pct = (value: number, N: number) => `${(value * 100) / N}%`;

/** How a puzzle's lot is drawn: the lit look on the Pattern redesign's stamp (unblockRev 5), else today's sprites. */
export function unblockLook(puzzle: UnblockPuzzleData): UnblockLook {
  return usesPatternDec14(puzzle, "unblock") ? "lit" : "sprite";
}

/** True when nothing stands between the gold car's nose and the exit (sound only: the lane-cleared glint). */
export function goldLaneClear(vehicles: UnblockVehicle[], lot: UnblockLotArg = UNBLOCK_COLS): boolean {
  const gold = vehicles.find((v) => v.id === 0);
  if (!gold || gold.axis !== "h") return false;
  const N = lotOf(lot).cols;
  const taken = occupancy(vehicles, 0, lot);
  for (let col = gold.col + gold.len; col < N; col++) if (taken.has(gold.row * N + col)) return false;
  return true;
}

/**
 * The car standing in a refused drag's way (stage 2, display only): the vehicle on the first cell past the dragged
 * car's nose (or tail) in the way it was pushed; null when it was the kerb. Never used by grading.
 */
export function blockingCar(vehicles: UnblockVehicle[], vehicle: UnblockVehicle, forward: boolean, lot: UnblockLotArg = UNBLOCK_COLS): number | null {
  const { cols: N, rows } = lotOf(lot);
  const at = forward ? position(vehicle) + vehicle.len : position(vehicle) - 1;
  if (at < 0 || at >= (vehicle.axis === "h" ? N : rows)) return null;
  const cell = vehicle.axis === "h" ? vehicle.row * N + at : at * N + vehicle.col;
  for (const other of vehicles) {
    if (other.id === vehicle.id) continue;
    for (let i = 0; i < other.len; i++) {
      const c = other.axis === "h" ? other.row * N + other.col + i : (other.row + i) * N + other.col;
      if (c === cell) return other.id;
    }
  }
  return null;
}

/** The cars standing in the gold car's row ahead of its nose (the lit look's loss outlines them). */
export function laneCars(vehicles: UnblockVehicle[], lot: UnblockLotArg = UNBLOCK_COLS): number[] {
  const gold = vehicles.find((v) => v.id === 0);
  if (!gold || gold.axis !== "h") return [];
  const N = lotOf(lot).cols;
  const ahead = new Set<number>();
  for (let col = gold.col + gold.len; col < N; col++) ahead.add(gold.row * N + col);
  return vehicles.filter((v) => v.id !== 0 && vehicleCells(v, lot).some((c) => ahead.has(c))).map((v) => v.id);
}

/** The lit lot's height over its width (its frame included), for the arena's size. */
export function litAspect(cols: number, rows: number): number {
  const { w, h } = litLotSize(cols, rows);
  return Math.round((h / w) * 10000) / 10000;
}

/** The look's lot, width over height, its frame included (looks/GridlockLot.tsx: 16 px sides, 11 above, 23 under, at 386). */
export function gridlockAspect(cols: number, rows: number, cell = gridlockCell(cols, true) ?? 1): number {
  return 386 / ((354 / cols) * cell * rows + 34);
}

/** A car's drawn art (its sprite), never the vehicle box the drag reads: the kit animates only this. */
export function carArt(board: HTMLElement | null, id: number): HTMLElement | null {
  return (board?.querySelector(`[data-unblock-car="${id}"] .unblock-car-sprite`) as HTMLElement | null) ?? null;
}

/** A slide just released by a drag: where the car was drawn when the finger let go. */
interface Release {
  id: number;
  dx: number;
  dy: number;
}

/** Which marked car a vehicle is (its place among the gates), or undefined. */
function markOf(gates: readonly UnblockGate[] | undefined, id: number): number | undefined {
  const i = gates?.findIndex((g) => g.id === id) ?? -1;
  return i < 0 ? undefined : i;
}

/** One vehicle, positioned on the board by its row and column. */
function Vehicle({
  vehicle,
  style,
  onPointerDown,
  shaking,
  quietShake,
  escaping,
  lifted,
  release,
  settle,
  inRow,
  mark,
  art,
  shape,
}: {
  vehicle: UnblockVehicle;
  /** unblockRev 6's look: the car's own drawing, and its lot's size (it stands outside the older lots' context). */
  art?: React.ReactNode;
  shape?: { cols: number; rows: number };
  style?: React.CSSProperties;
  onPointerDown?: (event: React.PointerEvent) => void;
  shaking?: boolean;
  /** A blocked drag's shake: it plays its own knock (`unblock.blocked`), so the shared shake observer stays silent. */
  quietShake?: boolean;
  escaping?: boolean;
  lifted?: boolean;
  release?: Release | null;
  /** The live stage (stage 2): a soft bump on the car's art as its glide ends (the kit's `tap`, silent). */
  settle?: boolean;
  /** A loss on the lit lot: this car stands in the gold car's row (outlined red; the others dim). */
  inRow?: boolean;
  /** unblockRev 6: which marked car this is (0 the gold car, 1, 2); absent = none. */
  mark?: number | undefined;
}) {
  const gold = vehicle.id === 0;
  const older = useUnblockShape();
  const { cols: N, rows: NR } = shape ?? older;
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef({ col: vehicle.col, row: vehicle.row });
  const reduced = usePrefersReducedMotion();

  // Display only: the car glides from where it was drawn to its new bay.
  useLayoutEffect(() => {
    const from = last.current;
    last.current = { col: vehicle.col, row: vehicle.row };
    const node = ref.current;
    if (!node || (from.col === vehicle.col && from.row === vehicle.row)) return;
    const glideMs = release && release.id === vehicle.id ? 170 : 210;
    // The bump as the car stops: the kit's settle on the car's own art (never the box the drag reads), started where
    // the glide ends; silent, the slide's own scrape ends in the bump. Reduced motion: no glide, the kit's crossfade.
    if (settle) gameFx("tap", node.querySelector(".unblock-car-sprite"), { silent: true, delayMs: reduced ? 0 : glideMs });
    if (reduced) return;
    const cell = (node.parentElement?.clientWidth ?? 0) / N;
    const cellY = (node.parentElement?.clientHeight ?? 0) / NR || cell;
    if (!cell) return;
    let x = (from.col - vehicle.col) * cell;
    let y = (from.row - vehicle.row) * cellY;
    let lift = "";
    if (release && release.id === vehicle.id) {
      x += vehicle.axis === "h" ? release.dx : 0;
      y += (vehicle.axis === "v" ? release.dy : 0) - 6;
      lift = " scale(1.06)";
    }
    node.animate([{ transform: `translate(${x}px, ${y}px)${lift}` }, { transform: "none" }], {
      duration: glideMs,
      easing: "cubic-bezier(0.2, 0.8, 0.25, 1)",
    });
  }, [vehicle.col, vehicle.row, release, reduced, vehicle.axis, vehicle.id, settle, N, NR]);

  return (
    <div
      ref={ref}
      onPointerDown={onPointerDown}
      data-unblock-car={vehicle.id}
      data-quiet-shake={quietShake ? "" : undefined}
      data-in-row={inRow ? "" : undefined}
      className={`unblock-car absolute ${gold ? "unblock-car--gold" : ""} ${
        lifted ? "is-lifted" : ""
      } ${escaping ? "unblock-car--escape" : ""} ${shaking ? "animate-shake" : ""}`}
      style={{
        left: pct(vehicle.col, N),
        top: pct(vehicle.row, NR),
        width: pct(vehicle.axis === "h" ? vehicle.len : 1, N),
        height: pct(vehicle.axis === "v" ? vehicle.len : 1, NR),
        touchAction: "none",
        ["--escape" as string]: `${((vehicle.len + 0.6) / vehicle.len) * 100}%`,
        ...style,
      }}
      aria-label={art && mark !== undefined ? `${MARK_NAMES[mark]} car` : gold ? "Gold car" : `${vehicle.len === 3 ? "Van" : "Car"} ${vehicle.id}`}
    >
      {art ?? <UnblockCarArt id={vehicle.id} axis={vehicle.axis} len={vehicle.len} />}
      {mark !== undefined && !art ? <UnblockMark index={mark} /> : null}
    </div>
  );
}

/** The board on its own — used by the stage and by the reveal playback. */
export function UnblockBoard({
  vehicles,
  children,
  size,
  cols,
  rows,
  exit,
  look,
  gates,
  yard = false,
}: {
  /** unblockRev 6's look (looks/GridlockLot.tsx). */
  yard?: boolean;
  vehicles: UnblockVehicle[];
  children?: React.ReactNode;
  size?: number;
  /** The lot's size (`unblockCols(puzzle)`); 7 by default. */
  cols?: number;
  /** A tall lot's rows and exit row (`unblockLot(puzzle)`, unblockRev 5). */
  rows?: number;
  exit?: number;
  /** How it is drawn (`unblockLook(puzzle)`); today's sprites by default. */
  look?: UnblockLook;
  /** unblockRev 6's gates (`puzzle.gates`). */
  gates?: readonly UnblockGate[] | undefined;
}) {
  if (yard) {
    const n = cols ?? UNBLOCK_COLS, high = rows ?? n, cell = gridlockCell(n, true)!;
    return (
      <div className="gl-still" style={{ width: size ?? "100%", aspectRatio: String(gridlockAspect(n, high, cell)) }}>
        <GridlockLot vehicles={vehicles} gates={lotGates(gates)} lot={{ cols: n, rows: high, exit: exit ?? Math.floor(high / 2) }} cell={cell}>
          {children}
        </GridlockLot>
      </div>
    );
  }
  return (
    <UnblockLot size={size} cols={cols} rows={rows} exit={exit} look={look}>
      {vehicles.map((vehicle) => (
        <Vehicle key={vehicle.id} vehicle={vehicle} mark={markOf(gates, vehicle.id)} />
      ))}
      {gates ? <UnblockGates vehicles={vehicles} gates={gates} lot={{ cols: cols ?? UNBLOCK_COLS, rows: rows ?? cols ?? UNBLOCK_COLS, exit: 0 }} /> : null}
      {children}
    </UnblockLot>
  );
}

/** The answer driven on the lot: a move each step, the whole of it within a few seconds, then the gates' lights. */
const ANSWER_STEP_MS = 260;
const ANSWER_MOST_MS = 5_000;
const ANSWER_HOME_MS = 1_400;

interface UnblockPuzzleProps {
  stateKey?: string | undefined;
  puzzle: UnblockPuzzleData;
  phaseStartedAt: number;
  now: number;
  locked: boolean;
  onSubmit: (answer: string) => void;
  /** The answer as it stands, for the room's time-out (a reveal that arrives before this stage locks in). */
  onDraftAnswer?: ((answer: string) => void) | undefined;
}

export function UnblockPuzzle({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey,
}: UnblockPuzzleProps) {
  const reduced = usePrefersReducedMotion();
  const inFrame = useInFrame();
  // The lot and the clock (the difficulty levels: Easy's 6×6 lot, Expert's 90 s; absent = 7×7 and 60 s; unblockRev 5:
  // Hard's 7×8 and Expert's 7×9 lots, the exit on the middle row).
  const lot = unblockLot(puzzle);
  const N = lot.cols;
  // unblockRev 6: Normal and above, every marked car home at once (Easy: the gold car alone, no gates).
  const gates = puzzle.gates;
  // The goal line (read out on a phone, drawn in a computer's side panel) names what this board needs.
  useStageGoal("unblock", gates ? "Every marked car to its gate at once" : null);
  const free = usesPatternDec22(puzzle, "unblock");
  const look = unblockLook(puzzle);
  const lit = look === "lit";
  const clockMs = puzzle.timeLimitMs ?? UNBLOCK_TIME_MS;
  const boardRef = useRef<HTMLDivElement>(null);
  const [vehicles, setVehicles] = useShownState<UnblockVehicle[]>(stateKey, "vehicles", () =>
    puzzle.vehicles.map((v) => ({ ...v })),
  );
  const [history, setHistory] = useState<UnblockVehicle[][]>([]);
  const [moves, setMoves] = useShownState<UnblockMove[]>(stateKey, "moves", []);
  const [escaping, setEscaping] = useState(false);
  const [ghost, setGhost] = useShownState<{ vehicle: UnblockVehicle; to: number } | null>(stateKey, "ghost", null);
  const [release, setRelease] = useState<Release | null>(null);
  const [knocked, setKnocked] = useState<number | null>(null);
  /** The lane-cleared glint (stage 2): bumps each time a move opens the gold car's lane short of the solve. */
  const [glint, setGlint] = useState(0);
  /** The lit look's in-world finish (the Pattern redesign): the gate and lane at a win, the row's cars at a loss. */
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const celebrating = useSolveMoment(escaping, "unblock.solve");
  const gold = vehicles.find((vehicle) => vehicle.id === 0);
  const submitted = useRef(false);
  const movesRef = useRef<UnblockMove[]>([]);
  movesRef.current = moves;

  const lockIn = useCallback(
    (final: UnblockMove[]) => {
      if (submitted.current) return;
      submitted.current = true;
      onSubmit(encodeMoves(final));
    },
    [onSubmit],
  );

  // Every change goes to the room as a draft, so a reveal that arrives before this stage locks in
  // (a backgrounded phone, a stalled clock) still sends the answer as it stands, never "".
  useEffect(() => {
    onDraftAnswer?.(encodeMoves(moves));
  }, [moves, onDraftAnswer]);

  useEffect(() => {
    if (locked) return;
    const remaining = phaseStartedAt + clockMs - now;
    if (remaining <= 600) lockIn(movesRef.current);
  }, [locked, now, phaseStartedAt, lockIn, clockMs]);

  const wantedPosition = useCallback((vehicle: UnblockVehicle, dx: number, dy: number) => {
    // Measured live, so a resized or scaled board still steps by whole cells.
    // DragSnap deltas are client pixels. The demo scales the entire stage, so
    // use the drawn grid here too (there is no gap or padding between bays).
    const rect = boardRef.current?.getBoundingClientRect();
    const cellPx = rect ? (vehicle.axis === "h" ? rect.width / N : rect.height / lot.rows) : 52;
    const delta = Math.round((vehicle.axis === "h" ? dx : dy) / (cellPx || 52));
    return position(vehicle) + delta;
  }, [N, lot.rows]);

  const finished = useLookFinish("unblock", !free);
  // The answer, once asked for (a no-clock round only): the cars drive it from the dealt lot, then stand at their gates.
  const answer = useNoClockAnswer("unblock");
  const [homeAt, setHomeAt] = useState<number | null>(null);
  const answerEnd = useMemo<LookFinish | null>(
    () => (homeAt === null ? null : { kind: "win", progress: (at) => (reduced ? 1 : Math.min(1, Math.max(0, (at - homeAt) / ANSWER_HOME_MS))) }),
    [homeAt, reduced],
  );
  useEffect(() => {
    if (!answer) return;
    const played = decodeMoves(answer.solution ?? "");
    let board: UnblockVehicle[] = puzzle.vehicles.map((v) => ({ ...v }));
    const boards = [board];
    for (const move of played) {
      const next = applyMove(board, move, lot);
      if (!next) break;
      boards.push((board = next));
    }
    let timer = 0;
    const show = (n: number) => {
      setVehicles(boards[n]!);
      setHistory(boards.slice(0, n));
      setMoves(played.slice(0, n));
      if (n < boards.length - 1) timer = window.setTimeout(() => show(n + 1), Math.min(ANSWER_STEP_MS, ANSWER_MOST_MS / boards.length));
      else setHomeAt(performance.now());
    };
    show(reduced ? boards.length - 1 : 0);
    return () => window.clearTimeout(timer);
  }, [answer]); // eslint-disable-line react-hooks/exhaustive-deps
  const ending = answer ? answerEnd : finished;
  const drag = useDragSnap<number>({
    disabled: locked || escaping || ending !== null,
    onAbandon: () => setGhost(null),
    onMove: (info) => {
      const vehicle = vehicles.find((v) => v.id === info.item);
      if (!vehicle) return;
      const to = clampSlide(vehicles, vehicle.id, wantedPosition(vehicle, info.dx, info.dy), lot);
      setGhost({ vehicle, to });
    },
    onDrop: (info) => {
      setGhost(null);
      const vehicle = vehicles.find((v) => v.id === info.item);
      if (!vehicle) return false;
      const wanted = wantedPosition(vehicle, info.dx, info.dy);
      const to = clampSlide(vehicles, vehicle.id, wanted, lot);
      if (to === position(vehicle)) {
        // Sound only: a drag pushed into the car (or wall) in the way knocks against it; a plain tap keeps the shake's
        // quiet `wrong`.
        const blocked = wanted !== position(vehicle);
        setKnocked(blocked ? vehicle.id : null);
        if (blocked) soundCue("unblock.blocked");
        if (blocked) {
          // The kit's wrong shake on the car in the way too (its art only; silent: the knock is the sound; no haptic:
          // refused moves give none). The kerb has no car to shake.
          const other = blockingCar(vehicles, vehicle, wanted > position(vehicle), lot);
          if (other !== null) gameFx("wrong", carArt(boardRef.current, other), { silent: true, noHaptic: true });
        }
        return false;
      }
      const next = vehicles.map((entry) =>
        entry.id === vehicle.id
          ? entry.axis === "h"
            ? { ...entry, col: to }
            : { ...entry, row: to }
          : entry,
      );
      const nextMoves = [...moves, { id: vehicle.id, to }];
      setHistory((current) => [...current, vehicles]);
      setRelease({ id: vehicle.id, dx: info.dx, dy: info.dy });
      setVehicles(next);
      setMoves(nextMoves);
      // Sound only: a short scrape for one or two bays, a longer one for three or more, each ending in a soft bump.
      soundCue(Math.abs(to - position(vehicle)) >= 3 ? "unblock.slideLong" : "unblock.slide");
      if (!isSolved(next, lot) && goldLaneClear(next, lot) && !goldLaneClear(vehicles, lot)) {
        soundCue("unblock.laneClear");
        setGlint((n) => n + 1);
      }
      if (isSolved(next, lot)) {
        setEscaping(true);
        // The lit look's win: the gate lamps go green and the exit lane lights gold as the gold car drives out.
        if (lit) setFinish("win");
        // The drive-out's one sound is `unblock.solve` (useSolveMoment, the next render): its slot plays pz_car_escape
        // and stands in for the generic sounds of that moment (15 Nov 2026, Joe).
        lockIn(nextMoves);
      }
      return true;
    },
  });

  const undo = () => {
    const last = history[history.length - 1];
    if (!last || escaping) return;
    setRelease(null);
    soundCue("unblock.slide");
    setVehicles(last);
    setMoves((current) => [...current, { id: -1, to: 0 }]);
    setHistory((current) => current.slice(0, -1));
  };

  const reset = () => {
    if (escaping) return;
    setRelease(null);
    if (history.length > 0) soundCue("unblock.slide");
    setVehicles(puzzle.vehicles.map((v) => ({ ...v })));
    setMoves((current) => [...current, { id: -2, to: 0 }]);
    setHistory([]);
  };

  // Desktop keys: Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") {
      if (!locked && moves.length > 0) reset();
    } else if (!locked && history.length > 0) undo();
    return true;
  });

  // unblockRev 4 (the Pattern overhaul): Undo and Reset give the move back, so the count is the slides on the board,
  // as the server counts them; older stamps count every slide played.
  const undoable = useShownValue(stateKey, "undoable", history.length);
  const played = usesPatternNov15(puzzle, "unblock") ? history.length : moves.filter((move) => move.id >= 0).length;
  const moveCount = useShownValue(stateKey, "moveCount", played);

  const par = (puzzle.unblockRev ?? 0) >= 1 && (puzzle.par ?? 0) > 0 ? puzzle.par! : null;
  // The December look draws its own count (PlayCount), so the frame gets none.
  const { counter, figureShown } = usePatternCounter(
    free ? null : par !== null
      ? { value: moveCount, label: "Moves", of: par, unit: "par", ...(moveCount > par ? { tone: "warn" as const } : {}) }
      : { value: moveCount, label: "Moves" },
  );

  // Keep the light on the lot throughout the drive-out and viewport changes.
  const finishLot = (ctx: BoardFinishContext) => {
    const board = arenaRef.current?.querySelector<HTMLElement>(".unblock-lot") ?? null;
    lightPatternBoard(board, ctx);
    setFinish(ctx.kind);
    if (ctx.kind === "win") {
      setEscaping(true);
      soundCue("unblock.gateOpen");
      if (!ctx.reduced) gameFx("win", board, { silent: true });
    } else soundCue("unblock.hazard");
  };
  useBoardFinish(!free && lit ? { win: finishLot, loss: finishLot } : {});
  const still = useStill(ending);
  const inRow = finish === "loss" ? new Set(gates ? gates.filter((g) => !gateHome(vehicles, g, lot)).map((g) => g.id) : laneCars(vehicles, lot)) : null;

  // Development only (scripts/shots/puzzle-frame-shots.ts): the finish frames set the lot up from the deal's private
  // half: the whole stored solution played for the win (so the gold car drives out from the gate's row end), all but its
  // last three moves for the loss. Display only; a production build never registers it.
  useEffect(() => {
    if (!import.meta.env?.DEV || typeof window === "undefined") return;
    const w = window as unknown as { __duelzFinishSetup?: (kind: string, priv: { solution?: string } | null) => void };
    w.__duelzFinishSetup = (kind, priv) => {
      const all = decodeMoves(priv?.solution ?? "");
      const played = kind === "win" ? all : all.slice(0, Math.max(0, all.length - 3));
      let board: UnblockVehicle[] = puzzle.vehicles.map((v) => ({ ...v }));
      const done: UnblockMove[] = [];
      const seen: UnblockVehicle[][] = [];
      for (const move of played) {
        const next = applyMove(board, move, lot);
        if (!next) break;
        seen.push(board);
        board = next;
        done.push(move);
      }
      setHistory(seen);
      setVehicles(board);
      setMoves(done);
    };
    return () => {
      delete w.__duelzFinishSetup;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (free)
    return (
      <LookStage
        data-ending={ending?.kind}
        look="unblock"
        polish="unblock"
        wall={<div className="gl-wall" data-mood={ending?.kind} />}
        count={
          <PlayCount>
            <span>{moveCount} {moveCount === 1 ? "move" : "moves"}</span>
            {par !== null ? <span>Par {par}</span> : null}
          </PlayCount>
        }
        actions={
          ending || answer ? null : (
            <PlayActions>
              <CornerButton icon="undo" label="Undo" data-unblock-dock="undo" disabled={locked || undoable === 0} onClick={undo} />
              <CornerButton icon="reset" label="Reset" data-unblock-dock="reset" disabled={locked || moves.length === 0} onClick={reset} />
            </PlayActions>
          )
        }
      >
        <GridlockLot
          vehicles={vehicles}
          gates={lotGates(gates)}
          lot={lot}
          cell={gridlockCell(N)}
          finish={ending}
          still={still}
          gridRef={boardRef}
          car={(vehicle, art) => {
            const dragging = drag.drag?.item === vehicle.id;
            const dx = dragging && vehicle.axis === "h" ? drag.drag!.dx : 0;
            const dy = dragging && vehicle.axis === "v" ? drag.drag!.dy : 0;
            return (
              <Vehicle
                key={vehicle.id}
                vehicle={vehicle}
                art={art}
                shape={lot}
                onPointerDown={drag.start(vehicle.id)}
                shaking={drag.rejected === vehicle.id}
                quietShake={drag.rejected === vehicle.id && knocked === vehicle.id}
                mark={gates ? markOf(gates, vehicle.id) : vehicle.id === 0 ? 0 : undefined}
                lifted={dragging}
                release={release}
                settle
                {...(dragging ? { style: { ...liftStyle(dx, dy, reduced), boxShadow: undefined } } : {})}
              />
            );
          }}
        >
          {ghost ? (
            <div
              aria-hidden="true"
              className="gl-ghost"
              style={{
                left: pct(ghost.vehicle.axis === "h" ? ghost.to : ghost.vehicle.col, N),
                top: pct(ghost.vehicle.axis === "v" ? ghost.to : ghost.vehicle.row, lot.rows),
                width: pct(ghost.vehicle.axis === "h" ? ghost.vehicle.len : 1, N),
                height: pct(ghost.vehicle.axis === "v" ? ghost.vehicle.len : 1, lot.rows),
              }}
            />
          ) : null}
        </GridlockLot>
      </LookStage>
    );

  return (
    <div data-stage-column="3" data-polish="unblock" data-unblock-lit={lit ? "" : undefined} className="flex min-h-0 flex-1 flex-col gap-3">
      {counter}
      {inFrame ? null : (
        <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-muted-foreground">
          <span>
            moves <span className="text-primary">{moveCount}</span>
          </span>
          <span>{gates ? "every marked car home at once" : "get the gold car out"}</span>
        </div>
      )}

      <div
        ref={arenaRef}
        data-game-arena="board"
        className="unblock-arena flex min-h-0 flex-1 items-center justify-center"
        data-unblock-look={lit ? "lit" : undefined}
        data-unblock-cols={lit ? N : undefined}
        style={lit ? ({ ["--ub-ar" as string]: `${litAspect(N, lot.rows)}` } as React.CSSProperties) : undefined}
      >
        <UnblockLot cols={N} rows={lot.rows} exit={lot.exit} look={look} finish={finish} gridRef={boardRef} celebrate={celebrating} glint={glint > 0 && gold ? { key: glint, fromCol: gold.col + gold.len } : null}>
          {ghost && (
            <div
              aria-hidden="true"
              className={`unblock-ghost pointer-events-none absolute border-dashed ${
                ghost.vehicle.id === 0 ? "unblock-ghost--gold" : ""
              }`}
              style={{
                left: pct(ghost.vehicle.axis === "h" ? ghost.to : ghost.vehicle.col, N),
                top: pct(ghost.vehicle.axis === "v" ? ghost.to : ghost.vehicle.row, lot.rows),
                width: pct(ghost.vehicle.axis === "h" ? ghost.vehicle.len : 1, N),
                height: pct(ghost.vehicle.axis === "v" ? ghost.vehicle.len : 1, lot.rows),
              }}
            />
          )}

          {vehicles.map((vehicle) => {
            const dragging = drag.drag?.item === vehicle.id;
            const dx = dragging && vehicle.axis === "h" ? drag.drag!.dx : 0;
            const dy = dragging && vehicle.axis === "v" ? drag.drag!.dy : 0;
            return (
              <Vehicle
                key={vehicle.id}
                vehicle={vehicle}
                onPointerDown={drag.start(vehicle.id)}
                shaking={drag.rejected === vehicle.id}
                quietShake={drag.rejected === vehicle.id && knocked === vehicle.id}
                escaping={escaping && vehicle.id === 0 && !reduced && !gates}
                mark={markOf(gates, vehicle.id)}
                lifted={dragging}
                release={release}
                settle
                inRow={inRow?.has(vehicle.id) ?? false}
                {...(dragging ? { style: { ...liftStyle(dx, dy, reduced), boxShadow: undefined } } : {})}
              />
            );
          })}
          {gates ? <UnblockGates vehicles={vehicles} gates={gates} lot={lot} /> : null}
          {/* The lit look draws its own short streaks behind the gold car (the gallery's round 3; unblockLit.tsx). */}
          {celebrating && !reduced && gold && !lit && <UnblockExitFx fromCol={gold.col} />}
        </UnblockLot>
      </div>

      {/* unblockRev 1 (depth batch 4): "Moves n" and "Par p" as pills (puzzle polish, 3 Nov 2026). */}
      {figureShown ? null : <FramePills
        testId="unblock"
        items={(puzzle.unblockRev ?? 0) >= 1 && (puzzle.par ?? 0) > 0
          ? parPills("Moves", moveCount, puzzle.par!)
          : [{ id: "moves", label: "Moves", value: moveCount }]}
      />}

      <div data-game-controls="actions" className="flex gap-2">
        <button
          type="button"
          onClick={undo}
          disabled={locked || undoable === 0}
          data-unblock-dock="undo"
          className="press tap-target flex-1 rounded-xl border border-border bg-card font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground disabled:opacity-40"
        >
          {free ? <CostLabel word="Undo" cost="free" /> : "Undo"}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={locked || moves.length === 0}
          data-unblock-dock="reset"
          className="press tap-target flex-1 rounded-xl border border-border bg-card font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground disabled:opacity-40"
        >
          {free ? <CostLabel word="Reset" cost="free" /> : "Reset"}
        </button>
      </div>
    </div>
  );
}

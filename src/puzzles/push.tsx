import { roomFor } from "@/lib/duel/longRound";
import { usePatternCounter } from "@/components/puzzles/pattern/PatternCounter";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { useFrameProgress } from "@/components/puzzles/batchP/LiveSummary";
import { FramePills, parPills } from "@/components/puzzles/pattern/framePills";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ArrowPad, useSwipe } from "@/components/puzzles/GridDrag";
import { WarehouseBoard, pushRoomSettleEnd } from "@/components/puzzles/pattern/pushArt";
import { HeaveBoard, heaveCellAt } from "@/components/puzzles/pattern/looks/HeaveBoard";
import { HeaveBox } from "@/components/puzzles/pattern/looks/HeaveBox";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { PlayActions, PlayCount } from "@/components/frame/Placement";
import { CornerButton, LookStage } from "@/components/puzzles/pattern/looks/LookStage";
import { useLookFinish } from "@/components/puzzles/pattern/looks/useLookFinish";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { BOARD_FINISH_REDUCED_MS, BOARD_WIN_MS } from "@/lib/frame/puzzleFrame";
import { gameFx } from "@/lib/fx/kit";
import { prefersReducedMotion } from "@/lib/motion";
import { puzzleLevel } from "@/lib/levels/levels";
import { prePatternDec14Pinned } from "@/lib/duel/patternDec14";
import { pushTapWalks, pushUndoCosts, replayPushAnswer } from "@/lib/duel/pushAnswer";
import { soundCue, useSolveMoment } from "@/lib/fx/patternFx";
import {
  cratesOnTargets,
  decodePushMoves,
  decodePushSolution,
  encodePushMoves,
  movePusher,
  pushShutters,
  pushSolutionFrames,
  replayPush,
  pushStep,
  replayPushLog,
  PUSH_RESET,
  PUSH_UNDO,
  walkPushSolution,
  walkRoute,
  type PushGate,
  type PushLogStep,
} from "@/lib/duel/push";
import { pushParFor } from "@/lib/duel/pushPar";
import { prePatternDec22Pinned } from "@/lib/duel/patternDec22";
import { pushCornerSquares, pushDeadSquares, stuckCrates } from "@/lib/duel/pushStuck";
import { stuckHintOn } from "@/lib/duel/pushLevels";
import { useGameKeys } from "@/lib/desktop";
import { PATTERN_ACTION_LIMIT } from "@/lib/duel/patternTiming";
import { useStageState } from "@/lib/duel/stageState";
import {
  PUSH_CELLS,
  PUSH_COLS,
  PUSH_TIME_MS,
  type SlideDir,
  type PushPuzzleData,
} from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";
import { useRevealHosted, useRevealViews } from "@/components/duel/revealContext";
import { useRevealBoardWidth } from "@/components/puzzles/pattern/revealBoard";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

function Board({
  walls,
  targets,
  crates,
  pusher,
  cols = PUSH_COLS,
  cells = PUSH_CELLS,
  facing,
  solveFx,
  gold,
  lit,
  goldOff,
  moveFx,
  stuck,
  look,
  finish,
  doomed,
  crop,
  gates,
  goldCrate,
  held,
}: {
  gates?: readonly PushGate[] | undefined;
  goldCrate?: number | undefined;
  held?: "worker" | number | null;
  crop?: boolean;
  look?: "warehouse" | "room";
  finish?: { kind: "win" | "loss"; reduced: boolean; step: number } | null;
  doomed?: { crates: readonly number[]; crossed: boolean } | undefined;
  stuck?: readonly number[] | undefined;
  gold?: { crate: number; target: number } | undefined;
  lit?: boolean;
  goldOff?: number;
  moveFx?: boolean;
  walls: number[];
  targets: number[];
  crates: number[];
  pusher: number;
  cols?: number;
  cells?: number;
  facing?: SlideDir | undefined;
  solveFx?: boolean;
}) {
  // Every piece is drawn inside its own cell and slides between cells (pattern/pushArt).
  return (
    <WarehouseBoard
      walls={walls}
      targets={targets}
      crates={crates}
      pusher={pusher}
      cols={cols}
      cells={cells}
      facing={facing}
      solveFx={solveFx ?? false}
      gold={gold}
      lit={lit ?? false}
      goldOff={goldOff ?? 0}
      moveFx={moveFx ?? false}
      stuck={stuck}
      look={look ?? "warehouse"}
      finish={finish ?? null}
      doomed={doomed}
      crop={crop ?? false}
      gates={gates}
      goldCrate={goldCrate}
      held={held ?? null}
    />
  );
}

/** The December 2026 look (pushRev 5, the shutters) outside play: the intro and the reveal. Older stamps keep Board. */
function HeavePicture({ puzzle, crates, pusher, facing, missed }: { puzzle: PushPuzzleData; crates: readonly number[]; pusher: number; facing?: SlideDir | undefined; missed?: { crates: readonly number[]; marks: readonly number[] } | undefined }) {
  return <HeaveBoard walls={puzzle.walls} targets={puzzle.targets} crates={crates} pusher={pusher} cols={PUSH_COLS} gates={puzzle.gates ?? []} goldCrate={puzzle.goldCrate ?? 0} facing={facing} missed={missed} square bare />;
}

const INTRO_ROOM = {
  walls: [0, 1, 2, 3, 4, 5, 6, 9, 11, 12, 17, 18, 21, 23, 24, 27, 29, 30, 31, 32, 33, 34, 35],
  targets: [8, 16],
  crates: [14, 20],
  gates: [{ cell: 15, plate: 20, gold: true }] satisfies PushGate[],
};

/** Fixed intro example — never randomised. */
function IntroExample() {
  // The Pattern redesign (pushRev 4, dealt unless a check pins the stamps before): the lit room, and Undo costs a move.
  const redesign = !prePatternDec14Pinned();
  // A playable example. Right twice puts the first crate home, then Down
  // puts the second one home. The worker must have room behind each crate.
  // pushRev 5 (22 Dec 2026): the gold crate holds the shutter open. Right twice, then back round and Up twice.
  if (!prePatternDec22Pinned()) return (
    <div style={{ width: 264, maxWidth: "100%" }}>
      <HeaveBoard
        cols={6}
        walls={INTRO_ROOM.walls}
        targets={INTRO_ROOM.targets}
        crates={INTRO_ROOM.crates}
        gates={INTRO_ROOM.gates}
        goldCrate={1}
        pusher={13}
        facing="R"
        square
        bare
      />
    </div>
  );
  if (redesign) return (
    <div style={{ width: 264, maxWidth: "100%" }}>
      <Board
        cols={6}
        cells={36}
        walls={[0, 1, 2, 3, 4, 5, 6, 11, 12, 17, 18, 23, 24, 29, 30, 31, 32, 33, 34, 35]}
        targets={[16, 27]}
        crates={[14, 21]}
        pusher={13}
        look="room"
        facing="R"
      />
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Push every crate onto a marked square. You can only push – never pull – and only one crate at a time.
        Undo gives the push back.
      </p>
      <div className="flex items-center gap-2">
        <div style={{ width: 116 }}>
          <Board
            cols={4}
            cells={16}
            walls={[0, 1, 2, 3, 4, 7, 8, 11, 12, 13, 14, 15]}
            targets={[10]}
            crates={[9]}
            pusher={5}
            look="warehouse"
          />
        </div>
        <span className="text-lg text-primary">▶</span>
      </div>
      <p className="text-xs text-muted-foreground">
        The fewest pushes (par, shown as you play) earn a bonus. You have 120
        seconds.
      </p>
    </div>
  );
}

/** The room's win ends with every mark glowing and the worker's two hops (ms after the last crate settles). */
const PUSH_ROOM_HOP_MS = 360;
/** How long the thing in a shutter's way stays ringed after a refused push. */
const PUSH_HELD_MS = 900;
/** A finger that moves this far (px) either way swipes; anything less is a tap, so no touch falls between the two. */
const SWIPE_PX = 24;
/** The room's loss: the lost crates turn red and pulse, the worker sags. */
const PUSH_ROOM_LOSS_MS = 900;
/** The signed finishes' lengths from pushRev 5 (Dec 2026 looks build). */
const HEAVE_FINISH_MS = { win: 3800, loss: 3200 };

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "push" }: PuzzleStageProps) {
  const walls = puzzle.type === "push" ? puzzle.walls : [];
  const targets = puzzle.type === "push" ? puzzle.targets : [];
  const startCrates = puzzle.type === "push" ? puzzle.crates : [];
  const startPusher = puzzle.type === "push" ? puzzle.pusher : 0;
  // pushRev 5 (22 Dec 2026): the shutters and the gold crate that holds one open.
  const shutters = useMemo(() => (puzzle.type === "push" ? pushShutters(puzzle) : undefined), [puzzle]);
  // The Pattern redesign (pushRev 4): Undo is kept in the log as a `Z` and costs a move (older stamps: a move list).
  const undoCosts = pushUndoCosts(puzzle);
  // pushRev 6 (26 Dec 2026): a tap walks there, and Undo takes back the last push with the walking after it.
  const tapWalks = pushTapWalks(puzzle);
  const [moves, setMoves] = useStageState<SlideDir[]>(stateKey, "pushMoves", () => []);
  const full = puzzle.type === "push" && puzzle.patternTimingRev === 1 && moves.length >= roomFor(PATTERN_ACTION_LIMIT);
  const submitted = useRef(false);
  // Stage 2 (display only): a new key dims the gold mark (a push took the gold crate off it).
  const [goldOff, setGoldOff] = useState(0);
  // A crate home thumps and its mark glows only on a push (never when Undo or Reset puts a crate back on a mark).
  const [moveFx, setMoveFx] = useState(false);

  const log = useMemo(
    () => (undoCosts ? replayPushLog(walls, targets, startPusher, startCrates, moves as PushLogStep[], shutters, tapWalks) : null),
    [undoCosts, walls, targets, startPusher, startCrates, moves, shutters, tapWalks],
  );
  const replay = useMemo(
    () => log ?? replayPush(walls, targets, startPusher, startCrates, moves),
    [log, walls, targets, startPusher, startCrates, moves],
  );
  /** What the figure and par count: pushRev 4's pushes + Undos, older stamps' pushes. */
  const counted = log ? log.counted : replay.pushes;

  const solveFx = useSolveMoment(replay.solved, "push.solve");
  // pushRev 1 (depth batch 4): the gold crate and its gold mark.
  const gold = puzzle.type === "push" && (puzzle.pushRev ?? 0) >= 1 ? puzzle.gold : undefined;
  const goldHome = gold ? replay.state.crates[gold.crate] === gold.target : false;
  const inFrame = useFrameProgress(replay.cratesOnTargets, targets.length, "home",
    goldHome ? `${replay.cratesOnTargets} / ${targets.length} home · Gold crate on its mark` : undefined,
  );
  // The Pattern overhaul (15 Nov 2026, display only): par, the fewest pushes, looked up from the dealt layout.
  const par = useMemo(() => (puzzle.type === "push" ? (puzzle.par ?? pushParFor(puzzle)) : null), [puzzle]);
  // Stage 3 (display only, no stamp): the stuck hint on the levels that have it (Easy, Normal): a crate on a square
  // it can never leave for a mark is tinted, and the push that put it there plays push.stuck.
  // The Pattern redesign (pushRev 4, display only): a crate cornered off every mark is stuck for good at every level.
  const dead = useMemo(() => {
    const hint = stuckHintOn(puzzle) ? pushDeadSquares(walls, targets) : null;
    if (!undoCosts) return hint;
    const corners = pushCornerSquares(walls, targets);
    for (const cell of hint ?? []) corners.add(cell);
    return corners;
  }, [puzzle, undoCosts, walls, targets]);
  const stuck = useMemo(() => (dead ? stuckCrates(replay.state.crates, dead) : undefined), [dead, replay.state.crates]);

  useEffect(() => {
    onDraftAnswer?.(encodePushMoves(moves));
  }, [moves, onDraftAnswer]);

  useEffect(() => {
    if (locked || submitted.current || (!replay.solved && !full)) return;
    submitted.current = true;
    if (replay.solved) playCorrect();
    onSubmit(encodePushMoves(moves));
  }, [replay.solved, full, moves, locked, onSubmit]);

  const [held, setHeld] = useState<"worker" | number | null>(null);
  const heldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (heldTimer.current && clearTimeout(heldTimer.current)), []);
  const ending = useLookFinish("push", !shutters);
  const step = (dir: SlideDir) => {
    if (locked || submitted.current || full || replay.solved || ending) return;
    const result = movePusher(replay.state, dir, new Set(walls), shutters);
    if (!result.moved) {
      // The push would shut a shutter on something: ring what is in the way for a moment.
      if (result.heldBy !== undefined) {
        setHeld(result.heldBy);
        if (heldTimer.current) clearTimeout(heldTimer.current);
        heldTimer.current = setTimeout(() => setHeld(null), PUSH_HELD_MS);
      }
      return puzzleReject();
    }
    setHeld(null);
    const home = cratesOnTargets(result.state.crates, targets);
    soundCue(result.pushed ? "push.push" : "push.step");
    if (home > replay.cratesOnTargets && home < targets.length) soundCue("push.home");
    if (dead && result.pushed && result.state.crates.some((cell, index) => dead.has(cell) && cell !== replay.state.crates[index])) soundCue("push.stuck");
    // pushRev 4: the crate just cornered gives a small shake (silent: push.stuck is its sound; none under reduced motion).
    if (undoCosts && dead && result.pushed) {
      const index = result.state.crates.findIndex((cell, i) => dead.has(cell) && cell !== replay.state.crates[i]);
      if (index >= 0) shakeCrate(index);
    }
    if (gold && !goldHome && result.state.crates[gold.crate] === gold.target) playCorrect();
    // The Pattern overhaul (15 Nov 2026, sound only): the gold crate pushed off its gold mark.
    if (gold && goldHome && result.state.crates[gold.crate] !== gold.target) {
      soundCue("push.goldOff");
      setGoldOff((key) => key + 1);
    }
    setMoveFx(true);
    setMoves((current) => [...current, dir]);
  };

  const swiped = useRef(false);
  const swipe = useSwipe((dir) => {
    swiped.current = true;
    step(dir);
  }, { disabled: locked || full || replay.solved || ending !== null, threshold: SWIPE_PX });

  // pushRev 6: a tap on an empty square walks there the shortest way round, each step logged like a swiped one.
  const [walked, setWalked] = useState<number[]>();
  const walkTo = (goal: number) => {
    if (locked || submitted.current || full || replay.solved || ending || goal === replay.state.pusher) return;
    const route = walkRoute(replay.state, goal, walls, shutters);
    if (!route) return puzzleReject();
    setHeld(null);
    soundCue("push.step");
    setMoveFx(true);
    setWalked(route.reduce<number[]>((cells, dir) => [...cells, pushStep(cells.at(-1)!, dir)!], [replay.state.pusher]));
    setMoves((current) => [...current, ...route]);
  };
  const walkToNow = useRef(walkTo);
  walkToNow.current = walkTo;
  const onBoardDown = (event: React.PointerEvent) => {
    swiped.current = false;
    swipe.onPointerDown(event);
    if (!tapWalks || !shutters) return;
    // A tap is a press that hardly moves; the swipe above takes anything longer.
    const canvas = event.currentTarget.querySelector("canvas"), { clientX, clientY, pointerId } = event;
    const goal = canvas ? heaveCellAt(canvas, { walls, cols: PUSH_COLS, square: puzzleLevel(puzzle) === "easy" }, clientX, clientY) : null;
    const stop = () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", stop);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      stop();
      if (goal !== null && !swiped.current && Math.max(Math.abs(e.clientX - clientX), Math.abs(e.clientY - clientY)) < SWIPE_PX) walkToNow.current(goal);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", stop);
  };

  const undo = () => setMoves((current) => current.slice(0, -1));
  /** What Undo has to take back: a push from pushRev 6 (walking is free), any step before. */
  const canUndo = tapWalks ? replay.pushes > 0 : Boolean(log?.kept.length);
  // pushRev 4: an Undo puts the last step back and is logged, costing a move (the "+1 move" chip pops).
  const undoCostly = () => {
    if (!log || !canUndo) return;
    soundCue("push.undo");
    if (undoChip.current) gameFx("tap", undoChip.current, { silent: true });
    setMoves((current) => [...current, PUSH_UNDO as unknown as SlideDir]);
  };
  // pushRev 4 (round 2): Reset is logged (`X`): the board goes back to the deal and the count stays, so Undo's cost
  // can't be dodged by a Reset (the server counts the moves before it from the same log). Older stamps clear the list.
  const reset = () => {
    if (!undoCosts) return setMoves([]);
    if (!log || !log.kept.length) return;
    setMoves((current) => [...current, PUSH_RESET as unknown as SlideDir]);
  };
  // Undo and Reset as the buttons and keys run them: a crate they put back on a mark lands quietly (no thump or glow).
  const undoMove = () => {
    setMoveFx(false);
    if (undoCosts) undoCostly();
    else undo();
  };
  const resetMoves = () => {
    setMoveFx(false);
    reset();
  };

  // Desktop keys: Z or Backspace = Undo, R = Reset (the arrows and WASD step through ArrowPad).
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (locked || full || replay.solved || ending || !moves.length) return true;
    if (undoCosts && (key === "r" ? !log?.kept.length : !canUndo)) return true;
    if (key === "r") resetMoves();
    else undoMove();
    return true;
  });

  // ---- The Pattern redesign (pushRev 4): the big figure, the in-world finishes, the shake, the burst.
  const arenaRef = useRef<HTMLDivElement>(null);
  const undoChip = useRef<HTMLSpanElement>(null);
  const shakeCrate = (index: number) => {
    if (prefersReducedMotion()) return;
    const node = arenaRef.current?.querySelectorAll("[data-push-crate] > .push-piece-inner")[index];
    if (node) gameFx("wrong", node, { silent: true, noHaptic: true });
  };
  const { counter, figureShown } = usePatternCounter(
    undoCosts && par ? { value: counted, label: "Moves", of: par, unit: "par", ...(counted > par ? { tone: "warn" as const } : {}) } : null,
  );
  const [finish, setFinish] = useState<{ kind: "win" | "loss"; reduced: boolean; step: number } | null>(null);
  const finishAt = useRef(0);
  const settleStep = Math.round(Math.min(110, (BOARD_WIN_MS - 380) / Math.max(1, targets.length - 1)));
  const winMs = pushRoomSettleEnd(targets.length, settleStep) + PUSH_ROOM_HOP_MS;
  const startWin = useCallback(
    (reduced: boolean) => {
      if (finishAt.current) return;
      finishAt.current = Date.now();
      setFinish({ kind: "win", reduced, step: settleStep });
      // Gold sparks from the middle of the room once every crate is home (no sound: push.solve is the win's).
      if (!reduced) gameFx("win", arenaRef.current?.querySelector("[data-push-win-burst]"), { silent: true, noHaptic: true, delayMs: pushRoomSettleEnd(targets.length, settleStep) });
    },
    [settleStep, targets.length],
  );
  // The win plays from the solve itself (the frame's handler then only says how long is left), so it plays on any screen.
  useEffect(() => {
    if (undoCosts && !shutters && replay.solved) startWin(prefersReducedMotion());
  }, [undoCosts, shutters, replay.solved, startWin]);
  useBoardFinish(
    undoCosts && !shutters
      ? {
          win: (ctx) => {
            startWin(ctx.reduced);
            if (ctx.reduced) return BOARD_FINISH_REDUCED_MS;
            return Math.max(0, winMs - (Date.now() - finishAt.current));
          },
          loss: (ctx) => {
            if (finishAt.current) return 0;
            finishAt.current = Date.now();
            soundCue("push.lost");
            setFinish({ kind: "loss", reduced: ctx.reduced, step: settleStep });
            return ctx.reduced ? BOARD_FINISH_REDUCED_MS : PUSH_ROOM_LOSS_MS;
          },
        }
      : {},
  );
  // Development only (scripts/shots/puzzle-frame-shots.ts, round 2): the finish pictures are drawn on a played board,
  // the deal's stored pushes walked out on it (the win's solved room; the loss's room two pushes short), never the
  // untouched deal.
  useEffect(() => {
    if (!import.meta.env?.DEV || typeof window === "undefined" || !undoCosts) return;
    const w = window as unknown as { __duelzFinishSetup?: (kind: string, priv: { solution?: string } | null) => void };
    w.__duelzFinishSetup = (kind, priv) => {
      const solution = decodePushSolution(priv?.solution ?? "");
      const pushes = kind === "win" ? solution : solution.slice(0, Math.max(0, solution.length - 2));
      setMoveFx(false);
      setMoves(walkPushSolution(walls, startPusher, startCrates, pushes, shutters));
    };
    return () => {
      delete w.__duelzFinishSetup;
    };
  }, [undoCosts, walls, startPusher, startCrates, setMoves, shutters]);
  // The loss marks the cornered crates (crossed through); with none cornered, every crate off a mark.
  const doomed = useMemo(() => {
    if (finish?.kind !== "loss") return undefined;
    const off = replay.state.crates.flatMap((cell, index) => (targets.includes(cell) ? [] : [index]));
    const cornered = off.filter((index) => dead?.has(replay.state.crates[index]!));
    return cornered.length ? { crates: cornered, crossed: true } : { crates: off, crossed: false };
  }, [finish?.kind, replay.state.crates, targets, dead]);

  if (puzzle.type !== "push") return null;

  const idle = locked || full || replay.solved || ending !== null;
  if (shutters)
    return (
      <LookStage
        look="push"
        polish="push"
        data-push-level={puzzleLevel(puzzle)}
        data-ending={ending?.kind}
        wall={<div className="hv-wall" />}
        count={
          <PlayCount>
            <span>{counted} {counted === 1 ? "move" : "moves"}</span>
            {par ? <span>Par {par}</span> : null}
          </PlayCount>
        }
        spoken={
          <p className="sr-only" role="status" aria-live="polite" data-push-home={replay.cratesOnTargets}>
            {replay.cratesOnTargets} of {targets.length} crates home
          </p>
        }
        actions={
          <>
            {/* The arrow keys, and arrows for a screen reader: the signed screen is played by swipe alone. */}
            <div className="look-spoken">
              <ArrowPad modeSwitch={false} onPress={step} disabled={idle} />
            </div>
            <PlayActions>
              <CornerButton icon="undo" label="Undo" disabled={idle || !canUndo} onClick={undoMove} data-push-dock="undo" />
              <CornerButton icon="reset" label="Reset" disabled={idle || !log?.kept.length} onClick={resetMoves} data-push-dock="reset" />
            </PlayActions>
          </>
        }
      >
        <div className="hv-play" ref={arenaRef} style={{ touchAction: "none" }} onPointerDown={onBoardDown}>
          <HeaveBoard
            walls={walls}
            targets={targets}
            crates={replay.state.crates}
            pusher={replay.state.pusher}
            cols={PUSH_COLS}
            gates={shutters.gates}
            goldCrate={shutters.gold}
            facing={log?.kept.at(-1) as SlideDir | undefined}
            square={puzzleLevel(puzzle) === "easy"}
            stuck={stuck}
            held={held}
            finish={ending}
            walked={walked}
          />
        </div>
      </LookStage>
    );

  return (
    <div
      data-stage-column="2"
      data-polish="push"
      data-push-look={undoCosts ? "room" : undefined}
      data-push-level={undoCosts ? puzzleLevel(puzzle) : undefined}
      className="flex min-h-0 flex-1 flex-col gap-2"
    >
      {counter}
      {inFrame ? null : (
        <p className="text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          pushes <span className="text-primary">{replay.pushes}</span>
          {par ? ` · par ${par}` : ""} · moves {replay.moves} · {replay.cratesOnTargets} / {targets.length} home
        </p>
      )}
      <div
        data-game-arena="board" className="flex min-h-0 flex-1 items-center justify-center touch-none"
        style={{ touchAction: "none" }}
        ref={arenaRef}
        {...swipe}
      >
        <Board
          walls={walls}
          targets={targets}
          crates={replay.state.crates}
          pusher={replay.state.pusher}
          facing={log ? log.kept.at(-1) : moves.at(-1)}
          solveFx={solveFx}
          gold={gold}
          lit={replay.solved}
          goldOff={goldOff}
          moveFx={moveFx}
          stuck={stuck}
          look={undoCosts ? "room" : "warehouse"}
          finish={finish}
          doomed={doomed}
          crop={undoCosts}
        />
      </div>
      <FramePills
        testId="push"
        items={[
          // The Pattern redesign (pushRev 4): moves against par are the frame's big figure; here only when it can't show.
          ...(undoCosts
            ? figureShown
              ? []
              : par
                ? parPills("Moves", counted, par, "pushes")
                : [{ id: "pushes", label: "Moves", value: counted }]
            : []),
          // The Pattern overhaul (15 Nov 2026): Pushes and Par (red once over par), as the other Pattern games show.
          ...(undoCosts ? [] : par ? parPills("Pushes", replay.pushes, par, "pushes") : [{ id: "pushes", label: "Pushes", value: replay.pushes }]),
          !inFrame && gold && goldHome ? { id: "gold", label: "Gold crate", value: "on its mark", tone: "good" } : null,
        ]}
      />
        <ArrowPad modeSwitch={false} onPress={step} disabled={locked || full || replay.solved} />
      <div data-game-controls="actions" className="flex shrink-0 justify-center gap-3 px-2">
        <button
          type="button"
          disabled={locked || full || replay.solved || !moves.length || (undoCosts && !log?.kept.length)}
          onClick={undoMove}
          aria-label={undoCosts ? "Undo, costs a move" : undefined}
          data-push-dock={undoCosts ? "undo" : undefined}
          className="h-11 rounded-xl border border-border px-5 font-mono text-xs uppercase tracking-widest text-muted-foreground disabled:opacity-40"
        >
          Undo
          {undoCosts ? (
            <span ref={undoChip} className="push-undo-cost" data-push-undo-cost="">
              +1 move
            </span>
          ) : null}
        </button>
        <button
          type="button"
          disabled={locked || full || replay.solved || !moves.length || (undoCosts && !log?.kept.length)}
          onClick={resetMoves}
          aria-label={undoCosts ? "Reset" : undefined}
          data-push-dock={undoCosts ? "reset" : undefined}
          className="h-11 rounded-xl border border-border px-5 font-mono text-xs uppercase tracking-widest text-muted-foreground disabled:opacity-40"
        >
          Reset
        </button>
      </div>
    </div>
  );
}

const ARROW: Partial<Record<SlideDir, string>> = { U: "↑", D: "↓", L: "←", R: "→" };

/** The reveal's two views on the template's control (G4). */
const PUSH_REVEAL_VIEWS = [
  { id: "solution", label: "Solution" },
  { id: "yours", label: "Yours" },
] as const;

/** A stored figure from the grade (`extra`), when it is a number. */
function storedNumber(extra: Record<string, unknown> | null | undefined, key: string): number | null {
  const v = extra?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/**
 * The answer reveal (the Pattern overhaul, 15 Nov 2026). Two labelled columns for the reveal's Solution / Yours switch
 * (SolutionSwitch), one board at a time at full size: the minimum solution playing back with its pushes as arrow chips,
 * and the player's own final warehouse with the crates not home outlined red and the marks left empty ringed. The key
 * numbers (par, the player's pushes, crates home, the gold crate, time left) come from the stored grade; the replay only
 * stands in on a row stored without them. Any stamp reads the same stored fields.
 */
/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "push") return null;
  // The reveal's "Home": crates on their marks, from the grader's replay.
  const mine = replayPushAnswer(puzzle, answer);
  return count(cratesOnTargets(mine.state.crates, puzzle.targets), puzzle.targets.length, "crates home", { one: "crate home" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myMsRemaining, myExtra, onWin }: PuzzleRevealProps) {
  const isPush = puzzle.type === "push";
  // Stage 2: the solve's payoff, the reveal's win moment, once (the template plays the effects kit's win; the polish
  // plan's G4, 27 Nov 2026: a callback, so the board never reaches outside its own reveal).
  const won = Boolean(myCorrect && isPush);
  const revealRef = useRef<HTMLDivElement>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  useEffect(() => {
    if (won) onWinRef.current?.();
  }, [won]);
  // Solution and Yours on the template's views control (G4), one board at a time at the stage's size.
  const shown = useRevealViews(PUSH_REVEAL_VIEWS);
  // Outside the template (a replay, a bare render) there is no control: both boards are drawn, as before G4.
  const hosted = useRevealHosted();
  const boardRef = useRef<HTMLDivElement>(null);
  const fitWidth = useRevealBoardWidth(revealRef, boardRef, { max: 400 });
  const fitStyle = fitWidth ? { width: fitWidth } : undefined;
  const solution = isPush ? decodePushSolution(puzzle.solution ?? "") : [];
  const frames = useMemo(
    () => (isPush ? pushSolutionFrames(puzzle.crates, solution) : []),
    // The stored solution never changes while the reveal is on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isPush],
  );
  const [frame, setFrame] = useState(0);

  // The minimum solution plays back over about three seconds, after a short pause on the start.
  useEffect(() => {
    if (frames.length < 2) return;
    setFrame(0);
    const gap = Math.max(120, Math.round(3000 / (frames.length - 1)));
    let id: ReturnType<typeof setInterval> | null = null;
    const wait = setTimeout(() => {
      id = setInterval(() => setFrame((value) => (value + 1 < frames.length ? value + 1 : value)), gap);
    }, 600);
    return () => {
      clearTimeout(wait);
      if (id !== null) clearInterval(id);
    };
  }, [frames.length]);

  if (!isPush) return null;

  const gold = (puzzle.pushRev ?? 0) >= 1 ? puzzle.gold : undefined;
  const available = solution.length > 0 && frames.length === solution.length + 1;
  const at = Math.min(frame, Math.max(0, frames.length - 1));
  const crates = frames[at] ?? puzzle.crates;
  const lastPush = at > 0 ? solution[at - 1] : undefined;
  const pusherCell = lastPush?.cell ?? puzzle.pusher;

  // pushRev 4 (the Pattern redesign): the answer is a log with Undos; the room's look; "Moves" counts the Undos.
  const redesign = pushUndoCosts(puzzle);
  const look = redesign ? ("room" as const) : ("warehouse" as const);
  const mine = myAnswer !== null ? (redesign ? replayPushAnswer(puzzle, myAnswer) : replayPush(puzzle.walls, puzzle.targets, puzzle.pusher, puzzle.crates, decodePushMoves(myAnswer))) : null;
  const missedCrates = mine ? mine.state.crates.flatMap((cell, index) => (puzzle.targets.includes(cell) ? [] : [index])) : [];
  const emptyMarks = mine ? puzzle.targets.filter((cell) => !mine.state.crates.includes(cell)) : [];

  // The key numbers, from the stored grade.
  const par = storedNumber(myExtra, "minPushes") ?? puzzle.par ?? puzzle.minPushes ?? (solution.length || null);
  const pushes: number | null = redesign
    ? (storedNumber(myExtra, "movesCounted") ?? (mine && "counted" in mine ? (mine.counted as number) : null))
    : (storedNumber(myExtra, "pushes") ?? mine?.pushes ?? null);
  const total = storedNumber(myExtra, "crates") ?? puzzle.targets.length;
  const home = storedNumber(myExtra, "cratesHome") ?? (mine ? cratesOnTargets(mine.state.crates, puzzle.targets) : null);
  const storedGold = myExtra?.["goldHome"];
  const goldHome = typeof storedGold === "boolean" ? storedGold : null;
  const timeLeft = myCorrect && typeof myMsRemaining === "number" ? Math.max(0, Math.round(myMsRemaining / 1000)) : null;
  // The player's own numbers sit under Yours only, so nothing below the solution reads as the solution's.
  const yoursHidden = Boolean(hosted && available && mine !== null && shown === "solution");

  const solutionBoard = (
    <div className="push-reveal-space">
      <div ref={shown === "solution" ? boardRef : undefined} className="push-reveal-board" data-push-reveal-step={at} style={fitStyle}>
        {pushShutters(puzzle) ? (
          <>
            <HeavePicture puzzle={puzzle} crates={crates} pusher={pusherCell} facing={lastPush?.dir} />
            {/* A new node each step: the reveal fits its boards again when one lands, and a canvas adds none itself. */}
            <span key={at} hidden />
          </>
        ) : (
          <Board walls={puzzle.walls} targets={puzzle.targets} crates={crates} pusher={pusherCell} facing={lastPush?.dir} gold={gold} look={look} />
        )}
      </div>
    </div>
  );
  const yoursBoard = mine ? (
    <div className="push-reveal-space">
      <div ref={shown === "yours" || !available ? boardRef : undefined} className="push-reveal-board" data-push-yours-board={myCorrect ? "solved" : "unfinished"} style={fitStyle}>
        {pushShutters(puzzle) ? (
          <HeavePicture puzzle={puzzle} crates={mine.state.crates} pusher={mine.state.pusher} missed={myCorrect ? undefined : { crates: missedCrates, marks: emptyMarks }} />
        ) : (
          <WarehouseBoard
            walls={puzzle.walls}
            targets={puzzle.targets}
            crates={mine.state.crates}
            pusher={mine.state.pusher}
            cols={PUSH_COLS}
            cells={PUSH_CELLS}
            gold={gold}
            missed={myCorrect ? undefined : { crates: missedCrates, marks: emptyMarks }}
            look={look}
          />
        )}
      </div>
    </div>
  ) : null;
  const route = available ? (
    <div className="push-route" data-push-route={solution.length} aria-label={`The ${solution.length} pushes`}>
      {solution.map((move, index) => (
        <span key={index} className="push-route-chip" data-done={index < at ? "" : undefined} data-active={index === at - 1 ? "" : undefined}>
          {ARROW[move.dir]}
        </span>
      ))}
    </div>
  ) : null;

  return (
    <div ref={revealRef} className="push-reveal flex w-full flex-col items-center gap-2">
      {available && yoursBoard ? (
        <div className="push-reveal-pair flex w-full items-start justify-center gap-3">
          <div hidden={hosted && shown !== "solution"} className="flex min-w-0 flex-1 flex-col items-center gap-2" data-push-solution="">
            <span className={`push-reveal-label${hosted ? " sr-only" : ""}`}>Solution</span>
            {solutionBoard}
            {hosted && !myCorrect ? <p className="push-reveal-note">Your crates on marks · {home}/{total}</p> : null}
            {route}
          </div>
          <div hidden={hosted && shown !== "yours"} className="flex min-w-0 flex-1 flex-col items-center gap-2" data-push-yours="">
            <span className={`push-reveal-label${hosted ? " sr-only" : ""}`}>Yours</span>
            {yoursBoard}
            {!myCorrect && missedCrates.length ? (
              <p className="push-reveal-note" data-push-missed-count={missedCrates.length}>
                {missedCrates.length === 1 ? "1 crate" : `${missedCrates.length} crates`} not on a mark (red); empty marks ringed
              </p>
            ) : null}
          </div>
        </div>
      ) : available ? (
        <>
          {solutionBoard}
          {route}
        </>
      ) : yoursBoard ? (
        yoursBoard
      ) : (
        <div className="push-reveal-space">
          <div ref={boardRef} className="push-reveal-board" style={fitStyle}>
            {pushShutters(puzzle) ? (
              <HeavePicture puzzle={puzzle} crates={puzzle.crates} pusher={puzzle.pusher} />
            ) : (
              <Board walls={puzzle.walls} targets={puzzle.targets} crates={puzzle.crates} pusher={puzzle.pusher} gold={gold} look={look} />
            )}
          </div>
        </div>
      )}
      {!available && <p className="push-reveal-note">Solution unavailable</p>}
      <div className="push-reveal-keys" data-push-keys="">
        {par ? (
          <span className="push-key" data-push-key="par">
            Par <span className="push-key-value">{par}</span>
          </span>
        ) : null}
        {pushes !== null ? (
          <span className="push-key" data-push-key="pushes" data-yours-only="" hidden={yoursHidden}>
            {redesign ? "Moves" : "You"} <span className="push-key-value">{pushes}</span>
          </span>
        ) : null}
        {home !== null ? (
          <span className="push-key" data-push-key="home" data-yours-only="" hidden={yoursHidden}>
            Home <span className="push-key-value">{home} / {total}</span>
          </span>
        ) : null}
        {gold && goldHome !== null ? (
          <span className="push-key" data-push-key="gold" data-yours-only="" hidden={yoursHidden}>
            Gold crate <span className="push-key-value">{goldHome ? "on its mark" : "not home"}</span>
          </span>
        ) : null}
        {timeLeft !== null ? (
          <span className="push-key" data-push-key="time" data-yours-only="" hidden={yoursHidden}>
            Time left <span className="push-key-value">{timeLeft} s</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Layouts come from the curated bank; the minimum and solution stay server-side. */
export const pushPuzzle: PuzzleDefinition = {
  key: "push",
  name: gameDisplayName("push"),
  category: "pattern",
  timeLimitMs: PUSH_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({ type: "push", walls: [], crates: [], targets: [], pusher: 0 }) satisfies PushPuzzleData,
  check: () => false,
  revealHeading: "The minimum solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: HEAVE_FINISH_MS, Box: HeaveBox }),
};

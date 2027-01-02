import { matchupFill } from "@/lib/arcade/arenaFills.renderer";
import { matchupCutFill } from "@/lib/arcade/matchupCut.renderer";
import { drawBoxDim } from "@/lib/arcade/strategyBoxDim";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd, scoreOutcome } from "@/lib/roundEnd/types";
import { MatchupBox, MATCHUP_BOX_PARTS } from "./matchupBox";
import { FrameStill } from "@/components/puzzles/FrameStill";
import { matchupCascadeFeel, playGameFinish } from "@/lib/fx/gameSounds";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordInput, inputAt } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState } from "react";

import {
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type ArcadeInputEvent,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  MATCHUP_REV_SIX,
  MATCHUP_REV_D6,
  MATCHUP_REV_OVERCHARGE,
  MATCHUP_REV_LEVELS,
  MATCHUP_REV_REFILL,
  MATCHUP_REV_ICE2,
  matchupAnimationDuration,
  matchupBusy,
  matchupConstantPlay,
  MATCHUP_REV_WAIT,
  matchupCheckpoint,
  matchupGameFor,
  matchupShowHint,
  MATCHUP_BG,
  MATCHUP_CHECKPOINT_INTERVAL,
  MATCHUP_COLOURS,
  MATCHUP_V10_RUN_TICKS,
  MATCHUP_SIZE,
  type MatchupState,
  MATCHUP_WORLD_H,
  MATCHUP_WORLD_W,
  MATCHUP_BOARD_X,
  MATCHUP_BOARD_Y,
  MATCHUP_CELL_PX,
  matchupRowsFor,
  matchupWorldHFor,
  matchupGoalsMet,
  matchupStdParts,
  matchupRowsOf,
  MATCHUP_TREASURE,
} from "@/lib/arcade/matchup";
import { KeyCursor, useGridCursor } from "@/components/puzzles/KeyCursor";
import { directionOf, useGameKeys } from "@/lib/desktop";
import { decodeMatchupRun, encodeMatchupRun, replayMatchupRun } from "@/lib/duel/matchup";
import {
  drawMatchupArt, drawMatchupArtAnimated, drawMatchupArtSelection, drawMatchupSwap,
  matchupStepOffsets, matchupStepSound, MATCHUP_SWAP_MS, type MatchupSwapTween, matchupCellAtShown, gemLayout, matchupShowsFinish, drawMatchupRoundEnd, MATCHUP_FINISH_MS, MATCHUP_GOAL_TICK_FROM_MS, MATCHUP_GOAL_TICK_STEP_MS,
} from "@/lib/arcade/matchup.renderer";
import { FINISH_PLAQUE_MS, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { playSlotOr, playSound } from "@/lib/sound";
import type { SoundId } from "@/lib/fx/manifest";

/** Cascade pitch ladder: chain depth 1-4 (capped) rises through these rates. */
const MATCHUP_PITCH_RATES = [1, 1.12, 1.26, 1.41] as const;
import { ARCADE_CRASH_FREEZE_MS, type MatchupPuzzleData } from "@/lib/duel/types";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { liveCue } from "@/lib/fx/momentCues";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { puzzleLevel } from "@/lib/levels/levels";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useArenaMount } from "@/lib/gameFrame/arena";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** The run's end: the first goal ticks off this long after the buzzer, the rest this far apart. */
// The goals' ticks after the buzzer: the renderer's plaque counts on the same steps.
const GOAL_TICK_FROM_MS = MATCHUP_GOAL_TICK_FROM_MS;
const GOAL_TICK_STEP_MS = MATCHUP_GOAL_TICK_STEP_MS;
/** The December 2026 look: the combo word is small and stands on the seam between the refill tray and the board, off the gems. */
const GEM_CALLOUT_AT = 0.157;

/** The box's signed line, from the stored reveal's own chest count (six are dealt in every round). */
function chestLine(run: StoredRun): string | null {
  const tiles = (run.extra["reveal"] as { tiles?: readonly { label: string; value: string }[] } | undefined)?.tiles;
  const home = parseInt(tiles?.find((tile) => tile.label === "Treasure")?.value ?? "", 10);
  if (!Number.isFinite(home)) return null;
  if (home >= 6) return "All 6 chests recovered.";
  return home === 0 ? "No chests recovered." : `${home} chest${home === 1 ? "" : "s"} recovered.`;
}

/** The treasure cells within three rows of home (the renderer's "↓ n" chip, drawTreasureTrail). */
function treasuresNearHome(cells: readonly number[]): number[] {
  const rows = matchupRowsOf(cells);
  const near: number[] = [];
  for (let index = 0; index < cells.length; index++) {
    if (cells[index] !== MATCHUP_TREASURE) continue;
    const toGo = rows - 1 - Math.floor(index / MATCHUP_SIZE);
    if (toGo >= 1 && toGo <= 3) near.push(index);
  }
  return near;
}

/** Fixed intro still: a 4×4 board with one swap making a line of three. */
function IntroExample() {
  // The Strategy overhaul (15 Nov 2026): a real frame of today's game (scripts/shots/strategy-stills.ts).
  return <FrameStill type="matchup" ratio={1.8452} caption="Match gems for the colour goals; bring the treasure chest down." />;
}

/** The velvet round the board, past its canvas, takes the box's dusk with it. */
const BOX_DUSK = { region: "all" as const, draw: (ctx: CanvasRenderingContext2D) => drawBoxDim(ctx, "matchup", performance.now()) };

/** The last fraction of a second of a fall, when a swipe is for the board about to settle whatever is still landing. */
const LANDING_TICKS = 15;

/**
 * Whether the gems at these cells are the ones that will be there when the board settles: none of the falls and clears still to
 * be seen touches them (the sim settles a cascade at once and waits for its picture). A swipe at a gem still on the move
 * would swap a different one, so it is not kept.
 */
export function matchupCellsRest(state: MatchupState, cells: readonly number[]): boolean {
  const left = (state.busyUntil ?? 0) - state.tick;
  if (left <= LANDING_TICKS) return true;
  const starts = matchupStepOffsets(state.lastAnimation);
  const total = matchupAnimationDuration(state.lastAnimation);
  const leftMs = (left * 1000) / TICKS_PER_SECOND;
  return state.lastAnimation.every((step, i) => {
    const after = total - (starts[i + 1] ?? total);
    if (after >= leftMs) return true;
    return !cells.some((cell) => step.cleared.includes(cell) || step.moves.some((m) => m.toRow * MATCHUP_SIZE + m.toCol === cell && (m.fromRow !== m.toRow || m.fromCol !== m.toCol)));
  });
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const ended = useRoundEnd("matchup") !== null;
  const hudDraw = useArenaHudDraw();
  const data: MatchupPuzzleData | null = puzzle.type === "matchup" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // matchupRev 13: the stored puzzle's level picks the world (colours, goals, ice, the hint).
  const matchupGame = matchupGameFor(data?.matchupRev, puzzleLevel(puzzle));
  // matchupRev 9: the taller board (ten rows in a 390 × 720 world); every phone draws the stored revision's.
  const MATCHUP_ROWS = matchupRowsFor(data?.matchupRev);
  /** matchupRev 12: its board is drawn zoomed (matchup.renderer SIX_ZOOM, display only). */
  // matchupRev 14 (D6) keeps matchupRev 12 and 13's six-goal board.
  const six = data?.matchupRev === MATCHUP_REV_SIX || data?.matchupRev === MATCHUP_REV_ICE2 || data?.matchupRev === MATCHUP_REV_D6 || data?.matchupRev === MATCHUP_REV_OVERCHARGE || data?.matchupRev === MATCHUP_REV_REFILL || data?.matchupRev === MATCHUP_REV_LEVELS;
  const MATCHUP_WORLD_H = matchupWorldHFor(data?.matchupRev);
  /** matchupRev 16 on: the December 2026 look, which fills the whole slot (matchupCut.renderer.ts). */
  const cut = data?.matchupRev === MATCHUP_REV_REFILL || data?.matchupRev === MATCHUP_REV_LEVELS;
  /** On a phone or an upright tablet it fills the slot; the sideways arena keeps the world's own shape. */
  const fills = !useArenaMount().arena && cut;
  /** matchupRev 2–4: keep swapping while gems clear and fall; each resolution step animates on its own. */
  const constantPlay = matchupConstantPlay(matchupGame.init(seed));
  /** matchupRev 5: the sim itself refuses swaps until the gems have fallen in. */
  const waitPlay = matchupGame.init(seed).rev === MATCHUP_REV_WAIT;

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const state = useRef<MatchupState>(matchupGame.init(seed));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => matchupGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof matchupCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  /** The swipe made while the gems were falling, played as the board comes to rest. */
  const kept = useRef<ArcadeInputEvent | null>(null);
  const selected = useRef<{ row: number; col: number } | null>(null);
  const animStart = useRef(0);
  const animUntil = useRef(0);
  const swapTween = useRef<MatchupSwapTween | null>(null);
  /** Pending gem chimes for the current swap: wall-clock times, cascade step = index. */
  const chimes = useRef<{ at: number[]; sounds: SoundId[]; next: number; depth?: number }>({
    at: [], sounds: [], next: 0,
  });
  const submitted = useRef(false);
  const endedAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);

  // Callbacks and the lock live in refs so the loop is never torn down and
  // restarted mid-run, which would lose the accumulator and drop sim ticks.
  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("matchup", state.current, matchupGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeMatchupRun({
      seed,
      claimedScore: matchupGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = matchupGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    kept.current = null;
    selected.current = null;
    animStart.current = 0;
    animUntil.current = 0;
    swapTween.current = null;
    chimes.current = { at: [], sounds: [], next: 0 };
    submitted.current = false;
    endedAt.current = null;
    forceRedraw((n) => n + 1);
  }, [seed]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    // The match chime climbs with the cascade on its own: no generic combo sound (sound batch 4).
    const feedback = arcadeFeedback({ game: "matchup", combo: false });
    let secondAt = last;
    let ticksThisSecond = 0;
    let hintShown = false;
    // matchupRev 9: the features sound from the shared set (a goal's chime, ice cracking, a treasure's ding, a deep cascade's zap).
    let goalLeftSeen = (state.current.goalLeft ?? []).reduce((a: number, b: number) => a + b, 0);
    let goalsSeen = { levels: state.current.levels ?? 0, ice: state.current.iceBroken ?? 0, treasures: state.current.treasures ?? 0, swaps: state.current.swaps, cracked: state.current.iceCracked ?? 0 };
    // The treasures within three rows of home (the renderer's "↓ n" chip), and whether the run's end has sounded.
    let nearSeen = treasuresNearHome(state.current.cells);
    let overSeen = matchupGame.isOver(state.current);
    const timers: number[] = [];
    let plaqueHold = 0;

    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      submitRef.current(encode());
    };

    const loop = (time: number) => {
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as MatchupState;
        events.current = [];
        submitted.current = false;
      }

      if (!matchupGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        // Capped per frame; the time above the cap stays in the accumulator.
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          if (kept.current && !pending.current.length && !matchupBusy(state.current)) {
            pending.current.push(kept.current);
            kept.current = null;
          }
          const queued = pending.current.shift() ?? null;
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          const before = state.current;
          recordInput(events.current, applied, matchupGame.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, matchupGame.inputRanges); }
          state.current = matchupGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          matchupCascadeFeel(before, state.current);
          if (constantPlay && (state.current.resolveSerial ?? 0) > (before.resolveSerial ?? 0)) {
            // One resolution step: the swap's own clear, or a cascade step on its own tick.
            const swapped = Boolean(applied && state.current.swaps > before.swaps);
            const lead = swapped ? MATCHUP_SWAP_MS : 0;
            animStart.current = time + lead;
            animUntil.current = time + lead + matchupAnimationDuration(state.current.lastAnimation, state.current);
            if (!swapped) swapTween.current = null;
            const animSteps = state.current.lastAnimation;
            const depth = Math.max(1, state.current.lastSteps);
            chimes.current = {
              at: animSteps.map(() => time + lead),
              sounds: animSteps.map(matchupStepSound),
              next: 0,
              depth,
            };
          } else if (applied && state.current.swaps > before.swaps) {
            const duration = matchupAnimationDuration(state.current.lastAnimation);
            animStart.current = time;
            animUntil.current = time + duration;
            // A new swap resets the cascade pitch.
            const animSteps = state.current.lastAnimation;
            chimes.current = {
              at: matchupStepOffsets(animSteps).map((ms) => time + MATCHUP_SWAP_MS + ms),
              sounds: animSteps.map(matchupStepSound),
              next: 0,
            };
          }
          // The swap slides, or slides out and back when it makes no match.
          if (applied && state.current.swaps > before.swaps) liveCue("matchup.swap");
          else if (applied && state.current.lastInvalidTick === state.current.tick) liveCue("matchup.invalid");
          if (applied && (state.current.swaps > before.swaps ||
            state.current.lastInvalidTick === state.current.tick)) {
            swapTween.current = {
              before, a: applied.a * MATCHUP_SIZE + applied.b, b: applied.c * MATCHUP_SIZE + applied.d,
              rejected: state.current.swaps === before.swaps, startedAt: time,
            };
          }
          if (state.current.tick % MATCHUP_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(matchupCheckpoint(state.current));
          }
          ticksThisSecond += 1;
          if (matchupGame.isOver(state.current)) break;
        }
      }

      if (state.current.goals) {
        const now = state.current;
        if ((now.levels ?? 0) > goalsSeen.levels) playSound("shared.celebrate.chime", 0.7);
        // A treasure home (the chest lands and its coins tumble out), in place of the count's ding.
        if ((now.treasures ?? 0) > goalsSeen.treasures) playSlotOr("matchup.chestHome", "shared.celebrate.countDing", 0.8);
        // A treasure glints as it comes within three rows of home.
        const near = treasuresNearHome(now.cells);
        if (near.some((index) => !nearSeen.includes(index))) liveCue("matchup.chestGlint", 600);
        nearSeen = near;
        // The Strategy overhaul, stage 2: the ice's own crack (today's crackle until Joe's recording), and a goal's spark.
        if ((now.iceBroken ?? 0) > goalsSeen.ice) playSlotOr("matchup.iceCrack", "shared.celebrate.crackle2", 0.55);
        // matchupRev 13: a first hit only cracks the ice (the same crack, quieter).
        else if ((now.iceCracked ?? 0) > goalsSeen.cracked) playSlotOr("matchup.iceCrack", "shared.celebrate.crackle2", 0.35);
        if (now.six && (now.goalLeft ?? []).reduce((a, b) => a + b, 0) < goalLeftSeen) liveCue("matchup.goalSpark", 150);
        goalLeftSeen = (now.goalLeft ?? []).reduce((a, b) => a + b, 0);
        if (now.swaps > goalsSeen.swaps && (now.lastMult ?? 0) >= 3) playSound("shared.celebrate.zap", 0.45);
        goalsSeen = { levels: now.levels ?? 0, ice: now.iceBroken ?? 0, treasures: now.treasures ?? 0, swaps: now.swaps, cracked: now.iceCracked ?? 0 };
      }
      // The run's end: each goal met ticks off in turn, after the buzzer (goal revisions only).
      const over = matchupGame.isOver(state.current);
      if (over && !overSeen && state.current.goals) {
        const met = matchupGoalsMet(state.current);
        // Stage 12 F5: the ticks follow the plaque's count, which waits for the game's own last banner (Joe's rule).
        const wait = matchupShowsFinish(state.current) ? Math.max(0, finishPlaqueHoldMs("matchup") - FINISH_PLAQUE_MS) : 0;
        if (!state.current.queue16) for (let k = 0; k < met; k++) timers.push(window.setTimeout(() => liveCue("matchup.goalTick"), wait + GOAL_TICK_FROM_MS + k * GOAL_TICK_STEP_MS));
        if (matchupShowsFinish(state.current)) timers.push(window.setTimeout(() => playGameFinish("matchup"), wait));
      }
      overSeen = over;
      reportArcadeTick(state.current.tick, matchupGame.isOver(state.current));
      feedback(state.current, matchupGame.isOver(state.current));
      // The hint highlight appears after a spell without a move.
      const hint = !matchupGame.isOver(state.current) && matchupShowHint(state.current);
      if (hint && !hintShown) liveCue("matchup.hint");
      hintShown = hint;
      const chime = chimes.current;
      while (chime.next < chime.at.length && time >= chime.at[chime.next]!) {
        // Cascade pitch ladder: chain depth 1-4 rises 1.0 / 1.12 / 1.26 / 1.41.
        const depth = Math.min(chime.depth ?? chime.next + 1, MATCHUP_PITCH_RATES.length);
        // The gems shatter (Joe's file in place of the match chime once it is set), on the same cascade ladder.
        playSlotOr("matchup.shatter", "arc_gem_match", 0.8, MATCHUP_PITCH_RATES[depth - 1] ?? 1, true, true);
        const special = chime.sounds[chime.next];
        // A special layers over the match chime rather than cutting it.
        if (special && special !== "arc_gem_match") playSound(special, 0.8, 1, true);
        chime.next += 1;
      }

      const size = sizeCanvas();
      if (size) {
        const node = canvas.current;
        const ctx = node?.getContext("2d");
        if (ctx) {
          const tween = swapTween.current;
          const elapsed = tween ? time - tween.startedAt : 0;
          const swapDuration = MATCHUP_SWAP_MS * (tween?.rejected ? 2 : 1);
          const end = state.current.queue16 ? roundEndNow("matchup") : null;
          hudDraw(() => {
            if (end) {
              drawMatchupRoundEnd(ctx, state.current, size, end.outcome.result === "win", end.phase === "finish" ? roundEndProgress(end, time) : 1);
            } else if (tween && elapsed < swapDuration) {
              drawMatchupSwap(ctx, state.current, size, tween, elapsed);
            } else if (constantPlay && time < animUntil.current) {
              drawMatchupArtAnimated(ctx, state.current, size, time - animStart.current);
            } else if (constantPlay) {
              drawMatchupArt(ctx, state.current, size);
            } else if (tween && !tween.rejected && time < animUntil.current + MATCHUP_SWAP_MS) {
              drawMatchupArtAnimated(ctx, state.current, size, elapsed - MATCHUP_SWAP_MS);
            } else if (!tween && time < animUntil.current) {
              drawMatchupArtAnimated(ctx, state.current, size, time - animStart.current);
            } else {
              drawMatchupArt(ctx, state.current, size);
            }
          });
          const pick = selected.current;
          if (pick && !matchupGame.isOver(state.current) && (constantPlay || time >= animUntil.current) &&
            (!tween || elapsed >= swapDuration)) {
            drawMatchupArtSelection(ctx, size, pick.row, pick.col);
          }
          if (end) drawBoxDim(ctx, "matchup", time);
        }
      }

      if (import.meta.env.DEV && time - secondAt >= 1000) {
        const rate = (ticksThisSecond * 1000) / (time - secondAt);
        console.log(
          `[matchup] ${rate.toFixed(1)} sim ticks/s · tick ${state.current.tick}/${matchupGame.runTicks}`,
        );
        secondAt = time;
        ticksThisSecond = 0;
      }

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      if (matchupGame.isOver(state.current) && !submitted.current) {
        // Stage 12 F5 (5 Dec 2026): a six-goal run holds for the finish plaque, after the game's own last banner (Joe's
        // rule), measured once at the end (display only).
        if (endedAt.current === null) {
          endedAt.current = time;
          plaqueHold = holdRoundEnd(state.current, matchupShowsFinish(state.current) ? finishPlaqueHoldMs("matchup") : 0);
        } else if (time - endedAt.current >= Math.max(ARCADE_CRASH_FREEZE_MS, plaqueHold)) finish();
      }
    };

    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      for (const timer of timers) window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, seed]);

  const sizeCanvas = (): CanvasSize | null => {
    const node = canvas.current;
    const box = wrap.current?.getBoundingClientRect();
    if (!node || !box || box.width < 1 || box.height < 1) return null;
    // Capped at 2: a 3× buffer on a tall phone starves the sim loop.
    const ratio = arcadeCanvasRatio();
    const width = Math.round(box.width);
    const height = Math.round(box.height);
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
      node.style.width = `${width}px`;
      node.style.height = `${height}px`;
    }
    const ctx = node.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height };
  };

  const cellFrom = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // matchupRev 12 draws its board zoomed (3 Nov 2026 polish, display only): the tap goes back through the same zoom,
    // so it picks the cell whose gem is drawn under the finger.
    return matchupCellAtShown(
      { width: box.width, height: box.height },
      event.clientX - box.left,
      event.clientY - box.top,
      MATCHUP_ROWS,
      MATCHUP_WORLD_H,
      six,
    );
  };

  /** Ignored while the animation plays (original rounds), so nothing is recorded out of step. */
  const busy = () =>
    locked ||
    submitted.current ||
    matchupGame.isOver(state.current) ||
    (waitPlay ? matchupBusy(state.current) || pending.current.length > 0 : !constantPlay && performance.now() < animUntil.current);

  /** Nothing more is played: the round is locked, sent or over (or, in rounds before the wait, the board is animating). */
  const closed = () => (waitPlay ? locked || submitted.current || matchupGame.isOver(state.current) : busy());

  const trySwap = (a: { row: number; col: number }, b: { row: number; col: number }) => {
    if (Math.abs(a.row - b.row) + Math.abs(a.col - b.col) !== 1) return false;
    const swap = { t: 0, k: 3, a: a.row, b: a.col, c: b.row, d: b.col };
    // A swipe made while gems fall waits for the board (2 Jan 2027: it was thrown away); the newest one is the one kept.
    if (!waitPlay || !busy()) pending.current.push(swap);
    else if (!pending.current.length && matchupCellsRest(state.current, [a.row * MATCHUP_SIZE + a.col, b.row * MATCHUP_SIZE + b.col])) kept.current = swap;
    return true;
  };

  // Desktop keys: the arrows (WASD) move a cursor over the gems; Space or Enter picks the gem under it (a tap),
  // and an arrow with a gem picked swaps it that way (a tap on the neighbour). Esc drops the pick.
  const cursor = useGridCursor(MATCHUP_ROWS, MATCHUP_SIZE, { row: Math.floor(MATCHUP_ROWS / 2), col: Math.floor(MATCHUP_SIZE / 2) });
  useGameKeys((kind, key, event) => {
    if (key === "Escape") {
      if (kind === "down") selected.current = null;
      return true;
    }
    if (key === " " || key === "Enter") {
      if (kind === "down" && !event.repeat && !closed()) {
        const at = cursor.show();
        const pick = selected.current;
        if (pick && pick.row === at.row && pick.col === at.col) selected.current = null;
        else if (pick && trySwap(pick, at)) selected.current = null;
        else {
          selected.current = at;
          liveCue("matchup.select");
        }
      }
      return true;
    }
    const dir = directionOf(key);
    if (!dir) return false;
    if (kind !== "down") return true;
    const pick = selected.current;
    if (pick && cursor.cell && pick.row === cursor.cell.row && pick.col === cursor.cell.col) {
      if (closed()) return true;
      const to = { row: pick.row + (dir === "up" ? -1 : dir === "down" ? 1 : 0), col: pick.col + (dir === "left" ? -1 : dir === "right" ? 1 : 0) };
      if (to.row >= 0 && to.row < MATCHUP_ROWS && to.col >= 0 && to.col < MATCHUP_SIZE && trySwap(pick, to)) selected.current = null;
      return true;
    }
    cursor.move(dir);
    return true;
  });

  if (!data) return null;

  return (
    <ArcadeArenaSlot width={MATCHUP_WORLD_W} height={six ? 760 : MATCHUP_WORLD_H} scene={cut ? matchupCutFill : matchupFill} ambient={cut && ended ? BOX_DUSK : undefined} playCentre={!fills} sceneUnderHeader>
      <div ref={wrap} data-fill-slot={fills ? "" : undefined} data-small-callout={cut ? GEM_CALLOUT_AT : undefined} data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden rounded-xl">
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: MATCHUP_BG }}
          aria-label={gameDisplayName("matchup")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (closed()) return;
            const cell = cellFrom(event);
            if (!cell) return;
            const pick = selected.current;
            if (pick && trySwap(pick, cell)) {
              selected.current = null;
              return;
            }
            if (!pick || pick.row !== cell.row || pick.col !== cell.col) liveCue("matchup.select");
            selected.current = cell;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const pick = selected.current;
            if (!pick || closed()) return;
            let cell = cellFrom(event);
            if (!cell) return;
            // A quick swipe can pass the next gem between two readings: it still means the one beside it, that way.
            const [down, across] = [cell.row - pick.row, cell.col - pick.col];
            if (Math.abs(down) + Math.abs(across) > 1 && Math.abs(down) !== Math.abs(across) && event.currentTarget.hasPointerCapture(event.pointerId))
              cell = Math.abs(down) > Math.abs(across) ? { row: pick.row + Math.sign(down), col: pick.col } : { row: pick.row, col: pick.col + Math.sign(across) };
            if (trySwap(pick, cell)) selected.current = null;
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
          onPointerCancel={() => {
            selected.current = null;
          }}
        />
        <KeyCursor
          rect={cursor.cell ? (() => {
            const {row,col}=cursor.cell;
            if (six && wrap.current) {
              const size=wrap.current.getBoundingClientRect(),g=gemLayout(size,MATCHUP_ROWS);
              const sx=MATCHUP_WORLD_W/size.width,sy=MATCHUP_WORLD_H/size.height;
              return { x:(g.x+col*g.w)*sx,y:(g.y+row*g.h)*sy,w:g.w*sx,h:g.h*sy };
            }
            return {x:MATCHUP_BOARD_X+col*MATCHUP_CELL_PX,y:MATCHUP_BOARD_Y+row*MATCHUP_CELL_PX,w:MATCHUP_CELL_PX,h:MATCHUP_CELL_PX};
          })() : null}
          worldW={MATCHUP_WORLD_W}
          worldH={MATCHUP_WORLD_H}
        />
      </div>
    </ArcadeArenaSlot>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "matchup") return null;
  const result = replayMatchupRun(puzzle.seed, myAnswer ?? "", puzzle.matchupRev, puzzleLevel(puzzle));
  const sent = decodeMatchupRun(myAnswer ?? "").events.length;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <svg viewBox="0 0 150 30" className="h-auto w-full max-w-[180px] shrink-0" aria-hidden="true">
        {MATCHUP_COLOURS.map((colour, index) => (
          <circle key={colour} cx={15 + index * 24} cy={15} r={9} fill={colour} />
        ))}
      </svg>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.state.queue16 ? `${(result.state.gemsCleared ?? 0).toLocaleString("en-GB")} gems cleared` : `${result.raw.toLocaleString("en-GB")} match points`}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {result.swaps} swap{result.swaps === 1 ? "" : "s"} · best line {result.bestLine || "-"}
        {result.reshuffles > 0 ? ` · ${result.reshuffles} reshuffled` : ""}
      </p>
      {result.state.queue16 ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {matchupGoalsMet(result.state)} goals +{matchupStdParts(result.state).goals} · {result.state.treasures ?? 0} chests +{matchupStdParts(result.state).treasure} · {(result.state.gemsCleared ?? 0).toLocaleString("en-GB")} gems +{matchupStdParts(result.state).core} · {result.state.refills ?? 0} refills +{matchupStdParts(result.state).refills ?? 0}
        </p>
      ) : result.state.std ? (
        // matchupRev 11: the parts, each with its points (they add up to the score).
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {(result.state.gemsCleared ?? 0).toLocaleString("en-GB")} gems +{matchupStdParts(result.state).core} · {result.state.treasures ?? 0} treasure +{matchupStdParts(result.state).treasure} · {matchupGoalsMet(result.state)} goals +{matchupStdParts(result.state).goals} · {result.state.iceBroken ?? 0} ice +{matchupStdParts(result.state).ice} · {result.state.bigLines ?? 0} big lines +{matchupStdParts(result.state).big}
        </p>
      ) : result.state.goals ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.state.levels ?? 0} goal{result.state.levels === 1 ? "" : "s"} · {result.state.iceBroken ?? 0} ice · {result.state.treasures ?? 0} treasure · cascades +{result.state.cascadeExtra ?? 0}
        </p>
      ) : null}
      {result.jackpots > 0 && (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.jackpots} jackpot gem{result.jackpots === 1 ? "" : "s"}
        </p>
      )}
      {sent > result.swaps && (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {sent} swaps tried
        </p>
      )}
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const matchupPuzzle: PuzzleDefinition = {
  key: "matchup",
  name: gameDisplayName("matchup"),
  category: "arcade",
  // matchupRev 10's 90 s run (older rounds run 60 s and end there; their clock shows the extra 30 s unused, as Tempo's).
  timeLimitMs: (MATCHUP_V10_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "matchup", seed: 1 }) satisfies MatchupPuzzleData,
  check: () => false,
  revealHeading: "Your board",
  roundEnd: arcadeRoundEnd<MatchupState>({
    // The page names no win, so 150 or more is one (Joe, 24 Dec 2026). An older deal keeps the end it always had.
    outcome: (state) => (state.queue16 ? scoreOutcome(matchupGameFor(MATCHUP_REV_LEVELS).score(state)) : null),
    finishMs: MATCHUP_FINISH_MS,
    Box: MatchupBox,
    boxParts: MATCHUP_BOX_PARTS,
    line: chestLine,
  }),
  IntroExample,
  Stage,
  Reveal,
};

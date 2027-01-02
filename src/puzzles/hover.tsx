import { sceneFoot } from "@/lib/arcade/gallery.renderer";
import { hoverFoot } from "@/lib/arcade/hover.renderer";
import { useGameKeys } from "@/lib/desktop";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import { useLiveGhostPublisher } from "@/lib/live/useLiveGhostPublisher";
import { puzzleLevel } from "@/lib/levels/levels";
import { RETRO_PAYOFF_MS, retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordTap, tapAt } from "@/lib/arcade/engine";
import { auditTapAt } from "@/lib/arcade/auditInput";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState, useMemo } from "react";

import {
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  hoverGameFor,
  hoverCheckpoint,
  hoverFeatureTotals,
  HOVER_CHECKPOINT_INTERVAL,
  HOVER_REV_ZOOM,
  HOVER_REV_PROGRESSIVE,
  hoverWorldHFor,
  HOVER_RUN_TICKS,
  type HoverState,
  HOVER_WORLD_W,
} from "@/lib/arcade/hover";
import { encodeHoverRun, replayHoverRun } from "@/lib/duel/hover";
import { HOVER_CRASH_FREEZE_MS, HOVER_RACE_TIME_MS, type HoverPuzzleData } from "@/lib/duel/types";
import { hoverArtGame, hoverNightFill, hoverSkyIndex } from "@/lib/arcade/hover.renderer";
import { hoverSounds } from "@/lib/fx/gameSounds";
import { playSound } from "@/lib/sound";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { HOVER_REV_RACE } from "@/lib/arcade/hoverRace";
import { replayHoverRaceRun } from "@/lib/duel/hoverRace";
import { HOVER_REV_LEVELS, isHoverSkimRev } from "@/lib/arcade/hoverSkim";
import { replayHoverSkimRun } from "@/lib/duel/hoverSkim";
import { hoverRoundEnd, HoverRaceStage } from "./hoverRace";
import { HoverSkimIntroExample, HoverSkimStage } from "./hoverSkim";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** hoverRev 17 (31 Dec 2026, the skimming race) plays on its own stage, hoverSkim.tsx, and 16 (22 Dec 2026, the flight race) on hoverRace.tsx; the older stamps on the one below. */
function Stage(props: PuzzleStageProps) {
  const data = props.puzzle.type === "hover" ? props.puzzle : null;
  if (data && isHoverSkimRev(data.hoverRev)) return <HoverSkimStage data={data} stage={props} />;
  if (data?.hoverRev === HOVER_REV_RACE) return <HoverRaceStage data={data} stage={props} />;
  return <HoverStage {...props} />;
}

function HoverStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: HoverPuzzleData | null = puzzle.type === "hover" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // One game object per stamp and level (stage 3 of the Retro overhaul: a level wraps init).
  const level = puzzleLevel(data);
  const hoverGame = useMemo(() => hoverGameFor(data?.hoverRev, level), [data?.hoverRev, level]);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const foot = useMemo(() => sceneFoot(hoverFoot), []);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<HoverState>(hoverGame.init(seed));
  // Stage 3 PR 4: this run as the other players' ghost, while a room's live feed asks (display only).
  useLiveGhostPublisher(() => (state.current ? COURSE_GHOSTS.hover.read(state.current) : null));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => hoverGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, taps: inputs.current }));
  const inputs = useRef<number[]>([]);
  const checkpoints = useRef<ReturnType<typeof hoverCheckpoint>[]>([]);
  const pending = useRef(0);
  const submitted = useRef(false);
  const crashedAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);
  // Stage 12 N1: the sky's gate colour, so the fill round the course repaints only when the nebula changes (every 7 gates).
  const [skyIdx, setSkyIdx] = useState(0);
  const skyRef = useRef(0);

  // Callbacks and the lock live in refs so the loop is never torn down and
  // restarted mid-run: a restart used to reset the accumulator and drop the
  // elapsed time with it, which is how the sim fell behind the wall clock.
  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: Space, ↑ or W flaps (a tap).
  useGameKeys((kind, key, event) => {
    if (![" ", "ArrowUp", "w"].includes(key)) return false;
    if (kind === "down" && !event.repeat && !lockedRef.current && !submitted.current && !hoverGame.isOver(state.current)) pending.current += 1;
    return true;
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("hover", state.current, hoverGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeHoverRun({
      seed,
      claimedScore: hoverGame.score(state.current),
      inputs: inputs.current,
      // The tick the sim actually reached: the server ends the run here.
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  // One run per seed: a room update mid-round must not restart the sim.
  useEffect(() => {
    state.current = hoverGame.init(seed);
    inputs.current = [];
    checkpoints.current = [];
    pending.current = 0;
    submitted.current = false;
    crashedAt.current = null;
    skyRef.current = 0;
    setSkyIdx(0);
    forceRedraw((n) => n + 1);
  }, [seed]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({ game: "hover" });
    const sounds = hoverSounds();
    // Dev-only tick-rate probe.
    let secondAt = last;
    let ticksThisSecond = 0;

    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      submitRef.current(encode());
    };

    // Stage 12 (Joe's rule, 5 Dec 2026): the hold covers the payoff after the game's own last moment, measured at the end.
    let endHold = RETRO_PAYOFF_MS;
    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;

      if (!hoverGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        // Capped per frame, but the time above the cap stays in the accumulator
        // and is spent on the following frames.
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // A tap between ticks applies on the next tick, logged as that sim
          // tick — never a wall-clock reading.
          // The dev audit's bot log (auditInput.ts; never in a production build) taps like a player.
          if (auditTapAt(state.current.tick + 1)) pending.current = Math.max(pending.current, 1);
          const tapped = pending.current > 0;
          if (tapped) pending.current -= 1;
          if (tapped) recordTap(inputs.current, state.current.tick + 1);
          // Played at the applied tap itself; a retrigger cuts the previous instance.
          if (tapped && !lockedRef.current) playSound("arc_hover_tap", 0.7);
          state.current = hoverGame.step(
            state.current,
            tapAt(inputs.current, state.current.tick + 1),
          );
          if (state.current.tick % HOVER_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(hoverCheckpoint(state.current));
          }
          ticksThisSecond += 1;
          if (hoverGame.isOver(state.current)) break;
        }
      }

      const sky = hoverSkyIndex(state.current);
      if (sky !== skyRef.current) {
        skyRef.current = sky;
        setSkyIdx(sky);
      }
      reportArcadeTick(state.current.tick, hoverGame.isOver(state.current));
      feedback(state.current, hoverGame.isOver(state.current));
      sounds.frame(state.current, !hoverGame.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvasContext();
      if (size && context) hudDraw(() => hoverArtGame.draw(context, state.current, size));
      if (size && state.current.discR) foot.draw(state.current, size);

      frameTiming.rendered();

      if (import.meta.env.DEV && time - secondAt >= 1000) {
        const rate = (ticksThisSecond * 1000) / (time - secondAt);
        console.log(
          `[hover] ${rate.toFixed(1)} sim ticks/s · tick ${state.current.tick}/${HOVER_RUN_TICKS}`,
        );
        secondAt = time;
        ticksThisSecond = 0;
      }

      // Keep a draft on the server side twice a second, so a phase timeout
      // submits the taps and the tick reached so far.
      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      if (hoverGame.isOver(state.current) && !submitted.current) {
        if (state.current.crashed) {
          // Stage 12 F4: a crash's answer is fixed now (sent as the draft at once) and submitted once the crash beat and
          // the RUN BANKED marquee have played (RETRO_PAYOFF_MS; display only).
          if (crashedAt.current === null) {
            crashedAt.current = time;
            endHold = holdRoundEnd(state.current, retroFinishHoldMs("hover"));
            draftRef.current?.(encode());
          } else if (time - crashedAt.current >= Math.max(HOVER_CRASH_FREEZE_MS, endHold)) {
            finish();
          }
        } else {
          // The sim reached the end of the run: the answer is fixed now (sent as the draft at once), and submitted once
          // the fly-off has played (stage 3 of the Retro overhaul, RETRO_PAYOFF_MS; display only).
          if (crashedAt.current === null) {
            crashedAt.current = time;
            endHold = holdRoundEnd(state.current, retroFinishHoldMs("hover"));
            draftRef.current?.(encode());
          } else if (time - crashedAt.current >= endHold) {
            finish();
          }
        }
      }
      frameTiming.end();
    };

    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      sounds.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, seed]);

  const canvasContext = () => canvas.current?.getContext("2d") ?? null;

  const sizeCanvas = (): CanvasSize | null => {
    const node = canvas.current;
    const box = wrap.current?.getBoundingClientRect();
    if (!node || !box || box.width < 1 || box.height < 1) return null;
    // Capped at 2: a 3× buffer on a tall phone is over two million pixels a
    // frame and starves the sim loop.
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

  if (!data) return null;

  return (
    <ArcadeArenaSlot width={HOVER_WORLD_W} height={hoverWorldHFor(data.hoverRev)} scene={(ctx, view) => {
        hoverNightFill(hoverWorldHFor(data.hoverRev), skyIdx)(ctx, view);
        foot.attach(ctx, view);
      }} sceneKey={skyIdx}>
      <div ref={wrap} data-retro-view={data.hoverRev === HOVER_REV_ZOOM || data.hoverRev === HOVER_REV_PROGRESSIVE ? "hover" : undefined} data-game-arena="canvas" className="min-h-0 w-full flex-1 overflow-hidden rounded-xl">
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: "#000000" }}
          aria-label={gameDisplayName("hover")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || hoverGame.isOver(state.current)) return;
            pending.current += 1;
          }}
        />
      </div>
    </ArcadeArenaSlot>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "hover") return null;
  if (puzzle.hoverRev === HOVER_REV_RACE || isHoverSkimRev(puzzle.hoverRev)) {
    const level = puzzleLevel(puzzle);
    const r = isHoverSkimRev(puzzle.hoverRev) ? replayHoverSkimRun(puzzle.seed, myAnswer ?? "", level, puzzle.raceBest, undefined, puzzle.hoverRev) : replayHoverRaceRun(puzzle.seed, myAnswer ?? "", level);
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
        <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
          {r.finished ? `Finished in ${r.raceSeconds.toFixed(1)} s` : `${r.flown}% of the course flown`}
        </p>
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">Same course for everyone</p>
      </div>
    );
  }
  const result = replayHoverRun(puzzle.seed, myAnswer ?? "", puzzle.hoverRev, puzzleLevel(puzzle));

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.gates} / {result.totalGates} barriers ·{" "}
        {result.survived ? "Survived" : `Crashed at ${result.endedSeconds.toFixed(1)}s`}
      </p>
      {result.totalStars > 0 && (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.stars} / {result.totalStars} gold stars
        </p>
      )}
      {result.state.xp ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.state.tight ?? 0} / {hoverFeatureTotals(result.state).tight} tight gates · {result.state.chainsDone ?? 0} / {hoverFeatureTotals(result.state).chains} star chains
        </p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        Same course for everyone
      </p>
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const hoverPuzzle: PuzzleDefinition = {
  key: "hover",
  name: gameDisplayName("hover"),
  category: "arcade",
  // The races' clock; older rounds keep their 63 s (puzzleTimeLimitMs in catalogue.ts).
  timeLimitMs: HOVER_RACE_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "hover", seed: 1, hoverRev: HOVER_REV_LEVELS, timeLimitMs: HOVER_RACE_TIME_MS }) satisfies HoverPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample: HoverSkimIntroExample,
  Stage,
  Reveal,
  roundEnd: hoverRoundEnd,
};

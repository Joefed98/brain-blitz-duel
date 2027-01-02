import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ACTION_HOLD } from "@/lib/arcade/action.renderer";
import { useGameKeys } from "@/lib/desktop";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordTap, tapAt } from "@/lib/arcade/engine";
import { auditTapAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import { SKYLINE_LOSS_MS, SKYLINE_WIN_MS, skylineFinishMs, skylineOutcome } from "@/lib/arcade/skyline15End.renderer";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { SkylineBox } from "./boxes/skylineBox";

import {
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  skylineCheckpoint,
  skylineGameFor,
  SKYLINE_CHECKPOINT_INTERVAL,
  SKYLINE_REV_LIVES,
  SKY15,
  SKYLINE_REV_PAIRS,
  skylineWorldHFor,
  SKYLINE_RUN_TICKS,
  type SkylineState,
  SKYLINE_WORLD_W,
} from "@/lib/arcade/skyline";
import { SKYLINE_REV_THROW } from "@/lib/arcade/skylineThrow";
import { encodeSkylineRun } from "@/lib/duel/skyline";
import { skylineRunSummary } from "@/lib/duel/skylineSummary";
import { puzzleLevel } from "@/lib/levels/levels";
import { ARCADE_CRASH_FREEZE_MS, type SkylinePuzzleData } from "@/lib/duel/types";
import { drawSkylineArt, drawSkylineRunPicture, SKYLINE_ART_BG, SKYLINE_END_HOLD_MS, SKYLINE_RUN_COLOURS, SKYLINE_NIGHT_STEPS, skylineNightStep, skylineSceneFill } from "@/lib/arcade/skyline.renderer";
import { skylineSounds } from "@/lib/fx/gameSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/**
 * The intro still (the Action overhaul, 15 Nov 2026): the dealt stamp's own art, a fixed seed's tower a few floors up
 * at dusk, tipping under an overhang with the floor that will settle it on the hook. Display only: the sim runs here only for the picture.
 */
const STILL = { seed: 41195448, tick: 430, taps: [32, 65, 93, 121, 158, 200, 237] };
const stillState = (): SkylineState => {
  const g = skylineGameFor(SKYLINE_REV_THROW);
  let s = g.init(STILL.seed);
  while (s.tick < STILL.tick) s = g.step(s, STILL.taps.includes(s.tick + 1));
  return s;
};

function IntroExample() {
  const still = useMemo(stillState, []);
  return (
    <ActionStill
      game="skyline"
      width={390}
      height={792}
      draw={(ctx, size) => drawSkylineArt(ctx, still, size)}
      caption="Tap to let the floor go. Hang one over, then hang the next the other way to balance the tower."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: SkylinePuzzleData | null = puzzle.type === "skyline" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // Levels (15 Nov 2026): the stored puzzle's level picks the level's slide, tolerance, wind and lives (Normal: none).
  const skylineGame = skylineGameFor(data?.skylineRev, puzzleLevel(data));

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<SkylineState>(skylineGame.init(seed));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => skylineGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, taps: inputs.current }));
  const inputs = useRef<number[]>([]);
  const checkpoints = useRef<ReturnType<typeof skylineCheckpoint>[]>([]);
  const pending = useRef(0);
  const submitted = useRef(false);
  const missedAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);
  // skylineRev 15's signed look (December 2026) is drawn from pictures.
  const signed = (data?.skylineRev ?? 0) >= SKYLINE_REV_PAIRS;
  useEffect(() => {
    if (signed) preloadActionArt("skyline");
  }, [signed]);
  // Edge to edge: the night step the screen's fill is painted at (it changes a few times a round).
  const nightRef = useRef(0);
  const [nightKey, setNightKey] = useState(0);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: Space, ↓ or S drops the block (a tap).
  useGameKeys((kind, key, event) => {
    if (![" ", "ArrowDown", "s"].includes(key)) return false;
    if (kind === "down" && !event.repeat && !lockedRef.current && !submitted.current && !skylineGame.isOver(state.current)) pending.current += 1;
    return true;
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("skyline", state.current, skylineGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeSkylineRun({
      seed,
      claimedScore: skylineGame.score(state.current),
      inputs: inputs.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = skylineGame.init(seed);
    inputs.current = [];
    checkpoints.current = [];
    pending.current = 0;
    submitted.current = false;
    missedAt.current = null;
    forceRedraw((n) => n + 1);
  }, [seed, skylineGame]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({ game: "skyline" });
    const sounds = skylineSounds();
    let secondAt = last;
    let ticksThisSecond = 0;

    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      submitRef.current(encode());
    };

    let plaqueHold = 0;
    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as SkylineState;
        inputs.current = [];
        submitted.current = false;
      }

      if (!skylineGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // The dev audit's bot log (auditInput.ts; never in a production build) taps like a player.
          if (auditTapAt(state.current.tick + 1)) pending.current = Math.max(pending.current, 1);
          const tapped = pending.current > 0;
          if (tapped) {
            pending.current -= 1;
            recordTap(inputs.current, state.current.tick + 1);
          }
          state.current = skylineGame.step(
            state.current,
            tapAt(inputs.current, state.current.tick + 1),
          );
          if (state.current.tick % SKYLINE_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(skylineCheckpoint(state.current));
          }
          ticksThisSecond += 1;
          if (skylineGame.isOver(state.current)) break;
        }
      }

      // Edge to edge: the screen's fill follows the night's step (repainted only when the step changes).
      const step = Math.round(skylineNightStep(state.current.placed) * SKYLINE_NIGHT_STEPS);
      if (step !== nightRef.current) {
        nightRef.current = step;
        setNightKey(step);
      }

      reportArcadeTick(state.current.tick, skylineGame.isOver(state.current));
      feedback(state.current, skylineGame.isOver(state.current));
      sounds.frame(state.current, !skylineGame.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context) hudDraw(() => drawSkylineArt(context, state.current, size));

      frameTiming.rendered();

      if (import.meta.env.DEV && time - secondAt >= 1000) {
        const rate = (ticksThisSecond * 1000) / (time - secondAt);
        console.log(
          `[skyline] ${rate.toFixed(1)} sim ticks/s · tick ${state.current.tick}/${SKYLINE_RUN_TICKS}`,
        );
        secondAt = time;
        ticksThisSecond = 0;
      }

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      // Stage 2 (15 Nov 2026): the end's pull-back and floor count are held SKYLINE_END_HOLD_MS before the submit (the
      // drafts already carry the finished run, so a reveal that arrives first submits the same answer).
      if (skylineGame.isOver(state.current) && !submitted.current) {
        // Stage 12 F5: the plaque waits for the game's own last banner (Joe's rule), so the hold is measured once, at the end.
        if (missedAt.current === null) {
          missedAt.current = time;
          plaqueHold = holdRoundEnd(state.current, Math.max(SKYLINE_END_HOLD_MS, signed ? skylineFinishMs(state.current) : (data?.skylineRev ?? 0) >= 14 ? ACTION_HOLD : 0, finishPlaqueHoldMs("skyline")));
        } else if (time - missedAt.current >= Math.max(SKYLINE_END_HOLD_MS, state.current.missed ? ARCADE_CRASH_FREEZE_MS : 0, plaqueHold)) finish();
      }
      frameTiming.end();
    };

    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      sounds.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, seed, skylineGame]);

  const sizeCanvas = (): CanvasSize | null => {
    const node = canvas.current;
    const box = wrap.current?.getBoundingClientRect();
    if (!node || !box || box.width < 1 || box.height < 1) return null;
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
    <ArcadeArenaSlot width={SKYLINE_WORLD_W} height={skylineWorldHFor(data.skylineRev)} scene={skylineSceneFill(nightKey / SKYLINE_NIGHT_STEPS)} sceneKey={nightKey}>
      <div ref={wrap} data-fill-slot={(data.skylineRev ?? 0) >= 14 ? "" : undefined} data-game-arena="canvas" className="min-h-0 w-full flex-1 overflow-hidden rounded-xl">
        {(data.skylineRev ?? 0) >= 14 && <ActionEdge />}
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: SKYLINE_ART_BG }}
          aria-label={gameDisplayName("skyline")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || skylineGame.isOver(state.current)) return;
            pending.current += 1;
          }}
        />
      </div>
    </ArcadeArenaSlot>
  );
}

/** The run picture's canvas height (CSS px): room for 70 floors at 3 px and a sparse tower at 14 px a floor. */
const SKYLINE_PICTURE_H = 310;

/** One big number with its short label. */
function RunStat({ value, label, name }: { value: number; label: string; name: string }) {
  return (
    <div data-skyline-stat={name} className="flex min-w-0 flex-1 flex-col items-center">
      <span className="text-4xl font-extrabold leading-none tabular-nums text-foreground">{value}</span>
      <span className="mt-1 text-sm font-semibold text-muted-foreground">{label}</span>
    </div>
  );
}

/** A legend entry: the floor colour's swatch, a short plain label and its count. */
function LegendChip({ colour, label, count, name, ring = false }: { colour: string; label: string; count: number; name: string; ring?: boolean }) {
  return (
    <span data-skyline-legend={name} className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
      <span aria-hidden="true" className="inline-block h-3 w-4 rounded-sm" style={ring ? { border: `2px solid ${colour}` } : { background: colour }} />
      <span className="whitespace-nowrap">
        {label} <span className="tabular-nums">{count}</span>
      </span>
    </span>
  );
}

/**
 * The answer reveal's picture of the run (the Action overhaul, stage 2, 15 Nov 2026; display only): the stored log
 * replayed through the real sim (skylineRunSummary), drawn as the tower as built (drawSkylineRunPicture), with the three
 * numbers that explain the score big above it and a legend under it. Never a grade: the score is the stored one.
 */
function RunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const summary = useMemo(
    () => (puzzle.type === "skyline" ? skylineRunSummary(puzzle.seed, myAnswer, puzzle.skylineRev, puzzleLevel(puzzle)) : null),
    [puzzle, myAnswer],
  );
  // skylineRev 15 (22 Dec 2026): no streak or gold; the numbers are the floors, the perfect drops and the pairs.
  const paired = (puzzle.type === "skyline" ? (puzzle.skylineRev ?? 0) : 0) >= SKYLINE_REV_PAIRS;
  // skylineRev 16 (1 Jan 2027): the floors, the pairs balanced and the level floors.
  const thrown = summary?.thrown ?? null;
  useEffect(() => {
    const node = canvas.current;
    const box = wrap.current?.getBoundingClientRect();
    if (!node || !summary) return;
    const width = Math.max(200, Math.round(box?.width || 320));
    const ratio = arcadeCanvasRatio();
    node.width = Math.round(width * ratio);
    node.height = Math.round(SKYLINE_PICTURE_H * ratio);
    node.style.width = `${width}px`;
    node.style.height = `${SKYLINE_PICTURE_H}px`;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawSkylineRunPicture(ctx, { ...summary, paired }, { width, height: SKYLINE_PICTURE_H });
  }, [summary, paired]);
  if (!summary) return null;
  const trims = summary.floors.filter((f) => f.kind === "trim").length;
  const wides = summary.floors.filter((f) => f.kind === "wide").length;
  const golds = summary.floors.filter((f) => f.kind === "gold").length;
  const perfects = summary.floors.filter((f) => f.kind === "perfect").length;
  return (
    <div data-skyline-run-picture className="flex w-full shrink-0 flex-col items-center gap-3">
      <div className="flex w-full items-start justify-center gap-2">
        <RunStat name="floors" value={summary.placed} label={!thrown && paired ? `Of ${SKY15.floors} floors` : summary.placed === 1 ? "Floor" : "Floors"} />
        {thrown ? <RunStat name="pairs" value={thrown.pairs} label={thrown.pairs === 1 ? "Pair balanced" : "Pairs balanced"} /> : null}
        <RunStat name="perfects" value={summary.perfects} label={thrown ? (summary.perfects === 1 ? "Level floor" : "Level floors") : summary.perfects === 1 ? "Perfect drop" : "Perfect drops"} />
        {thrown ? null : paired ? <RunStat name="flush" value={summary.flush} label={summary.flush === 1 ? "Flush narrow floor" : "Flush narrow floors"} /> : <RunStat name="streak" value={summary.bestStreak} label="Best streak" />}
      </div>
      <div ref={wrap} className="w-full">
        <canvas
          ref={canvas}
          role="img"
          data-skyline-tower
          className="block w-full"
          style={{ height: SKYLINE_PICTURE_H }}
          aria-label={`Your tower: ${summary.placed} floors, ${summary.perfects} ${thrown ? "level" : "perfect"}, ${summary.livesLost} ${summary.livesLost === 1 ? "life" : "lives"} lost`}
        />
      </div>
      <div className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        <LegendChip name="perfect" colour={SKYLINE_RUN_COLOURS.perfect} label={thrown ? "Level" : "Perfect"} count={perfects} />
        <LegendChip name="trim" colour={SKYLINE_RUN_COLOURS.trim} label={thrown ? "Others" : "Trimmed"} count={trims} />
        {wides > 0 ? <LegendChip name="wide" colour={SKYLINE_RUN_COLOURS.wide} label={thrown ? "Setback" : "Wide block"} count={wides} /> : null}
        {golds > 0 ? <LegendChip name="gold" colour={SKYLINE_RUN_COLOURS.gold} label="Gold block" count={golds} /> : null}
        {summary.livesLost > 0 ? <LegendChip name="lost" colour={SKYLINE_RUN_COLOURS.lost} label={thrown ? "Missed" : "Life lost"} count={summary.livesLost} ring /> : null}
      </div>
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "skyline" || !myAnswer) return null;
  return <RunPicture puzzle={puzzle} myAnswer={myAnswer} />;
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const skylinePuzzle: PuzzleDefinition = {
  key: "skyline",
  name: gameDisplayName("skyline"),
  category: "arcade",
  timeLimitMs: (SKYLINE_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "skyline", seed: 1, skylineRev: SKYLINE_REV_LIVES }) satisfies SkylinePuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  RunPicture,
  roundEnd: arcadeRoundEnd<SkylineState>({
    // An older deal ends as it did.
    outcome: (s) => (s.pairs || s.thr ? skylineOutcome(s) : null),
    finishMs: { win: SKYLINE_WIN_MS, loss: SKYLINE_LOSS_MS },
    Box: SkylineBox,
  }),
};

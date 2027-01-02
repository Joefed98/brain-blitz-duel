import { RETRO_PAYOFF_MS, retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { useGameKeys, directionOf } from "@/lib/desktop";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import { useLiveGhostPublisher } from "@/lib/live/useLiveGhostPublisher";
import { puzzleLevel } from "@/lib/levels/levels";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { crossSounds } from "@/lib/fx/gameSounds";
import { crossArenaScene, crossArtGameFor, drawCrossArt } from "@/lib/arcade/cross.renderer";
import { crossOutcome, CROSS_FINISH_MS } from "@/lib/arcade/crossDocks.renderer";
import { signedEndHoldMs } from "@/lib/arcade/signedEnd.renderer";
import { spacewalkSides } from "@/lib/arcade/signedSides.renderer";
import { CrossBox } from "@/components/roundEnd/retro/CrossBox";
import { crossBoxLine } from "@/components/roundEnd/retro/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { crossLine } from "@/lib/duel/crossLine";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordInput, inputAt } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState, useMemo } from "react";

import {
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type ArcadeInputEvent,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  crossCheckpoint,
  crossGameFor,
  crossPaused,
  CROSS_BG,
  CROSS_BLOCK,
  CROSS_CHECKPOINT_INTERVAL,
  CROSS_GOAL,
  CROSS_INPUT_MOVE,
  CROSS_PLAYER,
  CROSS_RUN_TICKS,
  CROSS_SWIPE_PX,
  type CrossState,
  crossWorldHFor,
  isCrossCargoRev,
  isCrossDockRev,
  CROSS_WORLD_W,
} from "@/lib/arcade/cross";
import { CROSS_REV_DEALT, crossTakes } from "@/lib/arcade/crossCargo";
import { decodeCrossRun, encodeCrossRun, replayCrossRun } from "@/lib/duel/cross";
import { ARCADE_CRASH_FREEZE_MS, type CrossPuzzleData } from "@/lib/duel/types";
import { playWrong } from "@/lib/sound";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** The intro still (3 Nov 2026): the dealt revision's own art at a fixed seed's first crossing, no placeholder panel. */
function IntroExample() {
  return (
    <ArtStill
      game={crossArtGameFor(CROSS_REV_DEALT)}
      worldW={CROSS_WORLD_W}
      worldH={crossWorldHFor(CROSS_REV_DEALT)}
      ticks={60}
      input={null}
      caption="Take a ship’s cargo to its bay while the bay is open."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: CrossPuzzleData | null = puzzle.type === "cross" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // One game object per stamp and level (stage 3 of the Retro overhaul: a level wraps init; a new object each render
  // would restart the run).
  const crossGame = useMemo(() => crossGameFor(data?.crossRev, puzzleLevel(data)), [data?.crossRev, puzzleLevel(data)]);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  // Lazily initialised: init proves every crossing's traffic, far too slow to run on every render.
  const state = useRef<CrossState>(null as unknown as CrossState);
  // Stage 3 PR 4: this run as the other players' ghost, while a room's live feed asks (display only).
  useLiveGhostPublisher(() => (state.current ? COURSE_GHOSTS.cross.read(state.current) : null));
  if (!state.current) state.current = crossGame.init(seed);
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => crossGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof crossCheckpoint>[]>([]);
  const pending = useRef<number[]>([]);
  /** Where the finger went down, so a swipe direction can be read off. */
  const from = useRef<{ x: number; y: number; id: number } | null>(null);
  const submitted = useRef(false);
  const deadAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: the arrows (WASD) step the four swipe directions; one made on the kerb is kept or lost as a swipe is.
  useGameKeys((kind, key, event) => {
    const open = () => !lockedRef.current && !submitted.current && !crossGame.isOver(state.current);
    const dir = directionOf(key);
    if (!dir) return false;
    if (kind === "down" && !event.repeat && open() && crossTakes(state.current)) pending.current.push(dir === "up" ? 0 : dir === "down" ? 1 : dir === "left" ? 2 : 3);
    return true;
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("cross", state.current, crossGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeCrossRun({
      seed,
      claimedScore: crossGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = crossGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    submitted.current = false;
    deadAt.current = null;
    forceRedraw((n) => n + 1);
  }, [seed]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({ game: "cross" });
    const sounds = crossSounds();

    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      submitRef.current(encode());
    };

    // Stage 12 (Joe's rule, 5 Dec 2026): the hold covers the payoff after the game's own last moment, measured at the end.
    let endHold = RETRO_PAYOFF_MS;
    const loop = (time: number) => {
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as CrossState;
        events.current = [];
        submitted.current = false;
      }

      if (!crossGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // Anything queued while the disc waits on the kerb is thrown away and never written to the run log. crossRev 20: but for
          // the wait's last moments, when the newest swipe goes to the sim, which keeps it for the tick the wait ends.
          const waiting = crossPaused(state.current);
          const takes = crossTakes(state.current);
          if (waiting) pending.current = takes ? pending.current.slice(-1) : [];
          // A swipe made in the middle of a hop waits for the landing (2 Jan 2027: it was thrown away).
          const move = !takes || state.current.hop > 0 ? undefined : pending.current.shift();
          const applied: ArcadeInputEvent | null =
            move === undefined
              ? null
              : { t: state.current.tick + 1, k: CROSS_INPUT_MOVE, a: move, b: 0, c: 0, d: 0 };
          recordInput(events.current, applied, crossGame.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, crossGame.inputRanges); }
          state.current = crossGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (state.current.tick % CROSS_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(crossCheckpoint(state.current));
          }
          if (crossGame.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, crossGame.isOver(state.current));
      feedback(state.current, crossGame.isOver(state.current));
      sounds.frame(state.current, !crossGame.isOver(state.current) && !lockedRef.current);

      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context) hudDraw(() => drawCrossArt(context, state.current, size, true, true));

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      // Stage 12 F4: every run's answer is fixed at its end (sent as the draft at once) and submitted once the
      // crossings tally has played (RETRO_PAYOFF_MS, after a hit's beat; display only).
      if (crossGame.isOver(state.current) && !submitted.current) {
        if (deadAt.current === null) {
          deadAt.current = time;
          // crossRev 18: its signed finish, then RUN BANKED.
          endHold = holdRoundEnd(state.current, state.current.cargo ? signedEndHoldMs(crossOutcome(state.current), CROSS_FINISH_MS) : retroFinishHoldMs("cross") + (isCrossDockRev(data?.crossRev) ? 1050 : 0));
          draftRef.current?.(encode());
          if (state.current.dead) playWrong();
        } else if (time - deadAt.current >= Math.max(ARCADE_CRASH_FREEZE_MS, endHold)) {
          finish();
        }
      }
    };

    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      sounds.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, seed]);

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

  /** One move a stroke, as soon as the swipe is long enough (2 Jan 2027: it waited for the lift). The newest finger swipes. */
  const swipe = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const start = from.current;
    if (!start || start.id !== event.pointerId || locked || submitted.current || crossGame.isOver(state.current)) return;
    // A swipe on the kerb is lost, so it cannot spill into the crossing that follows, but for one in the last moments (crossRev 20).
    if (!crossTakes(state.current)) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < CROSS_SWIPE_PX && Math.abs(dy) < CROSS_SWIPE_PX) return;
    from.current = null;
    if (Math.abs(dy) >= Math.abs(dx)) pending.current.push(dy < 0 ? 0 : 1);
    else pending.current.push(dx < 0 ? 2 : 3);
  };

  return (
    <ArcadeArenaSlot portraitFill={isCrossDockRev(data.crossRev)} width={CROSS_WORLD_W} height={crossWorldHFor(data.crossRev)} scene={isCrossCargoRev(data.crossRev) ? spacewalkSides(crossArenaScene) : crossArenaScene}>
      <div
        ref={wrap}
        data-fill-slot={isCrossDockRev(data.crossRev) ? "" : undefined}
        data-game-arena="canvas" className="min-h-0 w-full flex-1 overflow-hidden rounded-xl"
        style={NO_SCROLL_STYLE}
      >
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: CROSS_BG }}
          aria-label={gameDisplayName("cross")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || crossGame.isOver(state.current)) return;
            from.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={swipe}
          onPointerUp={(event) => {
            swipe(event);
            if (from.current?.id === event.pointerId) from.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
          onPointerCancel={(event) => {
            if (from.current?.id === event.pointerId) from.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
        />
      </div>
    </ArcadeArenaSlot>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "cross") return null;
  const result = replayCrossRun(puzzle.seed, myAnswer ?? "", puzzle.crossRev, puzzleLevel(puzzle));
  const moves = decodeCrossRun(myAnswer ?? "").events.length;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <svg viewBox="0 0 160 40" className="h-auto w-full max-w-[190px] shrink-0" aria-hidden="true">
        <rect x="0" y="2" width="160" height="6" fill={CROSS_GOAL} />
        <rect x="10" y="16" width="40" height="10" fill={CROSS_BLOCK} />
        <rect x="100" y="16" width="46" height="10" fill={CROSS_BLOCK} />
        <circle cx="78" cy="34" r="6" fill={CROSS_PLAYER} />
      </svg>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {crossLine({ ...result, cargo: !!result.state.cargo })}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {moves} move{moves === 1 ? "" : "s"} · same traffic for everyone
      </p>
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const crossPuzzle: PuzzleDefinition = {
  key: "cross",
  name: gameDisplayName("cross"),
  category: "arcade",
  timeLimitMs: (CROSS_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "cross", seed: 1, crossRev: CROSS_REV_DEALT }) satisfies CrossPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: arcadeRoundEnd<CrossState>({
    outcome: (s) => (s.cargo ? crossOutcome(s) : null),
    finishMs: CROSS_FINISH_MS,
    Box: CrossBox,
    boxParts: ["Safe decks", "Open bays", "Deliveries", "Damage-free deliveries", "Completion speed"],
    marquee: true,
    line: crossBoxLine,
  }),
};

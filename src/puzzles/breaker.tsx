import { sceneFoot } from "@/lib/arcade/gallery.renderer";
import { TAP_SLIP_PX } from "@/components/puzzles/touch";
import { breakerFoot } from "@/lib/arcade/breaker.renderer";
import { BREAKER_FINISH_MS, drawBreakerArc } from "@/lib/arcade/breakerArc.renderer";
import { retroFoot } from "@/lib/arcade/retroFoot.renderer";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { BreakerBox } from "./breakerBox";
import { heldHorizontal, useGameKeys } from "@/lib/desktop";
import { puzzleLevel } from "@/lib/levels/levels";
import { RETRO_PAYOFF_MS, retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { brkWorldH, brkWorldW } from "@/lib/arcade/breaker";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { breakerArtGameFor, breakerScene } from "@/lib/arcade/breaker.renderer";
import { breakerSounds } from "@/lib/fx/gameSounds";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordInput, inputAt } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  ARCADE_INPUT_BUTTON,
  ARCADE_INPUT_DRAG,
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type ArcadeInputEvent,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  BRK_TAP_MS,
  BRK_TAP_PX,
  brkCheckpoint,
  breakerGameFor,
  BRK_BG,
  BRK_CHECKPOINT_INTERVAL,
  BRK_RUN_TICKS,
  BRK_TEAL,
  breakerWorldHFor,
  breakerWorldWFor,
  BRK_REV_DRILL,
  brkWallSize,
  type BrkState,
} from "@/lib/arcade/breaker";
import { encodeBreakerRun, replayBreakerRun } from "@/lib/duel/breaker";
import type { BreakerPuzzleData } from "@/lib/duel/types";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** Fixed intro still (brkRev 9; text brkRev 11): the wall with its gold bricks behind armour, a shot up a cleared lane (combos pay nothing since brkRev 11). */
/**
 * The intro still (the Retro overhaul, 15 Nov 2026: a real frame of today's game, not an old drawing): the dealt
 * stamp's own renderer a few seconds into a fixed seed's run, the ball just launched at the full wall.
 */
function IntroExample() {
  const game = breakerArtGameFor(BRK_REV_DRILL);
  const start = game.init(7);
  return (
    <ArtStill
      game={game}
      worldW={brkWorldW(start)}
      worldH={brkWorldH(start)}
      ticks={215}
      input={null}
      caption="Clear the wall. Each special brick shows the power it drops; a brick cracks more with each hit."
    />
  );
}

/** The charging line goes by itself after this long, charged or not. */
const CUE_TICKS = 20 * TICKS_PER_SECOND;

/** In the presses waiting for a tick: a held ball let go, which means nothing once the hold is over. */
const LET_GO = -1;

/** How long a finger may stay down and still have tapped (ms). */
const BRK_TAP_LOOSE_MS = 220;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: BreakerPuzzleData | null = puzzle.type === "breaker" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // One game object per stamp and level (a level wraps init; a new object each render would restart the run).
  const game = useMemo(() => breakerGameFor(data?.brkRev, puzzleLevel(data)), [data?.brkRev, puzzleLevel(data)]);
  const art = breakerArtGameFor(data?.brkRev);
  // brkRev 6: the taller court; every phone draws the stored revision's world.
  const BRK_WORLD_H = breakerWorldHFor(data?.brkRev);
  // brkRev 9: the 420-wide court (390 before).
  const BRK_WORLD_W = breakerWorldWFor(data?.brkRev);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const foot = useMemo(() => sceneFoot(breakerFoot), []);
  // brkRev 16: the picture runs on to the bottom of the screen, under the canvas.
  const arc = useMemo(() => retroFoot(drawBreakerArc), []);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<BrkState>(game.init(seed));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => game.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof brkCheckpoint>[]>([]);
  /** The latest finger position, and the last one the sim was told about. */
  const wanted = useRef<number | null>(null);
  const sent = useRef<number>(state.current.aimX);
  /** Button presses waiting for a tick, and the pointer holding the button. LET_GO: a held ball let go (brkRev 17). */
  const presses = useRef<number[]>([]);
  const shots = useRef(0);
  /** brkRev 18: the line that says how to charge a return, up from the first launch until one leaves charged. */
  const cue = useRef<HTMLParagraphElement | null>(null);
  /** The one pointer in use, where and when it went down, and whether it became a drag. */
  const dragPointer = useRef<number | null>(null);
  const downAt = useRef<{ x: number; y: number; time: number; drag: boolean; x0: number; y0: number; since: number } | null>(null);
  /** The other thumb, down while the first holds the paddle. */
  const tapPointer = useRef<{ id: number; x: number; y: number; since: number } | null>(null);
  const submitted = useRef(false);
  const [, forceRedraw] = useState(0);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: ←/→ (A/D) slide the paddle's aim (the same absolute x a drag sets, 7 px a tick);
  // Space fires a held power-up, as a still tap does.
  const keyMove = useRef(heldHorizontal());
  useGameKeys((kind, key, event) => {
    // brkRev 16: Space launches or uses the oldest stored power, as a tap does; 2, 3 and L use a Double, a Triple or the Laser.
    const press = key === " " ? 0 : state.current.arc ? ["", "2", "3", "l"].indexOf(key.toLowerCase()) : -1;
    if (press >= 0) {
      if (kind === "down" && !event.repeat && !lockedRef.current && !submitted.current && !game.isOver(state.current) && (state.current.arc || state.current.held > 0)) presses.current.push(press);
      return true;
    }
    return keyMove.current.key(kind, key);
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("breaker", state.current, game.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeBreakerRun({
      seed,
      claimedScore: game.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = game.init(seed);
    events.current = [];
    checkpoints.current = [];
    wanted.current = null;
    sent.current = state.current.aimX;
    presses.current = [];
    shots.current = 0;
    dragPointer.current = null;
    submitted.current = false;
    forceRedraw((n) => n + 1);
  }, [seed, game]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({ game: "breaker" });
    const sounds = breakerSounds();

    let endedAt: number | null = null;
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
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as BrkState;
        events.current = [];
        submitted.current = false;
      }

      if (!game.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // One event a tick: a waiting button press first, otherwise a drag,
          // and only when the position has changed.
          let applied: ArcadeInputEvent | null = null;
          const keyDir = keyMove.current.dir();
          // brkRev 17: with a ball held the drag turns the aim, so the keys turn it finely.
          const holding = (state.current.hold ?? 0) > 0;
          if (keyDir !== 0) wanted.current = Math.max(0, Math.min(BRK_WORLD_W, state.current.aimX + keyDir * (holding ? 2 : 7)));
          // The ball goes where the finger last pointed: that drag first, then the letting go. A hold that has ended by itself
          // leaves nothing to let go.
          const turning = holding && wanted.current !== null && wanted.current !== sent.current;
          const next = turning ? undefined : presses.current.shift();
          const press = next === LET_GO ? (holding ? 0 : undefined) : next;
          if (press !== undefined) {
            applied = {
              t: state.current.tick + 1,
              k: ARCADE_INPUT_BUTTON,
              a: press,
              b: 0,
              c: 0,
              d: 0,
            };
            recordInput(events.current, applied, game.inputRanges);
          } else {
            const target = wanted.current;
            if (target !== null && target !== sent.current) {
              applied = {
                t: state.current.tick + 1,
                k: ARCADE_INPUT_DRAG,
                a: target,
                b: 0,
                c: 0,
                d: 0,
              };
              sent.current = target;
              recordInput(events.current, applied, game.inputRanges);
            }
          }
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, game.inputRanges); }
          state.current = game.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          // A launch leaves the paddle where it stands, until the finger moves again.
          if ((state.current.shots ?? 0) !== shots.current) {
            shots.current = state.current.shots ?? 0;
            wanted.current = null;
            sent.current = state.current.aimX;
          }
          if (state.current.tick % BRK_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(brkCheckpoint(state.current));
          }
          if (game.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, game.isOver(state.current));
      feedback(state.current, game.isOver(state.current));
      sounds.frame(state.current, !game.isOver(state.current) && !lockedRef.current);
      // A held-down touch that has outlasted the tap window becomes a drag.
      const down = downAt.current;
      if (down && !down.drag && time - down.time >= BRK_TAP_MS) {
        down.drag = true;
        wanted.current = worldPoint(down.x, down.y).x;
      }

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context) hudDraw(() => (state.current.arc ? arc : art).draw(context, state.current, size));
      if (size && state.current.smooth && !state.current.arc) foot.draw(state.current, size);
      const teach = state.current.fin === 2 && !state.current.charged && state.current.pause === 0 && state.current.tick < CUE_TICKS && !game.isOver(state.current);
      if (cue.current && cue.current.hidden === teach) cue.current.hidden = !teach;

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      // Stage 3 of the Retro overhaul: the round-end payoff plays before the run is sent (its answer is fixed now and
      // sent as the draft at once; display only).
      if (game.isOver(state.current)) {
        if (endedAt === null) {
          endedAt = time;
          endHold = holdRoundEnd(state.current, retroFinishHoldMs("breaker"));
          if (!submitted.current) draftRef.current?.(encode());
        }
        // Stage 12 F4: every run holds for its payoff (WALL CLEARED! on a clear, the RUN BANKED marquee otherwise).
        if (time - endedAt >= endHold) finish();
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
    if (state.current.smooth) ctx.setTransform(node.width / width, 0, 0, node.height / height, 0, 0);
    else ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height };
  };

  /** Screen point to world point, matching the full-stage canvas mapping. */
  const worldPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box || box.width < 1) return { x: Math.round(BRK_WORLD_W / 2), y: BRK_WORLD_H / 2 };
    return {
      x: Math.max(0, Math.min(BRK_WORLD_W, Math.round(((clientX - box.left) / box.width) * BRK_WORLD_W))),
      y: Math.max(0, Math.min(BRK_WORLD_H, Math.round(((clientY - box.top) / box.height) * BRK_WORLD_H))),
    };
  };

  if (!data) return null;

  /** True when the point lies inside the full canvas play area. */
  const inPlayArea = (clientX: number, clientY: number): boolean => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box || box.width < 1) return false;
    return clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
  };

  const track = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (locked || submitted.current || game.isOver(state.current)) return;
    if (dragPointer.current !== event.pointerId) return;
    const down = downAt.current;
    if (!down) return;
    if (!down.drag) {
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      if (moved < BRK_TAP_PX && performance.now() - down.time < BRK_TAP_MS) return;
      down.drag = true;
    }
    down.x = event.clientX;
    down.y = event.clientY;
    wanted.current = worldPoint(event.clientX, event.clientY).x;
  };

  const release = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragPointer.current === event.pointerId) {
      const down = downAt.current;
      // A real thumb's tap slips and lingers a little more than BRK_TAP_PX / BRK_TAP_MS, where a drag begins (2 Jan 2027).
      const tapped = down !== null && event.timeStamp - down.since < BRK_TAP_LOOSE_MS && Math.hypot(event.clientX - down.x0, event.clientY - down.y0) < TAP_SLIP_PX;
      // brkRev 17: letting go of a held ball fires it, after a drag or a tap.
      if (event.type === "pointerup" && down && (state.current.hold ?? 0) > 0 && !locked && !submitted.current) presses.current.push(LET_GO);
      // A tap (short and still) fires a held power-up; it never moves the paddle.
      else if (
        event.type === "pointerup" &&
        tapped &&
        !locked &&
        !submitted.current &&
        !game.isOver(state.current) &&
        (state.current.arc || state.current.held > 0)
      ) {
        presses.current.push(0);
      }
      dragPointer.current = null;
      downAt.current = null;
    } else if (tapPointer.current?.id === event.pointerId) {
      // The other thumb, while the first holds the paddle: a tap is a tap.
      const t = tapPointer.current;
      tapPointer.current = null;
      const tapped = event.type === "pointerup" && event.timeStamp - t.since < BRK_TAP_LOOSE_MS && Math.hypot(event.clientX - t.x, event.clientY - t.y) < TAP_SLIP_PX;
      if (tapped && !locked && !submitted.current && !game.isOver(state.current)) {
        if ((state.current.hold ?? 0) > 0) presses.current.push(LET_GO);
        else if (state.current.arc || state.current.held > 0) presses.current.push(0);
      }
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <ArcadeArenaSlot width={BRK_WORLD_W} height={BRK_WORLD_H} scene={(ctx, view) => {
        breakerScene(BRK_WORLD_W, BRK_WORLD_H)(ctx, view);
        foot.attach(ctx, view);
        arc.attach(ctx, view);
      }}>
      <div
        ref={wrap}
        data-retro-view={state.current.smooth ? "breaker" : undefined} data-fill-slot={state.current.arc ? "" : undefined} data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden"
        style={NO_SCROLL_STYLE}
      >
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: BRK_BG }}
          aria-label={gameDisplayName("breaker")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || game.isOver(state.current)) return;
            // Any touch on the canvas: a tap fires a power-up, anything longer
            // or further is a paddle drag.
            if (!inPlayArea(event.clientX, event.clientY)) return;
            if (dragPointer.current !== null) {
              tapPointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, since: event.timeStamp };
              event.currentTarget.setPointerCapture(event.pointerId);
              return;
            }
            dragPointer.current = event.pointerId;
            downAt.current = { x: event.clientX, y: event.clientY, time: performance.now(), drag: false, x0: event.clientX, y0: event.clientY, since: event.timeStamp };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={track}
          onPointerUp={release}
          onPointerCancel={release}
        />
        <p ref={cue} hidden data-breaker-cue="" className="pointer-events-none absolute inset-x-4 top-[66%] text-center text-base font-semibold text-foreground">
          Stand still under the ball to charge it
        </p>
      </div>
    </ArcadeArenaSlot>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "breaker") return null;
  const result = replayBreakerRun(puzzle.seed, myAnswer ?? "", puzzle.brkRev, puzzleLevel(puzzle));

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <div className="flex shrink-0 flex-wrap justify-center gap-1" style={{ maxWidth: 190 }}>
        {Array.from({ length: Math.min(16, result.bricksLeft) }, (_, index) => (
          <span
            key={index}
            className="h-2.5 w-6 rounded-sm"
            style={{ background: BRK_TEAL[index % BRK_TEAL.length] }}
          />
        ))}
      </div>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.cleared
          ? `Cleared at ${result.endedSeconds.toFixed(1)}s`
          : `${result.destroyed} / ${brkWallSize(result.state)} bricks · ${result.hits} hits · ${result.powerUps} power-up${result.powerUps === 1 ? "" : "s"}`}
      </p>
      {result.state.arc ? (
        <p className="shrink-0 text-center font-mono text-base text-foreground">
          {result.state.fin
            ? `${result.state.rode} charged hit${result.state.rode === 1 ? "" : "s"}${result.state.shots ? ` · ${result.state.shots} aimed shot${result.state.shots === 1 ? "" : "s"}` : ""}`
            : `${result.state.charged} charged return${result.state.charged === 1 ? "" : "s"}`}
        </p>
      ) : result.state.deep ? (
        <p className="shrink-0 text-center font-mono text-base text-foreground">
          {`${result.state.goldBroken ?? 0} gold brick${result.state.goldBroken === 1 ? "" : "s"} · longest no-touch run ${result.state.bestChain ?? 0}`}
        </p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {result.losses} relaunch{result.losses === 1 ? "" : "es"}
      </p>
    </div>
  );
}

/** The round end of the signed December 2026 pictures (docs/build-dec-2026/README.md): display only. */
export const breakerRoundEnd = arcadeRoundEnd<BrkState>({
  outcome: (s) => (!s.arc ? null : s.cleared ? { result: "win" } : { result: "loss", cause: s.out ? "drain" : "clock" }),
  finishMs: { win: BREAKER_FINISH_MS, loss: BREAKER_FINISH_MS },
  marquee: true,
  // The signed result lines. A wall left standing before the time is up means the last ball went.
  line: ({ extra }) =>
    extra["cleared"] === true ? "Last brick shattered"
    : extra["cleared"] !== false || typeof extra["endedSeconds"] !== "number" ? null
    : extra["endedSeconds"] < BRK_RUN_TICKS / TICKS_PER_SECOND ? "Last ball lost" : "Time ran out",
  Box: BreakerBox,
});

/** The seed is generated on the server; every run is replayed there for scoring. */
export const breakerPuzzle: PuzzleDefinition = {
  key: "breaker",
  name: gameDisplayName("breaker"),
  category: "arcade",
  timeLimitMs: (BRK_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "breaker", seed: 1, brkRev: BRK_REV_DRILL }) satisfies BreakerPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: breakerRoundEnd,
};

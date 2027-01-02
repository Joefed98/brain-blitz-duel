import { aimVector, directionOf, useGameKeys } from "@/lib/desktop";
import { FrameStill } from "@/components/puzzles/FrameStill";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { bubbleFill } from "@/lib/arcade/arenaFills.renderer";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordInput, inputAt } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState } from "react";

import {
  dragLaunch,
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type ArcadeInputEvent,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  bubCheckpoint,
  bubbleGameFor,
  bubColoursOf,
  bubColour,
  BUB_BG,
  BUB_CHECKPOINT_INTERVAL,
  BUB_GOLD,
  BUB_INPUT_ARM,
  BUB_INPUT_SHOT,
  BUB_INPUT_SWAP,
  BUB_REV_FAST,
  BUB_REV_OC, BUB_REV_ARC, BUB_REV_LAGOON, BUB_REV_ROOTS, BUB_REV_SHOTS,
  bubFastLevel,
  BUB_R,
  BUB_RUN_TICKS,
  BUB_SHOOTER_X,
  BUB_SHOOTER_Y,
  BUB_SPEED,
  BUB_WALL,
  BUB_WORLD_W,
  bubbleWorldHFor,
  type BubState,
} from "@/lib/arcade/bubble";
import { LAGOON_VIEW, lagoonCelebration, lagoonScene, bubbleShowsFinish, drawBubbleArt, drawBubbleAimTrail } from "@/lib/arcade/bubble.renderer";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { drawReefRoundEnd, REEF_FINISH_MS, reefFill, reefFinishLight, reefPoint, reefSeatHit, reefSwapHit } from "@/lib/arcade/bubbleReef.renderer";
import { strategyArtVersion } from "@/lib/arcade/strategyArt";
import { useArenaMount } from "@/lib/gameFrame/arena";
import { drawBoxDim } from "@/lib/arcade/strategyBoxDim";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { BubbleBox, BUBBLE_BOX_PARTS } from "./bubbleBox";
import { bubbleSounds } from "@/lib/fx/gameSounds";
import { decodeBubbleRun, encodeBubbleRun, replayBubbleRun } from "@/lib/duel/bubble";
import { ARCADE_CRASH_FREEZE_MS, type BubblePuzzleData } from "@/lib/duel/types";
import { playSound, playWrong } from "@/lib/sound";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** The box's signed line, from the stored chest count and whether the reef was cleared (a reef hangs six chests). */
function chestLine({ extra }: StoredRun): string | null {
  const chests = extra["chests"];
  if (typeof chests !== "number") return null;
  const count = chests >= 6 ? "All 6 chests" : chests === 0 ? "No chests" : `${chests} chest${chests === 1 ? "" : "s"}`;
  return extra["cleared"] === true ? `Reef clear. ${count} saved.` : `${count} rescued.`;
}

/** Fixed intro still: a shot bouncing off the wall into a matching group, with two earned shots in their seats. */
function IntroExample() {
  // A fixed frame of the staged demo (bubbleRev 17), exported by scripts/shots/coral-intro-still.ts.
  return <FrameStill type="bubble" src="/intro/bubble-v17.webp" ratio={682 / 390} caption="Pop threes to cut the roots. Good shots fill the three seats." />;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: BubblePuzzleData | null = puzzle.type === "bubble" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // Levels (stage 3): the stored puzzle's level picks bubbleRev 12's reef, colours and descent cadence.
  const bubbleGame = bubbleGameFor(data?.bubbleRev, (data as { level?: unknown } | null)?.level);
  // bubbleRev 5: the deeper tank; every phone draws the stored revision's world.
  const BUB_WORLD_H = bubbleWorldHFor(data?.bubbleRev);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<BubState>(bubbleGame.init(seed));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => bubbleGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof bubCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  /** Where the finger went down; the aim is measured from there. */
  /** The finger aiming: the newest one down. */
  const finger = useRef<number | null>(null);
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const aim = useRef<{ vx: number; vy: number; fast?: number } | null>(null);
  // bubbleRev 12: dragging further down the aim line shoots faster (the same path, only quicker).
  // bubbleRev 13 (Overcharge, stage 12 O3) keeps bubbleRev 12's fast shots.
  // bubbleRev 16 (coral roots): bubbleRev 15's tank and controls, with the loaded and next bubbles free to swap.
  // bubbleRev 17 (the earned shots): the same, and a tap on a seat of the chamber puts its shot in the gun or takes it out.
  const canSwap = data?.bubbleRev === BUB_REV_ROOTS || data?.bubbleRev === BUB_REV_SHOTS;
  /** bubbleRev 16 on: the December 2026 look (bubbleReef.renderer.ts), which fills the slot on a phone. */
  const reef = canSwap;
  const fills = !useArenaMount().arena && reef;
  const roundEnd = useRoundEnd("bubble");
  /** The reef's pictures as they arrive: the still scene behind the canvas is painted again with them. */
  const [artVersion, setArtVersion] = useState(strategyArtVersion);
  const lagoon = canSwap || data?.bubbleRev === BUB_REV_LAGOON;
  const fastShots = lagoon || data?.bubbleRev === BUB_REV_FAST || data?.bubbleRev === BUB_REV_OC || data?.bubbleRev === BUB_REV_ARC;
  const submitted = useRef(false);
  const deadAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: the arrows (WASD) aim a virtual drag (its trail drawn as a drag's is), Space or Enter shoots it
  // through the same launch as a finger lifted.
  const armSeat = (seat: number) => {
    if (state.current.seats?.[seat - 1]) pending.current.push({ t: 0, k: BUB_INPUT_ARM, a: seat, b: 0, c: 0, d: 0 });
  };
  const keyAim = useRef(aimVector());
  const keyShot = () => {
    const v = keyAim.current.show();
    const preview = dragLaunch(v.dx, v.dy, BUB_SPEED);
    return preview && preview.vy < 0 ? { vx: preview.vx, vy: preview.vy } : null;
  };
  useGameKeys((kind, key, event) => {
    const open = !lockedRef.current && !submitted.current && !bubbleGame.isOver(state.current) && !anchor.current;
    if (key === " " || key === "Enter") {
      if (kind === "down" && !event.repeat && open) {
        const shot = keyShot();
        aim.current = null;
        if (shot) pending.current.push({ t: 0, k: BUB_INPUT_SHOT, a: shot.vx, b: shot.vy, c: 0, d: 0 });
      }
      return true;
    }
    if (canSwap && key.toLowerCase() === "x") {
      if (kind === "down" && !event.repeat && open) pending.current.push({ t: 0, k: BUB_INPUT_SWAP, a: 0, b: 0, c: 0, d: 0 });
      return true;
    }
    if (data?.bubbleRev === BUB_REV_SHOTS && (key === "1" || key === "2" || key === "3")) {
      if (kind === "down" && !event.repeat && open) armSeat(Number(key));
      return true;
    }
    if (directionOf(key) === null) return false;
    if (kind === "down" && open) {
      keyAim.current.nudge(key, event.shiftKey);
      aim.current = keyShot();
    }
    return true;
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("bubble", state.current, bubbleGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeBubbleRun({
      seed,
      claimedScore: bubbleGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = bubbleGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    anchor.current = null;
    aim.current = null;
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
    const feedback = arcadeFeedback({ game: "bubble" });
    const sounds = bubbleSounds();
    let popped = state.current.popped;
    // bubbleRev 8: the skill features sound from the shared set (a chest's chime, a bank shot's zap, a combo's tick or ding).
    let reefSeen = { chests: state.current.chests ?? 0, banks: state.current.banks ?? 0, combos: state.current.combos ?? 0 };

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
        state.current = cut.state as BubState;
        events.current = [];
        submitted.current = false;
      }

      if (!bubbleGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // A release between ticks applies on the next sim tick.
          // While a cluster swings the gun waits: a shot let go then leaves as soon as it can (bubbleRev 17).
          // So does one let go while the last bubble is still flying (2 Jan 2027: it was thrown away).
          const waits = ((state.current.busy ?? 0) > 0 || state.current.flightColour !== 0) && pending.current[0]?.k === BUB_INPUT_SHOT;
          const queued = waits ? null : (pending.current.shift() ?? null);
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          recordInput(events.current, applied, bubbleGame.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, bubbleGame.inputRanges); }
          state.current = bubbleGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (state.current.tick % BUB_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(bubCheckpoint(state.current));
          }
          if (bubbleGame.isOver(state.current)) break;
        }
      }

      if (state.current.popped > popped) {
        popped = state.current.popped;
      }
      if (state.current.reef) {
        const now = state.current;
        if ((now.chests ?? 0) > reefSeen.chests) playSound("shared.celebrate.chime", 0.7);
        if ((now.banks ?? 0) > reefSeen.banks) playSound("shared.celebrate.zap", 0.45);
        if ((now.combos ?? 0) > reefSeen.combos) playSound((now.streak ?? 0) >= 4 ? "shared.celebrate.countDing" : "shared.celebrate.countTick", 0.6);
        reefSeen = { chests: now.chests ?? 0, banks: now.banks ?? 0, combos: now.combos ?? 0 };
      }

      reportArcadeTick(state.current.tick, bubbleGame.isOver(state.current));
      feedback(state.current, bubbleGame.isOver(state.current));
      sounds.frame(state.current, !bubbleGame.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const size = sizeCanvas();
      const ctx = canvas.current?.getContext("2d");
      if (size && ctx) {
        const end = state.current.roots ? roundEndNow("bubble") : null;
        if (end) {
          drawReefRoundEnd(ctx, state.current, size, end.outcome, end.phase === "finish" ? roundEndProgress(end, time) : 1);
          drawBoxDim(ctx, "bubble", time, true);
        }
        else {
          hudDraw(() => drawBubbleArt(ctx, state.current, size));
          drawBubbleAimTrail(ctx, size, aim.current, state.current);
        }
        if (reef) setArtVersion(strategyArtVersion());
      }

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      if (bubbleGame.isOver(state.current) && !submitted.current) {
        // Stage 12 F5 (5 Dec 2026): a standard run (bubbleRev 11+) holds for the finish plaque, its answer the draft
        // meanwhile (display only); older runs as before.
        if (deadAt.current === null) plaqueHold = holdRoundEnd(state.current, Math.max(state.current.dead ? ARCADE_CRASH_FREEZE_MS : 0, bubbleShowsFinish(state.current) ? finishPlaqueHoldMs("bubble") : 0));
        const hold = plaqueHold;
        if (hold <= 0) finish();
        else if (deadAt.current === null) {
          deadAt.current = time;
          if (lagoon && state.current.cleared) forceRedraw((n) => n + 1);
          if (state.current.dead) playWrong();
          draftRef.current?.(encode());
        } else if (time - deadAt.current >= hold) {
          finish();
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
  }, [seed, data]);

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

  const worldPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (reef) return reefPoint(event.clientX - box.left, event.clientY - box.top, box);
    if(lagoon) {
      const scale=Math.min(box.width/LAGOON_VIEW.width,box.height/LAGOON_VIEW.height);
      return {x:(event.clientX-box.left-box.width/2)/scale+BUB_WORLD_W/2,
        y:(event.clientY-box.top-box.height/2)/scale+LAGOON_VIEW.height/2+LAGOON_VIEW.y};
    }
    return {
      x: ((event.clientX - box.left) / box.width) * BUB_WORLD_W,
      y: ((event.clientY - box.top) / box.height) * BUB_WORLD_H,
    };
  };

  if (!data) return null;

  return (
    <ArcadeArenaSlot
      width={lagoon ? LAGOON_VIEW.width : BUB_WORLD_W}
      height={lagoon ? LAGOON_VIEW.height : BUB_WORLD_H}
      scene={reef ? reefFill : lagoon ? lagoonScene : bubbleFill}
      sceneKey={reef ? `reef-${artVersion}` : undefined}
      ambient={
        reef
          ? roundEnd
            ? { region: "all", draw: (ctx, view) => { const end = roundEndNow("bubble"); if (end) { reefFinishLight(ctx, view, end.outcome.result === "win", end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1); drawBoxDim(ctx, "bubble", performance.now()); } } }
            : undefined
          : lagoon && state.current.cleared
          ? {
              region: "all",
              draw: (ctx, view, now, still) =>
                lagoonCelebration(ctx, view, now - (deadAt.current ?? now), still),
            }
          : undefined
      }
    >
      <div
        ref={wrap}
        data-game-arena="canvas" data-fill-slot={fills ? "" : undefined} className="min-h-0 w-full flex-1 overflow-hidden rounded-xl"
        style={NO_SCROLL_STYLE}
      >
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: lagoon?"transparent":BUB_BG }}
          aria-label={gameDisplayName("bubble")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || bubbleGame.isOver(state.current)) return;
            finger.current = event.pointerId;
            anchor.current = worldPoint(event);
            aim.current = null;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const start = anchor.current;
            if (!start || finger.current !== event.pointerId) return;
            const point = worldPoint(event);
            const preview = dragLaunch(point.x - start.x, point.y - start.y, BUB_SPEED);
            const fast = fastShots ? bubFastLevel(Math.hypot(point.x - start.x, point.y - start.y)) : 0;
            aim.current = preview && preview.vy < 0 ? { vx: preview.vx, vy: preview.vy, fast } : null;
          }}
          onPointerUp={(event) => {
            if (finger.current !== event.pointerId) return;
            const start = anchor.current;
            anchor.current = null;
            const shot = aim.current;
            aim.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            if (!start || locked || submitted.current) return;
            if (!shot) {
              const end = worldPoint(event);
              const seat = state.current.seats ? reefSeatHit(start) : 0;
              if (seat && seat === reefSeatHit(end)) armSeat(seat);
              // A tap on the gun's bubbles (no drag) swaps them.
              else if (canSwap && reefSwapHit(start) && reefSwapHit(end)) pending.current.push({ t: 0, k: BUB_INPUT_SWAP, a: 0, b: 0, c: 0, d: 0 });
              return;
            }
            // One shot waits at most: the last one aimed.
            pending.current = pending.current.filter((p) => p.k !== BUB_INPUT_SHOT);
            pending.current.push({ t: 0, k: BUB_INPUT_SHOT, a: shot.vx, b: shot.vy, c: shot.fast ?? 0, d: 0 });
          }}
          onPointerCancel={(event) => {
            if (finger.current !== event.pointerId) return;
            anchor.current = null;
            aim.current = null;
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
  if (puzzle.type !== "bubble") return null;
  const result = replayBubbleRun(puzzle.seed, myAnswer ?? "", puzzle.bubbleRev, (puzzle as { level?: unknown }).level);
  const shots = decodeBubbleRun(myAnswer ?? "").events.filter((e) => e.k === BUB_INPUT_SHOT).length;
  const roots = Boolean(result.state.roots);

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <div className="flex shrink-0 items-center gap-2">
        {bubColoursOf(result.state).map((value) => (
          <span
            key={value}
            className="h-4 w-4 rounded-full"
            style={{ background: bubColour(value) }}
          />
        ))}
      </div>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.cleared
          ? `Cleared at ${result.endedSeconds.toFixed(1)}s`
          : `Popped ${result.popped} · dropped ${result.dropped}`}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {shots} shot{shots === 1 ? "" : "s"} · {result.bubblesLeft} left
        {!result.survived && !result.cleared
          ? ` · reached the line at ${result.endedSeconds.toFixed(1)}s`
          : ""}
      </p>
      {puzzle.bubbleRev && !roots ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          Jokers {result.jokers} · bombs {result.bombs} · torpedoes {result.lines}
        </p>
      ) : null}
      {result.state.reef ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {roots
            ? result.state.seats
              ? `Chests ${result.state.chests ?? 0} · special shots ${result.state.specials ?? 0}`
              : `Chests ${result.state.chests ?? 0} · swaps ${result.state.swaps ?? 0}`
            : `Chests ${result.state.chests ?? 0} · banks ${result.state.banks ?? 0} · combos ${result.state.combos ?? 0}`}
        </p>
      ) : null}
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const bubblePuzzle: PuzzleDefinition = {
  key: "bubble",
  name: gameDisplayName("bubble"),
  category: "arcade",
  timeLimitMs: (BUB_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "bubble", seed: 1 }) satisfies BubblePuzzleData,
  check: () => false,
  revealHeading: "Your run",
  // Won when the reef is cleared; lost when it reaches the line, or at the clock (outcomes.data.ts).
  roundEnd: arcadeRoundEnd<BubState>({
    // An older deal keeps the end it always had.
    outcome: (state) => (!state.roots ? null : state.cleared ? { result: "win" } : { result: "loss", cause: state.dead ? "line" : "clock" }),
    finishMs: REEF_FINISH_MS,
    Box: BubbleBox,
    boxParts: BUBBLE_BOX_PARTS,
    line: chestLine,
  }),
  IntroExample,
  Stage,
  Reveal,
};

import { aimVector, directionOf, useGameKeys } from "@/lib/desktop";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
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
  binTossCheckpoint,
  binTossCentreAt,
  binTossDragFor,
  binTossDrawGhost,

  binTossGameFor,
  binTossIsExpand,
  BINTOSS_V7_LIFT,
  BINTOSS_V7_WORLD_H,
  BINTOSS_V7_WORLD_W,
  BINTOSS_AIM,
  BINTOSS_BALL_COLOUR,
  BINTOSS_BG,
  BINTOSS_BIN_COLOUR,
  BINTOSS_CHECKPOINT_INTERVAL,
  BINTOSS_MISS_COLOUR,
  BINTOSS_RUN_TICKS,
  BINTOSS_THROWS,
  BINTOSS_WAIT,
  BINTOSS_WORLD_H,
  BINTOSS_WORLD_W,
  type BinTossState,
  type BinTossGhost,
  type BinTossLandingPresentation,
} from "@/lib/arcade/binToss";
import { decodeBinTossRun, encodeBinTossRun, replayBinTossRun } from "@/lib/duel/binToss";
import { ARCADE_CRASH_FREEZE_MS, type BinTossPuzzleData } from "@/lib/duel/types";
import { playWrong } from "@/lib/sound";
import { binTossArenaScene, binTossArenaSceneV7, binTossArtGame, binTossFrame, binTossViewFor, binTossArtGhost, binTossArtLanding, binTossArtAim as binTossDrawAim } from "@/lib/arcade/binTossArt.renderer";
import { binTossExtraSounds } from "@/lib/arcade/e5Sounds";
import { useFairSceneKey } from "@/components/puzzles/useFairSceneKey";
import { binTossSounds } from "@/lib/fx/gameSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { SceneFoot } from "@/components/puzzles/SceneFoot";
import { ACTION_HOLD } from "@/lib/arcade/action.renderer";
import { CardStill } from "@/components/puzzles/CardStill";
import { puzzleLevel } from "@/lib/levels/levels";
import { FlickMeter, flickAngle } from "@/lib/arcade/flick";
import { BINTOSS_REV_COMEBACK, BINTOSS_REV_FLICK, SW12_DIR_MAX, SW12_SPEED_MAX, SW12_SPEED_MIN, SW_CALL_MAX, SW_H0, SW_INPUT_FLICK, SW_INPUT_THROW, SW_READY, swInit, swLevelOf, type SwState } from "@/lib/arcade/swish10";
import { swBarHeight, swCallChips, swishArtGame, swNewView, swSetupNow, swTapItem, swWorldCamera } from "@/lib/arcade/swish10.renderer";
import { drawSwishLook, SWISH_LOOK_ART, swLookItemUnder, SW_FINISH_MS, swOutcome, swResultLine, swSignedLook, swWon } from "@/lib/arcade/swishLook.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { SwishBox } from "@/components/puzzles/boxes/SwishBox";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { swDragThrow, swScene, swScreen } from "@/lib/arcade/swishLayout";
import { swish10Sounds } from "@/lib/fx/gameSounds";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";

/** Swish binRev 10's world box for the pointer (the stage maps a touch to this box; the renderer fills the real slot). */
const SW_BOX_W = 390;
const SW_BOX_H = 792;

/** The signed look's pictures (public/sports/swish/). */
const SWISH_ART = { game: "swish", names: SWISH_LOOK_ART } as const;

/** The intro still: throw 1 of a Normal deal in the signed office, the paper in hand. */
function IntroExample() {
  const view = useRef(swNewView("normal")).current;
  return (
    <CardStill
      width={SW_BOX_W}
      height={SW_BOX_H}
      art={SWISH_ART}
      draw={(ctx, size) => drawSwishLook(ctx, { ...swInit(2, "normal", BINTOSS_REV_FLICK), tick: 60 }, size, view)}
      caption="Tap an object to call it, then flick the ball at it to bounce it into the bucket."
    />
  );
}

/** Swish binRev 10 (the comeback): drag back from the ball to throw; the Call switch in the bar picks the bank. */
function Swish10Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BinTossPuzzleData | null = puzzle.type === "bintoss" ? puzzle : null;
  const level = swLevelOf(puzzleLevel(puzzle));
  const view = useRef(swNewView(level)).current;
  const rev = data?.binRev ?? BINTOSS_REV_COMEBACK;
  const game = useRef(swishArtGame(view, rev, data?.swCalls)).current;
  const drag = useRef<{ from: { x: number; y: number } } | null>(null);
  const toScreen = (x: number, y: number) => ({ x: (x * view.size.width) / SW_BOX_W, y: (y * view.size.height) / SW_BOX_H });
  const ballAt = () => swScreen(swWorldCamera(view.size), swScene(0, 0, SW_H0));

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const p = toScreen(x, y);
    const s = view.last;
    const wh = view.size.height - swBarHeight(view.size.height);
    if (kind === "down") {
      drag.current = null;
      view.drag = null;
      view.aim = null;
      if (!s || s.ended) return null;
      if (p.y >= wh) {
        // The Call switch: a tap on a segment picks it (while the ball is in hand).
        const chip = swCallChips(view.size, s, level).find((c) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y - 6 && p.y <= c.y + c.h + 6);
        if (chip && s.phase === SW_READY) view.call = chip.call;
        return null;
      }
      if (s.phase !== SW_READY) return null;
      // Anywhere in the world: the drag starts here and is read as if from the ball.
      drag.current = { from: p };
      return null;
    }
    const d = drag.current;
    if (!d) return null;
    const ball = ballAt();
    const dx = p.x - d.from.x;
    const dy = p.y - d.from.y;
    view.drag = { from: ball, to: { x: ball.x + dx, y: ball.y + dy } };
    view.aim = swDragThrow(swWorldCamera(view.size), ball, dx, dy);
    if (kind === "move") return null;
    const aim = view.aim;
    drag.current = null;
    view.drag = null;
    view.aim = null;
    if (!aim) return null;
    return { k: SW_INPUT_THROW, a: aim.vx, b: aim.vz, c: view.call, d: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="bintoss"
      // The in-world finish (gold edge on a win, red on a loss, and its words) plays out before the reveal.
      endHoldMs={() => ACTION_HOLD}
      label={`${gameDisplayName("bintoss")}: drag back from the ball and let go`}
      background="#1a1020"
      fitWorld
      portraitFill
      fillSlot
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={SW_BOX_W}
      worldH={SW_BOX_H}
      game={game}
      view3d="bintoss"
      sounds={swish10Sounds}
      checkpoint={binTossCheckpoint}
      interval={BINTOSS_CHECKPOINT_INTERVAL}
      encodeRun={encodeBinTossRun}
      discrete
      inputKind={SW_INPUT_THROW}
      pointer={pointer}
      cancelPointer={() => {
        drag.current = null;
        view.drag = null;
        view.aim = null;
      }}
      keys={(kind, key, send, state) => {
        // Number keys pick the call; Space throws straight at the bucket's line at a middle pace.
        const s = state as SwState;
        if (/^[0-9]$/.test(key)) {
          if (kind === "down" && s.phase === SW_READY) view.call = Math.min(SW_CALL_MAX, Number(key));
          return true;
        }
        if (key !== " ") return false;
        if (kind === "down" && s.phase === SW_READY && !s.ended) send({ k: SW_INPUT_THROW, a: 0, b: 900, c: view.call, d: 0 });
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** A finger that moved less than this (px) and lifted is a tap. */
const TAP_PX = 12;

/** Swish binRev 12 (natural controls): tap the objects in the world, in order, to call them; flick the ball to throw it. */
function SwishFlickStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BinTossPuzzleData | null = puzzle.type === "bintoss" ? puzzle : null;
  const level = swLevelOf(puzzleLevel(puzzle));
  const view = useRef(swNewView(level)).current;
  const game = useRef(swishArtGame(view, data?.binRev ?? BINTOSS_REV_FLICK, data?.swCalls)).current;
  const meter = useRef(new FlickMeter()).current;
  const down = useRef<{ x: number; y: number; far: number } | null>(null);
  useEffect(() => preloadSportsSprites(SWISH_ART.game, SWISH_ART.names), []);

  const pointer = (kind: "down" | "move" | "up", wx: number, wy: number, at: number): PointerPayload | null => {
    const x = (wx * view.size.width) / SW_BOX_W;
    const y = (wy * view.size.height) / SW_BOX_H;
    const s = view.last;
    if (!s || s.ended) return null;
    if (kind === "down") {
      down.current = { x, y, far: 0 };
      meter.start(x, y, at);
      view.held = s.phase === SW_READY && swLookItemUnder(s, view.size, x, y) === null;
      return null;
    }
    const d = down.current;
    if (!d) return null;
    d.far = Math.max(d.far, Math.hypot(x - d.x, y - d.y));
    meter.move(x, y, at);
    if (kind === "move") {
      if (d.far >= TAP_PX) view.held = s.phase === SW_READY;
      return null;
    }
    down.current = null;
    view.held = false;
    if (s.phase !== SW_READY) return null;
    if (d.far < TAP_PX) {
      const item = swLookItemUnder(s, view.size, d.x, d.y);
      if (item !== null) swTapItem(s, view, item);
      return null;
    }
    const flick = meter.lift(at);
    if (!flick) return null;
    const dir = flickAngle(flick.vx, flick.vy);
    // Speed in play-area widths, so the same flick throws the same on every phone.
    // (The pace is read in the box the stage has always measured it in, so no screen's flick changed with the look: down to the home bar, not under it.)
    const pace = Math.hypot((flick.vx * SW_BOX_W) / view.size.width, (flick.vy * SW_BOX_H) / (view.size.height - (view.foot ?? 0)));
    const speed = Math.round((pace / SW_BOX_W) * 1000);
    if (speed < SW12_SPEED_MIN || Math.abs(dir) > SW12_DIR_MAX) return null;
    return { k: SW_INPUT_FLICK, a: dir, b: Math.min(SW12_SPEED_MAX, speed), c: view.call, d: 0 };
  };

  return (
    <>
      <SceneFoot view={view} />
      <ArcadeCanvasStage
        diagKey="bintoss"
        // The finish plays out in the office before the reveal (the shared round end takes this hold over once it runs).
        endHoldMs={(s) => (swWon(s as SwState) ? SW_FINISH_MS.win : SW_FINISH_MS.loss)}
        renderAtCanvasSize
        label={`${gameDisplayName("bintoss")}: tap an object to call it, then flick the ball`}
        background="#1a1020"
        fitWorld
        portraitFill
        fillSlot
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={SW_BOX_W}
        worldH={SW_BOX_H}
        game={game}
        view3d="bintoss"
        sounds={swish10Sounds}
        checkpoint={binTossCheckpoint}
        interval={BINTOSS_CHECKPOINT_INTERVAL}
        encodeRun={encodeBinTossRun}
        discrete
        inputKind={SW_INPUT_FLICK}
        pointer={pointer}
        cancelPointer={() => {
          down.current = null;
          view.held = false;
        }}
        keys={(kind, key, send, state) => {
          // Number keys tap the objects, left to right; Space flicks straight on at a middle speed.
          const s = state as SwState;
          if (/^[1-3]$/.test(key)) {
            if (kind === "down" && s.phase === SW_READY && !s.ended) {
              const order = swSetupNow(s).items.map((it, i) => ({ i, x: it.x })).sort((a, b) => a.x - b.x);
              const item = order[Number(key) - 1];
              if (item) swTapItem(s, view, item.i);
            }
            return true;
          }
          if (key !== " ") return false;
          if (kind === "down" && s.phase === SW_READY && !s.ended) send({ k: SW_INPUT_FLICK, a: 0, b: 4000, c: view.call, d: 0 });
          return true;
        }}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
    </>
  );
}

function Stage(props: PuzzleStageProps) {
  const rev = props.puzzle.type === "bintoss" ? (props.puzzle.binRev ?? 0) : 0;
  if (rev >= BINTOSS_REV_FLICK) return <SwishFlickStage {...props} />;
  return rev >= BINTOSS_REV_COMEBACK ? <Swish10Stage {...props} /> : <LegacyStage {...props} />;
}

function LegacyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BinTossPuzzleData | null = puzzle.type === "bintoss" ? puzzle : null;
  const seed = data?.seed ?? 1;
  const fairSceneKey = useFairSceneKey();
  const binTossGame = binTossGameFor(data?.binRev);
  // binRev 7: the wider, taller fairground and its stronger throw; every phone draws the stored revision's world.
  const expand = binTossIsExpand(data?.binRev);
  const world = expand ? { w: BINTOSS_V7_WORLD_W, h: BINTOSS_V7_WORLD_H, lift: BINTOSS_V7_LIFT } : { w: BINTOSS_WORLD_W, h: BINTOSS_WORLD_H, lift: 0 };
  const view = binTossViewFor(expand);
  const dragOf = (dx: number, dy: number) => binTossDragFor(data?.binRev, dx, dy);

  const wrap = useRef<HTMLDivElement | null>(null);
  const arenaBox = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const cancelZone = useRef<HTMLDivElement | null>(null);
  const state = useRef<BinTossState>(binTossGame.init(seed));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof binTossCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  const activeLaunch = useRef<BinTossGhost | null>(null);
  const lastGhost = useRef<BinTossGhost | null>(null);
  /** Where the finger went down; the aim vector is measured from here. */
  const anchor = useRef<{ x: number; y: number } | null>(null);
  /** The arc a release right now would produce. Render only. */
  const aim = useRef<BinTossGhost | null>(null);
  const cancelActive = useRef(false);
  const [cancelHighlighted, setCancelHighlighted] = useState(false);
  const landing = useRef<(BinTossLandingPresentation & { startedAt: number; tick: number }) | null>(null);
  const submitted = useRef(false);
  const endedAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);

  // Callbacks and the lock live in refs so the loop is never torn down and
  // restarted mid-run, which would lose the accumulator and drop sim ticks.
  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: the arrows (WASD) aim a virtual drag (its path drawn as a drag's is), Space or Enter throws it
  // through the same launch as a finger lifted, Esc hides the aim.
  const keyAim = useRef(aimVector());
  const showKeyAim = (v: { dx: number; dy: number }) => {
    const preview = dragOf(v.dx, v.dy);
    aim.current = preview ? { vx: preview.vx, vy: preview.vy, wind: state.current.winds[state.current.throwIndex] ?? 0 } : null;
  };
  useGameKeys((kind, key, event) => {
    const open = !lockedRef.current && !submitted.current && !binTossGame.isOver(state.current) && state.current.phase === BINTOSS_AIM && !anchor.current;
    if (key === "Escape") {
      if (kind === "down" && !anchor.current) aim.current = null;
      return true;
    }
    if (key === " " || key === "Enter") {
      if (kind === "down" && !event.repeat && open) throwWith(keyAim.current.show());
      return true;
    }
    if (directionOf(key) === null) return false;
    if (kind === "down" && open) {
      keyAim.current.nudge(key, event.shiftKey);
      showKeyAim(keyAim.current.show());
    }
    return true;
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("bintoss", state.current, binTossGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeBinTossRun({
      seed,
      claimedScore: binTossGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = binTossGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    activeLaunch.current = null;
    lastGhost.current = null;
    anchor.current = null;
    aim.current = null;
    cancelActive.current = false;
    setCancelHighlighted(false);
    landing.current = null;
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
    const feedback = arcadeFeedback({ game: "bintoss" });
    const sounds = binTossSounds();
    const extra = binTossExtraSounds();
    let secondAt = last;
    let ticksThisSecond = 0;

    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      submitRef.current(encode());
    };

    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as BinTossState;
        events.current = [];
        submitted.current = false;
      }

      if (!binTossGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        // Capped per frame; the time above the cap stays in the accumulator.
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // A flick between ticks applies on the next tick, logged as that sim
          // tick — never a wall-clock reading.
          const queued = pending.current.shift() ?? null;
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          const before = state.current;
          recordInput(events.current, applied, binTossGame.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, binTossGame.inputRanges); }
          state.current = binTossGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (before.phase !== state.current.phase && state.current.phase === BINTOSS_WAIT) {
            lastGhost.current = activeLaunch.current;
            activeLaunch.current = null;
            if (state.current.results[state.current.results.length - 1] === 1) {
              // binRev 7: a far basket drops into the far bucket.
              const far = state.current.farResults?.at(-1) === 1;
              landing.current = {
                startedAt: time,
                progress: 0,
                binCentre: far ? (before.fars?.[before.throwIndex] ?? 0) : binTossCentreAt(before, before.throwIndex, state.current.tick),
                binIndex: before.throwIndex,
                rev: before.rev,
                expand: before.expand,
                far,
                farHalf: before.farHalf,
                tick: state.current.tick,
              };
            }
          }
          if (state.current.tick % BINTOSS_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(binTossCheckpoint(state.current));
          }
          ticksThisSecond += 1;
          if (binTossGame.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, binTossGame.isOver(state.current));
      feedback(state.current, binTossGame.isOver(state.current));
      sounds.frame(state.current, !binTossGame.isOver(state.current));
      extra(state.current);

      frameTiming.draw();
      const size = sizeCanvas();
      if (size) {
        const context = canvas.current?.getContext("2d");
        if (context) {
          const activeLanding = landing.current;
          if (activeLanding) {
            activeLanding.progress = Math.min(1, (time - activeLanding.startedAt) / 350);
            if (activeLanding.progress >= 1) landing.current = null;
          }
          const hideNewBasket = activeLanding && activeLanding.progress < 1;
          binTossArtGame.draw(
            context,
            hideNewBasket
              ? {
                  ...state.current,
                  baskets: Math.max(0, state.current.baskets - 1),
                  throwIndex: activeLanding.binIndex,
                  tick: activeLanding.tick,
                  x: -100_000,
                }
              : state.current,
            size,
          );
          if (lastGhost.current) (expand ? binTossArtGhost : binTossDrawGhost)(context, size, lastGhost.current);
          if (aim.current && state.current.phase === BINTOSS_AIM) {
            binTossDrawAim(context, size, aim.current, cancelActive.current, expand);
          }
          if (activeLanding) binTossArtLanding(context, size, activeLanding);
        }
      }

      frameTiming.rendered();

      if (import.meta.env.DEV && time - secondAt >= 1000) {
        const rate = (ticksThisSecond * 1000) / (time - secondAt);
        console.log(
          `[bintoss] ${rate.toFixed(1)} sim ticks/s · tick ${state.current.tick}/${BINTOSS_RUN_TICKS}`,
        );
        secondAt = time;
        ticksThisSecond = 0;
      }

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      if (binTossGame.isOver(state.current) && !submitted.current) {
        if (endedAt.current === null) {
          endedAt.current = time;
          if (state.current.baskets < BINTOSS_THROWS) {
            playWrong();
          }
        } else if (time - endedAt.current >= ARCADE_CRASH_FREEZE_MS) {
          finish();
        }
      }
      frameTiming.end();
    };

    frame = arenaFrame(loop);
    return () => { cancelArenaFrame(loop, frame); sounds.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, seed]);

  const sizeCanvas = (): CanvasSize | null => {
    const node = canvas.current;
    const box = arenaBox.current?.getBoundingClientRect();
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

  /** Canvas coordinates to world pixels, using the sim's own mapping. */
  const worldPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The stage's view (binRev 7+: the boardwalk's taller view; display only): the same world px under the finger.
    const { scale, offsetX, offsetY } = binTossFrame({ width: box.width, height: box.height }, expand);
    return {
      x: (event.clientX - box.left - offsetX) / Math.max(scale, 0.0001),
      y: (event.clientY - box.top - offsetY) / Math.max(scale, 0.0001) - world.lift,
    };
  };

  const inCancelZone = (clientY: number): boolean => {
    const box = cancelZone.current?.getBoundingClientRect();
    return Boolean(box && clientY >= box.top && clientY <= box.bottom);
  };

  const setCancelled = (cancelled: boolean) => {
    cancelActive.current = cancelled;
    setCancelHighlighted((current) => (current === cancelled ? current : cancelled));
  };

  /** A finger lifted (or Space on desktop) with this drag vector: the throw. */
  function throwWith(drag: { dx: number; dy: number }) {
    aim.current = null;
    const launch = dragOf(drag.dx, drag.dy);
    if (!launch) return;
    lastGhost.current = null;
    activeLaunch.current = {
      vx: launch.vx,
      vy: launch.vy,
      wind: state.current.winds[state.current.throwIndex] ?? 0,
      index: state.current.throwIndex,
      rev: state.current.rev,
    };
    pending.current.push({ t: 0, k: 1, a: launch.vx, b: launch.vy, c: 0, d: 0 });
  }

  if (!data) return null;

  return (
    <div
      ref={wrap}
      className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      <ArcadeArenaSlot width={view.w} height={view.h} scene={expand ? binTossArenaSceneV7 : binTossArenaScene} sceneKey={fairSceneKey}>
      <div ref={arenaBox} data-game-arena="canvas" className="relative overflow-hidden">
      <canvas role="img"
        ref={canvas}
        className="puzzle-board block h-full w-full"
        style={{ background: BINTOSS_BG }}
        aria-label={gameDisplayName("bintoss")}
        onPointerDown={(event) => {
          event.preventDefault();
          if (locked || submitted.current || binTossGame.isOver(state.current)) return;
          if (state.current.phase !== BINTOSS_AIM) return;
          // The anchor is wherever the finger went down; the pointer is captured
          // so the drag stays alive wherever the finger travels.
          anchor.current = worldPoint(event);
          aim.current = null;
          setCancelled(false);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = anchor.current;
          if (!start) return;
          const point = worldPoint(event);
          setCancelled(inCancelZone(event.clientY));
          // The aim is the drag vector itself, so the path holds still when the
          // finger does.
          const preview = dragOf(point.x - start.x, point.y - start.y);
          aim.current = preview
            ? {
                vx: preview.vx,
                vy: preview.vy,
                wind: state.current.winds[state.current.throwIndex] ?? 0,
              }
            : null;
        }}
        onPointerUp={(event) => {
          const start = anchor.current;
          const cancelled = inCancelZone(event.clientY);
          anchor.current = null;
          aim.current = null;
          setCancelled(false);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          if (!start || locked || submitted.current || cancelled) return;
          if (state.current.phase !== BINTOSS_AIM) return;
          const point = worldPoint(event);
          throwWith({ dx: point.x - start.x, dy: point.y - start.y });
        }}
        onPointerCancel={(event) => {
          anchor.current = null;
          aim.current = null;
          setCancelled(false);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
      />
      </div>
      </ArcadeArenaSlot>
      <div
        ref={cancelZone}
        data-game-controls="cancel"
        // 17 Oct 2026 (display only): the "drag here to cancel" box is gone; its 72px strip still cancels a
        // throw dragged into it (the aim turns to its cancel look), over the fairground scene behind it.
        aria-label="Drag here to cancel"
        data-cancel-active={cancelHighlighted ? "" : undefined}
        className="h-[72px] shrink-0"
      />
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "bintoss") return null;
  const comeback = (puzzle.binRev ?? 0) >= BINTOSS_REV_COMEBACK;
  const result = replayBinTossRun(puzzle.seed, myAnswer ?? "", puzzle.binRev, comeback ? puzzleLevel(puzzle) : null, puzzle.swCalls);
  if (comeback) {
    // The gallery's reveal pills: baskets, called shots and bank points.
    const pills = [`${result.baskets} of ${BINTOSS_THROWS} in`, `${result.called ?? 0} called`, result.doubles !== undefined ? `${result.doubles} two-item call${result.doubles === 1 ? "" : "s"}` : `${result.bank ?? 0} bank points`];
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
        <div className="flex flex-wrap justify-center gap-2">
          {pills.map((pill) => (
            <span key={pill} className="whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-sm font-bold text-foreground">{pill}</span>
          ))}
        </div>
        <div className="flex shrink-0 justify-center gap-1.5">
          {result.results.map((scored, index) => (
            <span key={index} className="font-mono text-base font-bold" style={{ color: scored ? BINTOSS_BALL_COLOUR : BINTOSS_MISS_COLOUR }}>
              {scored ? "✓" : "✕"}
            </span>
          ))}
        </div>
        <p className="shrink-0 text-center text-sm text-muted-foreground">Same set-ups for everyone</p>
      </div>
    );
  }
  const throws = decodeBinTossRun(myAnswer ?? "").events.length;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <div className="flex shrink-0 justify-center gap-1.5">
        {Array.from({ length: BINTOSS_THROWS }, (_, index) => {
          const scored = result.results[index];
          return (
            <span
              key={index}
              className="font-mono text-base font-bold"
              style={{
                color:
                  scored === true
                    ? BINTOSS_BALL_COLOUR
                    : scored === false
                      ? BINTOSS_MISS_COLOUR
                      : "#F7F7F844",
              }}
            >
              {scored === true ? "✓" : scored === false ? "✕" : "·"}
            </span>
          );
        })}
      </div>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.baskets} / {result.throws} in the bucket
      </p>
      {result.hoops > 0 ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.swishes} / {result.hoops} hoop bonuses
        </p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {throws} throw{throws === 1 ? "" : "s"} taken · same winds for everyone
      </p>
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const binTossPuzzle: PuzzleDefinition = {
  key: "bintoss",
  name: gameDisplayName("bintoss"),
  category: "arcade",
  timeLimitMs: (BINTOSS_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "bintoss", seed: 1 }) satisfies BinTossPuzzleData,
  check: () => false,
  revealHeading: "Your throws",
  IntroExample,
  Stage,
  Reveal,
  // The page names no goal, so 150 of the stored 200 is the win; a loss is the last paper thrown ("rim") or the clock.
  roundEnd: arcadeRoundEnd<SwState>({
    outcome: (s) => (swSignedLook(s) ? swOutcome(s) : null),
    finishMs: SW_FINISH_MS,
    line: (run) => swResultLine(run.extra),
    Box: SwishBox,
  }),
};

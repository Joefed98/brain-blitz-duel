import { aimVector, directionOf, useGameKeys } from "@/lib/desktop";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { flightpathColour, flightpathInk } from "@/lib/arcade/flightpathPalette.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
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
  bullseyeCheckpoint,
  bullseyeDrag,

  bullseyeGame,
  bullseyeInitFor,
  bullseyeAimPointFor,
  bullseyeBoard,
  bullseyeIsBull,
  bullseyeTallRev,
  BULLSEYE_V8_LIFT,
  BULLSEYE_ARROWS,
  BULLSEYE_BG,
  BULLSEYE_CX,
  BULLSEYE_GOLD,
  BULLSEYE_CHECKPOINT_INTERVAL,
  BULLSEYE_OUTER_R,
  BULLSEYE_RING_VALUES,
  BULLSEYE_RING_STEP,
  BULLSEYE_RINGS,
  BULLSEYE_RUN_TICKS,
  type BullseyeState,
  BULLSEYE_WORLD_H,
  BULLSEYE_WORLD_W,
} from "@/lib/arcade/bullseye";
import { decodeBullseyeRun, encodeBullseyeRun, replayBullseyeRun } from "@/lib/duel/bullseye";
import { bullseyeArenaScene, bullseyeArenaSceneV8, bullseyeArtAim, drawBullseye, FP_VIEW_H } from "@/lib/arcade/bullseye.renderer";
import { fairTransform } from "@/lib/arcade/fairground.renderer";
import { bullseyeExtraSounds } from "@/lib/arcade/e5Sounds";
import { useFairSceneKey } from "@/components/puzzles/useFairSceneKey";
import { bullseyeSounds } from "@/lib/fx/gameSounds";
import { ARCADE_CRASH_FREEZE_MS, type BullseyePuzzleData } from "@/lib/duel/types";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { SceneFoot } from "@/components/puzzles/SceneFoot";
import { ACTION_HOLD } from "@/lib/arcade/action.renderer";
import { CardStill } from "@/components/puzzles/CardStill";
import { FlightpathBox } from "@/components/puzzles/boxes/FlightpathBox";
import { arcadeRoundEnd, WIN_SCORE } from "@/lib/roundEnd/types";
import { puzzleLevel } from "@/lib/levels/levels";
import {
  BULLSEYE_REV_COMEBACK, BULLSEYE_REV_SETS, BULLSEYE_REV_TRUE, FP_AIM_MAX, FP_ARROWS, FP_CHECKPOINT_INTERVAL, FP_DRAW, FP_DRAW_MAX, FP_INPUT_HOLD, FP_INPUT_RELEASE, FP_MIN_SHOT, FP_PER_END, FP_READY,
  fpCheckpoint, fpInit, fpLevelOf, type FpState,
} from "@/lib/arcade/flight10";
import { flightArtGame, fpBarHeight, fpNewView, fpSignedLook } from "@/lib/arcade/flight10.renderer";
import { drawFlightLook, FLIGHT_LOOK_ART, FP_FINISH_MS, fpOutcome, fpResultLine, fpWon } from "@/lib/arcade/flightLook.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { fpDrawPx, FP_AIM_DEADZONE, FP_AIM_GAIN } from "@/lib/arcade/flightLayout";
import { encodeFlight10Run, replayFlight10Run } from "@/lib/duel/flight10";
import { flight10Sounds } from "@/lib/fx/gameSounds";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";

/** Flightpath bullRev 10's world box for the pointer (the stage maps a touch to this box; the renderer fills the real slot). */
const FP_BOX_W = 390;
const FP_BOX_H = 792;
/** The signed look's pictures (public/sports/flightpath/). */
const FLIGHT_ART = { game: "flightpath", names: FLIGHT_LOOK_ART } as const;

/** The intro still: arrow 1 of a Normal deal on the signed field, the bow at rest and the target near. */
function IntroExample() {
  const view = useRef(fpNewView("normal")).current;
  return (
    <CardStill
      width={FP_BOX_W}
      height={FP_BOX_H}
      art={FLIGHT_ART}
      draw={(ctx, size) => drawFlightLook(ctx, { ...fpInit(2, "normal", BULLSEYE_REV_TRUE), tick: 60 }, size, view)}
      caption="Drag the dot onto the gold, hold until the ring closes, let go: the arrow hits the dot."
    />
  );
}

/** bullRev 12: the ticks before a lift whose drag is the finger leaving the glass, not aim. */
const FP_LIFT_TICKS = 2;
const clampAim = (v: number) => Math.max(-FP_AIM_MAX, Math.min(FP_AIM_MAX, Math.round(v)));

/**
 * Flightpath bullRev 10 (the comeback): one finger anywhere in the world. Pull down to draw (the draw only grows), move
 * to aim (across from the start, up and down from where the draw came full), hold still to steady, lift to shoot. The
 * stage sends what the finger holds whenever it changes by more than the deadzone (a still finger's tremor does not
 * reset the breath) and the release on lift; a lift with almost no pull shoots nothing.
 */
function Flight10Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BullseyePuzzleData | null = puzzle.type === "bullseye" ? puzzle : null;
  const level = fpLevelOf(puzzleLevel(puzzle));
  const view = useRef(fpNewView(level)).current;
  const game = useRef(flightArtGame(view, data?.bullRev)).current;
  const pull = useRef<{ from: { x: number; y: number }; fullY: number | null; draw: number; baseX: number; baseY: number; sent: { x: number; y: number }; aimX: number; aimY: number } | null>(null);
  const keyAim = useRef<{ x: number; y: number; on: boolean }>({ x: 0, y: 0, on: false });
  useEffect(() => preloadSportsSprites(FLIGHT_ART.game, FLIGHT_ART.names), []);
  const signed = (data?.bullRev ?? 0) >= BULLSEYE_REV_SETS;
  // The signed look fills the slot at its own size; the pointer keeps the box the 2D stage always measured it in, so a
  // pull and an aim ask for exactly the finger they always did.
  const box = () => (signed ? { width: FP_BOX_W, height: FP_BOX_H } : view.size);
  // (that box ends at the home bar; the scenery goes on under it)
  const tall = () => view.size.height / (view.size.height - (view.foot ?? 0));
  const toScreen = (x: number, y: number) => ({ x: (x * box().width) / FP_BOX_W, y: ((y * box().height) / FP_BOX_H) * tall() });

  // bullRev 12: a press anywhere draws the bow, the drag moves the dot and nothing else, the lift looses it.
  const trueSight = (data?.bullRev ?? 0) >= BULLSEYE_REV_TRUE;
  const drag = useRef<{ from: { x: number; y: number }; base: { x: number; y: number }; trail: { tick: number; x: number; y: number }[] } | null>(null);
  const aimBase = (s: FpState): { x: number; y: number } | null => {
    if (s.phase === FP_READY || s.phase === FP_DRAW) return { x: s.aimX, y: s.aimY };
    // Pressed while an arrow is on its way: the next one is drawn as soon as it is nocked.
    return s.setup.arrows[s.arrowIndex + 1]?.start ?? null;
  };
  const truePointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const p = toScreen(x, y);
    const s = view.last;
    if (kind === "down") {
      drag.current = null;
      const base = s && !s.ended ? aimBase(s) : null;
      if (!s || !base) return null;
      drag.current = { from: p, base, trail: [{ tick: s.tick, ...base }] };
      return { k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: base.x, c: base.y };
    }
    const d = drag.current;
    if (!d) return null;
    if (kind === "move") {
      const to = { x: clampAim(d.base.x + (p.x - d.from.x) * FP_AIM_GAIN), y: clampAim(d.base.y - (p.y - d.from.y) * FP_AIM_GAIN) };
      d.trail.push({ tick: s?.tick ?? 0, ...to });
      if (d.trail.length > 8) d.trail.shift();
      return { k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: to.x, c: to.y };
    }
    drag.current = null;
    // A finger rolls as it leaves the glass: what it did in its last two ticks is not aiming.
    const lift = s?.tick ?? 0;
    const at = d.trail.filter((q) => q.tick <= lift - FP_LIFT_TICKS).at(-1) ?? d.trail[0]!;
    return { k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: at.x, c: at.y };
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const p = toScreen(x, y);
    const s = view.last;
    const wh = box().height - fpBarHeight(box().height);
    if (kind === "down") {
      pull.current = null;
      view.finger = null;
      if (!s || s.ended || (s.phase !== FP_READY && s.phase !== FP_DRAW) || (p.y >= wh && !signed)) return null;
      const st = s.phase === FP_DRAW ? s : null;
      pull.current = { from: p, fullY: null, draw: st?.drawV ?? 0, baseX: st?.aimX ?? 0, baseY: st?.aimY ?? 0, sent: p, aimX: st?.aimX ?? 0, aimY: st?.aimY ?? 0 };
      view.finger = { from: p, to: p };
      return { k: FP_INPUT_HOLD, a: pull.current.draw, b: pull.current.aimX, c: pull.current.aimY };
    }
    const d = pull.current;
    if (!d) return null;
    view.finger = { from: d.from, to: p };
    const full = fpDrawPx(wh);
    const draw = Math.max(d.draw, Math.min(FP_DRAW_MAX, Math.round(((p.y - d.from.y) * FP_DRAW_MAX) / full)));
    if (draw >= FP_DRAW_MAX && d.fullY === null) d.fullY = p.y;
    const moved = Math.abs(p.x - d.sent.x) > FP_AIM_DEADZONE || Math.abs(p.y - d.sent.y) > FP_AIM_DEADZONE;
    if (moved || draw !== d.draw) {
      d.sent = p;
      d.aimX = clampAim(d.baseX + (p.x - d.from.x) * FP_AIM_GAIN);
      d.aimY = d.fullY === null ? d.baseY : clampAim(d.baseY - (p.y - d.fullY) * FP_AIM_GAIN);
    }
    d.draw = draw;
    if (kind === "move") return { k: FP_INPUT_HOLD, a: d.draw, b: d.aimX, c: d.aimY };
    pull.current = null;
    view.finger = null;
    // A lift with almost no pull shoots nothing (the bow stays nocked).
    if (d.draw < FP_MIN_SHOT) return null;
    return { k: FP_INPUT_RELEASE, a: d.draw, b: d.aimX, c: d.aimY };
  };

  return (
    <>
      {signed ? <SceneFoot view={view} /> : null}
      <ArcadeCanvasStage
        diagKey="bullseye"
        // The finish plays out on the field before the reveal (the shared round end takes this hold over once it runs).
        endHoldMs={(s) => (fpSignedLook(s as unknown as FpState) ? (fpWon(s as unknown as FpState) ? FP_FINISH_MS.win : FP_FINISH_MS.loss) : ACTION_HOLD)}
        label={`${gameDisplayName("bullseye")}: ${trueSight ? "drag to aim, hold until the ring closes, let go" : "pull down to draw, hold still, let go"}`}
        background="#2a3a1c"
        fitWorld
        portraitFill
        fillSlot
        renderAtCanvasSize={signed}
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={FP_BOX_W}
        worldH={FP_BOX_H}
        game={game as never}
        view3d="bullseye"
        sounds={flight10Sounds}
        checkpoint={fpCheckpoint as never}
        interval={FP_CHECKPOINT_INTERVAL}
        encodeRun={encodeFlight10Run}
        inputKind={FP_INPUT_HOLD}
        pointer={trueSight ? truePointer : pointer}
        cancelPointer={() => {
          pull.current = null;
          drag.current = null;
          view.finger = null;
        }}
        keys={(kind, key, send, state) => {
          // Space held draws in full and lifting it shoots; the arrow keys move the aim while it is held.
          const s = state as unknown as FpState;
          const k = keyAim.current;
          const by = trueSight ? 6 : 16;
          const step = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] }[key as "ArrowLeft"];
          if (step) {
            if (kind === "down" && k.on) {
              k.x = clampAim(k.x + step[0]!);
              k.y = clampAim(k.y + step[1]!);
              send({ k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: k.x, c: k.y });
            }
            return true;
          }
          if (key !== " ") return false;
          if (kind === "down" && !k.on && !s.ended && (s.phase === FP_READY || s.phase === FP_DRAW)) {
            k.on = true;
            k.x = s.phase === FP_DRAW || trueSight ? s.aimX : 0;
            k.y = s.phase === FP_DRAW || trueSight ? s.aimY : 0;
            send({ k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: k.x, c: k.y });
          } else if (kind === "up" && k.on) {
            k.on = false;
            send({ k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: k.x, c: k.y });
          }
          return true;
        }}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
    </>
  );
}

function Stage(props: PuzzleStageProps) {
  const rev = props.puzzle.type === "bullseye" ? (props.puzzle.bullRev ?? 0) : 0;
  return rev >= BULLSEYE_REV_COMEBACK ? <Flight10Stage {...props} /> : <LegacyStage {...props} />;
}

function LegacyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BullseyePuzzleData | null = puzzle.type === "bullseye" ? puzzle : null;
  const seed = data?.seed ?? 1;
  const fairSceneKey = useFairSceneKey();
  // bullRev 8 and 9: the taller range (lift px above the original top); every phone draws the stored revision's world.
  const lift = bullseyeTallRev(data?.bullRev) ? BULLSEYE_V8_LIFT : 0;
  const worldH = BULLSEYE_WORLD_H + lift;
  const boxH = lift ? FP_VIEW_H : worldH;

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const state = useRef<BullseyeState>(bullseyeInitFor(seed, data?.winds, data?.bullRev));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof bullseyeCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  /** Where the finger went down; the aim vector is measured from here. */
  const anchor = useRef<{ x: number; y: number } | null>(null);
  /** The launch a release right now would make. Render only. */
  const aim = useRef<{ vx: number; vy: number } | null>(null);
  const submitted = useRef(false);
  const endedAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);

  // Callbacks and the lock live in refs so the loop is never torn down and
  // restarted mid-run, which would lose the accumulator and drop sim ticks.
  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: the arrows (WASD) aim a virtual drag (its landing ring drawn as a drag's is), Space or Enter
  // shoots it through the same launch as a finger lifted.
  const keyAim = useRef(aimVector());
  useGameKeys((kind, key, event) => {
    const open = !lockedRef.current && !submitted.current && !bullseyeGame.isOver(state.current) && !anchor.current;
    if (key === " " || key === "Enter") {
      if (kind === "down" && !event.repeat && open) {
        const v = keyAim.current.show();
        aim.current = null;
        const launch = bullseyeDrag(v.dx, v.dy);
        if (launch) pending.current.push({ t: 0, k: 2, a: launch.vx, b: launch.vy, c: 0, d: 0 });
      }
      return true;
    }
    if (directionOf(key) === null) return false;
    if (kind === "down" && open) {
      keyAim.current.nudge(key, event.shiftKey);
      const v = keyAim.current.show();
      const preview = bullseyeDrag(v.dx, v.dy);
      aim.current = preview ? { vx: preview.vx, vy: preview.vy } : null;
    }
    return true;
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("bullseye", state.current, bullseyeGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeBullseyeRun({
      seed,
      claimedScore: bullseyeGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = bullseyeInitFor(seed, data?.winds, data?.bullRev);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    anchor.current = null;
    aim.current = null;
    submitted.current = false;
    endedAt.current = null;
    forceRedraw((n) => n + 1);
  }, [data?.winds, data?.bullRev, seed]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({ game: "bullseye" });
    const sounds = bullseyeSounds();
    const extra = bullseyeExtraSounds();
    let secondAt = last;
    let ticksThisSecond = 0;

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
        state.current = cut.state as BullseyeState;
        events.current = [];
        submitted.current = false;
      }

      if (!bullseyeGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        // Capped per frame; the time above the cap stays in the accumulator.
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // A release between ticks applies on the next tick, logged as that
          // sim tick — never a wall-clock reading.
          const queued = pending.current.shift() ?? null;
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          const before = state.current;
          recordInput(events.current, applied, bullseyeGame.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, bullseyeGame.inputRanges); }
          state.current = bullseyeGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (state.current.tick % BULLSEYE_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(bullseyeCheckpoint(state.current));
          }
          ticksThisSecond += 1;
          if (bullseyeGame.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, bullseyeGame.isOver(state.current));
      feedback(state.current, bullseyeGame.isOver(state.current));
      sounds.frame(state.current, !bullseyeGame.isOver(state.current));
      extra(state.current);

      const size = sizeCanvas();
      if (size) {
        const context = canvas.current?.getContext("2d");
        if (context) drawBullseye(context, state.current, size);
        if (context && aim.current && state.current.flightTick === 0) {
          // The dotted path and landing ring include the sway at the tick a
          // release would land on, so the player can time it.
          bullseyeArtAim(
            context,
            size,
            bullseyeAimPointFor(
              state.current,
              state.current.tick + 1,
              aim.current.vx,
              aim.current.vy,
            ),
            lift,
            state.current,
          );
        }
      }

      if (import.meta.env.DEV && time - secondAt >= 1000) {
        const rate = (ticksThisSecond * 1000) / (time - secondAt);
        console.log(
          `[bullseye] ${rate.toFixed(1)} sim ticks/s · tick ${state.current.tick}/${BULLSEYE_RUN_TICKS}`,
        );
        secondAt = time;
        ticksThisSecond = 0;
      }

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      if (bullseyeGame.isOver(state.current) && !submitted.current) {
        if (endedAt.current === null) endedAt.current = time;
        else if (time - endedAt.current >= ARCADE_CRASH_FREEZE_MS) finish();
      }
    };

    frame = arenaFrame(loop);
    return () => { cancelArenaFrame(loop, frame); sounds.stop(); };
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

  /** Canvas coordinates to world pixels, using the sim's own mapping. */
  const worldPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The stage's box (bullRev 8+: the darts stall's 390 × FP_VIEW_H view): a drag is measured at the box's own
    // scale, as before the stall's zoom (display only), so a throw lands where it always did.
    const { scale, offsetX, offsetY } = fairTransform({ width: box.width, height: box.height }, BULLSEYE_WORLD_W, boxH);
    const divisor = Math.max(scale, 0.0001);
    return {
      x: (event.clientX - box.left - offsetX) / divisor,
      y: (event.clientY - box.top - offsetY) / divisor - lift,
    };
  };

  if (!data) return null;

  return (
    <ArcadeArenaSlot width={BULLSEYE_WORLD_W} height={boxH} scene={lift ? bullseyeArenaSceneV8 : bullseyeArenaScene} sceneKey={fairSceneKey}>
      <div ref={wrap} data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden rounded-xl">
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: BULLSEYE_BG }}
          aria-label={gameDisplayName("bullseye")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || bullseyeGame.isOver(state.current)) return;
            // The anchor is wherever the finger went down; the aim is the drag from
            // it, so the predicted landing holds still when the finger does.
            anchor.current = worldPoint(event);
            aim.current = null;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const start = anchor.current;
            if (!start) return;
            const point = worldPoint(event);
            const preview = bullseyeDrag(point.x - start.x, point.y - start.y);
            aim.current = preview ? { vx: preview.vx, vy: preview.vy } : null;
          }}
          onPointerUp={(event) => {
            const start = anchor.current;
            anchor.current = null;
            aim.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            if (!start || locked || submitted.current) return;
            const point = worldPoint(event);
            const launch = bullseyeDrag(point.x - start.x, point.y - start.y);
            if (!launch) return;
            pending.current.push({ t: 0, k: 2, a: launch.vx, b: launch.vy, c: 0, d: 0 });
          }}
          onPointerCancel={(event) => {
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

function FlightPicture({ puzzle, myAnswer }: Pick<PuzzleRevealProps, "puzzle" | "myAnswer">) {
  if (puzzle.type !== "bullseye" || (puzzle.bullRev ?? 0) < BULLSEYE_REV_COMEBACK || !myAnswer) return null;
  const run = replayFlight10Run(puzzle.seed, myAnswer, puzzleLevel(puzzle), puzzle.bullRev);
  const { arrows } = run.state as FpState;
  return (
    <div className="flex flex-wrap justify-center gap-2" aria-label="Arrow rings by end">
      {Array.from({ length: Math.ceil(FP_ARROWS / FP_PER_END) }, (_, i) => (
        <span key={i} className="rounded-lg bg-black/30 px-2 py-1 font-mono text-sm font-bold">
          {Array.from({ length: FP_PER_END }, (_, j) => {
            const a = arrows[i * FP_PER_END + j];
            return a ? a.x10 ? "X" : String(a.ring) : "–";
          }).join(" ")}
        </span>
      ))}
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "bullseye") return null;
  if ((puzzle.bullRev ?? 0) >= BULLSEYE_REV_COMEBACK) {
    // The gallery's reveal pills: inner tens, hoops, calm ends; then every arrow's ring by end.
    const r = replayFlight10Run(puzzle.seed, myAnswer ?? "", puzzleLevel(puzzle), puzzle.bullRev);
    const arrows = (r.state as FpState).arrows;
    const pills = r.sets ? [`${r.total} of ${FP_ARROWS * 10} rings`, `${r.xs} inner ten${r.xs === 1 ? "" : "s"}`] : [`${r.xs} inner ten${r.xs === 1 ? "" : "s"}`, `${r.hoops} hoop${r.hoops === 1 ? "" : "s"}`, `${r.calm} calm end${r.calm === 1 ? "" : "s"}`];
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
        <div className="flex flex-wrap justify-center gap-2">
          {pills.map((pill) => (
            <span key={pill} className="whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-sm font-bold text-foreground">{pill}</span>
          ))}
        </div>
        {r.sets ? (
          // Each set's recap: its arrows, its rings out of 30, its X count and its grouping.
          <ul className="flex shrink-0 flex-col gap-1 text-sm text-foreground">
            {r.sets.map((set, n) => (
              <li key={n} className="flex flex-wrap justify-center gap-x-3">
                <span className="font-bold">Set {n + 1}</span>
                <span className="font-mono font-bold">{arrows.slice(n * FP_PER_END, n * FP_PER_END + FP_PER_END).map((a) => (a.x10 ? "X" : a.ring === 0 ? "M" : String(a.ring))).join(" ")}</span>
                <span>{set.rings} of 30 · {set.xs} X{set.xs === 1 ? "" : "s"}{set.group !== null ? ` · ${set.group} cm group` : ""}</span>
              </li>
            ))}
          </ul>
        ) : (
        <div className="flex shrink-0 flex-wrap justify-center gap-3">
          {Array.from({ length: FP_ARROWS / FP_PER_END }, (_, end) => (
            <span key={end} className="font-mono text-base font-bold text-foreground">
              {arrows.slice(end * FP_PER_END, end * FP_PER_END + FP_PER_END).map((a) => (a.x10 ? "X" : a.ring === 0 ? "M" : String(a.ring))).join(" ") || "-"}
            </span>
          ))}
        </div>
        )}
        <p className="shrink-0 text-center text-sm text-muted-foreground">{r.total} ring points · {arrows.length} of {FP_ARROWS} arrows · same range for everyone</p>
      </div>
    );
  }
  const result = replayBullseyeRun(puzzle.seed, myAnswer ?? "", puzzle.winds, puzzle.bullRev);
  const shots = decodeBullseyeRun(myAnswer ?? "").events.length;
  const size = BULLSEYE_OUTER_R * 2 + 12;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-auto w-full max-w-[180px] shrink-0"
        aria-hidden="true"
      >
        {Array.from({ length: BULLSEYE_RINGS }, (_, index) => BULLSEYE_RINGS - index).map(
          (ring) => (
            <circle
              key={ring}
              cx={size / 2}
              cy={size / 2}
              r={ring * BULLSEYE_RING_STEP}
              fill={flightpathColour(BULLSEYE_RING_VALUES[ring - 1] ?? 0)}
              opacity={ring <= 2 ? 0.9 : 0.3}
              stroke="#0B0B0FB0"
            />
          ),
        )}
        {result.hits.filter((hit) => hit.pop !== 1 || result.tuned === 1).map((hit, index) => {
          // Each hit is shown where it fell relative to the target it hit, so
          // every dart is comparable on one full-size ring set (balloon pops are listed below).
          const board = bullseyeBoard(result.state, hit.arrow);
          const scale = board.scalePct;
          const x = size / 2 + ((hit.x - (hit.tdx ?? 0) - BULLSEYE_CX) * 100) / scale;
          const y = size / 2 + ((hit.y - board.cy) * 100) / scale;
          return <circle key={index} cx={x} cy={y} r={5} fill={BULLSEYE_GOLD} stroke="#0B0B0F" />;
        })}
      </svg>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {puzzle.bullRev ? `${result.total} points` : `${result.total} / 100 rings`}
      </p>
      {puzzle.bullRev ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.innerBulls} inner bull{result.innerBulls === 1 ? "" : "s"} · {result.pops} of {result.balloons} balloons{result.tuned ? ` (+${result.balloonPoints})` : ""}
        </p>
      ) : null}
      {bullseyeTallRev(puzzle.bullRev) ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.hits.filter(bullseyeIsBull).length} bulls · best streak ×{bestStreak(result.hits)} · dead-centre {result.hits.filter((hit) => hit.dc === 1).length}
        </p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {shots} of {BULLSEYE_ARROWS} darts
      </p>
    </div>
  );
}

/** bullRev 8: the longest run of bulls in a row. */
function bestStreak(hits: readonly Parameters<typeof bullseyeIsBull>[0][]): number {
  let best = 0;
  let run = 0;
  for (const hit of hits) {
    run = bullseyeIsBull(hit) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const bullseyePuzzle: PuzzleDefinition = {
  key: "bullseye",
  name: gameDisplayName("bullseye"),
  category: "arcade",
  timeLimitMs: (BULLSEYE_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () =>
    ({
      type: "bullseye",
      seed: 1,
      winds: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    }) satisfies BullseyePuzzleData,
  check: () => false,
  revealHeading: "Your arrows",
  IntroExample,
  Stage,
  Reveal,
  RunPicture: FlightPicture,
  // The page names no goal, so 150 of the stored 200 is the win; a loss is the quiver spent ("wide") or the clock.
  roundEnd: arcadeRoundEnd<FpState>({
    outcome: (s) => (fpSignedLook(s) ? fpOutcome(s) : null),
    finishMs: FP_FINISH_MS,
    // A win on the clock (150 or more) is no loss: it keeps the reveal's own line.
    line: (run) => (run.score >= WIN_SCORE && run.extra["finished"] === false ? null : fpResultLine(run.extra)),
    Box: FlightpathBox,
  }),
};

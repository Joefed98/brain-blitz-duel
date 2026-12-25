import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { puzzleLevel, type Level } from "@/lib/levels/levels";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { CardStill } from "@/components/puzzles/CardStill";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { reactorSounds } from "@/lib/fx/gameSounds";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { inputAt, recordInput, MAX_CATCH_UP_TICKS, TICK_MS, type ArcadeInputEvent, type CanvasSize } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { drawingLive, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import {
  RC_CHECKPOINT_INTERVAL,
  RC_INPUT_HOLD,
  RC_INPUT_TAP,
  rcBit,
  rcCheckpoint,
  rcKeysMask,
  rcRules,
  rcWitnessInput,
  reactorGameFor,
  RC_KEY_COOL,
  RC_KEY_REFILL,
  RC_KEY_RODS,
  RC_KEY_START,
  RC_KEY_STEAM,
  RC_KEY_VENT,
  RC_REV_DEALT,
  RC_REV_PEAK,
  type RcState,
} from "@/lib/arcade/reactor";
import { drawReactor, rcKeyAt, rcLayout, rcTileAt } from "@/lib/arcade/reactor.renderer";
import { reactor2HoldMs, reactor2KeyAt, reactor2Layout, reactor2TileAt, REACTOR2_FOOT, REACTOR_FINISH_LOSS_MS, REACTOR_FINISH_WIN_MS } from "@/lib/arcade/reactor2.renderer";
import { ReactorBox } from "@/components/joulz/ReactorBox";
import { reactorBoxLine } from "@/components/joulz/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { encodeReactorRun, replayReactorRun } from "@/lib/duel/reactor";
import { REACTOR_TIME_MS, type ReactorPuzzleData } from "@/lib/duel/types";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** The world the reveal, the intro and the demo draw at (the stage draws at its own slot's size). */
export const RC_WORLD_W = 390;
export const RC_WORLD_H = 660;

/** Laptop keys (desktopKeys.ts): A S D hold Rods, Coolant, Vent; Q W E hold Steam, Refill, Start; 1–6 run a step. */
const KEY_HOLDS: Record<string, number> = {
  a: RC_KEY_RODS,
  s: RC_KEY_COOL,
  d: RC_KEY_VENT,
  q: RC_KEY_STEAM,
  w: RC_KEY_REFILL,
  e: RC_KEY_START,
};

/**
 * The intro still: a real frame of the run on Hard (four of the six machines and a live alarm), the witness's own
 * hands at the keys so the picture shows play rather than an idle board.
 */
function IntroExample({ level }: { level?: Level | null }) {
  // The card shows the level being dealt (its systems and keys), as the badge above it says.
  const game = reactorGameFor(level ?? "normal", RC_REV_DEALT);
  return (
    <CardStill
      width={RC_WORLD_W}
      height={RC_WORLD_H}
      shownW={210}
      caption="Hold a key to move its system. Keep every gauge and machine in its green band, and tap each alarm's steps in order."
      draw={(ctx, size) => {
        let s = game.init(7);
        while (s.tick < 560 && !game.isOver(s)) s = game.step(s, rcWitnessInput(s));
        // Drawn at the world's size and scaled into the card, so the keys keep their phone proportions.
        ctx.save();
        ctx.scale(size.width / RC_WORLD_W, size.height / RC_WORLD_H);
        drawReactor(ctx, s, { width: RC_WORLD_W, height: RC_WORLD_H });
        ctx.restore();
      }}
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: ReactorPuzzleData | null = puzzle.type === "reactor" ? puzzle : null;
  const seed = data?.seed ?? 1;
  const level = puzzleLevel(data);
  const game = useMemo(() => reactorGameFor(level, data?.reactorRev), [level, data?.reactorRev]);

  /** The December 2026 look (reactorRev 2): its own layout, touches and finish. */
  const signed = data?.reactorRev === RC_REV_PEAK;

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<RcState>(game.init(seed));
  useLiveScorePublisher(() => game.score(state.current));
  useFollowLog(() => ({ tick: state.current.tick, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof rcCheckpoint>[]>([]);
  /** Each finger (and laptop key) down, holding its own key until it lifts: two thumbs, two keys. */
  const holds = useRef(new Map<number | string, number>());
  /** Step tiles tapped, waiting for a tick of their own (one event a tick). */
  const taps = useRef<number[]>([]);
  /** The held set the sim was last told about. */
  const sent = useRef(0);
  const submitted = useRef(false);
  const size = useRef<CanvasSize>({ width: RC_WORLD_W, height: RC_WORLD_H });
  const [, forceRedraw] = useState(0);
  const [screen, setScreen] = useState<HTMLElement | null>(null);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encodeRaw = (): string =>
    encodeReactorRun(
      { seed, claimedScore: game.score(state.current), events: events.current, endTick: state.current.tick, checkpoints: checkpoints.current },
    );
  const encode = (): string => appendClientCounters(encodeRaw(), arcadeCounters("reactor", state.current, game.score(state.current)));

  useEffect(() => {
    state.current = game.init(seed);
    events.current = [];
    checkpoints.current = [];
    holds.current.clear();
    taps.current = [];
    sent.current = 0;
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
    const feedback = arcadeFeedback({ game: "reactor", combo: false });
    const sounds = reactorSounds();
    const keysMask = rcKeysMask(level, data.reactorRev);
    let endedAt: number | null = null;
    let endHold = 0;
    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      submitRef.current(encode());
    };
    const heldMask = (): number => {
      let m = 0;
      for (const k of holds.current.values()) m |= rcBit(k);
      return m & keysMask;
    };

    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as RcState;
        events.current = [];
        submitted.current = false;
      }

      if (!game.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          const t = state.current.tick + 1;
          // One event a tick, logged on the tick it applies: a change of the held keys first, then a queued step tap.
          const mask = heldMask();
          if (mask !== sent.current) {
            if (recordInput(events.current, { t, k: RC_INPUT_HOLD, a: mask, b: 0, c: 0, d: 0 }, game.inputRanges)) sent.current = mask;
          } else if (taps.current.length > 0) {
            const tile = taps.current.shift()!;
            if (state.current.alarm >= 0) recordInput(events.current, { t, k: RC_INPUT_TAP, a: tile, b: 0, c: 0, d: 0 }, game.inputRanges);
          }
          {
            const audit = auditEventAt(t);
            if (audit) recordInput(events.current, audit, game.inputRanges);
          }
          state.current = game.step(state.current, inputAt(events.current, t));
          if (state.current.tick % RC_CHECKPOINT_INTERVAL === 0) checkpoints.current.push(rcCheckpoint(state.current));
          if (game.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, game.isOver(state.current));
      feedback(state.current, game.isOver(state.current));
      sounds.frame(state.current, !game.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const sz = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (sz && context) hudDraw(() => drawingLive(() => drawReactor(context, state.current, sz)));
      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }
      if (game.isOver(state.current)) {
        if (endedAt === null) {
          endedAt = time;
          endHold = holdRoundEnd(state.current, signed ? reactor2HoldMs(state.current) : finishPlaqueHoldMs("reactor"));
          if (!submitted.current) draftRef.current?.(encode());
        }
        if (time - endedAt >= endHold) finish();
      }
      frameTiming.end();
    };

    const blocked = () => lockedRef.current || submitted.current || game.isOver(state.current);
    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const hold = KEY_HOLDS[key];
      if (hold !== undefined && (keysMask & rcBit(hold)) !== 0) {
        event.preventDefault();
        if (!blocked() && !event.repeat) holds.current.set(`key-${key}`, hold);
        return;
      }
      const digit = Number(key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= rcRules(level, data.reactorRev).steps) {
        event.preventDefault();
        if (!blocked() && !event.repeat && state.current.alarm >= 0) taps.current.push(digit - 1);
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      holds.current.delete(`key-${event.key.toLowerCase()}`);
    };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);

    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      sounds.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, seed, game]);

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
    size.current = { width, height };
    return size.current;
  };

  // The room's floor under the board, behind the play column (as an arena scene is).
  useEffect(() => setScreen(wrap.current?.closest<HTMLElement>("[data-arcade-play]") ?? null), []);

  if (!data) return null;

  const pointAt = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const press = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    if (locked || submitted.current || game.isOver(state.current)) return;
    const { x, y } = pointAt(event);
    const { width, height } = size.current;
    const { sys } = rcRules(level, data.reactorRev);
    const layout = signed ? null : rcLayout(width, height, sys);
    const layout2 = signed ? reactor2Layout(width, height, sys) : null;
    const key = layout2 ? reactor2KeyAt(layout2, x, y) : rcKeyAt(layout!, x, y);
    if (key !== null) {
      holds.current.set(event.pointerId, key);
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    const tile = layout2 ? reactor2TileAt(layout2, state.current, x, y) : rcTileAt(layout!, state.current, x, y);
    if (tile !== null) taps.current.push(tile);
  };
  const release = (event: React.PointerEvent<HTMLCanvasElement>) => {
    holds.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <ArcadeArenaSlot portraitFill={!signed} width={RC_WORLD_W} height={RC_WORLD_H}>
      <div ref={wrap} data-play-area="" data-fill-slot="" data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden" style={NO_SCROLL_STYLE}>
        <canvas
          role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: "transparent", ...NO_SCROLL_STYLE }}
          aria-label={`${gameDisplayName("reactor")}: hold a key to move a system, tap the alarm's steps in order`}
          onPointerDown={press}
          onPointerUp={release}
          onPointerCancel={release}
          onContextMenu={(event) => event.preventDefault()}
        />
      </div>
      {signed && screen ? createPortal(<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-20 portrait:block" style={REACTOR2_FOOT} />, screen) : null}
    </ArcadeArenaSlot>
  );
}

/** The run in one line (the reveal and the round summaries). */
export function reactorLine(r: { meltdown: boolean; endedSeconds: number; cleanAlarms: number; alarms: number; systems: number }): string {
  const head = r.meltdown ? `Meltdown at ${r.endedSeconds.toFixed(1)}s` : "Reactor held to the buzzer";
  return `${head} · ${r.cleanAlarms} of ${r.alarms} alarms clean`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "reactor") return null;
  const result = replayReactorRun(puzzle.seed, myAnswer ?? "", puzzle.reactorRev, puzzleLevel(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{reactorLine(result)}</p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {result.parts.map((p) => `${p.label} ${p.points}`).join(" · ")}
      </p>
    </div>
  );
}

/** The seed is dealt on the server (one proved to reach 200); every run is replayed there for scoring. */
export const reactorPuzzle: PuzzleDefinition = {
  key: "reactor",
  name: gameDisplayName("reactor"),
  category: "arcade",
  timeLimitMs: REACTOR_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "reactor", seed: 1, reactorRev: RC_REV_DEALT }) satisfies ReactorPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  /** The finish is drawn by reactor2.renderer.ts on the round end's moment; reactorRev 1's rounds end as they did. */
  roundEnd: arcadeRoundEnd<RcState>({
    outcome: (s) => (s.rev < RC_REV_PEAK ? null : s.ended === 2 ? { result: "loss", cause: "meltdown" } : { result: "win" }),
    finishMs: { win: REACTOR_FINISH_WIN_MS, loss: REACTOR_FINISH_LOSS_MS },
    Box: ReactorBox,
    line: reactorBoxLine,
  }),
  IntroExample,
  Stage,
  Reveal,
};

import { pinballAmbient } from "@/lib/arcade/arenaFills.renderer";
import { puzzleLevel } from "@/lib/levels/levels";
import { RETRO_PAYOFF_MS, retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { pinballOutcome, PINBALL_FINISH_MS } from "@/lib/arcade/pinballSigned.renderer";
import { signedEndHoldMs } from "@/lib/arcade/signedEnd.renderer";
import { PinballBox } from "@/components/roundEnd/retro/PinballBox";
import { pinballBoxLine } from "@/components/roundEnd/retro/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { pinballGlowFill, PIN_COLOURS } from "@/lib/arcade/pinball.renderer";
import { pinball4Scene, pinballArtGameForAny, pinballWorldHFor } from "@/lib/arcade/pinball4.renderer";
import { pinballGameForAny, pinCheckpointAny, PIN_REV_BUILD, PIN_REV_CALLS, PIN_REV_PLUNGER, PIN_REV_TALL, pinBallsOf, type Pin4State } from "@/lib/arcade/pinball4";
import { pinballSounds } from "@/lib/fx/gameSounds";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { inputAt, recordInput } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { pinCallLetters } from "@/lib/arcade/pinballCalls";
import { useEffect, useRef, useState, useMemo } from "react";

import { MAX_CATCH_UP_TICKS, TICK_MS, type ArcadeInputEvent, type CanvasSize } from "@/lib/arcade/engine";
import {
  PIN_BALLS,
  PIN_CHECKPOINT_INTERVAL,
  PIN_INPUT_FLIPPERS,
  PIN_INPUT_PLUNGER,
  pinIsExpanded,
  PIN_WORLD_W,
  type PinState,
} from "@/lib/arcade/pinball";
import { replayPinballRun, encodePinballRun } from "@/lib/duel/pinball";
import { pinHeldTracker, pinPlungerTracker, pinSideOf } from "@/lib/arcade/pinballInput";
import { PINBALL14_TIME_MS, type PinballPuzzleData } from "@/lib/duel/types";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** Fixed intro still: two flippers under a bumper, a drop target row and a ball. */
/**
 * The intro still (the Retro overhaul, 15 Nov 2026: a real frame of today's game, not an old drawing): the dealt
 * stamp's own renderer a few seconds into a fixed seed's run, the table before the launch.
 */
function IntroExample() {
  return (
    <ArtStill
      game={pinballArtGameForAny(PIN_REV_BUILD)}
      worldW={PIN_WORLD_W}
      worldH={pinballWorldHFor(PIN_REV_BUILD)}
      ticks={30}
      input={null}
      caption="Pull down and let go to launch. The side you pull lights a ramp: make it, then the other."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: PinballPuzzleData | null = puzzle.type === "pinball" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // One game object per stamp and level (stage 3 of the Retro overhaul: a level wraps init).
  const level = puzzleLevel(data);
  const game = useMemo(() => pinballGameForAny(data?.pinRev, level), [data?.pinRev, level]);
  const art = useMemo(() => pinballArtGameForAny(data?.pinRev, level), [data?.pinRev, level]);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<PinState>(game.init(seed));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => game.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof pinCheckpointAny>[]>([]);
  /** Fingers (and keys) down, each holding its own side; several at once (pinballInput.ts). */
  const thumbs = useRef(pinHeldTracker());
  /** pinRev 13: the thumbs on the plunger. A touch while a ball waits pulls it; any other touch is a flipper. */
  const plunger = useRef(pinPlungerTracker());
  /** Every finger down, whichever of the two has it, and whether the plunger had them last. */
  const fingers = useRef(new Map<number, { side: number; y: number }>());
  const wasPulling = useRef(false);
  const pulling = () => Boolean((state.current as Partial<Pin4State>).plunge) && !state.current.live;
  /** The held set the sim was last told about. */
  const sent = useRef(0);
  const submitted = useRef(false);
  const [, forceRedraw] = useState(0);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string => appendClientCounters(encodeRaw(), arcadeCounters("pinball", state.current, game.score(state.current)));
  const encodeRaw = (): string =>
    encodePinballRun({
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
    thumbs.current.clear();
    plunger.current.clear();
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
    const feedback = arcadeFeedback({ game: "pinball" });
    const sounds = pinballSounds();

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
        state.current = cut.state as PinState;
        events.current = [];
        submitted.current = false;
      }

      if (!game.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // One event a tick, only when the held set changes; logged on the tick it applies.
          // A thumb still down as the ball leaves holds its flipper, and one still down as the plunger comes back may pull it.
          if (pulling() !== wasPulling.current) {
            wasPulling.current = pulling();
            for (const [id, f] of fingers.current) {
              if (wasPulling.current) plunger.current.down(id, f.side, f.y);
              else thumbs.current.down(id, f.side);
            }
          }
          const mask = thumbs.current.takeTick();
          if (mask !== sent.current) {
            const event = { t: state.current.tick + 1, k: PIN_INPUT_FLIPPERS, a: mask, b: 0, c: 0, d: 0 };
            if (recordInput(events.current, event, game.inputRanges)) sent.current = mask;
          } else if (pulling()) {
            const p = plunger.current.takeTick();
            if (p) recordInput(events.current, { t: state.current.tick + 1, k: PIN_INPUT_PLUNGER, a: p.pull, b: p.sides, c: p.go, d: 0 }, game.inputRanges);
          } else plunger.current.clear(); // the ball is away: a thumb that landed as it left pulls nothing later
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, game.inputRanges); }
          state.current = game.step(state.current, inputAt(events.current, state.current.tick + 1));
          if (state.current.tick % PIN_CHECKPOINT_INTERVAL === 0) checkpoints.current.push(pinCheckpointAny(state.current));
          if (game.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, game.isOver(state.current));
      feedback(state.current, game.isOver(state.current));
      sounds.frame(state.current, !game.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context) hudDraw(() => art.draw(context, state.current, size));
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
          // pinRev 13: its signed finish, then RUN BANKED.
          const ended = state.current as Pin4State;
          endHold = holdRoundEnd(state.current, ended.plunge ? signedEndHoldMs(pinballOutcome(ended), PINBALL_FINISH_MS) : retroFinishHoldMs("pinball"));
          if (!submitted.current) draftRef.current?.(encode());
        }
        if (time - endedAt >= endHold) finish();
      }
      frameTiming.end();
    };

    // Keyboard flippers for laptops: left/right arrows or Z and M.
    const keySide = (key: string): number | null => (key === "ArrowLeft" || key === "z" || key === "Z" ? 0 : key === "ArrowRight" || key === "m" || key === "M" ? 1 : null);
    const onKey = (down: boolean) => (event: KeyboardEvent) => {
      // The plunger: down and up move it a lane, then a flipper key launches as it lifts.
      if ((state.current as Partial<Pin4State>).plunge && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        event.preventDefault();
        if (down && pulling() && !lockedRef.current && !submitted.current) plunger.current.lane(event.key === "ArrowDown" ? 1 : -1);
        return;
      }
      const side = keySide(event.key);
      if (side === null) return;
      event.preventDefault();
      if (down) {
        if (lockedRef.current || submitted.current) return;
        if (pulling()) {
          if (!event.repeat) plunger.current.keyDown(side);
        } else thumbs.current.down(`key${side}`, side);
      } else {
        plunger.current.keyUp(side);
        thumbs.current.up(`key${side}`);
      }
    };
    const keyDown = onKey(true);
    const keyUp = onKey(false);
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

  /** A height on the screen in table px (the table is drawn at the box's full width). */
  const tableY = (clientY: number) => (clientY * PIN_WORLD_W) / Math.max(1, wrap.current?.getBoundingClientRect().width ?? PIN_WORLD_W);
  const drag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const f = fingers.current.get(event.pointerId);
    if (f) f.y = tableY(event.clientY);
    plunger.current.move(event.pointerId, tableY(event.clientY));
  };
  const press = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    if (locked || submitted.current || game.isOver(state.current)) return;
    // Each finger holds the half it went down on until it lifts: two fingers, two flippers.
    const box = wrap.current?.getBoundingClientRect();
    const side = pinSideOf(box, event.clientX);
    fingers.current.set(event.pointerId, { side, y: tableY(event.clientY) });
    if (pulling()) plunger.current.down(event.pointerId, side, tableY(event.clientY));
    else thumbs.current.down(event.pointerId, side);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const release = (event: React.PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(event.pointerId);
    thumbs.current.up(event.pointerId);
    // A touch the phone takes away springs the plunger back; only a lifted thumb lets it go.
    if (event.type === "pointercancel") plunger.current.cancel(event.pointerId);
    else plunger.current.up(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <ArcadeArenaSlot width={PIN_WORLD_W} height={pinballWorldHFor(data.pinRev)} scene={pinIsExpanded(data.pinRev) ? pinball4Scene : pinballGlowFill} ambient={pinIsExpanded(data.pinRev) ? undefined : pinballAmbient} playCentre>
      <div ref={wrap} data-retro-view={data.pinRev === 10 || data.pinRev === PIN_REV_CALLS || data.pinRev === PIN_REV_TALL || data.pinRev === PIN_REV_PLUNGER || data.pinRev === PIN_REV_BUILD ? "pinball" : undefined} data-fill-slot={data.pinRev === PIN_REV_TALL || data.pinRev === PIN_REV_PLUNGER || data.pinRev === PIN_REV_BUILD ? "" : undefined} data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden" style={NO_SCROLL_STYLE}>
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: "#000000", ...NO_SCROLL_STYLE }}
          aria-label={`${gameDisplayName("pinball")}: hold the left or right half to flip${data.pinRev === PIN_REV_PLUNGER || data.pinRev === PIN_REV_BUILD ? "; pull down and let go to launch" : ""}`}
          onPointerDown={press}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
          onContextMenu={(event) => event.preventDefault()}
        />
      </div>
    </ArcadeArenaSlot>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "pinball") return null;
  const result = replayPinballRun(puzzle.seed, myAnswer ?? "", puzzle.pinRev, puzzleLevel(puzzle));
  // pinRev 11 (the calls): what the run made of the table; the score and its parts are the server's (AnswerReveal).
  const state = result.state as Pin4State;
  if (state.call) {
    const line = "shrink-0 text-center font-mono text-base text-muted-foreground";
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
        <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
          {state.call.called} called ramps · {state.call.lr + state.call.rl} combinations
        </p>
        <p className={line}>
          {pinCallLetters(state)} of 5 letters · {result.skills} skill shots · {result.multiballs} multiball · {result.jackpots} jackpots
        </p>
        <p className={line}>
          {result.bumps} bumper hits · {state.slings} slingshot hits · {result.spins} spins
        </p>
        <p className={line}>{result.calls?.done ? `Every objective made in ${result.endedSeconds.toFixed(1)}s` : result.ballsLeft > 0 ? `${result.ballsLeft} of ${pinBallsOf(state)} balls left at the buzzer` : `Every ball drained at ${result.endedSeconds.toFixed(1)}s`}</p>
      </div>
    );
  }
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.points.toLocaleString("en-GB")} table points{(result.state as Partial<Pin4State>).rev6 ? "" : ` · ×${result.mult}`}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {result.bumps} bumper hits · {result.drops} targets · {result.spins} spins
      </p>
      {pinIsExpanded(puzzle.pinRev) ? (
        <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
          {result.ramps} ramps · {(result.state as Partial<Pin4State>).rev6 ? `${result.combos} combos · ` : ""}{result.multiballs} multiball · {result.jackpots} jackpots · {result.skills} skill shots
        </p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {result.ballsLeft > 0 ? `${result.ballsLeft} of ${PIN_BALLS} balls left at the buzzer` : `All ${PIN_BALLS} balls drained at ${result.endedSeconds.toFixed(1)}s`}
      </p>
    </div>
  );
}

/** The table is fixed; every run is replayed on the server for scoring. */
export const pinballPuzzle: PuzzleDefinition = {
  key: "pinball",
  name: gameDisplayName("pinball"),
  category: "arcade",
  // pinRev 5's 90 s run (older rounds run 60 s and end there; their clock shows the extra 30 s unused, as Tempo's beatRev 9).
  // The clock of stored rounds without their own; pinRev 14 carries its own (PINBALL14_TIME_MS).
  timeLimitMs: 93_000,
  revealMs: 6_000,
  generate: () => ({ type: "pinball", seed: 1, pinRev: PIN_REV_BUILD, timeLimitMs: PINBALL14_TIME_MS }) satisfies PinballPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: arcadeRoundEnd<Pin4State>({
    outcome: (s) => (s.plunge ? pinballOutcome(s) : null),
    finishMs: PINBALL_FINISH_MS,
    Box: PinballBox,
    // The stored parts in the signed picture's four pairs (pinRev 14's ball bonus beside multiball and the jackpots), so the bumpers add up to the stored score.
    boxParts: [
      { name: "Table + skill", of: ["General table", "Skill shots"] },
      { name: "Letters + drops", of: ["Letters", "Drop targets"] },
      { name: "Ramps + combos", of: ["Called ramps", "Combinations"] },
      { name: "Multi + bonus", of: ["Multiball", "Jackpots", "Ball bonus"] },
    ],
    marquee: true,
    line: pinballBoxLine,
  }),
};

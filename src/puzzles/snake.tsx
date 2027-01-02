import { RETRO_PAYOFF_MS, retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { useGameKeys, directionOf } from "@/lib/desktop";
import { puzzleLevel } from "@/lib/levels/levels";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { isSnakeLoops, snakeLoopsScore } from "@/lib/arcade/snakeLoops";
import { METEOR_FINISH_MS } from "@/lib/arcade/meteorLoops.renderer";
import { isMeteorRush, meteorRushScore, SNAKE_REV_RUSH } from "@/lib/arcade/meteorRush";
import { meteorView, setMeteorView, type MeteorView } from "@/lib/arcade/meteorView";
import { METEOR_DRUM_ENABLED } from "@/config/meteorDrumConfig";
import { Segmented } from "@/design/components/Segmented";
import { retroFoot } from "@/lib/arcade/retroFoot.renderer";
import { arcadeRoundEnd, scoreOutcome } from "@/lib/roundEnd/types";
import { SnakeBox } from "./snakeBox";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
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
  snakeCheckpoint,
  snakeGameFor,
  SNAKE_BG,
  SNAKE_BODY,
  SNAKE_CHECKPOINT_INTERVAL,
  SNAKE_HEAD,
  SNAKE_INPUT_TURN,
  SNAKE_RUN_TICKS,
  SNAKE_SWIPE_PX,
  type SnakeState,
  snakeWorldHForRev,
  snakeWorldWForRev,
  snakeV9Bonus,
} from "@/lib/arcade/snake";
import { expansionSounds } from "@/lib/fx/expansionSounds";
import { decodeSnakeRun, encodeSnakeRun, replaySnakeRun } from "@/lib/duel/snake";
import { ARCADE_CRASH_FREEZE_MS, type SnakePuzzleData } from "@/lib/duel/types";
import { snakeArtGame, snakeScene } from "@/lib/arcade/snake.renderer";
import { snakeSounds } from "@/lib/fx/gameSounds";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { useDesktopPresentation } from "@/lib/desktopPresentation";
import { arenaDelta, arenaSize } from "@/components/puzzles/tapMapping";
import { snakeTurnOfDirection, snakeTurnOfSwipe, type SnakeTurn } from "@/lib/arcade/snakeTurns";
import { UPRIGHT_ON_TURNED, withUprightText } from "@/lib/arcade/uprightText";
import { withUprightSprites } from "@/lib/arcade/uprightSprites";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** The signed looks (snakeRev 18 on) fill the whole slot. */
const fills = (s: SnakeState): boolean => isSnakeLoops(s) || isMeteorRush(s);

/**
 * The intro still (the Retro overhaul, 15 Nov 2026: a real frame of today's game, not an old drawing): the dealt
 * stamp's own renderer a few seconds into a fixed seed's run, with no input, the comet heading off.
 */
function IntroExample() {
  return METEOR_DRUM_ENABLED ? <ViewChoice /> : <Still draw={snakeArtGame.draw} />;
}

type Drum = typeof import("@/lib/arcade/meteorDrum.renderer");
/** The drum's own chunk, loaded only where the switch is on. */
const loadDrum = (): Promise<Drum> => import("@/lib/arcade/meteorDrum.renderer");

/** Flat or Drum, for Joe to play side by side (src/config/meteorDrumConfig.ts): the same board, rules and score. */
function ViewChoice() {
  const [view, setView] = useState<MeteorView>(meteorView);
  const [drum, setDrum] = useState<Drum | null>(null);
  useEffect(() => void loadDrum().then(setDrum), []);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Segmented<MeteorView>
        label="Meteor's board"
        value={view}
        options={[{ value: "flat", label: "Flat" }, { value: "drum", label: "Drum" }]}
        onChange={(next) => {
          setMeteorView(next);
          setView(next);
        }}
      />
      <Still key={`${view}${drum ? 1 : 0}`} draw={view === "drum" && drum ? drum.drawMeteorDrum : snakeArtGame.draw} />
    </div>
  );
}

function Still({ draw }: { draw: typeof snakeArtGame.draw }) {
  const game = { ...snakeGameFor(SNAKE_REV_RUSH), draw };
  return (
    <ArtStill
      game={game}
      worldW={snakeWorldWForRev(SNAKE_REV_RUSH)}
      worldH={snakeWorldHForRev(SNAKE_REV_RUSH)}
      ticks={105}
      input={null}
      caption="Swipe to turn. Reach each star fast; pass right beside a rock or your tail for a burst of speed."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: SnakePuzzleData | null = puzzle.type === "snake" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // One game object per stamp and level (stage 3 of the Retro overhaul: a level wraps init; a new object each render
  // would restart the run).
  const snakeGame = useMemo(() => snakeGameFor(data?.snakeRev, puzzleLevel(data)), [data?.snakeRev, puzzleLevel(data)]);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<SnakeState>(snakeGame.init(seed));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => snakeGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof snakeCheckpoint>[]>([]);
  const pending = useRef<number[]>([]);
  const anchor = useRef<{ x: number; y: number; id: number } | null>(null);
  const submitted = useRef(false);
  const deadAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);
  // snakeRev 18 on: the picture runs on to the foot of the screen.
  // The drum (off, meteorDrumConfig.ts): the same state drawn as a tube, with the swipe turned to match.
  const drum = useRef<Drum | null>(null);
  useEffect(() => {
    if (METEOR_DRUM_ENABLED && meteorView() === "drum") void loadDrum().then((d) => { drum.current = d; });
  }, []);
  const onDrum = () => (drum.current && isMeteorRush(state.current) && !turnedRef.current ? drum.current : null);
  const foot = useMemo(() => retroFoot<SnakeState>((ctx, s, size) => (onDrum()?.drawMeteorDrum ?? snakeArtGame.draw)(ctx, s, size)), []);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // The landscape board (P4 desktop size PR 2; lib/gameFrame/landscape.ts): the world drawn turned in the rotor. Keys
  // arrive turned back already (useGameKeys), swipes go back through arenaDelta, and text is drawn upright.
  const turnedRef = useRef(false);
  turnedRef.current = useDesktopPresentation().rotate;
  // Desktop keys: the arrows (WASD) are the four swipe turns.
  useGameKeys((kind, key, event) => {
    const open = () => !lockedRef.current && !submitted.current && !snakeGame.isOver(state.current);
    const dir = directionOf(key);
    if (!dir) return false;
    if (kind === "down" && !event.repeat && open()) queueTurn(snakeTurnOfDirection(dir));
    return true;
  });
  /** Queues a turn for the next tick (and, for checks only, onto `window.__duelzPayloads` when a page set it). */
  const queueTurn = (asked: SnakeTurn) => {
    // The turn as the view shows it: the drum's board stands a quarter round.
    const turn = onDrum()?.drumTurn(asked) ?? asked;
    pending.current.push(turn);
    const probe = typeof window !== "undefined" ? (window as unknown as { __duelzPayloads?: unknown[] }).__duelzPayloads : undefined;
    if (Array.isArray(probe)) probe.push({ k: SNAKE_INPUT_TURN, a: turn });
  };
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("snake", state.current, snakeGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeSnakeRun({
      seed,
      claimedScore: snakeGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = snakeGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    anchor.current = null;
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
    const feedback = arcadeFeedback({ game: "snake" });
    const sounds = snakeSounds();
    // snakeRev 9's features (older rounds keep every counter at 0, so they stay silent).
    const featureSounds = expansionSounds<SnakeState>([
      { count: (s) => s.goldsEaten ?? 0, sound: "chime" },
      { count: (s) => s.warpsUsed ?? 0, sound: "zap", volume: 0.8 },
      { count: (s) => ((s.combo ?? 0) >= 3 ? s.comboPts ?? 0 : 0), sound: "ding", volume: 0.7 },
      // snakeRev 11: a lane ride scores once it reaches its length (laneRides); older rounds every 4 squares.
      { count: (s) => (s.std ? s.laneRides ?? 0 : Math.trunc((s.laneCells ?? 0) / 4)), sound: "tick", volume: 0.5 },
    ]);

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
        state.current = cut.state as SnakeState;
        events.current = [];
        submitted.current = false;
      }

      if (!snakeGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          const turn = pending.current.shift();
          const applied: ArcadeInputEvent | null =
            turn === undefined
              ? null
              : { t: state.current.tick + 1, k: SNAKE_INPUT_TURN, a: turn, b: 0, c: 0, d: 0 };
          recordInput(events.current, applied, snakeGame.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, snakeGame.inputRanges); }
          state.current = snakeGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (state.current.tick % SNAKE_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(snakeCheckpoint(state.current));
          }
          if (snakeGame.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, snakeGame.isOver(state.current));
      feedback(state.current, snakeGame.isOver(state.current));
      sounds.frame(state.current, !snakeGame.isOver(state.current) && !lockedRef.current);
      featureSounds(state.current, !snakeGame.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context)
        hudDraw(() => withUprightSprites(turnedRef.current ? UPRIGHT_ON_TURNED : 0, () => withUprightText(context, turnedRef.current ? UPRIGHT_ON_TURNED : 0, () => (fills(state.current) && !turnedRef.current ? foot : snakeArtGame).draw(context, state.current, size))));

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      // Stage 12 F4: every run's answer is fixed at its end (sent as the draft at once) and submitted once the RUN
      // BANKED marquee has played (RETRO_PAYOFF_MS, after a crash's beat; display only).
      if (snakeGame.isOver(state.current) && !submitted.current) {
        if (deadAt.current === null) {
          deadAt.current = time;
          endHold = holdRoundEnd(state.current, retroFinishHoldMs("snake"));
          draftRef.current?.(encode());
        } else if (time - deadAt.current >= Math.max(ARCADE_CRASH_FREEZE_MS, endHold)) {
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
  }, [data, seed]);

  /**
   * The canvas fills its world box to whole CSS pixels, never past it (16 Oct 2026, display only).
   * The box is the world's aspect at the slot's scale, so it is often a fractional height (768.55 px
   * at 414 px wide). Rounding to the nearest pixel made the canvas 769 px: it overran the box's clip
   * part-way through a device row, with a part-covered edge row the scanlines flickered. Whole CSS
   * pixels are whole device pixels at any integer pixel ratio, and engines snap a canvas's displayed
   * size to them, so its backing store maps 1:1; the sliver under it (under 1 px) is the same gap
   * black as below the world. The box itself (the world's place and scale, and what swipes measure)
   * is unchanged.
   */
  const sizeCanvas = (): CanvasSize | null => {
    const node = canvas.current;
    // The arena's own size (a turned board's on-screen box has its sides swapped; the same box everywhere else).
    const box = arenaSize(wrap.current);
    if (!node || !box || box.width < 1 || box.height < 1) return null;
    const ratio = arcadeCanvasRatio();
    const width = Math.floor(box.width + 0.01);
    const height = Math.floor(box.height + 0.01);
    const pw = Math.round(width * ratio);
    const ph = Math.round(height * ratio);
    if (node.width !== pw || node.height !== ph) {
      node.width = pw;
      node.height = ph;
    }
    if (node.style.width !== `${width}px` || node.style.height !== `${height}px`) {
      node.style.width = `${width}px`;
      node.style.height = `${height}px`;
    }
    const ctx = node.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(pw / width, 0, 0, ph / height, 0, 0);
    return { width, height };
  };

  if (!data) return null;

  return (
    <ArcadeArenaSlot width={snakeWorldWForRev(data.snakeRev)} height={snakeWorldHForRev(data.snakeRev)} scene={(ctx, view) => {
        snakeScene(state.current)(ctx, view);
        foot.attach(ctx, view);
      }} playCentre={(data.snakeRev ?? 1) < 17}>
      <div
        ref={wrap}
        data-retro-view={(data.snakeRev ?? 1) >= 17 ? "snake" : undefined} data-fill-slot={fills(state.current) ? "" : undefined} data-game-arena="canvas" className="min-h-0 w-full flex-1 overflow-hidden rounded-xl"
        // The canvas is whole CSS pixels inside this box (#101); the sub-pixel strip under it stays the screen
        // edge's black over the fill-ins' starfield (17 Oct 2026), as arcade-device-bottom-check expects.
        style={{ ...NO_SCROLL_STYLE, background: "var(--screen-edge)" }}
      >
        <canvas role="img"
          ref={canvas}
          className="puzzle-board block h-full w-full rounded-xl"
          style={{ background: SNAKE_BG }}
          aria-label={gameDisplayName("snake")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || snakeGame.isOver(state.current)) return;
            anchor.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const from = anchor.current;
            if (!from || from.id !== event.pointerId || locked || submitted.current || snakeGame.isOver(state.current)) return;
            // The swipe as the world sees it (turned back on the landscape board; unchanged everywhere else).
            const move = arenaDelta(wrap.current, event.clientX - from.x, event.clientY - from.y);
            const turn = snakeTurnOfSwipe(move.dx, move.dy, SNAKE_SWIPE_PX);
            if (turn === null) return;
            queueTurn(turn);
            anchor.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
          }}
          onPointerUp={(event) => {
            if (anchor.current?.id === event.pointerId) anchor.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
          onPointerCancel={() => {
            anchor.current = null;
          }}
        />
      </div>
    </ArcadeArenaSlot>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "snake") return null;
  const result = replaySnakeRun(puzzle.seed, myAnswer ?? "", puzzle.snakeRev, puzzleLevel(puzzle));

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.pellets} star{result.pellets === 1 ? "" : "s"} ·{" "}
        {result.survived ? "survived" : result.rockHit ? `hit a rock at ${result.endedSeconds.toFixed(1)}s` : `crashed at ${result.endedSeconds.toFixed(1)}s`}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        {puzzle.snakeRev ? `Same stars and rocks for everyone${result.rocks > 0 ? ` · ${result.rocks} rock${result.rocks === 1 ? "" : "s"} landed` : ""}` : "Same stars for everyone"}
      </p>
      {result.state.lp ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${result.state.goldsEaten ?? 0} gold · ${result.state.lp.enclosed} circled in ${result.state.lp.captures} loop${result.state.lp.captures === 1 ? "" : "s"}`}
        </p>
      ) : null}
      {result.state.ru ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${result.state.goldsEaten ?? 0} gold · ${result.state.ru.skims} skim${result.state.ru.skims === 1 ? "" : "s"} · ${result.state.warpsUsed ?? 0} wormhole${result.state.warpsUsed === 1 ? "" : "s"}`}
        </p>
      ) : null}
      {result.state.exp ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${result.state.goldsEaten ?? 0} gold · best combo ${result.state.maxCombo ?? 0} · ${result.state.warpsUsed ?? 0} warps · bonus +${snakeV9Bonus(result.state).total}`}
        </p>
      ) : null}
    </div>
  );
}

/**
 * How a run ended (docs/build-dec-2026/README.md): won on 150 or more, crashed or not (Joe, 24 Dec 2026); below that lost by
 * what it hit, else by the clock. A deal older than snakeRev 18 keeps its own end.
 */
export const snakeRoundEnd = arcadeRoundEnd<SnakeState>({
  outcome: (s) =>
    fills(s) ? scoreOutcome(isMeteorRush(s) ? meteorRushScore(s) : snakeLoopsScore(s), !s.dead ? "clock" : s.rockHit ? "rock" : "tail") : null,
  finishMs: { win: METEOR_FINISH_MS, loss: METEOR_FINISH_MS },
  marquee: true,
  // The signed result lines. A win short of the last star keeps the reveal's own line, the stars taken.
  line: ({ extra, score }) =>
    extra["allIn"] === true ? (extra["skims"] !== undefined ? "All 200 in" : "Last star captured")
    : score >= 150 || typeof extra["survived"] !== "boolean" ? null
    : extra["survived"] ? "Time ran out" : extra["rockHit"] ? "Meteor hit a rock" : "Tail collision",
  Box: SnakeBox,
});

/** The seed is generated on the server; every run is replayed there for scoring. */
export const snakePuzzle: PuzzleDefinition = {
  key: "snake",
  name: gameDisplayName("snake"),
  category: "arcade",
  timeLimitMs: (SNAKE_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "snake", seed: 1 }) satisfies SnakePuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: snakeRoundEnd,
};

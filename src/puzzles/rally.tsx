import { RETRO_PAYOFF_MS, retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { heldHorizontal, useGameKeys } from "@/lib/desktop";
import { puzzleLevel } from "@/lib/levels/levels";
import { rallyOutcome, RALLY_FINISH_MS } from "@/lib/arcade/rallyTable.renderer";
import { signedEndHoldMs } from "@/lib/arcade/signedEnd.renderer";
import { RallyBox } from "@/components/roundEnd/retro/RallyBox";
import { rallyBoxLine } from "@/components/roundEnd/retro/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { RALLY_REV_PLACE } from "@/lib/arcade/rally";
import { rallyAttackParts, RALLY_REV_ATTACK, RALLY_REV_BUILD } from "@/lib/arcade/rallyAttack";
import { WORLD_END_MS } from "@/lib/arcade/retroFx.renderer";
import { drawRallyCourtOverlay } from "@/lib/arcade/rallyCourt.renderer";
import { useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { threeConditionsHold } from "@/lib/three/gate";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { rallyArtGame, rallyScene } from "@/lib/arcade/rally.renderer";
import { rallySides } from "@/lib/arcade/signedSides.renderer";
import { rallySounds } from "@/lib/fx/gameSounds";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordInput, inputAt } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState, useMemo } from "react";

import {
  ARCADE_INPUT_DRAG,
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type ArcadeInputEvent,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  rallyCheckpoint,
  rallyGameFor,
  RALLY_BALL,
  RALLY_BG,
  RALLY_CHECKPOINT_INTERVAL,
  RALLY_GOLD,
  RALLY_REV_BAND,
  RALLY_RUN_TICKS,
  RALLY_REV_BONUS,
  RALLY_REV_STD,
  RALLY_V10_BONUS_COUNT,
  rallyBonusCount,
  rallyWorldHFor,
  rallyWorldWFor,
  type RallyState,
} from "@/lib/arcade/rally";
import { decodeRallyRun, encodeRallyRun, replayRallyRun } from "@/lib/duel/rally";
import { ARCADE_CRASH_FREEZE_MS, type RallyPuzzleData } from "@/lib/duel/types";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** Fixed intro still (rallyRev 10): the pink pads, a gold bonus target with its countdown ring, a return aimed at it. */
/**
 * The intro still (the Retro overhaul, 15 Nov 2026: a real frame of today's game, not an old drawing): the dealt
 * stamp's own renderer a few seconds into a fixed seed's run, with no input, the first balls in play.
 */
function IntroExample() {
  // The dealt stamp's neon table (rallyRev 17: the pink pads, the two finish panels, blue in play).
  const game = { ...rallyGameFor(RALLY_REV_BUILD), draw: rallyArtGame.draw };
  return (
    <ArtStill
      game={game}
      worldW={rallyWorldWFor(RALLY_REV_BUILD)}
      worldH={rallyWorldHFor(RALLY_REV_BUILD)}
      ticks={150}
      input={null}
      caption="Hit pink with gold to light a finish, then hit a finish panel. Keep blue alive."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: RallyPuzzleData | null = puzzle.type === "rally" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // The stored revision's game (rallyRev 10 has its own step and its 420-wide court; every earlier one shares rallyGame's).
  // One game object per stamp and level (stage 3 of the Retro overhaul: a level wraps init; a new object each render
  // would restart the run).
  const rallyGame = useMemo(() => rallyGameFor(data?.rallyRev, puzzleLevel(data)), [data?.rallyRev, puzzleLevel(data)]);
  const RALLY_WORLD_W = rallyWorldWFor(data?.rallyRev);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<RallyState>(rallyGame.init(seed));
  // rallyRev 16 (the Retro redesign): the world fills the slot, and the 3D table draws it where the device allows.
  // rallyRev 17's signed look (Dec 2026) is drawn in 2D.
  const placing = data?.rallyRev === RALLY_REV_PLACE || (data?.rallyRev ?? 0) >= RALLY_REV_ATTACK;
  const three = useArenaThreeView<RallyState>(data?.rallyRev === RALLY_REV_PLACE ? "rally" : undefined, !!data, state);
  const threeRef = useRef(three);
  threeRef.current = three;
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => rallyGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof rallyCheckpoint>[]>([]);
  const wanted = useRef<number | null>(null);
  const finger = useRef<number | null>(null);
  const sent = useRef<number>(state.current.aimX);
  const submitted = useRef(false);
  const deadAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: ←/→ (A/D) slide the paddle's aim, the same absolute x a drag sets, 7 px a tick.
  const keyMove = useRef(heldHorizontal());
  useGameKeys((kind, key) => keyMove.current.key(kind, key));
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("rally", state.current, rallyGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeRallyRun({
      seed,
      claimedScore: rallyGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = rallyGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    wanted.current = null;
    sent.current = state.current.aimX;
    submitted.current = false;
    deadAt.current = null;
    forceRedraw((n) => n + 1);
  }, [seed, rallyGame]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({ game: "rally" });
    const sounds = rallySounds();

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
        state.current = cut.state as RallyState;
        events.current = [];
        submitted.current = false;
      }

      if (!rallyGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          const keyDir = keyMove.current.dir();
          if (keyDir !== 0) wanted.current = Math.max(0, Math.min(RALLY_WORLD_W, state.current.aimX + keyDir * 7));
          const target = wanted.current;
          let applied: ArcadeInputEvent | null = null;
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
            recordInput(events.current, applied, rallyGame.inputRanges);
          }
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, rallyGame.inputRanges); }
          state.current = rallyGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (state.current.tick % RALLY_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(rallyCheckpoint(state.current));
          }
          if (rallyGame.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, rallyGame.isOver(state.current));
      feedback(state.current, rallyGame.isOver(state.current));
      sounds.frame(state.current, !rallyGame.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context) {
        let view3d = threeRef.current.view.current;
        if (view3d && !threeConditionsHold()) {
          threeRef.current.fallback();
          view3d = null;
        }
        if (view3d) {
          try {
            view3d.draw(state.current, size, arcadeCanvasRatio(), time);
            context.clearRect(0, 0, size.width, size.height);
            hudDraw(() => drawRallyCourtOverlay(context, state.current, size));
          } catch {
            threeRef.current.fallback();
            view3d = null;
          }
        }
        if (!view3d) hudDraw(() => rallyArtGame.draw(context, state.current, size));
      }

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      // Stage 12 F4: every run's answer is fixed at its end (sent as the draft at once) and submitted once the RUN
      // BANKED marquee has played (RETRO_PAYOFF_MS, after a crash's beat; display only).
      if (rallyGame.isOver(state.current) && !submitted.current) {
        if (deadAt.current === null) {
          deadAt.current = time;
          // rallyRev 16: its in-world finish plays before the marquee (WORLD_END_MS).
          // rallyRev 17: its signed finish, then RUN BANKED.
          endHold = holdRoundEnd(state.current, state.current.atk ? signedEndHoldMs(rallyOutcome(state.current), RALLY_FINISH_MS) : retroFinishHoldMs("rally") + (state.current.place && !reducedMotion() ? WORLD_END_MS : 0));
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

  const worldX = (clientX: number): number => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box || box.width < 1) return Math.round(RALLY_WORLD_W / 2);
    return Math.max(0, Math.min(RALLY_WORLD_W, Math.round(((clientX - box.left) / box.width) * RALLY_WORLD_W)));
  };

  if (!data) return null;

  const track = (event: React.PointerEvent<HTMLCanvasElement>) => {
    // The newest finger leads the paddle; one resting beside it doesn't pull it back.
    if (finger.current !== null && finger.current !== event.pointerId) return;
    if (locked || submitted.current || rallyGame.isOver(state.current)) return;
    wanted.current = worldX(event.clientX);
  };
  const lift = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (finger.current === event.pointerId) finger.current = null;
  };

  return (
    <ArcadeArenaSlot portraitFill={placing} width={RALLY_WORLD_W} height={rallyWorldHFor(data.rallyRev)} scene={(data.rallyRev ?? 0) >= RALLY_REV_ATTACK ? rallySides : rallyScene(RALLY_WORLD_W, rallyWorldHFor(data.rallyRev))}>
      <div
        ref={wrap}
        data-fill-slot={placing ? "" : undefined}
        data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden rounded-xl"
        style={NO_SCROLL_STYLE}
      >
        {three.canvas ? <canvas ref={three.canvas} data-arena-3d="" className="pointer-events-none absolute inset-0 h-full w-full" /> : null}
        <canvas role="img"
          ref={canvas}
          className="puzzle-board relative block h-full w-full rounded-xl"
          style={{ background: three.shown ? "transparent" : RALLY_BG }}
          aria-label={gameDisplayName("rally")}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            finger.current = event.pointerId;
            track(event);
          }}
          onPointerMove={track}
          onPointerCancel={lift}
          onPointerUp={(event) => {
            lift(event);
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
  if (puzzle.type !== "rally") return null;
  const result = replayRallyRun(puzzle.seed, myAnswer ?? "", puzzle.rallyRev, puzzleLevel(puzzle));

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <div className="flex shrink-0 flex-col items-center gap-2">
        <span className="h-3 w-3 rounded-full" style={{ background: RALLY_BALL }} />
        <span
          className="h-2 rounded-full"
          style={{ background: RALLY_GOLD, width: result.paddleWidth }}
        />
      </div>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {/* The values the scorer uses: band revisions (rallyRev 3+) count 5 a gold hit and 6 a pad on the band curve. */}
        {(puzzle.rallyRev ?? 0) >= RALLY_REV_ATTACK
          ? rallyAttackParts(result.state)!.map((p) => `${p.label} ${p.points}`).join(" · ")
          : (puzzle.rallyRev ?? 0) >= RALLY_REV_PLACE
          ? `${result.state.placePts ?? 0} points: ${result.state.corners ?? 0} corner${result.state.corners === 1 ? "" : "s"} · ${result.targetHits} pad${result.targetHits === 1 ? "" : "s"} · gold targets ${rallyBonusCount(result.state)}/${RALLY_V10_BONUS_COUNT} · best streak ${result.state.bestStreak ?? 0}`
          : (puzzle.rallyRev ?? 0) >= RALLY_REV_STD
          ? `${result.goldHits} gold hit${result.goldHits === 1 ? "" : "s"} · ${result.targetHits} pad${result.targetHits === 1 ? "" : "s"} · gold targets ${rallyBonusCount(result.state)}/${RALLY_V10_BONUS_COUNT}`
          : (puzzle.rallyRev ?? 0) >= RALLY_REV_BONUS
          ?`${result.goldHits} gold hit${result.goldHits === 1 ? "" : "s"} × 5 + ${result.targetHits} pad${result.targetHits === 1 ? "" : "s"} × 6 · gold targets ${rallyBonusCount(result.state)}/${RALLY_V10_BONUS_COUNT}`
          : (puzzle.rallyRev ?? 0) >= RALLY_REV_BAND
          ? `${result.goldHits} gold hit${result.goldHits === 1 ? "" : "s"} × 5 + ${result.targetHits} pad${result.targetHits === 1 ? "" : "s"} × 6`
          : `${result.goldHits} gold hit${result.goldHits === 1 ? "" : "s"} × 2.5 (rounded down)${puzzle.rallyRev ? ` + ${result.targetHits} pad${result.targetHits === 1 ? "" : "s"} × 3` : ""}`} ·{" "}
        {result.survived ? "survived" : `lost at ${result.endedSeconds.toFixed(1)}s`}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        Same ball for everyone
      </p>
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const rallyPuzzle: PuzzleDefinition = {
  key: "rally",
  name: gameDisplayName("rally"),
  category: "arcade",
  timeLimitMs: (RALLY_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "rally", seed: 1 }) satisfies RallyPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: arcadeRoundEnd<RallyState>({
    outcome: (s) => (s.atk ? rallyOutcome(s) : null),
    finishMs: RALLY_FINISH_MS,
    Box: RallyBox,
    boxParts: ["Blue returns", "Gold returns", "Setups", "Finishes"],
    marquee: true,
    line: rallyBoxLine,
  }),
};

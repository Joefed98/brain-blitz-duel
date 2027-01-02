import { RunEndPicture } from "@/components/puzzles/RunEndPicture";
import { drawSvrReveal } from "@/lib/arcade/swerveRace.renderer";
import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { useGameKeys, horizontalOf } from "@/lib/desktop";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  swerveCheckpoint,
  swerveGame,
  SWERVE_BG,
  SWERVE_BLOCK_COLOUR,
  SWERVE_CHECKPOINT_INTERVAL,
  SWERVE_CHEV_COLOUR,
  SWERVE_COIN_COLOUR,
  SWERVE_CRASH_COLOUR,
  SWERVE_RUN_TICKS,
  type SwerveInput,
  type SwerveState,
} from "@/lib/arcade/swerve";
import {
  decodeSwerveRun,
  encodeSwerveRun,
  replaySwerveRun,
  type SwerveTap,
} from "@/lib/duel/swerve";
import { ARCADE_CRASH_FREEZE_MS, SWERVE_RACE_TIME_MS, type SwervePuzzleData } from "@/lib/duel/types";
import { isSvrState, SWERVE_REV_RACE } from "@/lib/arcade/swerveRace";
import { replaySwerveRaceRun } from "@/lib/duel/swerveRace";
import { SwerveRaceIntroExample, SwerveRaceStage } from "./swerveRace";
import { haptic } from "@/lib/haptics";
import { playWrong } from "@/lib/sound";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ACTION_HOLD } from "@/lib/arcade/action.renderer";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import { swerveOutcome, SWERVE_LOSS_MS, SWERVE_WIN_MS } from "@/lib/arcade/swerve4End.renderer";
import { SV4_FIRE_AT, SV4_LANCE_AT, SV5_LANCE_AT } from "@/lib/arcade/swerve4Look.renderer";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { SwerveBox } from "./boxes/swerveBox";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { puzzleLevel } from "@/lib/levels/levels";
import { SV_BOX_X, SV_BOX_Y, SV_CHECKPOINT_INTERVAL, SV_INPUT_LANCE, SV_INPUT_STEER, SWERVE_REV_AUTO, SWERVE_REV_COMEBACK, SWERVE_REV_LANCE, SWERVE_REV_LATEST, svCheckpoint, svInit, svLevelOf, type SvState } from "@/lib/arcade/swerve2";
import { drawSwerve4, svBarHeight, svNewView, swerveArtGame, SV_FIRE_D, SV_FIRE_RIGHT, SV_LANCE_LEFT } from "@/lib/arcade/swerve2.renderer";
import { SV_DRAG_DEADZONE, SV_DRAG_GAIN, SV_KEY_STEP } from "@/lib/arcade/swerveLayout";
import { encodeSwerve2Run, replaySwerve2Run } from "@/lib/duel/swerve2";
import { swerve2Sounds } from "@/lib/fx/gameSounds";

/** Swerve swerveRev 2's world box for the pointer (the stage maps a touch to this box; the renderer fills the real slot). */
const SV_BOX_W = 390;
const SV_BOX_H = 792;

/** The intro still: the mouth of a Normal field, the ship and the first rocks, as the round draws them. */
function IntroExample() {
  const view = useRef(svNewView("normal", SWERVE_REV_LATEST)).current;
  return (
    <ActionStill
      game="swerve"
      width={SV_BOX_W}
      height={SV_BOX_H}
      draw={(ctx, size) => {
        drawSwerve4(ctx, { ...svInit(3, "normal", SWERVE_REV_LATEST), tick: 150, acted: 1 }, size, view);
      }}
      caption="Drag to steer: the gun fires by itself. Fly close to rocks to charge the Lance, then tap the blue button to cut a line of teal rocks."
    />
  );
}

/** The Fire button's touch target (px, square). */
const SV_FIRE_TOUCH = 72;
/** swerveRev 4's Lance button's touch target (px wide; as tall as Fire's), its edge against Fire's. */
const SV_LANCE_TOUCH = 64;
/** The signed look's targets (swerveRev 4): square, centred on the drawn discs, not overlapping on their circles. */
const SV4_FIRE_TOUCH = 66;
const SV4_LANCE_TOUCH = 62;
/** swerveRev 5: the Lance is the second thumb's only button. */
const SV5_LANCE_TOUCH = 84;

const clampSteer = (v: number, max: number) => Math.max(-max, Math.min(max, Math.round(v)));

/**
 * Swerve swerveRev 2 (the comeback): drag anywhere in the world to steer (relative: the ship's target moves with the
 * finger, so the thumb never covers the ship) and hold Fire (a button of its own, so a second thumb can fire while the
 * first steers). Every change sends what the controls hold: the target and whether Fire is down. swerveRev 5 has no Fire (the
 * gun fires by itself): the second thumb has the Lance alone.
 */
function Swerve2Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: SwervePuzzleData | null = puzzle.type === "swerve" ? puzzle : null;
  const level = svLevelOf(puzzleLevel(puzzle));
  const view = useRef(svNewView(level, data?.swerveRev ?? SWERVE_REV_COMEBACK)).current;
  // swerveRev 4's signed look (December 2026): drawn over the whole play area, with no bar under it.
  const signed = (data?.swerveRev ?? 0) >= SWERVE_REV_LANCE;
  view.live = true;
  useEffect(() => {
    if (signed) preloadActionArt("swerve");
  }, [signed]);
  const game = useRef(swerveArtGame(view)).current;
  const held = useRef({ a: 0, b: 0, c: 0 });
  const drag = useRef<{ from: { x: number; y: number }; baseA: number; baseB: number; sent: { x: number; y: number } } | null>(null);
  const toScreen = (x: number, y: number) => ({ x: (x * view.size.width) / SV_BOX_W, y: (y * view.size.height) / SV_BOX_H });
  const payload = () => ({ k: SV_INPUT_STEER, a: held.current.a, b: held.current.b, c: held.current.c });

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const p = toScreen(x, y);
    const s = view.last;
    const wh = signed ? view.size.height : view.size.height - svBarHeight(view.size.height);
    if (kind === "down") {
      drag.current = null;
      view.finger = null;
      if (!s || s.ended || p.y >= wh) return null;
      drag.current = { from: p, baseA: held.current.a, baseB: held.current.b, sent: p };
      view.finger = { from: p, to: p };
      return payload();
    }
    const d = drag.current;
    if (!d) return null;
    view.finger = { from: d.from, to: p };
    if (kind === "up") {
      drag.current = null;
      view.finger = null;
      return null;
    }
    if (Math.abs(p.x - d.sent.x) <= SV_DRAG_DEADZONE && Math.abs(p.y - d.sent.y) <= SV_DRAG_DEADZONE) return null;
    d.sent = p;
    held.current.a = clampSteer(d.baseA + (p.x - d.from.x) * SV_DRAG_GAIN, SV_BOX_X);
    held.current.b = clampSteer(d.baseB - (p.y - d.from.y) * SV_DRAG_GAIN, SV_BOX_Y);
    return payload();
  };

  // swerveRev 5: the gun fires by itself, so there is no Fire button, key or held value.
  const auto = (data?.swerveRev ?? 0) >= SWERVE_REV_AUTO;
  const fire = (send: (p: PointerPayload) => void, on: boolean) => {
    const s = view.last;
    if (auto) return;
    if (on && (!s || s.ended)) return;
    if ((held.current.c === 1) === on) return;
    held.current.c = on ? 1 : 0;
    view.fireHeld = on;
    send(payload());
  };

  // swerveRev 4: the Lance has its own press, one event; before the charge is full it does nothing.
  const lanceOn = (data?.swerveRev ?? 0) >= SWERVE_REV_LANCE;
  const lance = (send: (p: PointerPayload) => void) => {
    const s = view.last;
    if (!lanceOn || !s || s.ended) return;
    send({ k: SV_INPUT_LANCE, a: 0, b: 0, c: 0 });
  };

  return (
    <ArcadeCanvasStage
      diagKey="swerve"
      // The in-world finish (gold edge on a win, red on a loss, and its words) plays out before the reveal.
      endHoldMs={(state) => (!signed ? ACTION_HOLD : (state as unknown as SvState).ended === 1 ? SWERVE_WIN_MS : SWERVE_LOSS_MS)}
      label={`${gameDisplayName("swerve")}: drag to steer${auto ? ", the gun fires by itself" : ", hold Fire to shoot"}${lanceOn ? ", tap Lance when it is charged" : ""}`}
      background="#140b34"
      fitWorld
      portraitFill={!signed}
      fillSlot
      renderAtCanvasSize={signed}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={SV_BOX_W}
      worldH={SV_BOX_H}
      game={game as never}
      // The signed look is drawn in 2D (rendered sprites); the 3D view is swerveRev 2 and 3's.
      view3d={signed ? undefined : "swerve"}
      sounds={swerve2Sounds as never}
      checkpoint={svCheckpoint as never}
      interval={SV_CHECKPOINT_INTERVAL}
      encodeRun={encodeSwerve2Run}
      inputKind={SV_INPUT_STEER}
      pointer={pointer}
      cancelPointer={() => {
        drag.current = null;
        view.finger = null;
      }}
      overlay={(send) => (
        <>
        {signed && <ActionEdge />}
        {lanceOn && (
          <button
            type="button"
            aria-label="Lance"
            data-swerve-lance=""
            className="absolute rounded-full"
            style={{ ...(auto ? { right: SV5_LANCE_AT.right - SV5_LANCE_TOUCH / 2, bottom: SV5_LANCE_AT.bottom - SV5_LANCE_TOUCH / 2, width: SV5_LANCE_TOUCH, height: SV5_LANCE_TOUCH } : signed ? { right: SV4_LANCE_AT.right - SV4_LANCE_TOUCH / 2, bottom: SV4_LANCE_AT.bottom - SV4_LANCE_TOUCH / 2, width: SV4_LANCE_TOUCH, height: SV4_LANCE_TOUCH } : { right: SV_FIRE_RIGHT + SV_FIRE_D / 2 + SV_LANCE_LEFT - SV_LANCE_TOUCH / 2, bottom: 16, width: SV_LANCE_TOUCH, height: SV_FIRE_TOUCH }), background: "transparent", touchAction: "none", WebkitTapHighlightColor: "transparent" }}
            onPointerDown={(event) => {
              event.preventDefault();
              lance(send);
            }}
          />
        )}
        {!auto && <button
          type="button"
          aria-label="Fire"
          data-swerve-fire=""
          className="absolute rounded-full"
          // A 72 px target 16 px off the bottom covers the drawn button on both bar heights (92 and 104 px).
          style={{ ...(signed ? { right: SV4_FIRE_AT.right - SV4_FIRE_TOUCH / 2, bottom: SV4_FIRE_AT.bottom - SV4_FIRE_TOUCH / 2, width: SV4_FIRE_TOUCH, height: SV4_FIRE_TOUCH } : { right: SV_FIRE_RIGHT - (SV_FIRE_TOUCH - SV_FIRE_D) / 2, bottom: 16, width: SV_FIRE_TOUCH, height: SV_FIRE_TOUCH }), background: "transparent", touchAction: "none", WebkitTapHighlightColor: "transparent" }}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            fire(send, true);
          }}
          onPointerUp={() => fire(send, false)}
          onPointerCancel={() => fire(send, false)}
          onLostPointerCapture={() => fire(send, false)}
        />}
        </>
      )}
      keys={(kind, key, send, state, event) => {
        // The arrows move the steering target, Shift (or L) fires the Lance, Space holds Fire (on swerveRev 5 it fires the Lance too).
        const s = state as unknown as SvState;
        const step = { ArrowLeft: [-SV_KEY_STEP, 0], ArrowRight: [SV_KEY_STEP, 0], ArrowUp: [0, SV_KEY_STEP], ArrowDown: [0, -SV_KEY_STEP] }[key as "ArrowLeft"];
        if (step) {
          if (kind === "down" && !s.ended) {
            held.current.a = clampSteer(held.current.a + step[0]!, SV_BOX_X);
            held.current.b = clampSteer(held.current.b + step[1]!, SV_BOX_Y);
            send(payload());
          }
          return true;
        }
        if (lanceOn && (key === "Shift" || key === "l" || key === "L" || (auto && key === " "))) {
          if (kind === "down" && !event.repeat) lance(send);
          return true;
        }
        if (key !== " ") return false;
        fire(send, kind === "down");
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

function Stage(props: PuzzleStageProps) {
  const rev = props.puzzle.type === "swerve" ? (props.puzzle.swerveRev ?? 0) : 0;
  // swerveRev 6 (31 Dec 2026, the space race) plays on its own stage, swerveRace.tsx; the older stamps on the ones here.
  if (props.puzzle.type === "swerve" && rev >= SWERVE_REV_RACE) return <SwerveRaceStage data={props.puzzle} stage={props} />;
  return rev >= SWERVE_REV_COMEBACK ? <Swerve2Stage {...props} /> : <LegacyStage {...props} />;
}

function LegacyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: SwervePuzzleData | null = puzzle.type === "swerve" ? puzzle : null;
  const seed = data?.seed ?? 1;

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<SwerveState>(swerveGame.init(seed));
  const taps = useRef<SwerveTap[]>([]);
  const checkpoints = useRef<ReturnType<typeof swerveCheckpoint>[]>([]);
  const pending = useRef<SwerveInput[]>([]);
  const submitted = useRef(false);
  const crashedAt = useRef<number | null>(null);
  const [, forceRedraw] = useState(0);

  // Callbacks and the lock live in refs so the loop is never torn down and
  // restarted mid-run, which would lose the accumulator and drop sim ticks.
  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  // Desktop keys: ←/→ (A/D) tap the left or right half.
  useGameKeys((kind, key, event) => {
    const open = () => !lockedRef.current && !submitted.current && !swerveGame.isOver(state.current);
    const side = horizontalOf(key);
    if (side === null) return false;
    if (kind === "down" && !event.repeat && open()) pending.current.push(side);
    return true;
  });
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("swerve", state.current, swerveGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeSwerveRun({
      seed,
      claimedScore: swerveGame.score(state.current),
      taps: taps.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = swerveGame.init(seed);
    taps.current = [];
    checkpoints.current = [];
    pending.current = [];
    submitted.current = false;
    crashedAt.current = null;
    forceRedraw((n) => n + 1);
  }, [seed]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback();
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

      if (!swerveGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        // Capped per frame; the time above the cap stays in the accumulator.
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // A tap between ticks applies on the next tick, logged as that sim
          // tick — never a wall-clock reading.
          const queued = pending.current.shift() ?? 0;
          const lastTap = taps.current[taps.current.length - 1];
          if (queued !== 0 && (!lastTap || lastTap.tick < state.current.tick + 1)) {
            taps.current.push({ tick: state.current.tick + 1, dir: queued });
          }
          // The sim reads its move from the recorded log only.
          const logged = taps.current[taps.current.length - 1];
          const move = logged && logged.tick === state.current.tick + 1 ? logged.dir : 0;
          state.current = swerveGame.step(state.current, move);
          if (state.current.tick % SWERVE_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(swerveCheckpoint(state.current));
          }
          ticksThisSecond += 1;
          if (swerveGame.isOver(state.current)) break;
        }
      }

      reportArcadeTick(state.current.tick, swerveGame.isOver(state.current));
      feedback(state.current, swerveGame.isOver(state.current));

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context) swerveGame.draw(context, state.current, size);

      frameTiming.rendered();

      if (import.meta.env.DEV && time - secondAt >= 1000) {
        const rate = (ticksThisSecond * 1000) / (time - secondAt);
        console.log(
          `[swerve] ${rate.toFixed(1)} sim ticks/s · tick ${state.current.tick}/${SWERVE_RUN_TICKS}`,
        );
        secondAt = time;
        ticksThisSecond = 0;
      }

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      if (swerveGame.isOver(state.current) && !submitted.current) {
        if (state.current.crashed) {
          if (crashedAt.current === null) {
            crashedAt.current = time;
            // Haptics (lib/haptics.ts): a crash (this retired game has no sound observer to carry it).
            haptic("impact", { inGame: true });
            playWrong();
          } else if (time - crashedAt.current >= ARCADE_CRASH_FREEZE_MS) {
            finish();
          }
        } else {
          finish();
        }
      }
      frameTiming.end();
    };

    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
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

  if (!data) return null;

  return (
    <div ref={wrap} className="min-h-0 w-full flex-1 overflow-hidden rounded-xl">
      <canvas role="img"
        ref={canvas}
        className="puzzle-board block h-full w-full rounded-xl"
        style={{ background: SWERVE_BG }}
        aria-label="Swerve"
        onPointerDown={(event) => {
          event.preventDefault();
          if (locked || submitted.current || swerveGame.isOver(state.current)) return;
          const box = event.currentTarget.getBoundingClientRect();
          const left = event.clientX - box.left < box.width / 2;
          pending.current.push(left ? -1 : 1);
        }}
      />
    </div>
  );
}

function SwerveRacePicture({ puzzle, myAnswer }: Pick<PuzzleRevealProps, "puzzle" | "myAnswer">) {
  const run = useMemo(() => {
    if (puzzle.type !== "swerve" || (puzzle.swerveRev ?? 0) < SWERVE_REV_RACE || !myAnswer) return null;
    return replaySwerveRaceRun(puzzle.seed, myAnswer, puzzleLevel(puzzle), puzzle.best, puzzle.swerveRev ?? SWERVE_REV_RACE);
  }, [puzzle, myAnswer]);
  const draw = useMemo(() => run
    ? (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawSvrReveal(ctx, run.state, size)
    : null, [run]);
  if (!run || !draw) return <Reveal puzzle={puzzle} myAnswer={myAnswer} />;
  const { state, finished, flown, raceSeconds } = run;
  return (
    <div className="flex flex-col items-center gap-2 text-center text-sm font-bold tabular-nums">
      <RunEndPicture game="swerve" width={350} height={400} shownW={250} draw={draw} label={`Your ship at ${flown}% of the course`} />
      <progress className="block w-full accent-primary" value={flown} max={100} aria-label="Course flown" />
      {finished ? `Home in ${raceSeconds.toFixed(1)} s` : `${100 - flown}% left`} · {state.crashes} hits · {state.boosts} boosts
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: Pick<PuzzleRevealProps, "puzzle" | "myAnswer">) {
  if (puzzle.type !== "swerve") return null;
  if ((puzzle.swerveRev ?? 0) >= SWERVE_REV_RACE) {
    // The race: how it ended, then what flew it.
    const { state: s, finished, raceSeconds, flown } = replaySwerveRaceRun(puzzle.seed, myAnswer ?? "", puzzleLevel(puzzle), puzzle.best, puzzle.swerveRev ?? 6);
    const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
        <div className="flex flex-wrap justify-center gap-2">
          {[count(s.burns, "burn"), count(s.rolls, "roll"), count(s.flips, "flip"), count(s.boosts, "boost")].map((pill) => (
            <span key={pill} className="whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-sm font-bold text-foreground">{pill}</span>
          ))}
        </div>
        <p className="shrink-0 text-center text-sm text-muted-foreground">
          {finished ? `Finished in ${raceSeconds.toFixed(1)} s` : `${flown}% of the way`}, {count(s.crashes, "hit")} · same course for everyone
        </p>
      </div>
    );
  }
  if ((puzzle.swerveRev ?? 0) >= SWERVE_REV_COMEBACK) {
    // The gallery's reveal pills: shards, near misses, Lance breaks; then how the run ended.
    const r = replaySwerve2Run(puzzle.seed, myAnswer ?? "", puzzleLevel(puzzle), puzzle.swerveRev);
    const pills = [`${r.shards} shard${r.shards === 1 ? "" : "s"}`, `${r.near} near miss${r.near === 1 ? "" : "es"}`, `${r.lanceBreaks} Lance break${r.lanceBreaks === 1 ? "" : "s"}`];
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
        <div className="flex flex-wrap justify-center gap-2">
          {pills.map((pill) => (
            <span key={pill} className="whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-sm font-bold text-foreground">{pill}</span>
          ))}
        </div>
        <p className="shrink-0 text-center text-sm text-muted-foreground">
          {r.survived ? `Through the field, ${r.hits} hit${r.hits === 1 ? "" : "s"}` : `Hull breached at ${r.endedSeconds} s`} · same field for everyone
        </p>
      </div>
    );
  }
  const result = replaySwerveRun(puzzle.seed, myAnswer ?? "");

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.coins} / {result.totalCoins} coins ·{" "}
        {result.survived ? "Survived" : `Crashed at ${result.endedSeconds.toFixed(1)}s`}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        Same course for everyone
      </p>
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const swervePuzzle: PuzzleDefinition = {
  key: "swerve",
  name: "Swerve",
  category: "arcade",
  // The race's clock (swerveRev 6); an older deal carries no clock of its own and keeps its 60 seconds (SWERVE_TIME_MS).
  timeLimitMs: SWERVE_RACE_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "swerve", seed: 15838, swerveRev: SWERVE_REV_RACE, best: 4200, timeLimitMs: SWERVE_RACE_TIME_MS }) satisfies SwervePuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample: SwerveRaceIntroExample,
  Stage,
  Reveal,
  RunPicture: SwerveRacePicture,
  roundEnd: arcadeRoundEnd<SvState>({
    // An older deal ends as it did.
    // swerveRev 6, the race: through the ring, or short of it when the clock runs out.
    outcome: (state) => { const s: unknown = state; return isSvrState(s) ? (s.done ? { result: "win" } : { result: "loss", cause: "clock" }) : state.rev >= SWERVE_REV_LANCE ? swerveOutcome(state) : null; },
    // The race's own finishes are the same two lengths (SVR_END_MS).
    finishMs: { win: SWERVE_WIN_MS, loss: SWERVE_LOSS_MS },
    line: ({ extra }) => (typeof extra["raceSeconds"] !== "number" ? null : extra["finished"] === true ? `Home in ${extra["raceSeconds"].toFixed(1)} s` : `${Number(extra["flown"] ?? 0)}% of the way`),
    Box: SwerveBox,
  }),
};

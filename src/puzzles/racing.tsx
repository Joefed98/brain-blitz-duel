import type { CanvasSize } from "@/lib/arcade/engine";
import { RECORDED_GHOST_COLOUR } from "@/lib/arcade/courseGhosts.renderer";
import { ghostsNow } from "@/lib/live/ghosts";
import { useEffect, useMemo, useRef, useState } from "react";

import { useGameLookRef } from "@/lib/skins/equipped";
import { lookKey } from "@/lib/arcade/skins/look";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  racingCheckpoint,
  racingGameFor,
  racingLevelOf,
  RACING_BG,
  RACING_CHECKPOINT_INTERVAL,
  RACING_INPUT_STICK,
  RACING_REV_2,
  RACING_REV_3,
  RACING_REV_DEALT,
  RACING_REV_5,
  RACING_REV_6,
  RACING_INPUT_PUSH,
  racingPushReady,
  racingPace10,
  RACING_STICK_MAX,
  RACING_WORLD_H,
  RACING_WORLD_W,
  type RacingState,
} from "@/lib/arcade/racing";
import {
  drawRacingPlay, setRacingLargeScreen,
  paintRacingIntro,
  racingAmbient,
  racingSceneFor,
  racingSteerThrow,
  RACING_STICK_R,
  RACING_STICK_TOP,
  setRacingGhosts,
  setRacingStick,
  setRacingStickShown,
} from "@/lib/arcade/racing.renderer";
import { racingSteerLive, resetRacingSteerLive, setRacingSteerLive, useRacingSteerScheme } from "@/lib/arcade/racingSteer";
import { racing3dHoldMs } from "@/lib/three/games/racing3dLayout";
import { RacingSteerLayer } from "./racingSteerLayer";
import { encodeRacingRun, replayRacingRun } from "@/lib/duel/racing";
import { publishRaceGhost, useRaceGhosts } from "@/lib/duel/raceGhosts";
import { RACING_TIME_MS, type RacingPuzzleData } from "@/lib/duel/types";
import { drawingLive } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { racingSounds } from "@/lib/fx/racingSounds";
import { preloadSportsSprites, sportsSprite, sportsSpritesVersion } from "@/lib/arcade/sportsSprites";
import { RACING_CAR_SPRITE_NAMES } from "@/lib/arcade/racingCar.renderer";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { canvasRatio } from "@/lib/battery";
import { racingFinishHoldMs } from "@/lib/arcade/racingFx.renderer";
import { useDesktopPresentation } from "@/lib/desktopPresentation";
import { puzzleLevel } from "@/lib/levels/levels";
import { levelNote, RACING_D6_NOTES, RACING_V6_NOTES } from "@/lib/levels/levelNotes";

const STILL = 200;

/** Fixed intro still: the chase view at sunset on Sunset Park, the rendered car with Captain Joulz at the wheel (Apex). */
function IntroExample() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const ratio = canvasRatio();
    node.width = STILL * ratio;
    node.height = STILL * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const paint = () => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      paintRacingIntro(ctx, STILL);
    };
    paint();
    // The rendered car arrives a moment later: repaint the still once with it.
    preloadSportsSprites("racing", RACING_CAR_SPRITE_NAMES);
    const seen = sportsSpritesVersion();
    const id = window.setInterval(() => {
      if (sportsSpritesVersion() !== seen && sportsSprite("racing", "car-3")) {
        paint();
        window.clearInterval(id);
      }
    }, 120);
    const stop = window.setTimeout(() => window.clearInterval(id), 6000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, []);
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <canvas ref={ref} width={STILL} height={STILL} aria-hidden="true" style={{ width: STILL, height: STILL, background: RACING_BG, borderRadius: 10 }} />
      <p className="text-center text-xs text-muted-foreground">
        Five red lights, then go. Thumb stick: up to accelerate, down to brake, left and right to steer. Two laps of Sunset Park, Harbour Run or Ridge Loop; the red signs show each corner’s speed.
      </p>
    </div>
  );
}

/** A stick offset (world px) to a joystick payload: −100…100 each way, in steps of 5, with a small dead zone. */
function stickValue(d: number, reach = RACING_STICK_R): number {
  const v = Math.max(-RACING_STICK_MAX, Math.min(RACING_STICK_MAX, (d / reach) * RACING_STICK_MAX));
  if (Math.abs(v) < 8) return 0;
  return Math.round(v / 5) * 5;
}

/**
 * racingRev 2's steer: the thumb's offset over the longer throw (RACING_V2_STEER_R for full lock), in steps of 5 with
 * no dead zone here: the sim's own dead zone, expo and smoothing take it from there (racingV2SteerTarget).
 */
function steerValueV2(d: number, reach: number): number {
  const v = Math.max(-RACING_STICK_MAX, Math.min(RACING_STICK_MAX, (d / reach) * RACING_STICK_MAX));
  return Math.round(v / 5) * 5;
}

/**
 * racingRev 6's push-to-pass button, drawn plainly over the stage: it shows only while the push can be used (the pit
 * straight, once a race) and while it runs, counting its two seconds down. Its own finger or the driving thumb can press it.
 */
function PushButton({ state, onPush }: { state: { ready: boolean; left: number }; onPush: () => void }) {
  if (!state.ready && !state.left) return null;
  return (
    <button
      type="button"
      data-racing-push={state.ready ? "ready" : "on"}
      className="absolute right-3 rounded-xl border border-white/40 bg-black/70 px-4 text-lg font-extrabold text-white"
      style={{ bottom: "36%", minHeight: 56, minWidth: 88, touchAction: "none", zIndex: 3 }}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (state.ready) onPush();
      }}
    >
      {state.ready ? "PUSH" : `${(state.left / 60).toFixed(1)} s`}
    </button>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: RacingPuzzleData | null = puzzle.type === "racing" ? puzzle : null;
  // The play screen draws the world and the view beyond it on the screen's fill (racingAmbient).
  // The player's own equipped car paint and world theme (wave 2; display only, src/lib/skins/equipped.ts).
  const [look, lookRef] = useGameLookRef("racing");
  const scene = useMemo(() => racingSceneFor(look), [look]);
  const game = useMemo(
    () => ({ ...racingGameFor(data?.racingRev, racingLevelOf(data?.racingLevel)), draw: (ctx: CanvasRenderingContext2D, s: RacingState, size: CanvasSize) => drawingLive(() => drawRacingPlay(ctx, s, size, lookRef.current)) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data?.racingRev, data?.racingLevel],
  );
  // The computer layout (1 Nov 2026, display only): the renderer's large-screen path while this screen is on it.
  const largeScreen = useDesktopPresentation().mode !== null;
  useEffect(() => {
    setRacingLargeScreen(largeScreen);
    return () => setRacingLargeScreen(false);
  }, [largeScreen]);
  const v2 = (data?.racingRev ?? 1) >= RACING_REV_2;
  const reach = racingSteerThrow(data?.racingRev);
  const steer = (d: number) => (v2 ? steerValueV2(d, reach) : stickValue(d));
  const origin = useRef<{ x: number; y: number } | null>(null);
  const keys = useRef(new Set<string>());
  // The steering scheme (the Sports redesign, Dec 2026; this device's choice in the game menu, input mapping only):
  // tilt and the two-thumb zones send the stick's own event from a layer over the world; the stick is unchanged.
  // Desktop keeps the stick and the keys.
  const chosen = useRacingSteerScheme();
  const scheme = largeScreen ? "stick" : chosen;
  useEffect(() => {
    setRacingStickShown(scheme === "stick");
    setRacingSteerLive({ scheme });
    return () => {
      setRacingStickShown(true);
      resetRacingSteerLive();
    };
  }, [scheme]);
  // racingRev 6's push-to-pass: the button (or the space bar) asks, and the next tick sends it as its own input, then
  // the stick's last place again, so nothing the thumb holds is lost.
  const v6 = (data?.racingRev ?? 1) >= RACING_REV_6;
  const [pushState, setPushState] = useState({ ready: false, left: 0 });
  const pushAsked = useRef(false);
  const stickBack = useRef(false);
  const lastStick = useRef<PointerPayload>({ k: RACING_INPUT_STICK, a: 0, b: 0, c: 0 });
  const held = <T extends PointerPayload | null>(p: T): T => {
    if (p) lastStick.current = p;
    return p;
  };
  const askPush = () => {
    pushAsked.current = true;
  };
  const ghosts = useRaceGhosts();
  // The rendered car's images (every yaw, braking and the paint masks), asked for before the lights go out.
  useEffect(() => preloadSportsSprites("racing", RACING_CAR_SPRITE_NAMES), []);
  // Stage 3 PR 4: a rated match against a recorded run adds the run's own car as a ghost called "Ghost" (its track from the
  // server, ghosts.ts), redrawn with the live ghosts as it moves. Nothing in any other room or in practice.
  useEffect(() => {
    const merged = () => {
      const recorded = ghostsNow().filter((g) => g.recorded);
      setRacingGhosts(recorded.length ? [...ghosts, ...recorded.map((g) => ({ name: g.name, colour: RECORDED_GHOST_COLOUR, s: g.gx, x: g.gy }))] : ghosts);
    };
    merged();
    const id = setInterval(merged, 150);
    return () => clearInterval(id);
  }, [ghosts]);
  useEffect(
    () => () => {
      setRacingGhosts(null);
      setRacingStick(null);
    },
    [],
  );
  // The sound observer also publishes this car for the other players' ghosts (display only, throttled inside).
  const sounds = useMemo(
    () => () => {
      const inner = racingSounds();
      return {
        frame: (state: RacingState, running: boolean) => {
          if (running) publishRaceGhost(state.s, state.x);
          if (state.rev >= RACING_REV_6) {
            const ready = running && racingPushReady(state);
            // In tenths of a second, so the button redraws ten times a second at most.
            const left = running ? Math.ceil((state.push ?? 0) / 6) * 6 : 0;
            setPushState((was) => (was.ready === ready && was.left === left ? was : { ready, left }));
          }
          inner.frame(state, running);
        },
        stop: () => inner.stop(),
      };
    },
    [],
  );
  const keyPayload = (): PointerPayload => {
    const k = keys.current;
    const a = (k.has("right") ? RACING_STICK_MAX : 0) - (k.has("left") ? RACING_STICK_MAX : 0);
    const b = (k.has("up") ? RACING_STICK_MAX : 0) - (k.has("down") ? RACING_STICK_MAX : 0);
    return held({ k: RACING_INPUT_STICK, a, b, c: 0 });
  };
  return (
    <ArcadeCanvasStage
      diagKey="racing"
      label={gameDisplayName("racing")}
      background={RACING_BG}
      fitWorld
      scene={scene}
      sceneKey={() => lookKey(lookRef.current)}
      ambient={racingAmbient}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={RACING_WORLD_W}
      worldH={RACING_WORLD_H}
      game={game}
      sounds={sounds}
      checkpoint={racingCheckpoint}
      interval={RACING_CHECKPOINT_INTERVAL}
      encodeRun={encodeRacingRun}
      inputKind={RACING_INPUT_STICK}
      overlay={
        scheme === "stick" && !v6
          ? undefined
          : (push) => (
              <>
                {scheme === "stick" ? null : <RacingSteerLayer scheme={scheme} push={(p) => push(held(p))} active={!locked} />}
                {v6 && !locked ? <PushButton state={pushState} onPush={askPush} /> : null}
              </>
            )
      }
      {...(v6
        ? {
            tickInput: (s: RacingState) => {
              if (stickBack.current) {
                stickBack.current = false;
                return lastStick.current;
              }
              if (!pushAsked.current) return null;
              pushAsked.current = false;
              if (!racingPushReady(s) || s.pedal < 0) return null;
              stickBack.current = true;
              return { k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0 };
            },
          }
        : {})}
      // The 3D view (the Sports redesign, Dec 2026; display only): the gallery's chase-camera circuit on racingRev 5 and 6,
      // filling the play area to the screen's foot; the 2D renderer stays the fallback.
      view3d={data?.racingRev === RACING_REV_5 || data?.racingRev === RACING_REV_6 ? "racing" : undefined}
      view3dFill
      look3d={lookRef}
      pointer={(kind, x, y) => {
        if (scheme !== "stick") return null;
        if (kind === "down") {
          if (y < RACING_STICK_TOP) return null;
          // The stick's base appears under the thumb (kept inside the world).
          const o = {
            x: Math.max(reach, Math.min(RACING_WORLD_W - reach, x)),
            y: Math.max(RACING_STICK_TOP, Math.min(RACING_WORLD_H - RACING_STICK_R / 2, y)),
          };
          origin.current = o;
          setRacingStick(o);
          return held({ k: RACING_INPUT_STICK, a: steer(x - o.x), b: stickValue(o.y - y), c: 0 });
        }
        const o = origin.current;
        if (kind === "up" || !o) {
          origin.current = null;
          setRacingStick(null);
          return held({ k: RACING_INPUT_STICK, a: 0, b: 0, c: 0 });
        }
        return held({ k: RACING_INPUT_STICK, a: steer(x - o.x), b: stickValue(o.y - y), c: 0 });
      }}
      keys={(kind, key, send) => {
        if (v6 && key === " ") {
          if (kind === "down") askPush();
          return true;
        }
        const name =
          key === "ArrowLeft" || key === "a" || key === "A"
            ? "left"
            : key === "ArrowRight" || key === "d" || key === "D"
              ? "right"
              : key === "ArrowUp" || key === "w" || key === "W"
                ? "up"
                : key === "ArrowDown" || key === "s" || key === "S"
                  ? "down"
                  : null;
        if (!name) return false;
        if (kind === "down") keys.current.add(name);
        else keys.current.delete(name);
        send(keyPayload());
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
      // Stage 2: a finished race holds its chequered flag and count-up before the reveal (display only; the finished
      // run is the draft meanwhile, as Orbit's sputter).
      // The 3D view's finishes (the win's slide and drone orbit, the loss's roll to the run-off) hold a little longer.
      endHoldMs={(state) => {
        const s = state as unknown as RacingState;
        const hold = racingFinishHoldMs(s);
        return racingSteerLive().view3d ? Math.max(hold, racing3dHoldMs(s)) : hold;
      }}
    />
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "racing") return null;
  const result = replayRacingRun(puzzle.seed, myAnswer ?? "", puzzle.racingRev, puzzle.racingLevel);
  // What the run did, part by part (the points are the stored score's, shown by the arcade reveal above).
  const lines = result.parts.map((part) => `${part.label}: ${part.detail}`);
  const v6 = (puzzle.racingRev ?? 1) >= RACING_REV_6;
  const headline = result.finished
    ? `Finished in ${(result.raceTicks / 60).toFixed(1)} s`
    : `${(result.distancePermille / 10).toFixed(1)}% of the race`;
  // racingRev 3 scores the pace: the average speed beside the time.
  const pace = (puzzle.racingRev ?? 1) >= RACING_REV_3 ? ` · average ${(racingPace10(result.state) / 10).toFixed(1)} km/h` : "";
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {headline}{pace}
        {v6 ? "" : ` · ${result.clean} of ${result.sectors} sectors clean`}
      </p>
      {lines.map((line) => (
        <p key={line} className="shrink-0 text-center font-mono text-sm text-foreground">
          {line}
        </p>
      ))}
      {v6 && result.state.splits?.length ? (
        <p className="shrink-0 text-center font-mono text-sm text-foreground">
          Sectors: {result.state.splits.map((t, i, all) => ((t - (all[i - 1] ?? 0)) / 60).toFixed(1)).join(" · ")} s
        </p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same circuit for everyone</p>
    </div>
  );
}

/** The seed is dealt on the server from the proved deal (racingDealV3.server.ts); every run is replayed there for scoring. */
export const racingPuzzle: PuzzleDefinition = {
  key: "racing",
  name: gameDisplayName("racing"),
  category: "arcade",
  timeLimitMs: RACING_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "racing", seed: 1, racingRev: RACING_REV_DEALT }) satisfies RacingPuzzleData,
  // A level other than Normal says what it changes on the intro (levelNotes.ts; the "?" help shows the same line);
  // racingRev 5's levels (D6) have their own lines.
  introLine: (puzzle) => {
    const level = puzzleLevel(puzzle);
    if (level !== "normal" && puzzle.type === "racing" && puzzle.racingRev === RACING_REV_6) return RACING_V6_NOTES[level];
    if (level !== "normal" && puzzle.type === "racing" && puzzle.racingRev === RACING_REV_5) return RACING_D6_NOTES[level];
    return levelNote("racing", level);
  },
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
};

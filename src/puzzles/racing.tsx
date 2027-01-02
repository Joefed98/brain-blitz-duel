import { showToChecks } from "@/lib/checkOverride";
import type { CanvasSize } from "@/lib/arcade/engine";
import { RECORDED_GHOST_COLOUR } from "@/lib/arcade/courseGhosts.renderer";
import { ghostsNow } from "@/lib/live/ghosts";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import "./racingPush.css";

import { useGameLookRef } from "@/lib/skins/equipped";
import { lookKey } from "@/lib/arcade/skins/look";
import { playCornerOf } from "@/lib/deskFrame/playCorner";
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
  RACING_REV_7,
  RACING_INPUT_PUSH,
  racingPushReady,
  racingPace10,
  RACING_STICK_MAX,
  RACING_WORLD_H,
  RACING_WORLD_W,
  type RacingState,
} from "@/lib/arcade/racing";
import {
  drawRacingPlay, setRacingDealtCircuit, setRacingLargeScreen,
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
import { racing as rivalRead } from "@/lib/live/rival/reads";
import { racingSounds } from "@/lib/fx/racingSounds";
import { preloadSportsSprites, sportsSprite, sportsSpritesVersion } from "@/lib/arcade/sportsSprites";
import { RACING_CAR_SPRITE_NAMES } from "@/lib/arcade/racingCar.renderer";
import { loadRacingFlat } from "@/lib/arcade/racing6Flat.renderer";

import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { racingOutcome, type RacingLossCause } from "@/lib/arcade/racing6End";
import { RACING6_FINISH_MS } from "@/lib/three/games/racing6Layout";
import { racingRoundEnd } from "./racingBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { canvasRatio } from "@/lib/battery";
import { racingFinishHoldMs } from "@/lib/arcade/racingFx.renderer";
import { useDesktopPresentation } from "@/lib/desktopPresentation";
import { puzzleLevel } from "@/lib/levels/levels";
import { levelNote, RACING_D6_NOTES, RACING_V6_NOTES, RACING_V7_NOTES } from "@/lib/levels/levelNotes";

/** Fixed intro still: a real frame of today's game (racingRev 6 at Sunset Park's fork; scripts/shots/looks-stills.ts). */
function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <img src="/intro/racing-v6.webp" width={210} height={280} alt="" aria-hidden="true" decoding="async" style={{ width: 210, height: 280, borderRadius: 10, display: "block" }} />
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

/** Where push-to-pass stands: there to use, on its straight (it pulses), asked for on the brake (lit and still, it goes as the brake is let go), or spent (an empty socket). */
type PushLook = "ready" | "pulse" | "armed" | "used";
/**
 * racingRev 6's push-to-pass button (the signed look, December 2026): a round icon at the foot of the play area, always
 * there, in one of its four looks. Only a pulsing one does anything. Its own finger or the driving thumb can press it.
 */
function PushButton({ look, onPush }: { look: PushLook; onPush: () => void }) {
  const ref = useRef<HTMLButtonElement | null>(null);
  // The overlay lies in the world's box; the signed place is measured from the play area's own corner.
  useLayoutEffect(() => {
    const node = ref.current, box = node?.offsetParent as HTMLElement | null | undefined;
    const corner = node && box ? playCornerOf(node, box) : null;
    if (!node || !box || !corner) return;
    const place = () => {
      const past = corner.measure();
      node.style.right = `${Math.round(16 - past.right)}px`;
      node.style.bottom = `${Math.round(21 - past.bottom)}px`;
    };
    place();
    const seen = new ResizeObserver(place);
    seen.observe(box);
    seen.observe(corner.area);
    return () => seen.disconnect();
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      aria-label="Push to pass"
      aria-disabled={look !== "pulse" && look !== "armed"}
      data-racing-push={look}
      className="apex-push"
      onPointerDown={(event) => {
        // Not lit: the touch is the driving thumb's.
        if (look !== "pulse" && look !== "armed") return;
        event.preventDefault();
        event.stopPropagation();
        onPush();
      }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={look === "used" ? 2.2 : 3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 12.5 12 6.5l6 6M6 18.5l6-6 6 6" />
      </svg>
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
  // The computer layout's backdrop beside the world is the dealt circuit's own.
  const circuitSeed = v6 && data ? data.seed : null;
  useEffect(() => {
    setRacingDealtCircuit(circuitSeed);
    return () => setRacingDealtCircuit(null);
  }, [circuitSeed]);
  const [pushLook, setPushLook] = useState<PushLook>("ready");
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
  useEffect(() => {
    if (v6 && data) loadRacingFlat(data.seed);
    // The older car's, for the older deals and the Neon Night's own view.
    if (!v6 || look.world) preloadSportsSprites("racing", RACING_CAR_SPRITE_NAMES);
  }, [v6, data, look]);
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
          showToChecks("__DUELZ_RACING_STATE__", state);
          if (running) publishRaceGhost(state.s, state.x);
          if (state.rev >= RACING_REV_6) {
            const next: PushLook = state.pushAt ? "used" : running && racingPushReady(state) ? (state.armed ? "armed" : "pulse") : "ready";
            setPushLook(next);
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
      rival={rivalRead}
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
                {v6 ? <PushButton look={pushLook} onPush={askPush} /> : null}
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
              // racingRev 7 keeps a push asked for on the brake; racingRev 6 would lose it.
              if (!racingPushReady(s) || (s.pedal < 0 && s.rev < RACING_REV_7)) return null;
              stickBack.current = true;
              return { k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0 };
            },
          }
        : {})}
      // The 3D view (the Sports redesign, Dec 2026; display only): the gallery's chase-camera circuit on racingRev 5 and 6,
      // filling the play area to the screen's foot; the 2D renderer stays the fallback.
      view3d={(data?.racingRev ?? 1) >= RACING_REV_5 ? "racing" : undefined}
      view3dFill
      overlayBelowWorld={v6}
      look3d={lookRef}
      pointer={(kind, x, y) => {
        if (scheme !== "stick") return null;
        if (kind === "down") {
          // The stick's base appears under the thumb (kept inside the world).
          const o = {
            x: Math.max(reach, Math.min(RACING_WORLD_W - reach, x)),
            y: Math.max(reach, Math.min(RACING_WORLD_H - RACING_STICK_R / 2, y)),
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
        // racingRev 6: the signed finish's own length, in either view.
        if (s.rev >= RACING_REV_6) {
          const o = racingOutcome(s);
          return RACING6_FINISH_MS[o?.result === "loss" ? (o.cause as RacingLossCause) : "win"];
        }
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
          {puzzle.racingRev === RACING_REV_6 ? "" : `Clean exits: ${(result.state.exits ?? 0) + (result.state.shorts ?? 0)} · `}Sectors: {result.state.splits.map((t, i, all) => ((t - (all[i - 1] ?? 0)) / 60).toFixed(1)).join(" · ")} s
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
    if (level !== "normal" && puzzle.type === "racing" && (puzzle.racingRev ?? 1) >= RACING_REV_6) return (puzzle.racingRev === RACING_REV_6 ? RACING_V6_NOTES : RACING_V7_NOTES)[level];
    if (level !== "normal" && puzzle.type === "racing" && puzzle.racingRev === RACING_REV_5) return RACING_D6_NOTES[level];
    return levelNote("racing", level);
  },
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: arcadeRoundEnd(racingRoundEnd),
};

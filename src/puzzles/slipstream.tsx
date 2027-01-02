/**
 * Slipstream's stage, reveal and intro example (slipstreamRev 1 and 2, Sports, Dec 2026; docs/arcade-standard/slipstream.md).
 *
 * The controls are all gestures (Joe's gallery #725, round 3; no buttons):
 *  - press and hold anywhere in the lower half to sprint (Sprint A): after SLIPSTREAM_HOLD_TICKS with no swipe the
 *    sprint goes on (kind 10, `a` 1), and lifting the finger stops it;
 *  - swipes (kind 11, logged on their tick): left / right change lane, and inside an attack's window a swipe to the
 *    attacker's side covers him (onto his wheel); up in a bend climbs the banking; down dives (the swoop);
 *  - keys (a computer): hold Space or ↑ to sprint; ← → change lane, W climbs, S dives.
 *
 * The world draws in 3D (src/lib/three/games/slipstream3d.ts, the chase camera behind Captain Joulz) when the 3D switch
 * is on for Slipstream and the device allows; otherwise, and always with reduced motion, Battery saver or no WebGL, the
 * 2D renderer draws. The sim, the input log and the gestures are the same either way.
 *
 * Live racing (later): other players' bikes would be drawn on the track from their stored runs on this seed (display
 * only, as Apex's ghost cars); the rivals stay scripted and the sim never sees another player.
 */
import { showToChecks } from "@/lib/checkOverride";
import { useEffect, useMemo, useRef } from "react";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { slipstream as rivalRead } from "@/lib/live/rival/reads";
import {
  slipstreamCheckpoint, slipstreamPlace, slipstreamSeconds, SS_CHECKPOINT_INTERVAL, SS_INPUT_RIDE, SS_INPUT_SWIPE, SS_SWIPE_DOWN, SS_SWIPE_LEFT,
  SLIPSTREAM_REV_2, SLIPSTREAM_REV_DEALT, SS_SWIPE_RIGHT, SS_SWIPE_UP, type SlipstreamState,
} from "@/lib/arcade/slipstream";
import { slipstreamSounds } from "@/lib/fx/gameSounds";
import { ordinal, SLIPSTREAM_BG, SLIPSTREAM_WORLD_H, SLIPSTREAM_WORLD_W, slipstreamAmbient, slipstreamDayGround, slipstreamPlayGame, slipstreamScene } from "@/lib/arcade/slipstream.renderer";
import { encodeSlipstreamRun, slipstreamDealOf, SLIPSTREAM4_TIME_MS, SLIPSTREAM_TIME_MS, type SlipstreamResult } from "@/lib/duel/slipstream";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { SlipstreamPuzzleData } from "@/lib/duel/types";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { loadSlipstreamFlat } from "@/lib/arcade/slipstream2.renderer";
import { slipstream2HoldMs } from "@/lib/arcade/slipstream2End";
import { slipstreamRoundEnd } from "./slipstreamBox";
import { SlipstreamRunPicture } from "./slipstreamRunPicture";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

export const SLIPSTREAM_NAME = "Slipstream";

/** The intro's still: a real frame of today's game (slipstreamRev 2, the pack on the first straight; scripts/shots/looks-stills.ts). */
function SlipstreamIntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <img src="/intro/slipstream-v2.webp" width={210} height={280} alt="" aria-hidden="true" decoding="async" style={{ width: 210, height: 280, borderRadius: 10, display: "block" }} />
      <p className="text-center text-xs text-muted-foreground">Sit in a rival&apos;s slipstream to save energy, then swing out and sprint past. Be first to the line.</p>
    </div>
  );
}

/** A swipe: this many world px within SLIPSTREAM_SWIPE_TICKS, mostly along one axis. */
export const SLIPSTREAM_SWIPE_PX = 40;
export const SLIPSTREAM_SWIPE_TICKS = 12;
/** A finger already this far from where it landed is sliding, not holding: it swipes however slowly, and never sprints. */
export const SLIPSTREAM_SLIDE_PX = 12;
/** A finger that stops for this long, or has been down this long, has settled: it holds, and from then only a quick swipe counts. */
export const SLIPSTREAM_SETTLE_TICKS = 10;
export const SLIPSTREAM_SETTLED_BY = 45;
/** A press in the lower half held this many ticks without a swipe starts the sprint (Sprint A, Joe's pick). */
export const SLIPSTREAM_HOLD_TICKS = 5;
/** Where the lower half starts (world px). */
export const SLIPSTREAM_HOLD_TOP = SLIPSTREAM_WORLD_H / 2;

/** How long the finishes play in the world before the reveal (ms): the gallery's win and loss timelines. */
export const SLIPSTREAM_WIN_HOLD_MS = 3800;
export const SLIPSTREAM_LOSS_HOLD_MS = 3000;

function SlipstreamStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = slipstreamDealOf(puzzle);
  const level = data?.level ?? null;
  // slipstreamRev 2 has the signed look (the daylight hall); the first stamp keeps its night one.
  const day = (data?.slipstreamRev ?? 1) >= SLIPSTREAM_REV_2;
  const game = useMemo(() => slipstreamPlayGame(level, data?.slipstreamRev), [level, data?.slipstreamRev]);
  // Its sheet of pictures for the flat view, asked for as the track opens.
  useEffect(() => {
    if (day) loadSlipstreamFlat();
  }, [day]);
  const sounds = useMemo(
    () => (): ReturnType<typeof slipstreamSounds> => {
      const inner = slipstreamSounds();
      if (!import.meta.env?.DEV) return inner;
      return { ...inner, frame: (state, running) => (showToChecks("__DUELZ_SLIPSTREAM_STATE__", state), inner.frame(state, running)) };
    },
    [],
  );
  const started = useRef(false);
  const tickNow = useRef(0);
  /** The fingers down: each one's recent points (world px, tick), whether it is a hold in the lower half, and whether it swiped. */
  const fingers = useRef(new Map<number, { trail: { x: number; y: number; t: number }[]; since: number; low: boolean; swiped: boolean; held: boolean; slide: boolean; settled: boolean; last: { x: number; y: number; t: number } }>());
  const keys = useRef(new Set<string>());
  /** Swipes asked for (kind 11 directions), sent one a tick before the ride input. */
  const swipes = useRef<number[]>([]);

  const swipe = (a: number) => {
    if (swipes.current.length < 3) swipes.current.push(a);
  };

  /** Sprinting now: a held key, or a press in the lower half held long enough without a swipe. */
  const sprinting = (): number => {
    if (keys.current.has(" ") || keys.current.has("ArrowUp")) return 1;
    for (const f of fingers.current.values()) {
      const t = tickNow.current;
      if (!f.settled && (t - f.last.t >= SLIPSTREAM_SETTLE_TICKS || t - f.since >= SLIPSTREAM_SETTLED_BY)) {
        f.settled = true;
        f.trail = [{ ...f.last, t }];
      }
      if (f.low && !f.swiped && t - f.since >= SLIPSTREAM_HOLD_TICKS && (f.settled || !f.slide)) f.held = true;
    }
    return [...fingers.current.values()].some((f) => f.held && !f.swiped) ? 1 : 0;
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number, finger: number): PointerPayload | null => {
    started.current = true;
    const t = tickNow.current;
    if (kind === "down") {
      fingers.current.set(finger, { trail: [{ x, y, t }], since: t, low: y >= SLIPSTREAM_HOLD_TOP, swiped: false, held: false, slide: false, settled: false, last: { x, y, t } });
      // The stage follows a finger only when its press reports something; null here lost every swipe and lift. This one is
      // never recorded: tickInput's own reading replaces it on the same tick.
      return { k: SS_INPUT_RIDE, a: 0, b: 0, c: 0 };
    }
    const f = fingers.current.get(finger);
    if (!f) return null;
    f.trail.push({ x, y, t });
    if (Math.hypot(x - f.last.x, y - f.last.y) >= 2) f.last = { x, y, t };
    // A slide straight from the landing is one swipe, however slow (2 Jan 2027: 70 px over a third of a second sprinted instead
    // of changing lane); once the finger has settled only a quick one is, so a sprinting thumb may drift.
    if (Math.hypot(x - f.trail[0]!.x, y - f.trail[0]!.y) >= SLIPSTREAM_SLIDE_PX) f.slide = true;
    while (f.settled && f.trail.length > 1 && t - f.trail[0]!.t > SLIPSTREAM_SWIPE_TICKS) f.trail.shift();
    const first = f.trail[0]!;
    const dx = x - first.x;
    const dy = y - first.y;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (!f.swiped && Math.max(ax, ay) >= SLIPSTREAM_SWIPE_PX && (ax >= 2 * ay || ay >= 2 * ax)) {
      // One swipe a touch: left / right changes lane (or covers), up climbs, down dives. A swipe never sprints.
      f.swiped = true;
      const a = ax > ay ? (dx > 0 ? SS_SWIPE_RIGHT : SS_SWIPE_LEFT) : dy < 0 ? SS_SWIPE_UP : SS_SWIPE_DOWN;
      swipe(a);
    }
    if (kind === "up") fingers.current.delete(finger);
    return null;
  };

  const tickInput = (state: SlipstreamState): PointerPayload | null => {
    tickNow.current = state.tick;
    if (!started.current) return null;
    const a = swipes.current.shift();
    if (a !== undefined) return { k: SS_INPUT_SWIPE, a, b: 0, c: 0 };
    return { k: SS_INPUT_RIDE, a: sprinting(), b: state.lane, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="slipstream"
      rival={rivalRead}
      label={`${SLIPSTREAM_NAME}: hold the lower half to sprint; swipe left or right to change lane or cover an attack, up in a bend to climb, down to dive`}
      background={SLIPSTREAM_BG}
      fitWorld
      scene={day ? slipstreamDayGround : slipstreamScene}
      ambient={slipstreamAmbient}
      sounds={sounds}
      // The finishes play out in the world before the reveal (the gallery: FIRST OVER THE LINE and the gold lights on a
      // win; the lights dimming blue on a loss). Display only: the answer is the run as it ended.
      endHoldMs={(state: SlipstreamState) => (day && state.ended ? slipstream2HoldMs(state) : state.ended === 1 && slipstreamPlace(state) === 1 ? SLIPSTREAM_WIN_HOLD_MS : state.ended ? SLIPSTREAM_LOSS_HOLD_MS : 0)}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={SLIPSTREAM_WORLD_W}
      worldH={SLIPSTREAM_WORLD_H}
      game={game}
      checkpoint={slipstreamCheckpoint}
      interval={SS_CHECKPOINT_INTERVAL}
      encodeRun={encodeSlipstreamRun}
      // One thumb can hold the sprint while the other swipes, as a held key can.
      fingers="each"
      pointer={(kind, x, y, _at, finger) => pointer(kind, x, y, finger)}
      tickInput={tickInput}
      view3d="slipstream"
      view3dFill={day}
      keys={(kind, key) => {
        const k = key === "Space" || key === "Spacebar" ? " " : key;
        if (k === " " || k === "ArrowUp") {
          started.current = true;
          if (kind === "down") keys.current.add(k);
          else keys.current.delete(k);
          return true;
        }
        const dir = k === "ArrowLeft" ? SS_SWIPE_LEFT : k === "ArrowRight" ? SS_SWIPE_RIGHT : k === "w" || k === "W" ? SS_SWIPE_UP : k === "s" || k === "S" ? SS_SWIPE_DOWN : 0;
        if (!dir) return false;
        started.current = true;
        if (kind === "down" && !keys.current.has(k)) swipe(dir);
        if (kind === "down") keys.current.add(k);
        else keys.current.delete(k);
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function slipstreamLine(r: Pick<SlipstreamResult, "finished" | "time" | "par" | "place" | "draftTicks" | "slingshots">): string {
  const how = r.finished ? `${ordinal(r.place)} in ${slipstreamSeconds(r.time)} (fastest rival ${slipstreamSeconds(r.par)})` : "Out of time";
  return `${how} · ${slipstreamSeconds(r.draftTicks)} in a slipstream · ${r.slingshots} slingshot${r.slingshots === 1 ? "" : "s"}`;
}

function SlipstreamReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  // The race's picture (the gallery's reveal): the same the arcade reveal draws over the stored breakdown.
  return myAnswer && slipstreamDealOf(puzzle) ? <SlipstreamRunPicture puzzle={puzzle} myAnswer={myAnswer} /> : null;
}

/** Everything a PuzzleDefinition needs but key, category and generate. `timeLimitMs` is the round's clock. */
export const slipstreamPuzzleParts = {
  name: SLIPSTREAM_NAME,
  timeLimitMs: SLIPSTREAM_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your race",
  instructions: {
    goal: "Five laps in a pack of six: be the first over the line.",
    how: [
      { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
      { action: "Hold anywhere below", detail: "to sprint; let go to stop. It drains your energy, three times slower in a slipstream." },
      { action: "Swipe left or right", detail: "to change lane. When a rival attacks, swipe to his side before the gold ring closes to ride on his wheel." },
      { action: "Swipe up in a bend", detail: "to climb the banking, then down when the arrows turn gold: a big burst, and energy back." },
    ],
    score: "Race: up to 110 for how far you get. Over the line: 40 for finishing. Finish time: up to 50 more, all of it for crossing before the fastest rival. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: SlipstreamIntroExample,
  Stage: SlipstreamStage,
  Reveal: SlipstreamReveal,
  RunPicture: SlipstreamRunPicture,
};

export { SlipstreamStage, SlipstreamReveal, SlipstreamIntroExample };

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const slipstreamPuzzle: PuzzleDefinition = {
  key: "slipstream",
  category: "arcade",
  ...slipstreamPuzzleParts,
  name: gameDisplayName("slipstream"),
  roundEnd: arcadeRoundEnd(slipstreamRoundEnd),
  generate: () => ({ type: "slipstream", seed: 1, slipstreamRev: SLIPSTREAM_REV_DEALT, timeLimitMs: SLIPSTREAM4_TIME_MS }) satisfies SlipstreamPuzzleData,
};

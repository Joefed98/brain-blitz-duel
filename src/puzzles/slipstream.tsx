/**
 * Slipstream's stage, reveal and intro example (slipstreamRev 1, Sports, Dec 2026; docs/arcade-standard/slipstream.md).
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
import { useMemo, useRef } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  rivalAt, slipstreamCheckpoint, slipstreamPlace, slipstreamSeconds, SS_CHECKPOINT_INTERVAL, SS_DIST, SS_INPUT_RIDE, SS_INPUT_SWIPE, SS_M, SS_RIVALS, SS_SWIPE_DOWN, SS_SWIPE_LEFT,
  SS_SWIPE_RIGHT, SS_SWIPE_UP, type SlipstreamState,
} from "@/lib/arcade/slipstream";
import { slipstreamSounds } from "@/lib/fx/gameSounds";
import { ordinal, SLIPSTREAM_BG, SLIPSTREAM_WORLD_H, SLIPSTREAM_WORLD_W, slipstreamAmbient, slipstreamArtGame, slipstreamPlayGame, slipstreamScene } from "@/lib/arcade/slipstream.renderer";
import { encodeSlipstreamRun, replaySlipstreamRun, slipstreamDealOf, SLIPSTREAM_TIME_MS, type SlipstreamResult } from "@/lib/duel/slipstream";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { SlipstreamPuzzleData } from "@/lib/duel/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

export const SLIPSTREAM_NAME = "Slipstream";

/** The intro still's autopilot: sit on the wheel ahead, jump out of it once rested (a picture only, never a run). */
function introInput(state: SlipstreamState): ArcadeInputEvent | null {
  let lane = state.lane;
  let sprint = 0;
  if (state.draft >= 0) {
    const o = rivalAt(state.rivals, state.draft, state.tick);
    lane = o.lat >= 128 ? 1 : 0;
    if (state.tick > 300 && state.energy > 500) {
      lane = 1 - lane;
      sprint = 1;
    }
  } else if (state.lat >= 128) sprint = 1;
  if (SS_DIST - state.pos < 120 * SS_M) sprint = 1;
  return sprint === state.sprint && lane === state.lane ? null : { t: state.tick + 1, k: SS_INPUT_RIDE, a: sprint, b: lane, c: 0, d: 0 };
}

function SlipstreamIntroExample() {
  const game = useMemo(() => slipstreamArtGame(), []);
  return (
    <ArtStill
      game={game}
      worldW={SLIPSTREAM_WORLD_W}
      worldH={SLIPSTREAM_WORLD_H}
      seed={11}
      ticks={420}
      input={introInput}
      caption="Sit in a rival's slipstream to save energy, then swing out and sprint past. Beat all five to the line."
    />
  );
}

/** A swipe: this many world px within SLIPSTREAM_SWIPE_TICKS, mostly along one axis. */
export const SLIPSTREAM_SWIPE_PX = 40;
export const SLIPSTREAM_SWIPE_TICKS = 12;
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
  const game = useMemo(() => slipstreamPlayGame(level), [level]);
  const started = useRef(false);
  const tickNow = useRef(0);
  /** The finger: its recent points (world px, tick), whether it is a hold in the lower half, and whether it swiped. */
  const finger = useRef<{ trail: { x: number; y: number; t: number }[]; since: number; low: boolean; swiped: boolean } | null>(null);
  const keys = useRef(new Set<string>());
  /** Swipes asked for (kind 11 directions), sent one a tick before the ride input. */
  const swipes = useRef<number[]>([]);

  const swipe = (a: number) => {
    if (swipes.current.length < 3) swipes.current.push(a);
  };

  /** Sprinting now: a held key, or a press in the lower half held long enough without a swipe. */
  const sprinting = (): number => {
    if (keys.current.has(" ") || keys.current.has("ArrowUp")) return 1;
    const f = finger.current;
    return f && f.low && !f.swiped && tickNow.current - f.since >= SLIPSTREAM_HOLD_TICKS ? 1 : 0;
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    started.current = true;
    const t = tickNow.current;
    if (kind === "down") {
      finger.current = { trail: [{ x, y, t }], since: t, low: y >= SLIPSTREAM_HOLD_TOP, swiped: false };
      return null;
    }
    const f = finger.current;
    if (!f) return null;
    f.trail.push({ x, y, t });
    while (f.trail.length > 1 && t - f.trail[0]!.t > SLIPSTREAM_SWIPE_TICKS) f.trail.shift();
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
    if (kind === "up") finger.current = null;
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
      label={`${SLIPSTREAM_NAME}: hold the lower half to sprint; swipe left or right to change lane or cover an attack, up in a bend to climb, down to dive`}
      background={SLIPSTREAM_BG}
      fitWorld
      scene={slipstreamScene}
      ambient={slipstreamAmbient}
      sounds={slipstreamSounds}
      // The finishes play out in the world before the reveal (the gallery: FIRST OVER THE LINE and the gold lights on a
      // win; the lights dimming blue on a loss). Display only: the answer is the run as it ended.
      endHoldMs={(state: SlipstreamState) => (state.ended === 1 && slipstreamPlace(state) === 1 ? SLIPSTREAM_WIN_HOLD_MS : state.ended ? SLIPSTREAM_LOSS_HOLD_MS : 0)}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={SLIPSTREAM_WORLD_W}
      worldH={SLIPSTREAM_WORLD_H}
      game={game}
      checkpoint={slipstreamCheckpoint}
      interval={SS_CHECKPOINT_INTERVAL}
      encodeRun={encodeSlipstreamRun}
      pointer={(kind, x, y) => pointer(kind, x, y)}
      tickInput={tickInput}
      view3d="slipstream"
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
  const data = slipstreamDealOf(puzzle);
  if (!data) return null;
  const result = replaySlipstreamRun(data.seed, myAnswer ?? "", data.level ?? null);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{`${result.score} points`}</p>
      <p className="whitespace-normal break-words text-center font-mono text-sm text-foreground">{slipstreamLine(result)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail} · ${part.points} of ${part.max}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{`The same ${SS_RIVALS} rivals for everyone`}</p>
    </div>
  );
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
    goal: "Three laps against five rivals: beat them all to the line.",
    how: [
      { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
      { action: "Hold anywhere below", detail: "to sprint; let go to stop. It drains your energy, three times slower in a slipstream." },
      { action: "Swipe left or right", detail: "to change lane. When a rival attacks, swipe to his side before the gold ring closes to ride on his wheel." },
      { action: "Swipe up in a bend", detail: "to climb the banking, then swipe down as you leave it to swoop: on the gold chevrons for a perfect swoop." },
    ],
    score: "Rivals beaten: 20 for each of 5, up to 100. Slipstream: up to 40 for 20 seconds in one. Slingshots: 6 for each rival you pass straight out of their slipstream or a swoop, up to 30. Speed: up to 30 for beating the fastest rival's time. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: SlipstreamIntroExample,
  Stage: SlipstreamStage,
  Reveal: SlipstreamReveal,
};

export { SlipstreamStage, SlipstreamReveal, SlipstreamIntroExample };

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const slipstreamPuzzle: PuzzleDefinition = {
  key: "slipstream",
  category: "arcade",
  ...slipstreamPuzzleParts,
  name: gameDisplayName("slipstream"),
  generate: () => ({ type: "slipstream", seed: 1, slipstreamRev: 1 }) satisfies SlipstreamPuzzleData,
};

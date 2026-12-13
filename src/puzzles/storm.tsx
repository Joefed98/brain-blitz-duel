/**
 * The Storm's stage, reveal and intro example (stormRev 1, Joulz, Dec 2026; docs/arcade-standard/storm.md), the first
 * half: written, unregistered. Nothing imports this file yet; the second half adds the registry entry from
 * `stormPuzzleParts` (everything a PuzzleDefinition needs but key, category and generate).
 *
 * The control: a relative drag. Wherever the finger goes down, the spark's target moves by the finger's movement × 1.35
 * from where the target was, so the thumb never covers the spark; the stage sends the target (kind 7, whole world px)
 * only on ticks where it changes, and the sim moves the spark toward it at its capped speed. On a computer the arrow
 * keys move the target.
 */
import { useMemo, useRef } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  stormClampTarget, stormSeconds, STORM_CELLS, STORM_CHECKPOINT_INTERVAL, STORM_INPUT_TARGET, STORM_START_X, STORM_START_Y, stormCheckpoint, stormLaneBand, STORM_LANES, STORM_LANE_COUNT, STORM_TOP, type StormState,
} from "@/lib/arcade/storm";
import { STORM_BG, STORM_WORLD_H, STORM_WORLD_W, stormArtGame, stormScene } from "@/lib/arcade/storm.renderer";
import { encodeStormRun, replayStormRun, stormDealOf, STORM_TIME_MS, type StormResult } from "@/lib/duel/storm";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

export const STORM_NAME = "The Storm";
/** The finger's movement is scaled by this onto the target (the prototype's feel). */
export const STORM_DRAG_GAIN = 1.35;
/** Arrow keys move the target this many world px a tick. */
const KEY_STEP = 7;
const ARROWS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

/** The intro still: a fixed seed a few seconds in, the spark heading for a lane pattern's safe lane, else chasing the
 * gold cells (an autopilot for the picture only). */
function introInput(state: StormState): ArcadeInputEvent | null {
  const lanes = state.plan.threats.find((t) => t.k === STORM_LANES && state.tick >= t.t0 && state.tick <= t.end);
  if (lanes) {
    const rows = lanes.x === 1;
    let best: number | null = null;
    const at = rows ? state.py : state.px;
    for (let i = 0; i < STORM_LANE_COUNT; i++) {
      if (lanes.w & (1 << i)) continue;
      const [a, b] = stormLaneBand(rows, i);
      const lo = Math.max(a, (rows ? STORM_TOP : 0) * 256);
      const hi = Math.min(b, (rows ? STORM_WORLD_H : STORM_WORLD_W) * 256);
      const mid = (lo + hi) >> 1;
      if (best === null || Math.abs(mid - at) < Math.abs(best - at)) best = mid;
    }
    if (best !== null) return { t: state.tick + 1, k: STORM_INPUT_TARGET, a: rows ? state.px >> 8 : best >> 8, b: rows ? best >> 8 : state.py >> 8, c: 0, d: 0 };
  }
  const cell = state.plan.cells.find((c, i) => state.tick >= c.t0 && state.tick <= c.end && !(state.got & (1 << i)));
  if (!cell) return null;
  return { t: state.tick + 1, k: STORM_INPUT_TARGET, a: cell.x >> 8, b: cell.y >> 8, c: 0, d: 0 };
}

function StormIntroExample() {
  const game = useMemo(() => stormArtGame(), []);
  return (
    <ArtStill
      game={game}
      worldW={STORM_WORLD_W}
      worldH={STORM_WORLD_H}
      seed={7}
      ticks={455}
      input={introInput}
      caption="Drag anywhere to move your spark. Dodge the storm, grab the gold, slip past close."
    />
  );
}

function StormStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = stormDealOf(puzzle);
  const level = data?.level ?? null;
  const game = useMemo(() => stormArtGame(level), [level]);
  const latest = useRef<StormState | null>(null);
  const target = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ fx: number; fy: number; bx: number; by: number } | null>(null);
  const held = useRef(new Set<string>());

  const currentTarget = () => target.current ?? (latest.current ? { x: latest.current.tx, y: latest.current.ty } : { x: STORM_START_X, y: STORM_START_Y });

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") {
      const base = currentTarget();
      drag.current = { fx: x, fy: y, bx: base.x, by: base.y };
      return { k: STORM_INPUT_TARGET, a: base.x, b: base.y, c: 0 };
    }
    const d = drag.current;
    if (!d) return null;
    const wantX = d.bx + (x - d.fx) * STORM_DRAG_GAIN;
    const wantY = d.by + (y - d.fy) * STORM_DRAG_GAIN;
    const t = stormClampTarget(Math.round(wantX), Math.round(wantY));
    // Held at an edge: re-anchor, so the target leaves the edge as soon as the finger turns back.
    if (t.x !== Math.round(wantX)) d.fx = x - (t.x - d.bx) / STORM_DRAG_GAIN;
    if (t.y !== Math.round(wantY)) d.fy = y - (t.y - d.by) / STORM_DRAG_GAIN;
    target.current = t;
    if (kind === "up") drag.current = null;
    return { k: STORM_INPUT_TARGET, a: t.x, b: t.y, c: 0 };
  };

  const tickInput = (state: StormState): PointerPayload | null => {
    latest.current = state;
    if (!held.current.size) return null;
    const base = currentTarget();
    const dx = (held.current.has("ArrowRight") ? KEY_STEP : 0) - (held.current.has("ArrowLeft") ? KEY_STEP : 0);
    const dy = (held.current.has("ArrowDown") ? KEY_STEP : 0) - (held.current.has("ArrowUp") ? KEY_STEP : 0);
    const t = stormClampTarget(base.x + dx, base.y + dy);
    target.current = t;
    return { k: STORM_INPUT_TARGET, a: t.x, b: t.y, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="storm"
      label={`${STORM_NAME}: drag anywhere to move your spark; dodge the bolts, sparks, rings and walls`}
      background={STORM_BG}
      fitWorld
      scene={stormScene}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={STORM_WORLD_W}
      worldH={STORM_WORLD_H}
      game={game}
      checkpoint={stormCheckpoint}
      interval={STORM_CHECKPOINT_INTERVAL}
      encodeRun={encodeStormRun}
      pointer={pointer}
      tickInput={tickInput}
      keys={(kind, key) => {
        if (!ARROWS.includes(key)) return false;
        if (kind === "down") held.current.add(key);
        else held.current.delete(key);
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function stormLine(r: Pick<StormResult, "outlasted" | "survived" | "hits" | "cells" | "closes">): string {
  const how = r.outlasted ? (r.hits ? `Outlasted it · ${r.hits} hit${r.hits === 1 ? "" : "s"}` : "Outlasted it untouched") : `Struck down at ${stormSeconds(r.survived)}`;
  return `${how} · ${r.cells} of ${STORM_CELLS} gold · ${r.closes} close call${r.closes === 1 ? "" : "s"}`;
}

function StormReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = stormDealOf(puzzle);
  if (!data) return null;
  const result = replayStormRun(data.seed, myAnswer ?? "", data.level ?? null);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{`${result.score} points`}</p>
      <p className="whitespace-normal break-words text-center font-mono text-sm text-foreground">{stormLine(result)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail} · ${part.points} of ${part.max}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same storm for everyone</p>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("storm"), category (the Joulz games' own, added in the second half) and
 * generate (`generateStorm(roomSeed, level)` from src/lib/duel/storm.server.ts). `timeLimitMs` is the round's clock.
 */
export const stormPuzzleParts = {
  name: STORM_NAME,
  timeLimitMs: STORM_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Outlast the storm for 90 seconds.",
    how: [
      { action: "Drag anywhere", detail: "to move your spark; it follows your finger from a distance." },
      { action: "Every threat warns first:", detail: "lit lanes leave a safe one, a closing ring shows its pocket, a sweep shows its gap." },
      { action: "Three hits", detail: "and you are struck down. Grab the gold cells; slip past threats for close calls." },
    ],
    score: "Survived: every second counts the same, up to 100. Gold cells: 2 for each of 20, up to 40. Close calls: 4 each, up to 40. Untouched: outlast it with no hit, 20. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: StormIntroExample,
  Stage: StormStage,
  Reveal: StormReveal,
};

export { StormStage, StormReveal, StormIntroExample };

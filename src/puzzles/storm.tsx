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
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  stormClampTarget, stormSeconds, STORM_CELLS, STORM_CHECKPOINT_INTERVAL, STORM_INPUT_TARGET, STORM_START_X, STORM_START_Y, stormCheckpoint, stormLaneBand, STORM_LANES, STORM_LANE_COUNT, STORM_TOP, type StormState,
} from "@/lib/arcade/storm";
import { drawStormRunPicture, STORM_ARENA_H, STORM_BG, STORM_RUN_COLOURS, STORM_WORLD_H, STORM_WORLD_W, stormArtGame, stormScene } from "@/lib/arcade/storm.renderer";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { encodeStormRun, stormDealOf, stormRunSummary, STORM_TIME_MS, type StormResult } from "@/lib/duel/storm";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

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
      caption="Drag anywhere to move your spark. Dodge the storm, grab the gold, step out of its way at the last moment."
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

/* ============================ The reveal: the run's picture ============================ */

/** One big number with its short label and a mark in the picture's colour for it. */
function StormStat({ value, label, name, mark }: { value: string; label: string; name: string; mark: string }) {
  return (
    <div data-storm-stat={name} className="flex min-w-0 items-center gap-2">
      <span aria-hidden="true" className="block h-8 w-1 shrink-0 rounded-full" style={{ background: mark }} />
      <span className="flex min-w-0 flex-col">
        <span className="text-3xl font-extrabold leading-none tabular-nums text-foreground">{value}</span>
        <span className="mt-1 whitespace-nowrap text-sm font-semibold text-muted-foreground">{label}</span>
      </span>
    </div>
  );
}

/** A legend entry: its mark and a short plain label. */
function StormLegend({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <span data-storm-legend={name} className="flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-foreground">
      <span aria-hidden="true" className="inline-flex h-4 w-4 items-center justify-center">
        {children}
      </span>
      {label}
    </span>
  );
}

/**
 * The reveal's picture of the run (PuzzleDefinition.RunPicture, the Action and Strategy reveals' pattern; display only):
 * the stored log replayed through the real sim (stormRunSummary), drawn as the arena with the spark's path faint, where
 * it was struck (numbered), its close calls and the gold cells taken and missed (drawStormRunPicture), beside the four
 * numbers that explain the score, with a legend under it. Never a grade: the score is the replay's.
 */
export function StormRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = stormDealOf(puzzle);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const summary = useMemo(() => (data ? stormRunSummary(data.seed, myAnswer ?? "", data.level ?? null) : null), [data?.seed, data?.level, myAnswer]);
  useEffect(() => {
    const width = Math.round(wrap.current?.getBoundingClientRect().width || 340);
    // The picture takes a little over half the row, at the arena's own shape.
    const w = Math.max(140, Math.min(210, Math.round(width * 0.52)));
    setBox({ w, h: Math.round((w * STORM_ARENA_H) / STORM_WORLD_W) });
  }, []);
  useEffect(() => {
    const node = canvas.current;
    if (!node || !summary || !box) return;
    const ratio = arcadeCanvasRatio();
    node.width = Math.round(box.w * ratio);
    node.height = Math.round(box.h * ratio);
    const ctx = node.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawStormRunPicture(ctx, summary, { width: box.w, height: box.h });
  }, [summary, box]);
  if (!summary) return null;
  const survived = stormSeconds(summary.survived);
  const hitsLabel = summary.outlasted ? (summary.hits ? "Hits · outlasted" : "Hits · untouched") : "Hits · struck down";
  return (
    <div data-storm-run-picture="" className="flex w-full shrink-0 flex-col items-center gap-3">
      <div ref={wrap} className="flex w-full items-center justify-center gap-4">
        <canvas
          ref={canvas}
          role="img"
          data-storm-arena
          className="block shrink-0 rounded-lg"
          style={box ? { width: box.w, height: box.h } : { width: 180, height: 332 }}
          aria-label={`Your run: ${summary.outlasted ? "outlasted the storm" : `struck down at ${stormSeconds(summary.survived)}`}, ${summary.hits} ${summary.hits === 1 ? "hit" : "hits"}, ${summary.cells} of ${STORM_CELLS} gold cells, ${summary.closes} close ${summary.closes === 1 ? "call" : "calls"}`}
        />
        <div className="flex min-w-0 flex-col justify-center gap-5">
          <StormStat name="survived" value={survived} label={summary.outlasted ? "Outlasted" : "Survived"} mark={STORM_RUN_COLOURS.spark} />
          <StormStat name="gold" value={`${summary.cells}/${STORM_CELLS}`} label="Gold cells" mark={STORM_RUN_COLOURS.cell} />
          <StormStat name="close" value={String(summary.closes)} label="Close calls" mark={STORM_RUN_COLOURS.close} />
          <StormStat name="hits" value={String(summary.hits)} label={hitsLabel} mark={STORM_RUN_COLOURS.hit} />
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        <StormLegend name="path" label="Your path">
          <span className="block h-1 w-4 rounded" style={{ background: STORM_RUN_COLOURS.path }} />
        </StormLegend>
        <StormLegend name="cell" label="Gold taken">
          <span className="block h-2.5 w-2.5 rotate-45" style={{ background: STORM_RUN_COLOURS.cell }} />
        </StormLegend>
        {summary.cellMarks.some((c) => !c.taken) ? (
          <StormLegend name="missed" label="Gold missed">
            <span className="block h-2.5 w-2.5 rotate-45 border-2" style={{ borderColor: STORM_RUN_COLOURS.missed }} />
          </StormLegend>
        ) : null}
        <StormLegend name="close" label="Close call">
          <span className="block h-3 w-3 rounded-full border-2" style={{ borderColor: STORM_RUN_COLOURS.close }} />
        </StormLegend>
        {summary.hits > 0 ? (
          <StormLegend name="hit" label={summary.hits === 1 ? "Hit" : "Hits"}>
            <span className="block h-3 w-3 rounded-full" style={{ background: STORM_RUN_COLOURS.hit }} />
          </StormLegend>
        ) : null}
      </div>
    </div>
  );
}

/** The game's own reveal: the run's picture and numbers, then the score's parts, small. */
function StormReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = stormDealOf(puzzle);
  const result = useMemo(() => (data ? stormRunSummary(data.seed, myAnswer ?? "", data.level ?? null) : null), [data?.seed, data?.level, myAnswer]);
  if (!data || !result) return null;
  return (
    <div data-storm-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-4 overflow-y-auto">
      <p className="text-center text-sm font-semibold text-muted-foreground">{stormLine(result)}</p>
      <StormRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />
      <div data-storm-parts="" className="grid w-full max-w-sm grid-cols-2 gap-x-4 gap-y-1">
        {result.parts.map((part) => (
          <p key={part.key} className="flex items-baseline justify-between gap-2 text-sm text-muted-foreground">
            <span className="truncate">{part.label}</span>
            <span className="tabular-nums text-foreground">{`${part.points}/${part.max}`}</span>
          </p>
        ))}
      </div>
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
      { action: "Three hits", detail: "and you are struck down. Grab the gold cells; leave a threat's path at the last moment for a close call." },
    ],
    score: "Survived: every second counts the same, up to 100. Gold cells: 2 for each of 20, up to 40. Close calls (getting out of a threat's way at the last moment): 4 each, up to 40. Untouched: outlast it with no hit, 20. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: StormIntroExample,
  Stage: StormStage,
  Reveal: StormReveal,
  RunPicture: StormRunPicture,
};

export { StormStage, StormReveal, StormIntroExample };

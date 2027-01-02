/**
 * The Storm's stage, reveal and intro example (stormRev 1 to 3, Joulz, Dec 2026; docs/arcade-standard/storm.md).
 *
 * The control: a relative drag. Wherever the finger goes down, the spark's target moves by the finger's movement × 1.35
 * from where the target was, so the thumb never covers the spark; the stage sends the target (kind 7, whole world px)
 * only on ticks where it changes, and the sim moves the spark toward it at its capped speed. On a computer the arrow
 * keys move the target.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  stormClampTarget, stormSeconds, stormStage, stormCellsDealt, stormIsOut, STORM_CHECKPOINT_INTERVAL, STORM_INPUT_TARGET, STORM_START_X, STORM_START_Y, stormCheckpoint, stormLaneBand, STORM_REV_SURVIVAL, STORM_REV_THREE, STORM_LANES, STORM_LANE_COUNT, STORM_TOP, type StormState,
} from "@/lib/arcade/storm";
import {
  drawStormRunPicture, drawStormTimeline, STORM_ARENA_H, STORM_BG, STORM_RUN_COLOURS, STORM_STAGE_PATH, STORM_TIMELINE_H, STORM_WORLD_H, STORM_WORLD_W, stormArtGame, stormEndHoldMs, stormScene,
  stormSceneKey,
} from "@/lib/arcade/storm.renderer";
import { STORM_FINISH_LOSS_MS, STORM_FINISH_WIN_MS } from "@/lib/arcade/storm2.renderer";
import { StormBox } from "@/components/joulz/StormBox";
import { stormBoxLine } from "@/components/joulz/lines";
import { StormFoot } from "@/components/joulz/StormFoot";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { columnOver, scrollerOf } from "@/components/duel/fitPicture";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { stormSounds } from "@/lib/fx/gameSounds";
import { encodeStormRun, stormDealOf, stormRunSummary, STORM_TIME_MS, type StormResult } from "@/lib/duel/storm";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import type { StormPuzzleData } from "@/lib/duel/types";
import { gameDisplayName } from "@/lib/duel/gameNames";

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
  const game = useMemo(() => stormArtGame(null, STORM_REV_THREE), []);
  return (
    <ArtStill
      game={game}
      worldW={STORM_WORLD_W}
      worldH={STORM_WORLD_H}
      seed={7}
      ticks={455}
      input={introInput}
      caption="Drag anywhere to move your spark. Dodge the storm, grab the gold and outlast three storms."
    />
  );
}

function StormStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = stormDealOf(puzzle);
  const level = data?.level ?? null;
  const rev = data?.stormRev ?? STORM_REV_THREE;
  const game = useMemo(() => stormArtGame(level, rev), [level, rev]);
  const latest = useRef<StormState | null>(null);
  const target = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ fx: number; fy: number; bx: number; by: number } | null>(null);
  const finger = useRef({ x: 0, y: 0 });
  const wasOut = useRef(false);
  const held = useRef(new Set<string>());

  const currentTarget = () => target.current ?? (latest.current ? { x: latest.current.tx, y: latest.current.ty } : { x: STORM_START_X, y: STORM_START_Y });

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    finger.current = { x, y };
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
    // stormRev 3's return: the spark stands at the start place again, so the drag goes on from there, wherever the finger is.
    const back = wasOut.current && !stormIsOut(state);
    wasOut.current = stormIsOut(state);
    if (back) {
      target.current = null;
      if (drag.current) drag.current = { fx: finger.current.x, fy: finger.current.y, bx: state.tx, by: state.ty };
      return { k: STORM_INPUT_TARGET, a: state.tx, b: state.ty, c: 0 };
    }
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
      fingers="next"
      diagKey="storm"
      sounds={stormSounds}
      label={`${STORM_NAME}: drag anywhere to move your spark; dodge the bolts, sparks, rings and walls`}
      background={STORM_BG}
      fitWorld
      fillSlot={rev >= STORM_REV_SURVIVAL}
      scene={stormScene}
      sceneKey={stormSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={STORM_WORLD_W}
      worldH={STORM_WORLD_H}
      game={game}
      ghost={COURSE_GHOSTS.storm.read}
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
      endHoldMs={stormEndHoldMs}
      overlay={rev >= STORM_REV_SURVIVAL ? <StormFoot /> : undefined}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function stormLine(r: Pick<StormResult, "outlasted" | "survived" | "storms" | "hits" | "cells" | "cellsDealt" | "closes" | "state">): string {
  const how = r.outlasted ? (r.hits ? `Outlasted it · ${r.hits} hit${r.hits === 1 ? "" : "s"}` : "Outlasted it untouched") : `Struck down at ${stormSeconds(r.survived)}`;
  // stormRev 2: close calls earn nothing, so they leave the headline.
  // stormRev 3: how many of the three storms were lasted.
  if (r.state.rev >= STORM_REV_THREE) return `${r.outlasted ? how : `Outlasted ${r.storms ?? 0} of 3 storms`} · ${r.cells} of ${r.cellsDealt} gold`;
  if (r.state.rev >= STORM_REV_SURVIVAL) return `${how} · ${r.cells} of ${r.cellsDealt} gold`;
  return `${how} · ${r.cells} of ${r.cellsDealt} gold · ${r.closes} close call${r.closes === 1 ? "" : "s"}`;
}

/* ============================ The reveal: the run's picture ============================ */

/** One big number with its short label, marked on its left in the picture's colour for it. */
function StormStat({ value, label, name, mark, compact }: { value: string; label: string; name: string; mark: string; compact: boolean }) {
  return (
    <div data-storm-stat={name} className="flex min-w-0 flex-col pl-2.5" style={{ borderLeft: `3px solid ${mark}` }}>
      <span className="whitespace-nowrap font-black leading-none tabular-nums text-foreground" style={{ fontSize: compact ? 24 : 30 }}>
        {value}
      </span>
      <span className="mt-1 whitespace-nowrap font-semibold text-muted-foreground" style={{ fontSize: compact ? 12 : 13 }}>
        {label}
      </span>
    </div>
  );
}

/** A legend entry: its mark and a short plain label. */
function StormLegend({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <span data-storm-legend={name} className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-muted-foreground">
      <span aria-hidden="true" className="inline-flex h-3 w-3 items-center justify-center">
        {children}
      </span>
      {label}
    </span>
  );
}

/** The picture's smallest height (CSS px): below this it would stop reading, so the reveal scrolls instead. */
const PICTURE_MIN_H = 150;

/**
 * The reveal's picture of the run (PuzzleDefinition.RunPicture, the Action and Strategy reveals' pattern; display only),
 * as the signed gallery (stormRev 3: its three storms in place of the five stages): the stored log replayed through the real sim (stormRunSummary), drawn on the game's own plain
 * (the path coloured by the storm stage it was run in, the start ringed, an outlasted run's end lit, gold taken and
 * missed, close calls as cyan rings, numbered red hits; drawStormRunPicture) beside the four numbers that explain the
 * score, then the 90 s as a timeline of its five storm stages with every gold cell, close call and hit
 * (drawStormTimeline), and the legend. The picture sizes from the space left, so the reveal never scrolls on a phone.
 * Never a grade: the score is the replay's.
 */
export function StormRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = stormDealOf(puzzle);
  const card = useRef<HTMLDivElement | null>(null);
  const picture = useRef<HTMLCanvasElement | null>(null);
  const timeline = useRef<HTMLCanvasElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number; tw: number } | null>(null);
  const [fit, setFit] = useState(0);
  const summary = useMemo(() => (data ? stormRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.stormRev) : null), [data?.seed, data?.level, data?.stormRev, myAnswer]);

  // Start at the largest picture the width allows; then shrink it by whatever the reveal overflows its column.
  useLayoutEffect(() => {
    const node = card.current;
    if (!node) return;
    const inner = Math.max(200, Math.round(node.clientWidth - 20));
    const w = Math.round(inner * 0.58);
    setBox({ w, h: Math.round((w * STORM_ARENA_H) / STORM_WORLD_W), tw: inner });
  }, [fit, summary]);
  useLayoutEffect(() => {
    if (!box) return;
    const scroller = scrollerOf(card.current);
    if (!scroller) return;
    const over = columnOver(picture.current);
    if (over > 0 && box.h > PICTURE_MIN_H) {
      const h = Math.max(PICTURE_MIN_H, box.h - over - 1);
      setBox({ ...box, h, w: Math.round((h * STORM_WORLD_W) / STORM_ARENA_H) });
    }
  }, [box]);
  useEffect(() => {
    const scroller = scrollerOf(card.current);
    if (!scroller || typeof ResizeObserver === "undefined") return;
    let last = `${scroller.clientWidth}x${scroller.clientHeight}`;
    const watch = new ResizeObserver(() => {
      const now = `${scroller.clientWidth}x${scroller.clientHeight}`;
      if (now === last) return;
      last = now;
      setFit((n) => n + 1);
    });
    watch.observe(scroller);
    return () => watch.disconnect();
  }, []);

  // A narrower fit can supersede the first box in the same layout pass.
  // Keep the timeline when only the height changes and skip identical fits.
  const drawn = useRef<{ summary: typeof summary; w: number; h: number; tw: number; ratio: number } | null>(null);
  useEffect(() => {
    if (!summary || !box) {
      drawn.current = null;
      return;
    }
    const last = drawn.current;
    const ratio = arcadeCanvasRatio();
    const fresh = !last || last.summary !== summary || last.ratio !== ratio;
    drawn.current = { summary, ...box, ratio };
    const pic = picture.current;
    if (pic && (fresh || last.w !== box.w || last.h !== box.h)) {
      pic.width = Math.round(box.w * ratio);
      pic.height = Math.round(box.h * ratio);
      const ctx = pic.getContext("2d");
      if (ctx) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawStormRunPicture(ctx, summary, { width: box.w, height: box.h });
      }
    }
    const tl = timeline.current;
    if (tl && (fresh || last.tw !== box.tw)) {
      tl.width = Math.round(box.tw * ratio);
      tl.height = Math.round(STORM_TIMELINE_H * ratio);
      const ctx = tl.getContext("2d");
      if (ctx) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawStormTimeline(ctx, summary, box.tw);
      }
    }
  }, [summary, box]);
  if (!summary) return null;
  const survived = stormSeconds(summary.survived);
  const three = summary.state.rev >= STORM_REV_THREE;
  const hitsLabel = three ? (summary.hits || !summary.outlasted ? "Hits" : "Hits · untouched") : summary.outlasted ? (summary.hits ? "Hits · outlasted" : "Hits · untouched") : "Hits · struck down";
  const compact = (box?.h ?? 400) < 250;
  return (
    <div
      ref={card}
      data-fits-itself=""
      data-storm-run-picture=""
      className="flex w-full shrink-0 flex-col rounded-2xl p-2.5 ring-1 ring-primary/20"
      style={{ background: "color-mix(in srgb, var(--jz-bg) 72%, transparent)" }}
    >
      <div className="flex w-full items-stretch gap-2.5">
        <canvas
          ref={picture}
          role="img"
          data-storm-arena
          className="block shrink-0"
          style={box ? { width: box.w, height: box.h } : { width: 180, height: 332 }}
          aria-label={`Your run: ${summary.outlasted ? "outlasted the storm" : three ? `outlasted ${summary.storms ?? 0} of 3 storms` : `struck down at ${stormSeconds(summary.survived)}, in STORM ${stormStage(Math.max(0, summary.survived - 1))}`}, ${summary.hits} ${summary.hits === 1 ? "hit" : "hits"}, ${summary.cells} of ${summary.cellsDealt} gold cells, ${summary.closes} close ${summary.closes === 1 ? "call" : "calls"}`}
        />
        <div className="flex min-w-0 flex-1 flex-col justify-around gap-2">
          <StormStat name="survived" value={survived} label={three && !summary.outlasted ? `Outlasted ${summary.storms ?? 0} of 3` : summary.outlasted ? "Outlasted" : "Survived"} mark={STORM_RUN_COLOURS.spark} compact={compact} />
          <StormStat name="gold" value={`${summary.cells}/${summary.cellsDealt}`} label="Gold cells" mark={STORM_RUN_COLOURS.cell} compact={compact} />
          {summary.state.rev >= STORM_REV_SURVIVAL ? null : <StormStat name="close" value={String(summary.closes)} label="Close calls" mark={STORM_RUN_COLOURS.close} compact={compact} />}
          <StormStat name="hits" value={String(summary.hits)} label={hitsLabel} mark={STORM_RUN_COLOURS.hit} compact={compact} />
        </div>
      </div>
      <canvas
        ref={timeline}
        data-storm-timeline=""
        aria-hidden="true"
        className="mt-2 block shrink-0"
        style={{ width: box?.tw ?? "100%", height: STORM_TIMELINE_H }}
      />
      <div className="mt-1.5 flex w-full flex-wrap items-center gap-x-3 gap-y-1">
        <StormLegend name="path" label="Your path">
          <span className="block w-3" style={{ height: 3, background: STORM_STAGE_PATH[2] }} />
        </StormLegend>
        <StormLegend name="cell" label="Gold">
          <span className="block h-2 w-2 rotate-45" style={{ background: STORM_RUN_COLOURS.cell }} />
        </StormLegend>
        {summary.cellMarks.some((c) => !c.taken) ? (
          <StormLegend name="missed" label="Missed">
            <span className="block h-2 w-2 rotate-45 border border-dashed" style={{ borderColor: STORM_RUN_COLOURS.missed }} />
          </StormLegend>
        ) : null}
        <StormLegend name="close" label="Close call">
          <span className="block h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: STORM_RUN_COLOURS.close }} />
        </StormLegend>
        <StormLegend name="hit" label="Hit">
          <span className="block h-2.5 w-2.5 rounded-full" style={{ background: STORM_RUN_COLOURS.hit }} />
        </StormLegend>
      </div>
    </div>
  );
}

/** The game's own reveal: the run's picture and numbers, then the score's parts, small. */
function StormReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = stormDealOf(puzzle);
  const result = useMemo(() => (data ? stormRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.stormRev) : null), [data?.seed, data?.level, data?.stormRev, myAnswer]);
  if (!data || !result) return null;
  return (
    <div data-storm-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="text-center text-sm font-semibold text-muted-foreground">{stormLine(result)}</p>
      <StormRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />
      <p className="text-center text-sm font-bold">{result.cellsDealt - result.cells} gold missed · {result.closes} close calls</p>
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
  /** The finish is drawn by storm2.renderer.ts on the round end's moment; stormRev 1's rounds end as they did. */
  roundEnd: arcadeRoundEnd<StormState>({
    outcome: (s) => (s.rev < STORM_REV_SURVIVAL ? null : s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "struck" : "clock" }),
    finishMs: { win: STORM_FINISH_WIN_MS, loss: STORM_FINISH_LOSS_MS },
    Box: StormBox,
    line: stormBoxLine,
  }),
  IntroExample: StormIntroExample,
  Stage: StormStage,
  Reveal: StormReveal,
  RunPicture: StormRunPicture,
};

/** The Storm's registry entry (the second half, 18 Dec 2026): the deal is the server's (`generateStorm`). */
export const stormPuzzle: PuzzleDefinition = {
  key: "storm",
  category: "arcade",
  ...stormPuzzleParts,
  name: gameDisplayName("storm"),
  generate: () => ({ type: "storm", seed: 1, stormRev: STORM_REV_THREE }) satisfies StormPuzzleData,
};

export { StormStage, StormReveal, StormIntroExample };

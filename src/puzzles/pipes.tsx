import { lastMoment, roomFor } from "@/lib/duel/longRound";
import { usePatternCounter } from "@/components/puzzles/pattern/PatternCounter";
import { pipelineDepths } from "@/components/puzzles/pipelineFlow";
import { PIPE_ARMS, PipeArt, PipeDefs, PipeSurge } from "@/components/puzzles/pattern/pipesArt";
import {
  PIPES_FINISH_REDUCED_MS,
  PIPES_LOSS_MS,
  PIPES_WIN_MS,
  pipeFinishFlowDelay,
  pipeMistakeFx,
  pipeTurnFx,
  planDrain,
  planWaterIn,
  playPipesLoss,
  playPipesWin,
  runWater,
  sourceBubbles,
} from "@/components/puzzles/pattern/pipesFx";
import { soundCue, useSolveMoment } from "@/lib/fx/patternFx";
import { soundCue as soundCueAt } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { useRevealHosted, useRevealViews } from "@/components/duel/revealContext";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { Button } from "@/design/components/Button";
import { useRevealBoardWidth } from "@/components/puzzles/pattern/revealBoard";
import { useFrameProgress } from "@/components/puzzles/batchP/LiveSummary";
import { FramePills, parPills } from "@/components/puzzles/pattern/framePills";
import { HudPills } from "@/components/puzzles/HudPills";
import {
  decodePipesTurns,
  encodePipesTapAnswer,
  encodePipesTurnAnswer,
  pipesAfterTurns,
  type PipesTurn,
} from "@/lib/duel/depth4/pipesTaps";
import { usesPatternNov15 } from "@/lib/duel/patternNov15";
import { prePatternDec22Pinned, usesPatternDec22 } from "@/lib/duel/patternDec22";
import { decodePipesLog, encodePipesLog, PIPES_EVENT_CAP, quarterTurns, runPipes, sealedPipes, type PipesEvent } from "@/lib/duel/pipesValve";
import { serverNow } from "@/lib/duel/clock";
import { PlayActions, PlayCount } from "@/components/frame/Placement";
import { CornerButton, LookStage } from "@/components/puzzles/pattern/looks/LookStage";
import { PipelineBoard, type PipelineFlow } from "@/components/puzzles/pattern/looks/PipelineBoard";
import { PipelineBox } from "@/components/puzzles/pattern/looks/PipelineBox";
import { PipelineWall } from "@/components/puzzles/pattern/looks/PipelineWall";
import { useLookFinish } from "@/components/puzzles/pattern/looks/useLookFinish";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { playCorrect } from "@/lib/sound";
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";

import {
  decodeSides,
  encodeSides,
  pipesDims,
  pipesState,
  rotateMask,
  tileOpenings,
  PIPE_E,
  PIPE_N,
  PIPE_S,
  PIPE_W,
} from "@/lib/duel/logic";
import { useStageState } from "@/lib/duel/stageState";
import {
  PIPES_COLS,
  PIPES_TIME_MS,
  type PipeTile,
  type PipesPuzzleData,
} from "@/lib/duel/types";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** pipesRev 5 (the Pattern overhaul): a press this long turns the tile anticlockwise. */
export const PIPES_LONG_PRESS_MS = 380;
/** pipesRev 5: a drag this far (css px) on a tile is a swipe, an anticlockwise turn. */
export const PIPES_SWIPE_PX = 14;
/** pipesRev 5: water reaching this many pipes in one turn plays the combo. */
export const PIPES_COMBO_JOIN = 6;

/** A turn's direction: 1 clockwise (a tap), -1 anticlockwise (a long press, a swipe or a right click). */
type TurnDir = 1 | -1;

/**
 * One pipe tile, drawn straight from its set of open sides. Memoised (its props are primitives,
 * the tile object kept while its sides are unchanged and a stable turn handler), so the page clock's
 * ticks never re-render the board's 49 tiles: at 4x CPU slowdown that re-render took 150-450 ms a
 * tick and held a practice round to two painted frames in its first 1.2 s (first-paint-check).
 */
const PipeTileView = memo(function PipeTileView({
  cell,
  tile,
  lit,
  source,
  leakArms = 0,
  wrong = false,
  untouched = false,
  onTurnCell,
  twoWay = false,
  label,
  inflow = 0,
  surgeDelay,
  surgeStep = 0,
  endArms = 0,
  endDelay = 0,
  halves = false,
  mark,
  defs,
}: {
  /** The board's PipeDefs id. */
  defs: string;
  cell: number;
  tile: PipeTile;
  lit: boolean;
  source: boolean;
  leakArms?: number;
  /** The reveal's highlight: the tile is not turned as in the solution. */
  wrong?: boolean;
  /** The reveal: left as dealt and still to turn (dimmed). */
  untouched?: boolean;
  onTurnCell?: ((cell: number, dir: TurnDir) => void) | undefined;
  /** pipesRev 5: long press, swipe and right click turn anticlockwise. */
  twoWay?: boolean;
  label?: string;
  inflow?: number;
  /** The solve rush's start for this tile (ms), or undefined for none. */
  surgeDelay?: number | undefined;
  surgeStep?: number;
  /** The loss finish: the open ends of the water's network in this pipe (their caps light, drip and pool). */
  endArms?: number;
  /** When this pipe's ends light in the loss (ms after it starts). */
  endDelay?: number;
  /** pipesRev 6: a tap on the left half turns it back, on the right half on. */
  halves?: boolean;
  /** pipesRev 6: a dry pipe joined to the source, or one the water reaches next. */
  mark?: "joined" | "next" | undefined;
}) {
  const mask = tileOpenings(tile);
  const [turn, setTurn] = useState<{ key: number; dir: TurnDir }>({ key: 0, dir: 1 });
  const press = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> | null; done: boolean } | null>(null);

  const turnTile = (dir: TurnDir) => {
    if (!onTurnCell) return;
    setTurn((value) => ({ key: value.key + 1, dir }));
    onTurnCell(cell, dir);
  };
  const endPress = () => {
    if (press.current?.timer) clearTimeout(press.current.timer);
    if (press.current) press.current.timer = null;
  };
  useEffect(() => () => endPress(), []);

  const gestures = twoWay && onTurnCell
    ? {
        onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
          endPress();
          if (e.button === 2) {
            // A right click (computers) is an anticlockwise turn; the click that follows is not a tap.
            press.current = { x: e.clientX, y: e.clientY, timer: null, done: true };
            turnTile(-1);
            return;
          }
          const p = { x: e.clientX, y: e.clientY, timer: null as ReturnType<typeof setTimeout> | null, done: false };
          p.timer = setTimeout(() => {
            p.timer = null;
            if (p.done) return;
            p.done = true;
            turnTile(-1);
          }, PIPES_LONG_PRESS_MS);
          press.current = p;
        },
        onPointerMove: (e: ReactPointerEvent<HTMLButtonElement>) => {
          const p = press.current;
          if (!p || p.done || !p.timer) return;
          if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < PIPES_SWIPE_PX) return;
          endPress();
          p.done = true;
          turnTile(-1);
        },
        onPointerUp: endPress,
        onPointerCancel: endPress,
        onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
      }
    : {};

  return (
    <button
      type="button"
      disabled={!onTurnCell}
      {...gestures}
      onClick={
        onTurnCell &&
        ((e: ReactMouseEvent<HTMLButtonElement>) => {
          if (halves) {
            const box = e.currentTarget.getBoundingClientRect();
            // A key press has no place on the tile: it turns clockwise.
            turnTile(e.detail > 0 && e.clientX < box.left + box.width / 2 ? -1 : 1);
            return;
          }
          // A long press or swipe already turned the tile anticlockwise: its click is not a tap.
          if (press.current?.done) {
            press.current = null;
            return;
          }
          press.current = null;
          turnTile(1);
        })
      }
      className="pipe-tile relative rounded-[6px]"
      data-lit={lit ? "true" : undefined}
      data-pipe-mark={mark}
      data-wrong={wrong ? "true" : undefined}
      data-untouched={untouched ? "true" : undefined}
      data-two-way={twoWay && onTurnCell ? "true" : undefined}
      data-pipe-cell={onTurnCell ? cell : undefined}
      data-pipe-index={cell}
      aria-label={label ?? "Pipe tile"}
    >
      <PipeArt defs={defs} inflow={inflow} mask={mask} wet={lit} source={source} leakArms={leakArms} turnKey={turn.key} turnDir={turn.dir} />
      {surgeDelay !== undefined && <PipeSurge mask={mask} inflow={inflow} delay={surgeDelay} step={surgeStep} />}
      {endArms ? <PipeEnds arms={endArms} delay={endDelay} /> : null}
    </button>
  );
});

/**
 * Per tile, the open sides of the water's network that nothing joins (the edge, or a neighbour that doesn't open
 * back): where the water leaks out. Only pipes the water reaches leak (presentation only, from the board shown).
 */
export function networkLeakArms(tiles: PipeTile[], connected: ReadonlySet<number>, cols: number): number[] {
  return tiles.map((tile, cell) => {
    if (!connected.has(cell)) return 0;
    const mask = tileOpenings(tile);
    let arms = 0;
    for (const arm of PIPE_ARMS) {
      if (!(mask & arm.bit)) continue;
      const x = (cell % cols) + arm.dx;
      const y = Math.floor(cell / cols) + arm.dy;
      const next = y * cols + x;
      const inside = x >= 0 && x < cols && y >= 0 && next < tiles.length;
      if (!inside || !(tileOpenings(tiles[next]!) & rotateMask(arm.bit, 2))) arms |= arm.bit;
    }
    return arms;
  });
}

/** Each open end's mouth in the tile (fractions), and where water spilling from it lands: it falls down the screen. */
const END_AT: Record<number, { x: number; y: number; ox: number; oy: number }> = {
  [PIPE_N]: { x: 0.5, y: 0.06, ox: 0, oy: -1 },
  [PIPE_E]: { x: 0.94, y: 0.5, ox: 1, oy: 0 },
  [PIPE_S]: { x: 0.5, y: 0.94, ox: 0, oy: 1 },
  [PIPE_W]: { x: 0.06, y: 0.5, ox: -1, oy: 0 },
};

/**
 * The loss finish at a pipe's open ends (the Pattern redesign, gallery round 3): the red cap lit at the mouth, a drop
 * and the pool it falls into below it (down the screen, whatever way the pipe points). Drawn in their finished state;
 * pipesFx's playPipesLoss runs them in (each from `data-delay`). Above the next tiles, so a pool can spread over them.
 */
function PipeEnds({ arms, delay }: { arms: number; delay: number }) {
  return (
    <span className="pipe-ends" aria-hidden="true">
      {PIPE_ARMS.filter((arm) => arms & arm.bit).map((arm) => {
        const at = END_AT[arm.bit]!;
        const fx = at.ox * 0.06;
        const fy = at.oy > 0 ? 0.2 : 0.3;
        const px = at.x + at.ox * 0.05;
        const py = at.y + (at.oy > 0 ? -0.02 : 0.04);
        const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
        return (
          <span key={arm.bit} className="pipe-end" data-pipe-end={arm.bit} data-delay={delay} data-fx={fx} data-fy={fy}>
            <span className="pipe-end-pool" style={{ left: pct(px + fx), top: pct(py + fy + 0.03) }} />
            <span className="pipe-end-cap" style={{ left: pct(at.x), top: pct(at.y) }} />
            <span className="pipe-end-drip" style={{ left: pct(px), top: pct(py) }} />
          </span>
        );
      })}
    </span>
  );
}

/** Memoised with its tiles: a clock tick above it (unchanged props) skips the whole board. */
export const PipesBoard = memo(function PipesBoard({
  tiles,
  source,
  connected,
  showLeaks = false,
  wrong,
  untouched,
  onTurn,
  twoWay = false,
  gap = 6,
  cols = PIPES_COLS,
  solvedFlow = false,
  animateWater = false,
  finish = null,
  valve,
}: {
  tiles: PipeTile[];
  source: number;
  connected: Set<number>;
  /** Draws the water spilling from every open end of the network. */
  showLeaks?: boolean;
  /** Tiles to outline red (the reveal: not as in the solution). */
  wrong?: ReadonlySet<number> | undefined;
  /** Tiles to dim (the reveal: left as dealt, still to turn). */
  untouched?: ReadonlySet<number> | undefined;
  onTurn?: ((cell: number, dir: TurnDir) => void) | undefined;
  twoWay?: boolean;
  gap?: number | undefined;
  cols?: number | undefined;
  /** Plays the water rush from the source through the network. */
  solvedFlow?: boolean;
  /** The live round (stage 2's effects): water runs into newly joined pipes and drains out of cut-off ones. */
  animateWater?: boolean;
  /**
   * The round's in-world finish (the Pattern redesign; pipesFx.ts): "win", the valve turns and the water runs from the
   * source through the whole network, held lit; "loss", it runs as far as the breaks and stops there, every open end
   * lit, dripping and pooling.
   */
  finish?: "win" | "loss" | null;
  /** pipesRev 6: the pipes joined to the source, wet or dry (their open ends are capped), and those filling next. */
  valve?: { joined: ReadonlySet<number>; next: ReadonlySet<number> } | undefined;
}) {
  const depths = useMemo(() => pipelineDepths(tiles, source, cols), [tiles, source, cols]);
  const inflows = useMemo(() => pipeInflows(tiles, depths, cols), [tiles, depths, cols]);
  const boardRef = useRef<HTMLDivElement>(null);
  const defsId = `pipes${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const water = useRef<{ connected: ReadonlySet<number>; depths: Map<number, number>; inflows: number[] } | null>(null);
  // Before paint, so a newly joined pipe never shows full for a frame before its water runs in (presentation only:
  // reads the board drawn, never a turn or the answer).
  useLayoutEffect(() => {
    const last = water.current;
    water.current = { connected, depths, inflows };
    if (!animateWater || !last || !boardRef.current) return;
    const travel = (cell: number, from: number[], depth: Map<number, number>) => {
      const arm = PIPE_ARMS.find((a) => (from[cell] ?? 0) & a.bit);
      return { cell, depth: depth.get(cell) ?? 0, dx: arm ? -arm.dx : 0, dy: arm ? -arm.dy : 0 };
    };
    const joined = [...connected].filter((cell) => !last.connected.has(cell)).map((cell) => travel(cell, inflows, depths));
    const cut = [...last.connected].filter((cell) => !connected.has(cell)).map((cell) => travel(cell, last.inflows, last.depths));
    const layer = (cell: number) => boardRef.current?.querySelector(`[data-pipe-index="${cell}"] .pipe-wet`) ?? null;
    for (const step of planWaterIn(joined)) runWater(layer(step.cell), layer(step.cell)?.firstElementChild ?? null, step, true);
    for (const step of planDrain(cut)) runWater(layer(step.cell), layer(step.cell)?.firstElementChild ?? null, step, false);
  }, [animateWater, connected, depths, inflows]);
  const leakArms = useMemo(() => (showLeaks ? networkLeakArms(tiles, valve?.joined ?? connected, cols) : null), [showLeaks, tiles, connected, cols, valve]);
  // The loss finish marks every open end of the network, shown live or not (Expert hides them while playing).
  const endArms = useMemo(() => (finish === "loss" ? networkLeakArms(tiles, connected, cols) : null), [finish, tiles, connected, cols]);
  const maxDepth = Math.max(0, ...depths.values());
  // The rush reaches the furthest pipe by 0.9 s, then fades by 1.2 s.
  const stepMs = 900 / (maxDepth + 1);
  const flowAt = (cell: number): { delay: number; step: number } | undefined => {
    if (!depths.has(cell)) return undefined;
    if (finish) return pipeFinishFlowDelay(finish, depths.get(cell) ?? 0, maxDepth);
    return solvedFlow ? { delay: (depths.get(cell) ?? 0) * stepMs, step: stepMs } : undefined;
  };
  // The finish's own moments (the valve, the sparks; the caps, drips and pools), before the first frame they show in.
  useLayoutEffect(() => {
    if (!finish || !boardRef.current) return;
    if (finish === "win") playPipesWin(boardRef.current);
    else playPipesLoss(boardRef.current);
  }, [finish]);
  return (
    <div
      ref={boardRef}
      data-finish={finish ?? undefined}
      className="pipes-board relative mx-auto grid aspect-square h-full max-h-full w-full max-w-full"
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${Math.ceil(tiles.length / cols)}, minmax(0, 1fr))`,
        // Expert's taller board (difficulty levels): its own shape; square boards keep the class's 1 : 1.
        ...(Math.ceil(tiles.length / cols) !== cols ? { aspectRatio: `${cols} / ${Math.ceil(tiles.length / cols)}` } : {}),
        gap,
        // The pipework runs into half the gap each side, so tubes join across it (presentation only).
        "--pipe-gap": `${gap}px`,
      } as CSSProperties}
    >
      <PipeDefs id={defsId} />
      {tiles.map((tile, cell) => (
        <PipeTileView
          key={cell}
          defs={defsId}
          cell={cell}
          label={valve && cell === source ? "The source: opens the valve" : `Pipe tile ${cell + 1}`}
          halves={Boolean(valve)}
          mark={!valve || connected.has(cell) ? undefined : valve.next.has(cell) ? "next" : valve.joined.has(cell) ? "joined" : undefined}
          tile={tile}
          lit={connected.has(cell)}
          source={cell === source}
          leakArms={leakArms?.[cell] ?? 0}
          wrong={wrong?.has(cell) ?? false}
          untouched={untouched?.has(cell) ?? false}
          inflow={inflows[cell] ?? 0}
          surgeDelay={flowAt(cell)?.delay}
          surgeStep={flowAt(cell)?.step ?? stepMs}
          endArms={endArms?.[cell] ?? 0}
          endDelay={finish === "loss" ? pipeFinishFlowDelay("loss", (depths.get(cell) ?? 0) + 1, maxDepth).delay : 0}
          onTurnCell={onTurn}
          twoWay={twoWay}
        />
      ))}
    </div>
  );
});

/** Per tile, the open sides that face a mutually open neighbour one step nearer the source. */
function pipeInflows(tiles: PipeTile[], depths: Map<number, number>, cols: number): number[] {
  return tiles.map((tile, cell) => {
    const depth = depths.get(cell);
    if (depth === undefined || depth === 0) return 0;
    const mask = tileOpenings(tile);
    let inflow = 0;
    for (const arm of PIPE_ARMS) {
      if (!(mask & arm.bit)) continue;
      const x = (cell % cols) + arm.dx;
      const y = Math.floor(cell / cols) + arm.dy;
      const next = y * cols + x;
      if (x < 0 || x >= cols || y < 0 || !tiles[next] || depths.get(next) !== depth - 1) continue;
      if (tileOpenings(tiles[next]) & rotateMask(arm.bit, 2)) inflow |= arm.bit;
    }
    return inflow;
  });
}

/** The gurgle's pitch by how many pipes one turn joined: one a little brighter, five or more a little lower. */
export function pipeFlowRate(joined: number): number {
  return Math.round((1.12 - 0.05 * (Math.min(5, Math.max(1, joined)) - 1)) * 100) / 100;
}

/** The fixed intro example's tiles (3 × 3; the source top left), never randomised. */
const INTRO_TILES: PipeTile[] = [
  { sides: PIPE_E | PIPE_S },
  { sides: PIPE_E | PIPE_W },
  { sides: PIPE_W },
  { sides: PIPE_N | PIPE_E },
  { sides: PIPE_N | PIPE_E },
  { sides: PIPE_S },
  { sides: PIPE_N },
  { sides: PIPE_E },
  { sides: PIPE_N },
];

const INTRO_SIDES = INTRO_TILES.map((tile) => tile.sides);
const INTRO_LEAKS = networkLeakArms(INTRO_TILES, pipesStateOn(INTRO_TILES, 0, 3).connected, 3);

/** Water flows from the source; the open end it reaches below shows its leak. */
function IntroExample() {
  const connected = useMemo(() => pipesStateOn(INTRO_TILES, 0, 3).connected, []);
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        {prePatternDec22Pinned()
          ? "Tap a tile to turn it clockwise; hold or swipe it to turn it back. Join every pipe to the source with no leaks."
          : "Tap a pipe’s right half to turn it on, its left half to turn it back. Tap the red valve to let the water in."}
      </p>
      <div style={{ width: 132 }}>
        {prePatternDec22Pinned() ? (
          <PipesBoard tiles={INTRO_TILES} source={0} cols={3} connected={connected} showLeaks />
        ) : (
          <PipelineBoard sides={INTRO_SIDES} source={0} cols={3} rows={3} wet={connected} leaks={INTRO_LEAKS} />
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Fill every pipe to finish. Faster and fewer turns score more. You have 120 seconds.
      </p>
    </div>
  );
}

/** The water's network on a board of any width (the game's own pipesState is for 7 × 7 boards). */
function pipesStateOn(tiles: PipeTile[], source: number, cols: number): { connected: Set<number> } {
  return { connected: new Set(pipelineDepths(tiles, source, cols).keys()) };
}

/** A logged turn as kept in stage state: a cell for clockwise, -(cell + 1) for anticlockwise (pipesRev 5). */
function turnOfLogged(value: number): PipesTurn {
  return value >= 0 ? { cell: value, turn: 1 } : { cell: -value - 1, turn: 3 };
}

/**
 * The turns that put tile `cell` back from `now` to `to` (a side-set): one either way where a quarter does it, else two
 * clockwise; clockwise only on stamps that log no anticlockwise turn (before pipesRev 5). Undo and Reset log these as
 * ordinary turns, so they count as turns exactly as turning the tile back by hand does (no rule or score changes).
 */
export function pipesTurnsBack(cell: number, now: number, to: number, twoWay: boolean): PipesTurn[] {
  for (let t = 0; t < 4; t++) {
    if (rotateMask(now, t) !== to) continue;
    if (t === 0) return [];
    if (t === 3 && twoWay) return [{ cell, turn: 3 }];
    return Array.from({ length: t }, () => ({ cell, turn: 1 as const }));
  }
  return [];
}

/** How long Reset waits for its second tap (it asks first: every tile it turns back counts as a turn). */
const PIPES_RESET_ARM_MS = 3_000;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "pipes" }: PuzzleStageProps) {
  const startTiles = puzzle.type === "pipes" ? puzzle.tiles : [];
  const source = puzzle.type === "pipes" ? puzzle.source : 0;
  const [sides, setSides] = useStageState<number[]>(stateKey, "pipeSides", () =>
    startTiles.map((tile) => tileOpenings(tile)),
  );
  // pipesRev 1 (depth batch 4): every tap is logged (the server takes the board from the taps) for par turns.
  const parTurns = puzzle.type === "pipes" && (puzzle.pipesRev ?? 0) >= 1 ? (puzzle.par ?? 0) : 0;
  const tapLog = puzzle.type === "pipes" && (puzzle.pipesRev ?? 0) >= 1;
  // pipesRev 5 (the Pattern overhaul, patternNov15.ts): tiles turn both ways; the log carries "-cell" for anticlockwise.
  const twoWay = usesPatternNov15(puzzle, "pipes");
  const [taps, setTaps] = useStageState<number[]>(stateKey, "pipeTaps", () => []);
  // The player's own turns still to undo (logged values), newest last; Undo's and Reset's turns back are not in it.
  const [undoable, setUndoable] = useStageState<number[]>(stateKey, "pipeUndo", () => []);
  const submitted = useRef(false);

  const tiles = useMemo<PipeTile[]>(
    () => startTiles.map((tile, index) => ({ sides: sides[index] ?? tileOpenings(tile) })),
    [startTiles, sides],
  );
  // Difficulty levels (pipes.levels.ts): a level board's size and whether its leaks show; every board before levels is
  // 7 × 7 with leaks shown on pipesRev 5.
  const dims = pipesDims(puzzle.type === "pipes" ? puzzle : null);
  const hideLeaks = puzzle.type === "pipes" && puzzle.hideLeaks === true;
  const state = useMemo(() => pipesState(tiles, source, dims.cols), [tiles, source, dims.cols]);
  const solveFx = useSolveMoment(state.solved && tiles.length > 0, "pipes.solve");
  const inFrame = useFrameProgress(state.connected.size, dims.cells, "connected");
  const turnsUsed = taps.length;
  const { counter, figureShown } = usePatternCounter(
    parTurns > 0 ? { value: turnsUsed, label: "Turns", of: parTurns, unit: "par", ...(turnsUsed > parTurns ? { tone: "warn" as const } : {}) } : null,
  );
  const pillsShown = parTurns > 0 && !figureShown;
  const wetCount = useRef(state.connected.size);
  const lastTurned = useRef<number | null>(null);
  useEffect(() => {
    const joined = state.connected.size - wetCount.current;
    const turned = lastTurned.current === null ? null : document.querySelector(`[data-game-stage] [data-pipe-cell="${lastTurned.current}"]`);
    if (joined > 0 && !state.solved) {
      // Water reaching more pipes after a turn: a gurgle sized to the join (one pipe brighter and quicker, five lower
      // and fuller), the combo for a big join (the solve has its own cue). The water itself runs in on the board.
      if (twoWay && joined >= PIPES_COMBO_JOIN) {
        soundCue("pipes.combo");
        // The kit's combo on the turned pipe's own art (its sound is pipes.combo, so silent).
        gameFx("combo", turned?.querySelector(".pipe-art"), { count: joined - PIPES_COMBO_JOIN + 2, silent: true });
      } else {
        soundCueAt("pipes.flow", pipeFlowRate(joined));
      }
      // Batch P (display only): the turned tile that let the water on flashes the right-move ring.
      if (turned) rightMoveFlash(turned);
    } else if (joined < 0 && twoWay) {
      // A turn that cut pipes off the water: the drain, and the turned pipe gives a small shake (the redesign's mistake).
      soundCue("pipes.drain");
      pipeMistakeFx(turned?.querySelector(".pipe-art") ?? null);
    }
    wetCount.current = state.connected.size;
  }, [state.connected.size, state.solved, twoWay]);
  useEffect(() => {
    // The solve: the rush fills the network (pipes.solve) and the source bubbles.
    if (!solveFx) return;
    if (twoWay) soundCue("pipes.bubble");
    sourceBubbles(document.querySelector(`[data-game-stage] [data-pipe-index="${source}"] .pipe-art`));
  }, [solveFx, twoWay, source]);

  // The round's in-world finish (the puzzle frame's useBoardFinish; pipesFx.ts). The win starts as the network fills
  // (the solve), so the verdict's call only waits out what is left of it; the loss plays at the buzzer.
  useLookFinish("pipes", true);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const finishAt = useRef<{ kind: "win" | "loss"; at: number } | null>(null);
  const startFinish = useCallback((kind: "win" | "loss") => {
    if (finishAt.current) return;
    finishAt.current = { kind, at: Date.now() };
    setFinish(kind);
    soundCue(kind === "win" ? "pipes.valve" : "pipes.leak");
  }, []);
  useEffect(() => {
    if (solveFx) startFinish("win");
  }, [solveFx, startFinish]);
  useBoardFinish({
    win: ({ reduced }) => {
      const ms = reduced ? PIPES_FINISH_REDUCED_MS : PIPES_WIN_MS;
      const began = finishAt.current;
      if (began) return began.kind === "win" ? Math.max(0, began.at + ms - Date.now()) : 0;
      startFinish("win");
      return ms;
    },
    loss: ({ reduced }) => {
      if (finishAt.current) return 0;
      startFinish("loss");
      return reduced ? PIPES_FINISH_REDUCED_MS : PIPES_LOSS_MS;
    },
  });

  const answer = !tapLog
    ? encodeSides(tiles)
    : twoWay
      ? encodePipesTurnAnswer(tiles, taps.map(turnOfLogged))
      : encodePipesTapAnswer(tiles, taps);
  useEffect(() => {
    onDraftAnswer?.(answer);
  }, [answer, onDraftAnswer]);

  useEffect(() => {
    if (locked || submitted.current || !state.solved || !tiles.length) return;
    submitted.current = true;
    playCorrect();
    onSubmit(answer);
  }, [state.solved, tiles, locked, onSubmit, answer]);

  /** Applies turns: the side-sets and, where the stamp logs them, the log (a turn is a cell, "-cell" anticlockwise). */
  const applyTurns = useCallback(
    (turns: PipesTurn[]) => {
      if (!turns.length) return;
      setSides((current) => turns.reduce((acc, t) => acc.map((value, index) => (index === t.cell ? rotateMask(value, t.turn) : value)), current));
      if (tapLog) setTaps((current) => [...current, ...turns.map((t) => (t.turn === 3 ? -t.cell - 1 : t.cell))]);
    },
    [setSides, setTaps, tapLog],
  );

  /** A turn turns only that tile, a quarter turn (stable, so the memoised board keeps its tiles). */
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const rotate = useCallback(
    (cell: number, dir: TurnDir) => {
      if (lockedRef.current || submitted.current) return;
      const d: TurnDir = twoWay ? dir : 1;
      lastTurned.current = cell;
      soundCue("pipes.rotate");
      applyTurns([{ cell, turn: d === 1 ? 1 : 3 }]);
      setUndoable((current) => [...current, d === 1 ? cell : -cell - 1]);
    },
    [applyTurns, setUndoable, twoWay],
  );

  // Undo and Reset (the redesign; kept from the gallery): each turns tiles back with ordinary logged turns, so they
  // count as turns, as turning back by hand does. Undo turns the last tile you turned back; Reset (asked first, it says
  // how many turns it takes) every tile back to the deal.
  const resetTurns = useMemo(
    () => tiles.flatMap((tile, cell) => pipesTurnsBack(cell, tileOpenings(tile), tileOpenings(startTiles[cell] ?? tile), twoWay)),
    [tiles, startTiles, twoWay],
  );
  const [resetArmed, setResetArmed] = useState(false);
  useEffect(() => {
    if (!resetArmed) return;
    const t = setTimeout(() => setResetArmed(false), PIPES_RESET_ARM_MS);
    return () => clearTimeout(t);
  }, [resetArmed]);
  const turnFxAfter = useRef<PipesTurn[]>([]);
  useLayoutEffect(() => {
    // Undo's and Reset's turns back ratchet on the pipes' own art, the way they turn (display only).
    const pending = turnFxAfter.current;
    if (!pending.length) return;
    turnFxAfter.current = [];
    for (const t of pending) pipeTurnFx(document.querySelector(`[data-game-stage] [data-pipe-index="${t.cell}"] .pipe-turn`), t.turn === 3 ? -1 : 1);
  }, [sides]);
  const busy = locked || state.solved || submitted.current;
  const undo = () => {
    if (busy || !undoable.length) return;
    const last = undoable[undoable.length - 1]!;
    const { cell, turn } = turnOfLogged(last);
    const back = turn === 1 ? (twoWay ? [{ cell, turn: 3 as const }] : [1, 2, 3].map(() => ({ cell, turn: 1 as const }))) : [{ cell, turn: 1 as const }];
    lastTurned.current = cell;
    turnFxAfter.current = [back[0]!];
    soundCue("pipes.undo");
    setResetArmed(false);
    setUndoable((current) => current.slice(0, -1));
    applyTurns(back);
  };
  const reset = () => {
    if (busy || !resetTurns.length) return;
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetArmed(false);
    lastTurned.current = null;
    turnFxAfter.current = [...new Map(resetTurns.map((t) => [t.cell, t])).values()];
    soundCue("pipes.reset");
    setUndoable([]);
    applyTurns(resetTurns);
  };

  if (puzzle.type !== "pipes") return null;

  return (
    <div data-stage-column="3" data-polish="pipes" className="flex min-h-0 flex-1 flex-col gap-3">
      {counter}
      {inFrame ? null : (
        <p className="text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          connected <span className="text-primary">{state.connected.size}</span> / {dims.cells}
        </p>
      )}
      <div data-game-arena="board" className="puzzle-square-space pipes-arena flex min-h-0 flex-1 flex-col items-center justify-center">
        <div
          className="pipes-play-board aspect-square"
          data-solve-fx={solveFx ? "true" : undefined}
          data-pipes-tall={dims.rows !== dims.cols ? "true" : undefined}
          data-pipes-small={dims.cols <= 5 ? "true" : undefined}
          style={dims.rows !== dims.cols ? ({ "--pipes-ar": `${dims.cols / dims.rows}` } as CSSProperties) : undefined}
        >
          <PipesBoard
            tiles={tiles}
            source={source}
            cols={dims.cols}
            connected={state.connected}
            showLeaks={twoWay && !hideLeaks}
            gap={4}
            finish={finish}
            animateWater
            twoWay={twoWay}
            onTurn={locked ? undefined : rotate}
          />
        </div>
      </div>
      {tapLog ? (
        <div data-game-controls="actions" className="pipes-actions" data-with-pills={pillsShown ? "true" : undefined}>
          <Button variant="secondary" size={44} block disabled={busy || !undoable.length} onClick={undo} data-pipes-undo="">
            <span aria-hidden="true">↶</span> Undo
          </Button>
          {/* Turns and Par only where the frame's slot has no room for the figure (Expert on a short phone): between
              Undo and Reset, so the board keeps its height. */}
          {pillsShown ? <FramePills inArena testId="pipes" items={parPills(twoWay ? "Turns" : "Taps", taps.length, parTurns, "turns")} /> : null}
          <Button
            variant="secondary"
            size={44}
            block
            disabled={busy || !resetTurns.length}
            onClick={reset}
            data-pipes-reset=""
            data-armed={resetArmed ? "true" : undefined}
            aria-label={resetArmed ? `Reset: tap again, ${resetTurns.length} turns` : undefined}
          >
            {resetArmed ? `Reset? +${resetTurns.length}` : "Reset"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * What the reveal shows of the player's own board (the Pattern overhaul's reveal, 15 Nov 2026), read the way the server
 * graded it: from pipesRev 1 the tap log cut at the stored `turns` (the grader stops counting at the solve; pipesRev 5
 * reads "-cell" as anticlockwise), before that the side-sets sent.
 */
export function pipesRevealView(
  puzzle: PipesPuzzleData,
  myAnswer: string | null,
  myExtra?: Record<string, unknown> | null,
): {
  mine: PipeTile[];
  connected: Set<number>;
  solved: boolean;
  /** Tiles the player turned that are not as in the solution (only on an unfinished board: any solved layout counts). */
  wrong: Set<number>;
  /** Tiles left as dealt that still needed turning (unfinished boards only). */
  untouched: Set<number>;
  /** The open ends of the water's network (spills). */
  leaks: number;
  /** Turns the grader counted (stored), or null on stamps that log none. */
  turns: number | null;
} {
  const logged = (puzzle.pipesRev ?? 0) >= 1;
  const twoWay = usesPatternNov15(puzzle, "pipes");
  let mine: PipeTile[];
  let turns: number | null = null;
  let turned: Set<number>;
  const valve = usesPatternDec22(puzzle, "pipes");
  if (valve) {
    // pipesRev 6: the log run again to the end of the round, as the server ran it.
    const run = runPipes(puzzle, decodePipesLog(myAnswer ?? "", puzzle.tiles.length), lastMoment(PIPES_TIME_MS));
    mine = run.sides.map((sides) => ({ sides }));
    turns = typeof myExtra?.["turns"] === "number" ? (myExtra["turns"] as number) : run.counted;
    turned = new Set(mine.flatMap((tile, cell) => (tileOpenings(tile) !== tileOpenings(puzzle.tiles[cell]!) ? [cell] : [])));
  } else if (logged) {
    const log = decodePipesTurns(myAnswer ?? "", puzzle.tiles.length, twoWay);
    const stored = typeof myExtra?.["turns"] === "number" ? (myExtra["turns"] as number) : null;
    turns = stored ?? log.length;
    const used = log.slice(0, Math.min(log.length, turns));
    mine = pipesAfterTurns(puzzle.tiles, used);
    turned = new Set(used.map((t) => t.cell));
  } else {
    mine = decodeSides(puzzle.tiles, myAnswer ?? encodeSides(puzzle.tiles));
    turned = new Set(mine.flatMap((tile, cell) => (tileOpenings(tile) !== tileOpenings(puzzle.tiles[cell]!) ? [cell] : [])));
  }
  const dims = pipesDims(puzzle);
  const state = pipesState(mine, puzzle.source, dims.cols);
  // pipesRev 6: finished means filled, not only joined.
  if (valve) state.solved = runPipes(puzzle, decodePipesLog(myAnswer ?? "", puzzle.tiles.length), lastMoment(PIPES_TIME_MS)).filledAt !== null;
  const wrong = new Set<number>();
  const untouched = new Set<number>();
  if (!state.solved && puzzle.solution?.length === puzzle.tiles.length) {
    mine.forEach((tile, cell) => {
      if (tileOpenings(tile) === ((puzzle.solution![cell] ?? 0) & 15)) return;
      if (turned.has(cell)) wrong.add(cell);
      else untouched.add(cell);
    });
  }
  const leaks = networkLeakArms(mine, state.connected, dims.cols).reduce((sum, arms) => sum + PIPE_ARMS.filter((a) => arms & a.bit).length, 0);
  return { mine, connected: state.connected, solved: state.solved, wrong, untouched, leaks, turns };
}

/** The reveal's two views on the template's control (G4). */
const PIPES_REVEAL_VIEWS = [
  { id: "solution", label: "Solution" },
  { id: "yours", label: "Yours" },
] as const;

/** Turns against par as a bar (the visual summary): the par mark in gold, the player's turns over it. */
function TurnsBar({ turns, par }: { turns: number; par: number }) {
  const span = Math.max(par * 2, turns, 1);
  return (
    <span className="pipes-turns-bar" data-pipes-turns-bar="" role="img" aria-label={`${turns} turns against a par of ${par}`}>
      <span className="pipes-turns-fill" data-over={turns > par ? "true" : undefined} style={{ width: `${(100 * Math.min(turns, span)) / span}%` }} />
      <span className="pipes-turns-par" style={{ left: `${(100 * par) / span}%` }} />
    </span>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "pipes") return null;
  // The reveal's "Joined": tiles joined to the source.
  const view = pipesRevealView(puzzle, answer, null);
  const cells = pipesDims(puzzle).cells;
  return count(view.solved ? cells : view.connected.size, cells, "tiles joined", { one: "tile joined" });
}

function Reveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining, myExtra, onWin }: PuzzleRevealProps) {
  // The solve's payoff: the reveal's win moment, once (the template plays the effects kit's win; the polish plan's G4,
  // 27 Nov 2026: a callback, so the board never reaches outside its own reveal).
  const winRef = useRef<HTMLDivElement>(null);
  const won = Boolean(myCorrect && puzzle.type === "pipes");
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  useEffect(() => {
    if (won) onWinRef.current?.();
  }, [won]);
  // Solution and Yours on the template's views control (G4), one board at a time, each at the stage's size.
  const shown = useRevealViews(PIPES_REVEAL_VIEWS);
  // Outside the template (a replay, a bare render) there is no control: both boards are drawn, as before G4.
  const hosted = useRevealHosted();
  const colRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const dimsForFit = puzzle.type === "pipes" ? pipesDims(puzzle) : { cols: 1, rows: 1 };
  const fitWidth = useRevealBoardWidth(colRef, boardRef, { aspect: dimsForFit.cols / dimsForFit.rows });
  // Kept per puzzle and answer, so the reveal clock's ticks leave both memoised boards alone.
  const boards = useMemo(() => {
    if (puzzle.type !== "pipes") return null;
    const solved: PipeTile[] = puzzle.tiles.map((tile, index) => ({
      sides: puzzle.solution?.[index] ?? tileOpenings(tile),
    }));
    const view = pipesRevealView(puzzle, myAnswer, myExtra);
    // pipesRev 6 is drawn as it is played: the board as it stood, its spills only where its own water reached.
    const looks = usesPatternDec22(puzzle, "pipes")
      ? { solved: solved.map((tile) => tile.sides), mine: view.mine.map((tile) => tileOpenings(tile)), leaks: networkLeakArms(view.mine, view.connected, pipesDims(puzzle).cols) }
      : null;
    return { solved, all: new Set(solved.map((_, index) => index)), view, looks };
  }, [puzzle, myAnswer, myExtra]);
  if (puzzle.type !== "pipes" || !boards) return null;
  const { solved, all, view, looks } = boards;
  void timeLimitMs;
  // The numbers come from the stored grade: connected and turns from its extra, time left from the stored time.
  const connected = typeof myExtra?.["connected"] === "number" ? (myExtra["connected"] as number) : view.connected.size;
  const par = (puzzle.pipesRev ?? 0) >= 1 ? (puzzle.par ?? 0) : 0;
  const timeLeft = myCorrect && myMsRemaining !== undefined ? Math.round(myMsRemaining / 1000) : null;
  const twoWay = usesPatternNov15(puzzle, "pipes");
  // Difficulty levels: the board's own size (7 × 7 on every board before levels).
  const { cols: revealCols, rows: revealRows } = pipesDims(puzzle);
  const revealTall = revealRows !== revealCols;
  const revealShape = {
    ...(revealTall ? { "--pipes-ar": `${revealCols / revealRows}` } : {}),
    ...(fitWidth ? { width: fitWidth } : {}),
  } as CSSProperties;
  const result = myCorrect
    ? `You: every pipe joined${timeLeft === null ? "" : `, ${timeLeft} s left`}`
    : myAnswer === null || myAnswer === ""
      ? "You: no turns"
      : view.connected.size === pipesDims(puzzle).cells
        ? "You: every pipe joined, but the water didn’t fill them in time"
        : `You: ${connected} of ${pipesDims(puzzle).cells} joined up`;

  return (
    <div ref={winRef} className="pipes-reveal flex w-full min-h-0 flex-col items-center gap-2" data-pipes-reveal="">
      <div className="pipes-reveal-boards flex min-h-0 w-full flex-1 items-start justify-center gap-3">
        <div ref={shown === "solution" ? colRef : undefined} hidden={hosted && shown !== "solution"} className="pipes-reveal-col flex min-w-0 flex-1 flex-col items-center gap-1" data-pipes-solution="">
          <div ref={shown === "solution" ? boardRef : undefined} className="pipes-reveal-board aspect-square" data-pipes-tall={revealTall ? "true" : undefined} style={revealShape}>
            {looks ? (
              <PipelineBoard sides={looks.solved} source={puzzle.source} cols={revealCols} rows={revealRows} wet={all} />
            ) : (
              <PipesBoard tiles={solved} source={puzzle.source} cols={revealCols} connected={all} solvedFlow gap={4} />
            )}
          </div>
          <span className={`pipes-reveal-label${hosted ? " sr-only" : ""}`}>Solution</span>
          <span className="pipes-reveal-caption">Every pipe joined up, no leaks</span>
        </div>
        <div ref={shown === "yours" ? colRef : undefined} hidden={hosted && shown !== "yours"} className="pipes-reveal-col flex min-w-0 flex-1 flex-col items-center gap-1" data-pipes-yours="">
          <div ref={shown === "yours" ? boardRef : undefined} className="pipes-reveal-board aspect-square" data-pipes-tall={revealTall ? "true" : undefined} style={revealShape}>
            {looks ? (
              <PipelineBoard sides={looks.mine} source={puzzle.source} cols={revealCols} rows={revealRows} wet={view.connected} leaks={looks.leaks} wrong={view.wrong} untouched={view.untouched} />
            ) : (
              <PipesBoard
                cols={revealCols}
                tiles={view.mine}
                source={puzzle.source}
                connected={view.connected}
                showLeaks
                wrong={view.wrong}
                untouched={view.untouched}
                solvedFlow={view.solved}
                gap={4}
              />
            )}
          </div>
          <span className={`pipes-reveal-label${hosted ? " sr-only" : ""}`}>Yours</span>
          <span className="pipes-reveal-caption" data-pipes-result="">{result}</span>
          {/* The numbers that explain the score, from the stored grade (the player's own, so under Yours). */}
          <HudPills
            testId="pipes-reveal"
            className="pipes-reveal-pills"
            items={[
              view.turns !== null ? { id: "turns", label: twoWay ? "Turns" : "Taps", value: view.turns, tone: myCorrect && par > 0 && view.turns > par ? "warn" : undefined } : null,
              par > 0 ? { id: "par", label: "Par", value: par, tone: "gold" } : null,
              { id: "connected", label: "Joined", value: `${connected}/${pipesDims(puzzle).cells}`, tone: myCorrect ? "good" : undefined },
              timeLeft !== null ? { id: "time", label: "Time left", value: `${timeLeft} s` } : null,
            ]}
          />
          {myCorrect && par > 0 && view.turns !== null ? <TurnsBar turns={view.turns} par={par} /> : null}
          {view.wrong.size || view.untouched.size || view.leaks ? (
            <span className="pipes-reveal-key" data-pipes-key="">
              {view.wrong.size ? <span data-key="wrong">Red outline: turned, not as in the solution ({view.wrong.size})</span> : null}
              {view.untouched.size ? <span data-key="untouched">Dimmed: still to turn ({view.untouched.size})</span> : null}
              {view.leaks ? <span data-key="leak">Spray: an open end ({view.leaks})</span> : null}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** pipesRev 7: how long before the water opens by itself the valve starts to stir. */
const VALVE_STIRS_MS = 5_000;

/** What the water is doing, in words for a screen reader (pipesRev 6). */
function waterLine(run: ReturnType<typeof runPipes>, at: number): string {
  if (run.filledAt !== null) return "Every pipe filled";
  const left = run.nextAt === null ? "" : `${(Math.max(0, run.nextAt - at) / 1000).toFixed(1)} s`;
  if (run.water === "drain") return `${run.spilled.length ? "Spill! Draining" : "Draining"}: ${left}`;
  if (run.water === "on") return `Water on: next pipes in ${left}`;
  return run.nextAt === null ? "Water off: tap the red valve to let it in" : `Water off: it comes on by itself in ${left}, or tap the red valve`;
}

/** When a confirmed Reset will return the tiles to the deal. An ordinary spill keeps the turns. */
function resetEndsAt(puzzle: PipesPuzzleData, run: ReturnType<typeof runPipes>, last: PipesEvent | undefined) {
  if (run.water !== "drain" || run.nextAt === null || last?.k !== "reset") return null;
  const end = run.nextAt;
  if (last.t < end - (puzzle.drainMs ?? 3_000) || end > lastMoment(puzzle.timeLimitMs ?? PIPES_TIME_MS)) return null;
  return end;
}

/**
 * Pipeline on pipesRev 6 (22 Dec 2026, docs/gameplay/games/pipes.md): the player lets the water in. The board is the log
 * run to this moment (pipesValve.ts), the same way the server runs it, so what shows is what is graded. From pipesRev 7
 * (26 Dec 2026) the water opens by itself at the puzzle's `autoOpenMs`; the valve glows and trembles just before.
 */
function ValveStage({ puzzle, locked, onSubmit, onDraftAnswer, phaseStartedAt, roundNow = serverNow, stateKey = "pipes" }: PuzzleStageProps & { puzzle: PipesPuzzleData }) {
  const [recorded, setRecorded] = useStageState<PipesEvent[]>(stateKey, "pipeEvents", () => []);
  const [queued, setQueued] = useStageState<PipesEvent[]>(stateKey, "pipeAfterReset", () => []);
  const [undoable, setUndoable] = useStageState<number[]>(stateKey, "pipeUndo", () => []);
  const input = useRef({ recorded, queued });
  input.current = { recorded, queued };
  // Never past the clock, never back: a frozen or locked round keeps the moment it stopped at.
  const [, redraw] = useState(0);
  const moment = useRef(0);
  const clock = () => {
    if (!locked) moment.current = Math.min(lastMoment(puzzle.timeLimitMs ?? PIPES_TIME_MS), Math.max(moment.current, Math.round(roundNow() - phaseStartedAt)));
    return moment.current;
  };
  const at = Math.max(clock(), recorded.at(-1)?.t ?? 0);
  // On Reset, the server puts the pipes back at the END of the drain, before turns at that same instant.
  // Keep these turns separate until then. Only the board can see them early, never a draft or submission.
  const all = useMemo(() => (queued.length ? [...recorded, ...queued] : recorded), [recorded, queued]);
  const events = at < (queued[0]?.t ?? 0) ? recorded : all;
  const run = runPipes(puzzle, events, at);
  // Show the dry tiles back in place before the first tap, even if that tap repeats a pre-reset turn.
  const release = resetEndsAt(puzzle, run, events.at(-1));
  const preview = useMemo(() => (release === null ? null : runPipes(puzzle, all, release)), [puzzle, all, release]);
  const dry = preview ?? run;
  const board = dry === run ? run.sides : dry.sides.map((side, i) => (run.wet.has(i) ? run.sides[i]! : side));
  const { cols, rows, cells } = pipesDims(puzzle);
  const filled = run.filledAt !== null;
  const stirs = run.water === "off" && run.nextAt !== null ? run.nextAt - VALVE_STIRS_MS : null;
  const stirring = stirs !== null && at >= stirs && !locked;

  // Draw again the moment the water moves, or the valve starts to stir (the round's own ticks move the countdown).
  useEffect(() => {
    if (locked || run.nextAt === null) return;
    const next = stirs !== null && at < stirs ? stirs : run.nextAt;
    const timer = setTimeout(() => redraw((n) => n + 1), Math.max(0, next - at) + 4);
    return () => clearTimeout(timer);
  });

  // The memoised board keeps its props until something on it changes.
  const liveKey = run.sides.map((m) => m.toString(16)).join("");
  const sidesKey = preview ? board.map((m) => m.toString(16)).join("") : liveKey;
  const wetKey = [...run.wet.keys()].join(), nextKey = run.front.join();
  const sides = useMemo(() => board, [sidesKey]);
  const wet = useMemo(() => new Set(run.wet.keys()), [wetKey]);
  const front = useMemo(() => new Set(run.front), [nextKey]);

  useSolveMoment(filled, "pipes.solve");
  useFrameProgress(run.wet.size, cells, "filled");
  const par = puzzle.par ?? 0;
  const finish = useLookFinish("pipes");

  // The water's sounds: each layer it takes in, and a spill.
  const heard = useRef({ wet: run.wet.size, spills: run.spills });
  useEffect(() => {
    const before = heard.current;
    heard.current = { wet: run.wet.size, spills: run.spills };
    if (!before.wet && run.wet.size && events.at(-1)?.k !== "open") soundCue("pipes.valve");
    if (run.spills > before.spills) soundCue("pipes.drain");
    else if (run.wet.size > before.wet && !filled) soundCueAt("pipes.flow", pipeFlowRate(run.wet.size - before.wet));
  }, [run.wet.size, run.spills, filled]);

  const answer = useMemo(() => encodePipesLog(run.sides, events), [liveKey, events]);
  useEffect(() => {
    if (events.length) onDraftAnswer?.(answer);
  }, [answer, events.length, onDraftAnswer]);
  const submitted = useRef(false);
  useEffect(() => {
    if (locked || submitted.current || !filled) return;
    submitted.current = true;
    playCorrect();
    onSubmit(answer);
  }, [filled, locked, onSubmit, answer]);

  const now = useRef<{ act: (cell: number, dir: TurnDir) => void }>({ act: () => {} });
  const busy = locked || filled || submitted.current || finish !== null;
  /** Water moves before input. A pipe that has just gone wet stays as it is. */
  const log = (e: { k: "open" | "reset" } | { k: "turn"; cell: number; dir: 1 | -1 }): boolean => {
    const pending = input.current;
    if (busy || pending.recorded.length + pending.queued.length >= roomFor(PIPES_EVENT_CAP)) return false;
    const t = Math.max(clock(), pending.recorded.at(-1)?.t ?? 0);
    // An input may arrive on the drain boundary before React draws it. Use the input clock here too.
    const due = pending.queued[0] && pending.queued[0].t <= t;
    const past = due ? [...pending.recorded, ...pending.queued] : pending.recorded;
    const before = runPipes(puzzle, past, t);
    if (before.filledAt !== null || (e.k === "turn" && before.wet.has(e.cell)) || (e.k === "open" && before.water !== "off")) return false;
    const end = resetEndsAt(puzzle, before, past.at(-1));
    // A second Reset follows any waiting turns in order, preserving their cost on the server.
    if (end !== null && (e.k === "turn" || (e.k === "reset" && pending.queued.length > 0))) {
      pending.queued = [...pending.queued, { ...e, t: end }];
      setQueued(pending.queued);
    } else {
      pending.recorded = [...past, { t, ...e } as PipesEvent];
      setRecorded(pending.recorded);
      if (pending.queued.length) {
        pending.queued = [];
        setQueued(pending.queued);
      }
    }
    return true;
  };
  now.current.act = (cell, dir) => {
    setResetArmed(false);
    if (cell === puzzle.source) {
      if (log({ k: "open" })) soundCue("pipes.valve");
      return;
    }
    if (!log({ k: "turn", cell, dir })) return;
    soundCue("pipes.rotate");
    setUndoable((list) => [...list, dir === 1 ? cell : -cell - 1]);
  };
  const act = useCallback((cell: number, dir: TurnDir) => now.current.act(cell, dir), []);

  const [resetArmed, setResetArmed] = useState(false);
  useEffect(() => {
    if (!resetArmed) return;
    const timer = setTimeout(() => setResetArmed(false), PIPES_RESET_ARM_MS);
    return () => clearTimeout(timer);
  }, [resetArmed]);
  // Undo takes back the newest turn of a pipe that is still dry.
  const undoAt = undoable.map((v) => !run.wet.has(turnOfLogged(v).cell)).lastIndexOf(true);
  const undo = () => {
    if (undoAt < 0) return;
    const { cell, turn } = turnOfLogged(undoable[undoAt]!);
    if (!log({ k: "turn", cell, dir: turn === 1 ? -1 : 1 })) return;
    soundCue("pipes.undo");
    setResetArmed(false);
    setUndoable((list) => list.filter((_, i) => i !== undoAt));
  };
  const back = board.reduce((sum, m, i) => sum + quarterTurns(m, tileOpenings(puzzle.tiles[i]!)), 0);
  const reset = () => {
    if (!resetArmed) return setResetArmed(true);
    setResetArmed(false);
    if (!log({ k: "reset" })) return;
    soundCue("pipes.reset");
    setUndoable([]);
  };

  // The board reads the water's place once a frame, on the round's own clock.
  const flow = useRef<() => PipelineFlow>(() => ({ front: 0, drain: null, stir: 0 }));
  flow.current = () => {
    const left = run.nextAt === null ? 0 : run.nextAt - Math.max(clock(), at);
    const gone = (whole: number) => Math.min(1, Math.max(0, 1 - left / whole));
    if (run.water === "off") return { front: 0, drain: null, stir: run.nextAt === null ? 0 : gone(VALVE_STIRS_MS) };
    return run.water === "drain" ? { front: 0, drain: gone(puzzle.drainMs ?? 3_000), stir: 0 } : { front: gone(puzzle.layerMs ?? 1_000), drain: null, stir: 0 };
  };
  const readFlow = useCallback(() => flow.current(), []);
  const spilledKey = run.spilled.join();
  const spilled = useMemo(() => run.spilled, [spilledKey]);

  return (
    <LookStage
      look="pipes"
      polish="pipes"
      data-water={run.water}
      data-ending={finish?.kind}
      wall={<PipelineWall mood={finish?.kind ?? null} />}
      count={
        <PlayCount>
          <span>{dry.counted} {dry.counted === 1 ? "turn" : "turns"}</span>
          <span>Par {par}</span>
        </PlayCount>
      }
      spoken={
        <p className="sr-only" data-pipes-water={run.water} role="status" aria-live="off">
          {waterLine(run, at)}
        </p>
      }
      actions={
        <PlayActions>
          <CornerButton icon="undo" label="Undo" disabled={busy || undoAt < 0} onClick={undo} data-pipes-undo="" />
          <CornerButton icon="reset" label="Reset" armed={resetArmed} disabled={busy || (!back && run.water !== "on")} onClick={reset} data-pipes-reset="" />
        </PlayActions>
      }
    >
      <div className="pipes-play-board">
        <PipelineBoard sides={sides} source={puzzle.source} cols={cols} rows={rows} wet={wet} front={front} spilled={spilled} flow={readFlow} moving={(run.water !== "off" || stirring) && !locked} finish={finish} onTurn={locked ? undefined : act} />
      </div>
    </LookStage>
  );
}

/** The signed finishes' lengths (Dec 2026 looks build). */
const PIPELINE_FINISH_MS = { win: 3700, loss: 3200 };

/** The stage from pipesRev 6; every board dealt before it keeps its own. */
function RevStage(props: PuzzleStageProps) {
  const { puzzle } = props;
  return puzzle.type === "pipes" && usesPatternDec22(puzzle, "pipes") ? <ValveStage {...props} puzzle={puzzle} /> : <Stage {...props} />;
}

/** The solved side-sets stay server-side; the server re-checks the flow itself. */
export const pipesPuzzle: PuzzleDefinition = {
  key: "pipes",
  name: gameDisplayName("pipes"),
  category: "pattern",
  timeLimitMs: PIPES_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "pipes", tiles: [], source: 0 }) satisfies PipesPuzzleData,
  check: () => false,
  revealHeading: "The connected network",
  IntroExample,
  Stage: RevStage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: PIPELINE_FINISH_MS, Box: PipelineBox }),
};

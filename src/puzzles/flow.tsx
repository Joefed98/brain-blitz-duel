import { usePatternCounter } from "@/components/puzzles/pattern/PatternCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { useFrameProgress, useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { FramePills } from "@/components/puzzles/pattern/framePills";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRevealHosted, useRevealViews } from "@/components/duel/revealContext";
import { useRevealBoardWidth } from "@/components/puzzles/pattern/revealBoard";

import { gridCellCentre, useGridMetrics, useGridPointer } from "@/components/puzzles/GridDrag";
import { HudPills } from "@/components/puzzles/HudPills";
import {
  FLOW_COLOUR_HEX as GLYPH_COLOURS,
  NO_FLOW_SQUARES,
  decodeFlowPaths,
  encodeFlowPaths,
  flowCellCount,
  flowCutsLines,
  flowDirStep,
  flowDrawStep,
  flowFillTotal,
  flowGrid,
  flowLaneAt,
  flowSquares,
  flowTapClears,
  flowFilledCells,
  flowUsesSquares,
  verifyFlow,
  type FlowDir,
  type FlowSquares,
} from "@/lib/duel/flow";
import { CostLabel } from "@/components/puzzles/CostLabel";
import { usesPatternDec22 } from "@/lib/duel/patternDec22";
import { FLOW_CUT_HOLD_MS, FLOW_LANES_STD } from "@/lib/duel/standard/patternRules";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { Button } from "@/components/ui/button";
import { useGameKeys } from "@/lib/desktop";
import { playFlowLoss, playFlowWin } from "@/components/puzzles/pattern/flowFinish";
import { useShownState, useShownValue, useStageState } from "@/lib/duel/stageState";
import {
  FLOW_CELLS,
  FLOW_COLS,
  FLOW_MAX_PAIRS,
  FLOW_TIME_MS,
  type FlowPair,
  type FlowPuzzleData,
} from "@/lib/duel/types";
import { soundCue } from "@/lib/fx/soundCues";

import { FlowSymbol, FlowTubes, shadeHex, useFlowJoins } from "@/components/puzzles/pattern/flowArt";
import { useSolveMoment } from "@/lib/fx/patternFx";
import { gameFx } from "@/lib/fx/kit";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { ChromaBoard, CHROMA_FINISH_MS, chromaSize } from "@/components/puzzles/pattern/looks/chromaLook";
import { CHROMA_HEX } from "@/components/puzzles/pattern/looks/chromaArt";
import { chromaLine } from "@/components/puzzles/pattern/looks/boxLines";
import { ChromaBox } from "@/components/puzzles/pattern/looks/chromaBox";
import { PlayCount } from "@/components/frame/Placement";
import { clockOutcome, LookActions, LookButton, LookIcon, useFinishClock } from "@/components/puzzles/pattern/looks/lookKit";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";

/**
 * The dots are centred children of their own cells; the paths are one SVG layer
 * over the top, drawn through cell centres measured from the rendered grid, so
 * a line always runs dead through the middle of every square it covers and ends
 * exactly on the partner dot.
 */
export function FlowBoard({
  pairs,
  paths,
  walls = [],
  cols = FLOW_COLS,
  cells = FLOW_CELLS,
  onCell,
  onRelease,
  live = false,
  solved = false,
  marks = null,
  squares = NO_FLOW_SQUARES,
  redesign = false,
  tracks = false,
  warn = null,
}: {
  /** flowRev 5: unused bridge lanes drawn as open tracks, and a cue at the way into each arrow. */
  tracks?: boolean;
  /** flowRev 5: the finished lines about to be cut. */
  warn?: readonly number[] | null;
  /** flowRev 4: the board's bridges and one-ways (flow.ts flowSquares). */
  squares?: FlowSquares;
  /** flowRev 4's look (the Pattern redesign, gallery #720): glossy balls, the end ball in a ring of its colour. */
  redesign?: boolean;
  pairs: FlowPair[];
  paths: number[][];
  walls?: readonly number[];
  cols?: number;
  cells?: number;
  onCell?: ((cell: number) => void) | undefined;
  onRelease?: (() => void) | undefined;
  /** The playable stage board (join pulses and cues); intro and reveal boards are still. */
  live?: boolean;
  /** Every pair joined and every cell filled (starts the completion effect). */
  solved?: boolean;
  /** The reveal's highlights on the player's board: dots of pairs left unjoined, and squares left empty. */
  marks?: FlowMarks | null;
}) {
  const rows = Math.ceil(cells / cols) || cols;
  const total = cols * rows;
  // Levels (16 Nov 2026): Expert's 9 × 12 board is taller than wide; every square board keeps its class as before.
  const square = rows === cols;
  const pointer = useGridPointer({ cols, rows, onCell, onRelease, through: true });
  const metrics = useGridMetrics(pointer.ref, cols, rows);

  // The old look (Joe's pick of 20 Nov 2026, earlier E1.3): each filled square takes a soft tint of its line's colour.
  const filled = new Map<number, string>();
  const bridgeSet = new Set(squares.bridges);
  paths.forEach((path, index) => {
    const colour = pairs[index]?.colour;
    if (!colour) return;
    for (const cell of path) if (!bridgeSet.has(cell)) filled.set(cell, GLYPH_COLOURS[colour]);
  });
  // flowRev 4: a one-way square lights once a line runs through it the way it points.
  const onewayLit = new Map<number, string>();
  for (const o of squares.oneways) {
    const d = flowDirStep(o.dir, cols);
    paths.forEach((path, index) => {
      const at = path.indexOf(o.cell);
      const colour = pairs[index]?.colour;
      if (at <= 0 || at >= path.length - 1 || !colour) return;
      const fwd = path[0] === pairs[index]!.b ? -1 : 1;
      if (path[at + fwd] === o.cell + d && path[at - fwd] === o.cell - d) onewayLit.set(o.cell, GLYPH_COLOURS[colour]);
    });
  }
  // The tubes that cross a bridge up and down run under its deck; the rest ride over.
  const underBridge = new Set<number>();
  if (bridgeSet.size) paths.forEach((path, index) => path.forEach((cell, i) => { if (bridgeSet.has(cell) && flowLaneAt(path, i) === "V") underBridge.add(index); }));
  // flowRev 5: each bridge's lanes with no line on them yet.
  const openLanes = new Map(squares.bridges.map((b) => [b, { H: tracks, V: tracks }]));
  if (tracks) paths.forEach((path) => path.forEach((cell, i) => { const lane = flowLaneAt(path, i); const open = openLanes.get(cell); if (open && lane) open[lane] = false; }));
  // flowRev 4 (gallery round 3): the live board's squares stand 3 px apart (a reveal keeps today's 2 px, so its squares
  // keep their size) and the tube's rim is 0.3 of a square's pitch.
  const gap = redesign && live ? 3 : 2;
  const stroke = metrics ? (redesign ? Math.max(3, (metrics.cellW + gap) * 0.3) : Math.max(3, metrics.cellW * 0.4)) : 0;
  // Presentation only: which pairs are joined end to end, for the tube caps,
  // the join pulse and the completion effect.
  const joined = pairs.map((pair, index) => {
    const path = paths[index] ?? [];
    const first = path[0];
    const last = path[path.length - 1];
    return path.length > 1 && ((first === pair.a && last === pair.b) || (first === pair.b && last === pair.a));
  });
  useFlowJoins(joined, live, solved);
  const solveFx = useSolveMoment(live && solved, "flow.solve");

  return (
    <div
      data-flow-redesign={redesign ? "" : undefined}
      className={`flow-board relative mx-auto ${square ? "aspect-square " : ""}h-full max-h-full w-full max-w-full select-none`}
      style={square ? undefined : { aspectRatio: `${cols} / ${rows}` }}
      data-flow-grid={square ? undefined : `${cols}x${rows}`}
    >
      <div
        ref={pointer.ref}
        className="puzzle-board grid h-full w-full touch-none"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          gap,
          ...pointer.handlers.style,
        }}
        onPointerDown={pointer.handlers.onPointerDown}
        onPointerMove={pointer.handlers.onPointerMove}
        onPointerUp={pointer.handlers.onPointerUp}
        onPointerCancel={pointer.handlers.onPointerCancel}
      >
        {Array.from({ length: total }, (_, cell) => {
          const dot = pairs.find((pair) => pair.a === cell || pair.b === cell);
          const tint = filled.get(cell);
          if (walls.includes(cell)) {
            return (
              <div key={cell} className="flow-wall rounded-[3px]" aria-label="Wall" />
            );
          }
          const oneway = squares.oneways.find((o) => o.cell === cell);
          return (
            <div
              key={cell}
              data-flow-cell={redesign ? cell : undefined}
              data-flow-bridge={bridgeSet.has(cell) ? "" : undefined}
              aria-label={bridgeSet.has(cell) ? "Bridge" : oneway ? `One way, ${DIR_WORD[oneway.dir]}` : undefined}
              data-flow-empty={marks?.empty.has(cell) ? "" : undefined}
              className="flow-cell flex items-center justify-center rounded-[3px] border border-border bg-card"
              style={tint ? (redesign ? ({ ["--flow-tint" as string]: `${tint}29` } as CSSProperties) : { backgroundColor: `${tint}22`, borderColor: `${tint}55` }) : undefined}
            >
              {oneway ? <OneWayPlate dir={oneway.dir} lit={onewayLit.get(cell) ?? null} cue={tracks} /> : null}
              {/* The dot is a child of its own cell, so it is always dead centre,
                  and it sits above the path layer. */}
              {dot && (
                <span
                  className={`flow-dot relative block rounded-full ${joined[pairs.indexOf(dot)] ? "flow-dot-joined" : ""}`}
                  data-flow-pair={pairs.indexOf(dot)}
                  data-flow-warn={warn?.includes(pairs.indexOf(dot)) ? "" : undefined}
                  data-flow-missed={marks?.missed.has(cell) ? "" : undefined}
                  data-flow-end={redesign ? (dot.b === cell ? "end" : "start") : undefined}
                  data-flow-colour={dot.colour}
                  style={{
                    width: "64%",
                    height: "64%",
                    zIndex: 2,
                    backgroundColor: GLYPH_COLOURS[dot.colour],
                    ["--dot" as string]: GLYPH_COLOURS[dot.colour],
                    ["--dot-rim" as string]: shadeHex(GLYPH_COLOURS[dot.colour], -0.5),
                  }}
                >
                  <FlowSymbol colour={dot.colour} />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* One overlay exactly covering the grid, in the grid's own pixels. */}
      {metrics && (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ zIndex: 1 }}
          aria-hidden="true"
        >
          <FlowTubes
            tubes={paths.map((path, index) => {
              const colour = pairs[index]?.colour;
              return {
                colour: colour ? GLYPH_COLOURS[colour] : "#888888",
                points: colour ? path.map((cell) => gridCellCentre(metrics, cell, cols)) : [],
                joined: joined[index] ?? false,
              };
            })}
            width={stroke}
            live={live}
            solved={solved}
            solveFx={redesign ? false : solveFx}
            gallery={redesign}
            under={bridgeSet.size ? underBridge : undefined}
            between={bridgeSet.size ? squares.bridges.map((b) => <BridgeDeck key={b} centre={gridCellCentre(metrics, b, cols)} size={metrics.cellW + gap} open={openLanes.get(b)} />) : undefined}
          />
        </svg>
      )}
    </div>
  );
}

const DIR_WORD: Record<FlowDir, string> = { N: "up", E: "right", S: "down", W: "left" };
const DIR_TURN: Record<FlowDir, number> = { E: 0, S: 90, W: 180, N: 270 };

/**
 * flowRev 4: a one-way square, an engraved plate with a double chevron; once a line crosses it its way, the plate gives
 * way and the chevrons light white over the line (the gallery's).
 */
function OneWayPlate({ dir, lit, cue = false }: { dir: FlowDir; lit: string | null; cue?: boolean }) {
  // The gallery's plate: a navy gradient, sunk (a dark inner edge at the top left).
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  return (
    <svg className="flow-oneway" data-flow-oneway={dir} data-lit={lit ? "" : undefined} viewBox="0 0 20 20" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-plate`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3757" />
          <stop offset="1" stopColor="#151b31" />
        </linearGradient>
      </defs>
      <rect className="flow-oneway-plate" x="1.5" y="1.5" width="17" height="17" rx="2.6" fill={`url(#${id}-plate)`} />
      <rect className="flow-oneway-sunk" x="2.1" y="2.1" width="15.8" height="15.8" rx="2.2" />
      <g transform={`rotate(${DIR_TURN[dir]} 10 10)`} style={lit ? ({ ["--flow-oneway-lit" as string]: lit } as CSSProperties) : undefined}>
        <path className="flow-oneway-chevron" d="M6 6.4 L9.2 10 L6 13.6 M10 6.4 L13.2 10 L10 13.6" />
        {cue && !lit ? <path className="flow-oneway-cue" d="M-5 6.5 L-0.5 10 L-5 13.5Z" /> : null}
      </g>
    </svg>
  );
}

/** flowRev 4: a bridge, a raised steel deck over its square (the tube across rides on it, the one up and down runs under). */
function BridgeDeck({ centre, size, open }: { centre: { x: number; y: number }; size: number; open?: { H: boolean; V: boolean } | undefined }) {
  const s = size;
  const x = centre.x - s / 2;
  const y = centre.y - s / 2;
  // The gallery's steel: light at the top to a deep blue-grey at the foot.
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  return (
    <g className="flow-bridge-deck" data-flow-deck="" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <defs>
        <linearGradient id={`${id}-deck`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eef2f8" />
          <stop offset="0.5" stopColor="#a7b0c3" />
          <stop offset="1" stopColor="#59637a" />
        </linearGradient>
      </defs>
      <rect className="flow-deck-shadow" x={s * 0.13} y={s * 0.15} width={s * 0.8} height={s * 0.8} rx={s * 0.14} />
      <rect className="flow-deck" x={s * 0.1} y={s * 0.1} width={s * 0.8} height={s * 0.8} rx={s * 0.14} fill={`url(#${id}-deck)`} />
      <rect className="flow-deck-slot" x={s * 0.36} y={s * 0.06} width={s * 0.28} height={s * 0.1} rx={1.5} />
      <rect className="flow-deck-slot" x={s * 0.36} y={s * 0.84} width={s * 0.28} height={s * 0.1} rx={1.5} />
      <line className="flow-deck-rail" x1={s * 0.16} y1={s * 0.2} x2={s * 0.84} y2={s * 0.2} />
      <line className="flow-deck-rail" x1={s * 0.16} y1={s * 0.8} x2={s * 0.84} y2={s * 0.8} />
      {open?.H ? <line className="flow-track" x1={0} y1={s / 2} x2={s} y2={s / 2} /> : null}
      {open?.V ? <line className="flow-track" x1={s / 2} y1={0} x2={s / 2} y2={s} /> : null}
    </g>
  );
}

/** flowRev 5's board, sized to the room round it (the December 2026 look; the reveal shows it still). */
function ChromaFit({ grid, ...board }: Omit<Parameters<typeof ChromaBoard>[0], "w" | "h" | "cols" | "rows"> & { grid: { cols: number; rows: number } }) {
  const el = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setSize({ w: Math.min(d.clientWidth, 520), h: d.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  const room = size && size.w > 0 && size.h > 0 ? (board.live ? chromaSize(grid.cols, grid.rows, size.w - 4, size.h - 1) : size) : null;
  return (
    <div ref={el} className={board.live ? "chroma-place" : "h-full w-full"}>
      {room ? <ChromaBoard {...board} cols={grid.cols} rows={grid.rows} w={room.w} h={room.h} /> : null}
    </div>
  );
}

/** The reveal's highlights: dots of pairs the player left unjoined, and squares no line of theirs covers. */
export interface FlowMarks {
  missed: ReadonlySet<number>;
  empty: ReadonlySet<number>;
}

export type FlowPairState = "route" | "other" | "open";

/**
 * What the reveal shows of the player's answer (display only): their paths, the highlights, each pair's state (joined
 * along the solution's route, joined another way, or not joined) and the numbers from the stored grade (`myExtra`:
 * pairsJoined, filled, redraws), read again from the answer only for a round stored without them.
 */
export function flowRevealView(puzzle: FlowPuzzleData, answer: string, extra: Record<string, unknown> | null | undefined) {
  const walls = puzzle.walls ?? [];
  const grid = flowGrid(puzzle);
  const cellCount = flowCellCount(grid);
  const paths = decodeFlowPaths(answer, puzzle.pairs.length || FLOW_MAX_PAIRS, cellCount);
  const squares = flowSquares(puzzle);
  const verdict = verifyFlow(puzzle.pairs, paths, walls, grid, squares);
  const solution = puzzle.solution ?? [];
  const key = (cells: readonly number[]) => [...cells].sort((a, b) => a - b).join(",");
  const states: FlowPairState[] = puzzle.pairs.map((_, i) =>
    !verdict.joined[i] ? "open" : solution[i] && key(paths[i] ?? []) === key(solution[i]!) ? "route" : "other",
  );
  const covered = new Set<number>();
  paths.forEach((path, i) => {
    if (verdict.joined[i]) for (const c of path) covered.add(c);
  });
  const dots = new Set(puzzle.pairs.flatMap((pr) => [pr.a, pr.b]));
  const wallSet = new Set(walls);
  const missed = new Set<number>();
  puzzle.pairs.forEach((pr, i) => {
    if (!verdict.joined[i]) {
      missed.add(pr.a);
      missed.add(pr.b);
    }
  });
  const empty = new Set<number>();
  for (let c = 0; c < cellCount; c++) if (!covered.has(c) && !dots.has(c) && !wallSet.has(c)) empty.add(c);
  const num = (k: string): number | null => {
    const v = extra?.[k];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };
  return {
    paths,
    states,
    marks: { missed, empty } satisfies FlowMarks,
    pairsJoined: num("pairsJoined") ?? verdict.pairsJoined,
    filled: num("filled") ?? verdict.filled,
    redraws: num("redraws"),
    squares: flowFillTotal(grid, walls, squares),
  };
}

/** One pair's chip in the reveal's strip: its bead and whether the player joined it (on route, another way, not). */
function PairChip({ colour, state, plain = false }: { colour: FlowPair["colour"]; state: FlowPairState; plain?: boolean }) {
  const word = state === "route" ? "joined on the solution’s route" : state === "other" ? "joined another way" : "not joined";
  return (
    <span className="flow-pair-chip" data-state={state} aria-label={`${colour.toLowerCase()}: ${word}`} title={word}>
      <span className="flow-pair-bead flow-dot" style={{ backgroundColor: (plain ? CHROMA_HEX : GLYPH_COLOURS)[colour], ["--dot-rim" as string]: shadeHex((plain ? CHROMA_HEX : GLYPH_COLOURS)[colour], -0.5) } as CSSProperties}>
        {plain ? null : <FlowSymbol colour={colour} />}
      </span>
      <span className="flow-pair-mark" aria-hidden="true">
        {state === "open" ? "!" : "✓"}
      </span>
    </span>
  );
}

/** Fixed intro example — never randomised. */
function IntroExample() {
  const pairs: FlowPair[] = [
    { colour: "RED", a: 0, b: 6 },
    { colour: "BLUE", a: 3, b: 15 },
    { colour: "ORANGE", a: 8, b: 14 },
  ];
  const walls = [10];
  const paths = [[0, 1, 5, 6], [3, 7, 11, 15], []];
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Join each pair of marbles with a line. Paths can’t cross, except over a bridge, and every square must be filled.
      </p>
      <div style={{ width: 148 }}>
        <FlowBoard pairs={pairs} paths={paths} walls={walls} cols={4} cells={16} />
      </div>
      <p className="text-xs text-muted-foreground">
        Striped squares are walls: no line can enter them. Drag from a marble to its match; drawing over another line
        cuts it back if you hold there. You have 75 seconds (70 on Expert).
      </p>
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "flow" }: PuzzleStageProps) {
  const pairs = puzzle.type === "flow" ? puzzle.pairs : [];
  const [paths, setPaths] = useStageState<number[][]>(stateKey, "flowPaths", () =>
    pairs.map(() => []),
  );
  /** The pair being drawn, and whether the finger has actually moved. */
  const drawing = useRef<number | null>(null);
  const moved = useRef(false);
  const startedOnDot = useRef<number | null>(null);
  /** The dot a drag began on: its path restarts from it on the drag's first real step. */
  const restartFrom = useRef<number | null>(null);
  /** True from the first touch of a drag until the finger lifts. */
  const holding = useRef(false);
  /** This drag has picked its line up (a drag draws one line). */
  const picked = useRef(false);
  /** The square the finger was last read on: staying on it is no new touch. */
  const lastCell = useRef<number | null>(null);
  /** The lines as last drawn (a fast drag crosses several squares between renders). */
  const latest = useRef(paths);
  latest.current = paths;
  const submitted = useRef(false);

  const walls = puzzle.type === "flow" ? (puzzle.walls ?? []) : [];
  const grid = useMemo(() => flowGrid(puzzle.type === "flow" ? puzzle : null), [puzzle]);
  const cellCount = flowCellCount(grid);
  /** flowRev 3: drawing over another line cuts it back, and a still tap on a dot leaves its line alone. */
  const cuts = flowCutsLines(puzzle);
  const tapClears = flowTapClears(puzzle);
  /** flowRev 4 (the Pattern redesign): bridges, one-ways, the lines-vs-par figure, Undo and Reset, the board's finishes. */
  const squares = useMemo(() => flowSquares(puzzle), [puzzle]);
  const redesign = flowUsesSquares(puzzle);
  const verdict = useMemo(() => verifyFlow(pairs, paths, walls, grid, squares), [pairs, paths, walls, grid, squares]);
  const filled = flowFilledCells(paths, squares);
  const fillTotal = flowFillTotal(grid, walls, squares);
  // The goal line's "n / N pairs" is the older stamps' (flowRev 4's HUD is the gallery's: the figure alone).
  const inFrame = useInFrame();
  // Lines drawn: every stroke that changed the board (display only; the server grades the paths). Par is one a pair.
  const [lines, setLines] = useStageState<number>(stateKey, "flowLines", () => 0);
  const [history, setHistory] = useState<number[][][]>([]);
  const strokeStart = useRef<number[][] | null>(null);
  const par = pairs.length;
  // flowRev 5 (22 Dec 2026): finished connections broken so far (the server counts them again from the round's record).
  const lanes = usesPatternDec22(puzzle, "flow");
  const [breaks, setBreaks] = useStageState<number>(stateKey, "flowBreaks", () => 0);
  const [warn, setWarn] = useShownState<number[] | null>(stateKey, "warn", null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seen = useRef<{ paths: number[][]; joined: boolean[] } | null>(null);
  useEffect(() => {
    const was = seen.current;
    seen.current = { paths, joined: verdict.joined };
    if (!lanes || !was) return;
    const lost = was.joined.filter((j, i) => j && (was.paths[i] ?? []).join() !== (paths[i] ?? []).join()).length;
    if (lost) setBreaks((n) => n + lost);
  }, [paths, verdict, lanes, setBreaks]);
  const letGo = useCallback(() => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setWarn(null);
  }, []);
  useEffect(() => letGo, [letGo]);
  const clock = useFinishClock("flow", CHROMA_FINISH_MS);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    // The looks build's own frames (scripts/shots/pattern-a-looks.ts): lines part way, one pair short, or full.
    const w = window as unknown as { __joulzLook?: (scene: string, full: { solution?: number[][] }) => void };
    w.__joulzLook = (scene, full) => {
      submitted.current = true;
      const sol = full.solution ?? [], n = sol.length, whole = scene === "solved" ? n : scene === "near" ? n - 1 : Math.ceil(n / 2);
      setPaths(sol.map((p, i) => (i < whole ? p : i === whole && scene === "mid" ? p.slice(0, Math.max(3, Math.ceil(p.length * 0.6))) : [])));
      setHistory([pairs.map(() => [])]);
    };
    return () => {
      delete w.__joulzLook;
    };
  }, [pairs, setPaths]);
  const { counter, figureShown } = usePatternCounter(lanes ? { label: "Broken", value: breaks, ...(breaks ? { tone: "warn" as const } : {}) } : redesign ? { label: "Lines", value: lines, of: par, unit: "par", ...(lines > par ? { tone: "warn" as const } : {}) } : null, !lanes);
  const finishState = useRef({ paths, verdict });
  finishState.current = { paths, verdict };
  useBoardFinish(
    redesign && !lanes
      ? {
          win: (ctx) => playFlowWin(arena.current, ctx.reduced),
          loss: (ctx) => playFlowLoss(arena.current, ctx.reduced, pairs, finishState.current.paths, finishState.current.verdict.joined, walls, squares, cellCount),
        }
      : {}, // flowRev 5's own finish is the shared round end's (`clock`)
  );

  // flowRev 5: a line still under the finger is reported when it closes, breaks another or is let go, so the round's
  // record keeps every finished line and every break.
  const reported = useRef("");
  useEffect(() => {
    const joined = verdict.joined.map((j) => (j ? 1 : 0)).join("");
    if (lanes && holding.current && joined === reported.current) return;
    reported.current = joined;
    onDraftAnswer?.(encodeFlowPaths(paths));
  }, [paths, onDraftAnswer, lanes, verdict]);

  useEffect(() => {
    if (locked || submitted.current || !verdict.solved) return;
    submitted.current = true;
    // A solve can lock input before pointer-up. Count the last stroke here
    // only if release hasn't already counted it. Submission stays immediate.
    if (redesign && strokeStart.current && moved.current) {
      strokeStart.current = null;
      setLines((n) => n + 1);
    }
    // One sound for the solve: the board's own `flow.solve` (FlowBoard), no extra generic `correct`.
    onSubmit(encodeFlowPaths(paths));
  }, [verdict.solved, paths, locked, onSubmit, redesign, setLines]);

  // A near miss (presentation only): the first time the board is one pair short, or every pair is joined with
  // squares still empty, a soft hint sounds; it sounds again only after the board has left that state.
  const nearMiss = !verdict.solved && pairs.length > 1 && (verdict.pairsJoined === pairs.length - 1 || (verdict.pairsJoined === pairs.length && filled < fillTotal));
  const wasNear = useRef(false);
  const arena = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (nearMiss && !wasNear.current && !locked) {
      soundCue("flow.nearMiss");
      // The two dots still to join pulse softly (kit nearMiss; the sound is the game's own cue).
      const open = verdict.pairsJoined === pairs.length - 1 ? verdict.joined.findIndex((j) => !j) : -1;
      if (open !== -1) {
        const dots = arena.current?.querySelectorAll(`:is(.flow-dot, .chroma-ball)[data-flow-pair="${open}"]`) ?? [];
        dots.forEach((dot, i) => gameFx("nearMiss", dot, { silent: true, noHaptic: i > 0 }));
      }
    }
    wasNear.current = nearMiss;
  }, [nearMiss, locked, verdict, pairs.length]);

  const dotPair = useCallback(
    (cell: number) => pairs.findIndex((pair) => pair.a === cell || pair.b === cell),
    [pairs],
  );

  /** Handles one cell under the finger (`held`: a finished line's warning has run its time), whether the drag just began or moved. */
  const touch = useCallback(
    (cell: number, held = false) => {
      if (locked || submitted.current) return;
      if (!held && cell === lastCell.current) return;
      lastCell.current = cell;
      letGo();
      const active = drawing.current;
      const drawn = latest.current;

      if (active === null) {
        // Once a colour has just been completed, the rest of this drag is ignored:
        // sliding on must never re-start the path from the dot it finished on.
        if (picked.current) return;
        // A drag that began beside a dot takes the first open dot or loose end it reaches (never a finished pair's).
        const first = !holding.current;
        if (first) {
          holding.current = true;
          moved.current = false;
          strokeStart.current = drawn;
        }
        // A dot starts its own path afresh, but only once the finger drags off it (pattern review fixes,
        // 15 Nov 2026): a touch alone leaves a finished pair as it is; a still tap clears it on release.
        const pair = dotPair(cell);
        if (pair !== -1) {
          if (!first && verifyFlow(pairs, drawn, walls, grid, squares).joined[pair]) return;
          picked.current = true;
          drawing.current = pair;
          startedOnDot.current = first ? pair : null;
          restartFrom.current = cell;
          return;
        }
        // …and the loose end of a path can be picked up to carry on from there.
        const loose = drawn.findIndex((path) => path.length > 1 && path[path.length - 1] === cell);
        if (loose === -1) return;
        picked.current = true;
        drawing.current = loose;
        startedOnDot.current = null;
        restartFrom.current = null;
        return;
      }

      const from = restartFrom.current;
      // flowRev 5: a step that would break a finished line shows it first, and is taken only when the finger stays there.
      if (lanes && !held) {
        const next = flowDrawStep(drawn, active, cell, pairs, walls, from, cuts, grid, squares);
        const joined = next.moved ? verifyFlow(pairs, drawn, walls, grid, squares).joined : [];
        const losing = pairs.flatMap((_, i) => (joined[i] && (next.paths[i] ?? []).join() !== (drawn[i] ?? []).join() ? [i] : []));
        if (losing.length) {
          setWarn(losing);
          soundCue("flow.nearMiss");
          holdTimer.current = setTimeout(() => touchRef.current(cell, true), FLOW_CUT_HOLD_MS);
          return;
        }
      }
      let grewTo = 0;
      let cutLine = false;
      let onBridge = false;
      let litOneWay = false;
      setPaths((current) => {
        const step = flowDrawStep(current, active, cell, pairs, walls, from, cuts, grid, squares);
        if (step.rejected) {
          puzzleReject();
          // A refused step on the redesign's board: a small shake of the line's own dot (none under reduced motion).
          if (redesign) arena.current?.querySelectorAll(`:is(.flow-dot, .chroma-ball)[data-flow-pair="${active}"]`).forEach((dot, i) => gameFx("wrong", dot, { silent: true, noHaptic: i > 0 }));
        }
        if (!step.moved) return current;
        moved.current = true;
        restartFrom.current = null;
        if (step.completed) drawing.current = null;
        const before = from !== null ? 1 : (current[active]?.length ?? 0);
        const after = step.paths[active]?.length ?? 0;
        if (after > before && !step.completed) grewTo = after;
        if (step.cut !== null) cutLine = true;
        if (after > before && squares.bridges.includes(cell)) onBridge = true;
        if (after > before && after >= 3) {
          const prevCell = step.paths[active]![after - 2]!;
          if (squares.oneways.some((o) => o.cell === prevCell)) litOneWay = true;
        }
        latest.current = step.paths;
        return step.paths;
      });
      if (onBridge) soundCue("flow.bridge");
      if (litOneWay) soundCue("flow.oneway");
      // The line growing: a soft liquid tone, a little higher with every square (the join itself is `flow.connect`,
      // one sound, from the board).
      // A fluid slide: the pitch rises smoothly and levels off (at most half again), so a long line never squeaks.
      if (grewTo) soundCue("flow.draw", 1 + 0.5 * (1 - Math.exp(-(grewTo - 2) / 12)));
      if (cutLine) soundCue("flow.cut");
    },
    [cuts, dotPair, grid, lanes, letGo, locked, pairs, redesign, setPaths, squares, walls],
  );
  const touchRef = useRef(touch);
  touchRef.current = touch;

  /**
   * Lifting the finger without moving, on a dot, clears that colour on the stamps before flowRev 3; from it a still
   * touch leaves the line as it is (a stray touch must never wipe a finished pair; a drag restarts it).
   */
  const release = useCallback(() => {
    letGo();
    const pair = startedOnDot.current;
    const wasStill = !moved.current;
    // A stroke that changed the board is one line drawn, and one step Undo can take back.
    const before = strokeStart.current;
    strokeStart.current = null;
    if (redesign && before && !wasStill && !submitted.current) {
      setHistory((h) => [...h, before]);
      setLines((n) => n + 1);
    }
    drawing.current = null;
    startedOnDot.current = null;
    restartFrom.current = null;
    holding.current = false;
    picked.current = false;
    lastCell.current = null;
    if (lanes && !wasStill && !submitted.current) onDraftAnswer?.(encodeFlowPaths(latest.current));
    if (!tapClears || pair === null || !wasStill || locked || submitted.current) return;
    setPaths((current) => current.map((path, index) => (index === pair ? [] : path)));
  }, [tapClears, locked, setPaths, redesign, setLines, lanes, letGo, onDraftAnswer]);

  const busy = locked || submitted.current;
  const canUndo = useShownValue(stateKey, "undo", redesign && !busy && history.length > 0);
  const canReset = redesign && !busy && paths.some((path) => path.length > 0);
  /** flowRev 5: what going to `next` costs, 4 for each finished line it breaks while there are points left to lose. */
  const costTo = (next: number[][] | undefined): string => {
    const lost = pairs.filter((_, i) => verdict.joined[i] && (next?.[i] ?? []).join() !== (paths[i] ?? []).join()).length;
    const points = Math.min(FLOW_LANES_STD.perBreak * lost, Math.max(0, FLOW_LANES_STD.clean - FLOW_LANES_STD.perBreak * breaks));
    return points && next ? `\u2212${points}` : "free";
  };
  const undo = () => {
    if (!canUndo) return;
    soundCue("flow.undo");
    drawing.current = null;
    setPaths(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("flow.reset");
    drawing.current = null;
    setHistory((h) => [...h, paths]);
    setPaths(pairs.map(() => []));
  };
  // Desktop keys (flowRev 4): Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    if (!redesign) return false;
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  });

  // One sound a join and one for the solve, whichever board is drawn.
  useFlowJoins(verdict.joined, lanes, verdict.solved);
  useSolveMoment(lanes && verdict.solved, "flow.solve");

  if (puzzle.type !== "flow") return null;

  if (lanes) {
    const paid = (cost: string) => (cost === "free" ? "" : `, ${cost.replace("\u2212", "minus ")} points`);
    return (
      <div data-polish="flow" data-chroma-look="dec24" data-stage-column="0" className="chroma-stage" data-flow-breaks={breaks}>
        <PlayCount>
          <span>
            Pairs {verdict.pairsJoined} / {pairs.length}
          </span>
        </PlayCount>
        <div ref={arena} data-game-arena="fixed" className="chroma-space">
          <ChromaFit grid={grid} pairs={pairs} paths={paths} joined={verdict.joined} walls={walls} squares={squares} warn={warn} live clock={clock} onCell={locked ? undefined : touch} onRelease={release} />
        </div>
        <LookActions className="chroma-actions" data-flow-actions="" hidden={Boolean(clock)}>
          <LookButton data-puzzle-action="" data-puzzle-icon="undo" data-flow-dock="undo" aria-label={`Undo${paid(costTo(history[history.length - 1]))}`} disabled={!canUndo} onClick={undo}>
            <LookIcon name="undo" size={27} />
          </LookButton>
          <LookButton data-puzzle-action="" data-puzzle-icon="reset" data-flow-dock="reset" aria-label={`Reset${paid(costTo(pairs.map(() => [])))}`} disabled={!canReset} onClick={reset}>
            <LookIcon name="back" size={27} />
          </LookButton>
        </LookActions>
      </div>
    );
  }

  return (
    <div
      data-polish="flow"
      data-stage-column="3"
      className="flex min-h-0 flex-1 flex-col gap-3"
      // Levels (16 Nov 2026): a board taller than wide (Expert's 9 × 12) sizes its arena by its own aspect (flow.css).
      data-flow-grid={grid.cols === grid.rows ? undefined : `${grid.cols}x${grid.rows}`}
      data-flow-level={redesign && grid.cols === 6 ? "easy" : undefined}
      data-flow-redesign={redesign ? "" : undefined}
      style={grid.cols === grid.rows ? undefined : ({ ["--flow-tall" as string]: String(grid.rows / grid.cols) } as CSSProperties)}
    >
      {counter}
      {redesign ? null : <FlowGoalProgress done={verdict.pairsJoined} total={pairs.length} />}
      {inFrame || redesign ? null : (
        <p className="text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          cells filled <span className="text-primary">{filled}</span> / {cellCount - walls.length} ·{" "}
          {verdict.pairsJoined} / {pairs.length} pairs
        </p>
      )}
      <div ref={arena} data-game-arena="board" className="flex min-h-0 flex-1 items-center justify-center">
        <FlowBoard
          pairs={pairs}
          paths={paths}
          walls={walls}
          cols={grid.cols}
          cells={cellCount}
          onCell={locked ? undefined : touch}
          onRelease={release}
          live
          solved={verdict.solved}
          squares={squares}
          redesign={redesign}
          tracks={lanes}
          warn={warn}
        />
      </div>
      {redesign ? (
        // The figure (lines against par) is the frame's; where the slot has no room for it (Expert on a short phone) or
        // outside the frame (a computer's panel) the count sits between Undo and Reset, as the gallery's compact row.
        <div
          data-game-controls="actions"
          data-flow-actions=""
          data-flow-compact={figureShown ? undefined : ""}
          className="flex shrink-0 items-center gap-3 px-3"
        >
          <Button variant="outline" type="button" disabled={!canUndo} onClick={undo} className="flow-action h-11 flex-1" data-flow-dock="undo">
            {lanes ? <CostLabel word="Undo" cost={costTo(history[history.length - 1])} /> : "Undo"}
          </Button>
          {figureShown ? null : (
            <p className="flow-lines-line" data-figure-twin="">
              <span className="flow-lines-k">{lanes ? "Broken" : "Lines"}</span> <b className="flow-lines-n">{lanes ? breaks : lines}</b>{" "}
              {lanes ? null : <span className="flow-lines-k">/ {par} par</span>}
            </p>
          )}
          <Button variant="outline" type="button" disabled={!canReset} onClick={reset} className="flow-action h-11 flex-1" data-flow-dock="reset">
            {lanes ? <CostLabel word="Reset" cost={costTo(pairs.map(() => []))} /> : "Reset"}
          </Button>
        </div>
      ) : (
        <FramePills
          testId="flow"
          items={[
            { id: "pairs", label: "Pairs", value: `${verdict.pairsJoined} / ${pairs.length}` },
            { id: "filled", label: "Filled", value: `${filled} / ${cellCount - walls.length}` },
          ]}
        />
      )}
    </div>
  );
}

/** The goal line's pair count, published only on the stamps before flowRev 4 (their HUD). */
function FlowGoalProgress({ done, total }: { done: number; total: number }) {
  useFrameProgress(done, total, "pairs");
  return null;
}

/** The reveal's two views on the template's control (the polish plan's G4). */
const FLOW_REVEAL_VIEWS = [
  { id: "solution", label: "Solution" },
  { id: "yours", label: "Yours" },
] as const;

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "flow") return null;
  // The reveal's "Pairs".
  return count(flowRevealView(puzzle, answer, null).pairsJoined, puzzle.pairs.length, "pairs");
}

function Reveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining, myExtra }: PuzzleRevealProps) {
  // Solution and Yours on the template's views control (G4, 27 Nov 2026), one board at a time, each at the stage's size.
  const shown = useRevealViews(FLOW_REVEAL_VIEWS);
  // Outside the template (a replay, a bare render) there is no control: both boards are drawn, as before G4.
  const hosted = useRevealHosted();
  const colRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const fitGrid = puzzle.type === "flow" ? flowGrid(puzzle) : { cols: 1, rows: 1 };
  const fitWidth = useRevealBoardWidth(colRef, boardRef, { aspect: fitGrid.cols / fitGrid.rows });
  if (puzzle.type !== "flow") return null;
  const solution = puzzle.solution ?? puzzle.pairs.map(() => []);
  const walls = puzzle.walls ?? [];
  const grid = flowGrid(puzzle);
  const squares = flowSquares(puzzle);
  const redesign = flowUsesSquares(puzzle);
  const look = usesPatternDec22(puzzle, "flow");
  const square = grid.cols === grid.rows;
  const boardBox = square ? "aspect-square" : "";
  const boardStyle = {
    ...(square ? {} : { aspectRatio: `${grid.cols} / ${grid.rows}` }),
    ...(fitWidth ? { width: fitWidth } : {}),
  };
  const view = flowRevealView(puzzle, myAnswer ?? "", myExtra);
  const total = puzzle.pairs.length;
  const timeLeft = myCorrect && myMsRemaining !== undefined ? Math.max(0, Math.round(myMsRemaining / 1000)) : null;
  const elapsed = myCorrect && myMsRemaining !== undefined ? Math.round((timeLimitMs - myMsRemaining) / 100) / 10 : null;
  const open = view.states.filter((st) => st === "open").length;
  const other = view.states.filter((st) => st === "other").length;
  const result = myCorrect
    ? `You: every pair joined${elapsed === null ? "" : ` in ${elapsed.toFixed(1)} s`}`
    : myAnswer
      ? `You: ${view.pairsJoined} of ${total} pairs, ${view.filled} of ${view.squares} squares`
      : "You: no lines drawn";

  return (
    <div className="flow-reveal flex w-full min-h-0 flex-col items-center gap-2" data-flow-reveal="">
      <div className="flow-reveal-boards flex min-h-0 w-full flex-1 items-start justify-center gap-3">
        <div ref={shown === "solution" ? colRef : undefined} hidden={hosted && shown !== "solution"} className="flow-reveal-col flex min-w-0 flex-1 flex-col items-center gap-1" data-flow-solution="">
          <div ref={shown === "solution" ? boardRef : undefined} className={`flow-reveal-board ${boardBox}`.trim()} style={boardStyle}>
            {look ? <ChromaFit grid={grid} pairs={puzzle.pairs} paths={solution} joined={puzzle.pairs.map((_, i) => (solution[i]?.length ?? 0) > 1)} walls={walls} squares={squares} /> : <FlowBoard pairs={puzzle.pairs} paths={solution} walls={walls} cols={grid.cols} cells={grid.cols * grid.rows} squares={squares} redesign={redesign} />}
          </div>
          <span className={`flow-reveal-label${hosted ? " sr-only" : ""}`}>Solution</span>
          <span className="flow-reveal-caption">{hosted && !myCorrect ? `You joined ${view.pairsJoined}/${total} pairs · ${view.squares - view.filled} empty ${view.squares - view.filled === 1 ? "square" : "squares"}` : `All ${total} pairs joined, every square filled`}</span>
        </div>
        <div ref={shown === "yours" ? colRef : undefined} hidden={hosted && shown !== "yours"} className="flow-reveal-col flex min-w-0 flex-1 flex-col items-center gap-1" data-flow-yours="">
          <div ref={shown === "yours" ? boardRef : undefined} className={`flow-reveal-board flow-reveal-board-yours ${boardBox}`.trim()} style={boardStyle}>
            {look ? <ChromaFit grid={grid} pairs={puzzle.pairs} paths={view.paths} joined={view.states.map((st) => st !== "open")} walls={walls} squares={squares} marks={myCorrect ? null : view.marks} /> : <FlowBoard pairs={puzzle.pairs} paths={view.paths} walls={walls} cols={grid.cols} cells={grid.cols * grid.rows} marks={myCorrect ? null : view.marks} squares={squares} redesign={redesign} />}
          </div>
          <span className={`flow-reveal-label${hosted ? " sr-only" : ""}`}>Yours</span>
          <span className="flow-reveal-caption" data-flow-result="">{result}</span>
          {/* The numbers that explain the score, from the stored grade (the player's own, so under Yours). */}
          <HudPills
            testId="flow-reveal"
            className="flow-reveal-pills"
            items={[
              { id: "pairs", label: "Pairs joined", value: `${view.pairsJoined}/${total}`, tone: view.pairsJoined === total ? "good" : undefined },
              { id: "filled", label: "Cells filled", value: `${view.filled}/${view.squares}` },
              view.redraws !== null ? { id: "redraws", label: "Redraws", value: view.redraws, tone: view.redraws > 0 ? "warn" : "good" } : null,
              timeLeft !== null ? { id: "time", label: "Time left", value: `${timeLeft} s` } : null,
            ]}
          />
          <span className="flow-pair-strip" aria-label="Your pairs">
            {puzzle.pairs.map((pair, i) => (
              <PairChip key={i} colour={pair.colour} state={view.states[i]!} plain={look} />
            ))}
          </span>
          {!myCorrect && (open || view.marks.empty.size || other) ? (
            <span className="flow-reveal-key" data-flow-key="">
              {open ? <span data-key="missed">Red ring: pair not joined</span> : null}
              {view.marks.empty.size ? <span data-key="empty">Red dot: square left empty</span> : null}
              {other ? <span data-key="other">Amber tick: pair joined another way</span> : null}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** The solved paths stay server-side; the server re-walks whatever a phone sends. */
export const flowPuzzle: PuzzleDefinition = {
  key: "flow",
  name: gameDisplayName("flow"),
  category: "pattern",
  timeLimitMs: FLOW_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "flow", pairs: [] }) satisfies FlowPuzzleData,
  check: () => false,
  revealHeading: "The joined board",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: CHROMA_FINISH_MS, outcome: clockOutcome, Box: ChromaBox, line: chromaLine, boxParts: ["Finish", "Speed", "Clean"] }),
};

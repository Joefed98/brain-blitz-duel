import { flushSync } from "react-dom";
import { useLogicDeadline } from "./useLogicDeadline";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { solvedMovesText } from "@/lib/duel/scoring";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { decodeFloodMoves, encodeFloodMoves, FLOOD_BLOCKED, floodApply, floodColoursOf, floodColsOf, floodPlayable, floodSolved, regionCells, replayFlood } from "@/lib/duel/flood";
import { floodContact, floodHeld, floodMoveOf, floodPaint, floodFrontStart, floodRefusal, floodTouching, FLOOD_FRONT_STEP, type FloodFront, type FloodFrontBoard } from "@/lib/duel/agreed/floodFronts";
import { decodeFloodFronts, floodFrontsPlayed, floodRulesOf, usesFloodAgreed } from "@/lib/duel/agreed/flood";
import { floodMoveLimit, limitText } from "@/lib/duel/moveLimits";
import { useStageState } from "@/lib/duel/stageState";
import {
  FLOOD_CELLS,
  FLOOD_COLOURS,
  FLOOD_SIZE,
  FLOOD_TIME_MS,
  type FloodPuzzleData,
} from "@/lib/duel/types";
import { playLock } from "@/lib/sound";
import { useGameKeys } from "@/lib/desktop";

import { soundCue, useSolveFx } from "./logicFx";
import { HudPills } from "@/components/puzzles/HudPills";
import "@/polish-layout/polish-nov3-logic.css";
import { wrongMoveFlash } from "@/lib/fx/gameToolkit";
import { RevealFacts } from "./logicReveal";
import { gameFx } from "@/lib/fx/kit";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { dealsAgreed } from "@/lib/duel/agreed/deals";
import { FLOOD_WIDE_COLS, floodWideDealt, isFloodWide } from "@/lib/duel/floodWide";
import { squareBoard } from "@/lib/gameFrame/placement";
import { PlayCount } from "@/components/frame/Placement";
import { floodLine } from "@/components/puzzles/looksA/lines";
import { useLookFinish } from "@/components/puzzles/looksA/play";
import { FloodArt, FloodStill } from "@/components/puzzles/flood/FloodBoard";
import { FloodLoss, FloodWin } from "@/components/puzzles/flood/FloodFinish";
import { FloodPool } from "@/components/puzzles/flood/FloodPool";
import { FloodPot } from "@/components/puzzles/flood/FloodPots";
import { floodPlan } from "@/components/puzzles/flood/floodPatches";
import { lastPaint } from "@/components/puzzles/flood/paints";
import { useFrameProgress, useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { puzzleRoundEnd, verdictOutcome, type PuzzleRoundEnd, type RoundOutcome } from "@/lib/roundEnd/types";
import "@/polish-logic/flood.css";

/** Wet-paint display colours for stored indices 0–4 (red, blue, green, yellow, orange), chosen to stay distinct with red-green colour blindness. */
const FLOOD_FILLS = ["var(--flood-a)", "var(--flood-b)", "var(--flood-c)", "var(--flood-d)", "var(--flood-e)", "var(--flood-f)"];
/** The sixth colour (violet) is dealt only on the Hard and Expert levels (six colours). */
const FLOOD_NAMES = ["Magenta", "Blue", "Mint", "Yellow", "Orange", "Violet"];

function fillOf(colour: number): string {
  return FLOOD_FILLS[colour % FLOOD_FILLS.length]!;
}

/** A move that floods this many squares or more is a combo (the kit's sparkle and chord). */
const FLOOD_COMBO_SQUARES = 20;
/** A follow-on cue (near par, out of moves) waits this long after the move's whoosh, so each moment has one sound. */
const FLOOD_AFTER_WHOOSH_MS = 300;

/** The board, with one white outline around the player's region boundary. */
export function Board({
  grid,
  size = FLOOD_SIZE,
  cell = 26,
  fluid = false,
  ripple,
  held,
}: {
  grid: number[];
  size?: number;
  cell?: number;
  fluid?: boolean;
  /** Cells that just joined the region, keyed by move count so each move replays it. */
  ripple?: { cells: Set<number>; key: number } | undefined;
  /** floodRev 4: the squares both fronts hold (else the top-left region). */
  held?: Set<number>;
}) {
  const region = held ?? new Set(regionCells(grid, size));
  const tall = grid.length !== size * size;
  const edge = (index: number, neighbour: number | null) =>
    neighbour === null || !region.has(neighbour);

  return (
    <div
      className={`puzzle-board logic-flood relative grid gap-0 ${fluid ? "w-full aspect-square" : ""}`}
      data-flood-tall={tall ? "" : undefined}
      style={{
        gridTemplateColumns: `repeat(${size}, ${fluid ? "minmax(0, 1fr)" : `${cell}px`})`,
        // A level's board is grown downwards: its own aspect (columns ÷ rows).
        ...(tall && fluid ? { aspectRatio: `${size} / ${grid.length / size}` } : {}),
      }}
      aria-label={`${gameDisplayName("flood")} board`}
    >
      <span aria-hidden="true" className="logic-flood-sheen" />
      {grid.map((colour, index) => {
        const row = Math.floor(index / size);
        const col = index % size;
        const mine = region.has(index);
        // Expert's blocked squares (FLOOD_BLOCKED): a dark stone the flood never takes.
        if (colour === FLOOD_BLOCKED)
          return <span key={index} data-flood-blocked="" aria-hidden="true" className="flood-tile logic-flood-stone" style={{ width: fluid ? "100%" : cell, height: fluid ? "100%" : cell }} />;
        const nb = [row > 0 ? index - size : null, col < size - 1 ? index + 1 : null, index + size < grid.length ? index + size : null, col > 0 ? index - 1 : null];
        // A side is an edge where the colour changes (or the board ends); same-colour cells join seamlessly.
        const side = nb.map((n) => n === null || grid[n] !== colour);
        const line = nb.map((n) => n !== null && grid[n] !== colour);
        const wet = mine ? nb.map((n) => edge(index, n)) : [false, false, false, false];
        const shadows: string[] = [];
        const push = (on: boolean | undefined, x: number, y: number, c: string) => { if (on) shadows.push(`inset ${x}px ${y}px 0 0 ${c}`); };
        const w = (i: number) => (wet[i] ? 2 : 1);
        const c = (i: number) => (wet[i] ? "var(--tally-white)" : "var(--flood-edge)");
        push(line[0] || wet[0], 0, w(0), c(0));
        push(line[1] || wet[1], -w(1), 0, c(1));
        push(line[2] || wet[2], 0, -w(2), c(2));
        push(line[3] || wet[3], w(3), 0, c(3));
        const r = (a: number, b2: number) => (side[a] && side[b2] ? "20%" : "0");
        return (
          <span
            key={ripple?.cells.has(index) ? `${index}-${ripple.key}` : index}
            className={`flood-tile ${mine ? "flood-wet" : ""} ${ripple?.cells.has(index) ? "flood-ripple" : ""}`}
            style={{
              "--logic-diag": row + col,
              animationDelay: ripple?.cells.has(index) ? `${Math.min(80, (row + col) * 6)}ms` : undefined,
              animationDuration: "220ms",
              width: fluid ? "100%" : cell,
              height: fluid ? "100%" : cell,
              backgroundColor: fillOf(colour),
              borderRadius: `${r(0, 3)} ${r(0, 1)} ${r(2, 1)} ${r(2, 3)}`,
              boxShadow: shadows.length ? shadows.join(", ") : undefined,
            } as CSSProperties}
          />
        );
      })}
    </div>
  );
}

/** floodRev 4's still: a tap on each corner and the fronts have not met yet. */
const FRONTS_GRID = [0, 1, 1, 2, 0, 1, 3, 3, 2, 0, 2, 2, 0, 0, 2, 3];
const EXAMPLE_GRID = [0, 1, 1, 2, 0, 1, 3, 2, 3, 3, 1, 1, 2, 2, 1, 1];

/** Fixed intro example — a 4×4 board after two taps. */
function IntroExample() {
  if (dealsAgreed("flood")) {
    const p = { type: "flood", grid: FRONTS_GRID, par: 0, cols: 4, colours: 4, floodRev: 4, fronts: { lock: true, match: false } } satisfies FloodPuzzleData;
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          {[[], [1, 12]].map((moves, i) => {
            const v = viewOf(p, moves);
            return (
              <FloodStill key={i} grid={v.grid} cols={4} cell={26} owner={v.fronts!.owner} corners="letters" />
            );
          })}
        </div>
        <p className="text-center text-xs text-muted-foreground">One tap for each corner: both spread towards each other.</p>
      </div>
    );
  }
  if (floodWideDealt()) {
    const after = replayFlood(EXAMPLE_GRID, [1, 3], 4).grid;
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          {[EXAMPLE_GRID, after].map((grid, i) => (
            <FloodStill key={i} grid={grid} cols={4} cell={26} corners="first" />
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground">Two taps spread the paint from the top left.</p>
      </div>
    );
  }
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="flex items-center gap-2">
        <Board grid={EXAMPLE_GRID} size={4} cell={22} />
        <span className="font-mono text-xs text-muted-foreground">→</span>
        <Board grid={replayFlood(EXAMPLE_GRID, [1, 3], 4).grid} size={4} cell={22} />
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Two taps, and the wet paint from the top-left has swallowed its neighbours.
      </p>
    </div>
  );
}

function LegacyStage({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey = "flood",
}: PuzzleStageProps) {
  const data: FloodPuzzleData | null = puzzle.type === "flood" ? puzzle : null;
  const [moves, setMoves] = useStageState<number[]>(stateKey, "floodMoves", () => []);
  const submitted = useRef(false);

  // floodRev 1: a visible move limit; the last allowed tap ends the board (moveLimits.ts).
  const moveLimit = data ? floodMoveLimit(data) : null;
  // A level's board (the Logic overhaul's levels): its width, colours and clock; today's otherwise.
  const cols = floodColsOf(data);
  const colours = floodColoursOf(data);
  const replay = data ? replayFlood(data.grid, moves, cols, moveLimit, colours) : null;
  const solving = useSolveFx("flood", Boolean(replay?.solved && moves.length));
  const inFrame = useFrameProgress(replay?.region ?? 0, data ? floodPlayable(data.grid) : FLOOD_CELLS, "flooded");
  // Presentation only: which cells the last move swallowed, for the wet-paint ripple.
  const ripple = useMemo(() => {
    if (!data || !moves.length) return undefined;
    const before = new Set(regionCells(replayFlood(data.grid, moves.slice(0, -1), cols, null, colours).grid, cols));
    const after = regionCells(replayFlood(data.grid, moves, cols, null, colours).grid, cols);
    return { cells: new Set(after.filter((cell) => !before.has(cell))), key: moves.length };
  }, [data, moves]);

  const deadline = useLogicDeadline({ puzzle, phaseStartedAt, now, stateKey, onDraftAnswer }, moves, setMoves, encodeFloodMoves);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (deadline.revised ? !deadline.expired() : now < phaseStartedAt + (data.timeLimitMs ?? FLOOD_TIME_MS) - 400) return;
    submitted.current = true;
    onSubmit(encodeFloodMoves(deadline.read()));
  }, [deadline, now, phaseStartedAt, locked, data, moves, onSubmit]);

  // Desktop keys: 1–5 tap the colour pot in that place, left to right.
  useGameKeys((kind, key, event) => {
    if (!data || !replay) return false;
    const colour = /^[1-9]$/.test(key) && Number(key) <= colours ? Number(key) - 1 : null;
    if (colour === null) return false;
    if (kind === "down" && !event.repeat) tap(colour);
    return true;
  });

  if (!data || !replay) return null;

  const tap = (colour: number) => {
    if (locked || submitted.current || deadline.expired() || replay.solved || replay.outOfMoves) return;
    const prior = deadline.read();
    if ((prior === moves ? replay.grid[0] : prior.at(-1)) === colour) {
      // Batch P (display only): the pot already in use shakes, so a tap that changes nothing still answers.
      wrongMoveFlash(document.querySelector(`[data-game-stage] [aria-label="${FLOOD_NAMES[colour]}"]`));
      soundCue("flood.reject");
      return;
    }
    const next = [...prior, colour];
    deadline.update(next);
    const after = replayFlood(data.grid, next, cols, moveLimit, colours);
    // The whoosh grows with the squares taken (a big gulp plays longer and lower); 20+ squares is a combo sparkle.
    const taken = Math.max(0, after.region - replay.region);
    // 20+ squares in one move play the combo in the whoosh's place (one sound a moment).
    if (taken >= FLOOD_COMBO_SQUARES) soundCue("flood.combo");
    else soundCue("flood.spread", Math.max(0.7, 1.2 - taken / 90));
    if (taken >= FLOOD_COMBO_SQUARES) {
      gameFx("combo", document.querySelector('[data-game-stage] [data-logic-stage="flood"] .logic-flood'), { count: Math.min(8, Math.floor(taken / 10)), silent: true });
    }
    if (after.solved) {
      submitted.current = true;
      playLock();
      onSubmit(encodeFloodMoves(next));
      return;
    }
    // The moves counter starts glowing gold near par (the HUD's tone above): a soft pulse just after the whoosh.
    const nearPar = (m: number) => Boolean(data.par) && m >= data.par! - 1;
    if (inFrame && !after.outOfMoves && nearPar(after.moves) && !nearPar(replay.moves)) {
      window.setTimeout(() => soundCue("flood.nearPar"), FLOOD_AFTER_WHOOSH_MS);
    }
    // Out of moves: the board ends unfinished and goes in now.
    if (after.outOfMoves) {
      // Its own final tone, just after the last whoosh.
      window.setTimeout(() => soundCue("flood.outOfMoves"), FLOOD_AFTER_WHOOSH_MS);
      submitted.current = true;
      onSubmit(encodeFloodMoves(next));
    }
  };

  return (
    <div data-logic-stage="flood" data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 w-full flex-1 flex-col items-center gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div data-game-arena="logic" className="px-3">
        <div
          className="logic-square-bare logic-flood-frame"
          data-flood-tall={data.grid.length !== cols * cols ? "" : undefined}
          style={data.grid.length !== cols * cols ? ({ "--flood-aspect": cols / (data.grid.length / cols) } as CSSProperties) : undefined}
        >
          <Board grid={replay.grid} size={cols} fluid ripple={ripple} />
        </div>
      </div>
      {/* The moves line sits above the colours and the colours are lifted off the bottom edge (14 Oct 2026), so nothing is cut off. */}
      {inFrame ? (
        <HudPills
          testId="flood"
          items={[
            {
              id: "moves",
              label: "Moves",
              value: moveLimit !== null ? limitText(replay.moves, moveLimit) : replay.moves,
              ...(moveLimit !== null ? { limit: moveLimit } : {}),
              // Close to par with the board not yet flooded, the counter glows gold (a near-miss moment).
              ...(replay.outOfMoves ? { tone: "warn" as const } : data.par && !replay.solved && replay.moves >= data.par - 1 ? { tone: "gold" as const } : {}),
            },
            data.par ? { id: "par", label: "Par", value: data.par, tone: "gold" } : null,
          ]}
        />
      ) : (
        <div data-game-controls="status" className="flex shrink-0 items-center gap-3">
          <span className="font-mono text-xs text-muted-foreground" data-move-limit={moveLimit ?? undefined}>
            {moveLimit !== null
              ? <>Moves <span className={replay.outOfMoves ? "text-warn" : undefined}>{limitText(replay.moves, moveLimit)}</span></>
              : <>Moves: {replay.moves}</>}
            {data.par ? <> · Par <span className="text-primary" data-flood-par="">{data.par}</span></> : null}
          </span>
        </div>
      )}
      <div data-game-controls="colours" className="flood-colours flex shrink-0 items-center gap-2">
        {Array.from({ length: colours }, (_, colour) => (
          <button
            key={colour}
            type="button"
            aria-label={FLOOD_NAMES[colour]}
            onPointerDown={() => tap(colour)}
            className={`flood-tile logic-paint-pot ${replay.grid[0] === colour ? "logic-paint-pot-current" : ""}`}
            style={{ width: colours > 5 ? 46 : 52, height: colours > 5 ? 46 : 52, backgroundColor: fillOf(colour) }}
          />
        ))}
      </div>
    </div>
  );
}

/* ===================================================================== the 10-wide boards (the signed December look) */

/** Boards up to this many rows (Easy) keep square squares and stand on the ground; taller ones fill the space. */
const SQUARE_ROWS = 10;
/** The largest square (px): the Easy board on a wide screen. */
const MAX_SQUARE = 56;
/** The tray's rim round the paint: left and right together, top and foot together (px; flood.css .fld-tray). */
const TRAY_X = 6;
const TRAY_Y = 10;
/** How far a square may stretch from its own shape on a tall board: wider than high, higher than wide. */
const WIDEST = 2.1;
const TALLEST = 1.75;

/** The paint's size (px) in the space the frame leaves the board: whole, whatever its rows. */
export function floodPaintBox(cols: number, rows: number, width: number, height: number): { w: number; h: number } {
  const w = Math.max(cols * 8, width - TRAY_X);
  const h = Math.max(rows * 8, height - TRAY_Y);
  if (rows <= SQUARE_ROWS) {
    const board = squareBoard(cols, rows, { width: w, height: h }, MAX_SQUARE);
    return { w: board.width, h: board.height };
  }
  return { w: Math.min(w, (h / rows) * WIDEST * cols), h: Math.min(h, (w / cols) * TALLEST * rows) };
}

/** Every square in the pool, as a 0/1 array (the same flood as regionCells). */
function poolOf(grid: readonly number[], cols: number): Uint8Array {
  const inR = new Uint8Array(grid.length);
  const colour = grid[0];
  if (colour === undefined) return inR;
  for (const cell of regionCells(grid as number[], cols)) inR[cell] = 1;
  return inR;
}

/** Steps from `from` (a 0/1 pool) to each square of `to` (newer pool) through `to`, for the pour's order; -1 outside. */
function pourDistance(from: Uint8Array, to: Uint8Array, cols: number): Int16Array {
  const dist = new Int16Array(to.length).fill(-1);
  const queue: number[] = [];
  for (let c = 0; c < to.length; c++) if (from[c]) { dist[c] = 0; queue.push(c); }
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    const col = c % cols;
    for (const n of [col > 0 ? c - 1 : -1, col < cols - 1 ? c + 1 : -1, c - cols, c + cols]) {
      if (n < 0 || n >= to.length || !to[n] || dist[n] !== -1) continue;
      dist[n] = dist[c]! + 1;
      queue.push(n);
    }
  }
  return dist;
}

/** A 1-step look-ahead player for the review frames (development only): the colour whose best follow-up grows most. */
function lookaheadRoute(start: number[], cols: number, colours: number, cap: number): number[] {
  let g = start;
  const out: number[] = [];
  const size = (x: number[]) => regionCells(x, cols).length;
  while (!floodSolved(g) && out.length < cap) {
    let best = -1;
    let pick = -1;
    for (let a = 0; a < colours; a++) {
      if (a === g[0]) continue;
      const ga = floodApply(g, a, cols, colours);
      if (floodSolved(ga)) { pick = a; best = Infinity; break; }
      let follow = size(ga);
      for (let b = 0; b < colours; b++) if (b !== a) follow = Math.max(follow, size(floodApply(ga, b, cols, colours)));
      const score = follow * 1000 + size(ga);
      if (score > best) { best = score; pick = a; }
    }
    if (pick < 0) break;
    g = floodApply(g, pick, cols, colours);
    out.push(pick);
  }
  return out;
}

/** The fronts in words, and the letters their corners and rows carry (floodRev 4). */
const FRONT_NAMES = ["Top left", "Bottom right"] as const;
const FRONT_LETTERS = ["A", "B"] as const;
/** Desktop keys for the bottom-right front's row, left to right. */
const FRONT_TWO_KEYS = ["q", "w", "e", "r", "t", "y"];

/** Development only (the review frames): a beam search over the public board for a route that floods it. */
function frontsRoute(p: FloodPuzzleData, cap: number): number[] {
  const cols = floodColsOf(p);
  const rules = floodRulesOf(p);
  const size = (b: FloodFrontBoard) => b.owner.reduce((n, o) => n + (o ? 1 : 0), 0) + (b.joined ? 5 : 0);
  let beam = [{ b: floodFrontStart(p.grid, cols), route: [] as number[] }];
  for (let n = 0; n < cap; n++) {
    const next = beam.flatMap(({ b, route }) =>
      ([0, 1] as const).flatMap((front) =>
        Array.from({ length: floodColoursOf(p) }, (_, c) => c).flatMap((c) => (floodRefusal(b, cols, rules, front, c) ? [] : [{ b: floodPaint(b, cols, rules, front, c), route: [...route, floodMoveOf(front, c)] }])),
      ),
    );
    beam = next.sort((x, y) => size(y.b) - size(x.b)).slice(0, 60);
    const won = beam.find(({ route }) => floodFrontsPlayed(p, route).solved);
    if (won) return won.route;
  }
  return beam[0]?.route ?? [];
}

/** What both generations of the board give the stage. */
interface FloodView {
  grid: number[];
  solved: boolean;
  moves: number;
  region: number;
  outOfMoves: boolean;
  /** Squares held, as a 0/1 array. */
  pool: Uint8Array;
  fronts: FloodFrontBoard | null;
}

function viewOf(data: FloodPuzzleData, moves: readonly number[]): FloodView {
  const cols = floodColsOf(data);
  if (usesFloodAgreed(data)) {
    const r = floodFrontsPlayed(data, moves);
    return { grid: r.board.grid, solved: r.solved, moves: r.moves, region: r.held, outOfMoves: r.outOfMoves, pool: r.board.owner.map((o) => (o ? 1 : 0)), fronts: r.board };
  }
  const r = replayFlood(data.grid, [...moves], cols, floodMoveLimit(data), floodColoursOf(data));
  return { ...r, pool: poolOf(r.grid, cols), fronts: null };
}

/**
 * The live round on a 10-wide board (the signed December look, docs/design/signed-dec-2026/flood): the count on the ground,
 * the first front's paints over the board and the second's under it (one row under it once the fronts are one), the whole
 * board in the space between, and the board's own finishes.
 */
function WideStage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey = "flood" }: PuzzleStageProps) {
  const data = puzzle.type === "flood" ? puzzle : null;
  const [moves, setMoves] = useStageState<number[]>(stateKey, "floodMoves", () => []);
  const submitted = useRef(false);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null);
  const inFrame = useInFrame();
  const end = useLookFinish("flood");

  const moveLimit = data ? floodMoveLimit(data) : null;
  const cols = floodColsOf(data);
  const colours = floodColoursOf(data);
  const rows = Math.max(1, Math.round((data?.grid.length ?? 0) / cols));
  const replay = useMemo(() => (data ? viewOf(data, moves) : null), [data, moves]);
  const pool = useMemo(() => replay?.pool ?? new Uint8Array(0), [replay]);
  // The last move's pour: the board before it, and the steps from its paint to each square the move took.
  const before = useMemo(() => (data && moves.length ? viewOf(data, moves.slice(0, -1)) : null), [data, moves]);
  const pour = useMemo(() => {
    if (!before) return null;
    const dist = pourDistance(before.pool, pool, cols);
    return dist.some((d) => d > 0) ? dist : null;
  }, [before, pool, cols]);

  // The space the frame leaves the board; a late safe-area change commits its new size in the same paint.
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return;
    const measure = () => {
      const w = arena.clientWidth;
      const h = arena.clientHeight;
      if (w > 0 && h > 0) setSpace((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(inFrame ? () => flushSync(measure) : measure);
    ro.observe(arena);
    return () => ro.disconnect();
  }, [inFrame]);

  // The performance box is a pool of the colour the board ended in.
  const lastColour = replay ? (moves.length ? moves[moves.length - 1]! % FLOOD_FRONT_STEP : replay.grid[0]!) : null;
  useEffect(() => {
    lastPaint.current = lastColour;
  }, [lastColour]);

  const deadline = useLogicDeadline({ puzzle, phaseStartedAt, now, stateKey, onDraftAnswer }, moves, setMoves, encodeFloodMoves);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (deadline.revised ? !deadline.expired() : now < phaseStartedAt + (data.timeLimitMs ?? FLOOD_TIME_MS) - 400) return;
    submitted.current = true;
    onSubmit(encodeFloodMoves(deadline.read()));
  }, [deadline, now, phaseStartedAt, locked, data, moves, onSubmit]);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): a route found from the public half by
  // a small look-ahead (the par route stays on the server), put on the board without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      submitted.current = true;
      setMoves(usesFloodAgreed(data) ? frontsRoute(data, moveLimit ?? 60) : lookaheadRoute(data.grid, cols, colours, moveLimit ?? 60));
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cols, colours, moveLimit]);

  const rules = data && replay?.fronts ? floodRulesOf(data) : null;
  // Desktop keys: 1–6 tap the paint in that place, left to right; Q–Y the second front's (floodRev 4).
  useGameKeys((kind, key, event) => {
    if (!data || !replay) return false;
    const colour = /^[1-9]$/.test(key) && Number(key) <= colours ? Number(key) - 1 : null;
    const second = replay.fronts && !replay.fronts.joined ? FRONT_TWO_KEYS.indexOf(key.toLowerCase()) : -1;
    if (second >= 0 && second < colours) {
      if (kind === "down" && !event.repeat) tap(second, 1);
      return true;
    }
    if (colour === null) return false;
    if (kind === "down" && !event.repeat) tap(colour);
    return true;
  });

  if (!data || !replay) return null;

  const potOf = (colour: number, front: FloodFront = 0) => document.querySelector(`[data-game-stage] [data-logic-stage="flood"] ${rules ? `[data-front="${front}"] ` : ""}[data-pot="${colour}"]`);
  /** floodRev 4: why this front may not pick this colour now, or null. */
  const refusalOf = (front: FloodFront, colour: number) => (rules && replay.fronts ? floodRefusal(replay.fronts, cols, rules, front, colour) : null);
  const touching = Boolean(rules?.match && replay.fronts && floodTouching(replay.fronts, cols));

  const tap = (colour: number, front: FloodFront = 0) => {
    if (locked || submitted.current || deadline.expired() || replay.solved || replay.outOfMoves) return;
    const prior = deadline.read();
    const refused = rules
      ? floodRefusal((prior === moves ? replay : viewOf(data, prior)).fronts!, cols, rules, front, colour) !== null
      : (prior === moves ? replay.grid[0] : prior.at(-1)) === colour;
    if (refused) {
      // The paint already in use (or locked): it shakes, so a tap that changes nothing still answers.
      gameFx("wrong", potOf(colour, front), { silent: true });
      soundCue("flood.reject");
      return;
    }
    const next = [...prior, floodMoveOf(front, colour)];
    deadline.update(next);
    gameFx("tap", potOf(colour, front), { silent: true });
    soundCue("flood.potPress");
    const after = viewOf(data, next);
    const taken = Math.max(0, after.region - replay.region);
    if (taken === 0 && Boolean(after.fronts?.joined) === Boolean(replay.fronts?.joined)) {
      // A wasted move (a colour that joins nothing): the tray gives a small shake (a fade under reduced motion).
      gameFx("wrong", trayRef.current, { silent: true });
      soundCue("flood.wastedMove");
    } else if (taken >= FLOOD_COMBO_SQUARES) {
      soundCue("flood.combo");
      if (!after.solved) gameFx("combo", trayRef.current, { count: Math.min(8, Math.floor(taken / 10)), silent: true });
    } else {
      soundCue("flood.spread", Math.max(0.7, 1.2 - taken / 90));
    }
    if (after.solved) {
      submitted.current = true;
      playLock();
      onSubmit(encodeFloodMoves(next));
      return;
    }
    const nearPar = (m: number) => Boolean(data.par) && m >= data.par - 1;
    if (!after.outOfMoves && nearPar(after.moves) && !nearPar(replay.moves)) {
      window.setTimeout(() => soundCue("flood.nearPar"), FLOOD_AFTER_WHOOSH_MS);
    }
    if (after.outOfMoves) {
      window.setTimeout(() => soundCue("flood.outOfMoves"), FLOOD_AFTER_WHOOSH_MS);
      submitted.current = true;
      onSubmit(encodeFloodMoves(next));
    }
  };

  const paint = space ? floodPaintBox(cols, rows, space.w, space.h) : null;
  const joined = !replay.fronts || replay.fronts.joined;
  const corners = !replay.fronts ? "first" : joined ? "joined" : "letters";
  const art = paint ? { cols, w: paint.w, h: paint.h } : null;
  // The win: the last colour runs out from the last square it reached.
  const won = Boolean(replay.solved && before && art);
  const heart = ((): [number, number] => {
    if (!paint) return [0, 0];
    let far = 0;
    pour?.forEach((d, i) => {
      if (d > (pour[far] ?? -1)) far = i;
    });
    const plan = floodPlan(cols, rows, paint.w, paint.h);
    return [(far % cols) * plan.px + plan.tw / 2, Math.floor(far / cols) * plan.py + plan.th / 2];
  })();
  const countWords = `${replay.moves}${moveLimit !== null ? ` / ${moveLimit}` : ""}`;

  const row = (front: FloodFront) => (
    <div className="fld-row" data-front={rules ? front : undefined}>
      {joined ? null : (
        <span aria-hidden="true" className="fld-letter">
          {FRONT_LETTERS[front]}
        </span>
      )}
      {Array.from({ length: colours }, (_, colour) => {
        const why = refusalOf(front, colour);
        const held = rules ? why === "held" : replay.grid[0] === colour;
        const joins = touching && why === null && floodHeld(replay.fronts!, front === 0 ? 1 : 0) === colour;
        const where = !rules ? "" : joined ? ", joined" : `, ${FRONT_NAMES[front].toLowerCase()}`;
        return (
          <FloodPot
            key={colour}
            colour={colour}
            label={`${FLOOD_NAMES[colour]}${where}${held ? ", in use" : why ? ", locked" : joins ? ", join" : ""}`}
            state={held ? "held" : why ? "locked" : joins ? "join" : null}
            pressed={rules ? undefined : held}
            ownKey={front === 1 ? FRONT_TWO_KEYS[colour]!.toUpperCase() : undefined}
            onTap={() => tap(colour, front)}
          />
        );
      })}
    </div>
  );

  return (
    <div data-logic-stage="flood" data-look-a="flood" data-square={rows <= SQUARE_ROWS ? "" : undefined} data-stage-column="2" className="fld-stage relative flex min-h-0 w-full flex-1 flex-col" style={end?.style}>
      <PlayCount>
        <span data-move-limit={moveLimit ?? undefined}>{countWords}</span>
        {data.par ? <span data-flood-par="">Par {data.par}</span> : null}
      </PlayCount>
      {joined ? null : row(0)}
      <div ref={arenaRef} data-game-arena="logic" className="fld-arena min-h-0 w-full flex-1">
        {art && paint ? (
          <div
            ref={trayRef}
            className="fld-tray"
            role="img"
            aria-label={`${gameDisplayName("flood")} board, ${replay.solved ? floodPlayable(replay.grid) : replay.region} of ${floodPlayable(data.grid)} squares flooded`}
          >
            {won ? <FloodArt {...art} grid={before!.grid} owner={before!.fronts?.owner ?? before!.pool} corners={corners} /> : null}
            <div className={won ? "fld-spread" : undefined} style={{ "--hx": `${heart[0]}px`, "--hy": `${heart[1]}px`, "--far": `${Math.hypot(paint.w, paint.h) * 1.3}px` } as CSSProperties}>
              <FloodArt
                {...art}
                grid={replay.grid}
                owner={replay.fronts?.owner ?? replay.pool}
                fresh={won ? null : pour}
                freshKey={moves.length}
                corners={won ? undefined : corners}
                contact={touching ? floodContact(replay.fronts!, cols) : undefined}
              />
            </div>
            {end?.win ? <FloodWin w={paint.w} h={paint.h} heart={heart} /> : null}
            {end && !end.win ? <FloodLoss w={paint.w} h={paint.h} cols={cols} grid={replay.grid} held={replay.pool} /> : null}
          </div>
        ) : null}
      </div>
      <div data-game-controls="colours" className="fld-dock">
        {row(joined ? 0 : 1)}
      </div>
      {end && !end.win ? <span aria-hidden="true" className="fld-dim la-fin" /> : null}
      <span aria-hidden="true" className="logic-calm-glow" />
    </div>
  );
}

/** A 10-wide board (Easy, and every board from floodWideRev 1) plays on the redesign; today's 14-wide boards as before. */
function Stage(props: PuzzleStageProps) {
  const wide = props.puzzle.type === "flood" && floodColsOf(props.puzzle) === FLOOD_WIDE_COLS;
  return wide ? <WideStage {...props} /> : <LegacyStage {...props} />;
}

/**
 * The colours of the moves the replay counted, in order (display only; the same walk as replayFlood: an undo (-1)
 * takes the board back but a counted move stays counted, a tap that changes nothing is not a move).
 */
function countedMoves(start: number[], moves: number[], limit: number | null, cols = FLOOD_SIZE, colours = FLOOD_COLOURS): number[] {
  const history = [[...start]];
  const out: number[] = [];
  for (const colour of moves) {
    if (limit !== null && out.length >= limit) break;
    if (colour === -1) { if (history.length > 1) history.pop(); continue; }
    const grid = history[history.length - 1]!;
    if (floodSolved(grid)) break;
    const next = floodApply(grid, colour, cols, colours);
    if (next === grid) continue;
    history.push(next);
    out.push(colour);
  }
  return out;
}

/**
 * Reveal (3 Nov 2026; Logic overhaul 1, 15 Nov 2026): the board at full width, the numbers behind the score (moves,
 * par, the share flooded), and your moves against the par route as two strips of colour swatches, your moves past par
 * marked.
 */
/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "flood") return null;
  if (usesFloodAgreed(puzzle)) {
    const r = floodFrontsPlayed(puzzle, decodeFloodFronts(answer));
    return { text: `${r.solved ? 100 : Math.min(99, Math.round((100 * r.held) / Math.max(1, r.playable)))}% flooded` };
  }
  // The reveal's "Flooded" share (100 % only on a finished board).
  const colours = floodColoursOf(puzzle);
  const replay = replayFlood(puzzle.grid, decodeFloodMoves(answer, colours), floodColsOf(puzzle), floodMoveLimit(puzzle), colours);
  const playable = floodPlayable(puzzle.grid);
  const share = replay.solved ? 100 : playable > 0 ? Math.min(99, Math.round((100 * replay.region) / playable)) : 0;
  return { text: `${share}% flooded` };
}

/** The most rows the answer's board draws with square squares. */
const FLOOD_STILL_ROWS = 14;

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "flood") return null;
  const moveLimit = floodMoveLimit(puzzle);
  const cols = floodColsOf(puzzle);
  const colours = floodColoursOf(puzzle);
  const fronts = usesFloodAgreed(puzzle);
  const decoded = fronts ? decodeFloodFronts(myAnswer ?? "") : decodeFloodMoves(myAnswer ?? "", colours);
  const played = fronts ? floodFrontsPlayed(puzzle, decoded) : null;
  const replay = viewOf(puzzle, decoded);
  const made = played ? played.gains.map((g) => decoded[g.at]!) : countedMoves(puzzle.grid, decoded, moveLimit, cols, colours);
  /** The step the fronts joined on, so later swatches carry no front's letter. */
  const joinOf = (moves: readonly number[]) => (fronts ? moves.findIndex((_, i) => floodFrontsPlayed(puzzle, moves.slice(0, i + 1)).board.joined) : -1);
  const nameOf = (m: number) => `${FLOOD_NAMES[m % FLOOD_FRONT_STEP] ?? ""}${fronts ? ` ${FRONT_NAMES[m >= FLOOD_FRONT_STEP ? 1 : 0].toLowerCase()}` : ""}`;
  const par = puzzle.par;
  const route = puzzle.solution ?? [];
  const rows = puzzle.grid.length / cols;
  /** Expert's 24 rows: drawn with wide squares as the live board is, at about their size on the phone (its letters read). */
  const wide = rows > FLOOD_STILL_ROWS ? 1.9 : 1;
  const tone = par > 0 && replay.solved ? (replay.moves <= par ? "gold" : undefined) : undefined;
  const flooded = Math.round((100 * replay.region) / floodPlayable(puzzle.grid));
  // Mark the first difference from this route. Other routes can also reach par.
  const fork = route.findIndex((move, i) => made[i] !== move);
  const swatches = (list: readonly number[], over: number, joinAt = joinOf(list)) =>
    list.map((move, i) => ({ move, colour: move % FLOOD_FRONT_STEP, i })).map(({ move, colour, i }) => (
      <i
        key={i}
        className="flood-reveal-swatch"
        data-over-par={over > 0 && i >= over ? "" : undefined}
        aria-label={FLOOD_NAMES[colour] ?? ""}
        style={{ backgroundColor: fillOf(colour), outline: i === fork && !(replay.solved && made.length <= par) ? "2px solid var(--jz-gold)" : undefined }}
      >
        {fronts && (joinAt < 0 || i <= joinAt) ? <span className="block text-center text-xs font-bold not-italic leading-none text-foreground">{FRONT_LETTERS[move >= FLOOD_FRONT_STEP ? 1 : 0]}</span> : null}
      </i>
    ));

  return (
    <div className="logic-reveal" style={isFloodWide(puzzle) ? { rowGap: 4 } : undefined} data-flood-paint={cols === FLOOD_WIDE_COLS ? "" : undefined}>
      {/* A bounded holder keeps the reveal fitter from enlarging a tall board over the move totals. */}
      <div className="logic-reveal-board flex flex-col items-center gap-3" style={isFloodWide(puzzle) ? { overflow: "clip" } : undefined}>
        <div
          className="logic-square-bare logic-flood-frame logic-flood-reveal-board"
          data-flood-reveal-board=""
          data-flood-tall={puzzle.grid.length !== cols * cols ? "" : undefined}
          style={puzzle.grid.length !== cols * cols ? ({ "--flood-aspect": (cols * wide) / rows } as CSSProperties) : undefined}
        >
          {cols === FLOOD_WIDE_COLS ? (
            <FloodStill grid={replay.grid} cols={cols} cell={wide > 1 ? 11 : rows > cols ? 20 : 27} wide={wide} square owner={replay.fronts?.owner ?? replay.pool} corners={replay.fronts ? (replay.fronts.joined ? "joined" : "letters") : "first"}>
              {/* The squares themselves, over the drawing (display only). */}
              <div className="logic-flood fld-squares" data-flood-tall={puzzle.grid.length !== cols * cols ? "" : undefined} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-label={`${gameDisplayName("flood")} board`}>
                {replay.grid.map((_, i) => (
                  <span key={i} className="flood-tile" />
                ))}
              </div>
            </FloodStill>
          ) : (
            <Board grid={replay.grid} size={cols} fluid />
          )}
        </div>
      </div>
      <RevealFacts
        items={[
          { label: moveLimit !== null ? `Moves of ${moveLimit}` : "Moves", value: <span data-flood-moves="">{replay.moves}</span>, tone },
          par > 0 && { label: "Par", value: <span data-flood-par="">{par}</span> },
          { label: "Flooded", value: `${flooded}%`, tone: replay.solved ? "good" : undefined },
        ]}
      />
      {made.length ? (
        <div className="logic-move-strip" data-flood-reveal="">
          <span className="logic-move-strip-title">Your moves</span>
          <div className="flood-reveal-strip" aria-label={`Moves made: ${made.map(nameOf).join(", ")}`}>{swatches(made, par)}</div>
        </div>
      ) : null}
      {/* Beaten at par there is nothing to compare, so the board takes the room (30 Dec 2026). */}
      {route.length && !(replay.solved && made.length <= par) ? (
        <div className="logic-move-strip" data-flood-route="">
          <span className="logic-move-strip-title">Par route</span>
          <div className="flood-reveal-strip" aria-label={`Par route: ${route.map(nameOf).join(", ")}`}>{swatches(route, 0)}</div>
        </div>
      ) : null}
    </div>
  );
}

/** The verdict's outcome; a loss with the moves spent is by its moves, whoever sent it. */
function floodOutcome(end: PuzzleRoundEnd): RoundOutcome | null {
  const seen = verdictOutcome(end);
  if (!seen || seen.result === "win" || end.puzzle.type !== "flood") return seen;
  const p = end.puzzle;
  const played = viewOf(p, usesFloodAgreed(p) ? decodeFloodFronts(end.answer) : decodeFloodMoves(end.answer, floodColoursOf(p)));
  return { result: "loss", cause: played.outOfMoves ? "moves" : "clock" };
}

/** The grid and par are public; one par-length route stays in the secrets row. */
export const colourFloodPuzzle: PuzzleDefinition = {
  key: "flood",
  name: gameDisplayName("flood"),
  category: "logic",
  timeLimitMs: FLOOD_TIME_MS,
  revealMs: 5_000,
  generate: () => ({ type: "flood", grid: [], par: 0 }) satisfies FloodPuzzleData,
  check: () => false,
  revealHeading: "The board",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3_800, loss: 3_800 }, Box: FloodPool, line: floodLine, outcome: floodOutcome }),
};

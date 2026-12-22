import { flushSync } from "react-dom";
import { useLogicDeadline } from "./useLogicDeadline";
import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { solvedMovesText } from "@/lib/duel/scoring";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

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
import { useFrameProgress } from "@/components/puzzles/batchP/LiveSummary";
import { HudPills } from "@/components/puzzles/HudPills";
import "@/polish-layout/polish-nov3-logic.css";
import { wrongMoveFlash } from "@/lib/fx/gameToolkit";
import { RevealFacts } from "./logicReveal";
import { gameFx } from "@/lib/fx/kit";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { dealsAgreed } from "@/lib/duel/agreed/deals";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import { FLOOD_WIDE_COLS, floodWideDealt, isFloodWide } from "@/lib/duel/floodWide";
import "@/polish-logic/flood-redesign.css";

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
      <div data-flood-look="" className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          {[[], [1, 12]].map((moves, i) => {
            const v = viewOf(p, moves);
            return (
              <div key={i} className="fw-tray">
                <PaintBoard grid={v.grid} cols={4} cell={24} pool={v.pool} pour={null} pourKey={0} fronts={{ owner: v.fronts!.owner, contact: [] }} />
              </div>
            );
          })}
        </div>
        <p className="text-center text-xs text-muted-foreground">One tap on each front: both corners spread toward each other.</p>
      </div>
    );
  }
  if (floodWideDealt()) {
    const after = replayFlood(EXAMPLE_GRID, [1, 3], 4).grid;
    return (
      <div data-flood-look="" className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          {[EXAMPLE_GRID, after].map((grid, i) => (
            <div key={i} className="fw-tray">
              <PaintBoard grid={grid} cols={4} cell={24} pool={poolOf(grid, 4)} pour={null} pourKey={0} />
            </div>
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

/* ===================================================================== the 10-wide boards (the Logic redesign) */

/** The paint drop's id prefix is unique per mount (SVG gradient ids are document-wide). */
let dropSeq = 0;

/** The board's own finishes (the redesign, 14 Dec 2026): how long each runs before the shared tally and the reveal. */
export const FLOOD_WIN_MS = 1_500;
export const FLOOD_LOSS_MS = 1_100;
/** Cell size for the larger, pannable fallback. The full view may use shorter rows. */
export const FLOOD_MIN_CELL = 34;
const FLOOD_MAX_CELL = 44;
const FULL_BOARD_MIN_ROW = 20;
/** The tray's padding and the rail beside a window (px). */
const TRAY_PAD = 4;
const RAIL_W = 12;
/** A pour's paint reaches a square this many ms after the square before it (by distance from the old pool). */
const POUR_STEP_MS = 45;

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

/**
 * The board's geometry in the space the frame leaves it: square size, and how many rows show. A board whose rows fit at
 * 20 px or more shows whole (as large as fits, up to 44 px); otherwise it is a window onto the board with a rail.
 */
export function floodWideBox(cols: number, rows: number, width: number, height: number): { cell: number; vis: number; windowed: boolean } {
  const fit = Math.min(FLOOD_MAX_CELL, Math.floor((width - 2 * TRAY_PAD) / cols));
  const byHeight = Math.floor((height - 2 * TRAY_PAD) / rows);
  if (Math.min(fit, byHeight) >= FULL_BOARD_MIN_ROW) return { cell: Math.min(fit, byHeight), vis: rows, windowed: false };
  const cell = Math.max(FLOOD_MIN_CELL, Math.min(FLOOD_MAX_CELL, Math.floor((width - 2 * TRAY_PAD - RAIL_W) / cols)));
  const vis = Math.max(4, Math.min(rows, Math.floor((height - 2 * TRAY_PAD) / cell)));
  return { cell, vis, windowed: vis < rows };
}

/** The window's top row: it follows the pool's lowest row, keeping about two thirds of the window below it. */
export function floodWindowTop(pool: Uint8Array, cols: number, rows: number, vis: number): number {
  if (vis >= rows) return 0;
  let low = 0;
  for (let c = 0; c < pool.length; c++) if (pool[c]) low = Math.max(low, Math.floor(c / cols));
  return Math.max(0, Math.min(rows - vis, low - Math.floor(vis * 0.35)));
}

/** One square of paint as an SVG path: joined to its same-paint neighbours, rounded where its patch turns. */
function pillPath(px: number, py: number, c: number, up: boolean, dn: boolean, lf: boolean, rt: boolean): string {
  const gp = c * 0.07;
  const pr = c * 0.3;
  const x0 = px + (lf ? -0.5 : gp), y0 = py + (up ? -0.5 : gp), x1 = px + c + (rt ? 0.5 : -gp), y1 = py + c + (dn ? 0.5 : -gp);
  const tl = !up && !lf ? pr : 0, tr = !up && !rt ? pr : 0, br = !dn && !rt ? pr : 0, bl = !dn && !lf ? pr : 0;
  const f = (n: number) => Math.round(n * 10) / 10;
  return (
    `M${f(x0 + tl)} ${f(y0)}H${f(x1 - tr)}${tr ? `A${f(tr)} ${f(tr)} 0 0 1 ${f(x1)} ${f(y0 + tr)}` : ""}` +
    `V${f(y1 - br)}${br ? `A${f(br)} ${f(br)} 0 0 1 ${f(x1 - br)} ${f(y1)}` : ""}` +
    `H${f(x0 + bl)}${bl ? `A${f(bl)} ${f(bl)} 0 0 1 ${f(x0)} ${f(y1 - bl)}` : ""}` +
    `V${f(y0 + tl)}${tl ? `A${f(tl)} ${f(tl)} 0 0 1 ${f(x0 + tl)} ${f(y0)}` : ""}Z`
  );
}

/**
 * The liquid paint board (the gallery's round 2): glossy pills joined into patches, the pool's white rim, the last
 * pour running in, stones, and the board's own win (a wave of the last colour) and loss (the dry pools drain).
 * Display only: every number it draws comes from the replay.
 */
function PaintBoard({
  grid,
  cols,
  cell: c,
  pool,
  pour,
  pourKey,
  fronts,
}: {
  grid: readonly number[];
  cols: number;
  cell: number;
  pool: Uint8Array;
  /** Steps from the old pool to each square the last move took in (-1 elsewhere), or null. */
  pour: Int16Array | null;
  pourKey: number;
  /** floodRev 4: which front holds each square and the squares along their shared edge. */
  fronts?: { owner: Uint8Array; contact: readonly number[] } | undefined;
}) {
  const rows = grid.length / cols;
  const W = cols * c;
  const H = rows * c;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= cols || y >= rows ? -2 : grid[y * cols + x]!);
  const inPool = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && pool[y * cols + x] === 1;
  /** Two squares held by different fronts. */
  const between = (x: number, y: number, xx: number, yy: number) => {
    if (!fronts || !inPool(x, y) || !inPool(xx, yy)) return false;
    return fronts.owner[y * cols + x] !== fronts.owner[yy * cols + xx];
  };
  const cells: React.ReactNode[] = [];
  const shine: React.ReactNode[] = [];
  const flows: React.ReactNode[] = [];
  const rim: string[] = [];
  const dry: string[] = [];
  const cracks: string[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const col = grid[i]!;
      const px = x * c;
      const py = y * c;
      if (col === FLOOD_BLOCKED) {
        cells.push(
          <g key={`s${i}`} data-flood-blocked="">
            <rect className="fw-stone" x={px + 2} y={py + 2} width={c - 4} height={c - 4} rx={7} />
            <rect className="fw-stone-dark" x={px + 2} y={py + c * 0.62} width={c - 4} height={c * 0.36} rx={6} />
            <path className="fw-stone-lit" d={`M${px + 4} ${py + c * 0.45}Q${px + c / 2} ${py + 3} ${px + c - 4} ${py + c * 0.4}`} />
          </g>,
        );
        continue;
      }
      const mine = inPool(x, y);
      const same = (xx: number, yy: number) => at(xx, yy) === col && inPool(xx, yy) === mine && !between(x, y, xx, yy);
      const up = same(x, y - 1), dn = same(x, y + 1), lf = same(x - 1, y), rt = same(x + 1, y);
      const k = col % 6;
      const fresh = pour && pour[i]! > 0;
      const wave = x + y;
      cells.push(
        <path
          key={fresh ? `p${i}-${pourKey}` : `p${i}`}
          className={`fw-cell fw-c${k}`}
          data-fresh={fresh ? "" : undefined}
          data-dry={!mine ? "" : undefined}
          style={{ "--fd": fresh ? (pour![i]! - 1) * POUR_STEP_MS : 0, "--wd": wave * 22 } as CSSProperties}
          d={pillPath(px, py, c, up, dn, lf, rt)}
        />,
      );
      // Wet paint: a bright lip along a patch's top, a deep shade along its foot, a glint at its top-left corner.
      const ins = (open: boolean) => (open ? c * 0.2 : 0);
      const gp = c * 0.07;
      if (!up)
        shine.push(<rect key={`u${i}`} className={`fw-lip fw-h${k}`} data-dry-shine={!mine ? "" : undefined} x={px + ins(!lf)} y={py + gp + 2} width={c - ins(!lf) - ins(!rt)} height={c * 0.17} rx={c * 0.085} />);
      if (!dn)
        shine.push(<rect key={`d${i}`} className={`fw-foot fw-l${k}`} data-dry-shine={!mine ? "" : undefined} x={px + ins(!lf)} y={py + c - gp - c * 0.15 - 1} width={c - ins(!lf) - ins(!rt)} height={c * 0.15} rx={c * 0.075} />);
      if (!up && !lf)
        shine.push(<ellipse key={`g${i}`} className="fw-glint" data-dry-shine={!mine ? "" : undefined} cx={px + c * 0.34} cy={py + c * 0.36} rx={c * 0.1} ry={c * 0.06} transform={`rotate(-35 ${px + c * 0.34} ${py + c * 0.36})`} />);
      if (!mine) {
        cracks.push(`M${px + c * 0.3} ${py + c * 0.28}l${c * 0.14} ${c * 0.16}l${-c * 0.06} ${c * 0.12}l${c * 0.16} ${c * 0.18}`);
        const out = (xx: number, yy: number) => at(xx, yy) === -2 || at(xx, yy) === FLOOD_BLOCKED || inPool(xx, yy);
        if (out(x, y - 1)) dry.push(`M${px} ${py}h${c}`);
        if (out(x, y + 1)) dry.push(`M${px} ${py + c}h${c}`);
        if (out(x - 1, y)) dry.push(`M${px} ${py}v${c}`);
        if (out(x + 1, y)) dry.push(`M${px + c} ${py}v${c}`);
      } else {
        if (!inPool(x, y - 1) || between(x, y, x, y - 1)) rim.push(`M${px} ${py}h${c}`);
        if (!inPool(x, y + 1) || between(x, y, x, y + 1)) rim.push(`M${px} ${py + c}h${c}`);
        if (!inPool(x - 1, y) || between(x, y, x - 1, y)) rim.push(`M${px} ${py}v${c}`);
        if (!inPool(x + 1, y) || between(x, y, x + 1, y)) rim.push(`M${px + c} ${py}v${c}`);
      }
      // The pour: paint flowing in from the old pool to a square it took (one neck, from its nearest older neighbour).
      if (fresh) {
        for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]] as const) {
          const ax = x + dx, ay = y + dy;
          if (ax < 0 || ay < 0 || ax >= cols || ay >= rows) continue;
          const d = pour![ay * cols + ax]!;
          if (d < 0 || d !== pour![i]! - 1) continue;
          const sx = px + c / 2 + dx * c * 0.5, sy = py + c / 2 + dy * c * 0.5;
          flows.push(
            <path
              key={`f${i}-${pourKey}`}
              className={`fw-flow fw-h${k}`}
              data-fresh=""
              pathLength={1}
              strokeDasharray="1"
              style={{ "--fd": (pour![i]! - 1) * POUR_STEP_MS, strokeWidth: c * 0.14 } as CSSProperties}
              d={`M${sx} ${sy}L${px + c / 2 - dx * c * 0.05} ${py + c / 2 - dy * c * 0.05}`}
            />,
          );
          break;
        }
      }
    }
  }
  return (
    <svg className="fw-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {cells}
      {shine}
      {flows}
      <path className="fw-crack" d={cracks.join("")} />
      <path className="fw-rimline" d={rim.join("")} />
      <path className="fw-dryline" d={dry.join("")} />
      <circle className="fw-start" cx={c * 0.5} cy={c * 0.5} r={c * 0.16} />
      {fronts ? <circle className="fw-start" cx={W - c * 0.5} cy={H - c * 0.5} r={c * 0.16} /> : null}
      {/* Expert's join marker: a dot on every square along the shared edge until the fronts join. */}
      {fronts?.contact.map((i) => (
        <circle key={`j${i}`} data-flood-join="" className="fw-start" cx={((i % cols) + 0.5) * c} cy={(Math.floor(i / cols) + 0.5) * c} r={c * 0.24} />
      ))}
    </svg>
  );
}

/** Today's glossy paint pot: a wet ball of paint with a highlight (the mockup's pot; the colour you're on sits back). */
function PaintDrop({ colour, uid }: { colour: number; uid: string }) {
  const k = colour % 6;
  const id = `${uid}-${k}`;
  return (
    <svg viewBox="0 0 34 34" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="38%" cy="32%" r="70%">
          <stop offset="0" style={{ stopColor: `var(--fw-hi-${k})` }} />
          <stop offset="0.45" style={{ stopColor: `var(--fw-base-${k})` }} />
          <stop offset="1" style={{ stopColor: `var(--fw-lo-${k})` }} />
        </radialGradient>
      </defs>
      <ellipse className="fw-drop-shadow" cx="17" cy="30" rx="11" ry="3" />
      <circle cx="17" cy="16" r="13" fill={`url(#${id})`} />
      <ellipse className="fw-pot-glint" cx="12.5" cy="10.5" rx="5" ry="3" transform="rotate(-30 12.5 10.5)" />
    </svg>
  );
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

/** The fronts in words and as arrows, top-left then bottom-right (floodRev 4). */
const FRONT_NAMES = ["Top left", "Bottom right"] as const;
const FRONT_ARROWS = ["↖", "↘"] as const;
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
 * The live round on a 10-wide board (the Logic redesign, 14 Dec 2026): the liquid paint board, sized in the space the
 * frame leaves it (whole board down to 20 px rows, then a window with a rail), the paint drops, the frame's
 * one counter with moves, limit and par and the board's own win and loss.
 */
function WideStage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey = "flood" }: PuzzleStageProps) {
  const data = puzzle.type === "flood" ? puzzle : null;
  const [moves, setMoves] = useStageState<number[]>(stateKey, "floodMoves", () => []);
  const submitted = useRef(false);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null);
  /** A pan the player dragged the window to (rows), until their next move. */
  const [pan, setPan] = useState<number | null>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);
  const [uid] = useState(() => `fw-drop-${++dropSeq}`);

  const moveLimit = data ? floodMoveLimit(data) : null;
  const cols = floodColsOf(data);
  const colours = floodColoursOf(data);
  const grid = data?.grid ?? [];
  const rows = Math.max(1, Math.round(grid.length / cols));
  const replay = useMemo(() => (data ? viewOf(data, moves) : null), [data, moves]);
  useSolveFx("flood", Boolean(replay?.solved && moves.length));
  const pool = useMemo(() => replay?.pool ?? new Uint8Array(0), [replay]);
  // The last move's pour: steps from the pool before it to each square it took.
  const pour = useMemo(() => {
    if (!data || !moves.length) return null;
    const before = viewOf(data, moves.slice(0, -1)).pool;
    const dist = pourDistance(before, pool, cols);
    return dist.some((d) => d > 0) ? dist : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, moves.length, pool]);

  const inFrame = useLogicCounter(`Moves ${replay?.moves ?? 0}${moveLimit === null ? "" : `/${moveLimit}`}${data?.par ? ` | Par ${data.par}` : ""}`);

  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      setPan(null);
      soundCue("flood.pourWave");
      // Particles off the word as it lands (the kit's payoff burst; a fade under reduced motion).
      window.setTimeout(() => gameFx("win", bannerRef.current, { silent: true }), reduced ? 0 : 600);
      return reduced ? BOARD_FINISH_REDUCED_MS : FLOOD_WIN_MS;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      soundCue("flood.paintDrain");
      return reduced ? BOARD_FINISH_REDUCED_MS : FLOOD_LOSS_MS;
    },
  });

  // The space the frame leaves the board: the stage column's top to 12 px above the controls (as Loopline measures it).
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return;
    const column = arena.parentElement;
    const controls = column?.querySelector<HTMLElement>(":scope > [data-game-controls]") ?? null;
    const measure = () => {
      const w = arena.clientWidth;
      let h = arena.clientHeight;
      if (column) {
        const ccs = getComputedStyle(column);
        const gap = Math.max(parseFloat(ccs.rowGap) || 0, 12);
        const c = column.getBoundingClientRect();
        const top = c.top + (parseFloat(ccs.paddingTop) || 0);
        const foot = controls ? controls.getBoundingClientRect().top - gap : c.bottom - (parseFloat(ccs.paddingBottom) || 0);
        if (foot - top > 0) h = foot - top;
      }
      if (w <= 0 || h <= 0) return;
      setSpace((s) => (s && s.w === w && s.h === Math.floor(h) ? s : { w, h: Math.floor(h) }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // Late safe-area changes can resize the arena between layout and paint.
    // Commit the matching grid in that same paint, before the old height can show.
    const ro = new ResizeObserver(inFrame ? () => flushSync(measure) : measure);
    ro.observe(arena);
    if (column) ro.observe(column);
    if (controls) ro.observe(controls);
    return () => ro.disconnect();
  }, [inFrame]);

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
  // Desktop keys: 1–6 tap the paint drop in that place, left to right; Q–Y the second front's (floodRev 4).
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

  const potOf = (colour: number, front: FloodFront = 0) => document.querySelector(`[data-game-stage] [data-flood-look] ${rules ? `[data-front="${front}"] ` : ""}[data-pot="${colour}"]`);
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
      // The drop already in use (or locked): it shakes, so a tap that changes nothing still answers.
      gameFx("wrong", potOf(colour, front), { silent: true });
      soundCue("flood.reject");
      return;
    }
    const next = [...prior, floodMoveOf(front, colour)];
    deadline.update(next);
    setPan(null);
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
      gameFx("combo", trayRef.current, { count: Math.min(8, Math.floor(taken / 10)), silent: true });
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

  const box = space ? floodWideBox(cols, rows, space.w, space.h) : null;
  const c = box?.cell ?? FLOOD_MIN_CELL;
  // Only pots are touch targets. Let paint fill the available width even when rows are short.
  const paintW = space && box && !box.windowed ? Math.min(space.w - TRAY_PAD * 2, cols * c * 1.59) : cols * c;
  const paintH = space && box && !box.windowed ? Math.min(space.h - TRAY_PAD * 2, rows * c * 1.50) : rows * c;
  const vis = box?.vis ?? rows;
  const windowed = Boolean(box?.windowed);
  const auto = finish === "win" ? Math.max(0, rows - vis) : rules && replay.fronts && !replay.fronts.joined && (moves.at(-1) ?? 0) >= FLOOD_FRONT_STEP
    ? rows - vis - floodWindowTop(replay.fronts.owner.map((o) => (o === 2 ? 1 : 0)).reverse(), cols, rows, vis)
    : floodWindowTop(rules && replay.fronts && !replay.fronts.joined ? replay.fronts.owner.map((o) => (o === 1 ? 1 : 0)) : pool, cols, rows, vis);
  const top = windowed ? Math.max(0, Math.min(rows - vis, pan ?? auto)) : 0;
  const out = replay.outOfMoves;

  // Dragging the window (where it is one): any row of the board can be looked at; the next move follows the flood again.
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!windowed) return;
    drag.current = { y: e.clientY, top };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const rowsMoved = Math.round((drag.current.y - e.clientY) / c);
    setPan(Math.max(0, Math.min(rows - vis, drag.current.top + rowsMoved)));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <div data-logic-stage="flood" data-flood-look="" data-stage-column="2" className="relative flex min-h-0 w-full flex-1 flex-col items-center gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      {/* Register the arena for centring only after the layout effect has measured
          the dock. The provisional 34px grid otherwise reserves a figure slot. */}
      <div ref={arenaRef} data-game-arena={inFrame && !space ? undefined : "logic"} className="-mx-2 flex min-h-0 flex-1 items-center justify-center" style={{ width: "calc(100% + 16px)", maxWidth: "none" }}>
        <div
          className="fw-board"
          data-fw-finish={finish ?? undefined}
          data-fw-window={windowed ? "" : undefined}
          aria-label={`${gameDisplayName("flood")} board, ${replay.solved ? floodPlayable(replay.grid) : replay.region} of ${floodPlayable(data.grid)} squares flooded`}
          role="img"
        >
          <div
            ref={trayRef}
            className="fw-tray"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{ touchAction: windowed ? "none" : undefined }}
          >
            <div className="fw-clip" style={{ width: paintW, height: windowed ? vis * c : paintH }}>
              {/* Animate window panning only. A measured fit must not tween from the provisional scale. */}
              <div className="fw-pan" style={{ transitionProperty: inFrame && !windowed ? "none" : undefined, width: cols * c, transformOrigin: "top left", transform: windowed ? `translateY(${-top * c}px)` : `scale(${paintW / (cols * c)}, ${paintH / (rows * c)})` }}>
                <PaintBoard grid={replay.grid} cols={cols} cell={c} pool={pool} pour={pour} pourKey={moves.length} fronts={replay.fronts ? { owner: replay.fronts.owner, contact: touching ? floodContact(replay.fronts, cols) : [] } : undefined} />
              </div>
              {windowed && top + vis < rows ? <span aria-hidden="true" className="fw-fadeout" /> : null}
              {finish === "win" ? <span aria-hidden="true" className="fw-sheen" /> : null}
            </div>
            {finish ? (
              <div ref={bannerRef} className="fw-banner" data-kind={finish}>
                {finish === "win" ? "Flooded" : "Paint ran dry"}
              </div>
            ) : null}
          </div>
          {windowed ? (
            <div className="fw-rail" aria-hidden="true" data-flood-rail="">
              <i className="fw-thumb" style={{ top: `${(100 * top) / rows}%`, height: `${(100 * vis) / rows}%` }} />
            </div>
          ) : null}
        </div>
      </div>
      <div data-game-controls="colours" className="fw-dock flood-colours shrink-0">
        {inFrame ? null : (
          <div className="fw-moves" data-testid="flood-moves" data-move-limit={moveLimit ?? undefined} data-out={out ? "" : undefined}>
            <span className="fw-moves-label">Moves</span>
            <span className="fw-moves-value">
              {replay.moves}
              {moveLimit !== null ? <span className="fw-moves-of"> / {moveLimit}</span> : null}
            </span>
            {data.par ? <span className="fw-moves-par" data-flood-par="">par {data.par}</span> : null}
          </div>
        )}
        {rules && replay.fronts ? (
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {(replay.fronts.joined ? ([0] as const) : ([0, 1] as const)).map((front) => (
              <div key={front} data-front={front}>
                <p className="mb-1 text-xs font-semibold leading-none text-foreground">
                  {replay.fronts!.joined ? "Joined" : `${FRONT_ARROWS[front]} ${FRONT_NAMES[front]}`}
                </p>
                <div className="fw-pots">
                  {Array.from({ length: colours }, (_, colour) => {
                    const why = refusalOf(front, colour);
                    const joins = touching && why === null && floodHeld(replay.fronts!, front === 0 ? 1 : 0) === colour;
                    return (
                      <button
                        key={colour}
                        type="button"
                        aria-label={`${FLOOD_NAMES[colour]}, ${replay.fronts!.joined ? "joined" : FRONT_NAMES[front].toLowerCase()}${why === "held" ? ", in use" : why ? ", locked" : joins ? ", join" : ""}`}
                        aria-disabled={why !== null}
                        data-pot={colour}
                        data-own-key={front === 1 ? FRONT_TWO_KEYS[colour]!.toUpperCase() : undefined}
                        data-current={why === "held" ? "" : undefined}
                        data-locked={why === "locked" ? "" : undefined}
                        data-join={joins ? "" : undefined}
                        onPointerDown={() => tap(colour, front)}
                        className="fw-pot relative"
                      >
                        <span className={why === "locked" ? "opacity-30" : undefined}>
                          <PaintDrop colour={colour} uid={`${uid}-${front}`} />
                        </span>
                        {why === "locked" || joins ? <span className="absolute inset-x-0 bottom-0 text-center text-[11px] font-bold leading-tight text-foreground">{joins ? "Join" : "Locked"}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
        <div className="fw-pots">
          {Array.from({ length: colours }, (_, colour) => (
            <button
              key={colour}
              type="button"
              data-pot={colour}
              aria-label={FLOOD_NAMES[colour]}
              aria-pressed={replay.grid[0] === colour}
              data-current={replay.grid[0] === colour ? "" : undefined}
              onPointerDown={() => tap(colour)}
              className="fw-pot"
            >
              <PaintDrop colour={colour} uid={uid} />
            </button>
          ))}
        </div>
        )}
      </div>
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
  /** The step the fronts joined on, so later swatches carry no front's arrow. */
  const joinOf = (moves: readonly number[]) => (fronts ? moves.findIndex((_, i) => floodFrontsPlayed(puzzle, moves.slice(0, i + 1)).board.joined) : -1);
  const nameOf = (m: number) => `${FLOOD_NAMES[m % FLOOD_FRONT_STEP] ?? ""}${fronts ? ` ${FRONT_NAMES[m >= FLOOD_FRONT_STEP ? 1 : 0].toLowerCase()}` : ""}`;
  const par = puzzle.par;
  const route = puzzle.solution ?? [];
  const tone = par > 0 && replay.solved ? (replay.moves <= par ? "gold" : undefined) : undefined;
  const flooded = Math.round((100 * replay.region) / floodPlayable(puzzle.grid));
  const swatches = (list: readonly number[], over: number, joinAt = joinOf(list)) =>
    list.map((move, i) => ({ move, colour: move % FLOOD_FRONT_STEP, i })).map(({ move, colour, i }) => (
      <i
        key={i}
        className="flood-reveal-swatch"
        data-over-par={over > 0 && i >= over ? "" : undefined}
        aria-label={FLOOD_NAMES[colour] ?? ""}
        style={{ backgroundColor: fillOf(colour) }}
      >
        {fronts && (joinAt < 0 || i <= joinAt) ? <span className="block text-center text-xs font-bold not-italic leading-none text-foreground">{FRONT_ARROWS[move >= FLOOD_FRONT_STEP ? 1 : 0]}</span> : null}
      </i>
    ));

  return (
    <div className="logic-reveal">
      {/* A bounded holder keeps the reveal fitter from enlarging a tall board over the move totals. */}
      <div className="logic-reveal-board flex flex-col items-center gap-3" style={isFloodWide(puzzle) ? { overflow: "clip" } : undefined}>
        <div
          className="logic-square-bare logic-flood-frame logic-flood-reveal-board"
          data-flood-reveal-board=""
          data-flood-tall={puzzle.grid.length !== cols * cols ? "" : undefined}
          style={puzzle.grid.length !== cols * cols ? ({ "--flood-aspect": cols / (puzzle.grid.length / cols) } as CSSProperties) : undefined}
        >
          <Board grid={replay.grid} size={cols} fluid {...(fronts ? { held: new Set([...replay.pool.keys()].filter((i) => replay.pool[i])) } : {})} />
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
      {route.length ? (
        <div className="logic-move-strip" data-flood-route="">
          <span className="logic-move-strip-title">Par route</span>
          <div className="flood-reveal-strip" aria-label={`Par route: ${route.map(nameOf).join(", ")}`}>{swatches(route, 0)}</div>
        </div>
      ) : null}
    </div>
  );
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
};

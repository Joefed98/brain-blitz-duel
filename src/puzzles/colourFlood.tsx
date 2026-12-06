import { gameDisplayName } from "@/lib/duel/gameNames";
import { solvedMovesText } from "@/lib/duel/scoring";
import { useEffect, useMemo, useRef, type CSSProperties } from "react";

import { decodeFloodMoves, encodeFloodMoves, FLOOD_BLOCKED, floodApply, floodColoursOf, floodColsOf, floodPlayable, floodSolved, regionCells, replayFlood } from "@/lib/duel/flood";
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
}: {
  grid: number[];
  size?: number;
  cell?: number;
  fluid?: boolean;
  /** Cells that just joined the region, keyed by move count so each move replays it. */
  ripple?: { cells: Set<number>; key: number } | undefined;
}) {
  const region = new Set(regionCells(grid, size));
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

const EXAMPLE_GRID = [0, 1, 1, 2, 0, 1, 3, 2, 3, 3, 1, 1, 2, 2, 1, 1];

/** Fixed intro example — a 4×4 board after two taps. */
function IntroExample() {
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

function Stage({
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

  useEffect(() => {
    onDraftAnswer?.(encodeFloodMoves(moves));
  }, [moves, onDraftAnswer]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (now < phaseStartedAt + (data.timeLimitMs ?? FLOOD_TIME_MS) - 400) return;
    submitted.current = true;
    onSubmit(encodeFloodMoves(moves));
  }, [now, phaseStartedAt, locked, data, moves, onSubmit]);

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
    if (locked || submitted.current || replay.solved || replay.outOfMoves) return;
    if (replay.grid[0] === colour) {
      // Batch P (display only): the pot already in use shakes, so a tap that changes nothing still answers.
      wrongMoveFlash(document.querySelector(`[data-game-stage] [aria-label="${FLOOD_NAMES[colour]}"]`));
      soundCue("flood.reject");
      return;
    }
    const next = [...moves, colour];
    setMoves(next);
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
  const decoded = decodeFloodMoves(myAnswer ?? "", colours);
  const replay = replayFlood(puzzle.grid, decoded, cols, moveLimit, colours);
  const made = countedMoves(puzzle.grid, decoded, moveLimit, cols, colours);
  const par = puzzle.par;
  const route = puzzle.solution ?? [];
  const tone = par > 0 && replay.solved ? (replay.moves <= par ? "gold" : undefined) : undefined;
  const flooded = Math.round((100 * replay.region) / floodPlayable(puzzle.grid));
  const swatches = (colours: readonly number[], over: number) =>
    colours.map((colour, i) => (
      <i
        key={i}
        className="flood-reveal-swatch"
        data-over-par={over > 0 && i >= over ? "" : undefined}
        aria-label={FLOOD_NAMES[colour] ?? ""}
        style={{ backgroundColor: fillOf(colour) }}
      />
    ));

  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board flex flex-col items-center gap-3">
        <div
          className="logic-square-bare logic-flood-frame logic-flood-reveal-board"
          data-flood-reveal-board=""
          data-flood-tall={puzzle.grid.length !== cols * cols ? "" : undefined}
          style={puzzle.grid.length !== cols * cols ? ({ "--flood-aspect": cols / (puzzle.grid.length / cols) } as CSSProperties) : undefined}
        >
          <Board grid={replay.grid} size={cols} fluid />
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
          <div className="flood-reveal-strip" aria-label={`Moves made: ${made.map((c) => FLOOD_NAMES[c] ?? "").join(", ")}`}>{swatches(made, par)}</div>
        </div>
      ) : null}
      {route.length ? (
        <div className="logic-move-strip" data-flood-route="">
          <span className="logic-move-strip-title">Par route</span>
          <div className="flood-reveal-strip" aria-label={`Par route: ${route.map((c) => FLOOD_NAMES[c] ?? "").join(", ")}`}>{swatches(route, 0)}</div>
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

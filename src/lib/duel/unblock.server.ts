/**
 * Server-only Unblock round building. Layouts come from the verified bank; the
 * minimum move count and its solution stay server-side until the reveal.
 */

import type { Db } from "@/lib/data/db.server";
import { markUnblockUsed, readLeastUsedUnblockRows } from "@/lib/data/practice.server";

import { NORMAL, type Level } from "@/lib/levels/levels";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { UnblockLevelSettings } from "@/lib/levels/pattern/unblock.levels";

import { pick, randomBelow } from "./random";
import { saltSeed, seededRng } from "./seededRng";
import { occupancy, parseLayout, serialiseLayout } from "./unblock";
import { UNBLOCK_BANK } from "./unblockBank.server";
import { UNBLOCK_LEVEL_BANK } from "./unblockLevelsBank.server";
import { UNBLOCK_TALL_BANK } from "./unblockTallBank.server";
import { UNBLOCK_JOINT_LEVELS, UNBLOCK_TALL_LEVELS, type UnblockJointLevel } from "@/lib/levels/pattern/unblock.levels";
import { UNBLOCK_JOINT_BANK } from "./unblockJointBank.server";
import { levelPaceLive } from "./levelPace";
import { unpackJoint } from "./unblockPack.server";
import { UNBLOCK_WIDE_BANK } from "./unblockWideBank.server";
import type { PuzzleData } from "./types";
import { UNBLOCK_COLS, UNBLOCK_TIME_MS, lotOf, type UnblockLotArg, type UnblockPuzzleData, type UnblockVehicle } from "./types";

export interface UnblockBankRow {
  layout: string;
  min_moves: number;
  solution: string;
}

/**
 * Builds a round from one bank entry. The layouts are solved ahead of time by
 * scripts/unblock-bank.ts — no solver ever runs while a room is live. With no
 * row (the bank could not be reached) the built-in verified list is used.
 */
export function generateUnblock(row?: UnblockBankRow | null, level?: Level, bankSeed?: number): UnblockPuzzleData {
  if (level && level !== NORMAL) {
    const leveled = generateUnblockLevel(level, bankSeed);
    if (leveled) return leveled;
  }
  const entry = row ? `${row.layout}|${row.min_moves}|${row.solution}` : pick(UNBLOCK_BANK);
  const [layout, min, solution] = entry.split("|");
  const vehicles = parseLayout(layout ?? "");
  const minMoves = Number.parseInt(min ?? "", 10);
  return {
    type: "unblock",
    vehicles,
    minMoves: Number.isFinite(minMoves) ? minMoves : 0,
    // The bank separates moves with ";"; the shared codec uses ",".
    solution: (solution ?? "").split(";").join(","),
  };
}

/**
 * A board at a level beyond Normal (the difficulty levels, 15 Nov 2026; src/lib/levels/pattern/unblock.levels.ts):
 * one entry of the level's proved bank (unblockLevelsBank.server.ts), picked by the deal's bank seed (rooms: the room
 * seed, so every player gets the same lot; practice a fresh one), or at random with none. Stamps the lot size when it
 * isn't 7 and the clock when it isn't 60 s. Null for a level with no bank (dealt as Normal).
 */
export function generateUnblockLevel(level: Level, bankSeed?: number): UnblockPuzzleData | null {
  const settings = gameLevelSettings<UnblockLevelSettings>("unblock", level);
  const bank = UNBLOCK_LEVEL_BANK[level as keyof typeof UNBLOCK_LEVEL_BANK];
  if (!settings || !bank?.length) return null;
  const entry = bankSeed === undefined ? pick(bank) : bank[seededRng(saltSeed(bankSeed, `unblock:${level}`)).below(bank.length)]!;
  const [layout, min, solution] = entry.split("|");
  const minMoves = Number.parseInt(min ?? "", 10);
  return {
    type: "unblock",
    vehicles: parseLayout(layout ?? ""),
    minMoves: Number.isFinite(minMoves) ? minMoves : 0,
    solution: (solution ?? "").split(";").join(","),
    ...(settings.cols !== UNBLOCK_COLS ? { cols: settings.cols } : {}),
    ...(settings.timeLimitMs !== UNBLOCK_TIME_MS ? { timeLimitMs: settings.timeLimitMs } : {}),
  };
}

/**
 * The Pattern redesign (14 Dec 2026, unblockRev 5; patternDec14.ts): a Hard or Expert board, dealt from its 7×7 level
 * bank, moves to the same entry of its level's tall bank (unblockTallBank.server.ts: Hard 7×8, Expert 7×9, the exit on
 * the middle row). The entry is found by the board's layout in the 7×7 bank, so the room seed that picked it picks the
 * tall board for every player alike. Easy (6×6) and Normal (the unblock_bank table) are never in those banks and pass
 * through unchanged. The par is the tall board's proved minimum; the clock and the speed line stay the level's.
 */
export function withTallLot(puzzle: PuzzleData): PuzzleData {
  if (puzzle.type !== "unblock" || (puzzle.cols !== undefined && puzzle.cols !== UNBLOCK_COLS)) return puzzle;
  const layout = serialiseLayout(puzzle.vehicles ?? []);
  for (const level of ["hard", "expert"] as const) {
    const at = UNBLOCK_LEVEL_BANK[level].findIndex((entry) => entry.split("|")[0] === layout);
    if (at < 0) continue;
    const tall = UNBLOCK_TALL_BANK[level];
    const [tallLayout, min, solution] = tall[at % tall.length]!.split("|");
    const minMoves = Number.parseInt(min ?? "", 10);
    const { rows, exit } = UNBLOCK_TALL_LEVELS[level];
    return {
      ...puzzle,
      vehicles: parseLayout(tallLayout ?? ""),
      minMoves,
      solution: (solution ?? "").split(";").join(","),
      ...(puzzle.par !== undefined ? { par: minMoves } : {}),
      rows,
      exitRow: exit,
    };
  }
  return puzzle;
}

/** One entry of the joint bank as a puzzle's own fields. */
export function readJointBoard(entry: string, level: UnblockJointLevel): Pick<UnblockPuzzleData, "vehicles" | "gates" | "minMoves" | "par" | "solution"> & { rows?: number; exitRow?: number } {
  const [layout, gates, min, solution] = entry.split("|");
  const s = UNBLOCK_JOINT_LEVELS[level];
  return {
    vehicles: parseLayout(layout ?? ""),
    gates: [...(gates ?? "").matchAll(/(\d)([+-])/g)].map((m) => ({ id: Number(m[1]), side: m[2] === "+" ? (1 as const) : (-1 as const) })),
    minMoves: Number(min),
    par: Number(min),
    solution: (solution ?? "").split(";").join(","),
    ...(s.rows !== s.cols ? { rows: s.rows, exitRow: s.exit } : {}),
  };
}

/**
 * unblockRev 6 (22 Dec 2026, docs/gameplay/games/unblock.md): Normal, Hard and Expert from the joint bank, every marked
 * vehicle at its gate at once, picked by the deal's seed; Easy keeps its lot, the gold car alone.
 */
export function dealUnblockJoint(puzzle: UnblockPuzzleData, levelName: string | undefined, bankSeed: number | undefined): UnblockPuzzleData {
  if (levelPaceLive()) return dealUnblockWide(puzzle, levelName, bankSeed ?? randomBelow(2 ** 31));
  if (levelName === "easy") return { ...puzzle, unblockRev: 6 };
  const level: UnblockJointLevel = levelName === "hard" || levelName === "expert" ? levelName : "normal";
  const bank = UNBLOCK_JOINT_BANK[level];
  const entry = bankSeed === undefined ? pick(bank) : bank[seededRng(saltSeed(bankSeed, `unblock-joint:${level}`)).below(bank.length)]!;
  return { ...puzzle, ...readJointBoard(entry, level), unblockRev: 6 };
}

/**
 * The wide bank (2 Jan 2027, unblockWideBank.server.ts; the deal carries `paceRev`): the rules, sizes and pars of unblockRev 6
 * over thousands of lots, so a daily player doesn't meet one again for months. Expert's exit is the middle row, so half its
 * deals are the lot turned upside down.
 */
function dealUnblockWide(puzzle: UnblockPuzzleData, levelName: string | undefined, bankSeed: number): UnblockPuzzleData {
  const level = levelName === "easy" || levelName === "hard" || levelName === "expert" ? levelName : "normal";
  const rng = seededRng(saltSeed(bankSeed, `unblock-wide:${level}`));
  const entry = unpackJoint(rng.pick(UNBLOCK_WIDE_BANK[level]));
  if (level === "easy") {
    const [layout = "", , min, line = ""] = entry.split("|");
    return { ...puzzle, vehicles: parseLayout(layout), minMoves: Number(min), ...(puzzle.par !== undefined ? { par: Number(min) } : {}), solution: line.split(";").join(","), unblockRev: 6 };
  }
  const board = readJointBoard(entry, level);
  return { ...puzzle, ...(level === "expert" && rng.below(2) === 1 ? upsideDown(board, UNBLOCK_JOINT_LEVELS.expert.rows) : board), unblockRev: 6 };
}

/** A lot turned upside down: every row counted from the other end, a down lane's gate at its other end. */
function upsideDown(b: ReturnType<typeof readJointBoard>, rows: number): ReturnType<typeof readJointBoard> {
  const down = new Map(b.vehicles.filter((v) => v.axis === "v").map((v) => [v.id, rows - v.len]));
  return {
    ...b,
    vehicles: b.vehicles.map((v) => ({ ...v, row: v.axis === "v" ? rows - v.len - v.row : rows - 1 - v.row })),
    gates: b.gates!.map((g) => (down.has(g.id) ? { ...g, side: g.side === 1 ? (-1 as const) : (1 as const) } : g)),
    solution: b.solution!.split(",").map((m) => m.split(":")).map(([id, to]) => (down.has(Number(id)) ? `${id}:${down.get(Number(id))! - Number(to)}` : `${id}:${to}`)).join(","),
  };
}

/** How many of the least recently used layouts a draw chooses from. */
const UNBLOCK_DRAW_POOL = 100;

/**
 * Picks a layout from the stored bank, avoiding recent ones: only the 100
 * least recently used are candidates, and the pick is stamped as used.
 */
export async function drawUnblockRow(client: Db): Promise<UnblockBankRow | null> {
  try {
    const { data, error } = await readLeastUsedUnblockRows(client, UNBLOCK_DRAW_POOL);
    if (error || !data?.length) return null;
    const row = pick(data as (UnblockBankRow & { id: number })[]);
    await markUnblockUsed(client, row.id, new Date().toISOString());
    return row;
  } catch (err) {
    console.error("[unblock] bank draw failed", err);
    return null;
  }
}

/** Cars standing between the gold car's nose and the exit gap (the lot: `unblockCols`, or `unblockLot` for a tall one). */
export function blockingCars(vehicles: UnblockVehicle[], lot: UnblockLotArg = UNBLOCK_COLS): number {
  const gold = vehicles.find((v) => v.id === 0);
  if (!gold) return 0;
  const n = lotOf(lot).cols;
  const taken = occupancy(vehicles, 0, lot);
  let blockers = 0;
  for (let col = gold.col + gold.len; col < n; col++) {
    if (taken.has(gold.row * n + col)) blockers += 1;
  }
  return blockers;
}

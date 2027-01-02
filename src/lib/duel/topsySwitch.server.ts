/** Topsy-Turvy's deal on gravityRev 10 (22 Dec 2026): boards with switch cups from their proved bank. Server only. */
import { TOPSY_PACE_BOARDS, TOPSY_SWITCH_LEVELS } from "@/lib/levels/pattern/gravity.levels";
import { levelPaceLive } from "./levelPace";
import { PATTERN_DEC22_STAMPS } from "./patternDec22";
import { randInt } from "./random";
import { saltSeed, seededRng } from "./seededRng";
import type { TopsyBoard } from "./topsy";
import { TOPSY_SWITCH_BANK } from "./topsySwitchBank.server";
import type { GravityPuzzleData } from "./types";

export type TopsySwitchLevelId = keyof typeof TOPSY_SWITCH_LEVELS;

/** A bank line ("blocks|starts|cups|par|route|wall|tray switches", scripts/topsy-switch-bank.ts). */
export function readTopsySwitchEntry(line: string): { board: TopsyBoard; min: number; route: string } {
  const [walls, starts, holes, min, route, bar, spins] = line.split("|") as [string, string, string, string, string, string, string];
  const cells = (x: string) => x.split(".").map(Number);
  const board: TopsyBoard = { walls: cells(walls), starts: cells(starts), holes: cells(holes), stars: [], homeBlocks: true };
  const b = /^(\d+)([hv])([+-])(\d)$/.exec(bar);
  if (b) board.bar = { at: Number(b[1]), across: b[2] === "h", dir: b[3] === "+" ? 1 : -1, ball: Number(b[4]) };
  if (spins) board.spins = spins.split(".").map((x) => ({ ball: Number(x[0]), dir: x[1] === "+" ? 1 : -1 }));
  return { board, min: Number(min), route };
}

/** The level's boards, easiest first, by the room's seed. */
export function dealTopsySwitch(puzzle: GravityPuzzleData, levelName: string | undefined, bankSeed: number | undefined): GravityPuzzleData {
  const level: TopsySwitchLevelId = levelName === "easy" || levelName === "hard" || levelName === "expert" ? levelName : "normal";
  const bank = TOPSY_SWITCH_BANK[level];
  const rng = bankSeed === undefined ? null : seededRng(saltSeed(bankSeed, `gravity-switch:${level}`));
  const picked: number[] = [];
  const boards = levelPaceLive() ? TOPSY_PACE_BOARDS : TOPSY_SWITCH_LEVELS[level].boards;
  while (picked.length < boards) {
    const i = rng ? rng.below(bank.length) : randInt(0, bank.length - 1);
    if (!picked.includes(i)) picked.push(i);
  }
  const made = picked.map((i) => readTopsySwitchEntry(bank[i]!)).sort((a, b) => a.min - b.min);
  const first = made[0]!.board, par = made.reduce((n, m) => n + m.min, 0);
  // No tilt limits any more: a board is played until it is clear or the clock runs out.
  const { tiltLimits: _, boardStarMins: __, ...rest } = puzzle;
  return {
    ...rest,
    gravityRev: PATTERN_DEC22_STAMPS.gravity.rev,
    walls: [...first.walls],
    starts: [...first.starts],
    targets: [...first.holes],
    boards: made.map((m) => m.board),
    par,
    minMoves: par,
    boardPars: made.map((m) => m.min),
    boardMins: made.map((m) => m.min),
    boardSolutions: made.map((m) => m.route),
    solution: made.map((m) => m.route).join(""),
  };
}

/** Heave's deal on pushRev 5 (22 Dec 2026): warehouses with plates and shutters from their proved bank. Server only. */
import type { PushGate } from "./push";
import { levelPaceLive } from "./levelPace";
import { PATTERN_DEC22_STAMPS } from "./patternDec22";
import { PUSH_PACE_BANK } from "./pushPaceBank.server";
import { PUSH_PLATE_BANK } from "./pushPlateBank.server";
import { randInt } from "./random";
import { saltSeed, seededRng } from "./seededRng";
import type { PushPuzzleData } from "./types";

export function readPlateBoard(entry: string): Required<Pick<PushPuzzleData, "walls" | "targets" | "crates" | "pusher" | "goldCrate" | "gates" | "par" | "minPushes" | "solution">> {
  const [walls, targets, crates, pusher, gold, gates, solution] = entry.split("|") as [string, string, string, string, string, string, string];
  const cells = (s: string) => s.split(".").map(Number);
  const min = solution.split(",").length;
  return {
    walls: cells(walls), targets: cells(targets), crates: cells(crates), pusher: Number(pusher), goldCrate: Number(gold),
    gates: gates.split(".").map((g): PushGate => { const [cell, plate] = g.replace("g", "").split("-").map(Number) as [number, number]; return { cell, plate, ...(g.endsWith("g") ? { gold: true as const } : {}) }; }),
    par: min, minPushes: min, solution,
  };
}

export function dealPushPlates(puzzle: PushPuzzleData, levelName: string | undefined, bankSeed: number | undefined): PushPuzzleData {
  const level = levelName === "easy" || levelName === "hard" || levelName === "expert" ? levelName : "normal";
  const bank = levelPaceLive() && level !== "expert" ? PUSH_PACE_BANK[level] : PUSH_PLATE_BANK[level];
  const at = bankSeed === undefined ? randInt(0, bank.length - 1) : seededRng(saltSeed(bankSeed, `push-plates:${level}`)).below(bank.length);
  // The gold crate has no mark of its own any more.
  const { gold: _gold, stats: _stats, ...rest } = puzzle;
  return { ...rest, ...readPlateBoard(bank[at]!), pushRev: PATTERN_DEC22_STAMPS.push.rev };
}

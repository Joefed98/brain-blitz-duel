/** Pipeline's deal on pipesRev 6 (22 Dec 2026): boards for the released water from their proved bank. Server only. */
import { PIPES_VALVE_LEVELS, type PipesValveLevel } from "@/lib/levels/pattern/pipes.levels";
import { PIPES_REV_VALVE, pipesValvePar } from "./pipesValve";
import { PIPES_VALVE_BANK } from "./pipesValveBank.server";
import { randInt } from "./random";
import { saltSeed, seededRng } from "./seededRng";
import type { PipesPuzzleData } from "./types";

/** A bank entry as a dealt board at its level's pace. */
export function readValveBoard(entry: string, level: PipesValveLevel): Pick<PipesPuzzleData, "tiles" | "source" | "par" | "cols" | "rows" | "layerMs" | "drainMs" | "fillByS"> & { solution: number[] } {
  const [dealt, solved, source] = entry.split("|") as [string, string, string];
  const s = PIPES_VALVE_LEVELS[level];
  const tiles = [...dealt].map((x) => ({ sides: parseInt(x, 16) })), solution = [...solved].map((x) => parseInt(x, 16));
  return { tiles, solution, source: Number(source), par: pipesValvePar(tiles, solution), cols: s.cols, rows: s.rows, layerMs: s.layerMs, drainMs: s.drainMs, fillByS: s.fullByS };
}

export function dealPipesValve(puzzle: PipesPuzzleData, levelName: string | undefined, bankSeed: number | undefined): PipesPuzzleData {
  const level: PipesValveLevel = levelName === "easy" || levelName === "hard" || levelName === "expert" ? levelName : "normal";
  const bank = PIPES_VALVE_BANK[level];
  const at = bankSeed === undefined ? randInt(0, bank.length - 1) : seededRng(saltSeed(bankSeed, `pipes-valve:${level}`)).below(bank.length);
  // No level hides its open ends any more.
  const { hideLeaks: _, ...rest } = puzzle;
  return { ...rest, ...readValveBoard(bank[at]!, level), pipesRev: PIPES_REV_VALVE };
}

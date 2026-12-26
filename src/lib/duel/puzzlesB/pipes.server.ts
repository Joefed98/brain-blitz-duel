/** Pipeline on pipesRev 7 (26 Dec 2026, puzzlesB.ts): boards for water that opens by itself, from their proved bank. Server only. */
import { PIPES_AUTO, PIPES_AUTO_LEVELS, type PipesValveLevel } from "@/lib/levels/pattern/pipes.levels";
import { PIPES_REV_AUTO, pipesValvePar } from "../pipesValve";
import type { PuzzlesBLevel } from "../puzzlesB";
import { randInt } from "../random";
import { saltSeed, seededRng } from "../seededRng";
import type { PipesPuzzleData } from "../types";
import { PIPES_AUTO_BANK } from "./pipesBank.server";

/** A bank entry as a dealt board at its level's pace and on its level's clock. */
export function autoBoard(entry: string, level: PipesValveLevel) {
  const [dealt, solved, source] = entry.split("|") as [string, string, string];
  const s = PIPES_AUTO_LEVELS[level];
  const tiles = [...dealt].map((x) => ({ sides: parseInt(x, 16) })), solution = [...solved].map((x) => parseInt(x, 16));
  return {
    tiles, solution, source: Number(source), par: pipesValvePar(tiles, solution), cols: s.cols, rows: s.rows,
    layerMs: s.layerMs, drainMs: s.drainMs, fillByS: s.fullByS,
    autoOpenMs: PIPES_AUTO.openMs, restMs: PIPES_AUTO.restMs, spillTurns: PIPES_AUTO.spillTurns, timeLimitMs: s.timeLimitS * 1000,
  };
}

export function dealPipesB(puzzle: PipesPuzzleData, level: PuzzlesBLevel, seed: number | undefined): PipesPuzzleData {
  const bank = PIPES_AUTO_BANK[level];
  const at = seed === undefined ? randInt(0, bank.length - 1) : seededRng(saltSeed(seed, `pipes-auto:${level}`)).below(bank.length);
  return { ...puzzle, ...autoBoard(bank[at]!, level), pipesRev: PIPES_REV_AUTO };
}

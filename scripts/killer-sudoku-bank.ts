/**
 * Box Six Killer's proved bank (`sudokuRev 2`, the Logic redesign, 14 Dec 2026; src/lib/duel/killerSudoku.server.ts):
 * for each level, the first KILLER_BANK_SIZE seeds (KILLER_BANK_SEED[level] + 7919 × i, i = 0, 1, …) whose board has
 * exactly one solution and whose person-style solve sits in the level's band (provedKillerBoard). Deterministic, so a
 * rebuild is byte for byte the same.
 *
 *   bun scripts/killer-sudoku-bank.ts            write src/lib/duel/killerSudokuBank.server.json
 *   bun scripts/killer-sudoku-bank.ts --check    rebuild and compare, writing nothing
 */
import { readFileSync, writeFileSync } from "node:fs";

import { packKiller, provedKillerBoard, type KillerBankEntry } from "../src/lib/duel/killerSudoku.server";
import { KILLER_LEVELS, KILLER_LEVEL_NAMES, type KillerLevelName } from "../src/lib/duel/killerSudokuLevels";

export const KILLER_BANK_SEED: Readonly<Record<KillerLevelName, number>> = { easy: 20261214, normal: 20261215, hard: 20261216, expert: 20261217 };
export const KILLER_BANK_SIZE = 120;
const OUT = new URL("../src/lib/duel/killerSudokuBank.server.json", import.meta.url);

export function buildKillerBank(): Record<KillerLevelName, KillerBankEntry[]> {
  const out = {} as Record<KillerLevelName, KillerBankEntry[]>;
  for (const level of KILLER_LEVEL_NAMES) {
    const list: KillerBankEntry[] = [];
    const seen = new Set<string>();
    for (let i = 0; list.length < KILLER_BANK_SIZE; i++) {
      if (i > 200_000) throw new Error(`${level}: only ${list.length} boards in 200,000 seeds`);
      const seed = (KILLER_BANK_SEED[level] + 7919 * i) >>> 0;
      const board = provedKillerBoard(seed, KILLER_LEVELS[level]);
      if (!board) continue;
      const entry = packKiller(seed, board);
      const key = JSON.stringify([entry.givens, entry.cages]);
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(entry);
    }
    out[level] = list;
  }
  return out;
}

export function serialiseKillerBank(bank: Record<KillerLevelName, KillerBankEntry[]>): string {
  const lines = KILLER_LEVEL_NAMES.map((level) => `  ${JSON.stringify(level)}: [\n${bank[level].map((e) => `    ${JSON.stringify(e)}`).join(",\n")}\n  ]`);
  return `{\n${lines.join(",\n")}\n}\n`;
}

if (import.meta.main) {
  const text = serialiseKillerBank(buildKillerBank());
  if (process.argv.includes("--check")) {
    const now = readFileSync(OUT, "utf8");
    if (now !== text) {
      console.log("FAIL killerSudokuBank.server.json differs from a rebuild (bun scripts/killer-sudoku-bank.ts)");
      process.exit(1);
    }
    console.log(`PASS killerSudokuBank.server.json rebuilds byte for byte (${KILLER_BANK_SIZE} a level)`);
  } else {
    writeFileSync(OUT, text);
    console.log(`wrote ${OUT.pathname} (${KILLER_BANK_SIZE} a level)`);
  }
}

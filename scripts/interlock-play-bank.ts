/**
 * Builds Interlock tileGridRev 6's bank (src/lib/duel/wordPlay/interlockBank.server.ts, docs/gameplay/games/tilegrid.md):
 * crosswords of everyday answer words with their required crossings, kept only when boardFault finds nothing wrong.
 *
 *   bun scripts/interlock-play-bank.ts --part <level> <count> <seed> <out.json>
 *   bun scripts/interlock-play-bank.ts --join <out.json>…            (writes the bank file)
 */
import { readFileSync, writeFileSync } from "node:fs";

import { answerWords, isWord } from "../src/lib/duel/dictionary.server";
import { decodeTileGrid, tileGridRuns, type TileRun } from "../src/lib/duel/tileGrid";
import { INTERLOCK_PLAY, judgeInterlock } from "../src/lib/duel/wordPlay/interlock";
import { interlockPuzzle } from "../src/lib/duel/wordPlay/interlock.server";
import { rngBelow, rngShuffle, seededRng } from "../src/lib/duel/wordSeed.server";
import type { Level } from "../src/lib/levels/levels";

export type InterlockEntry = [grid: string, crossings: number[]];

/** The board flipped across its long diagonal: every word across reads down and the other way round. */
export const flipped = (cells: readonly string[], size: number): string[] => cells.map((_, i) => cells[(i % size) * size + Math.floor(i / size)]!);

/** The squares where two words cross. */
export const crossingCells = (runs: readonly TileRun[]): number[] => runs.filter((r) => r.horizontal).flatMap((r) => r.cells.filter((c) => runs.some((o) => !o.horizontal && o.cells.includes(c))));

/** What a board gets wrong for its level, or null. */
export function boardFault(level: Level, [grid, crossings]: InterlockEntry): string | null {
  const s = INTERLOCK_PLAY[level];
  if (grid.length !== s.size * s.size) return "wrong board";
  const cells = decodeTileGrid(grid, s.size);
  const runs = tileGridRuns(cells, s.size);
  const words = runs.map((r) => r.word);
  if (words.map((w) => w.length).sort().join() !== [...s.lengths].sort().join()) return `words of ${words.map((w) => w.length).join()}`;
  if (new Set(words).size !== words.length || words.some((w) => !answerWords(w.length).includes(w))) return "its words";
  const all = crossingCells(runs);
  if (crossings.length !== s.crossings || new Set(crossings).size !== crossings.length || crossings.some((c) => !all.includes(c))) return "its crossings";
  // Linked: each crossing after the first shares a word with one before it.
  const wordsAt = (c: number) => runs.flatMap((r, k) => (r.cells.includes(c) ? [k] : []));
  if (crossings.some((c, k) => k > 0 && !crossings.slice(0, k).some((b) => wordsAt(b).some((w) => wordsAt(c).includes(w))))) return "crossings not linked";
  const p = interlockPuzzle(level, [grid, crossings], () => 0);
  if (p.tray.length !== s.tiles || !judgeInterlock(p, cells, isWord).finished) return "not a finish";
  // One crossing: it stands on the long diagonal, so the whole crossword turned on its side fits it too.
  if (s.crossings === 1 && !judgeInterlock(p, flipped(cells, s.size), isWord).finished) return "its other way round does not fit";
  return null;
}

/** Words of a length by letter. */
const byLetter = new Map<string, string[]>();
function holding(length: number, letter: string): string[] {
  const key = `${length}${letter}`;
  if (!byLetter.has(key)) byLetter.set(key, answerWords(length).filter((w) => w.includes(letter)));
  return byLetter.get(key)!;
}

/** Grows a crossword of the level's word lengths, or null when the next word finds no place. */
function grow(level: Level, rng: () => number): string[] | null {
  const { size, lengths } = INTERLOCK_PLAY[level];
  const cells = Array.from({ length: size * size }, () => "");
  const order = rngShuffle(rng, [...lengths]);
  const put = (w: string, row: number, col: number, across: boolean): boolean => {
    if (row < 0 || col < 0 || row + (across ? 0 : w.length) > size || col + (across ? w.length : 0) > size) return false;
    const at = [...w].map((_, i) => (row + (across ? 0 : i)) * size + col + (across ? i : 0));
    if (at.some((c, i) => cells[c] && cells[c] !== w[i])) return false;
    const before = [...cells];
    at.forEach((c, i) => (cells[c] = w[i]!));
    const runs = tileGridRuns(cells, size);
    // Only the words placed may read on the board: no run made by two words lying side by side.
    if (runs.some((r) => r.word.length !== w.length && !placed.includes(r.word)) || runs.length !== placed.length + 1 || !runs.some((r) => r.word === w)) {
      before.forEach((ch, c) => (cells[c] = ch));
      return false;
    }
    placed.push(w);
    return true;
  };
  const placed: string[] = [];
  const first = answerWords(order[0]!)[rngBelow(rng, answerWords(order[0]!).length)]!;
  put(first, rngBelow(rng, size), rngBelow(rng, size - first.length + 1), true);
  for (const length of order.slice(1)) {
    let ok = false;
    for (let tries = 0; tries < 60 && !ok; tries++) {
      const filled = cells.flatMap((ch, c) => (ch ? [c] : []));
      const c = filled[rngBelow(rng, filled.length)]!;
      const pool = holding(length, cells[c]!);
      if (!pool.length) continue;
      const w = pool[rngBelow(rng, pool.length)]!;
      const i = w.indexOf(cells[c]!);
      const across = tileGridRuns(cells, size).some((r) => !r.horizontal && r.cells.includes(c));
      const row = Math.floor(c / size) - (across ? 0 : i);
      const col = (c % size) - (across ? i : 0);
      ok = !placed.includes(w) && put(w, row, col, across);
    }
    if (!ok) return null;
  }
  return cells;
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "--part") {
    const [level, count, seed, out] = rest as [Level, string, string, string];
    const s = INTERLOCK_PLAY[level];
    const rng = seededRng(Number(seed));
    const list: InterlockEntry[] = [];
    let grown = 0;
    const t0 = performance.now();
    while (list.length < Number(count) && performance.now() - t0 < 60_000) {
      const cells = grow(level, rng);
      if (!cells) continue;
      grown++;
      const grid = cells.map((c) => c || ".").join("");
      const all = rngShuffle(rng, crossingCells(tileGridRuns(cells, s.size)));
      for (let k = 0; k < all.length; k++) {
        // Walk out from one crossing to the next that shares a word with those taken.
        const taken = [all[k]!];
        for (const c of all) if (taken.length < s.crossings && !taken.includes(c) && linkedLast(cells, s.size, [...taken, c])) taken.push(c);
        const e: InterlockEntry = [grid, taken];
        if (boardFault(level, e) !== null) continue;
        list.push(e);
        break;
      }
    }
    writeFileSync(out!, JSON.stringify(list));
    console.log(`${level}: ${list.length} of ${grown} boards, ${Math.round((performance.now() - t0) / 1000)} s`);
  } else if (mode === "--join") {
    const banks: Record<string, InterlockEntry[]> = { easy: [], normal: [], hard: [], expert: [] };
    for (const f of rest) {
      const bank = banks[/(easy|normal|hard|expert)/.exec(f.split("/").pop()!)![1]!]!;
      for (const e of JSON.parse(readFileSync(f, "utf8")) as InterlockEntry[]) if (!bank.some((x) => x[0] === e[0])) bank.push(e);
    }
    const body = Object.entries(banks).map(([level, list]) => `  ${level}: [\n${list.map((e) => `    ${JSON.stringify(e)},`).join("\n")}\n  ],`).join("\n");
    writeFileSync(
      "src/lib/duel/wordPlay/interlockBank.server.ts",
      `/**\n * Interlock tileGridRev 6's boards by level: generated by scripts/interlock-play-bank.ts, do not edit. Each is one finished\n * grid row by row ("." empty) and its required crossings; the tray is its letters, shuffled by the deal.\n */\nimport type { Level } from "@/lib/levels/levels";\n\nexport type InterlockBankEntry = [grid: string, crossings: number[]];\n\nexport const INTERLOCK_PLAY_BANK: Readonly<Record<Level, readonly InterlockBankEntry[]>> = {\n${body}\n};\n`,
    );
    console.log(Object.entries(banks).map(([k, v]) => `${k} ${v.length}`).join(", "));
  }
}

/** True when the last crossing shares a word with one before it. */
function linkedLast(cells: string[], size: number, crossings: readonly number[]): boolean {
  const runs = tileGridRuns(cells, size);
  const last = crossings[crossings.length - 1]!;
  return crossings.slice(0, -1).some((b) => runs.some((r) => r.cells.includes(b) && r.cells.includes(last)));
}

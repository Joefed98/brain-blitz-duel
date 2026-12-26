/**
 * Builds Lookout wordSearchRev 8's board bank (src/lib/duel/wordPlay/lookoutBank.server.ts, docs/gameplay/games/wordsearch.md):
 * a theme's listed words laid across the level's grid so that the squares left over are exactly a message's letters
 * (lookoutLines.server.ts), in reading order. Kept only when every listed word stands in the grid once in all eight
 * directions (so whichever way it is traced the leftovers are the same), no other word of the theme and no blocked word
 * stands anywhere, and the level's shared squares and false starts are there.
 *
 *   bun scripts/lookout-play-bank.ts --part <level> <count> <seed> <out.json>
 *   bun scripts/lookout-play-bank.ts --join <out.json>…            (writes the bank file)
 */
import { readFileSync, writeFileSync } from "node:fs";

import { countInGrid } from "../src/lib/duel/lookoutLine.server";
import { PROFANITY_WORDS } from "../src/lib/duel/profanity.server";
import { rngBelow, rngShuffle, seededRng } from "../src/lib/duel/wordSeed.server";
import { LOOKOUT_PLAY } from "../src/lib/duel/wordPlay/lookout";
import { LOOKOUT_LINES } from "../src/lib/duel/wordPlay/lookoutLines.server";
import { wsLine, wsThemeClash } from "../src/lib/duel/wordSearch";
import { WORD_SEARCH_CATEGORIES } from "../src/lib/duel/wordSearchWords";
import { WS_ALL_DIRS } from "../src/lib/levels/word/wordsearch";
import type { Level } from "../src/lib/levels/levels";

export type LookoutEntry = [category: string, message: string, grid: string, words: [word: string, start: number, end: number][]];

export const BLOCKED = PROFANITY_WORDS.map((w) => w.toUpperCase()).filter((w) => /^[A-Z]{3,}$/.test(w));
const rev = (w: string) => [...w].reverse().join("");

/** Squares used by two or more of the words. */
export function sharedSquares(paths: readonly (readonly number[])[]): number {
  const n = new Map<number, number>();
  for (const c of paths.flat()) n.set(c, (n.get(c) ?? 0) + 1);
  return [...n.values()].filter((v) => v > 1).length;
}

/** Listed words whose first three letters also stand in line somewhere else. */
export function falseStarts(grid: readonly string[], words: readonly string[], cols: number, rows: number): number {
  return words.filter((w) => countInGrid(grid, w.slice(0, 3), cols, rows) > 1).length;
}

/** Everything a board must hold; null when it does, else what it lacks. */
export function boardFault(level: Level, [category, message, grid, words]: LookoutEntry): string | null {
  const s = LOOKOUT_PLAY[level];
  const g = [...grid];
  const paths = words.map(([, a, b]) => wsLine(a, b, s.cols, s.rows) ?? []);
  if (g.length !== s.cols * s.rows || words.length !== s.words) return "size";
  if (words.some(([w], i) => paths[i]!.map((c) => g[c]).join("") !== w)) return "a word is not where it says";
  if (!s.diagonal && paths.some((p) => p[1]! - p[0]! !== 1 && p[1]! - p[0]! !== s.cols)) return "a direction the level does not use";
  const owned = new Set(paths.flat());
  if (g.filter((_, i) => !owned.has(i)).join("") !== message.replace(/ /g, "")) return "the leftovers are not the message";
  const listed = words.map(([w]) => w);
  if (listed.some((w) => w === rev(w) || countInGrid(g, w, s.cols, s.rows) !== 1)) return "a listed word stands twice";
  if ((WORD_SEARCH_CATEGORIES[category] ?? []).some((w) => !listed.includes(w) && countInGrid(g, w, s.cols, s.rows) > 0)) return "an unlisted theme word";
  if (listed.some((w) => wsThemeClash(category, w))) return "a word names its theme";
  if (BLOCKED.some((w) => countInGrid(g, w, s.cols, s.rows) > 0)) return "a blocked word";
  if (sharedSquares(paths) < s.shared) return "too few shared letters";
  if (falseStarts(g, listed, s.cols, s.rows) < s.starts) return "too few false starts";
  return null;
}

/** One try at a board for this theme and message. */
export function tryBoard(level: Level, category: string, message: string, rng: () => number): LookoutEntry | null {
  const s = LOOKOUT_PLAY[level];
  const cells = s.cols * s.rows;
  const letters = message.replace(/ /g, "");
  const cover = cells - letters.length;
  const pool = rngShuffle(rng, (WORD_SEARCH_CATEGORIES[category] ?? []).filter((w) => w !== rev(w) && !wsThemeClash(category, w) && w.length <= Math.max(s.cols, s.rows)));
  const words: string[] = [];
  for (const w of pool) {
    if (words.length === s.words) break;
    if (!words.some((o) => o.includes(w) || w.includes(o) || o.includes(rev(w)) || w.includes(rev(o)))) words.push(w);
  }
  const over = words.join("").length - cover;
  if (words.length < s.words || over < s.shared || over > s.shared + 4) return null;
  words.sort((a, b) => b.length - a.length);
  const dirs = s.diagonal ? WS_ALL_DIRS : WS_ALL_DIRS.slice(0, 2);
  const grid: (string | undefined)[] = Array(cells).fill(undefined);
  const placed: LookoutEntry[3] = [];
  let budget = 2_500;
  const lay = (i: number, shared: number): boolean => {
    if (i === words.length) return shared === over;
    if (--budget < 0) return false;
    const w = words[i]!;
    const spots: [number, number, number, number[]][] = [];
    for (let start = 0; start < cells; start++) {
      for (const [dr, dc] of dirs) {
        const r = Math.floor(start / s.cols) + dr * (w.length - 1);
        const c = (start % s.cols) + dc * (w.length - 1);
        if (r < 0 || r >= s.rows || c < 0 || c >= s.cols) continue;
        const path = wsLine(start, r * s.cols + c, s.cols, s.rows)!;
        let hit = 0;
        if (!path.every((cell, k) => grid[cell] === undefined || (grid[cell] === w[k] && ++hit))) continue;
        if (shared + hit <= over) spots.push([start, r * s.cols + c, hit, path]);
      }
    }
    // Crossings first while some are still owed, else anywhere.
    const owed = over - shared;
    for (const [a, b, hit, path] of rngShuffle(rng, spots).sort((x, y) => (owed > 0 && i > 1 ? y[2] - x[2] : 0)).slice(0, 6)) {
      const wrote = path.filter((cell) => grid[cell] === undefined);
      path.forEach((cell, k) => (grid[cell] = w[k]));
      placed.push([w, a, b]);
      if (lay(i + 1, shared + hit)) return true;
      placed.pop();
      wrote.forEach((cell) => (grid[cell] = undefined));
    }
    return false;
  };
  if (!lay(0, 0)) return null;
  let at = 0;
  const full = grid.map((ch) => ch ?? letters[at++]!).join("");
  const entry: LookoutEntry = [category, message, full, rngShuffle(rng, placed)];
  return boardFault(level, entry) ? null : entry;
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "--part") {
    const [level, count, seed, out] = rest as [Level, string, string, string];
    const rng = seededRng(Number(seed));
    const list: LookoutEntry[] = [];
    const pairs = Object.entries(LOOKOUT_LINES).flatMap(([c, lines]) => lines.map((l) => [c, l] as const));
    const t0 = performance.now();
    const made = new Map<string, number>();
    // Round after round over every theme and message, so the bank spreads over them all.
    for (let round = 0; list.length < Number(count) && performance.now() - t0 < 60_000; round++) {
      for (const [c, l] of rngShuffle(rng, pairs)) {
        if (list.length >= Number(count) || performance.now() - t0 > 60_000 || (made.get(`${c}|${l}`) ?? 0) > round / 3) continue;
        for (let t = 0; t < 40; t++) {
          const e = tryBoard(level, c, l, rng);
          if (!e) continue;
          list.push(e);
          made.set(`${c}|${l}`, (made.get(`${c}|${l}`) ?? 0) + 1);
          break;
        }
      }
    }
    writeFileSync(out!, JSON.stringify(list));
    console.log(`${level}: ${list.length} boards, ${new Set(list.map((e) => e[0])).size} themes, ${new Set(list.map((e) => e[1])).size} messages, ${Math.round((performance.now() - t0) / 1000)} s`);
  } else if (mode === "--join") {
    const banks: Record<string, LookoutEntry[]> = { easy: [], normal: [], hard: [], expert: [] };
    for (const f of rest) banks[/(easy|normal|hard|expert)/.exec(f.split("/").pop()!)![1]!]!.push(...(JSON.parse(readFileSync(f, "utf8")) as LookoutEntry[]));
    const body = Object.entries(banks).map(([level, list]) => `  ${level}: [\n${list.map((e) => `    ${JSON.stringify(e)},`).join("\n")}\n  ],`).join("\n");
    writeFileSync(
      "src/lib/duel/wordPlay/lookoutBank.server.ts",
      `/**\n * Lookout wordSearchRev 8's boards by level: generated by scripts/lookout-play-bank.ts, do not edit. Each is its theme, the\n * message its leftover letters spell, the grid and every listed word with its first and last square.\n */\nimport type { Level } from "@/lib/levels/levels";\n\nexport type LookoutBankEntry = [category: string, message: string, grid: string, words: [word: string, start: number, end: number][]];\n\nexport const LOOKOUT_PLAY_BANK: Readonly<Record<Level, readonly LookoutBankEntry[]>> = {\n${body}\n};\n`,
    );
    console.log(Object.entries(banks).map(([k, v]) => `${k} ${v.length}`).join(", "));
  }
}

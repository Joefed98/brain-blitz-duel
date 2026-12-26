/**
 * Builds Forage wordHuntRev 7's boards (src/lib/duel/wordPlay/forageBank.server.ts, docs/gameplay/games/wordhunt.md):
 * 6×6 boards whose every tile stands in a word of the level's length, each with its gold tile and a target
 * counted from its own everyday words. Kept only when boardFault finds nothing wrong, which includes a run of everyday
 * words, taken in no clever order at a skilled pace, that the server grades 200.
 *
 *   bun scripts/forage-play-bank.ts --part <level> <count> <seed> <out.json>
 *   bun scripts/forage-play-bank.ts --join <out.json>…            (writes the bank file)
 */
import { readFileSync, writeFileSync } from "node:fs";

import { answerWords } from "../src/lib/duel/dictionary.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { WordHuntPuzzleData } from "../src/lib/duel/types";
import { generateWordHuntDepthBand, wordPathsOnBoard } from "../src/lib/duel/wordHunt.server";
import { FORAGE_PLAY, forageTally, forageWorth } from "../src/lib/duel/wordPlay/forage";
import { foragePuzzle } from "../src/lib/duel/wordPlay/forage.server";
import { forageLit, forageTileValue } from "../src/lib/duel/wordRedesign";
import { rngShuffle, seededRng } from "../src/lib/duel/wordSeed.server";
import type { Level } from "../src/lib/levels/levels";
import { gradeAt, withDrafts } from "./word-play-lib";

export type ForageEntry = [grid: string, golden: number, target: number];

const FAMILIAR = new Set([3, 4, 5, 6, 7].flatMap((n) => answerWords(n)));
export interface Trace {
  word: string;
  paths: number[][];
}
/** The board's everyday answer words of the level's length, with their traces. */
export const familiarOn = (grid: string[], minLength: number): Trace[] => [...tracesOn(grid, minLength)].filter(([w]) => FAMILIAR.has(w)).map(([word, paths]) => ({ word, paths }));
/** Every listed word's traces, kept for the board last asked about. */
let last: { key: string; traces: Map<string, number[][]> } | null = null;
function tracesOn(grid: string[], minLength: number): Map<string, number[][]> {
  const key = `${minLength}${grid.join("")}`;
  if (last?.key !== key) last = { key, traces: wordPathsOnBoard(grid, minLength, 8) };
  return last.traces;
}

/** A skilled player's pace: finding a word, then each letter of its trace. */
export const FORAGE_PACE = { wordMs: 2_600, letterMs: 300 };

export interface ForageRun {
  answer: string;
  score: number;
  reachedMs: number | null;
  lit: number;
}
/**
 * A run of everyday words: a third of the board's, the ones this player sees (`seed`), in the order they are seen until
 * the target, then the ones that light the most dark tiles. Graded with its timeline by the server.
 */
export function forageRun(p: WordHuntPuzzleData, level: Level, seed: number, only?: (t: Trace) => boolean): ForageRun {
  const s = FORAGE_PLAY[level];
  const all = familiarOn(p.grid, s.minLength).filter((t) => !only || only(t));
  const seen = rngShuffle(seededRng(seed), all).slice(0, Math.max(24, Math.ceil(all.length / 3)));
  const played: { word: string; path: number[] }[] = [];
  const drafts: { answer: string; atMs: number }[] = [];
  let at = 0;
  let reachedMs: number | null = null;
  while (seen.length) {
    const lit = forageLit(played.map((w) => w.path));
    const fresh = (path: number[]) => path.filter((c) => !lit.has(c)).length;
    const pathOf = (t: Trace) => t.paths.reduce((a, b) => (fresh(b) > fresh(a) ? b : a));
    let k = 0;
    if (reachedMs !== null) seen.forEach((t, i) => (k = fresh(pathOf(t)) > fresh(pathOf(seen[k]!)) ? i : k));
    const [next] = seen.splice(k, 1);
    const path = pathOf(next!);
    at += FORAGE_PACE.wordMs + FORAGE_PACE.letterMs * next!.word.length;
    if (at > s.timeLimitMs) break;
    played.unshift({ word: next!.word, path });
    drafts.push({ answer: played.map((w) => `${w.word}:${w.path.join("-")}`).join(","), atMs: at });
    const t = forageTally(p, played.map((w) => w.path));
    if (t.reached && reachedMs === null) reachedMs = at;
    if (t.reached && t.lit >= s.lightFor) break;
  }
  const answer = withDrafts(drafts);
  const end = Math.min(at, s.timeLimitMs);
  return { answer, score: gradeAt(p, answer, end, s.timeLimitMs).score, reachedMs, lit: forageLit(played.map((w) => w.path)).size };
}

export const targetOf = (level: Level, grid: string[]): number => {
  const words = familiarOn(grid, FORAGE_PLAY[level].minLength);
  const mean = words.reduce((sum, t) => sum + forageWorth(grid, t.paths[0]!, null).value, 0) / Math.max(1, words.length);
  return Math.round((mean * FORAGE_PLAY[level].targetWords) / 5) * 5;
};
export const gridOf = (text: string): string[] => [...text].map((c) => (c === "Q" ? "QU" : c));

/** Everyday words a board holds at least, and the tiles they reach. */
const MIN_WORDS = 30;
const MIN_TILES = 34;

/** What a board gets wrong for its level, or null. */
export function boardFault(level: Level, [text, golden, target]: ForageEntry): string | null {
  const s = FORAGE_PLAY[level];
  const grid = gridOf(text);
  if (grid.length !== 36 || !(golden >= 0 && golden < 36) || grid[golden] === "QU") return "wrong board";
  const rare = grid.flatMap((l, i) => (forageTileValue(l) >= 4 ? [i] : []));
  if (rare.length < s.rare || rare.filter((c) => c < 6 || c >= 30 || c % 6 === 0 || c % 6 === 5).length < s.edge) return "rare letters";
  const words = familiarOn(grid, s.minLength);
  if (words.length < MIN_WORDS) return `${words.length} everyday words`;
  // No stranded corner: every tile stands in a word the reveal lists, nearly all of them in an everyday one.
  if (new Set(words.flatMap((t) => t.paths.flat())).size < MIN_TILES) return "too many tiles in no everyday word";
  if (new Set([...tracesOn(grid, s.minLength).values()].flat(2)).size < 36) return "a tile in no word";
  if (words.filter((t) => t.paths.every((path) => path.some((c) => rare.includes(c)))).length > s.rareShare * words.length) return "too many words through the rare letters";
  if (target !== targetOf(level, grid)) return "its target";
  const run = forageRun(foragePuzzle(level, [text, golden, target]), level, 1);
  if (run.score !== 200) return `an everyday run grades ${run.score}`;
  return null;
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "--part") {
    const [level, count, seed, out] = rest as [Level, string, string, string];
    const list: ForageEntry[] = [];
    const faults: Record<string, number> = {};
    const t0 = performance.now();
    let n = 0;
    while (list.length < Number(count) && performance.now() - t0 < 70_000) {
      const made = withSeededRandom(Number(seed) * 100_003 + n++, () => generateWordHuntDepthBand(180, 700, [4, 5]));
      const e: ForageEntry = [made.grid.map((l) => l[0]).join(""), made.golden!, 0];
      e[2] = targetOf(level, made.grid);
      const f = boardFault(level, e);
      if (f) {
        const k = f.replace(/\d+/g, "n");
        faults[k] = (faults[k] ?? 0) + 1;
      } else list.push(e);
    }
    writeFileSync(out!, JSON.stringify(list));
    console.log(`${level}: ${list.length} of ${n}, ${Math.round((performance.now() - t0) / 1000)} s, ${JSON.stringify(faults)}`);
  } else if (mode === "--join") {
    const banks: Record<string, ForageEntry[]> = { easy: [], normal: [], hard: [], expert: [] };
    for (const f of rest) {
      const bank = banks[/(easy|normal|hard|expert)/.exec(f.split("/").pop()!)![1]!]!;
      for (const e of JSON.parse(readFileSync(f, "utf8")) as ForageEntry[]) if (!bank.some((x) => x[0] === e[0])) bank.push(e);
    }
    const body = Object.entries(banks).map(([level, list]) => `  ${level}: [\n${list.map((e) => `    ${JSON.stringify(e)},`).join("\n")}\n  ],`).join("\n");
    writeFileSync(
      "src/lib/duel/wordPlay/forageBank.server.ts",
      `/**\n * Forage wordHuntRev 7's boards by level: generated by scripts/forage-play-bank.ts, do not edit. Each is its 36 tiles row\n * by row (Q is the Qu tile), the gold tile and the target.\n */\nimport type { Level } from "@/lib/levels/levels";\n\nexport type ForageBankEntry = [grid: string, golden: number, target: number];\n\nexport const FORAGE_PLAY_BANK: Readonly<Record<Level, readonly ForageBankEntry[]>> = {\n${body}\n};\n`,
    );
    console.log(Object.entries(banks).map(([k, v]) => `${k} ${v.length}`).join(", "));
  }
}

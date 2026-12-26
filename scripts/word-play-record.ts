/**
 * Records the Word gameplay build's legacy fixture (scripts/fixtures/word-play-legacy.json.gz) on the commit BEFORE the
 * build (main 73e2e2bc): for the nine Word games at every level, on fixed seeds, the deal as rooms and Practice made it
 * and the grade of several answers built from the deal's own server data (a full one, partial ones, wrong ones, an empty
 * one). word-play-legacy-check replays every grade on today's code and proves the deals, pinned to the era before the
 * build (pinPreWordPlay), are exactly these.
 *
 *   bun scripts/word-play-record.ts <out.json.gz>     (run in a checkout of the base commit)
 *
 * Kept generic on purpose: it imports nothing the build added, so it runs on the base as it is.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { lwEncodeLog } from "../src/lib/duel/letterWheel";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeTileGrid, tileGridSize } from "../src/lib/duel/tileGrid";
import { applyShift, shiftToken, wordSlideSize } from "../src/lib/duel/wordSlide";
import { encodeThiefLog, type WordThiefPuzzleData } from "../src/lib/duel/wordThief";
import { thiefOracle } from "../src/lib/duel/wordThief.server";
import type { PuzzleData } from "../src/lib/duel/types";

export const WORD_PLAY_TYPES = ["wordslide", "letterwheel", "wordsearch", "strikeout", "swapword", "tilegrid", "wordhunt", "wordsmith", "wordthief"] as const;
export const WORD_PLAY_LEVELS = ["normal", "easy", "hard", "expert"] as const;
export const WORD_PLAY_SEEDS = [7, 2024, 31337, 900001];

type AnyPuzzle = PuzzleData & Record<string, unknown>;

/** Swaps that turn `from` into `to`, each putting one tile in place. */
function swapsTo(from: string, to: string): [number, number][] {
  const b = [...from];
  const out: [number, number][] = [];
  for (let i = 0; i < b.length; i++) {
    if (b[i] === to[i]) continue;
    const j = b.findIndex((c, k) => k > i && c === to[i] && c !== to[k]);
    if (j < 0) continue;
    [b[i], b[j]] = [b[j]!, b[i]!];
    out.push([i, j]);
  }
  return out;
}

/** The fewest free slides from `from` to `to` (rows and columns, nothing locked), as tokens; [] when over 8. */
function slidesTo(from: string[], to: string[], size: number): string[] {
  const shifts = (["r", "c"] as const).flatMap((axis) => Array.from({ length: size }, (_, index) => index).flatMap((index) => ([1, -1] as const).map((dir) => ({ axis, index, dir }))));
  const half = (start: string[]) => {
    const seen = new Map<string, string[]>([[start.join(""), []]]);
    let edge = [start.join("")];
    for (let d = 0; d < 4 && seen.size < 400_000; d++) {
      const next: string[] = [];
      for (const g of edge)
        for (const s of shifts) {
          const n = applyShift([...g], s, undefined, size).join("");
          if (seen.has(n)) continue;
          seen.set(n, [...seen.get(g)!, shiftToken(s)]);
          next.push(n);
        }
      edge = next;
    }
    return seen;
  };
  const a = half(from);
  const b = half(to);
  let best: string[] | null = null;
  for (const [g, there] of a) {
    const back = b.get(g);
    if (!back || (best && there.length + back.length >= best.length)) continue;
    best = [...there, ...[...back].reverse().map((t) => t.slice(0, 2) + (t[2] === "+" ? "-" : "+"))];
  }
  return best ?? [];
}

/** Answers built from a deal's own server data (deterministic). */
export function legacyWordAnswers(p: AnyPuzzle): string[] {
  const strings = (k: string) => (p[k] as string[] | undefined) ?? [];
  if (p.type === "wordslide") {
    const way = slidesTo(strings("grid"), [...strings("words").join("")], wordSlideSize(p as never));
    return [way.join(","), way.slice(0, -1).join(","), ["r0+", "U", "c1-", "X", ...way].join(","), "r0+,c1-,L0,U,r2-,X,c3+,S01", "r0+,r1-,c0+,c2-,r3+,c1+,U,U", "L0,L1,L2,L3,S13,S02", ""];
  }
  if (p.type === "letterwheel") {
    const words = strings("words");
    return [lwEncodeLog(words), lwEncodeLog([...words.slice(0, 5), "ZZZ", "QQQ", words[0]!, ...words.slice(5, 8)]), lwEncodeLog(Array.from({ length: 9 }, (_, i) => [...String(p["letters"])].slice(i % 3, (i % 3) + 3).join(""))), ""];
  }
  if (p.type === "strikeout") {
    const words = strings("words");
    return [
      words.map((w, i) => `${i}${w}`).join(","),
      words.slice(0, 2).flatMap((w, i) => [...new Set(w)].filter((c) => !"AEIOU".includes(c)).map((c) => `${i}${c}`)).join(","),
      words.map((_, i) => `${i}Q,${i}Z,${i}XXXXX`).join(","),
      "",
    ];
  }
  if (p.type === "swapword") {
    const all = swapsTo(String(p["start"]), String(p["solution"]));
    const enc = (l: readonly (readonly [number, number])[]) => l.map((s) => s.join("-")).join(",");
    return [enc(all), enc(all.slice(0, Math.ceil(all.length / 2))), enc([[0, 1], [1, 2], [2, 3], [0, 1], ...all.slice(0, 3)]), ""];
  }
  if (p.type === "tilegrid") {
    const sol = strings("solution");
    const size = tileGridSize(p as never);
    let n = 0;
    const part = sol.map((c) => (c && n++ < 7 ? c : ""));
    const heap = Array.from({ length: size * size }, (_, i) => strings("tray")[i] ?? "");
    return [encodeTileGrid([...sol], size), encodeTileGrid(part, size), encodeTileGrid(heap, size), ""];
  }
  if (p.type === "wordsmith") {
    const words = ((p["words"] as { word: string }[] | undefined) ?? []).map((w) => w.word);
    return [words.slice(0, 40).join(","), [...words].reverse().slice(0, 12).join(","), `${words.slice(0, 3).join(",")},NOTAWORD,${words[0] ?? ""}`, ""];
  }
  if (p.type === "wordhunt") {
    const words = (p["words"] as { word: string; path: number[] }[] | undefined) ?? [];
    const enc = (list: typeof words) => list.map((w) => `${w.word}:${w.path.join("-")}`).join(",");
    return [enc(words.slice(0, 60)), `${enc(words.slice(0, 8))},!0-1-2-3,!5-4-3-2`, enc([...words].reverse().slice(0, 5)), ""];
  }
  if (p.type === "wordsearch") {
    const placements = (p["placements"] as { cells: number[] }[] | undefined) ?? [];
    const bonus = p["bonus"] as { cells: number[] } | undefined;
    const sel = (list: number[][]) => list.map((c) => `${c[0]}.${c[c.length - 1]}`).join(",");
    return [sel([...placements.map((x) => x.cells), ...(bonus ? [bonus.cells] : [])]), sel(placements.slice(0, 3).map((x) => [...x.cells].reverse())), sel([[0, 1, 2], ...placements.slice(0, 1).map((x) => x.cells)]), ""];
  }
  if (p.type === "wordthief") {
    const moves = thiefOracle(p as unknown as WordThiefPuzzleData);
    return [encodeThiefLog(moves), encodeThiefLog(moves.slice(0, 4)), encodeThiefLog(moves.map((m) => ({ ...m, t: Math.max(0, m.t - 4000) }))), ""];
  }
  return [""];
}

export function wordPlayDealFor(type: string, level: string, seed: number): AnyPuzzle {
  return withSeededRandom(seed, () => generatePuzzle(type as never, { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as AnyPuzzle;
}

if (import.meta.main) {
  const out = process.argv[2];
  if (!out) throw new Error("usage: bun scripts/word-play-record.ts <out.json.gz>");
  const cases: { type: string; level: string; seed: number; puzzle: AnyPuzzle; grades: { answer: string; ms: number; score: number; isCorrect: boolean; extra: unknown }[] }[] = [];
  for (const type of WORD_PLAY_TYPES)
    for (const level of WORD_PLAY_LEVELS)
      for (const seed of WORD_PLAY_SEEDS) {
        const puzzle = wordPlayDealFor(type, level, seed);
        const grades = legacyWordAnswers(puzzle).flatMap((answer) =>
          [0, 30_000, 62_000].map((ms) => {
            const g = gradeAnswer(puzzle, answer, ms);
            return { answer, ms, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null };
          }),
        );
        cases.push({ type, level, seed, puzzle, grades });
      }
  writeFileSync(out, gzipSync(JSON.stringify({ recordedOn: "73e2e2bc", cases })));
  console.log(`wrote ${cases.length} deals, ${cases.reduce((n, c) => n + c.grades.length, 0)} grades to ${out}`);
  for (const t of WORD_PLAY_TYPES) console.log(t, cases.filter((c) => c.type === t).map((c) => c.grades.map((g) => g.score).join("/")).slice(0, 6).join("  "));
}

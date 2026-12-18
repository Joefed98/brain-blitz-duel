/**
 * Records flood-wide-check's legacy fixture (scripts/fixtures/flood-wide-legacy.json.gz): on the base commit f2d73cc2
 * (before floodWideRev 1, the redesign's 10-wide boards), Colour Flood's deal at every level for a set of seeds, and
 * the server's grade of a spread of answers on each (the par route and its prefixes, a greedy player, blind colour
 * cycles, a seeded random player, taps past the limit) at three receipt times. flood-wide-check deals with the
 * `floodPreWide` pin and regrades every case, failing on any difference.
 *
 *   bun scripts/flood-wide-legacy-record.ts [--out=<path>]   (run it in a worktree at the base, then copy the file over)
 *
 * It uses only modules that exist at the base.
 */
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeFloodMoves, floodApply, floodColoursOf, floodColsOf, floodSolved, regionCells } from "../src/lib/duel/flood";
import type { FloodPuzzleData } from "../src/lib/duel/types";

export const FLOOD_WIDE_LEGACY_LEVELS = ["normal", "easy", "hard", "expert"] as const;
export const FLOOD_WIDE_LEGACY_SEEDS = Array.from({ length: 16 }, (_, i) => 4100 + i * 7);
export const FLOOD_WIDE_LEGACY_MS = [45_000, 18_000, 0];

export interface FloodLegacyDeal {
  level: (typeof FLOOD_WIDE_LEGACY_LEVELS)[number];
  seed: number;
  puzzle: FloodPuzzleData;
  cases: { label: string; answer: string; msLeft: number; score: number; isCorrect: boolean; extra: string }[];
}

/** The deal under test: Normal as a room deals it (seeded), a level with the room seed as its bank seed. */
export function floodLegacyDeal(level: FloodLegacyDeal["level"], seed: number): FloodPuzzleData {
  return withSeededRandom(seed, () => generatePuzzle("flood", level === "normal" ? { bankSeed: seed } : { level, bankSeed: seed })) as FloodPuzzleData;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

/** A player tapping a colour that joins something: the largest growth (greedy) or a random one. */
export function floodPlayer(p: FloodPuzzleData, mode: "greedy" | "random", seed = 1, cap = 60): number[] {
  const cols = floodColsOf(p);
  const colours = floodColoursOf(p);
  const r = rng(seed);
  let g = [...p.grid];
  const out: number[] = [];
  while (!floodSolved(g) && out.length < cap) {
    const now = regionCells(g, cols).length;
    const opts: { c: number; n: number }[] = [];
    for (let c = 0; c < colours; c++) {
      if (c === g[0]) continue;
      const n = regionCells(floodApply(g, c, cols, colours), cols).length;
      if (n > now) opts.push({ c, n });
    }
    if (!opts.length) break;
    const pick = mode === "greedy" ? opts.reduce((a, b) => (b.n > a.n ? b : a)) : opts[Math.floor(r() * opts.length)]!;
    g = floodApply(g, pick.c, cols, colours);
    out.push(pick.c);
  }
  return out;
}

/** The answers graded on each deal. */
export function floodLegacyAnswers(p: FloodPuzzleData, seed: number): { label: string; moves: number[] }[] {
  const colours = floodColoursOf(p);
  const route = p.solution ?? [];
  const out: { label: string; moves: number[] }[] = [{ label: "none", moves: [] }, { label: "par", moves: route }];
  for (const k of [1, Math.floor(route.length / 2), route.length - 1]) out.push({ label: `par-prefix-${k}`, moves: route.slice(0, k) });
  out.push({ label: "par-undo", moves: [...route.slice(0, 2), -1, ...route.slice(1)] });
  out.push({ label: "greedy", moves: floodPlayer(p, "greedy") });
  for (let k = 0; k < 3; k++) out.push({ label: `random-${k}`, moves: floodPlayer(p, "random", seed * 31 + k) });
  for (let start = 0; start < colours; start++) {
    const order = Array.from({ length: colours }, (_, k) => (start + k) % colours);
    out.push({ label: `cycle-${start}`, moves: Array.from({ length: 60 }, (_, i) => order[i % colours]!) });
  }
  return out;
}

if (import.meta.main) {
  const outArg = process.argv.find((a) => a.startsWith("--out="));
  const out = outArg ? outArg.slice(6) : new URL("./fixtures/flood-wide-legacy.json.gz", import.meta.url).pathname;
  const deals: FloodLegacyDeal[] = [];
  for (const level of FLOOD_WIDE_LEGACY_LEVELS) {
    for (const seed of FLOOD_WIDE_LEGACY_SEEDS) {
      const puzzle = floodLegacyDeal(level, seed);
      const cases: FloodLegacyDeal["cases"] = [];
      for (const { label, moves } of floodLegacyAnswers(puzzle, seed)) {
        const answer = encodeFloodMoves(moves);
        for (const msLeft of FLOOD_WIDE_LEGACY_MS) {
          const g = gradeAnswer(puzzle, answer, msLeft);
          cases.push({ label, answer, msLeft, score: g.score, isCorrect: g.isCorrect, extra: JSON.stringify(g.extra ?? null) });
        }
      }
      deals.push({ level, seed, puzzle, cases });
    }
  }
  writeFileSync(out, gzipSync(JSON.stringify(deals)));
  console.log(`wrote ${out}: ${deals.length} deals, ${deals.reduce((n, d) => n + d.cases.length, 0)} graded answers`);
}

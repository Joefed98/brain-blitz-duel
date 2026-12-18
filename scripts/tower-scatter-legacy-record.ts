/**
 * Records tower-scatter-check's legacy fixture (scripts/fixtures/tower-scatter-legacy.json.gz): on a checkout from before
 * Hanoi's scattered start (towerRev 2, src/lib/duel/towerScatter.ts; recorded on f2d73cc2), Hanoi's deal at every level
 * on a few seeds, and the grades of a set of answers built from each dealt puzzle alone (the shortest route whole and
 * in part, the route with wasted moves, a seeded random walk, an illegal move, nothing). tower-scatter-check deals the
 * same seeds with the scattered start pinned off and regrades every stored answer, and fails on any difference, so the
 * stamps before deal, replay and grade exactly as before.
 *
 *   bun scripts/tower-scatter-legacy-record.ts [--out=<path>]   (run it in a worktree of the base, then copy the file over)
 *
 * It uses only modules that exist on the base.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { decodeTowerMoves, encodeTowerMoves, towerCanMove, towerPegsFrom, towerApply, type TowerMove } from "../src/lib/duel/tower";
import type { PuzzleData } from "../src/lib/duel/types";

export const LEGACY_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export const LEGACY_SEEDS = [7101, 7102, 7103, 7104, 7105, 7106];

export interface LegacyGrade {
  label: string;
  answer: string;
  msLeft: number;
  score: number;
  isCorrect: boolean;
  extra: unknown;
}
export interface LegacyDeal {
  level: string;
  seed: number;
  puzzle: PuzzleData;
  grades: LegacyGrade[];
}

export function legacyDeal(level: string, seed: number): PuzzleData {
  return withSeededRandom(seed, () => generatePuzzle("tower", level === "normal" ? {} : { level: level as never }));
}

/** A seeded walk of legal moves from the start (the same on any checkout). */
function randomWalk(start: number[][], steps: number, seed: number): TowerMove[] {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let pegs = towerPegsFrom(start);
  const moves: TowerMove[] = [];
  for (let i = 0; i < steps * 20 && moves.length < steps; i++) {
    const from = Math.floor(rnd() * pegs.length);
    const to = Math.floor(rnd() * pegs.length);
    if (!towerCanMove(pegs, from, to)) continue;
    pegs = towerApply(pegs, from, to);
    moves.push({ from, to });
  }
  return moves;
}

/** The answers graded for one dealt puzzle (built from the puzzle alone, so any checkout rebuilds the same). */
export function legacyAnswers(p: PuzzleData, seed: number): { label: string; answer: string; msLeft: number }[] {
  if (p.type !== "tower") return [];
  const route = decodeTowerMoves(p.solution ?? "");
  const cut = (k: number) => encodeTowerMoves(route.slice(0, k));
  const n = route.length;
  const back = route[0] ? [route[0], { from: route[0].to, to: route[0].from }] : [];
  const wasted = encodeTowerMoves([...back, ...back, ...route]);
  const walk = randomWalk(p.start ?? [], 30, seed);
  return [
    { label: "route, early", answer: cut(n), msLeft: 60_000 },
    { label: "route, late", answer: cut(n), msLeft: 4_000 },
    { label: "route + waste", answer: wasted, msLeft: 20_000 },
    { label: "quarter", answer: cut(Math.floor(n / 4)), msLeft: 0 },
    { label: "half", answer: cut(Math.floor(n / 2)), msLeft: 0 },
    { label: "three quarters", answer: cut(Math.floor((3 * n) / 4)), msLeft: 0 },
    { label: "one short", answer: cut(n - 1), msLeft: 0 },
    { label: "random walk", answer: encodeTowerMoves(walk), msLeft: 0 },
    { label: "walk then route half", answer: encodeTowerMoves([...walk.slice(0, 6), ...walk.slice(0, 6).reverse().map((m) => ({ from: m.to, to: m.from })), ...route.slice(0, Math.floor(n / 2))]), msLeft: 0 },
    { label: "illegal first", answer: "0>0,3>2,1>2", msLeft: 0 },
    { label: "nothing", answer: "", msLeft: 0 },
  ];
}

export function gradeOf(p: PuzzleData, answer: string, msLeft: number): Omit<LegacyGrade, "label" | "answer" | "msLeft"> {
  const g = gradeAnswer(p, answer, msLeft);
  return { score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null };
}

if (import.meta.main) {
  const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/tower-scatter-legacy.json.gz";
  const deals: LegacyDeal[] = [];
  for (const level of LEGACY_LEVELS)
    for (const seed of LEGACY_SEEDS) {
      const puzzle = legacyDeal(level, seed);
      const grades = legacyAnswers(puzzle, seed).map((a) => ({ ...a, ...gradeOf(puzzle, a.answer, a.msLeft) }));
      deals.push({ level, seed, puzzle, grades });
    }
  writeFileSync(out, gzipSync(JSON.stringify({ recordedOn: process.env.RECORDED_ON ?? "", deals })));
  console.log(`wrote ${out}: ${deals.length} deals, ${deals.reduce((s, d) => s + d.grades.length, 0)} grades`);
}

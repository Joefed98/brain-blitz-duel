/**
 * Turns what capture.ts kept into cases for measure.mjs: puzzle answers as they were sent, and an arcade game's perfect
 * runs put back on a dealt puzzle of the same level (its seed swapped in). measure.mjs prints the score beside `want`, so
 * a run that did not belong to that puzzle shows.
 *
 *   bun scripts/server-cost/captured.ts <out.json> <capture.json…>      (an arcade capture is named <type>.json)
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../../src/lib/duel/catalogue";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import type { PuzzleType } from "../../src/lib/duel/types";
import { LEVELS, type Level } from "../../src/lib/levels/levels";
import { simFor } from "./games";

const [out, ...files] = process.argv.slice(2);
const cases: any[] = [];
const counts = new Map<string, number>();
const stamps = (p: any) => Object.entries(p).filter(([k, v]) => /Rev$/.test(k) && k !== "tieRev" && typeof v === "number").sort().join();
const today = new Map<string, string>();
const live = (p: any, level: Level) => {
  const key = `${p.type}/${level}`;
  if (!today.has(key)) today.set(key, stamps(generatePuzzle(p.type, { level, bankSeed: 1 })));
  return today.get(key) === stamps(p);
};
const add = (type: PuzzleType, level: Level, c: any) => {
  const key = `${type}/${level}`;
  const deal = counts.get(key) ?? 0;
  if (deal >= 4) return;
  counts.set(key, deal + 1);
  cases.push({ type, category: puzzleInfo(type).category, level, deal, ...c });
};
for (const file of files!) {
  const type = basename(file, ".json") as PuzzleType;
  for (const c of JSON.parse(readFileSync(file, "utf8"))) {
    if (c.fn === "gradeAnswer") {
      const p = c.args[0];
      const level = (p.level ?? "normal") as Level;
      if (!ACTIVE_PUZZLE_TYPES.includes(p.type) || !LEVELS.includes(level) || !live(p, level)) continue;
      const arcade = puzzleInfo(p.type).category === "arcade";
      const sim = arcade ? simFor(p) : null;
      add(p.type, level, { kind: arcade ? "perfect" : "check", puzzle: p, answer: c.args[1], msRemaining: c.args[2], extra: c.args[3], score: c.score, runTicks: sim?.game.runTicks });
    } else if (ACTIVE_PUZZLE_TYPES.includes(type) && c.score > 0) {
      const level = (c.args.slice(2).find((a: unknown) => LEVELS.includes(a as Level)) ?? "normal") as Level;
      const puzzle: any = generatePuzzle(type, { level, bankSeed: 1 });
      const revs = c.args.slice(2).filter((a: unknown) => typeof a === "number");
      if (!("seed" in puzzle) || (revs.length && !revs.some((r: number) => Object.values(puzzle).includes(r)))) continue;
      add(type, level, { kind: "perfect", puzzle: { ...puzzle, seed: c.args[0] }, answer: c.args[1], score: c.score, ticks: c.ticks, runTicks: simFor(puzzle)?.game.runTicks });
    }
  }
}
writeFileSync(out!, JSON.stringify(cases));
console.log(`${cases.length} captured cases: ${[...counts].map(([k, n]) => `${k} ${n}`).join(", ")}`);

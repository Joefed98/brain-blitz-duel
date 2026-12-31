/**
 * Records Hover rounds on every stamp before hoverRev 17 (scripts/fixtures/hoverSkim-legacy.json.gz), graded by the code it is run on:
 * run on the commit before hoverRev 17 (e7e7076d3) in a worktree of its own, so hoverSkim-legacy-check can prove those rounds replay and
 * score exactly as they did. Never re-record it on later code.
 *
 *   bun scripts/hoverSkim-legacy-record.ts <out.json.gz>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { encodeInputEvents } from "../src/lib/arcade/engine";
import { HR_BOOST, HR_INPUT, HR_TAP } from "../src/lib/arcade/hoverRace";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { HOVER16_DEALS } from "../src/lib/duel/hoverDealV16.server";
import { hoverRaceOracleRun, hoverRacePlay } from "./hoverRace-oracle";

/** The whole graded result as stored, less the time the replay took on this machine. */
export function legacyGrade(puzzle: object, answer: string): object {
  const g = JSON.parse(JSON.stringify(gradeAnswer(puzzle as never, answer, 0))) as { extra?: { diag?: { replayMs?: number } } };
  delete g.extra?.diag?.replayMs;
  return g;
}

const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const dice = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
if (import.meta.main) {
  const rows: { puzzle: object; answer: string; graded: object }[] = [];
  const quiet = console.error;
  const quietWarn = console.warn;
  console.error = console.warn = () => {};
  const add = (puzzle: object, answer: string) => {
    rows.push({ puzzle, answer, graded: legacyGrade(puzzle, answer) });
  };
  const withLevel = (p: object, level: string) => (level === "normal" ? p : { ...p, level });
  // hoverRev 16: a clean flight, one with taps missing, one of taps at random with a boost or two, on six dealt seeds a level.
  for (const level of LEVELS) for (const seed of HOVER16_DEALS[level].slice(20, 26)) {
    const puzzle = withLevel({ type: "hover", seed, hoverRev: 16, timeLimitMs: 96_000, speedPar: 1, puzzleScoreRev: 3 }, level);
    const clean = hoverRaceOracleRun(seed, level)!;
    add(puzzle, clean.raw);
    add(puzzle, hoverRacePlay(seed, level, clean.events.filter((_, i) => i % 5 !== 2)).raw);
    const r = dice(seed);
    const wild = [];
    for (let t = 180 + Math.floor(r() * 20); t < 5_500; t += 14 + Math.floor(r() * 26)) wild.push({ t, k: HR_INPUT, a: r() < 0.04 ? HR_BOOST : HR_TAP, b: 0, c: 0, d: 0 });
    add(puzzle, `${seed}|0|${encodeInputEvents(wild)}|5580|`);
  }
  // The older stamps: taps at a steady beat and at random, at every level.
  for (const rev of [undefined, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) for (const level of LEVELS) for (let n = 0; n < 3; n++) {
    const seed = 7_919 * (n + 1) + 31 * (rev ?? 1);
    const r = dice(seed + LEVELS.indexOf(level));
    const taps: number[] = [];
    for (let t = 20; t < 3_590; t += n === 0 ? 33 : 24 + Math.floor(r() * 18)) taps.push(t);
    add(withLevel({ type: "hover", seed, ...(rev ? { hoverRev: rev } : {}), speedPar: 1, puzzleScoreRev: 3 }, level), `${seed}|0|${taps.join(",")}|3600|`);
  }
  // The stored good runs (replay-runs.json), each on its own stamp at every level.
  for (const run of (JSON.parse(readFileSync(new URL("./fixtures/replay-runs.json", import.meta.url), "utf8")) as { runs: { type: string; puzzle: { hoverRev: number }; answer: string }[] }).runs)
    if (run.type === "hover" && run.puzzle.hoverRev < 17) for (const level of LEVELS) add(withLevel(run.puzzle, level), run.answer);
  console.error = quiet;
  console.warn = quietWarn;
  writeFileSync(process.argv[2]!, gzipSync(JSON.stringify(rows), { level: 9 }));
  console.log(`${rows.length} rounds, scores ${JSON.stringify([...new Set(rows.map((x) => (x.graded as { score: number }).score))].sort((a, b) => a - b))}`);
}

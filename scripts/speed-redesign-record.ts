/**
 * Records the Speed redesign's legacy fixture (scripts/fixtures/speed-redesign-legacy.json.gz): run on the base the
 * redesign branched from (#729's head f2d73cc2, a git worktree), never on the branch. For each Speed game it deals the
 * stamps that tree deals (Normal and every level) on fixed seeds, plays seeded answers through the real grader and keeps
 * the puzzle, the answer and what the server stored. speed-redesign-check regrades every entry on the branch and fails
 * on any difference.
 *
 *   cd <base worktree> && bun <branch>/scripts/speed-redesign-record.ts --out=<branch>/scripts/fixtures/speed-redesign-legacy.json.gz [games…]
 *
 * With games named, only those sections are recorded and merged into the existing file.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { resolve } from "node:path";

const root = process.cwd();
const imp = (p: string) => import(resolve(root, p));

const args = process.argv.slice(2);
const out = args.find((a) => a.startsWith("--out="))?.slice(6);
if (!out) throw new Error("--out=<file> is required");
const games = args.filter((a) => !a.startsWith("--"));

import { ascendTaps, flashTaps, type LegacyEntry } from "./speed-redesign-lib";

const LEVELS = ["easy", "normal", "hard", "expert"] as const;

async function main() {
  const { generatePuzzle } = await imp("src/lib/duel/generate.server.ts");
  const { gradeAnswer } = await imp("src/lib/duel/gradeAnswer.server.ts");
  const { withSeededRandom } = await imp("src/lib/duel/random.ts");
  const { encodeNumberTaps, encodeTapTimes } = await imp("src/lib/duel/tapLog.ts");
  const entries: LegacyEntry[] = [];
  const want = (g: string) => games.length === 0 || games.includes(g);
  const grade = (game: string, level: string, seed: number, puzzle: unknown, answer: string, msRemaining = 0) => {
    const g = gradeAnswer(puzzle, answer, msRemaining);
    entries.push({ game, level, seed, puzzle, answer, msRemaining, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null });
  };
  if (want("reaction")) {
    for (const level of LEVELS)
      for (let seed = 1; seed <= 12; seed++) {
        const puzzle = withSeededRandom(seed * 101 + 3, () => generatePuzzle("reaction", level === "normal" ? {} : { level }));
        grade("reaction", level, seed, puzzle, encodeTapTimes(flashTaps(puzzle, seed)));
      }
  }
  if (want("numhunt")) {
    for (const level of LEVELS)
      for (let seed = 1; seed <= 10; seed++) {
        const puzzle = withSeededRandom(seed * 101 + 3, () => generatePuzzle("numhunt", level === "normal" ? {} : { level }));
        const taps = ascendTaps(puzzle, seed);
        grade("numhunt", level, seed, puzzle, encodeNumberTaps(taps), Math.max(0, 60_000 - (taps[taps.length - 1]?.t ?? 0)));
      }
  }
  let all = entries;
  if (games.length && existsSync(out!)) {
    const prev = JSON.parse(gunzipSync(readFileSync(out!)).toString()) as { entries: LegacyEntry[] };
    all = [...prev.entries.filter((e) => !games.includes(e.game)), ...entries];
  }
  writeFileSync(out!, gzipSync(JSON.stringify({ recordedOn: process.env.RECORDED_ON ?? "base", entries: all })));
  console.log(`recorded ${entries.length} entries (${all.length} in the file) to ${out}`);
}

await main();

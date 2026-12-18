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

import { ascendTaps, bonkRun, clayRun, flashTaps, tenfallRun, type LegacyEntry } from "./speed-redesign-lib";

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
  if (want("tendrop")) {
    const m = { sim: await imp("src/lib/arcade/tenDrop.ts"), engine: await imp("src/lib/arcade/engine.ts"), diag: await imp("src/lib/arcade/diagnostics.ts"), duel: await imp("src/lib/duel/tenDrop.ts") };
    const { setDealPin } = await imp("src/lib/duel/dealEra.ts");
    // The dealt stamp at every level, then Normal on the two stamps before it (D3's and the Speed overhaul's pins).
    const eras: [string, string | null][] = [...LEVELS.map((l) => [l, null] as [string, string | null]), ["normal", "preD3Speed"], ["normal", "preSpeedOverhaul"]];
    for (const [level, pin] of eras)
      for (let seed = 0; seed < 8; seed++) {
        const was = pin ? setDealPin(pin, true) : false;
        try {
          const puzzle = withSeededRandom(seed * 101 + 3, () => generatePuzzle("tendrop", level === "normal" ? {} : { level }));
          grade("tendrop", pin ? `${level}+${pin}` : level, seed, puzzle, tenfallRun(m, puzzle, seed));
        } finally {
          if (pin) setDealPin(pin, was);
        }
      }
  }
  if (want("whack")) {
    const m = { sim: await imp("src/lib/arcade/whack.ts"), engine: await imp("src/lib/arcade/engine.ts"), diag: await imp("src/lib/arcade/diagnostics.ts"), duel: await imp("src/lib/duel/whack.ts") };
    const { setDealPin } = await imp("src/lib/duel/dealEra.ts");
    // The dealt stamp at every level (whackRev 6), then Normal on the stamps before it (Overcharge's and D3's pins).
    const eras: [string, string | null][] = [...LEVELS.map((l) => [l, null] as [string, string | null]), ["normal", "whackPreOvercharge"], ["normal", "preD3Speed"]];
    for (const [level, pin] of eras)
      for (let seed = 0; seed < 8; seed++) {
        const was = pin ? setDealPin(pin, true) : false;
        try {
          const puzzle = withSeededRandom(seed * 101 + 3, () => generatePuzzle("whack", level === "normal" ? {} : { level }));
          grade("whack", pin ? `${level}+${pin}` : level, seed, puzzle, bonkRun(m, puzzle, seed));
        } finally {
          if (pin) setDealPin(pin, was);
        }
      }
  }
  if (want("clayshoot")) {
    const m = { sim: await imp("src/lib/arcade/clayShoot.ts"), engine: await imp("src/lib/arcade/engine.ts"), diag: await imp("src/lib/arcade/diagnostics.ts"), duel: await imp("src/lib/duel/clayShoot.ts") };
    const { setDealPin } = await imp("src/lib/duel/dealEra.ts");
    // The dealt stamp at every level (clayRev 12), then Normal on the stamps before it (Overcharge's and D3's pins).
    const eras: [string, string | null][] = [...LEVELS.map((l) => [l, null] as [string, string | null]), ["normal", "clayPreOvercharge"], ["normal", "preD3Speed"]];
    for (const [level, pin] of eras)
      for (let seed = 0; seed < 8; seed++) {
        const was = pin ? setDealPin(pin, true) : false;
        try {
          const puzzle = withSeededRandom(seed * 101 + 3, () => generatePuzzle("clayshoot", level === "normal" ? {} : { level }));
          grade("clayshoot", pin ? `${level}+${pin}` : level, seed, puzzle, clayRun(m, puzzle, seed));
        } finally {
          if (pin) setDealPin(pin, was);
        }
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

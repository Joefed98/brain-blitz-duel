/** Shared by the Word gameplay build's checks (22 Dec 2026): the assertion counter, deals and grades. Script-only. */
import { withDealOptions } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { TimelineRecorder } from "../src/lib/duel/standard/timeline";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";

export const PLAY_LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];

export function checker(name: string) {
  let passed = 0;
  const failures: string[] = [];
  return {
    ok(cond: unknown, message: string) {
      if (cond) passed++;
      else failures.push(message);
    },
    done() {
      for (const f of failures.slice(0, 30)) console.log(`FAIL ${f}`);
      console.log(`${name}: ${passed} passed, ${failures.length} failed`);
      if (failures.length) process.exit(1);
    },
  };
}

/** A room's deal before the level pace (2 Jan 2027: level-pace-check has the deals since), the seed also fixing anything a deal draws freely. */
export function playDeal<T extends PuzzleType>(type: T, level: Level, seed: number): Extract<PuzzleData, { type: T }> {
  return withDealOptions({ pins: ["preLevelPace"] }, () => withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, ...(level === "normal" ? {} : { level }) }))) as Extract<PuzzleData, { type: T }>;
}

/** The server's grade of an answer finished at `usedMs` on the round clock. */
export function gradeAt(p: PuzzleData & { timeLimitMs?: number }, answer: string, usedMs: number, limitMs: number) {
  return gradeAnswer(p, answer, Math.max(0, limitMs - usedMs));
}

/** The answer with its draft timeline, as the phone sends it. */
export function withDrafts(drafts: readonly { answer: string; atMs: number }[]): string {
  const rec = new TimelineRecorder();
  for (const d of drafts) rec.note(d.answer, d.atMs);
  return rec.attach(drafts[drafts.length - 1]?.answer ?? "");
}

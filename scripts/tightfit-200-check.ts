/**
 * Tight Fit (Dec 2026, tightFitRev 1): every dealt deal reaches 200 through the server's own path, at every level.
 *
 * Each deal is the room's (generate.server.ts `generatePuzzle` from a room seed at the level: the stored puzzle); its public half
 * (secrets.ts `splitPuzzle`) is what the phone gets. The turns of each wall are searched for on the public walls alone (tightfit.ts `tfSolve`).
 * That log, played as a phone plays it on the PUBLIC half (scripts/tightfit-run.ts) and sent with its checkpoints, is graded by
 * `gradeAnswer` (the server's single entry): it must score 200 and count as a win. Then: no input scores 0, a claimed 200 on an
 * idle log is not believed, unhurried and wasteful runs each cost what they should, and a log with an event out of range is refused.
 *
 *   bun scripts/tightfit-200-check.ts                  60 room seeds a level
 *   CHECKS_FULL=1 bun scripts/tightfit-200-check.ts    400 room seeds a level
 */
import { TIGHT_FIT_LEVEL_SPECS, TIGHT_FIT_LEVELS, TIGHT_FIT_REV } from "../src/lib/arcade/tightfit";
import { tfPairFault, tfWallFault, tfWinEvents } from "../src/lib/arcade/tightfitDeal";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { decodeTightFitRun, encodeTightFitRun, type TightFitPuzzleData } from "../src/lib/duel/tightfit";
import type { PuzzleData } from "../src/lib/duel/types";
import { tightFitLog, tightFitPhoneRun } from "./tightfit-run";

const SEEDS = process.env["CHECKS_FULL"] === "1" ? 400 : 60;
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const LEFT = 500;
const deal = (roomSeed: number, level: (typeof TIGHT_FIT_LEVELS)[number]) => generatePuzzle("tightfit", { bankSeed: roomSeed, ...(level !== "normal" ? { level } : {}) }) as TightFitPuzzleData;

for (const level of TIGHT_FIT_LEVELS) {
  let at200 = 0;
  for (let i = 0; i < SEEDS; i++) {
    const roomSeed = 0x7166 + i * 7919;
    const at = `${level} ${roomSeed}`;
    const stored = deal(roomSeed, level);
    const pub = splitPuzzle(stored as PuzzleData).pub as unknown as TightFitPuzzleData;
    ok(stored.type === "tightfit" && stored.tightFitRev === TIGHT_FIT_REV, `${at}: dealt on tightFitRev ${TIGHT_FIT_REV}`);
    ok((stored.level ?? "normal") === level && (level !== "normal" || !("level" in stored)), `${at}: dealt at its level (a Normal deal carries none)`);
    ok(JSON.stringify(pub.walls) === JSON.stringify(stored.walls), `${at}: the phone gets every wall`);
    if (i < 4) ok(JSON.stringify(deal(roomSeed, level)) === JSON.stringify(stored), `${at}: the same room seed deals the same round`);
    stored.walls.forEach((wall, n) => {
      if (wall.pair === 2) return;
      const fault = wall.pair ? tfPairFault(wall, stored.walls[n + 1]!, TIGHT_FIT_LEVEL_SPECS[level]) : tfWallFault(wall, TIGHT_FIT_LEVEL_SPECS[level]);
      ok(fault === null, `${at}: wall ${n + 1} keeps its level's rules (${fault})`);
    });
    // At a person's pace: a second's look at every wall, then a swipe every fifth of a second.
    const run = tightFitPhoneRun(pub, tightFitLog(pub, 60));
    const g = gradeAnswer(stored as PuzzleData, run.answer, LEFT);
    if (g.score === 200 && g.isCorrect) at200++;
    else ok(false, `${at}: the winning log scores 200 through gradeAnswer (got ${g.score}, ${JSON.stringify(g.extra)})`);
    const idle = tightFitPhoneRun(pub, []);
    ok(gradeAnswer(stored as PuzzleData, idle.answer, LEFT).score === 0, `${at}: no input scores 0`);
    const d = decodeTightFitRun(idle.answer);
    ok(d !== null && gradeAnswer(stored as PuzzleData, encodeTightFitRun({ ...d, claimedScore: 200 }), LEFT).score === 0, `${at}: a claimed 200 on an idle log is not believed`);
    if (i < 6) {
      // Never charging: every wall, no wasted turn, and little or nothing for speed.
      const slow = gradeAnswer(stored as PuzzleData, tightFitPhoneRun(pub, tightFitLog(pub, 4, (t, n) => tfWinEvents(pub.walls, n, t).slice(0, -1))).answer, LEFT);
      ok(slow.score >= 180 && slow.score < 200 && slow.isCorrect, `${at}: every wall, never charging, is below 200 and still a win (got ${slow.score})`);
      // Four spins more than it needs at every wall: they come back to where they were.
      const waste = gradeAnswer(stored as PuzzleData, tightFitPhoneRun(pub, tightFitLog(pub, 4, (t, n) => [0, 1, 2, 3].map((q) => ({ t: t + q * 8, k: 7, a: 4, b: 0, c: 0 })).concat(tfWinEvents(pub.walls, n, t + 32) as never))).answer, LEFT);
      ok(waste.score === 140 && waste.isCorrect, `${at}: four wasted turns a wall lose the whole of No wasted turns (got ${waste.score})`);
    }
  }
  ok(at200 === SEEDS, `${level}: ${at200}/${SEEDS} room deals reach 200`);
  console.log(`  tightfit ${level}: ${at200}/${SEEDS} room deals reach 200 through gradeAnswer`);
}

// An event out of range is refused (rejectInvalidInputs): the run earns nothing.
{
  const stored = deal(0x7166, "normal");
  const bad = tightFitLog(stored).map((e, i) => (i === 1 ? { ...e, a: 9999 } : e));
  const g = gradeAnswer(stored as PuzzleData, tightFitPhoneRun(stored, bad).answer, LEFT);
  ok(g.score === 0, `an event out of range is refused (got ${g.score})`);
}

console.log(`${failed ? "FAIL" : "PASS"}: tightfit-200-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

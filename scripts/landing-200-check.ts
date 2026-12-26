/**
 * Landing Lights (Dec 2026, landingRev 1; landingRev 2 since 22 Dec 2026): every dealt deal reaches 200 through the server's own path, at every level.
 *
 * Each deal is the room's (generate.server.ts `generatePuzzle` from a room seed at the level: the stored puzzle); its
 * public half (secrets.ts `splitPuzzle`) is what the phone gets. The deal is built with its planner's drag log
 * (lib/arcade/landingDeal.ts, rebuilt here from the stored seed and level: the deal is a pure function of them), which
 * lands every plane with no close call and no diversion. That log, played as a phone plays it on the PUBLIC half
 * (scripts/landing-run.ts) and sent with its checkpoints, is graded by `gradeAnswer` (the server's single entry): it must
 * score 200 and count as a win. Then: no input scores 0, a run stopped half way (planes left to fly on) stays below 200,
 * a claimed score of 200 on an idle log is not believed, and a log with an event out of range is flagged.
 *
 *   bun scripts/landing-200-check.ts            30 room seeds a level
 *   CHECKS_FULL=1 bun scripts/landing-200-check.ts   200 room seeds a level
 */
import { dealLanding } from "../src/lib/arcade/landingDeal";
import { LANDING_LEVELS, LANDING_REV, landingLevelSpec, LL_RUN_TICKS } from "../src/lib/arcade/landing";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { decodeLandingRun, encodeLandingRun, LANDING_TIME_MS, type LandingPuzzleData } from "../src/lib/duel/landing";
import type { PuzzleData } from "../src/lib/duel/types";
import { landingPhoneRun } from "./landing-run";

const FULL = process.env["CHECKS_FULL"] === "1";
const SEEDS = FULL ? 200 : 30;
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const ROOM_SEEDS = Array.from({ length: SEEDS }, (_, i) => 0x4c11 + i * 7919);
const left = LANDING_TIME_MS - LL_RUN_TICKS * (1000 / 60) - 500;

for (const level of LANDING_LEVELS) {
  let at200 = 0;
  for (const roomSeed of ROOM_SEEDS) {
    const stored = generatePuzzle("landing", { bankSeed: roomSeed, ...(level !== "normal" ? { level } : {}) }) as LandingPuzzleData;
    const pub = splitPuzzle(stored as PuzzleData).pub as unknown as LandingPuzzleData;
    ok(stored.type === "landing" && stored.landingRev === LANDING_REV, `${level} ${roomSeed}: dealt on landingRev ${LANDING_REV}`);
    ok((stored.level ?? "normal") === level && (level !== "normal" || !("level" in stored)), `${level} ${roomSeed}: dealt at its level (a Normal deal carries none)`);
    ok(JSON.stringify(pub.arrivals) === JSON.stringify(stored.arrivals), `${level} ${roomSeed}: the phone gets the whole schedule`);
    const again = generatePuzzle("landing", { bankSeed: roomSeed, ...(level !== "normal" ? { level } : {}) }) as LandingPuzzleData;
    ok(JSON.stringify(again) === JSON.stringify(stored), `${level} ${roomSeed}: the same room seed deals the same round`);
    const deal = dealLanding(stored.seed, level, LANDING_REV);
    ok(JSON.stringify(deal.arrivals) === JSON.stringify(stored.arrivals), `${level} ${roomSeed}: the planner's deal is the stored schedule`);
    const run = landingPhoneRun(pub, deal.events);
    const g = gradeAnswer(stored as PuzzleData, run.answer, left);
    const ex = g.extra as Record<string, unknown>;
    if (g.score === 200 && g.isCorrect) at200++;
    else ok(false, `${level} ${roomSeed}: the planner's run scores 200 through gradeAnswer (got ${g.score}, ${JSON.stringify(ex)})`);
    ok(Number(ex["pts"]) >= landingLevelSpec(level).goal && Number(ex["close"]) === 0 && ex["crashed"] === false, `${level} ${roomSeed}: the goal met, no close call, no touch (${ex["pts"]}, ${ex["close"]}, ${ex["crashed"]})`);
    // No input at all: 0.
    const idle = landingPhoneRun(pub, []);
    ok(gradeAnswer(stored as PuzzleData, idle.answer, left).score === 0, `${level} ${roomSeed}: no input scores 0`);
    // A false claim: an idle log that claims 200 still scores the replay's 0.
    const d = decodeLandingRun(idle.answer);
    if (d) {
      const lie = encodeLandingRun({ ...d, claimedScore: 200 });
      ok(gradeAnswer(stored as PuzzleData, lie, left).score === 0, `${level} ${roomSeed}: a claimed 200 on an idle log is not believed`);
    }
    // Stopped half way: the rest of the planes fly on unattended.
    const half = landingPhoneRun(pub, deal.events, { stopAt: Math.floor(LL_RUN_TICKS / 2) });
    const gh = gradeAnswer(stored as PuzzleData, half.answer, left);
    ok(gh.score < 200 && gh.score > 0, `${level} ${roomSeed}: a run that stops drawing half way stays below 200 (got ${gh.score})`);
  }
  ok(at200 === SEEDS, `${level}: ${at200}/${SEEDS} room deals reach 200`);
  console.log(`  landing ${level}: ${at200}/${SEEDS} room deals reach 200 through gradeAnswer`);
}

// An input out of range is refused (rejectInvalidInputs): the run is flagged and earns nothing.
{
  const stored = generatePuzzle("landing", { bankSeed: 0x4c11 }) as LandingPuzzleData;
  const deal = dealLanding(stored.seed, "normal", LANDING_REV);
  const bad = deal.events.map((e, i) => (i === 3 ? { ...e, a: 9999 } : e));
  const run = landingPhoneRun(stored, bad);
  const g = gradeAnswer(stored as PuzzleData, run.answer, left);
  ok(g.score === 0, `an event out of range is refused (got ${g.score})`);
}

console.log(`${failed ? "FAIL" : "PASS"}: landing-200-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

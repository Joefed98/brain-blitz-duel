/**
 * no-clock-grade-check (25 Dec 2026; docs/build-dec-2026/no-clock/README.md): every puzzle that offers "No clock" is
 * proved to be finishable with no clock, by the server's own grader, before a player can be offered it.
 *
 *  1. The list: 46 puzzles, each live, none of them an arcade game, none of the ones the signed plan leaves out.
 *  2. Each at Easy, Normal, Hard and Expert, on two deals: solved on today's timed round (the scripted player is right),
 *     and solved with no clock when the last move lands at 30 minutes, 2 hours, 3 hours and 23 hours. Given up part way
 *     it is never solved, and nor is an empty answer.
 *  3. Long wandering: in the 17 puzzles that send a move list, a thousand moves and more there and back, then the solve,
 *     is still a solve. The same list read as a timed round is not: every timed cap stands exactly where it was.
 *  4. The seven-digit move times: a timed read still stops at 9,999,999 ms, a no-clock read goes on.
 *  5. What the end sheet is given carries no score, in any puzzle; "You took" reads as signed.
 *
 *   bun scripts/no-clock-grade-check.ts
 */
import { isPlayable, puzzleInfo } from "../src/lib/duel/catalogue";
import { dealOne, gradeAnswer } from "../src/lib/duel/generate.server";
import { inLongRound, timeDigits } from "../src/lib/duel/longRound";
import { NO_CLOCK_LIMIT_MS, NO_CLOCK_TYPES, noClockTime, offersNoClock } from "../src/lib/duel/noClock";
import { gradeNoClock, noClockResult, withNoClockLimit } from "../src/lib/duel/noClock.server";
import { BLOCKED_WORDS } from "../src/lib/duel/profanity.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { gearDealOf, gearPar, gearSolved, gearTrainOf, gearTurn } from "../src/lib/duel/ringsGear";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { noClockSolve, slowed, unfinished, wandered, WANDERS } from "./no-clock-solves";

let passes = 0;
const failures: string[] = [];
const ok = (pass: boolean, label: string) => {
  if (pass) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};

const HOUR = 3_600_000;
const TIMES = [["30 minutes", HOUR / 2], ["2 hours", 2 * HOUR], ["3 hours", 3 * HOUR], ["23 hours", 23 * HOUR]] as const;
const deal = (type: PuzzleType, level: Level, seed: number): PuzzleData => withSeededRandom(seed, () => dealOne(type, { unblockRow: null as never, bankSeed: seed, level }));

/* 1. The list. */
ok(NO_CLOCK_TYPES.length === 46 && new Set(NO_CLOCK_TYPES).size === 46, `46 puzzles offer no clock (${NO_CLOCK_TYPES.length})`);
for (const type of NO_CLOCK_TYPES) ok(isPlayable(type) && puzzleInfo(type).category !== "arcade" && !puzzleInfo(type).arcadeRun, `${type} is a live puzzle, not an arcade game`);
for (const type of ["numhunt", "chain", "tendrop", "snap", "blowfirst", "sprint", "truecolours", "commonground", "cups", "wordthief", "minesweeper", "swing", "orbit"]) ok(!offersNoClock(type), `${type} offers no no-clock round`);

/* 2. Every puzzle, every level. */
const late: string[] = [];
for (const type of NO_CLOCK_TYPES)
  for (const level of LEVELS)
    for (const seed of [7, 2_512]) {
      const tag = `${type} ${level} ${seed}`;
      try {
        const timed = deal(type, level, seed);
        const answer = noClockSolve(timed);
        ok(gradeAnswer(timed, answer, puzzleTimeLimitMs(timed) / 2).isCorrect, `${tag}: the scripted solve is right on the timed round`);
        const free = withNoClockLimit(timed);
        ok(puzzleTimeLimitMs(free) === NO_CLOCK_LIMIT_MS, `${tag}: the round's own limit is a day`);
        for (const [name, ms] of TIMES) {
          const solved = gradeNoClock(free, slowed(free, answer, ms)).isCorrect;
          ok(solved, `${tag}: solved at ${name}`);
          if (!solved) late.push(tag);
        }
        ok(!gradeNoClock(free, unfinished(free, answer)).isCorrect, `${tag}: part way is not a solve`);
        ok(!gradeNoClock(free, "").isCorrect, `${tag}: an empty answer is not a solve`);
        // 5. What the phone is told.
        const result = noClockResult(free, slowed(free, answer, HOUR), 465_000);
        const keys = Object.keys({ ...result, ...(result.extraJson ? (JSON.parse(result.extraJson) as object) : {}) });
        // Nucleus's `points` are its letters' own worth, the puzzle's target, not a round score.
        const scoring = keys.filter((k) => /score|^parts$|^speed|efficiency|^standard$|^msRemaining$|bonus$|Points$/.test(k));
        ok(result.solved && scoring.length === 0, `${tag}: solved, and no score in what the end is told (${scoring.join(", ")})`);
        ok(result.facts[0]?.value === "7:45" && result.facts.length <= 2 && result.facts.every((f) => f.label && f.value && !/NaN|undefined/.test(f.value)), `${tag}: the end's figures (${JSON.stringify(result.facts)})`);
      } catch (err) {
        ok(false, `${tag}: threw ${err instanceof Error ? err.message : String(err)}`);
      }
    }

/* 3. Long wandering. */
for (const type of WANDERS)
  for (const level of LEVELS) {
    const free = withNoClockLimit(deal(type, level, 7));
    const long = wandered(free, noClockSolve(free), ["maze", "iceslide", "gravity", "push", "laser"].includes(type) ? 5_000 : 1_000);
    ok(gradeNoClock(free, long).isCorrect, `${type} ${level}: a thousand moves there and back, then the solve, is a solve`);
    ok(!gradeAnswer(free, long, 1).isCorrect, `${type} ${level}: the timed read still stops at its own cap`);
  }

/* 4. The seven-digit times. */
for (const type of ["balltrack", "rings", "blueprint", "untangle", "codebreaker"] as const) {
  const free = withNoClockLimit(deal(type, "normal", 7));
  const at = (ms: number) => slowed(free, noClockSolve(free), ms);
  ok(gradeAnswer(free, at(9_999_999), 1).isCorrect && !gradeAnswer(free, at(10_000_000), 1).isCorrect, `${type}: a timed read's last moment is 9,999,999 ms, as ever`);
  ok(gradeNoClock(free, at(10_000_000)).isCorrect, `${type}: a no-clock read goes on past it`);
}
ok(!inLongRound() && timeDigits() === 7, "nothing is left switched on after a no-clock grade");

/* 5. Two answers the server words for itself: Turntable's shortest turns, and Nucleus's list without the words chat masks. */
let masked = 0;
for (const level of LEVELS) {
  const rings = withNoClockLimit(deal("rings", level, 7));
  const turns = (JSON.parse(noClockResult(rings, "", 1_000).extraJson ?? "{}") as { answerTurns?: string }).answerTurns ?? "";
  const ring = gearDealOf(rings)!;
  const train = gearTrainOf(ring); // ringsRev 7 (26 Dec 2026): the deal says which gears it holds; was gearTrain(ring.level)
  const steps = turns.split(",");
  const end = steps.reduce((pos, t) => gearTurn(train, pos, Number(t.slice(1)), t[0] === "l" ? -1 : 1), [...ring.start]);
  ok(gearSolved(end) && steps.length === gearPar(train, ring.start), `rings ${level}: the turns shown (${turns}) take every jewel home, in the fewest`);
  ok(!JSON.stringify(rings).includes("answerTurns"), `rings ${level}: and the deal holds none of them`);
  for (let seed = 1; seed <= 10; seed++) {
    const nucleus = withNoClockLimit(deal("wordsmith", level, seed)) as Extract<PuzzleData, { type: "wordsmith" }>;
    const shown = (noClockResult(nucleus, "", 1_000).puzzle as typeof nucleus).words ?? [];
    const cut = (nucleus.words ?? []).filter((w) => !shown.some((x) => x.word === w.word)).map((w) => w.word.toLowerCase());
    masked += cut.length;
    ok(shown.length > 0 && cut.every((w) => BLOCKED_WORDS.includes(w)) && !shown.some((w) => BLOCKED_WORDS.includes(w.word.toLowerCase())), `wordsmith ${level} ${seed}: the list is every word but the masked ones (${cut.join(", ")})`);
  }
}
ok(masked > 0, "at least one of those Nucleus deals held a masked word, so the list is seen to drop it");

/* 6. The time. */
for (const [ms, want] of [[0, "0:00"], [465_000, "7:45"], [3_599_000, "59:59"], [3_900_000, "1 h 5 min"], [23 * HOUR, "23 h 0 min"]] as const) ok(noClockTime(ms) === want, `${ms} ms reads ${want} (${noClockTime(ms)})`);

console.log(`no-clock-grade-check: ${passes} passed, ${failures.length} failed${late.length ? `; not proved: ${[...new Set(late.map((t) => t.split(" ")[0]))].join(", ")}` : ""}`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: all 46 puzzles are solved with no clock at every level, as late as 23 hours in.");
process.exit(0);

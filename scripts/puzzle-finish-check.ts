/**
 * puzzle-finish-check (stage 12's shared puzzle finish, 4 Dec 2026): every active puzzle-category game says what a round
 * achieved, in plain words, from the answer it holds.
 *
 *  1. Every active puzzle-category game's definition gives `achieved` (src/lib/finish/achieved.ts).
 *  2. On three deals each, for the answer of a player who did nothing, the kit's spam answers, a half-played answer and
 *     the near-perfect kit's final answer, on the full puzzle (the reveal's headline) and on its public half (the time-out
 *     finish, which only has that): a figure, never a crash; one line of at most ACHIEVED_MAX_CHARS with no "…"; whole
 *     counts, never past their total.
 *  3. A round the server grades correct reads as all of it (done = of) on the full puzzle; where the public half (the
 *     time-out finish) counts the same unit as the full puzzle (the reveal), the two give the same figure.
 *  4. The words: "3 of 15 pairs", "1 of 1 pair", "14 words", "1 word", "Defused 3 of 6 steps"; never "Not solved".
 *
 * Display only: no grade, score or stored row is touched. ~1 min.
 */
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../src/lib/duel/catalogue";
import { puzzleDef } from "../src/lib/duel/registry";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { ACHIEVED_MAX_CHARS, achievedText, count, isCount, safeAchieved, type Achieved } from "../src/lib/finish/achieved";
import { KITS } from "./puzzle-fairness/kits";
import { TIMELINE_MARK } from "../src/lib/duel/standard/timeline";
import { FAMILY_HOLD_MAX_MS, FINISH_MS, finishPlan, holdForFamilyFinish, OWN_END_MS, resetFinishMoment } from "../src/lib/fx/finishMoment";
import { FINISH_HOLD_MAX_MS, noteSignatureSubmit, SIGNATURE_HOLD_MAX_MS, signatureHoldUntil } from "../src/lib/fx/signature";
import { makeRng, SKILLS } from "./puzzle-fairness/kit";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const ok = (cond: unknown, msg: string) => {
  if (!cond) fail(msg);
};

// 4. The words.
ok(achievedText(count(3, 15, "pairs")) === "3 of 15 pairs", "3 of 15 pairs");
ok(achievedText(count(1, 1, "pairs")) === "1 of 1 pair", "1 of 1 pair");
ok(achievedText(count(14, null, "words")) === "14 words", "14 words");
ok(achievedText(count(1, null, "words")) === "1 word", "1 word");
ok(achievedText(count(3, 6, "steps", { verb: "Defused" })) === "Defused 3 of 6 steps", "Defused 3 of 6 steps");
ok(achievedText(count(9, 4, "dials")) === "4 of 4 dials", "a count never past its total");
ok(achievedText(count(-2, 4, "dials")) === "0 of 4 dials", "a count never below 0");
ok(safeAchieved(() => { throw new Error("x"); }, {}, "") === null, "a throwing figure gives none");
ok(safeAchieved(() => ({ text: "x".repeat(ACHIEVED_MAX_CHARS + 1) }), {}, "") === null, "an over-long line gives none");

const allPuzzleTypes = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arcade") as PuzzleType[];
// Codebreaker joins (18 Dec 2026, a new game: 46 → 47 follows from adding it); Blueprint the same day (47 → 48), then Untangle (48 → 49).
ok(allPuzzleTypes.length === 49, `49 active puzzle-category games (${allPuzzleTypes.length})`);
// `bun scripts/puzzle-finish-check.ts <type…>` checks only those games (while writing their figures).
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const puzzleTypes = only.length ? allPuzzleTypes.filter((t) => only.includes(t)) : allPuzzleTypes;

function lineOk(type: string, what: string, a: Achieved | null): void {
  if (!a) return fail(`${type} ${what}: no figure`);
  const text = achievedText(a);
  if (text.length > ACHIEVED_MAX_CHARS) fail(`${type} ${what}: "${text}" is over ${ACHIEVED_MAX_CHARS} characters`);
  if (/…|\.\.\./.test(text)) fail(`${type} ${what}: "${text}" has an ellipsis`);
  if (/not solved|exploded|game over/i.test(text)) fail(`${type} ${what}: "${text}" reads as a fail stamp`);
  if (isCount(a)) {
    if (!Number.isInteger(a.done) || a.done < 0) fail(`${type} ${what}: done ${a.done}`);
    if (a.of !== null && (!Number.isInteger(a.of) || a.of <= 0 || a.done > a.of)) fail(`${type} ${what}: ${a.done} of ${a.of}`);
  }
}

const SEEDS = [11, 2026, 90417];
let rows = 0;
for (const type of puzzleTypes) {
  const def = puzzleDef(type) as { achieved?: (p: PuzzleData, a: string) => Achieved | null };
  if (typeof def.achieved !== "function") {
    fail(`${type}: no achieved() in its definition`);
    continue;
  }
  const kit = KITS[type];
  for (const seed of SEEDS) {
    const full = withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed })) as PuzzleData;
    const pub = splitPuzzle(full).pub;
    const limit = puzzleTimeLimitMs(full);
    const answers: { what: string; answer: string }[] = [];
    if (kit) {
      answers.push({ what: "nothing", answer: kit.nothing(full) });
      for (const s of kit.spam(full, makeRng(seed), limit)) answers.push({ what: `spam ${s.label}`, answer: s.answer });
      const play = kit.play(full, makeRng(seed + 1), SKILLS.near, limit);
      const half = play.steps[Math.floor(play.steps.length / 2)];
      if (half) answers.push({ what: "half", answer: half.answer });
      const last = play.steps.at(-1);
      if (last) answers.push({ what: "near", answer: last.answer });
    } else {
      answers.push({ what: "empty", answer: "" });
    }
    for (const { what, answer } of answers) {
      rows++;
      const onFull = safeAchieved(def.achieved, full, answer);
      lineOk(type, `seed ${seed} ${what} (full)`, onFull);
      const onPub = safeAchieved(def.achieved, pub, answer);
      // The phone's answer with its draft timeline after it (FeedbackStage on a timed standard stamp) reads the same.
      const timed = safeAchieved(def.achieved, pub, `${answer}${TIMELINE_MARK}[[0,0,0,""],[1360,0,0,"2,6,12"],[199,1,0,",18"]]`);
      if (onPub && timed && achievedText(onPub) !== achievedText(timed))
        fail(`${type} seed ${seed} ${what}: "${achievedText(timed)}" with the draft timeline but "${achievedText(onPub)}" without`);
      lineOk(type, `seed ${seed} ${what} (public half)`, onPub);
      // The time-out finish shows the public half's figure: a round that did something never reads as nothing there.
      // Where both count the same unit, they say the same: the buzzer never shows a figure the reveal then contradicts.
      if (onFull && onPub && isCount(onFull) && isCount(onPub) && onFull.unit === onPub.unit && onFull.done !== onPub.done)
        fail(`${type} seed ${seed} ${what}: "${achievedText(onFull)}" on the reveal but "${achievedText(onPub)}" at the buzzer`);
      if (what === "near" && onFull && isCount(onFull) && onFull.of !== null) {
        const graded = gradeAnswer(full, answer, 1000);
        if (graded.isCorrect && onFull.done !== onFull.of)
          fail(`${type} seed ${seed}: graded correct but reads "${achievedText(onFull)}"`);
      }
    }
  }
}

// Joe's rule (5 Dec 2026): the shared finish never overlaps a game's own end moment. finishPlan starts it once that
// moment is over (OWN_END_MS from the submit), never earlier; a time-out and a game with no own end moment start at once.
{
  const t0 = 1_000_000;
  for (const [type, own] of Object.entries(OWN_END_MS)) {
    const plan = finishPlan(type, 30_000, t0, t0 + 200);
    ok(plan.kind === "run" && plan.startAt === t0 + own, `${type}: the shared finish starts ${own} ms after the submit (${plan.startAt - t0})`);
    ok(own + FINISH_MS <= FINISH_HOLD_MAX_MS, `${type}: its own moment and the finish fit the hold (${own + FINISH_MS} ms)`);
  }
  const plain = finishPlan("sudoku", 30_000, t0, t0 + 200);
  ok(plain.startAt === t0 + 200, "a game with no own end moment starts its finish as the verdict lands");
  const buzzer = finishPlan("symscan", 0, t0, t0 + 200);
  ok(buzzer.kind === "timeout" && buzzer.startAt === t0 + 200, "a time-out waits for no own moment");
  const late = finishPlan("whack", 30_000, t0, t0 + 5_000);
  ok(late.startAt === t0 + 5_000, "a verdict landing after the own moment starts the finish at once");
}

// The family hold: a finish noted at the solve stretches the beat's hold to its end, never past FAMILY_HOLD_MAX_MS.
{
  resetFinishMoment();
  const verdict = { type: "balance" as PuzzleType, arcade: false, correct: true, score: 150, msRemaining: 30_000, timeLimitMs: 60_000 };
  noteSignatureSubmit("balance");
  const t = Date.now();
  const plain = signatureHoldUntil(verdict, t) ?? 0;
  ok(plain - t <= SIGNATURE_HOLD_MAX_MS + 50, `without a family finish the beat's hold is unchanged (${plain - t} ms)`);
  holdForFamilyFinish("balance", t + 2_700);
  const held = signatureHoldUntil(verdict, t) ?? 0;
  ok(Math.abs(held - (t + 2_700)) <= 50, `a family finish to 2.7 s holds the board to its end (${held - t} ms)`);
  holdForFamilyFinish("balance", t + 9_000);
  const capped = signatureHoldUntil(verdict, t) ?? 0;
  ok(capped - t <= FAMILY_HOLD_MAX_MS + 50, `never past FAMILY_HOLD_MAX_MS (${capped - t} ms)`);
  holdForFamilyFinish("measure", t + 2_700);
  const other = signatureHoldUntil(verdict, t) ?? 0;
  ok(other - t <= SIGNATURE_HOLD_MAX_MS + 50, "another game's family finish holds nothing here");
  resetFinishMoment();
}

console.log(`${failures ? "FAIL" : "PASS"} puzzle-finish-check: ${puzzleTypes.length} games, ${rows} answers, ${failures} failure(s)`);
process.exit(failures ? 1 : 0);

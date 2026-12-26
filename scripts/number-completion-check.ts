/** Number release probes. Run with bun scripts/number-completion-check.ts. */
import assert from "node:assert/strict";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { gradeRoomAnswer } from "../src/lib/duel/roomGrade.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeBalance, type Placement } from "../src/lib/duel/balance";
import { joinCountSuffix } from "../src/lib/duel/moveLimits";
import { joinCheckoutRound } from "../src/lib/duel/checkout";
import { decodeKakuro, encodeKakuro } from "../src/lib/duel/kakuro";
import { targetRoundsDone } from "../src/lib/duel/targetRounds";
import { ballparkError, encodeNumline } from "../src/lib/duel/numline";
import { gapBand } from "../src/puzzles/numlineRuler";
import { numlineRevealLines } from "../src/puzzles/numline";
import { npRevealBoards } from "../src/puzzles/numberPyramid";
import { kakuroRevealBoard } from "../src/puzzles/kakuro";
import { checkoutRevealBoards } from "../src/puzzles/checkout";
import { answersFor, LEVELS } from "./number-redesign/answers";
import { makeRng, SKILLS } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { sentAnswer } from "./standard-lib";
import { pinPreNumberDec22 } from "../src/lib/duel/numberGameplay";

// This check is about the deals from before the agreed gameplay of 22 Dec 2026 (scripts/number-gameplay-check.ts has the new ones).
pinPreNumberDec22(true);

for (const level of LEVELS) {
  const options = level === "normal" ? {} : { level };
  for (const type of [
    "target",
    "numline",
    "balance",
    "numpyramid",
    "checkout",
    "kakuro",
  ] as const) {
    for (const seed of [41, 73, 115]) {
      const p = withSeededRandom(seed, () => generatePuzzle(type, options));
      const limit = puzzleTimeLimitMs(p);
      const key = [type, level, seed].join(" ");
      assert.equal(puzzleTimeLimitMs(JSON.parse(JSON.stringify(p))), limit, key);
      let answer = answersFor(p, seed)[0]!;
      if (p.type === "balance")
        answer = joinCountSuffix(
          encodeBalance(p.solutions as Placement[]),
          p.scales.map((s) => s.tray.length),
        );
      if (p.type === "checkout") answer = joinCheckoutRound(p.routes!);
      if (p.type === "kakuro") answer = encodeKakuro(p.solution!);
      if (p.type === "target") {
        const play = KITS.target!.play(p, makeRng(seed), { ...SKILLS.near, err: 0 }, limit);
        const count = level === "expert" ? 3 : level === "hard" ? 2 : 1;
        assert.equal(targetRoundsDone(p, play.steps.at(-1)!.answer), count, key);
        for (let i = 1; i < count; i++) {
          const partial = answer.split("/").slice(0, i).join("/");
          assert.equal(targetRoundsDone(p, partial), i);
          assert(!gradeAnswer(p, partial, limit).isCorrect);
        }
      }
      const sent = sentAnswer(p, [{ atMs: 1000, answer }]);
      const g = gradeAnswer(p, sent, limit - 1000);
      assert(g.isCorrect, key);
      assert.equal(g.answer, answer, key);
      assert.equal(gradeAnswer(p, "", 0).score, 0, key);
      for (const phase of ["puzzle", "reveal"] as const) {
        const receipt = { phase, phaseStartedAt: new Date(10000).toISOString(), nowMs: 11000 };
        const result = gradeRoomAnswer(p, receipt, sent, phase === "puzzle" ? limit - 1000 : 0);
        assert.equal(
          result.graded.score,
          gradeAnswer(p, sent, phase === "puzzle" ? limit - 1000 : 0).score,
          key,
        );
        assert.equal(result.graded.answer, answer, key);
      }
      if (p.type === "numpyramid") {
        assert.equal(g.score, 200, key);
        assert(
          npRevealBoards(p, g.answer).every((b) => b.mark === "right"),
          key,
        );
      }
      if (p.type === "checkout")
        assert(
          checkoutRevealBoards(p, g.answer).every((b) => b.mark === "right"),
          key,
        );
      if (p.type === "kakuro")
        assert.equal(
          kakuroRevealBoard(p, decodeKakuro(g.answer, p), "yours").right,
          p.white.length,
        );
    }
  }
  const p = withSeededRandom(41, () => generatePuzzle("numline", options));
  assert(p.type === "numline" && p.numberClockRev === 1);
  // Use a known midpoint so every boundary can be probed from both sides at one placement unit.
  for (const stage of p.stages) {
    stage.lo = 0;
    stage.hi = 100;
    stage.items.fill("50");
  }
  for (const row of p.values!) row.fill({ num: 50, den: 1, rootCoef: 0, root: 0 });
  const full = level === "easy" ? 400 : 300;
  const zero = level === "easy" ? 2500 : 2000;
  for (const edge of [150, full, zero, 2500])
    for (const delta of [-1, 0, 1])
      for (const sign of [-1, 1]) {
        const distance = edge + delta;
        const pos = 5000 + sign * distance;
        const answer = encodeNumline(Array(15).fill(pos));
        const g = gradeAnswer(p, answer, puzzleTimeLimitMs(p));
        const row = numlineRevealLines(p, g.answer)[0]!.rows[0]!;
        const band = gapBand(ballparkError(pos / 10000, 0.5, p.numberClockRev), {
          full: full / 10000,
          zero: zero / 10000,
          bullseye: 0.015,
        });
        assert.equal(
          band,
          distance <= 150 ? "bull" : distance <= full ? "full" : distance < zero ? "part" : "none",
        );
        assert.equal(row.bull, distance <= 150);
        assert.equal(row.close, distance <= full);
        assert.equal(g.extra?.bullseyes, row.bull ? 15 : 0);
        assert.equal(g.extra?.withinFull, row.close ? 15 : 0);
        assert.equal(g.extra?.wild, distance >= 2500 ? 15 : 0);
        assert.equal(
          g.score,
          Math.round(
            170 * Math.min(1, Math.max(0, (zero - distance) / (zero - full))) + (row.bull ? 30 : 0),
          ),
        );
      }
  const legacy = { ...p };
  delete legacy.numberClockRev;
  assert.equal(gradeAnswer(legacy, encodeNumline([5150]), 0).extra?.bullseyes, 0);
  console.log("PASS", level);
}

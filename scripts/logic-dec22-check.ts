/**
 * logic-dec22-check: the Logic games' agreed gameplay (docs/gameplay "Puzzles · Logic", 22 Dec 2026, src/lib/duel/logicDec22/).
 * For each game (scripts/logic-dec22/<game>.ts), at every level:
 *
 *   1. Older rounds: the deals and grades recorded before the build (scripts/fixtures/logic-dec22/) still grade the same,
 *      and pinned to `preLogicDec22` the same seeds still deal the same boards.
 *   2. The new stamp is dealt, the same board for the same room seed, with its answers left out of the phone's half.
 *   3. Every board a room can be dealt keeps the page's rules, and a clean, legal play graded by the server scores 200.
 *   4. The page's scoring lines; an untouched round scores 0; the help states the new rules.
 *
 *   bun scripts/logic-dec22-check.ts [game…] [--part=k/n]
 */
import { pinPreLevelPace } from "../src/lib/duel/levelPace";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { withDealOptions } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { logicDec22Entry } from "../src/lib/duel/logicDec22/deal.server";
import { LOGIC_DEC22_LEVELS, type LogicDec22Level } from "../src/lib/duel/logicDec22/live";
import { challengeTarget, challengesFor, challengeValueOf, goalMet } from "../src/lib/duel/practiceChallenges";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { legacyDeal, storedGrade, type LegacyEntry } from "./logic-dec22-legacy-lib";
import type { Dec22Case, Dec22Spec } from "./logic-dec22/kit";
import { sentAnswer } from "./standard-lib";

// Written for the stamps before the level pace (2 Jan 2027, levelPace.ts; level-pace-check and minefield-blast-check have the deals since).
pinPreLevelPace(true);

/** The games built so far, in the category's order. */
export const DEC22_GAMES = ["tents", "lightup", "trail", "bridges", "shikaku", "nonogram", "sudoku", "safe", "minesweeper"] as const;

const args = process.argv.slice(2);
const part = args.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number) ?? [1, 1];
const named = args.filter((a) => !a.startsWith("--"));
const games = DEC22_GAMES.filter((g, i) => (named.length ? named.includes(g) : i % part[1]! === part[0]! - 1));

let passed = 0;
let failed = 0;
function check(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}: ${(error as Error).message.split("\n").slice(0, 4).join(" ")}`);
  }
}
const keyOf = (p: PuzzleData) => JSON.stringify(Object.entries(p).sort(([a], [b]) => (a < b ? -1 : 1)));
const plain = (v: unknown) => JSON.parse(JSON.stringify(v)) as unknown;

function play(puzzle: PuzzleData, c: Pick<Dec22Case, "steps" | "buzzer">) {
  const limit = puzzleTimeLimitMs(puzzle);
  const at = c.steps.at(-1)?.atMs ?? 0;
  assert.ok(at <= limit, "played inside the clock");
  return gradeAnswer(puzzle, sentAnswer(puzzle, c.steps), c.buzzer ? 0 : limit - at);
}

for (const game of games) {
  const { spec } = (await import(`./logic-dec22/${game}`)) as { spec: Dec22Spec };
  const started = Date.now();

  const legacy = JSON.parse(gunzipSync(readFileSync(`scripts/fixtures/logic-dec22/${game}-legacy.json.gz`)).toString()) as LegacyEntry[];
  for (const e of legacy) {
    check(`${game} ${e.level ?? "normal"} seed ${e.seed}: an older round grades as before`, () => {
      for (const c of e.cases) assert.deepEqual(storedGrade(gradeAnswer(e.puzzle, c.answer, c.msRemaining)), c.graded);
    });
    check(`${game} ${e.level ?? "normal"} seed ${e.seed}: the older deal, pinned, is unchanged`, () => {
      assert.deepEqual(plain(withDealOptions({ pins: ["preLogicDec22"] }, () => legacyDeal(spec.type, e.level, e.seed))), e.puzzle);
    });
  }

  const banks = {} as Record<LogicDec22Level, PuzzleData[]>;
  for (const level of LOGIC_DEC22_LEVELS) {
    const asked = level === "normal" ? null : level;
    const dealt = legacyDeal(spec.type, asked, 4242);
    const size = spec.seeds ?? logicDec22Entry(dealt, level, 0).size;
    banks[level] = Array.from({ length: size }, (_, i) => (spec.seeds ? legacyDeal(spec.type, asked, 4242 + i) : logicDec22Entry(dealt, level, i).puzzle));
    check(`${game} ${level}: rooms deal the new stamp, one board a seed, answers kept back`, () => {
      for (const [field, value] of Object.entries(typeof spec.stamp === "function" ? spec.stamp(level) : spec.stamp)) assert.equal((dealt as unknown as Record<string, unknown>)[field], value, field);
      assert.deepEqual(legacyDeal(spec.type, asked, 4242), dealt);
      const keys = new Set(banks[level].map((p) => keyOf(p)));
      assert.ok(keys.has(keyOf(dealt)), "a dealt board is a proved one");
      assert.equal(keys.size, size, "no board twice");
      const dealtKeys = new Set(Array.from({ length: 60 }, (_, s) => keyOf(legacyDeal(spec.type, asked, s))));
      assert.ok(dealtKeys.size > Math.min(size, 60) / 3, "seeds deal different boards");
      const pub = splitPuzzle(dealt).pub as unknown as Record<string, unknown>;
      for (const field of spec.secret) assert.ok((dealt as unknown as Record<string, unknown>)[field] !== undefined && pub[field] === undefined, `${field} stays on the server`);
    });
    banks[level].forEach((puzzle, i) => {
      check(`${game} ${level} board ${i}: the page's rules hold`, () => spec.prove(puzzle, level));
      check(`${game} ${level} board ${i}: a clean play scores 200 on the server`, () => {
        const g = play(puzzle, { steps: spec.perfect(puzzle) });
        assert.equal(g.isCorrect, true);
        assert.equal(g.score, 200, JSON.stringify(g.extra));
      });
    });
    for (const i of [0, size >> 1]) {
      check(`${game} ${level} board ${i}: an untouched round scores 0`, () => assert.equal(gradeAnswer(banks[level][i]!, "", 0).score, 0));
      for (const c of spec.cases(banks[level][i]!))
        check(`${game} ${level} board ${i}: ${c.name}`, () => {
          const g = play(banks[level][i]!, c);
          if (typeof c.score === "number") assert.equal(g.score, c.score, `scored ${g.score}, not ${c.score} ${JSON.stringify(g.extra)}`);
          else assert.ok(c.score(g.score), `scored ${g.score}`);
          if (c.finished !== undefined) assert.equal(g.isCorrect, c.finished);
        });
    }
  }
  if (spec.live)
    for (const level of LOGIC_DEC22_LEVELS) {
      const reply = await spec.live(banks[level][0]!).then(() => null, (error: Error) => error);
      check(`${game} ${level}: the server's live reply shows only what it may`, () => assert.ifError(reply));
    }
  // Practice challenges: a clean, full-speed play of the challenge's level meets every one of the game's, bars kept on their own scale.
  for (const c of challengesFor(spec.type)) {
    const level = c.level === "classic" ? "normal" : c.level;
    check(`${game}: the challenge "${c.name}" can be met`, () => {
      const puzzle = banks[level][0]!;
      const g = play(puzzle, { steps: spec.perfect(puzzle) });
      const run = { score: g.score, extra: g.extra ?? null, isCorrect: g.isCorrect };
      assert.ok(goalMet(c.goal, run));
      const value = challengeValueOf(c.goal, run.score, run.extra, run);
      assert.ok(value >= challengeTarget(c.goal) && (c.goal.kind === "score" || value === challengeTarget(c.goal)), `reads ${value}`);
      assert.equal(goalMet(c.goal, { score: 0, extra: gradeAnswer(puzzle, "", 0).extra ?? null, isCorrect: false }), false);
    });
  }
  spec.extra?.(banks, (name, fn) => check(`${game}: ${name}`, fn));
  check(`${game}: the help and the intro are the new stamp's`, () => {
    const now = JSON.stringify([PUZZLE_INSTRUCTIONS[spec.type], INTRO_SCORE[spec.type]]);
    const before = withDealOptions({ pins: ["preLogicDec22"] }, () => JSON.stringify([PUZZLE_INSTRUCTIONS[spec.type], INTRO_SCORE[spec.type]]));
    assert.notEqual(now, before);
    assert.doesNotMatch(now, /overcharge/i);
    assert.ok(INTRO_SCORE[spec.type].length <= 90, "the intro line fits");
  });
  console.log(`${game}: ${LOGIC_DEC22_LEVELS.map((l) => `${l} ${banks[l].length}`).join(", ")} boards, ${legacy.length} older deals (${Date.now() - started} ms)`);
}
console.log(`logic-dec22-check: ${passed} passed, ${failed} failed`);
if (failed) {
  console.log("FAIL");
  process.exit(1);
}

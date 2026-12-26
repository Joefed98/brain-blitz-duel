/**
 * The Attention games' signed result lines (src/components/puzzles/attention/signedLines.ts): each says what the picture
 * says from a stored result, a fact the server does not store gives no line, and every figure shown is a stored one.
 *
 *   bun scripts/attention-box-lines-check.ts
 */
import { bombLine, cupsLine, groundLine, landingLine, mazeLine, pairLine, spotLine } from "../src/components/puzzles/attention/signedLines";
import { achievedText, count } from "../src/lib/finish/achieved";
import { pairsOf } from "../src/lib/duel/attentionLevels";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { ownLine, type StoredRun } from "../src/lib/roundEnd/storedRun";
import { dealAt, extraOf, gradeAnswer } from "./attention-play/lib";

let failures = 0;
let passed = 0;
const same = (what: string, got: unknown, want: unknown) => {
  if (got === want) passed++;
  else {
    failures++;
    console.log(`FAIL ${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
  }
};
type Line = (run: StoredRun) => string | null;
const deal = (type: PuzzleType) => dealAt(type, "normal", 9001);
/** What the box shows: the game's line, or null where the reveal's own line stands. */
const shown = (line: Line, puzzle: PuzzleData, correct: boolean, extra: Record<string, unknown>, msRemaining = 0, reveal = "") =>
  ownLine(line, { puzzle, score: 100, correct, msRemaining, extra, parts: [], line: reveal });

const spot = deal("spotdiff");
same("spot win", shown(spotLine, spot, true, { found: 8, differences: 8 }), "All 8 differences found");
same("spot loss", shown(spotLine, spot, false, { found: 7, differences: 8 }), "7 of 8 differences found");
same("spot, all found with too many misses", shown(spotLine, spot, false, { found: 8, differences: 8 }), null);
same("spot, an older round", shown(spotLine, spot, true, { found: [6, 6] }), null);
const pair = deal("pairmatch");
same("pair win", shown(pairLine, pair, true, { pairs: 12 }), "All 12 pairs matched");
same("ground win", shown(groundLine, deal("commonground"), true, { pairs: 22, wrong: 0 }), "22 pairs found");
same("ground loss", shown(groundLine, deal("commonground"), false, { pairs: 21, wrong: 1 }), "21 pairs, 1 wrong tap");
same("ground loss, two wrong", shown(groundLine, deal("commonground"), false, { pairs: 1, wrong: 2 }), "1 pair, 2 wrong taps");
same("cups", shown(cupsLine, deal("cups"), true, { correct: 11, rounds: 12 }), "11 of 12 shuffles right");
const landing = deal("landing") as Extract<PuzzleData, { type: "landing" }>;
same("landing, every arrival down", shown(landingLine, landing, true, { landed: landing.arrivals.length, pts: landing.arrivals.length }), `All ${landing.arrivals.length} aircraft landed`);
same("landing, some still up", shown(landingLine, landing, true, { landed: 15, pts: 15 }), "15 aircraft landed");
same("landing loss", shown(landingLine, landing, false, { landed: 7, pts: 7 }), "7 aircraft landed");
// One number, one meaning: the line's count is the field's (the stored pts), where a low-fuel landing counts 2.
same("landing, some on low fuel", shown(landingLine, landing, true, { landed: 27, pts: 34 }), "34 landed, low fuel counts 2");
same("landing, every arrival down, some on low fuel", shown(landingLine, landing, true, { landed: landing.arrivals.length, pts: landing.arrivals.length + 1 }), `${landing.arrivals.length + 1} landed, low fuel counts 2`);
same("maze win", shown(mazeLine, deal("maze"), true, { steps: 58 }), "Flag reached in 58 steps");
same("maze loss: not stored", shown(mazeLine, deal("maze"), false, { steps: 40 }), null);
same("bomb win", shown(bombLine, deal("bomb"), true, {}, 14_320), "Defused with 14.3 seconds left");
same("bomb loss: not stored", shown(bombLine, deal("bomb"), false, { correctPrefix: 3 }), null);

// The server's own grade of an unplayed round carries the facts the lines read.
for (const [type, line, keys] of [["spotdiff", spotLine, ["found", "differences"]], ["pairmatch", pairLine, ["pairs"]], ["commonground", groundLine, ["pairs", "wrong"]], ["landing", landingLine, ["landed", "pts"]], ["maze", mazeLine, ["steps"]]] as const) {
  const puzzle = deal(type);
  const quiet = { log: console.log, warn: console.warn, error: console.error };
  Object.assign(console, { log: () => {}, warn: () => {}, error: () => {} });
  // Changed with Joe's approval, 25 Dec 2026: a round nobody played is a plain 0 with no counts (noRun.ts); without that stamp the grader still
  // stores every fact.
  const g = gradeAnswer({ ...puzzle, noRunZero: undefined } as PuzzleData, "", 0);
  Object.assign(console, quiet);
  for (const key of keys) same(`${type}: the grade stores ${key}`, typeof extraOf(g)[key], "number");
  const text = shown(line, puzzle, g.isCorrect, extraOf(g), 0, puzzle.type === "pairmatch" ? achievedText(count(0, pairsOf(puzzle), "pairs")) : "");
  same(`${type}: an unplayed round's line`, text === null, type === "maze");
}
console.log(failures ? `attention-box-lines-check: ${failures} FAILED` : `attention-box-lines-check: ${passed} passed`);
process.exit(failures ? 1 : 0);

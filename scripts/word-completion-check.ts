/** Targeted Word release regressions. Run with bun scripts/word-completion-check.ts. */
import assert from "node:assert/strict";
import { publicDigestOf, wordIntroExample } from "./word-demos-lib";
import { dealFor, legacyAnswers, REDESIGN_LEVELS } from "./word-redesign-record";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { gradeRoomAnswer, roomReceiptMsRemaining } from "../src/lib/duel/roomGrade.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import { openDealOrThrow, sealDeal } from "../src/lib/duel/practiceSeal.server";
import { checkRoundWord } from "../src/lib/duel/wordCheck.server";
import { LOOKOUT_HINT, wsEncode } from "../src/lib/duel/wordSearch";
import { nucleusWitness } from "../src/lib/duel/wordRedesign.server";
import { forageCover } from "../src/lib/duel/wordHunt.server";
import { forageLit } from "../src/lib/duel/wordRedesign";
import { strikeoutEarlySolvePoints } from "../src/lib/duel/standard/word";
import type { PuzzleData } from "../src/lib/duel/types";
import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";

// The Word gameplay build (22 Dec 2026): this check proves the stamps before it, so new deals are pinned to them.
pinPreWordPlay(true);

process.env["PRACTICE_SEAL_KEY"] ??= "local-word-completion-check";

const receipt = (nowMs: number) => ({ phase: "puzzle" as const, phaseStartedAt: new Date(0).toISOString(), nowMs });
const stored = (p: PuzzleData, raw: string) => {
  const g = gradeRoomAnswer(p, receipt(puzzleTimeLimitMs(p)), raw, 0).graded;
  const row = JSON.parse(JSON.stringify(g));
  assert.deepEqual(row, JSON.parse(JSON.stringify(gradeAnswer(p, raw, 0))));
  return row;
};

for (const level of REDESIGN_LEVELS) {
  const grid = dealFor("tilegrid", level, 1);
  assert(grid.type === "tilegrid");
  const ms = { normal: 100000, easy: 120000, hard: 90000, expert: 70000 }[level];
  assert.equal(puzzleTimeLimitMs(grid), ms);
  assert.equal(roomReceiptMsRemaining(grid, receipt(ms - 1)), 1);
  assert.equal(roomReceiptMsRemaining(grid, receipt(ms)), 0);
  if (level === "easy") assert.equal(roomReceiptMsRemaining(grid, receipt(99600)), 20400);

  const atom = dealFor("wordsmith", level, 1);
  assert(atom.type === "wordsmith");
  const { words } = nucleusWitness(atom);
  if (level === "normal") assert.equal(words.slice(0, 5).join(","), "BARONIAL,BROILING,ORIGINAL,LABIA,ABORIGINAL");
  const { pub, priv } = splitPuzzle(atom);
  const found: string[] = [];
  for (const word of words) {
    const v = await checkRoundWord(pub, async () => priv, { word, found });
    assert(v.valid, word);
    found.push(v.word);
  }
  const result = stored(atom, found.join(","));
  assert.equal(result.score, 200);
  assert.equal(result.isCorrect, true);
  assert.deepEqual(result.extra.words, words);

  const lookout = dealFor("wordsearch", level, 1);
  assert(lookout.type === "wordsearch" && lookout.placements && lookout.line);
  const split = splitPuzzle(lookout);
  for (const key of ["bonus", "line", "placements"]) assert(!(key in split.pub));
  const opened = await openDealOrThrow(await sealDeal(split.pub, split.priv), split.pub);
  const hint = (found: string[]) => checkRoundWord(opened.pub, async () => opened.priv, { word: LOOKOUT_HINT, found });
  const paths = lookout.placements.map(x => wsEncode([x.cells]));
  for (const incomplete of [paths.slice(1), paths.map(() => paths[0]!), lookout.placements.map(x => x.word)]) {
    assert(!("line" in await hint(incomplete)));
  }
  const v = await hint(paths);
  assert("line" in v);
  assert.deepEqual(v.line, lookout.line);
  const { line, ...oldPrivate } = split.priv;
  const oldPublic = { ...split.pub, line } as PuzzleData;
  const old = await openDealOrThrow(await sealDeal(oldPublic, oldPrivate), oldPublic);
  assert.deepEqual(mergePuzzle(old.pub, old.priv), lookout);
}

// The intro example itself stays fixed. Only its public projection changes.
const intro = wordIntroExample("wordsearch");
assert(intro.type === "wordsearch");
const { placements, bonus, ...earlyPublic } = intro;
assert.equal(publicDigestOf(earlyPublic), 1118754946);
assert.equal(publicDigestOf(splitPuzzle(intro).pub), 757860308);

const hunt = dealFor("wordhunt", "normal", 1);
assert(hunt.type === "wordhunt");
const cover = forageCover(hunt.grid)!;
assert.equal(cover.map(x => x.word).join(","), "ABRASIVES,UNBUCKLES,LESSORS,COEVAL,APEX,IRON,BANS,LIRE");
const raw = cover.map(x => x.word + ":" + x.path.join("-")).join(",");
const row = stored(hunt, raw + "," + raw);
assert.equal(row.score, 112);
assert.equal(row.extra.lit, 36);
assert.equal(forageLit(row.extra.paths).size, 36);
assert.deepEqual(row.extra.paths, cover.map(x => x.path));
assert.deepEqual(row.extra.goldWords, ["UNBUCKLES"]);
assert(stored(hunt, raw + ",!0-1-2-3".repeat(40)).score < row.score);

let twoBlankRows = 0;
const histogram: Record<number, number> = {};
for (let seed = 1; seed <= 250; seed++) {
  const p = dealFor("strikeout", "easy", seed);
  assert(p.type === "strikeout" && p.strikeoutRev === 9);
  const answer = legacyAnswers(p)[0]!;
  const old = gradeAnswer({ ...p, strikeoutRev: 8 }, answer, 120000);
  histogram[old.score] = (histogram[old.score] ?? 0) + 1;
  assert.equal(gradeRoomAnswer(p, receipt(0), answer, 120000).graded.score, 200);
  const blanks = p.givens!.map(x => x.split("_").length - 1);
  twoBlankRows += blanks.filter(n => n === 2).length;
  assert.equal(strikeoutEarlySolvePoints(blanks.map(n => Math.min(n, 3) - 1), p), 0);
}
assert.equal(twoBlankRows, 251);
assert.deepEqual(histogram, { 184: 1, 188: 11, 192: 48, 196: 118, 200: 72 });
console.log("Word completion passed. Easy Strikeout rev 8", histogram, "rev 9 full scores 250/250");

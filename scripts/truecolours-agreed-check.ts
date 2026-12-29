/**
 * True Colours' agreed gameplay changes (22 Dec 2026, trueColoursRev 2; docs/gameplay/games/truecolours.md).
 *
 *  1. trueColoursRev 1 (the era pinned) deals and grades exactly as main did (fixtures/truecolours-rev1-legacy.json).
 *  2. Every level's dealt round, played from the phone's half and graded by gradeAnswer: twenty grabs at the level's quick
 *     time are 200 on every deal; one wrong grab, one lost card or slower grabs are not.
 *  3. A wrong grab loses its card and the next face lands when the lock ends; a card that runs out is lost once; no card
 *     holds both; nothing ends the round early; a grab after the clock is no hit.
 *  4. 18 right finish; 17 do not; the unfinished credit is right less wrong, never above 130; guessing is worth 0.
 *  5. The rule over every pairing of an upside-down object and a word on one card.
 *
 *   bun scripts/truecolours-agreed-check.ts
 */
import { createHash } from "node:crypto";
import legacy from "./fixtures/truecolours-rev1-legacy.json";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import {
  TC_CARDS,
  TC_FIRST_MS,
  TC_FLIP_MS,
  TC_LOCK_MS,
  TRUE_COLOURS_LEVELS,
  TRUE_COLOURS_LEVEL_RULES,
  encodeTrueColours,
  replayTrueColours,
  tcAnswers,
  type TrueColoursLevel,
  type TrueColoursPuzzleData,
  type TrueColoursTap,
} from "../src/lib/duel/trueColours";

let passed = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else if (++failed <= 30) console.log(`  FAIL ${label}`);
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const deal = (seed: number, level: TrueColoursLevel) => generatePuzzle("truecolours", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never) as unknown as TrueColoursPuzzleData;
const grade = (p: TrueColoursPuzzleData, taps: TrueColoursTap[] | string) => gradeAnswer(p as never, typeof taps === "string" ? taps : encodeTrueColours(taps), 0, undefined, 0);

/* 1. trueColoursRev 1. */
pinSpeedPreAgreed(true);
for (const [level, seed, dealt, graded] of legacy.rows as [TrueColoursLevel, number, string, string][]) {
  const p = deal(seed, level);
  ok(digest(p) === dealt, `${level} ${seed}: trueColoursRev 1 deals as before`);
  const runs = Array.from({ length: 8 }, (_, run) => {
    let t = 1500;
    return "tc1:" + p.answers!.map((a, k) => ((t += 550 + run * 210 + ((k * 7 + run) % 5) * 60), `${(k * 3 + run) % (4 + run) === 0 && run > 0 ? (a + 1) % 5 : a}@${t}`)).join(",");
  });
  ok(digest(runs.map((r) => grade(p, r))) === graded, `${level} ${seed}: trueColoursRev 1 grades as before`);
}
pinSpeedPreAgreed(false);

/** Plays the phone's half: `wrong` cards are grabbed wrongly, `late` ones left to run out. */
function play(p: TrueColoursPuzzleData, react: number, o: { wrong?: number[]; late?: number[] } = {}): TrueColoursTap[] {
  const pub = splitPuzzle(p as never).pub as unknown as TrueColoursPuzzleData;
  const L = TRUE_COLOURS_LEVEL_RULES[pub.level ?? "normal"];
  const taps: TrueColoursTap[] = [];
  let start = TC_FIRST_MS;
  pub.cards.forEach((card, i) => {
    const right = tcAnswers(card.items, L.n).set[0]!;
    if (o.late?.includes(i)) start += L.windowMs + TC_LOCK_MS;
    else {
      const bad = o.wrong?.includes(i);
      taps.push({ o: bad ? (right + 1) % L.n : right, t: start + react });
      start += react + (bad ? TC_LOCK_MS : TC_FLIP_MS);
    }
  });
  return taps;
}

/* 2 to 4. */
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 1_000 : 150;
for (const level of TRUE_COLOURS_LEVELS) {
  const L = TRUE_COLOURS_LEVEL_RULES[level];
  let full = 0;
  for (let s = 0; s < SEEDS; s++) {
    const seed = 91_000 + s * 7919;
    const p = deal(seed, level);
    const name = `${level} ${seed}`;
    ok(p.trueColoursRev === 2 && (p.level ?? "normal") === level, `${name}: a trueColoursRev 2 deal at its level`);
    const best = grade(p, play(p, L.fullByMs));
    if (best.score === 200 && best.isCorrect) full++;
    else ok(false, `${name}: twenty quick right grabs score ${best.score}`);
    ok(grade(p, play(p, L.fullByMs + 40)).score < 200, `${name}: slower grabs are not 200`);
    const slip = grade(p, play(p, 300, { wrong: [s % 20] }));
    ok(slip.isCorrect && slip.score >= 190 && slip.score <= 195, `${name}: one wrong grab still finishes, short of 200 (${slip.score})`);
    const late = grade(p, play(p, 300, { late: [s % 20] }));
    ok(late.isCorrect && late.score === slip.score, `${name}: a card that ran out costs the same (${late.score})`);
    ok(slip.extra?.["wrong"] === 1 && slip.extra?.["timeouts"] === 0 && late.extra?.["wrong"] === 0 && late.extra?.["timeouts"] === 1, `${name}: both error types are recorded apart`);
    const two = grade(p, play(p, 300, { wrong: [3], late: [9] }));
    ok(two.isCorrect && two.correctCount === 18 && two.score >= 150, `${name}: 18 right finish (${two.score})`);
    const three = grade(p, play(p, 300, { wrong: [3, 5], late: [9] }));
    ok(!three.isCorrect && three.score === Math.round((130 * 15) / 18), `${name}: 17 right and two wrong is unfinished (${three.score})`);
    const slow = replayTrueColours(p, play(p, 300, { wrong: [0, 1, 2, 3, 4] }), 60_000);
    ok(slow.strikes === 5 && !slow.out && slow.right === 15 && slow.done, `${name}: five wrong grabs do not end the round`);
    ok(slow.cards.every((c) => !(c.timedOut && c.wrong.length) && c.wrong.length <= 1), `${name}: no card is both wrong and late`);
    ok(slow.cards[1]!.start === slow.cards[0]!.start + 300 + TC_LOCK_MS, `${name}: the next face lands when the lock ends`);
    ok(grade(p, "tc1:").score === 0, `${name}: no taps score 0`);
    ok(grade(p, Array.from({ length: 200 }, (_, i) => ({ o: s % L.n, t: 1_500 + i * 290 }))).score <= 30, `${name}: tapping one object throughout is worth next to nothing`);
    ok(grade(p, [{ o: p.answers![0]!, t: 60_001 }]).score === 0, `${name}: a grab after the clock is no hit`);
  }
  ok(full === SEEDS, `${level}: ${full} of ${SEEDS} deals reach 200`);
  console.log(`  ${level}: ${full} of ${SEEDS} deals reach 200 (20 cards in ${((TC_FIRST_MS + TC_CARDS * (L.fullByMs + TC_FLIP_MS)) / 1000).toFixed(1)} s)`);
}

/* 5. An ignored image next to a word, every pairing on seven objects. */
let pairs = 0;
for (let fo = 0; fo < 7; fo++)
  for (let fc = 0; fc < 7; fc++)
    for (let wo = 0; wo < 7; wo++)
      for (let wc = 0; wc < 7; wc++) {
        if (wo === fo || wc === fc) continue;
        const a = tcAnswers([{ o: fo, c: fc, flip: true }, { o: wo, c: wc, word: true }], 7);
        pairs++;
        if (wo === wc) ok(a.kind === "true" && a.set.join() === String(wo), `word ${wo} in its own ink beside an upside-down ${fo}`);
        else ok(a.kind === "none" && a.set.length === 5 && !a.set.includes(wo) && !a.set.includes(wc), `the upside-down ${fo} in ${fc} rules nothing out beside word ${wo} in ${wc}`);
      }
console.log(`  ${pairs} pairings of an upside-down object and a word`);
console.log(`${failed ? "FAIL" : "PASS"}: truecolours-agreed-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

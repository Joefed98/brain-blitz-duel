/** Common Ground commonGroundRev 2 (docs/gameplay/games/commonground.md): one shared picture a pair, places apart, the goal ends the run, and 200 on every deal. */
import { COMMON_GROUND_PLAY_LEVELS, COMMON_GROUND_REV_PLAY, COMMON_GROUND_TAP_GAP, commonGroundPlay } from "../../src/lib/duel/attentionPlay/commonGround";
import { facingLookalikes } from "../../src/lib/duel/attentionPlay/commonGround.server";
import { COMMON_GROUND_LOCK_MS, commonGroundLayout, encodeCommonGroundTaps, sharedSymbols, type CommonGroundPuzzleData, type CommonGroundTap } from "../../src/lib/duel/commonGround";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { LEVELS, dealAt, dealsPerLevel, extraOf, gradeAnswer, norm, type Fail } from "./lib";

/** The page's table: pictures a card, goal. */
const WANT = { easy: [6, 24], normal: [8, 22], hard: [9, 20], expert: [10, 18] } as const;

/** `pairs` found one every `gapMs`, with a wrong pick (waited out) before each pair listed in `slips`. */
function run(p: CommonGroundPuzzleData, pairs: number, gapMs: number, slips: readonly number[] = []): CommonGroundTap[] {
  const taps: CommonGroundTap[] = [];
  let t = 0;
  for (let i = 0; i < pairs; i++) {
    const s = sharedSymbols(p.cards[i]!, p.cards[i + 1]!)[0]!;
    t += gapMs;
    if (slips.includes(i)) {
      taps.push({ s: p.cards[i]!.find((x) => x !== s)!, t });
      t += COMMON_GROUND_LOCK_MS;
    }
    taps.push({ s, t });
  }
  return taps;
}

export function checkGround(fail: Fail): string {
  let deals = 0;
  let closest = 2;
  const sides = { onlyFirstBigger: 0, pairs: 0 };
  const alike: string[] = [];
  const guess: string[] = [];
  for (const level of LEVELS) {
    const [pictures, goal] = WANT[level];
    const row = COMMON_GROUND_PLAY_LEVELS[level];
    let facing = 0;
    const guessed: number[] = [];
    let comparisons = 0;
    for (let i = 0; i < dealsPerLevel(25, 200); i++) {
      const seed = 6_101 + i * 41;
      const p = dealAt("commonground", level, seed) as CommonGroundPuzzleData;
      const tag = `commonground ${level} seed ${seed}`;
      deals++;
      const rules = commonGroundPlay(p);
      if (p.commonGroundRev !== COMMON_GROUND_REV_PLAY || !rules) { fail(`${tag}: rev ${p.commonGroundRev}`); continue; }
      if (p.fullAt !== goal || p.timeLimitMs !== 60_000 || p.cards.some((c) => c.length !== pictures)) fail(`${tag}: goal ${p.fullAt}, ${p.timeLimitMs} ms`);
      if (norm(splitPuzzle(p as never).pub) !== norm(p)) fail(`${tag}: the phone holds another deck`);
      for (let k = 0; k + 1 < p.cards.length; k++) if (sharedSymbols(p.cards[k]!, p.cards[k + 1]!).length !== 1) fail(`${tag}: pair ${k} shares ${sharedSymbols(p.cards[k]!, p.cards[k + 1]!).length} pictures`);
      for (let k = 0; k <= goal; k++) {
        const places = commonGroundLayout(p, k);
        if (norm(places) !== norm(commonGroundLayout(p, k)) || places.map((q) => q.s).join() !== p.cards[k]!.join()) fail(`${tag}: card ${k} isn't drawn the same twice`);
        for (const a of places) {
          if (a.size < rules.sizes[0] || a.size > rules.sizes[1] || Math.hypot(a.x, a.y) + a.size > 1) fail(`${tag}: card ${k} draws a picture off the card or out of the size range`);
          for (const b of places) {
            if (a === b) continue;
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            closest = Math.min(closest, d);
            if (d < COMMON_GROUND_TAP_GAP || d < a.size + b.size) fail(`${tag}: two pictures on card ${k} too close (${d.toFixed(2)})`);
          }
        }
        if (k === goal) continue;
        comparisons++;
        facing += facingLookalikes(p.cards[k]!, p.cards[k + 1]!);
        // Neither card has the easier (bigger) shared picture more often.
        const s = sharedSymbols(p.cards[k]!, p.cards[k + 1]!)[0]!;
        sides.pairs++;
        if (places.find((q) => q.s === s)!.size > commonGroundLayout(p, k + 1).find((q) => q.s === s)!.size) sides.onlyFirstBigger++;
      }

      const grade = (taps: CommonGroundTap[], left?: number) => gradeAnswer(p as never, encodeCommonGroundTaps(taps), left ?? 0, undefined, left ?? 0);
      const gap = Math.floor((row.fullByS * 1000) / goal);
      const clean = run(p, goal, gap);
      const best = grade(clean);
      if (best.score !== 200 || !best.isCorrect) fail(`${tag}: a clean run in ${row.fullByS} s scores ${best.score}`);
      // Reached on the bell: 150 + 20. Wrong picks: 4 each, never below 0.
      const last = run(p, goal, 100 + Math.floor(1_000));
      last[last.length - 1]!.t = 60_000;
      if (grade(last).score !== 170) fail(`${tag}: the goal on the bell scores ${grade(last).score}`);
      for (const n of [1, 3, 5, 7]) {
        const slips = Array.from({ length: n }, (_, k) => k);
        if (grade(run(p, goal, Math.floor((row.fullByS * 1000 - n * COMMON_GROUND_LOCK_MS) / goal), slips)).score !== 200 - Math.min(20, 4 * n)) fail(`${tag}: ${n} wrong picks aren't 4 each`);
      }
      // The goal ends it: nothing after counts, right or wrong.
      const past = [...clean, { s: 9_999, t: clean[clean.length - 1]!.t + 400 }, { s: sharedSymbols(p.cards[goal]!, p.cards[goal + 1]!)[0]!, t: 55_000 }];
      if (grade(past).score !== 200 || extraOf(grade(past))["pairs"] !== goal) fail(`${tag}: taps after the goal count`);
      // Unfinished: pairs less wrong picks, over the goal, of 130.
      const short = grade(run(p, goal - 1, 1_000, [2, 4]));
      if (short.isCorrect || short.score !== Math.round((130 * (goal - 3)) / goal)) fail(`${tag}: one pair short with two wrong scores ${short.score}`);
      if (grade([]).score !== 0 || gradeAnswer(p as never, "", 0).score !== 0) fail(`${tag}: no taps score`);
      // One press can't also answer the next pair, and a locked tap is nothing.
      const s0 = sharedSymbols(p.cards[0]!, p.cards[1]!)[0]!;
      const s1 = sharedSymbols(p.cards[1]!, p.cards[2]!)[0]!;
      const press = extraOf(grade([{ s: s0, t: 1_000 }, { s: s1, t: 1_000 }, { s: s0, t: 1_040 }]));
      if (press["pairs"] !== 1 || press["wrong"] !== 0) fail(`${tag}: one press answered twice`);
      const held = extraOf(grade([{ s: 9_999, t: 1_000 }, { s: s0, t: 1_500 }, { s: 9_998, t: 1_700 }, { s: s0, t: 1_800 }]));
      if (held["pairs"] !== 1 || held["wrong"] !== 1 || held["ignored"] !== 2) fail(`${tag}: the lock lets taps through: ${norm(held)}`);
      const slow = run(p, 5, 1_000).map((x, k) => ({ ...x, t: x.t + (k >= 3 ? 2_000 : 0) }));
      if (norm(extraOf(grade(slow))["slowest"]) !== norm({ pair: 3, ms: 3_000 })) fail(`${tag}: the slowest pair is ${norm(extraOf(grade(slow))["slowest"])}`);
      // Guessing: every picture of the first card in turn, waiting out each lock, for the whole minute.
      let t = 0;
      let k = 0;
      const inTurn: CommonGroundTap[] = [];
      while (k < goal && t < 60_000) {
        const s = sharedSymbols(p.cards[k]!, p.cards[k + 1]!)[0]!;
        for (const x of p.cards[k]!) {
          t += 200;
          inTurn.push({ s: x, t });
          if (x === s) break;
          t += COMMON_GROUND_LOCK_MS;
        }
        k++;
      }
      guessed.push(grade(inTurn).score);
    }
    // Reported for tuning: the 0.8 s lock and the goals are the page's. Easy's six pictures leave a tireless guesser a real chance.
    const through = guessed.filter((x) => x >= 150).length;
    if (level !== "easy" && through / guessed.length > 0.2) fail(`commonground ${level}: tapping every picture in turn reaches the goal on ${through} of ${guessed.length} deals`);
    guess.push(`${level} ${through}/${guessed.length} (average ${Math.round(guessed.reduce((a, b) => a + b, 0) / guessed.length)})`);
    alike.push(`${level} ${(facing / comparisons).toFixed(1)}`);
    if (row.lookalikes && facing / comparisons < row.lookalikes) fail(`commonground ${level}: ${(facing / comparisons).toFixed(2)} look-alikes a comparison, not ${row.lookalikes}`);
  }
  const first = sides.onlyFirstBigger / sides.pairs;
  if (Math.abs(first - 0.5) > 0.05) fail(`commonground: the first card has the bigger shared picture ${(100 * first).toFixed(0)} % of the time`);
  return `commonground: ${deals} deals reach 200, one shared picture a pair; closest two pictures ${closest.toFixed(2)} of a card's radius; the first card has the bigger match ${(100 * first).toFixed(0)} % of the time; look-alikes facing: ${alike.join(", ")}; tapping every picture in turn reaches the goal: ${guess.join(", ")}`;
}

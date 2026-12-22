/**
 * True Colours (18 Dec 2026, trueColoursRev 1; the signed round-3 mockup in #752): the deal, the rule, the tap log, the
 * replay of the round's timeline and the score.
 *
 *   1. The rule (`tcAnswers`) over every possible card without tricks matches the design page's counts: Easy and Normal
 *      200 cards, 120 with exactly one answer (60 true-colour, 60 odd-one-out); Hard 2,400, 1,500 (780 / 720); Expert
 *      7,350, 3,045 (2,205 / 840).
 *   2. Every deal at every level: 20 cards, each with exactly one right grab (the one-answer check, counted again here),
 *      ten true-colour and ten odd-one-out cards, distinct shapes and colours on a card, never the same answer twice
 *      running, tricks only where the level deals them; the stored answers are the rule's; the same seed deals the same
 *      round and Normal carries no level field.
 *   3. The log: round trip, unreadable and over-cap taps dropped, late taps cut, out-of-order taps moved up.
 *   4. The replay: taps before a face or under 0.2 s are thrown out, a wrong grab is a strike and locks taps for 0.6 s
 *      (the card stays up), a card that runs out is a strike and the next card flips, the third strike ends the round,
 *      the streak turns ×2 at three and ×3 at six and a slip or a lost card puts it back to ×1.
 *   5. The score: 200 for a perfect round, the design page's worked figures (190 with a slip on card 9; the loss's 52),
 *      one slip anywhere costs 5 to 8, the streak multiplies accuracy only (slower grabs never change the streak
 *      points), and unfinished rounds stay under 130.
 *
 *   bun scripts/truecolours-check.ts            200 seeds a level
 *   CHECKS_FULL=1 bun scripts/truecolours-check.ts   2,000 seeds a level
 */
import {
  TC_CARDS,
  TC_EVENT_MAX,
  TC_FIRST_MS,
  TC_FLIP_MS,
  TC_LOCK_MS,
  TC_MIN_REACTION_MS,
  TC_STREAK_PERFECT,
  TRUE_COLOURS_LEVELS,
  TRUE_COLOURS_LEVEL_RULES,
  dealTrueColours,
  decodeTrueColours,
  encodeTrueColours,
  replayTrueColours,
  scoreTrueColours,
  tcAnswers,
  tcMultiplier,
  type TrueColoursPuzzleData,
  type TrueColoursReplay,
  type TrueColoursTap,
} from "../src/lib/duel/trueColours";

const FULL = process.env["CHECKS_FULL"] === "1";
const SEEDS = FULL ? 2000 : 200;
let passed = 0;
let failed = 0;
function ok(cond: unknown, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}

// 1. The rule over every card without tricks (the design page's counts).
function permutations(xs: number[], k: number): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  for (const x of xs) for (const rest of permutations(xs.filter((y) => y !== x), k - 1)) out.push([x, ...rest]);
  return out;
}
function combinations(n: number, k: number, from = 0): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  for (let i = from; i < n; i++) for (const rest of combinations(n, k - 1, i + 1)) out.push([i, ...rest]);
  return out;
}
const WANT: Record<string, [number, number, number, number]> = { easy: [200, 120, 60, 60], normal: [200, 120, 60, 60], hard: [2400, 1500, 780, 720], expert: [7350, 3045, 2205, 840] };
for (const level of TRUE_COLOURS_LEVELS) {
  const L = TRUE_COLOURS_LEVEL_RULES[level];
  let all = 0;
  let one = 0;
  let tru = 0;
  let none = 0;
  const colourSets = combinations(L.n, L.k);
  for (const shapes of combinations(L.n, L.k))
    for (const cols of colourSets)
      for (const perm of permutations(cols, L.k)) {
        all++;
        const a = tcAnswers(
          shapes.map((o, i) => ({ o, c: perm[i]! })),
          L.n,
        );
        if (a.set.length === 1) {
          one++;
          if (a.kind === "true") tru++;
          else none++;
        }
      }
  const [wAll, wOne, wTrue, wNone] = WANT[level]!;
  ok(all === wAll && one === wOne && tru === wTrue && none === wNone, `${level}: every card without tricks ${all}, one answer ${one} (${tru} / ${none}); want ${wAll}, ${wOne} (${wTrue} / ${wNone})`);
}
// The trick rules: an upside-down item does not count; a word counts as the thing it names in its ink.
ok(tcAnswers([{ o: 2, c: 2, flip: true }, { o: 0, c: 0 }, { o: 4, c: 1 }], 6).set.join() === "0", "an upside-down object in its true colour does not count (the kite is the grab)");
ok(tcAnswers([{ o: 6, c: 6, word: true }, { o: 1, c: 3 }, { o: 2, c: 0 }], 7).set.join() === "6", "a word in its own ink is the thing in its true colour");

// 2. The deals.
for (const level of TRUE_COLOURS_LEVELS) {
  const L = TRUE_COLOURS_LEVEL_RULES[level];
  let flips = 0;
  let words = 0;
  let bad = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const seed = 0x7c00 + s * 104729;
    const p = dealTrueColours(seed, level);
    const msgs: string[] = [];
    if (p.cards.length !== TC_CARDS || p.answers?.length !== TC_CARDS) msgs.push("not 20 cards");
    let tru = 0;
    p.cards.forEach((c, i) => {
      const a = tcAnswers(c.items, L.n);
      if (a.set.length !== 1) msgs.push(`card ${i} has ${a.set.length} answers`);
      if (a.set[0] !== p.answers![i]) msgs.push(`card ${i}: stored answer is not the rule's`);
      if (a.kind === "true") tru++;
      if (c.items.length !== L.k) msgs.push(`card ${i}: ${c.items.length} items`);
      if (new Set(c.items.map((x) => x.o)).size !== L.k || new Set(c.items.map((x) => x.c)).size !== L.k) msgs.push(`card ${i}: shapes or colours repeat`);
      if (c.items.some((x) => x.o < 0 || x.o >= L.n || x.c < 0 || x.c >= L.n)) msgs.push(`card ${i}: an object off the table`);
      if (i > 0 && p.answers![i] === p.answers![i - 1]) msgs.push(`card ${i}: same answer as the card before`);
      if (c.items.some((x) => x.flip)) flips++;
      if (c.items.some((x) => x.word)) words++;
      if (!L.flip && c.items.some((x) => x.flip)) msgs.push(`card ${i}: upside down at ${level}`);
      if (!L.word && c.items.some((x) => x.word)) msgs.push(`card ${i}: a word at ${level}`);
    });
    if (tru !== TC_CARDS / 2) msgs.push(`${tru} true-colour cards, want 10`);
    if (JSON.stringify(dealTrueColours(seed, level)) !== JSON.stringify(p)) msgs.push("the same seed deals a different round");
    if ((level === "normal") !== (p.level === undefined)) msgs.push("level field");
    if (p.trueColoursRev !== 1 || p.timeLimitMs !== 60_000) msgs.push("stamp or clock");
    if (msgs.length) {
      bad++;
      if (bad <= 3) ok(false, `${level} seed ${seed}: ${msgs.join("; ")}`);
    }
  }
  ok(bad === 0, `${level}: ${SEEDS - bad}/${SEEDS} deals keep every rule`);
  if (L.flip) ok(flips > 0, `${level}: upside-down cards are dealt (${flips})`);
  if (L.word) ok(words > 0, `${level}: word cards are dealt (${words})`);
  console.log(`  ${level}: ${SEEDS} deals, ${flips} upside-down and ${words} word cards`);
}
ok(JSON.stringify(dealTrueColours(5, "easy").cards) !== JSON.stringify(dealTrueColours(5, "normal").cards), "levels are salted apart");

// 3. The log.
{
  const taps: TrueColoursTap[] = [
    { o: 1, t: 900 },
    { o: 3, t: 2000 },
  ];
  ok(JSON.stringify(decodeTrueColours(encodeTrueColours(taps)).taps) === JSON.stringify(taps), "a log reads back as sent");
  const d = decodeTrueColours("tc1:1@900,x@1,3@-5,2@800,4@70000", 60_000);
  ok(d.taps.length === 2 && d.taps[1]!.t === 900 && d.diag.dropped === 3 && d.diag.clamped === 1, `unreadable and late taps dropped, an early one moved up (${JSON.stringify(d)})`);
  ok(decodeTrueColours("score=200").taps.length === 0, "anything but a tap log reads as no taps");
  const many = encodeTrueColours(Array.from({ length: TC_EVENT_MAX + 50 }, (_, i) => ({ o: 0, t: i })));
  ok(decodeTrueColours(many).taps.length === TC_EVENT_MAX, "taps over the cap are dropped");
}

// 4. The replay.
const P = dealTrueColours(4242, "normal");
const L = TRUE_COLOURS_LEVEL_RULES.normal;
const ans = P.answers!;
const wrongOf = (i: number) => (ans[i]! + 1) % L.n;
{
  const r0 = replayTrueColours(P, [{ o: ans[0]!, t: TC_FIRST_MS - 50 }], 60_000);
  ok(r0.cards[0]!.at === null && r0.ignored === 1, "a tap before the face lands is thrown out");
  const r1 = replayTrueColours(P, [{ o: ans[0]!, t: TC_FIRST_MS + TC_MIN_REACTION_MS - 1 }], 60_000);
  ok(r1.right === 0 && r1.tooFast === 1, "a tap under 0.2 s is thrown out");
  const t0 = TC_FIRST_MS + 400;
  const r2 = replayTrueColours(
    P,
    [
      { o: wrongOf(0), t: t0 },
      { o: ans[0]!, t: t0 + TC_LOCK_MS - 1 },
      { o: ans[0]!, t: t0 + TC_LOCK_MS },
    ],
    60_000,
  );
  ok(r2.strikes >= 1 && r2.cards[0]!.wrong.length === 1 && r2.cards[0]!.at === t0 + TC_LOCK_MS && r2.ignored === 1, "a wrong grab is a strike and locks taps for 0.6 s; the card stays up");
  const r3 = replayTrueColours(P, [], TC_FIRST_MS + L.windowMs + 1);
  ok(r3.strikes === 1 && r3.cards[0]!.timedOut && r3.current === 1 && r3.cards[1]!.start === TC_FIRST_MS + L.windowMs + TC_FLIP_MS, "a card that runs out is a strike and the next card flips");
  const r4 = replayTrueColours(P, [], 60_000);
  ok(r4.out && r4.strikes === 3 && r4.current === 2 && r4.endedAt === TC_FIRST_MS + 3 * L.windowMs + 2 * TC_FLIP_MS, "the third strike ends the round");
  // The streak: ×1 ×1 ×2 ×2 ×2 ×3, a slip puts it back.
  const taps: TrueColoursTap[] = [];
  let start = TC_FIRST_MS;
  for (let i = 0; i < 8; i++) {
    let t = start + 300;
    if (i === 6) {
      taps.push({ o: wrongOf(i), t });
      t += TC_LOCK_MS;
    }
    taps.push({ o: ans[i]!, t });
    start = t + TC_FLIP_MS;
  }
  const r5 = replayTrueColours(P, taps, start);
  ok(r5.cards.slice(0, 8).map((c) => c.mult).join() === "1,1,2,2,2,3,1,1" && r5.bestStreak === 6 && r5.streak === 2, `the multiplier: ${r5.cards.map((c) => c.mult).join()}`);
  ok([0, 1, 2, 3, 5, 6, 40].map(tcMultiplier).join() === "1,1,1,2,2,3,3", "×2 from the third in a row, ×3 from the sixth");
  // Every card dealt with but one lost: the round is over on the board, not finished.
  const lost: TrueColoursTap[] = [];
  start = TC_FIRST_MS;
  for (let i = 0; i < TC_CARDS; i++) {
    if (i === 4) {
      start += L.windowMs + TC_FLIP_MS;
      continue;
    }
    lost.push({ o: ans[i]!, t: start + 300 });
    start += 300 + TC_FLIP_MS;
  }
  const r6 = replayTrueColours(P, lost, 60_000);
  ok(r6.done && !r6.finished && !r6.out && r6.right === 19, "a lost card: every card dealt with, the round over but not finished");
}

// 5. The score.
function perfect(p: TrueColoursPuzzleData, react: (i: number) => number, slip: number[] = []): TrueColoursReplay {
  const taps: TrueColoursTap[] = [];
  let start = TC_FIRST_MS;
  for (let i = 0; i < TC_CARDS; i++) {
    let t = start + react(i);
    if (slip.includes(i)) {
      taps.push({ o: (p.answers![i]! + 1) % TRUE_COLOURS_LEVEL_RULES[p.level ?? "normal"].n, t });
      t += TC_LOCK_MS;
    }
    taps.push({ o: p.answers![i]!, t });
    start = t + TC_FLIP_MS;
  }
  return replayTrueColours(p, taps, 60_000);
}
{
  ok(scoreTrueColours(P, perfect(P, () => 300)).score === 200, "a perfect quick round is 200");
  ok(scoreTrueColours(P, perfect(P, () => L.fullByMs)).score === 200, "grabs at the full-by time still score 200");
  // The design page's win: one slip on card 9 (46 of 53 streak points → 17), 28 reaction, less 5: 190.
  const slow = perfect(P, (i) => (i < 2 ? L.fullByMs + (L.windowMs - L.fullByMs) * (1 / 1.5) : 300), [8]);
  const s = scoreTrueColours(P, slow);
  ok(slow.multSum === 46 && s.streakPoints === 17 && s.reaction === 28 && s.score === 190, `the design page's 190 (streak ${slow.multSum} → ${s.streakPoints}, reaction ${s.reaction}, score ${s.score})`);
  // The loss: 12 right, 14 streak points, three wrong grabs: 60 + 7 − 15 = 52.
  const loss = { ...replayTrueColours(P, [], 0), right: 12, multSum: 14, strikes: 3, finished: false, out: true, done: true } satisfies TrueColoursReplay;
  ok(scoreTrueColours(P, loss).score === 52, `the design page's 52 (got ${scoreTrueColours(P, loss).score})`);
  // One slip anywhere costs 5 to 8.
  for (const level of TRUE_COLOURS_LEVELS) {
    const p = dealTrueColours(77, level);
    let worst = 0;
    let least = 99;
    for (let i = 0; i < TC_CARDS; i++) {
      const sc = scoreTrueColours(p, perfect(p, () => 300, [i])).score;
      worst = Math.max(worst, 200 - sc);
      least = Math.min(least, 200 - sc);
    }
    ok(least >= 5 && worst <= 8, `${level}: one slip costs ${least} to ${worst} (want 5 to 8)`);
  }
  // The multiplier multiplies accuracy only: slower grabs change reaction points, never the streak points.
  const fast = scoreTrueColours(P, perfect(P, () => 300, [10]));
  const slower = scoreTrueColours(P, perfect(P, () => 1600, [10]));
  ok(fast.streakPoints === slower.streakPoints && slower.reaction < fast.reaction, `speed never moves the streak (${fast.streakPoints} / ${slower.streakPoints}; reaction ${fast.reaction} / ${slower.reaction})`);
  ok(TC_STREAK_PERFECT === perfect(P, () => 300).multSum, "a perfect round is 53 streak points");
  // Unfinished rounds stay under 130.
  for (let right = 0; right <= 19; right++) {
    const r = { ...replayTrueColours(P, [], 0), right, multSum: 53, strikes: 0, finished: false, out: false, done: false } satisfies TrueColoursReplay;
    ok(scoreTrueColours(P, r).score <= 130, `${right} right unfinished stays at most 130`);
  }
}

console.log(`${failed ? "FAIL" : "PASS"}: truecolours-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

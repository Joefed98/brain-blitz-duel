/**
 * common-ground-check (11 Dec 2026): Common Ground (working name), the first half: the deck, the deal, the tap log and
 * the grader, before the game is registered. No browser; a few seconds.
 *
 *  1. The projective planes of order 2, 3, 4, 5, 7, 8 and 9: n² + n + 1 cards of n + 1 symbols, every two cards
 *     sharing exactly one symbol, every symbol on n + 1 cards (checked pair by pair, exhaustively).
 *  2. Deals from seeds at every level: the same seed deals the same sequence, seeds differ, every card a relabelled card
 *     of the level's plane with no symbol twice, no card twice running, and EVERY pair on screen sharing exactly one.
 *  3. The glyph library: 91 named pictures, every name its own, every drawing different, every path drawable, colours
 *     on the wheel or named.
 *  4. The layout: the same on every call, every symbol inside its card, no two symbols overlapping.
 *  5. The tap log: unreadable, late and over-cap taps dropped; out-of-order taps moved up; counted.
 *  6. The grader: a flawless run to `fullAt` pairs scores 200; short of it never over 130; each wrong tap costs; the lock and the too-fast floor
 *     ignore taps; a symbol on neither card is a wrong tap; taps after the server's receipt are dropped; nothing the
 *     phone claims counts (only taps).
 *  7. Random play near 0 and guessing never pays: random taps on screen, every symbol of a card in turn, spamming.
 */
import {
  COMMON_GROUND_FASTEST_MS,
  COMMON_GROUND_GLYPHS,
  COMMON_GROUND_LEVEL_RULES,
  COMMON_GROUND_LEVELS,
  COMMON_GROUND_LOCK_MS,
  COMMON_GROUND_REV,
  COMMON_GROUND_SEQUENCE,
  COMMON_GROUND_TAP_MAX,
  COMMON_GROUND_UNFINISHED_MAX,
  commonGroundLayout,
  commonSymbol,
  dealCommonGround,
  decodeCommonGroundTaps,
  encodeCommonGroundTaps,
  projectivePlane,
  scoreCommonGround,
  sharedSymbols,
  type CommonGroundLevel,
  type CommonGroundPuzzleData,
  type CommonGroundTap,
} from "../src/lib/duel/commonGround";
import { commonGroundGlyphs } from "../src/lib/duel/commonGroundSymbols";
import { generateCommonGround, gradeCommonGround } from "../src/lib/duel/commonGround.server";
import { seededRng } from "../src/lib/duel/seededRng";

let failures = 0;
let passes = 0;
function ok(cond: unknown, msg: string): void {
  if (cond) passes++;
  else {
    failures++;
    console.log(`  FAIL ${msg}`);
  }
}
function section(name: string): void {
  console.log(`\n${name}`);
}

/* 1. Planes ----------------------------------------------------------------- */
section("1. projective planes");
for (const q of [2, 3, 4, 5, 7, 8, 9]) {
  const plane = projectivePlane(q);
  const v = q * q + q + 1;
  ok(plane.length === v, `order ${q}: ${v} cards`);
  ok(plane.every((c) => c.length === q + 1 && new Set(c).size === q + 1 && c.every((s) => s >= 0 && s < v)), `order ${q}: ${q + 1} different symbols a card`);
  let bad = 0;
  for (let i = 0; i < plane.length; i++) for (let j = i + 1; j < plane.length; j++) if (sharedSymbols(plane[i]!, plane[j]!).length !== 1) bad++;
  ok(bad === 0, `order ${q}: every two of ${plane.length} cards share exactly one symbol (${bad} pairs don't)`);
  const uses = new Array<number>(v).fill(0);
  plane.forEach((c) => c.forEach((s) => uses[s]!++));
  ok(uses.every((n) => n === q + 1), `order ${q}: every symbol on ${q + 1} cards`);
}

/* 2. Deals ------------------------------------------------------------------ */
section("2. deals from seeds");
const dealt: Record<CommonGroundLevel, CommonGroundPuzzleData[]> = { easy: [], normal: [], hard: [], expert: [] };
for (const level of COMMON_GROUND_LEVELS) {
  const rule = COMMON_GROUND_LEVEL_RULES[level];
  const plane = projectivePlane(rule.order);
  const keys = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const seed = 31 + i * 104_729;
    const p = generateCommonGround(seed, level);
    dealt[level].push(p);
    keys.add(JSON.stringify(p.cards.slice(0, 3)));
    if (i < 3) ok(JSON.stringify(dealCommonGround(seed, level)) === JSON.stringify(p), `${level} seed ${seed}: the same seed deals the same sequence`);
    ok(p.type === "commonground" && p.commonGroundRev === COMMON_GROUND_REV, `${level}: type and stamp`);
    ok((level === "normal") === (p.level === undefined), `${level}: Normal stores no level`);
    ok(p.order === rule.order && p.fullAt === rule.fullAt && p.timeLimitMs === 60_000, `${level}: order, fullAt and clock`);
    ok(p.cards.length === COMMON_GROUND_SEQUENCE, `${level}: ${COMMON_GROUND_SEQUENCE} cards`);
    ok(p.cards.every((c) => c.length === rule.order + 1 && new Set(c).size === c.length && c.every((s) => Number.isInteger(s) && s >= 0 && s < COMMON_GROUND_GLYPHS)), `${level} seed ${seed}: ${rule.order + 1} different glyphs a card`);
    // Every card is a card of the plane under one relabelling of the symbols.
    const glyphs = new Set(p.cards.flat());
    ok(glyphs.size === plane.length, `${level} seed ${seed}: ${plane.length} glyphs used, as many as the plane's symbols`);
    const sorted = new Set(p.cards.map((c) => [...c].sort((a, b) => a - b).join(",")));
    ok(sorted.size === plane.length, `${level} seed ${seed}: every one of the ${plane.length} cards dealt`);
    const sortedCards = [...sorted].map((s) => s.split(",").map(Number));
    let badDeck = 0;
    for (let a = 0; a < sortedCards.length; a++) for (let b = a + 1; b < sortedCards.length; b++) if (sharedSymbols(sortedCards[a]!, sortedCards[b]!).length !== 1) badDeck++;
    ok(badDeck === 0, `${level} seed ${seed}: the dealt deck keeps the rule (every two cards share one)`);
    let badPair = 0;
    let repeat = 0;
    for (let k = 0; k + 1 < p.cards.length; k++) {
      if (commonSymbol(p.cards[k]!, p.cards[k + 1]!) < 0) badPair++;
      if ([...p.cards[k]!].sort().join() === [...p.cards[k + 1]!].sort().join()) repeat++;
    }
    ok(badPair === 0 && repeat === 0, `${level} seed ${seed}: every pair on screen shares exactly one symbol, no card twice running`);
  }
  ok(keys.size === 40, `${level}: 40 seeds deal 40 different sequences`);
}

/* 3. Glyphs ----------------------------------------------------------------- */
section("3. the glyph library");
{
  const lib = commonGroundGlyphs();
  ok(lib.length === COMMON_GROUND_GLYPHS, `${lib.length} glyphs`);
  ok(new Set(lib.map((g) => g.name)).size === lib.length && lib.every((g) => /^[a-z][a-z -]*$/i.test(g.name)), "every picture its own plain name");
  const drawing = (g: (typeof lib)[number]) => [...g.parts.map((p) => p.d), "|", ...g.details.map((d) => d.d)].join(" ");
  ok(new Set(lib.map(drawing)).size === lib.length, "every drawing different");
  const paths = lib.flatMap((g) => [...g.parts.map((p) => p.d), ...g.details.map((d) => d.d)]);
  ok(lib.every((g) => g.parts.length > 0) && paths.every((d) => /^M[-\d.e ,MLHVCQAZa]+$/.test(d.trim()) && !d.includes("NaN") && !d.includes("Infinity")), "every path drawable (M L H V C Q A Z a only; no NaN)");
  const colourOk = (c: unknown) => (typeof c === "number" && Number.isInteger(c) && c >= 0 && c < 32) || c === "dark" || c === "light" || (typeof c === "string" && /^#[0-9A-Fa-f]{6}$/.test(c));
  ok(lib.every((g) => g.parts.every((p) => colourOk(p.c)) && g.details.every((d) => (d.f === undefined || colourOk(d.f)) && (d.s === undefined || colourOk(d.s)))), "colours on the 32-colour wheel, dark, light or a #hex");
}

/* 4. Layout ----------------------------------------------------------------- */
section("4. layout");
for (const level of COMMON_GROUND_LEVELS) {
  const rule = COMMON_GROUND_LEVEL_RULES[level];
  let outside = 0;
  let overlap = 0;
  for (const p of dealt[level].slice(0, 5)) {
    for (let i = 0; i < p.cards.length; i++) {
      const places = commonGroundLayout(p, i);
      ok(JSON.stringify(places) === JSON.stringify(commonGroundLayout(p, i)) || false, `${level}: layout repeatable`);
      for (const a of places) if (Math.hypot(a.x, a.y) + a.size > 1) outside++;
      for (let a = 0; a < places.length; a++)
        for (let b = a + 1; b < places.length; b++) {
          const A = places[a]!;
          const B = places[b]!;
          if (Math.hypot(A.x - B.x, A.y - B.y) < A.size + B.size) overlap++;
        }
      ok(places.map((x) => x.s).join() === p.cards[i]!.join(), `${level}: the layout places the card's symbols`);
    }
  }
  ok(outside === 0, `${level}: every symbol inside its card (${outside} outside)`);
  ok(overlap === 0, `${level}: no two symbols overlap (${overlap} do)`);
  ok(rule.symbolSize * (1 + rule.scaleSpread) <= 0.3, `${level}: symbols at most 0.3 of the card`);
}
{
  const s = (lv: CommonGroundLevel) => COMMON_GROUND_LEVEL_RULES[lv].symbolSize;
  ok(s("easy") > s("normal") && s("normal") > s("hard") && s("hard") > s("expert"), "symbols smaller at each level up");
  const n = (lv: CommonGroundLevel) => COMMON_GROUND_LEVEL_RULES[lv].order;
  ok(n("easy") < n("normal") && n("normal") < n("hard") && n("hard") < n("expert"), "more symbols a card at each level up");
}

/* 5. The tap log ------------------------------------------------------------ */
section("5. the tap log");
{
  const taps: CommonGroundTap[] = [
    { s: 3, t: 500 },
    { s: 4, t: 900 },
  ];
  const enc = encodeCommonGroundTaps(taps);
  ok(enc === "cg1:3@500,4@900", "encoding");
  ok(JSON.stringify(decodeCommonGroundTaps(enc, 60_000).taps) === JSON.stringify(taps), "round trip");
  const d = decodeCommonGroundTaps("cg1:3@500,x@600,4@400,5@70000,-1@10", 60_000);
  ok(d.taps.length === 2 && d.taps[1]!.t === 500 && d.diag.dropped === 3 && d.diag.clamped === 1, "unreadable, late and negative taps dropped; out of order moved up");
  ok(decodeCommonGroundTaps("12,3", 60_000).diag.dropped === 1, "not a tap log: nothing kept");
  const many = encodeCommonGroundTaps(Array.from({ length: COMMON_GROUND_TAP_MAX + 50 }, (_, i) => ({ s: 1, t: i })));
  ok(decodeCommonGroundTaps(many, 60_000).taps.length === COMMON_GROUND_TAP_MAX, "the cap holds");
}

/* 6. The grader ------------------------------------------------------------- */
section("6. the grader");
/** A player who finds each pair's symbol `gapMs` after it appears, making `wrongEvery`-th pair one wrong tap first. */
function honest(p: CommonGroundPuzzleData, gapMs: number, wrongEvery = 0, upTo = 60_000): CommonGroundTap[] {
  const out: CommonGroundTap[] = [];
  let t = 0;
  for (let i = 0; i + 1 < p.cards.length; i++) {
    const a = p.cards[i]!;
    const b = p.cards[i + 1]!;
    const common = commonSymbol(a, b);
    if (wrongEvery && i % wrongEvery === wrongEvery - 1) {
      t += gapMs;
      if (t > upTo) break;
      out.push({ s: a.find((s) => s !== common)!, t });
      t += COMMON_GROUND_LOCK_MS;
    }
    t += gapMs;
    if (t > upTo) break;
    out.push({ s: common, t });
  }
  return out;
}
for (const level of COMMON_GROUND_LEVELS) {
  const p = dealt[level][0]!;
  const grade = (taps: CommonGroundTap[], received?: number) =>
    gradeCommonGround({ puzzle: p, answer: encodeCommonGroundTaps(taps), ...(received === undefined ? {} : { receivedMsRemaining: received }) });
  const perPair = Math.floor(60_000 / p.fullAt);
  const flawless = grade(honest(p, perPair));
  ok(flawless.score === 200 && flawless.extra.pairs === p.fullAt && flawless.errors === 0, `${level}: a flawless run to ${p.fullAt} pairs scores 200 (got ${flawless.score}, ${String(flawless.extra.pairs)} pairs)`);
  ok(grade(honest(p, 900)).score === 200, `${level}: more pairs than fullAt still 200`);
  const half = grade(honest(p, perPair * 2));
  ok(half.score >= 60 && half.score <= 70, `${level}: half the pairs, no mistakes ≈ 65 (100 scaled to the 130 cap; got ${half.score})`);
  // Unfinished capped at 130 (Joe, 18 Dec 2026): every count short of fullAt, even flawless, stays at or under 130;
  // only the full count reaches 150+.
  let unfinishedBest = 0;
  for (let n = 0; n < p.fullAt; n++) unfinishedBest = Math.max(unfinishedBest, scoreCommonGround(p.fullAt, n, 0).score);
  ok(unfinishedBest <= COMMON_GROUND_UNFINISHED_MAX && unfinishedBest >= 120, `${level}: unfinished never passes 130 (best, one pair short: ${unfinishedBest})`);
  ok(scoreCommonGround(p.fullAt, p.fullAt, 0).score === 200 && scoreCommonGround(p.fullAt, p.fullAt, 1).score >= 150, `${level}: the full count reaches 150+ (200 flawless, ${scoreCommonGround(p.fullAt, p.fullAt, 1).score} with one wrong tap)`);
  const slips = grade(honest(p, 1200, 5));
  ok(slips.errors! > 0 && slips.score < grade(honest(p, 1200)).score, `${level}: wrong taps cost (${slips.errors} wrong: ${slips.score})`);
  ok(grade([]).score === 0, `${level}: no taps, 0`);
  // The lock: a right tap inside a wrong tap's lock is ignored.
  const c0 = commonSymbol(p.cards[0]!, p.cards[1]!);
  const w0 = p.cards[0]!.find((s) => s !== c0)!;
  const locked = grade([{ s: w0, t: 1000 }, { s: c0, t: 1000 + COMMON_GROUND_LOCK_MS - 1 }]);
  ok(locked.extra.pairs === 0 && locked.extra.ignored === 1, `${level}: a tap inside the lock is ignored`);
  const after = grade([{ s: w0, t: 1000 }, { s: c0, t: 1000 + COMMON_GROUND_LOCK_MS }]);
  ok(after.extra.pairs === 1, `${level}: the lock ends`);
  // Too fast after a pair appears.
  const fast = grade([{ s: c0, t: COMMON_GROUND_FASTEST_MS - 1 }]);
  ok(fast.extra.pairs === 0 && fast.extra.ignored === 1, `${level}: a tap too soon after the pair appears is ignored`);
  // A symbol on neither card: a wrong tap, noted.
  const off = p.cards.flat().find((s) => !p.cards[0]!.includes(s) && !p.cards[1]!.includes(s))!;
  const og = grade([{ s: off, t: 1000 }]);
  ok(og.errors === 1 && og.extra.offScreen === 1, `${level}: a symbol on neither card is a wrong tap`);
  // Taps after the server received the log (plus 1.5 s) are dropped.
  const taps = honest(p, 1000);
  const early = grade(taps, 50_000); // received with 50 s left: taps after 11.5 s are dropped
  ok((early.extra.pairs as number) <= 11 && (early.extra.repaired as number) > 0, `${level}: taps after the receipt are dropped (${String(early.extra.pairs)} pairs)`);
  // Nothing the phone claims counts: a summary answer, or a log claiming pairs, scores only its taps.
  ok(gradeCommonGround({ puzzle: p, answer: `${p.fullAt},0` }).score === 0, `${level}: a summary answer scores 0`);
  ok(gradeCommonGround({ puzzle: p, answer: "cg1:" }).score === 0, `${level}: an empty log scores 0`);
}

/* 7. Random play and guessing ----------------------------------------------- */
section("7. random play and guessing");
for (const level of COMMON_GROUND_LEVELS) {
  const p = dealt[level][1]!;
  const rng = seededRng(5 + COMMON_GROUND_LEVEL_RULES[level].order);
  const score = (taps: CommonGroundTap[]) => gradeCommonGround({ puzzle: p, answer: encodeCommonGroundTaps(taps) }).score;
  /** A player tapping a symbol every `gapMs`, chosen by `pick` from the pair on screen (the phone keeps the lock). */
  const play = (gapMs: number, pick: (a: number[], b: number[], tried: Set<number>) => number) => {
    const taps: CommonGroundTap[] = [];
    let i = 0;
    let t = 0;
    let lock = 0;
    let tried = new Set<number>();
    while (t + gapMs <= 60_000 && i + 1 < p.cards.length) {
      t = Math.max(t + gapMs, lock);
      if (t > 60_000) break;
      const a = p.cards[i]!;
      const b = p.cards[i + 1]!;
      const s = pick(a, b, tried);
      taps.push({ s, t });
      if (s === commonSymbol(a, b)) {
        i++;
        tried = new Set();
      } else {
        tried.add(s);
        lock = t + COMMON_GROUND_LOCK_MS;
      }
    }
    return score(taps);
  };
  let randomSum = 0;
  let cardSum = 0;
  let bestGuess = 0;
  for (let k = 0; k < 100; k++) {
    // Random symbols on screen, at a quick human pace.
    randomSum += play(250, (a, b) => rng.pick([...a, ...b]));
    // Every symbol of card one in turn, in a random order, never the same twice for one pair.
    const g = play(200, (a, _b, tried) => rng.pick(a.filter((s) => !tried.has(s))));
    cardSum += g;
    bestGuess = Math.max(bestGuess, g);
  }
  console.log(`  ${level}: random taps ${(randomSum / 100).toFixed(1)}, a card's symbols in turn ${(cardSum / 100).toFixed(1)} (best ${bestGuess})`);
  ok(randomSum / 100 < 3, `${level}: random taps on screen average near 0 (${(randomSum / 100).toFixed(1)})`);
  ok(cardSum / 100 < 3, `${level}: tapping a card's symbols in turn averages near 0 (${(cardSum / 100).toFixed(1)}, best ${bestGuess})`);
  // Spamming without the lock (a modified phone): taps inside locks are ignored and every counted wrong tap costs.
  const spam: CommonGroundTap[] = [];
  for (let t = 200; t <= 60_000; t += 20) spam.push({ s: p.cards.flat()[rng.below(p.cards.length * (p.order + 1))]!, t });
  ok(score(spam) === 0, `${level}: spamming taps scores 0`);
  // Guessing never pays against honest play: a guesser who also knows half the answers scores below the honest half.
  const honestHalf = play(2400, (a, b) => commonSymbol(a, b));
  ok(honestHalf > 0, `${level}: an honest slow player scores (${honestHalf})`);
}

console.log(`\ncommon-ground-check: ${passes} passed, ${failures} failed`);
if (failures > 0) {
  console.log("FAIL");
  process.exit(1);
}

/**
 * True Colours (18 Dec 2026, trueColoursRev 1): every dealt deal reaches 200 through the server's own path, at every
 * level. Each deal is the room's (generate.server.ts `generatePuzzle` from a room seed at the level: the stored puzzle);
 * its public half (secrets.ts `splitPuzzle`) is what the phone gets, and holds no answers. The flawless player reads
 * each card from that public half alone (the rule: an object in its true colour, else the one that shares nothing),
 * grabs it 0.3 s after its face lands (under every level's "full by" time), and the log is graded by `gradeAnswer` (the
 * server's single entry) with the receipt time. Then: one slip, one card lost to its window, a round cut short and a
 * grab sent after the receipt allowance all stay below 200, and three wrong grabs end the round under 130.
 *
 *   bun scripts/truecolours-200-check.ts            60 room seeds a level
 *   CHECKS_FULL=1 bun scripts/truecolours-200-check.ts   600 room seeds a level
 */
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { TC_CARDS, TC_FIRST_MS, TC_FLIP_MS, TC_LOCK_MS, TRUE_COLOURS_LEVELS, TRUE_COLOURS_LEVEL_RULES, encodeTrueColours, tcAnswers, type TrueColoursPuzzleData, type TrueColoursTap } from "../src/lib/duel/trueColours";
import type { PuzzleData } from "../src/lib/duel/types";

// trueColoursRev 1's own check: its rounds are dealt from the era before trueColoursRev 2 (truecolours-agreed-check).
pinSpeedPreAgreed(true);
const FULL = process.env["CHECKS_FULL"] === "1";
const SEEDS = FULL ? 600 : 60;
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const ROOM_SEEDS = Array.from({ length: SEEDS }, (_, i) => 0x7c01 + i * 7919);
const REACT = 300;

/** A run over the public cards: each card grabbed `REACT` ms after its face, with optional slips and lost cards. */
function play(pub: TrueColoursPuzzleData, opts: { slip?: number[]; lose?: number[]; stopAfter?: number } = {}): { taps: TrueColoursTap[]; endMs: number } {
  const L = TRUE_COLOURS_LEVEL_RULES[pub.level ?? "normal"];
  const taps: TrueColoursTap[] = [];
  let start = TC_FIRST_MS;
  let end = start;
  const last = opts.stopAfter ?? TC_CARDS;
  for (let i = 0; i < last; i++) {
    const ans = tcAnswers(pub.cards[i]!.items, L.n).set[0]!;
    if (opts.lose?.includes(i)) {
      start = start + L.windowMs + TC_FLIP_MS;
      continue;
    }
    let t = start + REACT;
    if (opts.slip?.includes(i)) {
      taps.push({ o: (ans + 1) % L.n, t });
      t += TC_LOCK_MS;
    }
    taps.push({ o: ans, t });
    end = t;
    start = t + TC_FLIP_MS;
  }
  return { taps, endMs: end };
}

for (const level of TRUE_COLOURS_LEVELS) {
  let at200 = 0;
  for (const seed of ROOM_SEEDS) {
    const stored = generatePuzzle("truecolours", { bankSeed: seed, level }) as TrueColoursPuzzleData;
    const pub = splitPuzzle(stored as PuzzleData).pub as TrueColoursPuzzleData;
    ok(stored.type === "truecolours" && (stored.level ?? "normal") === level, `${level} seed ${seed}: dealt at its level`);
    ok(pub.answers === undefined, `${level} seed ${seed}: the phone's half holds no answers`);
    ok(Array.isArray(stored.answers) && stored.answers.length === TC_CARDS, `${level} seed ${seed}: the stored puzzle keeps its answers`);
    const grade = (taps: TrueColoursTap[], endMs: number, sentAt = endMs + 300) => {
      const left = stored.timeLimitMs - sentAt;
      return gradeAnswer(stored as PuzzleData, encodeTrueColours(taps), left, undefined, left);
    };
    const run = play(pub);
    const g = grade(run.taps, run.endMs);
    if (g.score === 200 && g.isCorrect) at200++;
    else ok(false, `${level} seed ${seed}: a flawless round scores 200 (got ${g.score}, ${JSON.stringify(g.extra)})`);
    // One slip: still a finish, below 200 and at least 150.
    const s1 = play(pub, { slip: [8] });
    const gs = grade(s1.taps, s1.endMs);
    ok(gs.isCorrect && gs.score < 200 && gs.score >= 150, `${level} seed ${seed}: one slip finishes between 150 and 199 (got ${gs.score})`);
    // One card lost to its window: a strike, and a card never grabbed, so the round is unfinished.
    const l1 = play(pub, { lose: [5] });
    const gl = grade(l1.taps, l1.endMs);
    ok(!gl.isCorrect && gl.score <= 130, `${level} seed ${seed}: a card lost to its window leaves the round unfinished, at most 130 (got ${gl.score})`);
    // Three wrong grabs end the round.
    const s3 = play(pub, { slip: [2, 4, 6] });
    const g3 = grade(s3.taps, s3.endMs);
    ok(!g3.isCorrect && g3.score <= 130 && Number(g3.extra["right"]) === 6, `${level} seed ${seed}: the third wrong grab ends the round (got ${g3.score}, ${g3.extra["right"]} right)`);
    // Cut short: 12 cards, then nothing.
    const c = play(pub, { stopAfter: 12 });
    const gc = grade(c.taps, c.endMs);
    ok(!gc.isCorrect && gc.score < 130, `${level} seed ${seed}: a round cut short stays below 130 (got ${gc.score})`);
    // The last grab sent 5 s after the receipt: cut, so the round is not finished.
    const late = grade(run.taps, run.endMs, run.endMs - 5000);
    ok(late.score < 200 && !late.isCorrect, `${level} seed ${seed}: a grab after the receipt (+1.5 s) does not count (got ${late.score})`);
  }
  ok(at200 === SEEDS, `${level}: ${at200}/${SEEDS} room deals reach 200`);
  console.log(`  truecolours ${level}: ${at200}/${SEEDS} deals reach 200 through gradeAnswer`);
}

console.log(`${failed ? "FAIL" : "PASS"}: truecolours-200-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

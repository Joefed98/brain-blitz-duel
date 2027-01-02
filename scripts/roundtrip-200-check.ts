/**
 * Round Trip (18 Dec 2026, roundTripRev 1): every dealt deal reaches 200 through the server's own path, at every level.
 * Each deal is the room's (generate.server.ts `generatePuzzle` from a room seed at the level: the stored puzzle); its
 * public half (secrets.ts `splitPuzzle`) is what the phone gets, and holds no solution. The flawless player's loop is
 * found from that public half alone (Held–Karp over the map the phone draws: towns, river, toll, ferry), drawn one
 * town every 2 s and closed on Start by 30 s at the latest (the speed part's full mark), and graded by `gradeAnswer`
 * (the server's single entry) with the receipt time. Then: one town short, a longer loop and a close after the
 * receipt allowance all stay below 200.
 *
 *   bun scripts/roundtrip-200-check.ts            40 room seeds a level (~3 s)
 *   CHECKS_FULL=1 bun scripts/roundtrip-200-check.ts   300 room seeds a level
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import {
  ROUND_TRIP_FULL_BY_MS,
  ROUND_TRIP_LEVELS,
  encodeRoundTrip,
  heldKarp,
  loopLengthKm,
  roundTripCosts,
  type RoundTripEvent,
  type RoundTripPuzzleData,
} from "../src/lib/duel/roundTrip";
import type { PuzzleData } from "../src/lib/duel/types";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const FULL = process.env["CHECKS_FULL"] === "1";
const SEEDS = FULL ? 300 : 40;
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const ROOM_SEEDS = Array.from({ length: SEEDS }, (_, i) => 0x7e11 + i * 7919);

/** The pen's log for a loop: one town every `gapMs`, then Start, closing at `closeMs` (or after the last town). */
function draw(order: readonly number[], gapMs: number, closeMs?: number, close = true): { answer: string; endMs: number } {
  const ev: RoundTripEvent[] = order.slice(1).map((town, i) => ({ k: "join", town, t: (i + 1) * gapMs }));
  const end = closeMs ?? order.length * gapMs;
  if (close) ev.push({ k: "join", town: 0, t: end });
  return { answer: encodeRoundTrip(ev), endMs: close ? end : (order.length - 1) * gapMs };
}

for (const level of ROUND_TRIP_LEVELS) {
  let at200 = 0;
  let belowShort = 0;
  let belowLong = 0;
  let longTried = 0;
  for (const seed of ROOM_SEEDS) {
    const stored = generatePuzzle("roundtrip", { bankSeed: seed, level }) as RoundTripPuzzleData;
    const pub = splitPuzzle(stored as PuzzleData).pub as RoundTripPuzzleData;
    ok(stored.type === "roundtrip" && (stored.level ?? "normal") === level, `${level} seed ${seed}: dealt at its level`);
    ok(pub.solution === undefined, `${level} seed ${seed}: the phone's half holds no solution`);
    ok(Array.isArray(stored.solution), `${level} seed ${seed}: the stored puzzle keeps its solution`);
    // The flawless player's loop, from the public half alone.
    const C = roundTripCosts(pub);
    const mine = heldKarp(C).tour;
    const gap = Math.floor(ROUND_TRIP_FULL_BY_MS / mine.length) >= 2000 ? 2000 : Math.floor(ROUND_TRIP_FULL_BY_MS / mine.length);
    const run = draw(mine, gap);
    ok(run.endMs <= ROUND_TRIP_FULL_BY_MS, `${level} seed ${seed}: closes by 30 s (${run.endMs})`);
    const left = stored.timeLimitMs - run.endMs;
    const g = gradeAnswer(stored as PuzzleData, run.answer, left, undefined, left - 300);
    if (g.score === 200 && g.isCorrect) at200++;
    else ok(false, `${level} seed ${seed}: a flawless loop scores 200 (got ${g.score}, ${JSON.stringify(g.extra)})`);
    // One town short (never closed): below 200 and within the open cap.
    const short = draw(mine, gap, undefined, false);
    const gs = gradeAnswer(stored as PuzzleData, short.answer, 1000, undefined, 1000);
    if (gs.score < 200 && gs.score <= 130 && !gs.isCorrect) belowShort++;
    else ok(false, `${level} seed ${seed}: an open loop stays at most 130 (got ${gs.score})`);
    // A longer loop: two neighbours swapped where that is longer.
    for (let i = 1; i + 1 < mine.length; i++) {
      const o = [...mine];
      [o[i], o[i + 1]] = [o[i + 1]!, o[i]!];
      if (loopLengthKm(C, o) <= stored.bestKm * (1 + 1e-9)) continue;
      longTried++;
      const gl = gradeAnswer(stored as PuzzleData, draw(o, gap).answer, left, undefined, left - 300);
      if (gl.score < 200 && gl.isCorrect) belowLong++;
      else ok(false, `${level} seed ${seed}: a longer loop is below 200 (got ${gl.score})`);
      break;
    }
    // A close stamped after the receipt allowance is cut: the loop stays open.
    const sent = stored.timeLimitMs - run.endMs + 5000;
    const late = gradeAnswer(stored as PuzzleData, run.answer, sent, undefined, sent);
    ok(late.score < 200 && !late.isCorrect, `${level} seed ${seed}: a close after the receipt (+1.5 s) does not count (got ${late.score})`);
  }
  ok(at200 === SEEDS, `${level}: ${at200}/${SEEDS} room deals reach 200`);
  ok(belowShort === SEEDS, `${level}: ${belowShort}/${SEEDS} open loops stay below 200`);
  ok(belowLong === longTried && longTried > 0, `${level}: ${belowLong}/${longTried} longer loops stay below 200`);
  console.log(`  roundtrip ${level}: ${at200}/${SEEDS} deals reach 200 through gradeAnswer`);
}

console.log(`${failed ? "FAIL" : "PASS"}: roundtrip-200-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

/** Ballpark ballparkRev 2 (src/lib/duel/ballparkLines.ts). */
import { BALLPARK_LINE_MS, encodeNumline, numlineShare, numlineValue, NUMLINE_SCALE } from "../../src/lib/duel/numline";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { NumlinePuzzleData, PuzzleData } from "../../src/lib/duel/types";
import { deal, eq, FULL, gradePlay, LEVELS, ok, partsAdd } from "./lib";

const DASHES = { easy: 9, normal: 9, hard: 3, expert: 1 } as const;
const RANGES = { easy: [[0, 10], [0, 100], [0, 1]], normal: [[0, 1], [0, 100], [0, 1000]], hard: [[0, 1], [-100, 100], [0, 1000]], expert: [[0, 10000], [0, 1], [-100, 100]] } as const;
const FULL_BY = { easy: 60, normal: 60, hard: 60, expert: 45 } as const;

export function numlineSection(): void {
  const seeds = FULL ? 1000 : 150;
  for (const level of LEVELS) {
    let reach = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<NumlinePuzzleData & { speedFullByS?: number }>("numline", level, n);
      const q = p as unknown as PuzzleData;
      if (n < 10) {
        eq(p.ballparkRev, 2, `Ballpark ${level} ${n}: ballparkRev`);
        eq(p.stages.map((s) => [s.lo, s.hi]), RANGES[level], `Ballpark ${level} ${n}: the three lines`);
        ok(p.stages.every((s) => s.items.length === 5 && s.marks === DASHES[level] + 1 && (s.markLabels === true) === (level === "easy") && s.hideEnd === undefined), `Ballpark ${level} ${n}: the same ${DASHES[level]} dashes on every line, numbered on Easy only, both ends shown`);
      }
      const limit = puzzleTimeLimitMs(q);
      const truth = p.stages.flatMap((st, s) => st.items.map((_, i) => numlineShare(st, numlineValue(p.values![s]![i]!))));
      // The nearest marker spot at most `off` from the truth (the marker has 10,000 places, so 8/11 has none exactly off).
      const at = (off: number) => truth.map((t) => (t + off <= 1 ? Math.floor((t + off) * NUMLINE_SCALE + 1e-6) : Math.ceil((t - off) * NUMLINE_SCALE - 1e-6)));
      // An even pace that ends exactly at the full-speed time, the pause after each of the first two lines left clear.
      const pace = (FULL_BY[level] * 1000 - 2 * BALLPARK_LINE_MS) / 15;
      const drafts = (spots: number[], ms = pace) => spots.map((_, i) => ({ answer: encodeNumline(spots.slice(0, i + 1)), atMs: Math.min(limit, Math.round((i + 1) * ms + Math.floor(i / 5) * BALLPARK_LINE_MS)) }));
      // Every number 1 % off the truth (nobody needs a perfect mark), at that pace: 200.
      if (gradePlay(q, drafts(at(0.01))).score === 200) reach++;
      if (n >= 10) continue;
      ok(pace >= 2500, `Ballpark ${level}: ${Math.round(pace)} ms a number is a human pace`);
      const band = level === "easy" ? 0.04 : 0.03;
      const zero = level === "easy" ? 0.25 : 0.2;
      // The band's edge counts, on either side of the truth; just past it loses a little of all three parts.
      eq(gradePlay(q, drafts(at(0))).score, 200, `Ballpark ${level} ${n}: every number exact`);
      eq(gradePlay(q, drafts(at(band))).extra["withinFull"], 15, `Ballpark ${level} ${n}: exactly ${band * 100} % off is inside the band`);
      const past = gradePlay(q, drafts(at(band + 0.001)));
      ok(past.extra["withinFull"] === 0 && past.score < 180 && past.score > 175 && partsAdd(past), `Ballpark ${level} ${n}: just past the band loses the consistency part (${past.score})`);
      eq(gradePlay(q, drafts(at(zero + 0.001))).score, 0, `Ballpark ${level} ${n}: every number past ${zero * 100} % scores 0, finished or not`);
      // One number out: 150 × 14/15 + 30 × 14/15 + 20 × 14/15 = 186.67, rounded once.
      const one = at(0);
      one[7] = Math.round((truth[7]! > 0.5 ? 0 : 1) * NUMLINE_SCALE);
      const oneOut = gradePlay(q, drafts(one));
      ok(oneOut.score === 187 && partsAdd(oneOut), `Ballpark ${level} ${n}: one wild guess costs its share only (187, got ${oneOut.score})`);
      // The buzzer: seven placed is 7 × 8 and their early extras, never over 130; nothing placed is 0.
      const part = gradePlay(q, drafts(at(0)).slice(0, 7), false);
      ok(!part.isCorrect && part.score > 56 && part.score <= 61, `Ballpark ${level} ${n}: seven of 15 at the buzzer (${part.score})`);
      const slow = gradePlay(q, drafts(at(0)).map((d, i) => (i === 14 ? { ...d, atMs: limit } : d)));
      eq(slow.score, 170, `Ballpark ${level} ${n}: all exact at the buzzer is 150 + 20`);
      eq(gradePlay(q, [{ answer: "", atMs: 0 }], false).score, 0, `Ballpark ${level} ${n}: an untouched round`);
    }
    ok(reach === seeds, `Ballpark ${level}: 200 at a human pace on every deal (${reach} of ${seeds})`);
    console.log(`  numline ${level}: 200 on ${reach}/${seeds}`);
  }
}

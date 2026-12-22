/**
 * Roofbound on the arcade scoring standard (docs/arcade-standard/flip.md). Rooms deal flipRev 13 since 15 Nov 2026 (the
 * Action overhaul, "flipRev 13": grace, no crash ends the run and each costs 10 s of clean time; clean time full at 55 s,
 * perfect landings full at 5 of the 8); its perfect runs below are the witness routes taking every flipRev 13 part's
 * maximum. Before that, flipRev 11 since 3 Nov 2026
 * ("flipRev 11": no star pickups, the flow streak): clean time 100 (the half seconds survived less 20 s for each crash a
 * checkpoint saved, full at the minute), perfect landings 60 (7.5 each of the 8 sweet spots), double flips 20 (2.5 each,
 * full at 8) and the flow streak 20 (the longest run of clean jumps, 0.4 each, full at 50). flipRev 10 (29 Oct 2026: time
 * survived 150, gold stars 15, star trails 15, sweet landings 10, double flips 10) stays proved by flip-rev11-check's
 * legacy runs and arcade-phone-notes-check.
 *
 * Perfect runs: the stored witness routes (scripts/fixtures/flip-x200-witness.json.gz, one per tuning and fresh room
 * seed, each proved to last the minute on flipRev 8's play, which flipRev 11 keeps) replayed through the server on
 * flipRev 11; every witness that lasts the minute with no crash saved, lands all eight sweet spots, makes at least eight
 * double flips and a flow streak of at least 50 must score 200 (nearly all do). One built state (a witness's end state)
 * is scored by the sim's own score function as well.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { flipGameFor, flipSweetsTaken, FLIP_REV_DEAL, FLIP_REV_GRACE, FLIP_V11_DOUBLES, FLIP_V11_STREAK_FULL, FLIP_V13, FLIP_V13_CORE_FULL, FLIP_V13_CRASH_COST, FLIP_V13_SWEETS_FULL, FLIP_V8_SWEETS, type FlipState } from "../../src/lib/arcade/flip";
import { scoreList } from "../../src/lib/duel/scoreList";
import { flipTakesAllV13 } from "../flip-deal";
import { replayFlipRun } from "../../src/lib/duel/flip";
import { encodeFlipLog, FLIP_WITNESS_FIXTURE, type FlipWitness } from "../flip-x200-record";
import { flipTap } from "../flip-x200-plan";
import type { StdEntry, StdRun } from "../arcade-standard/entry";

const witnesses = (): FlipWitness[] => JSON.parse(gunzipSync(readFileSync(FLIP_WITNESS_FIXTURE)).toString()) as FlipWitness[];
/** A witness on flipRev 11 that takes every part's maximum. */
export const flipTakesAll = (s: FlipState) =>
  s.ended === 1 && !(s.saves ?? 0) && flipSweetsTaken(s) === FLIP_V8_SWEETS && (s.combos ?? 0) >= FLIP_V11_DOUBLES && (s.bestStreak ?? 0) >= FLIP_V11_STREAK_FULL;

// Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): rooms deal flipRev 13 (grace: no
// crash ends the run, each costs 10 s of clean time; clean time full at 55 s, perfect landings at 5 of 8), so the entry
// names flipRev 13 after flipRev 12, and its perfect runs are the witness routes taking every flipRev 13 part's maximum.
export const entry: StdEntry = {
  type: "flip",
  field: "flipRev",
  rev: FLIP_REV_GRACE,
  before: FLIP_REV_DEAL,
  parts: FLIP_V13.parts,
  spec: FLIP_V13,
  perfect() {
    const out: StdRun[] = [];
    let every = 0;
    for (const w of witnesses()) {
      const { raw, state } = encodeFlipLog(FLIP_REV_GRACE, w.seed, w.taps.map(flipTap));
      if (!flipTakesAllV13(state)) continue;
      every++;
      const r = replayFlipRun(w.seed, raw, FLIP_REV_GRACE);
      out.push({ label: `witness seed ${w.seed} (server replay${r.flagged ? ", FLAGGED" : ""})`, score: r.flagged ? -1 : r.score });
      if (out.length === 1) out.push({ label: `witness seed ${w.seed}'s end state (the sim's score)`, score: flipGameFor(FLIP_REV_GRACE).score(state) });
    }
    console.log(`  flip: ${every} of ${witnesses().length} witness routes take every part's maximum on flipRev 13`);
    if (every < 200) out.push({ label: `at least 200 witnesses take every part's maximum (${every})`, score: 0 });
    return out;
  },
  played() {
    const seed = witnesses()[0]!.seed;
    // One flip at the start, then nothing: the runner rides the ceiling into the first hazard there.
    const one = encodeFlipLog(FLIP_REV_GRACE, seed, [flipTap(1)]);
    const r = replayFlipRun(seed, one.raw, FLIP_REV_GRACE);
    // A state that has acted and earned nothing at all (tick 0): stdTotal's floor of 1.
    const game = flipGameFor(FLIP_REV_GRACE);
    const bare = { ...game.init(seed), acted: 1 };
    return [
      { label: `one flip at tick 1 (seed ${seed}, ${r.survivedSeconds.toFixed(1)} s)`, score: r.flagged ? 0 : r.score },
      { label: "an acted state with nothing earned", score: game.score(bare) },
    ];
  },
  idle() {
    const seed = witnesses()[0]!.seed;
    const r = replayFlipRun(seed, encodeFlipLog(FLIP_REV_GRACE, seed, []).raw, FLIP_REV_GRACE);
    return [{ label: `no input (seed ${seed}, ${r.survivedSeconds.toFixed(1)} s)`, score: r.flagged ? -1 : r.score }];
  },
  help: { terms: ["Clean time", "half second", "up to 100", "10 s for each crash", "Perfect landings", "Flow streak"] },
};

/** flipRev 13's help score list, as the "?" help showed it until flipRev 16 (22 Dec 2026): the older stamps' checks read it here. */
export const FLIP_V13_HELP = scoreList(
  FLIP_V13.parts.map((p) => ({
    label: p.label,
    how: {
      core: `every half second you run counts, less ${FLIP_V13_CRASH_COST / 2} s for each crash; ${FLIP_V13_CORE_FULL / 2} s clean for all of it`,
      sweets: `${60 / FLIP_V13_SWEETS_FULL} for each perfect landing (${FLIP_V13_SWEETS_FULL} for all of it)`,
      doubles: "2.5 for each double flip",
      flow: `your longest run of clear rows (${FLIP_V11_STREAK_FULL} in a row for all of it)`,
    }[p.key]!,
    max: p.max,
  })),
  { total: 200 },
);

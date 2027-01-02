/**
 * arcade-standard-check's entry for `fivehands` (Five Hands fiveHandsRev 4 since D6, 22 Nov 2026: rev 3's game, 200 at
 * 128 hand points; Cards & Board;
 * docs/arcade-standard/fivehands.md): born on the standard at rev 1 (hand points 160 + made hands 40); rev 2 (1 Nov
 * 2026) one part, hand points on the steep table to 200, full at FH_CORE_FULL_V2; rev 3 (3 Nov 2026) one part, the
 * flat table's hand points (pair 15 … straight flush 50) of the five rows plus a bonus column picked once they are
 * complete, summed, times 1.4 (floor of × 7 ÷ 5), capped at 200, at least 1 for a played run.
 *
 * Five Hands is the standard's one named exception to "a perfect run scores 200 on every deal"
 * (NOT_200_ON_EVERY_DEAL in arcade-standard-check): the deck is the seed's first shuffle and some decks can't reach 200
 * even placed perfectly. Its perfect runs are each deck's exact best arrangement (scripts/cards/fiveHandsBest.ts)
 * through the server's replay, each scoring exactly min(200, floor(its hand points × 1.4)); the core's straight line is 1.4 points a
 * hand point to the cap (full at 143).
 *
 * fiveHandsRev 5 (22 Dec 2026, the draft; docs/gameplay/games/fivehands.md): one part, the complete hands' points added
 * up, capped at 200. Its perfect runs are dealt decks' proof lines, each scoring 200 (fivehands-draft-check replays them
 * all). The older stamps' lines below are kept.
 *
 * Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps): the entry moved to the new stamp; the older stamp's lines kept.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import {
  FH_CORE_FULL, FH_CORE_FULL_V2, FH_CORE_MAX, FH_CORE_MAX_V2, FH_HAND_EACH, fhDeal, fhTotals, fiveHandsGameFor, fiveHandsStdParts, type FhState,
} from "../../src/lib/arcade/cards/fiveHands";
import { replayFiveHandsRun } from "../../src/lib/duel/cards";
import { FH_DRAFT_LEVELS, FH_REV_DRAFT, FH_REV_TIMED, FH_STD_SPEC_V5, fhStdPartsOf, fiveHandsDraftGame } from "../../src/lib/arcade/cards/fiveHandsDraft";
import { fhDraftProofRun } from "../cards/fiveHandsDraftBots";
import { fhBest } from "../cards/fiveHandsBest";
import { fiveHandsFlawless } from "../cards/flawless";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.fivehands!.spec!;
/** Rev 3's points for a hand-point total, written out here (not the sim's helper): floor(total × 7 ÷ 5), capped at 200. */
const x14 = (total: number) => Math.min(200, Math.floor((total * 7) / 5));
/** Rev 4's, written out here: floor(total × 200 ÷ 112), capped at 200. */
// Changed with Joe's approval, 23 Nov 2026 (D6: fiveHandsRev 4 tuned to 200 at 112 hand points before it shipped).
const at128 = (total: number) => Math.min(200, Math.floor((total * 200) / 112));
const game = fiveHandsGameFor(3);
const game4 = fiveHandsGameFor(4);
const game5 = fiveHandsDraftGame("normal");
const game6 = fiveHandsDraftGame("normal", FH_REV_TIMED);
const rec5 = (s: FhState) => Object.fromEntries((fhStdPartsOf(s) ?? []).map((p) => [p.key, p.points]));
const rec = (s: FhState) => Object.fromEntries((fiveHandsStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: FhState) => Object.fromEntries((fiveHandsStdParts(s) ?? []).map((p) => [p.key, p.max]));

/** Seed 9's rev-3 best filled a card at a time (rows' dealt cards first, then slot by slot): every partial set of rows. */
const SEED = 9;
const BEST = fhBest(SEED, 3).rows;
const PARTIALS: number[][][] = [];
for (let k = 1; k <= 5; k++) for (let r = 0; r <= 5; r++) PARTIALS.push(BEST.map((row, i) => row.slice(0, i < r ? k + 1 : k).slice(0, 5)));

/** A stamp's proof lines on two decks a level, through the server replay. */
const lines = (rev: number) => FH_DRAFT_LEVELS.flatMap((level) => [0, 57].map((k) => {
  const run = fhDraftProofRun(level, k, rev);
  return { label: `fiveHandsRev ${rev}, ${level} deck ${k}'s proof line through the server replay`, score: run.score, want: 200, parts: rec5(run.state), partMaxes: Object.fromEntries((fhStdPartsOf(run.state) ?? []).map((p) => [p.key, p.max])) };
}));

export const entry: StdEntry = {
  type: "fivehands",
  field: "fiveHandsRev",
  // fiveHandsRev 6 since 2 Jan 2027 (rev 5 before it, `earlier` below).
  rev: FH_REV_TIMED,
  before: FH_REV_DRAFT,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () => lines(FH_REV_TIMED),
  // Changed with Joe's approval, 23 Nov 2026 (D6): played, idle and the help on rev 4.
  played: () => [
    { label: "a tap that placed nothing", score: game4.score({ ...game4.init(4), acted: 1 }), want: 1 },
    { label: "fiveHandsRev 5: a tap that placed nothing", score: game5.score({ ...game5.init(4), acted: 1 }), want: 1 },
    { label: "fiveHandsRev 6: a tap that placed nothing", score: game6.score({ ...game6.init(4), acted: 1 }), want: 1 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: game4.score(game4.init(12)) }, { label: "fiveHandsRev 5: an untouched init(12)", score: game5.score(game5.init(12)) }, { label: "fiveHandsRev 6: an untouched init(12)", score: game6.score(game6.init(12)) }],
  // Changed with Joe's approval, 23 Nov 2026 (D6: fiveHandsRev 4 tuned to 200 at 112 hand points before it shipped).
  help: { terms: ["hands", "pair 15", "straight flush 50", "complete hands only"] },
  extra(ok) {
    let straight = true;
    for (const rows of PARTIALS) {
      const { total } = fhTotals(rows, 3);
      const parts = fiveHandsStdParts({ ...game.init(SEED), rows, acted: 1 })!;
      if (parts.length !== 1 || parts[0]!.points !== x14(total)) straight = false;
    }
    ok(straight, "fivehands: the one part is min(200, floor(hand points × 1.4)) on every partial rev-3 best");
    ok(x14(100) === 140 && x14(142) === 198 && x14(143) === 200 && x14(160) === 200, "fivehands: × 1.4 anchors (100 → 140, 142 → 198, 143 → 200, 160 → 200)");
    // Rev 4 (D6, 22 Nov 2026): the same rows and column on a straight line to 200 at 128.
    let line4 = true;
    for (const rows of PARTIALS) {
      const { total } = fhTotals(rows, 4);
      const parts = fiveHandsStdParts({ ...game4.init(SEED), rows, acted: 1 })!;
      if (parts.length !== 1 || parts[0]!.points !== at128(total)) line4 = false;
    }
    // Changed with Joe's approval, 23 Nov 2026 (D6: fiveHandsRev 4 tuned to 200 at 112 hand points before it shipped).
    ok(line4, "fivehands rev 4: the one part is min(200, floor(hand points × 200 ÷ 112)) on every partial best");
    ok(at128(56) === 100 && at128(111) === 198 && at128(112) === 200 && at128(160) === 200, "fivehands rev 4: anchors (56 → 100, 111 → 198, 112 → 200, 160 → 200)");
    ok(JSON.stringify({ ...game4.init(SEED), rev: 3 }) === JSON.stringify(game.init(SEED)), "fivehands rev 4: rev 3's deck and opening state exactly");
    // A built state over the cap: five straight flushes (250 on the table) pay 200.
    const flushes = [0, 1, 2, 3].map((s) => [0, 1, 2, 3, 4].map((r) => s * 13 + r)).concat([[5, 6, 7, 8, 9]]);
    const capped = fiveHandsStdParts({ ...game.init(SEED), rows: flushes, acted: 1 })!;
    ok(fhTotals(flushes, 3).total === 250 && capped[0]!.points === 200 && game.score({ ...game.init(SEED), rows: flushes, acted: 1 }) === 200, "fivehands: 250 hand points (× 1.4 = 350) are capped at 200");
    // Rev 5: a row counts only once it is complete, and the hand points are the score, capped at 200.
    const open5 = { ...game5.init(SEED), acted: 1 };
    ok(game5.score({ ...open5, rows: [flushes[0]!, [], [], [], []] }) === 50 && game5.score({ ...open5, rows: flushes }) === 200, "fivehands rev 5: one complete straight flush pays 50 alone, five are capped at 200");
    // Rev 6: the same hand points pay 150 at 200, and naming the column quickly up to 50 more, by the share of the 200 made.
    const open6 = { ...game6.init(SEED), acted: 1 };
    const won6 = { ...open6, rows: flushes, turn: 20, pick: 0, ended: 1 };
    ok(game6.score({ ...open6, rows: [flushes[0]!, [], [], [], []] }) === 37 && game6.score({ ...open6, rows: flushes }) === 150, "fivehands rev 6: one complete straight flush pays 37 (50 of 200 hand points), five pay 150 with no column named");
    ok([1800, 3150, 4500].map((finishTick) => game6.score({ ...won6, finishTick })).join() === "200,175,150", "fivehands rev 6: the speed part in full at 30 s, half at 52.5 s, nothing at 75 s");
    ok(JSON.stringify({ ...game6.init(SEED), rev: 5 }) === JSON.stringify(game5.init(SEED)), "fivehands rev 6: rev 5's deck and opening state exactly");
    // Rev 2 (stored rounds): its one part, full at FH_CORE_FULL_V2, exactly as before.
    const v2 = fiveHandsGameFor(2);
    const w2 = fhDeal(SEED, 2).witness;
    const p2 = fiveHandsStdParts({ ...v2.init(SEED), rows: w2, acted: 1 })!;
    ok(p2.length === 1 && p2[0]!.max === FH_CORE_MAX_V2 && p2[0]!.points === Math.floor((FH_CORE_MAX_V2 * Math.min(fhTotals(w2, 2).total, FH_CORE_FULL_V2)) / FH_CORE_FULL_V2), "fivehands: rev 2 keeps hand points to 200, full at 49");
    // Rev 1 (stored rounds): its two parts exactly as before.
    const v1 = fiveHandsGameFor(1);
    const w1 = fhDeal(SEED, 1).witness;
    const p1 = fiveHandsStdParts({ ...v1.init(SEED), rows: w1, acted: 1 })!;
    const t1 = fhTotals(w1, 1);
    ok(p1.length === 2 && p1[0]!.points === Math.floor((FH_CORE_MAX * Math.min(t1.total, FH_CORE_FULL)) / FH_CORE_FULL) && p1[1]!.points === FH_HAND_EACH * t1.made, "fivehands: rev 1 keeps hand points 160 (full at 23) and made hands 8 a row");
  },
};

const { help: _help, extra: _extra, ...shared } = entry;

/** fiveHandsRev 5 (22 Dec 2026 to 2 Jan 2027, one part), with rev 4's exact bests. */
export const earlier: StdEntry = {
  ...shared,
  // Changed with Joe's approval, 23 Nov 2026 (D6): fiveHandsRev 4 (rev 3 before it).
  // fiveHandsRev 5 since 22 Dec 2026 (rev 4 before it).
  rev: FH_REV_DRAFT,
  before: 4,
  parts: FH_STD_SPEC_V5.parts,
  spec: FH_STD_SPEC_V5,
  perfect: () => [
    ...lines(FH_REV_DRAFT),
    ...[0, 1, 2, 77].map((seed) => {
      const best = fhBest(seed, 3);
      // Changed with Joe's approval, 23 Nov 2026 (D6): rev 3's exact best played on rev 4, scored on the 128 line.
      const r = replayFiveHandsRun(seed, fiveHandsFlawless(seed, 20, 3).raw, 4);
      const want = Math.max(1, at128(best.total));
      return { label: `seed ${seed}'s exact best (${best.total} hand points) through the server replay`, score: r.score, want, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  ],
};

/**
 * puckRev 4 (Puck Rush at its signed size, 2 Jan 2027): any seed is dealt, and the deal proves each of its ten serves against
 * the quarter of the run it is played in, so the proof plays those strikes on the seeds other checks use and on real deals.
 */
import { PR4_LEVELS, PR_U, type PrLevel } from "../../../src/lib/arcade/puckrush";
import type { Level } from "../../../src/lib/levels/levels";
import { puckRushOracleRun } from "../../puckrush-oracle";
import { dealAt } from "../lib";
import { dealtWith, type Proof } from "../proof";

const DEALS = 200;
const at = (v: number) => Math.round((v / PR_U) * 10000) / 10000;
/** A level's settings as gameLevels.ts keeps them. */
const plain = (level: PrLevel) => ({
  target: PR4_LEVELS[level].target,
  quarters: PR4_LEVELS[level].stages.map((q) => [q.course, at(q.sway), at(q.stay), at(q.glide), at(q.keeperSpeed), q.delay, at(q.reach), Math.round((q.open * 360) / 6553.6) / 10]),
});

export const proof: Proof = {
  type: "puckrush",
  field: "puckRev",
  rev: 4,
  before: 3,
  count: () => DEALS,
  win: (level, n) => {
    // the first half are what rooms deal, the rest the small seeds and the far ones
    const seed = n < DEALS / 2 ? (dealAt("puckrush", level, n) as unknown as { seed: number }).seed : n % 2 ? n : (Math.imul(n, 2654435761) >>> 0);
    return { puzzle: dealtWith("puckrush", level, { seed }), raw: puckRushOracleRun(seed, level as PrLevel, 4).raw };
  },
  holds: (_level: Level, p: { seed: number }) => Number.isInteger(p.seed) && p.seed >= 0,
  levels: { easy: plain("easy"), normal: plain("normal"), hard: plain("hard"), expert: plain("expert") },
};

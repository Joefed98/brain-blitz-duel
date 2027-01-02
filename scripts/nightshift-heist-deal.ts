/**
 * Night Shift's proved deal on shiftRev 2 (the bank heist, 22 Dec 2026; docs/arcade-standard/nightshift.md "shiftRev 2"):
 * writes src/lib/duel/nightshiftDealV2.server.ts. A seed is kept for a level only when the oracle's run scores exactly 200
 * through the server's grade of the dealt puzzle, never seen or flagged; the same walk with a person's hands (a tap only
 * where the way needs one, never more than NS_HANDS_PER_S a second over the run) does too; and its floors build quickly.
 *
 * With --rev=3 it is shiftRev 3's deal (2 Jan 2027), the same rule on that stamp's floors: src/lib/duel/nightshiftDealV3.server.ts.
 *
 *   bun scripts/nightshift-heist-deal.ts [--rev=3] [--check]
 */
import { nsInit } from "../src/lib/arcade/nightshift";
import type { PuzzleData } from "../src/lib/duel/types";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { nightshiftTimeMs } from "../src/lib/duel/nightshift";
import { dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { phoneRun } from "./nightshift-lib";
import { nightshiftHandsEvents, nightshiftOracleEvents } from "./nightshift-oracle";

/** The most draws a run's three floors may take between them, and the hands' taps a second. */
export const NS_DEAL_TRIES = 40;
export const NS_HANDS_PER_S = 2;

export const heistPuzzle = (seed: number, level: ActionLevel, rev = 2): PuzzleData =>
  ({ type: "nightshift", seed, shiftRev: rev, ...(level === "normal" ? {} : { level }), timeLimitMs: nightshiftTimeMs(level) }) as PuzzleData;

/** A log through the server's grade of the dealt puzzle. */
export function heistProof(seed: number, level: ActionLevel, events?: ArcadeInputEvent[], rev = 2) {
  const run = phoneRun(seed, level, events ?? nightshiftOracleEvents(seed, level, rev), rev);
  return { ...run, ...graded(heistPuzzle(seed, level, rev), run.raw) };
}

export const heistTries = (seed: number, level: ActionLevel, rev = 2): number => nsInit(seed, level, rev).floors.reduce((n, f) => n + f.tries!, 0);

/** A seed the deal keeps. */
export function heistKeep(level: ActionLevel, seed: number, rev = 2): boolean {
  if (heistTries(seed, level, rev) > NS_DEAL_TRIES) return false;
  const o = heistProof(seed, level, undefined, rev);
  if (o.score !== 200 || o.flagged || o.live.seen) return false;
  const hands = nightshiftHandsEvents(seed, level, rev);
  const h = heistProof(seed, level, hands, rev);
  return h.score === 200 && !h.flagged && hands.length <= (h.live.finishTick / 60) * NS_HANDS_PER_S;
}

const REV = process.argv.includes("--rev=3") ? 3 : 2;
if (import.meta.main)
  runDealScript({
    file: `src/lib/duel/nightshiftDealV${REV}.server.ts`,
    doc: `Night Shift's proved deal on shiftRev ${REV} (${REV === 3 ? "2 Jan 2027" : "the bank heist, 22 Dec 2026"}; built by \`bun scripts/nightshift-heist-deal.ts${REV === 3 ? " --rev=3" : ""}\`,\n * do not edit): for each level, the seeds on which the oracle, and the same walk with a person's hands, clear all three\n * floors unseen for exactly 200 through the server's grade of the dealt puzzle.`,
    name: `NIGHTSHIFT_V${REV}_DEAL`,
    pick: `nightshiftDealSeedV${REV}`,
    candidates: dealCandidates(1200, 0x4e53),
    max: 220,
    keep: (level, seed) => heistKeep(level, seed, REV),
  });

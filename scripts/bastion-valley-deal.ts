/**
 * Iron Wall's proved deal on bastionRev 8 (River Valley, 22 Dec 2026; docs/arcade-standard/bastion.md "bastionRev 8"):
 * writes src/lib/duel/bastionDealV8.server.ts. A seed is kept for a level only when the proof run (bastion-valley-oracle.ts
 * PROOF_HANDS: a tank seen for a third of a second before it is shot at, a shot every 0.45 s at most) destroys the whole
 * force with the base untouched for exactly 200 through the server's grade of the dealt puzzle.
 *
 *   bun scripts/bastion-valley-deal.ts [--check]      (or one level at a time: --level=<l> --out=<json>, then --from=<dir>)
 */
import { BASTION_REV_VALLEY, bastionValleyGamesOf, valleyCheckpoint, VALLEY_CHECKPOINT_INTERVAL } from "../src/lib/arcade/bastionValley";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeBastionValleyRun } from "../src/lib/duel/bastion";
import type { PuzzleData } from "../src/lib/duel/types";
import { asPhone, dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { PROOF_HANDS, valleyRun } from "./bastion-valley-oracle";

export const valleyPuzzle = (seed: number, level: ActionLevel, rev: number = BASTION_REV_VALLEY): PuzzleData =>
  ({ type: "bastion", seed, bastionRev: rev, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

/** A log as the phone sends it, and the server's grade of it. */
export function valleyGraded(seed: number, level: ActionLevel, events: readonly ArcadeInputEvent[], rev: number = BASTION_REV_VALLEY) {
  const sent = asPhone({ game: bastionValleyGamesOf(rev)[level], checkpoint: valleyCheckpoint, interval: VALLEY_CHECKPOINT_INTERVAL, encode: encodeBastionValleyRun }, seed, events);
  return { ...graded(valleyPuzzle(seed, level, rev), sent.raw), ...sent };
}

/** A seed the deal keeps. */
export function valleyKeep(level: ActionLevel, seed: number): boolean {
  const g = valleyGraded(seed, level, valleyRun(seed, level, PROOF_HANDS).events);
  return g.score === 200 && !g.flagged;
}

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/bastionDealV8.server.ts",
    doc: `Iron Wall's proved deal on bastionRev 8 (River Valley, 22 Dec 2026; built by \`bun scripts/bastion-valley-deal.ts\`,\n * do not edit): for each level, the seeds on which a run held to a person's limits destroys the whole force with the\n * base untouched for exactly 200 through the server's grade of the dealt puzzle.`,
    name: "BASTION_V8_DEAL",
    pick: "bastionDealSeedV8",
    candidates: dealCandidates(200, 0x4957),
    max: 150,
    keep: valleyKeep,
  });

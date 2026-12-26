/**
 * High Rise's proved deal on skylineRev 15 (the planned pairs, 22 Dec 2026; docs/arcade-standard/skyline.md "skylineRev
 * 15"): writes src/lib/duel/skylineDealV15.server.ts. A seed is kept for a level only when a run held to a person's
 * limits (no tap sooner than SETTLE ticks after its floor comes in) lands all 40 floors without a miss for exactly 200
 * through the server's grade of the dealt puzzle.
 *
 *   bun scripts/skyline-pairs-deal.ts [--check]
 */
import { skylineAimOf, skylineCheckpoint, skylineGameFor, skylinePairDrop, SKYLINE_CHECKPOINT_INTERVAL, SKYLINE_REV_PAIRS, type SkylineState } from "../src/lib/arcade/skyline";
import { encodeSkylineRun } from "../src/lib/duel/skyline";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";

/** The soonest tap after a floor comes in (0.25 s), and how long the run looks ahead for its best drop. */
export const PAIRS_SETTLE = 15;
const LOOK = 200;

export const pairsPuzzle = (seed: number, level: ActionLevel): PuzzleData =>
  ({ type: "skyline", seed, skylineRev: SKYLINE_REV_PAIRS, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

/** The best drop from here: the first perfect one, else the one nearest its aim within the look-ahead. */
function nextTap(game: ReturnType<typeof skylineGameFor>, from: SkylineState): number {
  let s = from;
  let best = { tick: -1, off: Number.POSITIVE_INFINITY };
  for (let i = 0; i < LOOK && !game.isOver(s); i++) {
    if (i >= PAIRS_SETTLE) {
      const drop = skylinePairDrop(s, s.x);
      const off = Math.abs(s.x - skylineAimOf(s));
      if (drop?.perfect) return s.tick + 1;
      if (drop && off < best.off) best = { tick: s.tick + 1, off };
    }
    s = game.step(s, false);
  }
  return best.tick;
}

/** The proof run's taps, and the state it ends on. */
export function pairsOracle(seed: number, level: ActionLevel): { taps: number[]; state: SkylineState } {
  const game = skylineGameFor(SKYLINE_REV_PAIRS, level);
  let s = game.init(seed);
  const taps: number[] = [];
  while (!game.isOver(s)) {
    const at = nextTap(game, s);
    if (at < 0) break;
    while (s.tick < at) s = game.step(s, s.tick + 1 === at);
    taps.push(at);
  }
  return { taps, state: s };
}

/** Taps as the phone sends them, and the server's grade of them. */
export function pairsProof(seed: number, level: ActionLevel, taps: readonly number[]) {
  const game = skylineGameFor(SKYLINE_REV_PAIRS, level);
  const on = new Set(taps);
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, on.has(s.tick + 1));
    if (s.tick % SKYLINE_CHECKPOINT_INTERVAL === 0) checkpoints.push(skylineCheckpoint(s));
  }
  const raw = encodeSkylineRun({ seed, claimedScore: game.score(s), inputs: [...taps], endTick: s.tick, checkpoints });
  return { ...graded(pairsPuzzle(seed, level), raw), raw, state: s };
}

/** A seed the deal keeps. */
export function pairsKeep(level: ActionLevel, seed: number): boolean {
  const g = pairsProof(seed, level, pairsOracle(seed, level).taps);
  return g.score === 200 && !g.flagged && g.state.livesLost === 0;
}

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/skylineDealV15.server.ts",
    doc: `High Rise's proved deal on skylineRev 15 (the planned pairs, 22 Dec 2026; built by \`bun scripts/skyline-pairs-deal.ts\`,\n * do not edit): for each level, the seeds on which a run held to a person's limits lands all 40 floors without a miss for\n * exactly 200 through the server's grade of the dealt puzzle.`,
    name: "SKYLINE_V15_DEAL",
    pick: "skylineDealSeedV15",
    candidates: dealCandidates(400, 0x4852),
    max: 300,
    keep: pairsKeep,
  });

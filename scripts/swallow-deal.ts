/**
 * Builds Swallow the Sun's deal: 120 seeds a level, each proved to score exactly 200 through the server replay (proved-deal-lib.ts).
 *
 *   bun scripts/swallow-deal.ts           # write the files (four processes)
 *   bun scripts/swallow-deal.ts --check   # fail if they differ from a rebuild
 */
import { encodeSwallowRun, replaySwallowRun } from "../src/lib/duel/swallow";
import { swallowCheckpoint, SWALLOW_CHECKPOINT_INTERVAL, swallowGameFor, type SwallowCheckpoint } from "../src/lib/arcade/swallow";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";
import { buildDeal } from "./proved-deal-lib";
import { solveSwallow } from "./swallow-oracle";

export const SWALLOW_WITNESS = "scripts/fixtures/swallow-deal-witness.json.gz";

/** A log as the phone sends it, with its checkpoints, replayed by the server. */
export function swallowThroughServer(seed: number, level: Level, log: readonly ArcadeInputEvent[]) {
  const g = swallowGameFor(level);
  const at = new Map(log.map((e) => [e.t, e]));
  const checkpoints: SwallowCheckpoint[] = [];
  let s = g.init(seed);
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % SWALLOW_CHECKPOINT_INTERVAL === 0 || g.isOver(s)) checkpoints.push(swallowCheckpoint(s));
  }
  const raw = encodeSwallowRun({ seed, claimedScore: g.score(s), events: [...log], endTick: s.tick, checkpoints });
  return { raw, claimed: g.score(s), result: replaySwallowRun(seed, raw, level) };
}

if (import.meta.main) {
  await buildDeal({
    script: import.meta.path, name: "Swallow the Sun", constant: "SWALLOW", stamp: "swallowRev 1", salt: 0x5a11, out: "src/lib/duel/swallowDeal.server.ts", witness: SWALLOW_WITNESS, oracle: "scripts/swallow-oracle.ts", dealSeedName: "swallowDealSeed",
    prove: (seed, level) => {
      for (let salt = 0; salt < 3; salt++) {
        const p = solveSwallow(seed, level, { salt });
        if (p.score !== 200) continue;
        const r = swallowThroughServer(seed, level, p.log).result;
        if (r.score === 200 && !r.flagged) return p.log;
      }
      return null;
    },
  });
}

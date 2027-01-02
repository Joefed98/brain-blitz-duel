/**
 * Builds Flail's deal: 120 seeds a level, each proved to score exactly 200 through the server replay (proved-deal-lib.ts).
 *
 *   bun scripts/flail-deal.ts           # write the files (four processes)
 *   bun scripts/flail-deal.ts --check   # fail if they differ from a rebuild
 */
import { encodeFlailRun, replayFlailRun } from "../src/lib/duel/flail";
import { flailCheckpoint, FLAIL_CHECKPOINT_INTERVAL, flailGameFor, type FlailCheckpoint } from "../src/lib/arcade/flail";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";
import { buildDeal } from "./proved-deal-lib";
import { solveFlail } from "./flail-oracle";

export const FLAIL_WITNESS = "scripts/fixtures/flail-deal-witness.json.gz";
/** flailRev 2's own proofs, only for the dealt seeds whose first proof no longer reaches 200 on it (scripts/flail-rev2-witness.ts). */
export const FLAIL_WITNESS_V2 = "scripts/fixtures/flail-rev2-witness.json.gz";

/** A log as the phone sends it, with its checkpoints, replayed by the server. */
export function flailThroughServer(seed: number, level: Level, log: readonly ArcadeInputEvent[], rev?: number) {
  const g = flailGameFor(level, rev);
  const at = new Map(log.map((e) => [e.t, e]));
  const checkpoints: FlailCheckpoint[] = [];
  let s = g.init(seed);
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % FLAIL_CHECKPOINT_INTERVAL === 0 || g.isOver(s)) checkpoints.push(flailCheckpoint(s));
  }
  const raw = encodeFlailRun({ seed, claimedScore: g.score(s), events: [...log], endTick: s.tick, checkpoints });
  return { raw, claimed: g.score(s), result: replayFlailRun(seed, raw, level, undefined, rev) };
}

if (import.meta.main) {
  await buildDeal({
    script: import.meta.path, name: "Flail", constant: "FLAIL", stamp: "flailRev 1", salt: 0xf1a1, out: "src/lib/duel/flailDeal.server.ts", witness: FLAIL_WITNESS, oracle: "scripts/flail-oracle.ts", dealSeedName: "flailDealSeed",
    prove: (seed, level) => {
      for (let salt = 0; salt < 3; salt++) {
        const p = solveFlail(seed, level, { salt });
        if (p.score !== 200) continue;
        const r = flailThroughServer(seed, level, p.log).result;
        if (r.score === 200 && !r.flagged) return p.log;
      }
      return null;
    },
  });
}

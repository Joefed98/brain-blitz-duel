/**
 * Hit Me's proofs on hitRev 2 (tool code; docs/arcade-standard/hitme.md): the prover's log for every dealt seed, kept so the check
 * replays them in seconds where finding them takes minutes. log: ticks since the last move, then the lane × 2, and 1 more for a shot.
 *
 *   bun scripts/hitme-rev2-witness.ts   # about six minutes
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { HIT_REV_QUEUE } from "../src/lib/arcade/hitme";
import { HITME_DEALS } from "../src/lib/duel/hitmeDeal.server";
import { LEVELS } from "../src/lib/levels/levels";
import { proveRun } from "./hitme-lib";

const out: Record<string, { seed: number; log: number[] }[]> = {};
for (const level of LEVELS) {
  let short = 0;
  out[level] = HITME_DEALS[level].map((seed) => {
    const run = proveRun(seed, level, undefined, HIT_REV_QUEUE);
    if (run.result.score !== 200 || run.result.flagged) short++;
    return { seed, log: run.events.flatMap((e, i) => [e.t - (i ? run.events[i - 1]!.t : 0), e.a * 2 + e.b]) };
  });
  console.log(`${level}: ${out[level]!.length - short} of ${out[level]!.length} at 200`);
}
writeFileSync(new URL("fixtures/hitme-rev2-witness.json.gz", import.meta.url), gzipSync(JSON.stringify(out), { level: 9 }));

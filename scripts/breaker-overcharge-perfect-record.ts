/**
 * Records scripts/fixtures/breaker-overcharge-perfect.json (Overcharge, lane C, O2, 29 Nov 2026): a brkRev 14 Normal run
 * that scores 200 through the server replay, every part at its maximum, in breaker-ladder-perfect.json's format
 * ({ rev, seed, raw }), for arcade-standard-check's breaker entry on the dealt stamp (the line is Joe's to approve). It is
 * breaker-ladder-perfect.json's own run (brkRev 13 plays brkRev 14 tick for tick) with its checkpoints taken on brkRev 14.
 *
 *   bun scripts/breaker-overcharge-perfect-record.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { breakerGameFor, breakerStdParts, brkCheckpoint, BRK_CHECKPOINT_INTERVAL, BRK_REV_OVERCHARGE, type BrkState } from "../src/lib/arcade/breaker";
import { decodeBreakerRun, encodeBreakerRun, replayBreakerRun } from "../src/lib/duel/breaker";

const old = JSON.parse(readFileSync("scripts/fixtures/breaker-ladder-perfect.json", "utf8")) as { rev: number; seed: number; raw: string };
const events = decodeBreakerRun(gunzipSync(Buffer.from(old.raw, "base64")).toString("utf8")).events;
const game = breakerGameFor(BRK_REV_OVERCHARGE);
const at = new Map(events.map((e) => [e.t, e]));
let s = game.init(old.seed) as BrkState;
const checkpoints: ReturnType<typeof brkCheckpoint>[] = [];
while (!game.isOver(s) && s.tick < game.runTicks) {
  s = game.step(s, at.get(s.tick + 1) ?? null) as BrkState;
  if (s.tick % BRK_CHECKPOINT_INTERVAL === 0) checkpoints.push(brkCheckpoint(s));
}
const raw = encodeBreakerRun({ seed: old.seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
const run = replayBreakerRun(old.seed, raw, BRK_REV_OVERCHARGE);
const p = breakerStdParts(run.state);
if (run.flagged || run.score !== 200 || p.core !== 140 || p.clear !== 10 || p.speed !== 20 || p.gold !== 30) {
  console.log(`not full: ${run.score} (${JSON.stringify(p)})`);
  process.exit(1);
}
writeFileSync("scripts/fixtures/breaker-overcharge-perfect.json", JSON.stringify({ rev: BRK_REV_OVERCHARGE, seed: old.seed, raw: gzipSync(raw).toString("base64") }) + "\n");
console.log(`recorded seed ${old.seed}: 200 through the server replay on brkRev 14, every part full (${p.ocBricks} bricks in Overcharge)`);

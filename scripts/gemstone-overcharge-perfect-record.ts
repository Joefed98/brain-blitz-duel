/**
 * Records scripts/fixtures/gemstone-overcharge-perfect.json (Overcharge, lane C, O3, 29 Nov 2026): a matchupRev 15 Normal
 * run that scores 200 through the server replay, every part at its maximum, in d6-gemstone-perfect.json's format
 * ({ seed, raw }), for arcade-standard-check's matchup entry on the dealt stamp (the line is Joe's to approve). It is
 * d6-gemstone-perfect.json's own run (matchupRev 14 plays matchupRev 15 tick for tick) with its checkpoints taken on
 * matchupRev 15.
 *
 *   bun scripts/gemstone-overcharge-perfect-record.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { MATCHUP_CHECKPOINT_INTERVAL, matchupCheckpoint, matchupGameFor, matchupStdParts, MATCHUP_REV_OVERCHARGE, type MatchupState } from "../src/lib/arcade/matchup";
import { decodeMatchupRun, encodeMatchupRun, replayMatchupRun } from "../src/lib/duel/matchup";

const old = JSON.parse(readFileSync("scripts/fixtures/d6-gemstone-perfect.json", "utf8")) as { seed: number; raw: string };
const events = decodeMatchupRun(gunzipSync(Buffer.from(old.raw, "base64")).toString("utf8")).events;
const game = matchupGameFor(MATCHUP_REV_OVERCHARGE);
const at = new Map(events.map((e) => [e.t, e]));
let s = game.init(old.seed) as MatchupState;
const checkpoints: ReturnType<typeof matchupCheckpoint>[] = [];
while (!game.isOver(s) && s.tick < game.runTicks) {
  s = game.step(s, at.get(s.tick + 1) ?? null) as MatchupState;
  if (s.tick % MATCHUP_CHECKPOINT_INTERVAL === 0) checkpoints.push(matchupCheckpoint(s));
}
const raw = encodeMatchupRun({ seed: old.seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
const run = replayMatchupRun(old.seed, raw, MATCHUP_REV_OVERCHARGE);
const p = matchupStdParts(run.state as MatchupState);
if (run.flagged || run.score !== 200 || p.core + p.treasure + p.goals + p.ice + p.big !== 200) {
  console.log(`not full: ${run.score} (${JSON.stringify(p)})`);
  process.exit(1);
}
writeFileSync("scripts/fixtures/gemstone-overcharge-perfect.json", JSON.stringify({ seed: old.seed, raw: gzipSync(raw).toString("base64") }) + "\n");
console.log(`recorded seed ${old.seed}: 200 through the server replay on matchupRev 15, every part full (${(run.state as MatchupState).ocExtra ?? 0} gems in Overcharge)`);

/**
 * Circuit Duel's circuitRev 2 runs, recorded from the code as it stood before circuitRev 3 (1 Jan 2027; claude/batch-dec30
 * at 58b61cd2a): the paced player's run and five skill bots' runs on three seeds a level, as the phone encoded them, with
 * the score, the parts and a hash of the final state the server's replay gave. circuit3-check replays the file and must
 * get the same numbers, so an older round replays and scores exactly as it did. Frozen: this never overwrites the file.
 *
 *   bun scripts/circuit-rev2-record.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CIRCUIT_REV_WIRE } from "../src/lib/arcade/circuit";
import { replayCircuitRun } from "../src/lib/duel/circuit";
import { CIRCUIT_DEALS } from "../src/lib/duel/circuitDeal.server";
import { LEVELS } from "../src/lib/levels/levels";
import { circuitBotEvents } from "./circuit-bots";
import { circuitRun2, pacedRun } from "./circuit2-lib";
import { rev1Hash, type Rev1Run } from "./joulz-rev1-lib";

export const CIRCUIT_REV2_RUNS = join(import.meta.dir, "fixtures", "circuit-rev2-runs.json");

/** Replays every recorded circuitRev 2 run and lists what differs (empty: all identical). */
export function circuitRev2Failures(): { runs: number; failures: string[] } {
  const runs = JSON.parse(readFileSync(CIRCUIT_REV2_RUNS, "utf8")) as Rev1Run[];
  const failures: string[] = [];
  for (const run of runs) {
    const label = `circuitRev 2, ${run.level} seed ${run.seed} (${run.who})`;
    const r = replayCircuitRun(run.seed, run.raw, run.level, undefined, CIRCUIT_REV_WIRE);
    if (r.flagged) failures.push(`${label}: flagged`);
    if (r.score !== run.score) failures.push(`${label}: scores ${r.score}, was ${run.score}`);
    if (JSON.stringify(r.parts.map((p) => [p.key, p.points, p.max])) !== JSON.stringify(run.parts.map((p) => [p.key, p.points, p.max]))) failures.push(`${label}: the parts differ`);
    if (rev1Hash(r.state, run.keys) !== run.hash) failures.push(`${label}: the final state differs`);
  }
  return { runs: runs.length, failures };
}

if (import.meta.main) {
  if (existsSync(CIRCUIT_REV2_RUNS)) throw new Error(`${CIRCUIT_REV2_RUNS} exists and is frozen`);
  const runs: Rev1Run[] = [];
  for (const level of LEVELS)
    for (const n of [0, 61, 122]) {
      const seed = CIRCUIT_DEALS[level][n]!;
      const made = [["paced player", pacedRun(seed, level)] as const, ...(["weak", "average", "good", "great", "elite"] as const).map((skill) => [`${skill} bot`, circuitRun2(seed, circuitBotEvents(seed, level, skill, CIRCUIT_REV_WIRE), level)] as const)];
      for (const [who, { raw, result }] of made) {
        if (result.flagged) throw new Error(`${level} ${seed} (${who}) is flagged`);
        const keys = Object.keys(result.state);
        runs.push({ who, level, seed, raw, score: result.score, parts: result.parts.map((p) => ({ key: p.key, points: p.points, max: p.max })), keys, hash: rev1Hash(result.state, keys) });
      }
    }
  writeFileSync(CIRCUIT_REV2_RUNS, `[\n${runs.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
  for (const r of runs) console.log(`${r.level} seed ${r.seed} ${r.who}: ${r.score}`);
}

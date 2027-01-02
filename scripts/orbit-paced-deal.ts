/**
 * Proves orbitRev 22 (the longer race, 2 Jan 2027; docs/arcade-standard/orbit.md "orbitRev 22") on every course rooms deal: orbitRev
 * 21's own bank (orbitCraftBank.server.ts), flown again under the new numbers by the thumb-paced plan (orbit-race-oracle.ts) and
 * graded by the server at exactly 200, with no crash and no missed flight. The taps are kept in scripts/fixtures/orbit-paced-witness.json.gz.
 *
 *   bun scripts/orbit-paced-deal.ts --level=normal --out=<file>   prove a level
 *   bun scripts/orbit-paced-deal.ts --from=<dir>                  join <dir>/<level>.json
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { ORBIT_REV_PACED } from "../src/lib/arcade/orbit";
import type { OrbitRaceState } from "../src/lib/arcade/orbitRace";
import { orbitStartForPuzzle } from "../src/lib/arcade/orbitRev3";
import { ORBIT_CRAFT_EXTRAS, orbitCraftCourseForSeed } from "../src/lib/duel/orbitCraftBank.server";
import type { OrbitPuzzleData } from "../src/lib/duel/types";
import { ACTION_LEVELS, type ActionLevel } from "./action-gameplay-lib";
import { orbitCraftProof, orbitCraftPuzzle } from "./orbit-craft-deal";
import { racePlan, tapAt } from "./orbit-race-oracle";

export const ORBIT_PACED_WITNESS = "scripts/fixtures/orbit-paced-witness.json.gz";
export const orbitPacedCount = (level: ActionLevel): number => ORBIT_CRAFT_EXTRAS[level].length;
/** The n-th course a room can hold at a level (the seed picks it). */
export const orbitPacedPuzzle = (level: ActionLevel, n: number): OrbitPuzzleData => ({ ...orbitCraftPuzzle(orbitCraftCourseForSeed(n, level), level, n), orbitRev: ORBIT_REV_PACED });
export const orbitPacedWitness = (): Record<ActionLevel, number[][]> => JSON.parse(gunzipSync(readFileSync(ORBIT_PACED_WITNESS)).toString());
/** A plan's run through the server. */
export const orbitPacedProof = (level: ActionLevel, n: number, taps: readonly number[]) => orbitCraftProof(orbitPacedPuzzle(level, n), taps.map(tapAt));
export const orbitPacedGood = (g: ReturnType<typeof orbitPacedProof>): boolean => g.score === 200 && !g.flagged && g.state.finished === 1 && !g.state.race.crashes && !g.state.race.misses;

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const from = arg("from"), level = arg("level") as ActionLevel | undefined;
  if (from) {
    const all = Object.fromEntries(ACTION_LEVELS.map((l) => [l, JSON.parse(readFileSync(`${from}/${l}.json`, "utf8")) as number[][]]));
    for (const l of ACTION_LEVELS) for (let n = 0; n < orbitPacedCount(l); n++) if (!orbitPacedGood(orbitPacedProof(l, n, all[l]![n]!))) throw new Error(`${l} ${n} is not proved`);
    writeFileSync(ORBIT_PACED_WITNESS, gzipSync(JSON.stringify(all), { level: 9 }));
    console.log(`wrote ${ORBIT_PACED_WITNESS}`);
  } else if (level) {
    // A run that was cut short goes on from what it had proved.
    const taps: number[][] = existsSync(arg("out")!) ? (JSON.parse(readFileSync(arg("out")!, "utf8")) as number[][]) : [];
    for (let n = taps.length; n < orbitPacedCount(level); n++) {
      const start = orbitStartForPuzzle(orbitPacedPuzzle(level, n))!() as OrbitRaceState;
      let best: number[] = [];
      for (const o of [{ beam: 24, steady: 1 }, {}]) {
        const plan = racePlan(start, o), g = plan && orbitPacedProof(level, n, plan.taps);
        console.log(`${level} ${n}: ${g ? `${g.score} at ${g.state.endedTick}` : "no plan"}`);
        if (plan && g && orbitPacedGood(g)) { best = plan.taps; break; }
      }
      taps.push(best);
      writeFileSync(arg("out")!, JSON.stringify(taps));
    }
  }
}

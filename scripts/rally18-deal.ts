/**
 * Rally rallyRev 18's witnesses (docs/arcade-standard/rally.md "rallyRev 18"): the same 60 seeds a level rallyRev 17 dealt, each
 * with a run that scores exactly 200 through the server's replay, unflagged, with at least SPARE_S of the minute left. The run is a
 * strong player's with a person's limits, who sees late and reckons by straight lines (scripts/arcade-difficulty/second/rally.ts),
 * on the first of DAYS that gets there; where none does, the planner's (scripts/rally-attack-player.ts).
 *
 *   bun scripts/rally18-deal.ts [--level=easy]   find them and write scripts/fixtures/rally18-wins.json.gz
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { RALLY_REV_BUILD } from "../src/lib/arcade/rallyAttack";
import { RALLY_ATTACK_DEALS } from "../src/lib/duel/rallyAttackDeals.server";
import type { Level } from "../src/lib/levels/levels";
import { hands } from "./arcade-difficulty/second/rally";
import { dealtWith } from "./arcade-difficulty/proof";
import { playAttack, serverAttack } from "./rally-attack-player";
import { LEVELS, SPARE_S, type Wins } from "./rally17-deal";

export const RALLY18_FIXTURE = new URL("./fixtures/rally18-wins.json.gz", import.meta.url).pathname;
export const readWins18 = (): Wins => JSON.parse(gunzipSync(readFileSync(RALLY18_FIXTURE)).toString()) as Wins;

const DAYS = 300;
const proved = (seed: number, level: Level, raw: string): boolean => {
  const server = serverAttack(seed, level, raw, RALLY_REV_BUILD);
  return server.score === 200 && !server.flagged && server.replayTick <= (60 - SPARE_S) * 60;
};
/** A 200-point run on a seed, or null. */
function find(seed: number, level: Level): string | null {
  const puzzle = dealtWith("rally", level, { seed });
  for (let day = 0; day < DAYS; day++) {
    const { raw } = hands(puzzle, "master", `:${day}`);
    if (proved(seed, level, raw)) return raw;
  }
  for (const beam of [6, 14, 24, 40]) {
    const run = playAttack(seed, level, beam, RALLY_REV_BUILD);
    if (run.score === 200 && proved(seed, level, run.raw)) return run.raw;
  }
  return null;
}

if (import.meta.main) {
  const one = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as Level | undefined;
  for (const level of one ? [one] : LEVELS) {
    const list: Wins[Level] = [];
    let slowest = 0;
    for (const seed of RALLY_ATTACK_DEALS[level]) {
      const raw = find(seed, level);
      if (raw) {
        list.push({ seed, raw });
        slowest = Math.max(slowest, serverAttack(seed, level, raw, RALLY_REV_BUILD).replayTick);
      } else console.log(`FAIL ${level} ${seed}: no 200 found`);
    }
    const all = existsSync(RALLY18_FIXTURE) ? readWins18() : ({ easy: [], normal: [], hard: [], expert: [] } as Wins);
    all[level] = list;
    writeFileSync(RALLY18_FIXTURE, gzipSync(JSON.stringify(all), { level: 9 }));
    console.log(`${level}: ${list.length} of ${RALLY_ATTACK_DEALS[level].length}, slowest ${(slowest / 60).toFixed(1)} s`);
  }
}

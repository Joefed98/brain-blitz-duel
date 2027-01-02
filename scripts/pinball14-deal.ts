/**
 * Pinball pinRev 14's witnesses (docs/arcade-standard/pinball.md "pinRev 14"): pinRev 13's proved seeds, each with a run that scores
 * exactly 200 on pinRev 14 through the server's replay, unflagged, with at least SPARE_S left. pinRev 14 moves no wall, flipper or
 * ball, so most of pinRev 13's own runs still get there and are only encoded again; the rest are found by the same planner.
 *
 *   bun scripts/pinball14-deal.ts [--level=easy]   write scripts/fixtures/pinball14-wins.json.gz
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { PIN_BUILD_RUN_SECONDS, PIN_REV_BUILD } from "../src/lib/arcade/pinball";
import { decodePinballRun } from "../src/lib/duel/pinball";
import type { Level } from "../src/lib/levels/levels";
import { pinRunOf, prove, served } from "./pinball11-player";
import { LEVELS, readWins, SPARE_S, type Wins } from "./pinball13-deal";

export const PINBALL14_FIXTURE = new URL("./fixtures/pinball14-wins.json.gz", import.meta.url).pathname;
export const readWins14 = (): Wins => JSON.parse(gunzipSync(readFileSync(PINBALL14_FIXTURE)).toString()) as Wins;

const LATEST = (PIN_BUILD_RUN_SECONDS - SPARE_S) * 60;
if (import.meta.main) {
  const one = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as Level | undefined;
  for (const level of one ? [one] : LEVELS) {
    let slowest = 0, again = 0;
    const had = new Map((existsSync(PINBALL14_FIXTURE) ? readWins14()[level] : []).map((w) => [w.seed, w.raw]));
    const list = readWins()[level].flatMap(({ seed, raw }) => {
      const good = (events: ReturnType<typeof decodePinballRun>["events"] | null) => {
        const run = events && pinRunOf(seed, level, events, PIN_REV_BUILD);
        return run && run.score === 200 && run.state.tick <= LATEST ? run : null;
      };
      const mine = had.get(seed);
      let run = (mine && good(decodePinballRun(mine).events)) || good(decodePinballRun(raw).events);
      for (const crowd of [10, 24, 40]) if (!run && (run = good(prove(seed, level, crowd, LATEST, PIN_REV_BUILD)))) again++;
      if (!run) {
        console.log(`FAIL ${level} ${seed}: no 200 found`);
        return [];
      }
      const server = served(seed, level, run.raw, PIN_REV_BUILD);
      if (server.score !== 200 || server.flagged) throw new Error(`${level} ${seed}: the server scored ${server.score}`);
      slowest = Math.max(slowest, run.state.tick);
      return [{ seed, raw: run.raw }];
    });
    const all = existsSync(PINBALL14_FIXTURE) ? readWins14() : ({ easy: [], normal: [], hard: [], expert: [] } as Wins);
    all[level] = list;
    writeFileSync(PINBALL14_FIXTURE, gzipSync(JSON.stringify(all), { level: 9 }));
    console.log(`${level}: ${list.length} of ${readWins()[level].length}, ${again} found anew, slowest ${(slowest / 60).toFixed(1)} s`);
  }
}

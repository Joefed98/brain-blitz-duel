/**
 * live-storm-check (docs/live/games/storm.md): The Storm for two, the live way to play The Storm.
 *
 *  1. The rules on their own (live-storm-rules.ts): a player nobody attacks is in Practice's own run, tick for tick; what counts as good
 *     play; sending, the warning, taking off, landing; the last hit is never taken; the order and the score.
 *  2. A sent strike never leaves no way out: worked out on a grid for every place in the arena (live-storm-wayout.ts).
 *  3. Scripted players of each kind: neither seat is better, and the better player wins.
 *  4. Two scripted players through the real server and phone code, on lines from 10 to 240 ms (live-field-prove.ts); a player on
 *     a good line never sees their own arena corrected, whatever the other's does; and the server's cost of a tick.
 *  5. The switch is off, the control is Practice's, and the rules have no clock, fractions or loose randomness.
 *
 *   bun scripts/live-storm-check.ts [@k/n of run-checks]          CHECKS_FULL=1: more storms and matches
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LIVE_STORM_ENABLED } from "../src/config/liveStormConfig";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { fieldGameFor } from "../src/lib/live/field/games";
import { decodeFieldRecord } from "../src/lib/live/field/record";
import { STORM_LIVE_DRAG_GAIN, StormDrag } from "../src/lib/live/games/storm/drag";
import { STORM_LIVE_REV, stormLiveGame as game } from "../src/lib/live/games/storm/game";
import { LIVE_STAGES } from "../src/lib/live/match/gate";
import { checker, proveFieldGame, proveMatch } from "./live-field-prove";
import { playSim } from "./live-field-sim";
import { StormBot } from "./live-storm-bot";
import { partOf } from "./theme-screens";
import { checkFairness, checkMatches, checkRules, checkWayOut } from "./live-storm-rules";

const check = checker("live-storm-check");
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");

async function lines(): Promise<void> {
  let landed = 0;
  let cost = 0;
  let ticks = 0;
  for (const seed of [41, 42]) {
    const bots = [new StormBot(seed, "near"), new StormBot(seed + 50, "near")] as const;
    const r = await playSim({ game, bots, seed, links: [{ ms: 40, jitter: 10 }, { ms: 120, jitter: 40, stallEvery: 40, stallMs: 900 }] });
    proveMatch(check, `a stalling line (${seed})`, game, FIELD_SETUP, r);
    check(bots[0].corrected === 0, `a stalling line (${seed}): the player on the good line never sees their own arena corrected (${bots[0].corrected})`);
    const logs = decodeFieldRecord(r.row.done!.record!, 2).logs.map((log) => new Map(log.map((e) => [e.t, e])));
    for (let round = 0; round < 4; round++) {
      let s = game.init(seed, FIELD_SETUP);
      const from = performance.now();
      while (!game.isOver(s)) {
        s = game.step(s, logs.map((m) => m.get(s.tick + 1) ?? null));
        game.sums(s);
      }
      if (round) [cost, ticks] = [cost + performance.now() - from, ticks + s.tick];
      if (!round) landed += s.seats[0].lane.landed;
    }
  }
  check(landed > 5, `strikes landed on the player on the good line in those matches (${landed})`);
  const each = (1000 * cost) / ticks;
  check.note(`the server's own work: ${each.toFixed(0)} µs a tick with its checksum, ${((each * 60) / 10_000).toFixed(2)} % of a processor a match`);
  check(each < 400, `a tick costs the server well under its time (${each.toFixed(0)} µs)`);
}

const jobs: (() => void | Promise<void>)[] = [
  () => checkRules(check),
  () => checkWayOut(check, FULL),
  () => checkMatches(check),
  () => checkFairness(check, FULL),
  () => proveFieldGame(check, { game, bot: (_, seed) => new StormBot(seed, "good") }),
  () => lines(),
];
for (const job of partOf(jobs, process.argv.slice(2))) {
  const from = performance.now();
  await job();
  if (process.env["SAY_TIMES"]) console.log(String(job).slice(6), `${Math.round(performance.now() - from)} ms`);
}

/* 5. In every part: off, Practice's control, and whole numbers only. */
const read = (f: string): string => readFileSync(join(import.meta.dir, "..", f), "utf8");
check((LIVE_STORM_ENABLED as boolean) === false && !LIVE_STAGES.some((key) => key.startsWith("stormlive")), "switch: off, and no round is dealt it");
check(fieldGameFor("stormlive", STORM_LIVE_REV) === game as never, "registered: a ticket finds the game");
check(read("src/puzzles/storm.tsx").includes(`export const STORM_DRAG_GAIN = ${STORM_LIVE_DRAG_GAIN};`), "control: the drag's gain is Practice's");
{
  const drag = new StormDrag();
  drag.down({ x: 100, y: 100 });
  const far = drag.move({ x: 1000, y: 100 })!;
  const back = drag.move({ x: 990, y: 100 })!;
  check(far.x < 390 && back.x < far.x, "control: held at an edge, turning back is felt at once");
  drag.start({ x: 195, y: 420 });
  check(drag.move({ x: 990, y: 100 })!.x === 195, "control: put back at the start, the drag goes on from there");
}
for (const file of ["game.ts", "tuning.ts"]) {
  const code = read(`src/lib/live/games/storm/${file}`).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  check(!/Math\.random|Date|performance|setTimeout|\d\.\d/.test(code), `${file}: no clock, no loose randomness, no fractions`);
}
check.report();

/**
 * Grappler's bot figures on swingRev 21 (22 Dec 2026; docs/arcade-standard/swing.md "swingRev 21"): the player of
 * bots/swingRace.ts at each skill on dealt courses. A tool, not a check.
 *
 *   bun scripts/swing-race-bands.ts [--seeds=24] [--level=normal] [--any] [--rev=23]
 */
import { SWING_RACE_OF, SWING_REV_RACE, swingRaceGameFor, swingRaceShare, type SwingRaceState } from "../src/lib/arcade/swingRace";
import { swingDealSeedV21 } from "../src/lib/duel/swingDealV21.server";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { swingRaceBot } from "./arcade-skill-bands/bots/swingRace";
import { ALL_LEVELS, Human } from "./arcade-skill-bands/human";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const REV = Number(arg("rev") ?? SWING_REV_RACE);
const N = Number(arg("seeds") ?? 24);
const deal = (n: number, level: (typeof ACTION_LEVELS)[number]): number => (process.argv.includes("--any") ? 1 + n * 7919 : swingDealSeedV21(level, n));
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
console.log("| Level | Player | Min | P25 | Median | P75 | Max | Line | Median finish, s | Course | Falls | Caught |\n|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const level of ACTION_LEVELS) {
  if (arg("level") && arg("level") !== level) continue;
  const game = swingRaceGameFor(level, REV);
  for (const skill of ALL_LEVELS) {
    const scores: number[] = [], secs: number[] = [], course: number[] = [], falls: number[] = [], caught: number[] = [];
    for (let n = 0; n < N; n++) {
      const seed = deal(n, level);
      const at = new Map(swingRaceBot({ game, seed, rev: REV, human: new Human("swing", n, skill), fixes: true } as never).events!.map((e) => [e.t, e]));
      let s = game.init(seed) as SwingRaceState;
      while (!game.isOver(s)) s = game.step(s, at.get(s.tick + 1) ?? null) as SwingRaceState;
      scores.push(game.score(s));
      course.push(swingRaceShare(s, SWING_RACE_OF) / 10);
      falls.push(s.race.falls);
      caught.push(s.caught ?? 0);
      if (s.race.finishTick !== null) secs.push(s.race.finishTick / 60);
    }
    console.log(`| ${level} | ${skill} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(scores, f)).join(" | ")} | ${Math.round((100 * secs.length) / N)} % | ${secs.length ? q(secs, 0.5).toFixed(0) : "-"} | ${q(course, 0.5).toFixed(0)} % | ${q(falls, 0.5)} | ${q(caught, 0.5)} |`);
  }
}

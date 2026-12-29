/**
 * Apex racingRev 6 measured (22 Dec 2026; a tool, not a check; docs/arcade-standard/racing.md "racingRev 6"): the skill-band
 * bots under human limits on each circuit at each level, with the lane and without it, so Joe can see whether each lane
 * makes up for its harder entry and exit. Prints the median race time, finishes, wall hits and the median score.
 *
 *   bun scripts/racing-v6-bands.ts [--runs=40] [--bots=good,great,elite] [--levels=normal,easy,hard,expert]
 */
import { racingCircuitOf, racingGameFor, racingLevelOf, racingV6Level, RACING_CIRCUITS, RACING_V2_GO, RACING_V6_TRIAL, type RacingLevelSettings, type RacingState } from "../src/lib/arcade/racing";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import type { Level } from "../src/lib/levels/levels";
import { bot, RACING_BOT_V6 } from "./arcade-skill-bands/bots/racing";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";

const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const RUNS = Number(opt("runs") ?? 40);
const BOTS = (opt("bots") ?? "good,great,elite").split(",") as SkillLevel[];
const LEVELS = (opt("levels") ?? "easy,normal,hard,expert").split(",") as Level[];
const mid = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)] ?? 0;

for (const level of LEVELS) {
  const lv = level === "normal" ? null : racingLevelOf(racingV6Level(gameLevelSettings<RacingLevelSettings>("racing", level)!, level as "easy" | "hard" | "expert"));
  const game = racingGameFor(6, lv);
  for (let c = 0; c < RACING_CIRCUITS.length; c++)
    for (const skill of BOTS) {
      const cells = [false, true].map((lane) => {
        RACING_BOT_V6.lane = lane ? [skill] : [];
        const times: number[] = [], scores: number[] = [];
        let walls = 0, done = 0;
        for (let n = 0; n < RUNS; n++) {
          const seed = 3 * (1000 + n) + c;
          if (racingCircuitOf(seed) !== c) throw new Error("circuit");
          const events = bot({ game, seed, rev: 6, human: new Human("racing", seed, skill), fixes: true }).events ?? [];
          const at = new Map(events.map((e) => [e.t, e]));
          let s = game.init(seed) as RacingState;
          while (!game.isOver(s)) s = game.step(s, at.get(s.tick + 1) ?? null) as RacingState;
          // An unfinished race is ordered by its distance: the time it would need at the pace so far.
          times.push(s.finishTick ? (s.finishTick - RACING_V2_GO) / 60 : (90 * 1290 * 2 * 4096) / Math.max(1, s.s));
          scores.push(game.score(s));
          walls += s.wallHits;
          if (s.finishTick) done++;
        }
        return `${mid(times).toFixed(1)} s, ${Math.round((done / RUNS) * 100)}% home, ${(walls / RUNS).toFixed(1)} walls, ${mid(scores)}`;
      });
      console.log(`${level.padEnd(7)}${RACING_V6_TRIAL.alts[c]!.name.padEnd(16)}${skill.padEnd(8)}road: ${cells[0]!.padEnd(42)} lane: ${cells[1]}`);
    }
}

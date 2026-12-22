/**
 * Orbit's bot figures on orbitRev 20 (22 Dec 2026; docs/arcade-standard/orbit.md "orbitRev 20"): the pilot of
 * bots/orbitRace.ts at each skill on dealt courses. A tool, not a check.
 *
 *   bun scripts/orbit-race-bands.ts [--seeds=24] [--level=normal]
 */
import { orbitRev3Game, orbitStartForPuzzle } from "../src/lib/arcade/orbitRev3";
import type { OrbitRaceState } from "../src/lib/arcade/orbitRace";
import { orbitRaceCourseForSeed } from "../src/lib/duel/orbitRaceBank.server";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { orbitRaceBot } from "./arcade-skill-bands/bots/orbitRace";
import { ALL_LEVELS, Human } from "./arcade-skill-bands/human";
import { orbitRacePuzzle } from "./orbit-race-deal";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("seeds") ?? 24);
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
console.log("| Level | Player | Min | P25 | Median | P75 | Max | Sun | Median finish, s | Planets | Crashes | Missed |\n|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const level of ACTION_LEVELS) {
  if (arg("level") && arg("level") !== level) continue;
  for (const skill of ALL_LEVELS) {
    const scores: number[] = [], secs: number[] = [], planets: number[] = [], crashes: number[] = [], misses: number[] = [];
    for (let seed = 0; seed < N; seed++) {
      const game = { ...orbitRev3Game, init: orbitStartForPuzzle(orbitRacePuzzle(orbitRaceCourseForSeed(seed, level), level))! };
      const at = new Map(orbitRaceBot({ game, seed, rev: 20, human: new Human("orbit", seed, skill), fixes: true } as never).events!.map((e) => [e.t, e]));
      let s = game.init(seed) as OrbitRaceState;
      while (!game.isOver(s)) s = game.step(s, at.get(s.tick + 1) ?? null) as OrbitRaceState;
      scores.push(game.score(s));
      planets.push(s.best);
      crashes.push(s.race.crashes);
      misses.push(s.race.misses);
      if (s.finished) secs.push(s.endedTick / 60);
    }
    console.log(`| ${level} | ${skill} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(scores, f)).join(" | ")} | ${Math.round((100 * secs.length) / N)} % | ${secs.length ? q(secs, 0.5).toFixed(0) : "-"} | ${q(planets, 0.5)} | ${q(crashes, 0.5)} | ${q(misses, 0.5)} |`);
  }
}

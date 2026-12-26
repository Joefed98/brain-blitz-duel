/**
 * Moon Climb's bot figures on ricoRev 9 (22 Dec 2026; docs/arcade-standard/ricochet.md "ricoRev 9"): the climber of
 * bots/moonRace.ts at each skill on dealt seeds. A tool, not a check.
 *
 *   bun scripts/moon-race-bands.ts [--seeds=24] [--level=normal]
 */
import { moonRaceGames } from "../src/lib/arcade/moonRace";
import { ACTION_LEVELS, dealCandidates } from "./action-gameplay-lib";
import { moonRaceBot } from "./arcade-skill-bands/bots/moonRace";
import { ALL_LEVELS, Human } from "./arcade-skill-bands/human";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("seeds") ?? 24);
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
console.log("| Level | Player | Min | P25 | Median | P75 | Max | Summit | Median finish, s | Hits |\n|---|---|---|---|---|---|---|---|---|---|");
for (const level of ACTION_LEVELS) {
  if (arg("level") && arg("level") !== level) continue;
  const game = moonRaceGames[level];
  for (const skill of ALL_LEVELS) {
    const scores: number[] = [], secs: number[] = [], hits: number[] = [];
    for (const seed of dealCandidates(N, 0x4d43)) {
      const at = new Map(moonRaceBot({ game, seed, rev: 9, human: new Human("ricochet", seed, skill), fixes: true } as never).events!.map((e) => [e.t, e]));
      let s = game.init(seed);
      while (!game.isOver(s)) s = game.step(s, at.get(s.tick + 1) ?? null);
      scores.push(game.score(s));
      hits.push(s.hits);
      if (s.ended === 2) secs.push(s.tick / 60);
    }
    console.log(`| ${level} | ${skill} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(scores, f)).join(" | ")} | ${Math.round((100 * secs.length) / N)} % | ${secs.length ? q(secs, 0.5).toFixed(0) : "-"} | ${q(hits, 0.5)} |`);
  }
}

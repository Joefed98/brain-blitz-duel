/**
 * High Rise's bot figures on skylineRev 15 (22 Dec 2026; docs/arcade-standard/skyline.md "skylineRev 15"): the skill-band
 * bot at each skill, and rushers with the same hands that drop as soon as a third of the floor is over the tower, on
 * dealt seeds. A tool, not a check.
 *
 *   bun scripts/skyline-pairs-bands.ts [--seeds=40]
 */
import { skylineGameFor, skylineLandingOf, SKYLINE_REV_PAIRS, type SkylineState } from "../src/lib/arcade/skyline";
import { SKYLINE_V15_DEAL } from "../src/lib/duel/skylineDealV15.server";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { bot } from "./arcade-skill-bands/bots/skyline";
import { ALL_LEVELS, Human } from "./arcade-skill-bands/human";

const N = Number(process.argv.find((a) => a.startsWith("--seeds="))?.slice(8) ?? 40);
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
console.log("| Level | Player | Min | P25 | Median | P75 | Max | 40 floors | Median run, s |\n|---|---|---|---|---|---|---|---|---|");
for (const level of ACTION_LEVELS) {
  const game = skylineGameFor(SKYLINE_REV_PAIRS, level);
  for (const [style, skill] of [...ALL_LEVELS.map((l) => ["careful", l] as const), ...(["average", "great", "elite"] as const).map((l) => ["rush", l] as const)]) {
    const scores: number[] = [];
    const secs: number[] = [];
    for (const seed of SKYLINE_V15_DEAL[level].slice(0, N)) {
      let s: SkylineState = game.init(seed);
      if (style === "rush") {
        const human = new Human("skyline", seed, skill);
        let at = 0;
        while (!game.isOver(s)) {
          const on = skylineLandingOf(s);
          if (!at && Math.min(s.x + s.w, on.x + on.w) - Math.max(s.x, on.x) >= on.w / 3) at = s.tick + 1 + Math.max(0, Math.round(human.timingMs(1) / (1000 / 60)));
          const tap = at > 0 && s.tick + 1 >= at;
          if (tap) at = 0;
          s = game.step(s, tap);
        }
      } else {
        const taps = new Set(bot({ game, seed, rev: SKYLINE_REV_PAIRS, human: new Human("skyline", seed, skill), fixes: true } as never).taps ?? []);
        while (!game.isOver(s)) s = game.step(s, taps.has(s.tick + 1));
      }
      scores.push(game.score(s));
      secs.push(s.tick / 60);
    }
    console.log(`| ${level} | ${style === "rush" ? "rushing " : ""}${skill} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(scores, f)).join(" | ")} | ${Math.round((100 * scores.filter((x) => x === 200).length) / scores.length)} % | ${q(secs, 0.5).toFixed(0)} |`);
  }
}

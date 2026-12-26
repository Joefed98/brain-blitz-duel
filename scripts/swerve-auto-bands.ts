/**
 * Swerve's bot figures (26 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 5"): the player of bots/swerveReader.ts at each
 * skill on dealt seeds, on swerveRev 4 or 5 (on 4 it holds Fire). Each skill also plays the safe way: it only dodges, lets the
 * gun fire and never presses the Lance. A tool, not a check.
 *
 *   bun scripts/swerve-auto-bands.ts [--rev=5] [--seeds=24] [--level=normal] [--skills=weak,good] [--bold (leave the safe way out)]
 */
import { SV_BOX_X, SV_BOX_Y, SV_INPUT_LANCE, SV_INPUT_STEER, SV_LEVEL_NAMES, SWERVE_REV_AUTO, swerveGame2, type SvState } from "../src/lib/arcade/swerve2";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SWERVE_V4_DEAL } from "../src/lib/duel/swerveDealV4.server";
import { SWERVE_V5_DEAL } from "../src/lib/duel/swerveDealV5.server";
import { swerveReader } from "./arcade-skill-bands/bots/swerveReader";
import { ALL_LEVELS, Human, type SkillLevel } from "./arcade-skill-bands/human";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("seeds") ?? 24);
const REV = Number(arg("rev") ?? SWERVE_REV_AUTO);
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
console.log("| Level | Player | Min | P25 | Median | P75 | Max | Shards | Near misses | Lance breaks | Shields kept |\n|---|---|---|---|---|---|---|---|---|---|---|");
for (const level of SV_LEVEL_NAMES) {
  if (arg("level") && arg("level") !== level) continue;
  const game = swerveGame2(level, REV);
  const row = (name: string, input: (seed: number) => (s: SvState) => ArcadeInputEvent | null) => {
    const ends = (REV >= SWERVE_REV_AUTO ? SWERVE_V5_DEAL : SWERVE_V4_DEAL)[level].slice(0, N).map((seed) => {
      const next = input(seed);
      let s = game.init(seed);
      while (!s.ended) s = game.step(s, next(s));
      return s;
    });
    const mid = (f: (s: SvState) => number) => q(ends.map(f), 0.5);
    console.log(`| ${level} | ${name} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(ends.map((s) => game.score(s)), f)).join(" | ")} | ${mid((s) => s.shards)} | ${mid((s) => s.near)} | ${mid((s) => s.lanceBreaks)} | ${mid((s) => s.shields)} |`);
  };
  for (const skill of arg("skills")?.split(",") ?? ALL_LEVELS)
    for (const dodge of process.argv.includes("--bold") ? [false] : [false, true])
      row(dodge ? `${skill}, only dodging` : skill, (seed) => {
        const at = new Map(swerveReader({ game, seed, human: new Human("swerve", seed, skill as SkillLevel) }, dodge).events!.map((e) => [e.t, e]));
        return (s) => at.get(s.tick + 1) ?? null;
      });
  row("(one touch, then nothing)", () => (s) => (s.tick ? null : { t: 1, k: SV_INPUT_STEER, a: 0, b: 0, c: 0, d: 0 }));
  row("(waving about, mashing)", (seed) => {
    const h = new Human("swerve-mash", seed, "weak");
    return (s) => (s.tick % 12 ? null : s.tick % 24 ? { t: s.tick + 1, k: SV_INPUT_LANCE, a: 0, b: 0, c: 0, d: 0 } : { t: s.tick + 1, k: SV_INPUT_STEER, a: h.int(-SV_BOX_X, SV_BOX_X), b: h.int(-SV_BOX_Y, SV_BOX_Y), c: 1, d: 0 });
  });
}

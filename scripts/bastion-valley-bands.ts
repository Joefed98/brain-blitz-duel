/**
 * Iron Wall's bot figures on bastionRev 8 (22 Dec 2026; docs/arcade-standard/bastion.md "bastionRev 8"): the valley
 * player (bastion-valley-oracle.ts) with each skill's hands, picking its targets, and the same hands shooting hulls only,
 * on dealt seeds. A tool, not a check.
 *
 *   bun scripts/bastion-valley-bands.ts [--seeds=30] [--level=<l>]
 */
import { valleyScore } from "../src/lib/arcade/bastionValley";
import { BASTION_V8_DEAL } from "../src/lib/duel/bastionDealV8.server";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { valleyRun, VALLEY_SKILLS } from "./bastion-valley-oracle";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("seeds") ?? 30);
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
console.log("| Level | Player | Min | P25 | Median | P75 | Max | Base fell | Tracks cut | Cannons out | Rerouted |\n|---|---|---|---|---|---|---|---|---|---|---|");
for (const level of ACTION_LEVELS.filter((l) => !arg("level") || l === arg("level")))
  for (const parts of [true, false])
    for (const skill of Object.keys(VALLEY_SKILLS).filter((s) => s !== "near" && s !== "perfect") as SkillLevel[]) {
      const runs = BASTION_V8_DEAL[level].slice(0, N).map((seed) => {
        const human = new Human("bastion", seed, skill);
        return valleyRun(seed, level, { ...VALLEY_SKILLS[skill], parts }, () => human.u()).state;
      });
      const scores = runs.map(valleyScore);
      const mean = (f: (s: (typeof runs)[number]) => number) => (runs.reduce((a, s) => a + f(s), 0) / runs.length).toFixed(1);
      console.log(`| ${level} | ${skill}${parts ? "" : ", hulls only"} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(scores, f)).join(" | ")} | ${runs.filter((s) => s.ended === 2).length} | ${mean((s) => s.cut)} | ${mean((s) => s.silenced)} | ${mean((s) => s.diverted)} |`);
    }

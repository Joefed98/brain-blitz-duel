/**
 * The Storm's skill bands (a tool, not a check; docs/arcade-standard/storm.md): the bots (scripts/storm-bots.ts) at
 * every skill level, weak to flawless, on each game level's own deal seeds (the boards rooms would deal), every run
 * scored through the server replay. Prints min / p25 / median / p75 / max per skill and level, plus the share of runs
 * that outlasted the storm. Figures only: nothing is tuned toward them (Joe tunes the levels).
 *
 *   bun scripts/storm-bands.ts [--seeds=12] [--levels=easy,normal,hard,expert] [--skills=weak,…] [--limits] [--json=<file>]
 *
 * `--limits` plays the bots under the human limits (0.25 s to react, 0.15 s to move; HUMAN_LIMITS). `--no-close` plays every
 * bot without seeking close calls (a close call is a last-moment dodge, a risk the stronger bots take).
 */
import { writeFileSync } from "node:fs";
import type { Level } from "../src/lib/levels/levels";
import { STORM_DEALS } from "../src/lib/duel/stormDeal.server";
import { ALL_LEVELS, HUMAN_LIMITS, Human, LEVEL_LABEL, type SkillLevel } from "./arcade-skill-bands/human";
import { stormBotEvents } from "./storm-bots";
import { stormEncodeAndReplay } from "./storm-oracle";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const SEEDS = Number(arg("seeds") ?? 12);
const LEVELS = (arg("levels") ?? "easy,normal,hard,expert").split(",") as Level[];
const SKILLS = (arg("skills") ?? ALL_LEVELS.join(",")).split(",") as SkillLevel[];
const LIMITS = process.argv.includes("--limits");
const NO_CLOSE = process.argv.includes("--no-close");

const q = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))]!;

const out: Record<string, Record<string, { scores: number[]; outlasted: number }>> = {};
for (const level of LEVELS) {
  out[level] = {};
  const seeds = STORM_DEALS[level].slice(0, SEEDS);
  console.log(`\n${level[0]!.toUpperCase()}${level.slice(1)} (${seeds.length} deal seeds${LIMITS ? ", human limits" : ""}${NO_CLOSE ? ", no close-call seeking" : ""})`);
  console.log("skill          min  p25  med  p75  max  outlasted");
  for (const skill of SKILLS) {
    const scores: number[] = [];
    let outlasted = 0;
    for (const seed of seeds) {
      const human = new Human("storm", seed, skill, LIMITS ? HUMAN_LIMITS : null);
      const { events } = stormBotEvents(seed, level, skill, human, NO_CLOSE ? { grazes: false } : {});
      const r = stormEncodeAndReplay(seed, events, level).result;
      scores.push(r.score);
      if (r.outlasted) outlasted++;
    }
    const s = [...scores].sort((a, b) => a - b);
    out[level]![skill] = { scores, outlasted };
    const cells = [s[0]!, q(s, 0.25), q(s, 0.5), q(s, 0.75), s[s.length - 1]!].map((v) => String(v).padStart(4)).join(" ");
    console.log(`${LEVEL_LABEL[skill].padEnd(13)} ${cells}  ${outlasted}/${seeds.length}`);
  }
}
const json = arg("json");
if (json) writeFileSync(json, JSON.stringify(out, null, 1));

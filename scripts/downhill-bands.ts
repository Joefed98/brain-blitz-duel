/**
 * Downhill's skill bands (a tool, not a check; docs/arcade-standard/downhill.md): the bots (scripts/downhill-bots.ts) at
 * every skill level, weak to flawless, on each game level's own deal seeds (the boards rooms would deal), every run
 * scored through the server replay. Prints min / p25 / median / p75 / max per skill and level, plus the share of runs
 * that finished the course. Figures only: nothing is tuned toward them (Joe tunes the levels).
 *
 *   bun scripts/downhill-bands.ts [--seeds=12] [--levels=easy,normal,hard,expert] [--skills=weak,…] [--limits] [--json=<file>]
 *
 * `--limits` plays the bots under the human limits (0.25 s to react, 0.15 s to move; HUMAN_LIMITS).
 */
import { writeFileSync } from "node:fs";
import type { Level } from "../src/lib/levels/levels";
import { DOWNHILL_DEALS } from "../src/lib/duel/downhillDeal.server";
import { ALL_LEVELS, HUMAN_LIMITS, Human, LEVEL_LABEL, type SkillLevel } from "./arcade-skill-bands/human";
import { downhillBotEvents } from "./downhill-bots";
import { downhillEncodeAndReplay } from "./downhill-oracle";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const SEEDS = Number(arg("seeds") ?? 12);
const LEVELS = (arg("levels") ?? "easy,normal,hard,expert").split(",") as Level[];
const SKILLS = (arg("skills") ?? ALL_LEVELS.join(",")).split(",") as SkillLevel[];
const LIMITS = process.argv.includes("--limits");

const q = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))]!;

const out: Record<string, Record<string, { scores: number[]; finished: number }>> = {};
for (const level of LEVELS) {
  out[level] = {};
  const seeds = DOWNHILL_DEALS[level].slice(0, SEEDS);
  console.log(`\n${level[0]!.toUpperCase()}${level.slice(1)} (${seeds.length} deal seeds${LIMITS ? ", human limits" : ""})`);
  console.log("skill          min  p25  med  p75  max  finished");
  for (const skill of SKILLS) {
    const scores: number[] = [];
    let finished = 0;
    for (const seed of seeds) {
      const human = new Human("downhill", seed, skill, LIMITS ? HUMAN_LIMITS : null);
      const { events } = downhillBotEvents(seed, level, skill, human);
      const r = downhillEncodeAndReplay(seed, events, level).result;
      scores.push(r.score);
      if (r.finished) finished++;
    }
    const s = [...scores].sort((a, b) => a - b);
    out[level]![skill] = { scores, finished };
    const cells = [s[0]!, q(s, 0.25), q(s, 0.5), q(s, 0.75), s[s.length - 1]!].map((v) => String(v).padStart(4)).join(" ");
    console.log(`${LEVEL_LABEL[skill].padEnd(13)} ${cells}  ${finished}/${seeds.length}`);
  }
}
const json = arg("json");
if (json) writeFileSync(json, JSON.stringify(out, null, 1));

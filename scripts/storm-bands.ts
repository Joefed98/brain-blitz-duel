/**
 * The Storm's skill bands (a tool, not a check; docs/arcade-standard/storm.md): the bots (scripts/storm-bots.ts) at
 * every skill level, weak to flawless, on each game level's own deal seeds (the boards rooms would deal), every run
 * scored through the server replay. Prints min / p25 / median / p75 / max per skill and level, plus the share of runs
 * that outlasted the storm. Figures only: nothing is tuned toward them (Joe tunes the levels).
 *
 *   bun scripts/storm-bands.ts [--seeds=12] [--levels=easy,normal,hard,expert] [--skills=weak,…] [--limits] [--json=<file>] [--rev=3] [--hide]
 *
 * `--limits` plays the bots under the human limits (0.25 s to react, 0.15 s to move; HUMAN_LIMITS). `--no-close` plays every
 * bot without seeking close calls (a close call is a last-moment dodge, a risk the stronger bots take). `--rev` picks the rules
 * (1, the default here, 2 or 3), `--hide` plays every bot for survival alone, and the skill `idle` moves once and rests.
 */
import { writeFileSync } from "node:fs";
import type { Level } from "../src/lib/levels/levels";
import { STORM_DEALS } from "../src/lib/duel/stormDeal.server";
import { STORM_THREE_DEALS } from "../src/lib/duel/stormThreeDeal.server";
import { STORM_INPUT_TARGET, STORM_START_X, STORM_START_Y, stormRevOf } from "../src/lib/arcade/storm";
import { ALL_LEVELS, HUMAN_LIMITS, Human, LEVEL_LABEL, type SkillLevel } from "./arcade-skill-bands/human";
import { stormBotEvents } from "./storm-bots";
import { stormEncodeAndReplay } from "./storm-oracle";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const SEEDS = Number(arg("seeds") ?? 12);
const LEVELS = (arg("levels") ?? "easy,normal,hard,expert").split(",") as Level[];
const SKILLS = (arg("skills") ?? ALL_LEVELS.join(",")).split(",") as SkillLevel[];
const LIMITS = process.argv.includes("--limits");
const NO_CLOSE = process.argv.includes("--no-close");
const REV = stormRevOf(Number(arg("rev") ?? 1));
const HIDE = process.argv.includes("--hide");

const q = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))]!;

const mid = (a: number[]) => q([...a].sort((x, y) => x - y), 0.5);

const out: Record<string, Record<string, { scores: number[]; outlasted: number }>> = {};
for (const level of LEVELS) {
  out[level] = {};
  const seeds = (REV === 3 ? STORM_THREE_DEALS : STORM_DEALS)[level].slice(0, SEEDS);
  console.log(`\n${level[0]!.toUpperCase()}${level.slice(1)} (${seeds.length} deal seeds${LIMITS ? ", human limits" : ""}${NO_CLOSE ? ", no close-call seeking" : ""}${REV > 1 ? `, stormRev ${REV}` : ""}${HIDE ? ", never for gold" : ""})`);
  console.log("skill          min  p25  med  p75  max  outlasted  s  gold");
  for (const skill of SKILLS) {
    const scores: number[] = [];
    const lasted: number[] = [];
    const gold: number[] = [];
    let outlasted = 0;
    for (const seed of seeds) {
      const events = String(skill) === "idle"
        ? [{ t: 1, k: STORM_INPUT_TARGET, a: STORM_START_X, b: STORM_START_Y, c: 0, d: 0 }]
        : stormBotEvents(seed, level, skill, new Human("storm", seed, skill, LIMITS ? HUMAN_LIMITS : null), { ...(NO_CLOSE ? { grazes: false } : {}), ...(HIDE ? { cells: false } : {}) }, REV).events;
      const r = stormEncodeAndReplay(seed, events, level, REV).result;
      scores.push(r.score);
      lasted.push(r.survived);
      gold.push(r.cells);
      if (r.outlasted) outlasted++;
    }
    const s = [...scores].sort((a, b) => a - b);
    out[level]![skill] = { scores, outlasted };
    const cells = [s[0]!, q(s, 0.25), q(s, 0.5), q(s, 0.75), s[s.length - 1]!].map((v) => String(v).padStart(4)).join(" ");
    console.log(`${(LEVEL_LABEL[skill] ?? skill).padEnd(13)} ${cells}  ${outlasted}/${seeds.length}  ${Math.round(mid(lasted) / 60)}  ${mid(gold)}`);
  }
}
const json = arg("json");
if (json) writeFileSync(json, JSON.stringify(out, null, 1));

/**
 * Slipstream's skill bands (a tool, not a check; docs/arcade-standard/slipstream.md): the bots (scripts/slipstream-bots.ts) at
 * every skill level, weak to flawless, on each game level's own deal seeds (the boards rooms would deal), every run
 * scored through the server replay. Prints min / p25 / median / p75 / max per skill and level, plus the share of runs
 * that finished the race, the median rivals beaten and the runs that beat all five (won outright). Figures only: nothing is tuned toward them (Joe tunes the levels).
 *
 *   bun scripts/slipstream-bands.ts [--seeds=12] [--levels=easy,normal,hard,expert] [--skills=weak,…] [--rev=2] [--limits] [--nodraft] [--json=<file>]
 *
 * `--rev=2` plays slipstreamRev 2 (1 when absent). `--nodraft` plays the same races with the slipstream saving and giving
 * nothing, scored from the end state (no server replay: no dealt race is like that), to see what drafting is worth.
 * `--limits` plays the bots under the human limits (0.25 s to react, 0.15 s to move; HUMAN_LIMITS).
 */
import { writeFileSync } from "node:fs";
import type { Level } from "../src/lib/levels/levels";
import { SLIPSTREAM_DEALS } from "../src/lib/duel/slipstreamDeal.server";
import { popcount, slipstreamGameFor } from "../src/lib/arcade/slipstream";
import { ALL_LEVELS, HUMAN_LIMITS, Human, LEVEL_LABEL, type SkillLevel } from "./arcade-skill-bands/human";
import { slipstreamBotEvents } from "./slipstream-bots";
import { slipstreamEncodeAndReplay } from "./slipstream-oracle";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const SEEDS = Number(arg("seeds") ?? 12);
const LEVELS = (arg("levels") ?? "easy,normal,hard,expert").split(",") as Level[];
const SKILLS = (arg("skills") ?? ALL_LEVELS.join(",")).split(",") as SkillLevel[];
const LIMITS = process.argv.includes("--limits");

const REV = Number(arg("rev") ?? 1);
const NO_DRAFT = process.argv.includes("--nodraft");

const q = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))]!;

const out: Record<string, Record<string, { scores: number[]; finished: number; beaten: number[] }>> = {};
for (const level of LEVELS) {
  out[level] = {};
  const seeds = SLIPSTREAM_DEALS[level].slice(0, SEEDS);
  console.log(`\n${level[0]!.toUpperCase()}${level.slice(1)} (${seeds.length} deal seeds${LIMITS ? ", human limits" : ""})`);
  console.log("skill          min  p25  med  p75  max  finished  median rivals beaten  beat all five");
  for (const skill of SKILLS) {
    const scores: number[] = [];
    let finished = 0;
    const beaten: number[] = [];
    for (const seed of seeds) {
      const human = new Human("slipstream", seed, skill, LIMITS ? HUMAN_LIMITS : null);
      const { events, state } = slipstreamBotEvents(seed, level, skill, human, REV, NO_DRAFT);
      const r = NO_DRAFT
        ? { score: slipstreamGameFor(level, REV).score(state), finished: state.ended === 1, beaten: popcount(state.beaten) }
        : slipstreamEncodeAndReplay(seed, events, level, REV).result;
      scores.push(r.score);
      if (r.finished) finished++;
      beaten.push(r.beaten);
    }
    const s = [...scores].sort((a, b) => a - b);
    out[level]![skill] = { scores, finished, beaten };
    const cells = [s[0]!, q(s, 0.25), q(s, 0.5), q(s, 0.75), s[s.length - 1]!].map((v) => String(v).padStart(4)).join(" ");
    const b = [...beaten].sort((x, y) => x - y);
    const all = beaten.filter((x) => x === 5).length;
    console.log(`${LEVEL_LABEL[skill].padEnd(13)} ${cells}  ${`${finished}/${seeds.length}`.padEnd(8)}  ${`${q(b, 0.5)} of 5`.padEnd(20)}  ${all}/${seeds.length}`);
  }
}
const json = arg("json");
if (json) writeFileSync(json, JSON.stringify(out, null, 1));

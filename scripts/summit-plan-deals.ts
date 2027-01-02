/**
 * Summit tripeaksRev 9's deals (2 Jan 2027, docs/arcade-standard/tripeaks.md): src/lib/arcade/cards/summitPlanDeals.data.ts, for each
 * level the DEALS of tripeaksRev 8's two hundred proved deals where looking ahead decides the score. Every deal is played with no
 * clock by players who see only the table: some who plan (arcade-difficulty/summitPlanner.ts, summitFeel.ts) and some who take the
 * longest run in front of them (cards/summitParkBots.ts). A deal is worth what the planners score, less half of what the others do.
 * Each keeps its stored line, so each still reaches 200 (arcade-difficulty-check tripeaks).
 *
 *   bun scripts/summit-plan-deals.ts [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { SUMMIT_LEVELS, summitApply, summitDeal, summitInit, summitParts, SUMMIT9_SEEN, TP_CARDS, TP_REV_PLAN, type TpState } from "../src/lib/arcade/cards/tripeaks";
import { SUMMIT_PARK_DEALS } from "../src/lib/arcade/cards/summitParkDeals.data";
import { summitFeel } from "./arcade-difficulty/summitFeel";
import { summitPlan } from "./arcade-difficulty/summitPlanner";
import { summitChoice, SUMMIT_PLAYERS, summitRandom } from "./cards/summitParkBots";

const DEALS = 120;
const OUT = "src/lib/arcade/cards/summitPlanDeals.data.ts";
type Choose = (s: TpState) => { k: number; a: number } | null;

const score = (s: TpState) => summitParts({ ...s, ended: s.clearedCount === TP_CARDS ? 1 : 2 }).reduce((n, p) => n + p.points, 0);
function play(start: TpState, choose: Choose): number {
  let s = start;
  for (let k = 0; k < 90 && s.clearedCount < TP_CARDS; k++) {
    const act = choose(s);
    const next = act && summitApply(s, act.k, act.a);
    if (!next) break;
    s = next;
  }
  return score(s);
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const rows = SUMMIT_LEVELS.map((level) => {
  const all = SUMMIT_PARK_DEALS[level].map((_, i) => {
    const d = summitDeal(level, i);
    const start = summitInit(level, d.dealSeed, d.par, i, TP_REV_PLAN);
    const rnd = summitRandom(i * 977 + 5);
    const plans: Choose[] = [
      ...[10, 24, 60].flatMap((width) => [2, 7].map((run): Choose => (s) => summitPlan(s, { width, run, seen: SUMMIT9_SEEN }))),
      ...[0, 1, 2].map((): Choose => (s) => summitFeel(s, 5, score, rnd, SUMMIT9_SEEN)),
    ];
    const runs = [0, 1, 2, 3].map((): Choose => (s) => summitChoice(s, SUMMIT_PLAYERS.good, rnd));
    return { i, plan: mean(plans.map((p) => play(start, p))), run: mean(runs.map((p) => play(start, p))) };
  });
  const kept = [...all].sort((a, b) => b.plan - b.run / 2 - (a.plan - a.run / 2) || a.i - b.i).slice(0, DEALS).sort((a, b) => a.i - b.i);
  const show = (xs: typeof all) => `planners ${mean(xs.map((x) => x.plan)).toFixed(1)}, others ${mean(xs.map((x) => x.run)).toFixed(1)}`;
  console.log(`${level}: ${kept.length} of ${all.length} deals (${show(all)}; kept ${show(kept)})`);
  return `  ${level}: [${kept.map((x) => x.i).join(", ")}],`;
});
const text = `/**
 * Summit tripeaksRev 9's deals, written by scripts/summit-plan-deals.ts (do not edit by hand): for each level the places in
 * SUMMIT_PARK_DEALS of the deals rooms use, the ones where looking ahead decides the score. A puzzle's seed is that place.
 */
export const SUMMIT_PLAN_DEALS: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly number[]>> = {
${rows.join("\n")}
};
`;
if (process.argv.includes("--check")) {
  const same = readFileSync(OUT, "utf8") === text;
  console.log(same ? "PASS summit-plan-deals: the stored deals are these" : "FAIL summit-plan-deals: the stored deals differ");
  process.exit(same ? 0 : 1);
} else writeFileSync(OUT, text);

/**
 * Summit tripeaksRev 9's deals (2 Jan 2027, docs/arcade-standard/tripeaks.md): src/lib/arcade/cards/summitPlanDeals.data.ts, for each
 * level the DEALS of tripeaksRev 8's eight hundred proved deals where looking ahead decides the score and tapping whatever plays does
 * not. Every deal is played on the level's stock with no clock by players who see only the table: good ones who look a few cards on
 * for a run, some who plan (arcade-difficulty/summitPlanner.ts, summitFeel.ts) and some who tap any card that plays, or always the lowest or the
 * highest (arcade-difficulty/summitTap.ts). A deal is worth what the good players score (to 160, 180 on Easy) and half of what the planners do,
 * less four fifths of what the best way of tapping does (all of it on Easy), and less again the more often a good player gets all of
 * it: that is a master's to win. A deal may serve two levels: the stock and the clock differ.
 *
 * It also writes scripts/fixtures/summit-plan-lines.json: each deal's line that scores 200 (tripeaksRev 8's own where it does, else
 * one searched for; a deal with none is left out). arcade-difficulty-check tripeaks plays them through the server.
 *
 *   bun scripts/summit-plan-deals.ts [--check] [--level=easy]   (one level: the others stay as they are)
 */
import { readFileSync, writeFileSync } from "node:fs";
import {
  SUMMIT_LEVELS, summitApply, summitCanPark, summitInit, summitParkPlays, summitParts, SUMMIT9_RUN_MAX, SUMMIT9_SEEN, TP_CARDS, TP_INPUT_PARK, TP_INPUT_TAP,
  TP_PARK_PILE, TP_REV_PLAN, TP_STOCK_PILE, tpFree, type TpState,
} from "../src/lib/arcade/cards/tripeaks";
import { SUMMIT_PARK_DEALS } from "../src/lib/arcade/cards/summitParkDeals.data";
import { SUMMIT_PLAN_DEALS } from "../src/lib/arcade/cards/summitPlanDeals.data";
import { summitTap } from "./arcade-difficulty/summitTap";
import { summitFeel, summitQuick } from "./arcade-difficulty/summitFeel";
import { summitPlan } from "./arcade-difficulty/summitPlanner";
import { summitChoice, summitLineAct, summitParkLine, SUMMIT_PLAYERS, summitRandom } from "./cards/summitParkBots";

const DEALS = 100;
const OUT = "src/lib/arcade/cards/summitPlanDeals.data.ts";
const LINES = "scripts/fixtures/summit-plan-lines.json";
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
/** A line that scores 200, every stock card known: the best `width` positions kept at each step. */
function search(start: TpState, width: number): number[] | null {
  let layer: { s: TpState; line: number[] }[] = [{ s: start, line: [] }];
  for (let d = 0; d < 60 && layer.length; d++) {
    const next = new Map<string, { s: TpState; line: number[]; v: number }>();
    for (const n of layer) {
      const push = (k: number, a: number, code: number) => {
        const s = summitApply(n.s, k, a);
        if (!s || s.turns > (start.stockPar ?? 0)) return;
        const key = `${s.cleared.join("")},${s.top % 13},${s.stockPos},${s.parked}`;
        const v = 10 * s.clearedCount - 7 * s.turns + 0.9 * Math.min(SUMMIT9_RUN_MAX, s.climb ?? 0) + 2.2 * Math.min(8, s.run);
        const old = next.get(key);
        if (!old || old.v < v) next.set(key, { s, line: [...n.line, code], v });
      };
      for (let i = 0; i < TP_CARDS; i++) if (tpFree(n.s, i)) push(TP_INPUT_TAP, i, i);
      if (summitParkPlays(n.s)) push(TP_INPUT_TAP, TP_PARK_PILE, TP_PARK_PILE);
      for (let i = 0; i < TP_CARDS; i++) if (summitCanPark(n.s, i)) push(TP_INPUT_PARK, i, 100 + i);
      push(TP_INPUT_TAP, TP_STOCK_PILE, TP_STOCK_PILE);
    }
    for (const x of next.values()) if (x.s.clearedCount === TP_CARDS && score(x.s) === 200) return x.line;
    layer = [...next.values()].sort((a, b) => b.v - a.v).slice(0, width);
  }
  return null;
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const ASKED = process.argv.find((a) => a.startsWith("--level="))?.slice(8);
/** The most a good player's score counts for, and how much of the tapper's is taken off. */
const WEIGH = { easy: { most: 180, tap: 1 }, normal: { most: 160, tap: 0.8 }, hard: { most: 160, tap: 0.8 }, expert: { most: 160, tap: 0.8 } } as const;
const pool = SUMMIT_LEVELS.flatMap((from) => SUMMIT_PARK_DEALS[from].map(([dealSeed, par], i) => ({ dealSeed, par, own: summitParkLine(from, i) })));
const lines: Record<string, string[]> = {};
const rows: Record<string, string> = {};
const kept0 = JSON.parse(readFileSync(LINES, "utf8")) as Record<string, string[]>;
for (const level of SUMMIT_LEVELS) {
  if (ASKED && level !== ASKED) {
    lines[level] = kept0[level]!;
    rows[level] = `  ${level}: [${SUMMIT_PLAN_DEALS[level].map(([deal, par]) => `[${deal}, ${par}]`).join(", ")}],`;
    continue;
  }
  const all = pool.map(({ dealSeed, par, own }) => {
    const start = summitInit(level, dealSeed, par, 0, TP_REV_PLAN);
    const rnd = summitRandom(dealSeed * 7 + 5);
    const good: Choose[] = [(s) => summitChoice(s, { ...SUMMIT_PLAYERS.good, slip: 0.02 }, rnd), (s) => summitQuick(s, rnd, true, 3)];
    const tap: Choose[] = [(s) => summitTap(s, "low", rnd), (s) => summitTap(s, "low", rnd, true), (s) => summitTap(s, "any", rnd), (s) => summitTap(s, "any", rnd, true), (s) => summitTap(s, "high", rnd)];
    const plan: Choose[] = [(s) => summitPlan(s, { width: 24, run: 5, seen: SUMMIT9_SEEN }), (s) => summitPlan(s, { width: 60, run: 5, seen: SUMMIT9_SEEN }), (s) => summitFeel(s, 6, score, rnd, SUMMIT9_SEEN)];
    const goes = (p: Choose) => Array.from({ length: 14 }, () => play(start, p));
    const had = good.flatMap(goes);
    return { dealSeed, par, own, start, good: mean(had.map((x) => Math.min(WEIGH[level].most, x))), full: had.filter((x) => x === 200).length / had.length, plan: mean(plan.map((p) => play(start, p))), tap: Math.max(...tap.map((p) => mean(goes(p)))) };
  });
  const worth = (x: (typeof all)[number]) => x.good + x.plan / 2 - WEIGH[level].tap * x.tap - 50 * x.full;
  const kept: ((typeof all)[number] & { line: number[] })[] = [];
  for (const x of [...all].sort((a, b) => worth(b) - worth(a) || a.dealSeed - b.dealSeed)) {
    if (kept.length === DEALS) break;
    const end = x.own.reduce<TpState | null>((s, a) => s && summitApply(s, summitLineAct(a).k, summitLineAct(a).a), x.start);
    const line = end && score(end) === 200 ? x.own : (search(x.start, 150) ?? search(x.start, 1500));
    if (line) kept.push({ ...x, line });
  }
  kept.sort((a, b) => a.dealSeed - b.dealSeed);
  const show = (xs: typeof all) => `good ${mean(xs.map((x) => x.good)).toFixed(1)}, planners ${mean(xs.map((x) => x.plan)).toFixed(1)}, tappers ${mean(xs.map((x) => x.tap)).toFixed(1)}`;
  console.log(`${level}: ${kept.length} of ${all.length} deals (${show(all)}; kept ${show(kept)})`);
  lines[level] = kept.map((x) => x.line.join(","));
  rows[level] = `  ${level}: [${kept.map((x) => `[${x.dealSeed}, ${x.par}]`).join(", ")}],`;
}
const text = `/**
 * Summit tripeaksRev 9's deals, written by scripts/summit-plan-deals.ts (do not edit by hand): [deal seed, fewest draws] a level, the
 * ones where looking ahead decides the score. A puzzle's seed is a place in its level's list.
 */
export const SUMMIT_PLAN_DEALS: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly (readonly [number, number])[]>> = {
${SUMMIT_LEVELS.map((l) => rows[l]).join("\n")}
};
`;
const proof = `${JSON.stringify(Object.fromEntries(SUMMIT_LEVELS.map((l) => [l, lines[l]])))}\n`;
if (process.argv.includes("--check")) {
  const same = readFileSync(OUT, "utf8") === text && readFileSync(LINES, "utf8") === proof;
  console.log(same ? "PASS summit-plan-deals: the stored deals and lines are these" : "FAIL summit-plan-deals: the stored deals or lines differ");
  process.exit(same ? 0 : 1);
} else {
  writeFileSync(OUT, text);
  writeFileSync(LINES, proof);
}

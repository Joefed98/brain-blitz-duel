/**
 * Tilt tiltRev 14's par measurement (a tool, not a check; docs/arcade-standard/tilt.md "tiltRev 14"): the realistic
 * elite (the skill-band bot's Elite player held to HUMAN_LIMITS, scripts/d6-ladder-lib.ts) plays the same seeds on
 * tiltRev 13 (turning the disc) and tiltRev 14 (leaning it with the pad), graded by the server. For each level it prints
 * the share of runs in which the elite finished every maze within tiltRev 13's par on tiltRev 13, and the least percent
 * of tiltRev 13's par (1 % steps) at which the elite's leaned runs reach the same share: TILT_L_PAR_PCT's figure for the
 * level (Easy keeps 100 when its leaned share already passes at 100 % and below).
 *
 *   bun scripts/tilt-lean-par.ts [--seeds=32] [--levels=normal,easy,hard,expert] [--json=<path>]
 */
import { writeFileSync } from "node:fs";
import { TILT_REV_LEAN, TILT_REV_THREE, tiltMazesL13, tiltMazesT, type TiltLevel } from "../src/lib/arcade/tilt";
import { TILT_DEAL_V13 } from "../src/lib/duel/tiltDealV13.server";
import { TILT_DEAL_LEVELS_V13 } from "../src/lib/duel/tiltDealLevelsV13.server";
import { playDealt } from "./d6-ladder-lib";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const seeds = Number(opt("seeds") ?? 32);
const levels = (opt("levels") ?? "normal,easy,hard,expert").split(",");
const out: Record<string, unknown>[] = [];
const figures: number[] = [];
for (const lv of levels) {
  const level = lv === "normal" ? undefined : (lv as TiltLevel);
  const list = (level ? TILT_DEAL_LEVELS_V13[level] : TILT_DEAL_V13).slice(0, seeds);
  const ratios: { r13: number[]; r14: number[] } = { r13: [], r14: [] };
  const at200 = { r13: 0, r14: 0 };
  for (const seed of list) {
    const pars = (level ? tiltMazesL13(seed, level) : tiltMazesT(seed)).map((m) => m.par ?? 1);
    for (const [key, rev] of [["r13", TILT_REV_THREE], ["r14", TILT_REV_LEAN]] as const) {
      const r = await playDealt("tilt", { type: "tilt", seed, tiltRev: rev, ...(level ? { level } : {}) } as never, "elite");
      const ticks: number[] = r.state.mazeTicks ?? [];
      // A maze not finished counts as never within par.
      pars.forEach((p, i) => ratios[key].push(ticks[i] !== undefined ? ticks[i]! / p : Infinity));
      if (r.score >= 200) at200[key]++;
      out.push({ level: lv, seed, rev, score: r.score, ticks, pars, falls: r.state.falls });
    }
  }
  const share = (xs: number[], f: number) => xs.filter((x) => x <= f).length / xs.length;
  const runShare = (rows: number[][], f: number) => rows.filter((r) => r.every((x) => x <= f)).length / rows.length;
  const per = (xs: number[], n: number) => Array.from({ length: xs.length / n }, (_, k) => xs.slice(k * n, k * n + n));
  const n = (level ? tiltMazesL13(list[0]!, level) : tiltMazesT(list[0]!)).length;
  const runs13 = per(ratios.r13, n);
  const runs14 = per(ratios.r14, n);
  const target = runShare(runs13, 1);
  let pct = 40;
  while (pct < 100 && runShare(runs14, pct / 100) < target) pct++;
  if (lv === "easy") pct = 100;
  figures.push(pct);
  console.log(`${lv.padEnd(7)} elite: tiltRev 13 every maze within par on ${(target * 100).toFixed(0)} % of runs (mazes ${(share(ratios.r13, 1) * 100).toFixed(0)} %), at 200 ${at200.r13}/${list.length}; tiltRev 14 at 13's par ${(runShare(runs14, 1) * 100).toFixed(0)} % of runs, at 200 ${at200.r14}/${list.length} (on its own par); same share at ${pct} % of 13's par`);
}
console.log(`TILT_L_PAR_PCT: ${levels.map((l, i) => `${l} ${figures[i]}`).join(", ")}`);
const json = opt("json");
if (json) writeFileSync(json, JSON.stringify(out));

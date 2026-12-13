/**
 * Charge & Bank's band figures (a tool, not a check; bankRev 1): the bots (scripts/chargebank-bots.ts) at every skill
 * level on every game level, on fresh seeds and on the level's deal seeds, each run through the server replay. Prints
 * min / p25 / median / p75 / max of the stored score and the mean banked, clutches, biggest deposit, deposits under pressure and wipes.
 *
 *   bun scripts/chargebank-bands.ts [--seeds=60] [--from=10000] [--deal] [--levels=normal,hard] [--limits]
 */
import { ALL_LEVELS, HUMAN_LIMITS } from "./arcade-skill-bands/human";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { chargebankBotRun } from "./chargebank-bots";
import { chargebankOracleRun } from "./chargebank-oracle";
import { CHARGEBANK_DEALS } from "../src/lib/duel/chargebankDeal.server";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const n = Number(arg("seeds") ?? 60);
const from = Number(arg("from") ?? 10000);
const useDeal = process.argv.includes("--deal");
const limits = process.argv.includes("--limits") ? HUMAN_LIMITS : null;
const levels = (arg("levels")?.split(",") as Level[] | undefined) ?? [...LEVELS];

const q = (xs: number[], p: number) => xs[Math.min(xs.length - 1, Math.floor(p * (xs.length - 1) + 0.5))]!;
const pad = (v: string | number, w: number) => String(v).padStart(w);
const mean = (xs: number[]) => (xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length));

for (const level of levels) {
  const seeds = useDeal ? CHARGEBANK_DEALS[level].slice(0, n) : Array.from({ length: n }, (_, i) => from + i);
  console.log(`\n${level} · ${seeds.length} ${useDeal ? "deal" : "fresh"} seeds${limits ? " · human limits" : ""}`);
  console.log("level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes");
  const rows: [string, ReturnType<typeof chargebankBotRun>[]][] = ALL_LEVELS.map((skill) => [skill, seeds.map((seed) => chargebankBotRun(seed, level, skill, limits))]);
  rows.push(["oracle", seeds.map((seed) => chargebankOracleRun(seed, level))]);
  for (const [name, runs] of rows) {
    const sc = runs.map((r) => r.result.score).sort((a, b) => a - b);
    const bad = runs.filter((r) => r.result.flagged || r.result.score !== r.liveScore).length;
    console.log(
      `${name.padEnd(8)} ${pad(sc[0]!, 4)} ${pad(q(sc, 0.25), 4)} ${pad(q(sc, 0.5), 4)} ${pad(q(sc, 0.75), 4)} ${pad(sc[sc.length - 1]!, 4)} | ${pad(Math.round(mean(runs.map((r) => r.result.banked))), 6)}  ${pad(mean(runs.map((r) => r.result.clutches)).toFixed(1), 6)}  ${pad(Math.round(mean(runs.map((r) => r.result.biggest))), 7)}  ${pad(mean(runs.map((r) => r.result.pressured)).toFixed(1), 5)}  ${pad(mean(runs.map((r) => r.result.wipes)).toFixed(1), 5)}${bad ? `  (${bad} flagged!)` : ""}`,
    );
  }
}

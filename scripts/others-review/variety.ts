/**
 * bun scripts/others-review/variety.ts [<type>…] [--deals=400] [--seconds=20] : how many different boards a level really holds. Deals up to `deals`
 * boards (or as many as `seconds` allow), counts the different ones and, where some came twice, works out how big the store behind them must be.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { dealFor, isArcadeRun, LEVELS, save, type Level } from "../ranked-review/lib";
import { OTHERS } from "./games";

const args = process.argv.slice(2), opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(opt("deals") ?? 400), S = Number(opt("seconds") ?? 20);
/** The store size M for which n draws are expected to show d different boards: d = M (1 - (1 - 1/M)^n). */
function store(n: number, d: number): number | null {
  if (d >= n) return null;
  let lo = d, hi = 1e7;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m * (1 - Math.pow(1 - 1 / m, n)) < d) lo = m; else hi = m; }
  return Math.round(lo);
}
for (const type of args.filter((a) => !a.startsWith("--")).length ? args.filter((a) => !a.startsWith("--")) : OTHERS) {
  const out: any = {};
  for (const level of LEVELS as readonly Level[]) {
    const seen = new Set<string>();
    let n = 0;
    for (const until = Date.now() + S * 1000; n < N && Date.now() < until; n++) {
      const p = dealFor(type, level, 1000 + n) as any;
      seen.add(isArcadeRun(type) && "seed" in p ? String(p.seed) : createHash("md5").update(JSON.stringify(p)).digest("hex"));
    }
    out[level] = { deals: n, different: seen.size, store: store(n, seen.size) };
  }
  save(type, "variety", out);
  console.log(type.padEnd(13), LEVELS.map((l) => `${l} ${out[l].different}/${out[l].deals}${out[l].store ? ` ~${out[l].store}` : ""}`).join("   "));
}
process.exit(0);

// Deals rounds for the made-up players: node tools/deals.mjs <level> <rounds> <out.json>
import "../sim.js";
import { writeFileSync } from "node:fs";
const [level, n, out] = process.argv.slice(2);
const rounds = [];
let worst = 0;
for (let i = 0; i < Number(n); i++) {
  const at = performance.now();
  rounds.push(RB.deal(1000 + i, level));
  worst = Math.max(worst, performance.now() - at);
}
writeFileSync(out, JSON.stringify(rounds));
const avg = (f) => RB.KINDS.map((k, i) => `${k} ${Math.round(rounds.reduce((a, r) => a + f(r[i]), 0) / rounds.length)}`).join(", ");
console.log(`${level}: slowest deal ${worst.toFixed(0)} ms\n  least ink with a pluck: ${avg((d) => d.proof.pluck?.len ?? 0)}\n  least ink rolling: ${avg((d) => d.proof.firm?.len ?? 0)} (0: no way)\n  ink goal: ${avg((d) => d.goal)}\n  ink given: ${avg((d) => d.ink)}`);

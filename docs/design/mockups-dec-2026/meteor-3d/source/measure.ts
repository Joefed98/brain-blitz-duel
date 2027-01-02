/** What the computer players do on many deals: `bun measure.ts [runs] [shape] [player] [skill]`. */
import { goldsBy, play, type Skill } from "./play";
import { SETUPS } from "./setups";
const [n, only, who, how] = process.argv.slice(2);
const N = Number(n ?? 24);
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
for (const k of ["box", "cube", "drum"] as const) {
  if (only && only !== k) continue;
  for (const [player, skill] of [["beginner", "none"], ["master", "none"], ["master", "skim"], ["master", "cut"]] as [("master" | "beginner"), Skill][]) {
    if ((who && who !== player) || (how && how !== skill)) continue;
    const runs = Array.from({ length: N }, (_, i) => play({ ...SETUPS[k], seed: 100 + i, player, skill, seconds: 60 }));
    const f = (g: (r: (typeof runs)[0]) => number) => avg(runs.map(g)).toFixed(1);
    console.log(k.padEnd(5), player.padEnd(9), skill.padEnd(5), "stars", f((r) => r.stars.filter((s) => s.taken && !s.gold).length), "gold", f((r) => goldsBy(r, 1e9)), "points", f((r) => r.score.at(-1)!.v), "crashes", f((r) => r.crashes.length), "tail in the way %", (100 * avg(runs.map((r) => r.detours / Math.max(1, r.routes)))).toFixed(0), "lane %", (100 * avg(runs.map((r) => r.visits.filter((v) => v.lane).length / r.visits.length))).toFixed(0), "warps", f((r) => r.visits.filter((v) => v.warp !== undefined).length), "swipes/s", f((r) => r.visits.filter((v) => v.turn).length / 60), "s/star", f((r) => 60 / Math.max(1, r.stars.filter((s) => s.taken).length)));
  }
}

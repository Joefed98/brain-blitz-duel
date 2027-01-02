import { course, PLAYERS, sim, start } from "./model";
import { race, median, pct } from "../_rig/plan";
const n = Number(process.argv[2] ?? 6), id = process.argv[3]!, level = process.argv[4] as "normal";
const c = course(level), who = PLAYERS[id]!, rows = [], m = sim(c, who);
for (let i = 0; i < (who.slip === 0 ? 1 : n); i++) {
  const r = race(m, start(), who, i + 1, 130 * 60), e = r.states.at(-1)!, q = r.states.find((a) => a.clock >= 90) ?? e;
  rows.push({ t: m.done(e) ? e.clock : 999, d: q.s / c.len, c: e.crashes, m: e.missed, b: e.blocks, sk: e.skids, p: e.pushes, v: e.s / e.t, splits: c.parts.map((p) => r.states.find((a) => a.s >= p.s1 - 0.4)?.clock ?? 999), at: r.states.filter((a, j) => j && (a.crashes > r.states[j - 1]!.crashes || a.missed > r.states[j - 1]!.missed)).map((a) => `${a.what === 3 ? "f" : "m"}${a.s.toFixed(0)}`) });
}
const med = rows.slice().sort((a, b) => a.t - b.t)[Math.floor(rows.length / 2)]!, g = (k: string) => rows.map((r) => (r as any)[k]).join(",");
console.log(level[0], id.padEnd(9), "len", c.len, "t", median(rows.map((r) => r.t)).toFixed(1), `(${pct(rows.map((r) => r.t), 0.1).toFixed(1)}-${pct(rows.map((r) => r.t), 0.9).toFixed(1)})`, "at90", median(rows.map((r) => r.d)).toFixed(2), "v", med.v.toFixed(1), "crash", g("c"), "miss", g("m"), "block", g("b"), "skid", g("sk"), "push", med.p, "|", med.splits.map((v) => v.toFixed(0)).join(" "), "|", med.at.join(" "));

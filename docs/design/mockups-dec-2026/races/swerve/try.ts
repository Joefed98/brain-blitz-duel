import { along, course, len, PLAYERS, sim, start } from "./model";
import { race, median, pct } from "../_rig/plan";
const n = Number(process.argv[2] ?? 6), id = process.argv[3]!, level = process.argv[4] as "normal";
const c = course(level), who = PLAYERS[id]!, rows = [], m = sim(c, who), L = m.L, t0 = Date.now();
for (let i = 0; i < (who.slip === 0 ? 1 : n); i++) {
  const r = race(m, start(), who, i + 1, 130 * 60), e = r.states.at(-1)!, q = r.states[Math.min(5400, r.states.length - 1)]!;
  rows.push({ t: m.done(e) ? e.t : 999, d: along(L, q) / L.len, c: e.crashes, w: e.wides, ps: e.passes, bu: e.burns, ro: e.rolls, fl: e.flips, bo: e.boosts, v: along(L, e) / e.t, splits: L.partEnd.map((x) => r.states.find((a) => along(L, a) >= x - 6)?.t ?? 999), at: r.states.filter((a, j) => j && (a.crashes > r.states[j - 1]!.crashes || a.wides > r.states[j - 1]!.wides)).map((a) => `${a.what === 2 ? "c" : "w"}${L.partOf[a.i]! + 1}.${a.i}`) });
}
const med = rows.slice().sort((a, b) => a.t - b.t)[Math.floor(rows.length / 2)]!, g = (k: string) => rows.map((r) => (r as any)[k]).join(",");
console.log(level[0], id.padEnd(9), "rocks", c.rocks.length, "len", L.len.toFixed(0), "t", median(rows.map((r) => r.t)).toFixed(1), `(${pct(rows.map((r) => r.t), 0.1).toFixed(1)}-${pct(rows.map((r) => r.t), 0.9).toFixed(1)})`, "at90", median(rows.map((r) => r.d)).toFixed(2), "v", med.v.toFixed(1), "crash", g("c"), "wide", g("w"), "pass", g("ps"), "burn", g("bu"), "roll", g("ro"), "flip", g("fl"), "boost", g("bo"), "|", med.splits.map((v) => v.toFixed(0)).join(" "), "|", med.at.join(" "), `${Date.now() - t0}ms`); void len;

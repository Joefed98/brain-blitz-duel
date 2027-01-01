import { course, PLAYERS, sim, start, track } from "./model";
import { race, median, pct } from "../_rig/plan";
const n = Number(process.argv[2] ?? 6), id = process.argv[3]!, level = process.argv[4] as "normal";
const c = course(level), who = PLAYERS[id]!, rows = [], t0 = Date.now(), m = sim(c, who), tr = m.tr;
for (let i = 0; i < (who.slip === 0 ? 1 : n); i++) {
  const r = race(m, start(), who, i + 1, 130 * 60), e = r.states.at(-1)!, q = r.states[Math.min(5400, r.states.length - 1)]!;
  rows.push({ t: m.done(e) ? e.t : 999, d: q.s / tr.len, f: q.falls, sh: q.shots, sq: q.squares, un: q.unders, sp: q.spins, v: q.s / q.t, splits: tr.partEnd.map((x) => r.states.find((a) => a.s >= x - 0.25)?.t ?? 999), at: r.states.filter((a, j) => j && a.falls > r.states[j - 1]!.falls).map((a) => a.where) });
}
const med = rows.slice().sort((a, b) => a.t - b.t)[Math.floor(rows.length / 2)]!, g = (k: string) => rows.map((r) => (r as any)[k]).join(",");
console.log(level[0], id.padEnd(9), "len", tr.len.toFixed(0), "t", median(rows.map((r) => r.t)).toFixed(1), `(${pct(rows.map((r) => r.t), 0.1).toFixed(1)}-${pct(rows.map((r) => r.t), 0.9).toFixed(1)})`, "at90", median(rows.map((r) => r.d)).toFixed(2), "v", med.v.toFixed(2), "fall", g("f"), "shot", g("sh"), "sq", g("sq"), "under", g("un"), "spin", g("sp"), "|", med.splits.map((v) => v.toFixed(0)).join(" "), "|", med.at.join(" "), `${Date.now() - t0}ms`);

import { course, PLAYERS, setPower, setSkim, sim, start } from "./model";
import { race, median, pct } from "../_rig/plan";
if (process.env.NOPOWER) setPower(false);
if (process.env.NOSKIM) setSkim(false);
const n = Number(process.argv[2] ?? 6), only = process.argv[3]?.split(",");
for (const level of (process.argv[4]?.split(",") ?? ["normal", "expert"]) as ("normal"|"expert")[]) {
  const c = course(level); if (!only) console.log(level, "len", c.len, "base", c.base);
  for (const id of Object.keys(PLAYERS)) {
    if (only && !only.includes(id)) continue;
    const who = PLAYERS[id]!, rows = [];
    const t0 = Date.now();
    for (let i = 0; i < (PLAYERS[id]!.slip === 0 ? 1 : n); i++) { const m = sim(c, who), r = race(m, start(c), who, i + 1, 130 * 60), e = r.states.at(-1)!, at90 = r.states[Math.min(5400, r.states.length - 1)]!; rows.push({ t: e.x >= c.len ? e.t : 999, d: at90.x / c.len, cr: at90.crashes, sk: at90.skims, ro: at90.rolls + '/' + at90.powers, splits: c.parts.map((p) => r.states.find((q) => q.x >= p.x1)?.t ?? 999), sc: at90.scrapes, why: r.states.filter((q, j) => j && q.crashes > r.states[j - 1]!.crashes).map((q) => q.why).join(''), cx: r.states.filter((q, j) => j && q.crashes > r.states[j - 1]!.crashes).map((q) => Math.round(q.x)) }); }
    const med = rows.slice().sort((a, b) => a.t - b.t)[Math.floor(rows.length / 2)]!;
    console.log(level[0], id.padEnd(9), "t", median(rows.map((r) => r.t)).toFixed(1), `(${pct(rows.map((r) => r.t), 0.1).toFixed(1)}-${pct(rows.map((r) => r.t), 0.9).toFixed(1)})`, "at90", median(rows.map((r) => r.d)).toFixed(2), "crash", rows.map((r) => r.cr).join(","), "why", rows.map((r) => r.why).join(","), "scr", rows.map((r) => r.sc).join(","), "skim", rows.map((r) => r.sk).join(","), "roll", rows.map((r) => r.ro).join(","), "|", med.splits.map((v) => v.toFixed(0)).join(" "), "|", med.cx.join(" "), `${Date.now() - t0}ms`);
  }
}

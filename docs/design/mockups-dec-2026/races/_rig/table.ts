/** The spread, from the recorded paper runs: bun table.ts → out.json and a printed table. */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const D = ".shots/races/", out: any = {};
for (const f of readdirSync(D).filter((q) => /^\w+-(normal|expert)-(best|master|good|beginner)-\d\.json$/.test(q))) { const [g, l, p, s] = f.replace(".json", "").split("-") as string[], r = JSON.parse(readFileSync(D + f, "utf8")); (((out[g!] ??= {})[l!] ??= {})[p!] ??= []).push({ seed: +s!, t: r.t, at90: r.at90, splits: r.splits, len: r.len }); }
writeFileSync(D + "table.json", JSON.stringify(out));
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
for (const g in out) for (const l of ["normal", "expert"]) console.log(g, l, ["best", "master", "good", "beginner"].map((p) => { const q = out[g][l][p]; const t = q.map((r: any) => r.t ?? 999); return p === "beginner" ? `beg ${Math.round(100 * med(q.map((r: any) => Math.min(1, r.at90))))}% t ${med(t).toFixed(1)} (${Math.min(...t).toFixed(1)}-${Math.max(...t).toFixed(1)})` : `${p} ${med(t).toFixed(1)} (${Math.min(...t).toFixed(1)}-${Math.max(...t).toFixed(1)}) s${q.sort((a: any, b: any) => (a.t ?? 999) - (b.t ?? 999))[q.length >> 1].seed}`; }).join(" | "));

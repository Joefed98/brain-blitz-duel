/**
 * bun measure.ts <beginner|regular|master> <level> <from> <to>: whole rounds as the page deals them (round.ts), on the page's 75 second clock and
 * its scoring. One JSON line a round. `bun measure.ts sum <files…>` adds them up.
 */
import { readFileSync } from "node:fs"; import { BEGINNER, MASTER, REGULAR, playOut } from "./players"; import { KINDS } from "./deals"; import { roundOf, score, type Mark } from "./round";
const [who, ...a] = process.argv.slice(2);
interface Row { who: string; level: string; seed: number; total: number; secs: number; drift: number; marks: (Mark & { kind: string })[] }
if (who === "sum") {
  const rows = a.flatMap((f) => readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row)), by = new Map<string, Row[]>(); for (const r of rows) { const k = `${r.who}, ${r.level}`; by.set(k, [...(by.get(k) ?? []), r]); }
  for (const [k, g] of [...by].sort()) {
    const t = g.map((r) => r.total).sort((x, y) => x - y), m = g.flatMap((r) => r.marks), pc = (f: typeof m): string => `${f.filter((q) => q.pts).length}/${f.length} ${Math.round((100 * f.filter((q) => q.pts).length) / Math.max(1, f.length))}%`, why: Record<string, number> = {}; for (const q of m) why[q.over] = (why[q.over] ?? 0) + 1;
    console.log(`${k}: ${g.length} rounds, average ${Math.round(t.reduce((x, y) => x + y, 0) / t.length)}, middle ${t[Math.floor(t.length / 2)]}, ${t[0]} to ${t[t.length - 1]}; ${Math.round(g.reduce((x, r) => x + r.secs, 0) / g.length)} s a round; ${(m.filter((q) => q.pts).length / g.length).toFixed(1)} goals; moved while drawing ${g.reduce((x, r) => x + r.drift, 0)}`);
    console.log("   ", KINDS.map((n) => `${n} ${pc(m.filter((q) => q.kind === n))}`).join(" | "), "| all", pc(m)); console.log("   ", JSON.stringify(why), `first time ${m.filter((q) => q.first).length}, corners ${m.filter((q) => q.corner).length}, beaten ${(m.reduce((x, q) => x + q.beaten, 0) / g.length).toFixed(1)} a round`); console.log("    scores", g.sort((x, y) => x.seed - y.seed).map((r) => r.total).join(" "));
  }
} else {
  const P = { beginner: BEGINNER, regular: REGULAR, master: MASTER }[who!]!, [level, from, to] = a;
  for (let seed = +from!; seed < +to!; seed++) { const specs = roundOf(level!, seed), marks: Row["marks"] = []; let left = 75, drift = 0; for (const [i, spec] of specs.entries()) { if (left <= 0) break; const r = playOut({ spec, level: level!, player: P, seed: seed * 100 + i }); drift += r.drift; if (r.t > left) { marks.push({ over: "time", pts: 0, corner: false, first: false, touches: r.touches, words: "", beaten: r.beaten, kind: spec.kind }); left = 0; break; } left -= r.t; marks.push({ ...score(r.w, marks, spec), kind: spec.kind }); } console.log(JSON.stringify({ who, level, seed, total: marks.reduce((x, m) => x + m.pts, 0), secs: 75 - left, drift, marks })); }
}

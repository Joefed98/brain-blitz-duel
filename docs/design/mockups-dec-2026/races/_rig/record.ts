/** Runs one paper player's whole race and keeps it: record.ts <game> <player> <level> <seed>. One JSON line of what happened, and the run itself in .shots/races/. */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { race } from "./plan";
const [game, id, level, seed] = [process.argv[2]!, process.argv[3]!, process.argv[4] as "normal", Number(process.argv[5] ?? 1)];
const m = (await import(resolve(import.meta.dir, `../${game}/model.ts`))) as any;
const c = m.course(level), who = m.PLAYERS[id], s = m.sim(c, who), dir = resolve(import.meta.dir, "../../../../../.shots/races"); mkdirSync(dir, { recursive: true });
m.setSkim?.(id !== "noskim"); m.setPower?.(id !== "noskim");
const r = race<any>(s, m.start(c), who, seed, 125 * 60), end = r.states.at(-1), clock = (q: any) => q.clock ?? q.t;
const at = (q: any) => (game === "hover" ? q.x : game === "swerve" ? m.along(s.L, q) : q.s), total = game === "hover" ? c.len : game === "swerve" ? s.L.len : game === "vertigo" ? s.tr.len : c.len;
const ends: number[] = game === "vertigo" ? s.tr.partEnd : game === "swerve" ? s.L.partEnd : c.parts.map((p: any) => p.x1 ?? p.s1);
const splits = ends.map((x) => { const q = r.states.find((a) => at(a) >= x - (game === "swerve" ? 6 : game === "hover" ? 1 : 0.4)); return q ? clock(q) : null; });
const at90 = r.states.find((q) => clock(q) >= 90) ?? end, done = s.done(end);
const out = { game, id, level, seed, len: total, t: done ? clock(end) : null, at90: at(at90) / total, splits, count: Object.fromEntries(Object.entries(end).filter(([k, v]) => typeof v === "number" && /crash|fall|skims|rolls|powers|shots|unders|spins|missed|blocks|skids|pushes|passes|burns|flips|boosts|squares|scrapes|wides/.test(k))) };
const n2 = (v: any): any => (typeof v === "number" ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(n2) : v);
writeFileSync(`${dir}/${game}-${level}-${id}-${seed}.json`, JSON.stringify({ ...out, acts: r.acts, states: r.states.map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, n2(v)]))) }));
console.log(JSON.stringify(out));

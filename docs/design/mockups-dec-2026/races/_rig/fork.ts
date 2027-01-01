/**
 * One moment, played two ways: takes a recorded run up to a second, then plays a script of moves (or another set of hands) from exactly
 * there. The clips of a skill done well and done badly start from the same place at the same speed. fork.ts <game> [id…]; forks.json lists them.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { race } from "./plan";
const [game, ...ids] = process.argv.slice(2), dir = ".shots/races/", m = (await import(resolve(import.meta.dir, `../${game}/model.ts`))) as any;
const list = JSON.parse(readFileSync(resolve(import.meta.dir, `../${game}/forks.json`), "utf8")) as any[];
const n2 = (v: any): any => (typeof v === "number" ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(n2) : v);
for (const f of list.filter((q) => !ids.length || ids.some((i) => q.id.startsWith(i)))) {
  const level = f.level ?? "normal", run = JSON.parse(readFileSync(`${dir}${game}-${level}-${f.who ?? "best"}-${f.seed ?? 1}.json`, "utf8"));
  const who = { ...m.PLAYERS[f.hands ?? f.who ?? "best"], take: m.PLAYERS[f.who ?? "best"].take, ...(f.as ?? {}) }, sim = m.sim(m.course(level), who), i0 = Math.round(f.at * 60);
  m.setSkim?.(true); m.setPower?.(f.power !== false);
  const kept = { ...m.P }; Object.assign(m.P, f.rules ?? {}); // the same moment under other rules
  let s = structuredClone(run.states[i0]); if (game === "hover") s.near = undefined; Object.assign(s, f.set ?? {});
  const states = run.states.slice(0, i0 + 1), acts = run.acts.slice(0, i0);
  for (const [a, secs] of f.script ?? []) for (let i = 0; i < Math.round(secs * 60); i++) { sim.step(s, a); states.push(sim.clone(s)); acts.push(a); }
  const more = race<any>(sim, s, who, f.dice ?? 1, Math.round((f.secs ?? 4) * 60)); states.push(...more.states.slice(1)); acts.push(...more.acts);
  Object.assign(m.P, kept);
  const v = (q: any) => (Array.isArray(q.v) ? Math.hypot(...(q.v as [number, number, number])) : q.v ?? q.vx), way = (q: any) => (game === "hover" ? q.x : game === "swerve" ? m.along(sim.L, q) : q.s);
  writeFileSync(`${dir}${game}-${level}-${f.id}-0.json`, JSON.stringify({ ...run, id: f.id, seed: 0, take: who.take, acts, states: states.map((q: any) => Object.fromEntries(Object.entries(q).map(([k, x]) => [k, n2(x)]))) }));
  const end = states[i0 + Math.round((f.mark ?? 3) * 60)] ?? states.at(-1), N: string[] = []; let last = states[i0].hit; for (const q of states.slice(i0)) if (q.hit !== last && q.hit > 0) { last = q.hit; N.push(`${(q.t - f.at).toFixed(2)}:${q.what ?? q.hitKind}`); }
  console.log(f.id.padEnd(16), `v ${v(states[i0]).toFixed(1)} → ${v(end).toFixed(1)}`, `way ${way(states[i0]).toFixed(0)} → ${way(end).toFixed(1)} (+${(way(end) - way(states[i0])).toFixed(1)})`, N.join(" "));
}

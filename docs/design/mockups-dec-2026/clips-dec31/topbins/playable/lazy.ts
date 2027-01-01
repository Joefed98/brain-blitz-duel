/**
 * bun lazy.ts <level> <n>: does a lazy pass fail and a clever one get through? Every open play, looked at twice before its first touch, and each
 * man on offer played to in four ways by a steady hand. "Marked" is a man with one of theirs within 2.5 m, or standing in the way of the ball.
 */
import { dealPlay, KINDS } from "./deals"; import { Eye } from "./eye"; import { fits, glass } from "./hand"; import { ahead, passes } from "./players"; import { LEVELS, clone, deal, step, type World } from "./rules"; import { R, type Kick } from "./strike";
const [level = "normal", n = "20"] = process.argv.slice(2), got: Record<string, [number, number]> = {}, hyp = Math.hypot;
const ok = (w: World, k: Kick): boolean => { const r = ahead(w, k); return !r.over && r.holder >= 0; }, add = (k: string, good: boolean): void => { const g = (got[k] ??= [0, 0]); g[1]++; if (good) g[0]++; };
for (const kind of KINDS.slice(0, 3)) for (let s = 1; s <= +n; s++) for (const wait of [40, 85]) {
  const w = deal(dealPlay(kind, s, level), LEVELS[level]!); for (let i = 0; i < wait; i++) step(w); if (w.over) continue; const e = new Eye(w), c = glass(e.seat), b = w.ball, can = (k: Kick) => fits(c, b, k), v = clone(w); for (let i = 0; i < 55; i++) step(v);
  for (const [i, m] of w.men.entries()) {
    if (m.team || i === w.holder || m.z > b.z - 2) continue;
    const d = hyp(m.x - b.x, m.z - b.z), marked = w.men.some((t) => { if (t.team !== 1) return false; const u = Math.max(0.05, Math.min(1, ((t.x - b.x) * (m.x - b.x) + (t.z - b.z) * (m.z - b.z)) / (d * d))); return hyp(t.x - m.x, t.z - m.z) < 2.5 || hyp(b.x + (m.x - b.x) * u - t.x, b.z + (m.z - b.z) * u - t.z) < 1.2; });
    const f = v.men[i]!, q = (x: number, z: number, power: number, bow = 0): Kick => ({ type: "pass", x, y: R, z, bow, power }), a = q(m.x, m.z, 0.5), l = q(m.x, m.z, 0.1), h = q(f.x, f.z, 0.5); if (![a, l, h].every(can)) continue;
    const who = marked ? "marked man" : "free man"; add(`${who}, straight to his feet, slowly`, ok(w, l)); add(`${who}, straight to his feet`, ok(w, a)); add(`${who}, ahead of his run`, ok(w, h));
    const any = [0.3, 0.6, 0.95].some((p) => [0, 0.14, -0.14].some((u) => [f, m, { x: (f.x + m.x) / 2, z: (f.z + m.z) / 2 }].some((t) => { const k = q(t.x, t.z, p, u * d); return can(k) && ok(w, k); }))); add(`${who}, the right line to him exists`, any);
  }
  const p = passes(w, true, can, 3)[0]; add("somewhere on the pitch a good line is open", !!p && ok(w, p.k));
}
for (const [k, [a, b]] of Object.entries(got).sort()) console.log(`${level.padEnd(7)}${k.padEnd(46)}${String(a).padStart(4)} of ${String(b).padStart(4)}  ${Math.round((100 * a) / b)}%`);

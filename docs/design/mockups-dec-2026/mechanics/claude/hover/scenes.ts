/** Hover's three ideas on its real screen (the sim's own state set out, drawn by its own renderer). World px; the saucer sits at x 130. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, worldMap, type G } from "../_rig/kit";

const F = 256, X = 130;
interface Gate { x: number; top: number; h: number; ask?: number; w?: number }
const map = worldMap();
const at = (_: G, x: number, y: number) => map.to(x, y);
const lay = (gates: Gate[]) => gates.map((q) => ({ x: q.x * F, w: (q.w ?? 40) * F, top: q.top * F, h: q.h * F, ask: q.ask ?? 0 }));
interface Shot { gates: Gate[]; dist: (t: number) => number; y: (t: number) => number; roll?: (t: number) => number; fire?: (t: number) => number; burn?: (t: number) => number; next?: (t: number) => number; pops?: [number, number][]; charge?: (t: number) => number }
const edit = (o: Shot) => (s: any, t: number) => {
  Object.assign(s, { y: Math.round(o.y(t) * F), vy: Math.round((o.y(t + 0.02) - o.y(t - 0.02)) * 25 * F / 60), distance: Math.round(o.dist(t) * F), stall: 0, ghost: 0, launch: 0, wrecks: 0, hold: 0, safe: 0, ended: 0, shields: 1, stored: 0, charge: Math.round(o.charge?.(t) ?? 2) });
  s.course = { ...s.course, items: lay(o.gates), currents: [], len: 9000 * F };
  s.distance = Math.round(o.dist(t) * F);
  s.next = o.gates.filter((q) => q.x + 20 < o.dist(t) + X).length;
  s.boost = Math.round(30 * clamp(o.burn?.(t) ?? 0));
  const p = (o.pops ?? []).filter((q) => q[0] <= t).at(-1);
  s.pop = p && t - p[0] < 0.6 ? p[1] : 0;
  s.popAt = p ? s.tick - Math.round((t - p[0]) * 60) : -999;
};
const hooks = (o: Shot): Scene["hooks"] => ({
  "hoverRace.flying": (orig, a) => { map.read(a[0]); orig(...a); },
  "hoverRace.saucer": (orig, [c, q], t) => {
    if (!o.roll) return orig(c, { ...q, up: o.fire?.(t) ?? q.up });
    c.save(); c.translate(q.x, q.y); c.rotate(o.roll(t));
    orig(c, { ...q, x: 0, y: 0, tilt: 0, up: (o.fire?.(t) ?? 0) * 2.6, beam: 0.25 + 0.75 * (o.fire?.(t) ?? 0) });
    c.restore();
  },
});
/** The way it has come, on the screen. */
const wake = (g: G, o: Shot, t: number, secs = 0.7) => Array.from({ length: 26 }, (_, i) => { const u = Math.max(0, t - secs * (1 - i / 25)); return at(g, X - (o.dist(t) - o.dist(u)), o.y(u)); });

/* A: two engines. */
const A: Shot = {
  gates: [{ x: 560, top: 96, h: 150 }, { x: 930, top: 470, h: 118 }, { x: 1560, top: 250, h: 170 }],
  dist: (t) => lin(t, [[0, 150], [0.9, 330], [1.7, 560], [2.4, 790], [3.1, 1130], [4, 1700]]),
  y: (t) => keys(t, [[0, 330], [0.9, 176], [1.55, 168], [1.8, 196], [2.55, 510], [3.1, 532], [4, 360]]),
  roll: (t) => keys(t, [[0, 0], [0.55, 0], [1.05, 0.62], [1.5, 0.75], [1.95, 3.14], [2.25, 3.14], [2.62, 6.05], [3, 6.62], [3.6, 6.7], [4, 6.6]]),
  fire: (t) => (t < 0.6 ? 1 : t < 1.6 ? 0.7 : t < 1.85 ? 0.35 : t < 2.3 ? 1.2 : 0.8),
  burn: (t) => ease(t, 2.7, 2.95),
  pops: [[1.62, 1], [2.72, 3]],
};
/* B: skip. */
const LIP = [{ x: 470, b: 430 }, { x: 860, b: 470 }, { x: 1370, b: 400 }, { x: 2010, b: 455 }];
const hits = [0.8, 1.55, 2.35, 3.2];
const B: Shot = {
  gates: LIP.map((q) => ({ x: q.x, top: -20, h: q.b + 20, w: 74 })),
  dist: (t) => lin(t, [[0, 130], [0.8, 470 + 37 - X], [1.55, 860 + 37 - X], [2.35, 1370 + 37 - X], [3.2, 2010 + 37 - X], [4, 2010 + 740]]),
  y: (t) => {
    const r = 15;
    if (t < 0.8) return 175 + (430 - r - 175) * ease(t, 0.15, 0.8) ** 1.25;
    for (let i = 1; i < 4; i++) if (t < hits[i]!) { const k = (t - hits[i - 1]!) / (hits[i]! - hits[i - 1]!), a = LIP[i - 1]!.b - r, b = LIP[i]!.b - r; return a + (b - a) * k - [0, 105, 150, 185][i]! * 4 * k * (1 - k); }
    const k = (t - 3.2) / 0.9; return LIP[3]!.b - r - 210 * 4 * k * (1 - k) * 0.8;
  },
  burn: (t) => (t < 0.8 ? 0 : clamp(0.25 + (t - 0.8) * 0.4)),
  fire: () => 0.12,
  charge: (t) => hits.filter((h) => h <= t).length,
};
/* C: the rim kick. */
const RIM = [{ x: 520, top: 330, h: 150 }, { x: 930, top: 175, h: 150 }, { x: 1440, top: 372, h: 150 }, { x: 2060, top: 210, h: 150 }];
const kicks = [0.9, 1.62, 2.4];
const C: Shot = {
  gates: RIM.map((q, i) => ({ ...q, ask: i % 2 ? 2 : 1 })),
  dist: (t) => lin(t, [[0, 80], [0.9, 520 + 26 - X], [1.62, 930 + 26 - X], [2.4, 1440 + 26 - X], [3.2, 2060 - X], [3.8, 2560 - X]]),
  y: (t) => lin(t, [[0, 430], [0.3, 418], [0.55, 440], [0.9, 462], [1.1, 395], [1.35, 300], [1.62, 192], [1.85, 250], [2.1, 370], [2.4, 505], [2.65, 420], [2.95, 330], [3.2, 290], [3.8, 330]]),
  burn: (t) => Math.max(...kicks.map((k, i) => (t >= k ? clamp(1 - (t - k) / (0.45 + i * 0.25)) * (0.5 + i * 0.25) : 0))),
  pops: kicks.map((k) => [k, 1] as [number, number]),
  charge: (t) => 1 + kicks.filter((h) => h <= t).length,
};
const L = [72, 742] as const, Rr = [318, 742] as const;

export default [
  {
    id: "a", secs: 4, stills: [0.35, 1.15, 1.72, 2.12, 2.6, 3.15], tick: (t) => 900 + t * 60, edit: edit(A), hooks: hooks(A),
    art(g, t) {
      g.trail(wake(g, A, t, 0.8), "#FF86DA", 3.5, 0.55);
      const left = t < 1.6 || (t > 1.9 && t < 2.35) || t > 2.95, right = t < 0.6 || (t > 1.9 && t < 2.35) || (t >= 2.35 && t < 2.95);
      g.thumb(L[0], L[1], { down: left }); g.thumb(Rr[0], Rr[1], { down: right });
    },
  },
  {
    id: "b", secs: 4, stills: [0.12, 0.62, 0.84, 1.62, 2.42, 3.3], tick: (t) => 900 + t * 60, edit: edit(B), hooks: hooks(B),
    art(g, t) {
      if (t > 0.3) g.trail(wake(g, B, t, 0.9), "#59D8FF", 5, 0.75);
      hits.forEach((h, i) => {
        const age = t - h;
        if (age < 0 || age > 0.7) return;
        const [x, y] = at(g, LIP[i]!.x + 37 - B.dist(t), LIP[i]!.b);
        // Rings that open flat along the lip, as on water.
        for (const d of [0, 0.09, 0.18]) { const q = age - d; if (q < 0) continue; g.c.save(); g.c.globalCompositeOperation = "lighter"; g.c.beginPath(); g.c.ellipse(x, y, 16 + q * 230, 4 + q * 34, 0, 0, 7); g.c.strokeStyle = `rgba(160,240,255,${Math.max(0, 0.95 - q * 1.6)})`; g.c.lineWidth = 3; g.c.stroke(); g.c.restore(); }
        g.sparks(x, y - 4, age, "#8FE8FF", 14 + i * 5, 150 + i * 50, 3 + i);
      });
      const down = (t > 0.2 && t < 0.78) || (t > 1.2 && t < 1.52) || (t > 2.0 && t < 2.32) || (t > 2.85 && t < 3.17);
      g.thumb(300, 700, { down });
    },
  },
  {
    id: "c", secs: 3.7, stills: [0.55, 0.92, 1.25, 1.66, 2.44, 2.95], tick: (t) => 900 + t * 60, edit: edit(C), hooks: hooks(C),
    art(g, t) {
      kicks.forEach((h, i) => {
        const age = t - h;
        if (age < 0 || age > 0.6) return;
        const q = RIM[i]!, y = i % 2 ? q.top : q.top + q.h, [x0, py] = at(g, q.x - C.dist(t) - 3, y), [x1] = at(g, q.x + 43 - C.dist(t), y);
        // The rim itself takes the kick: white, and thrown sparks off it.
        g.c.save(); g.c.globalCompositeOperation = "lighter"; g.c.fillStyle = `rgba(255,248,214,${1 - age / 0.6})`; g.c.fillRect(x0, py - 4, x1 - x0, 8); g.c.restore();
        g.glow((x0 + x1) / 2, py, 90, "#FFD84A", 0.9 * (1 - age / 0.6));
        g.sparks((x0 + x1) / 2, py, age, "#FFD84A", 22, 240, 9 + i);
      });
      const tap = kicks.concat(0.3).some((k) => t >= k - 0.05 && t < k + 0.14);
      g.thumb(300, 700, { down: tap });
    },
  },
] satisfies Scene[];

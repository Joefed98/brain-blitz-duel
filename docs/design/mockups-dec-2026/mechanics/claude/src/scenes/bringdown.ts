import { type Env, type P, type Scene, clamp, disc, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb } from "../kit";
import { BD_CAM, BD_MID_X, BD_MID_Y, BD_POP, bringdownBlock, bringdownLean } from "../../../../../../../src/lib/arcade/bringdown";
interface T { x: number; y: number; h: number } interface Fall { k: number; t: number; to: number; len?: number; rock?: number; steer?: (f: number) => number; charge?: boolean }
const F = 40 / 60, Y0 = 38, T0 = 1000, A16 = 65536 / (2 * Math.PI);
/** The block at this moment: which towers have gone, which way and when. A rocked tower's lean comes round to the way it is swiped. */
function city(e: Env, tw: T[], falls: Fall[], homes: { x: number; y: number }[], o: { used?: number; block?: number } = {}) {
  const s = e.s, now = T0 + Math.round(e.t * 60); s.seed = 882590091; s.block = o.block ?? 2; const B = bringdownBlock(s) as any; B.towers = tw.map((q) => ({ ...q, steel: 0 })); B.homes = homes; const pops: any[] = [];
  s.towers = tw.map((q, k) => { const f = falls.find((v) => v.k === k), z = { st: 0, at: 0, ra: 0, ux: 0, uy: 0, len: 0, far: 0, cracked: 0 }; if (!f) return z; const at = T0 + Math.round(f.t * 60); if (now < at) { if (f.rock === undefined || e.t < f.rock) return z; const r = { ...z, st: 1, at: T0 + Math.round(f.rock * 60) }; r.ra = Math.round(f.to * A16 - bringdownLean(s.level, k, { ...r, ra: 0 } as any, at)); return r; } const p = clamp((now - at) / 40), a = f.steer ? f.steer(p) : f.to; return { ...z, st: now < at + 40 ? 2 : 3, at: now < at + 40 ? at : at + 40, ux: Math.round(Math.cos(a) * 16384), uy: Math.round(Math.sin(a) * 16384), len: f.len ?? q.h, far: 0 }; });
  for (const f of falls) { const q = tw[f.k]!, at = T0 + Math.round(f.t * 60), a = f.steer ? f.steer(1) : f.to, len = f.len ?? q.h; if (now >= at) pops.push({ k: f.charge ? BD_POP.charge : BD_POP.topple, t: at, x: q.x, y: q.y, z: 1 }); if (now >= at + 40) pops.push({ k: BD_POP.land, t: at + 40, x: Math.round(q.x + Math.cos(a) * len * 0.8), y: Math.round(q.y + Math.sin(a) * len * 0.8), z: 2 }); if (f.rock !== undefined && e.t >= f.rock) pops.push({ k: BD_POP.hit, t: T0 + Math.round(f.rock * 60), x: q.x, y: q.y, z: 3 }); }
  Object.assign(s, { pops: pops.filter((p) => now - p.t < 90), tick: now, due: [], homesHit: homes.map(() => 0), charges: 1, used: o.used ?? 1, wait: 0, grab: 0, ended: 0, chain: 0 }); e.base(s); return e.w;
}
/** A point `z` px up, as the camera sees it, in the canvas's units. */
const up = (x: number, y: number, z: number): P => { const k = BD_CAM / (BD_CAM - z); return [BD_MID_X + (x - BD_MID_X) * k, BD_MID_Y + (y - BD_MID_Y) * k + Y0]; };
/** The roof of a tower that is `p` of the way over towards angle `a`. */
const tip = (q: T, a: number, p: number): P => { const phi = (Math.PI / 2) * p * p; return up(q.x + Math.cos(a) * Math.sin(phi) * q.h, q.y + Math.sin(a) * Math.sin(phi) * q.h, Math.cos(phi) * q.h); };
const to = (a: T, b: { x: number; y: number }) => Math.atan2(b.y - a.y, b.x - a.x);
const swipe = (e: Env, a: P, b: P, t0: number, t1: number, hold = 0.1) => { const t = e.t; if (t < t0 - 0.06 || t > t1 + hold + 0.1) return; const k = smooth(seg(t, t0, t1)); thumb(e.o, lerp(a[0], b[0], k), 52 + lerp(a[1], b[1], k), 1, { trail: [[a[0], a[1] + 52]], a: 1 - seg(t, t1 + hold, t1 + hold + 0.1) }); };
const flick = (e: Env, q: T, a: number, t: number) => { const r = up(q.x, q.y, q.h * 0.8); swipe(e, r, [r[0] + Math.cos(a) * 62, r[1] + Math.sin(a) * 62], t - 0.12, t, 0.05); };

// ------------------------------------------------------------------------- A: tie two together
const TA: T[] = [{ x: 82, y: 560, h: 104 }, { x: 170, y: 520, h: 112 }, { x: 262, y: 478, h: 118 }, { x: 292, y: 196, h: 116 }, { x: 284, y: 296, h: 108 }, { x: 186, y: 300, h: 112 }, { x: 96, y: 262, h: 104 }, { x: 108, y: 158, h: 100 }, { x: 240, y: 588, h: 100 }];
const AF: Fall[] = [{ k: 0, t: 1.15, to: to(TA[0]!, TA[1]!), charge: true }, { k: 1, t: 1.95, rock: 1.72, to: to(TA[1]!, TA[2]!) }, { k: 2, t: 2.75, rock: 2.52, to: to(TA[2]!, TA[8]!) }, { k: 3, t: 3.0, to: to(TA[3]!, TA[4]!) }, { k: 4, t: 3.8, rock: 3.55, to: to(TA[4]!, TA[5]!) }, { k: 5, t: 4.6, rock: 4.38, to: to(TA[5]!, TA[6]!) }, { k: 8, t: 4.1, rock: 3.36, to: Math.PI * 1.02 }, { k: 6, t: 5.3, rock: 5.15, to: to(TA[6]!, TA[7]!) }];
const cable = (g: CanvasRenderingContext2D, a: P, b: P, taut: number, al = 1) => { const n = 18, pts: P[] = [], sag = 26 * (1 - taut); for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u)]); } line(g, pts.map(([x, y]) => [x + 6, y + 10] as P), "#04181C", 5, { a: 0.4 * al }); line(g, pts, "#2A1C0E", 6.5, { a: al }); line(g, pts, taut > 0.8 ? "#FFE28A" : "#D9A648", 4, { a: al, glow: taut > 0.8 ? 14 : 0 }); line(g, pts, "#FFF6D8", 1.3, { a: 0.8 * al, dash: [5, 5] } as any); for (const p of [a, b]) { disc(g, p[0], p[1], 7.5, "#2A1C0E", { a: al }); disc(g, p[0], p[1], 5, "#FFD25E", { a: al, glow: 8 }); } };
const A = {
  from: 3, msLeft: 46000, secs: 6, at: [0.32, 0.85, 1.6, 2.98, 3.5, 5.0], score: (t: number) => 72 + AF.filter((f) => t > f.t + F).length * 2 + (t > 5.9 ? 10 : 0),
  draw: (e: Env) => {
    const t = e.t, g = city(e, TA, AF, [{ x: 336, y: 404 }], { used: t > 1.15 ? 1 : 0 }), c = TA[2]!, d = TA[3]!, ra = up(c.x, c.y, c.h), rb = up(d.x, d.y, d.h), pc = clamp((t - 2.75) / F), pd = clamp((t - 3.0) / F), k = smooth(seg(t, 0.25, 0.8));
    if (t > 0.22 && t < 0.82) cable(g, ra, [lerp(ra[0], rb[0], k), lerp(ra[1], rb[1], k)], 0.3); else if (t >= 0.82 && t < 3.72) { const a = t < 2.75 ? ra : tip(c, AF[2]!.to, pc), b = t < 3.0 ? rb : tip(d, AF[3]!.to, pd); cable(g, a, b, t < 2.75 ? 0.35 : t < 3.02 ? 1 : Math.max(0, 1 - pd * 2), 1 - seg(t, 3.5, 3.72)); if (t > 2.95 && t < 3.3) { light(g, b[0], b[1], 60, "255,226,138", 0.9 * (1 - seg(t, 3.0, 3.3))); sparks(g, rb[0], rb[1], t - 2.98, { n: 16, speed: 190, life: 0.4, size: 3, colours: ["#fff", "#FFD25E"], seed: 3 } as any); } }
    if (t > 0.1 && t < 1) swipe(e, ra, rb, 0.25, 0.8, 0.02); flick(e, TA[0]!, AF[0]!.to, 1.15); flick(e, TA[1]!, AF[1]!.to, 1.95); flick(e, c, AF[2]!.to, 2.75); flick(e, TA[4]!, AF[4]!.to, 3.8); flick(e, TA[5]!, AF[5]!.to, 4.6);
  },
};

// ------------------------------------------------------------------------- B: split it
const M: T = { x: 192, y: 356, h: 124 }, TB: T[] = [M, { ...M }, { x: 88, y: 316, h: 112 }, { x: 294, y: 398, h: 112 }, { x: 102, y: 208, h: 108 }, { x: 206, y: 160, h: 104 }, { x: 282, y: 508, h: 108 }, { x: 180, y: 556, h: 104 }, { x: 304, y: 178, h: 100 }, { x: 84, y: 532, h: 100 }], S1 = 0.95;
const BF: Fall[] = [{ k: 0, t: S1, to: to(M, TB[2]!), len: 112, charge: true }, { k: 1, t: S1, to: to(M, TB[3]!), len: 112 }, { k: 2, t: 1.95, rock: S1 + 0.6, to: to(TB[2]!, TB[4]!) }, { k: 3, t: 2.15, rock: S1 + 0.62, to: to(TB[3]!, TB[6]!) }, { k: 4, t: 2.85, rock: 2.6, to: to(TB[4]!, TB[5]!) }, { k: 6, t: 3.05, rock: 2.8, to: to(TB[6]!, TB[7]!) }, { k: 5, t: 3.75, rock: 3.5, to: to(TB[5]!, TB[8]!) }, { k: 7, t: 3.95, rock: 3.7, to: to(TB[7]!, TB[9]!) }, { k: 8, t: 4.6, rock: 4.4, to: 0.9 }, { k: 9, t: 4.75, rock: 4.6, to: 4.6 }];
const B_ = {
  from: 3, msLeft: 42000, secs: 5.5, at: [0.45, 0.93, 1.38, 1.85, 2.95, 4.4], score: (t: number) => 94 + Math.max(0, BF.filter((f) => t > f.t + F).length - 1) * 2 + (t > 5.4 ? 10 : 0),
  draw: (e: Env) => {
    const t = e.t, tw = TB.map((q, i) => (i === 1 && t < S1 ? { ...q, x: -600 } : q)), g = city(e, tw, BF, [{ x: 192, y: 246 }], { used: t > S1 ? 1 : 0 }), r = up(M.x, M.y, M.h), k = outCubic(seg(t, 0.62, S1)), a = to(M, TB[2]!), b = to(M, TB[3]!);
    if (t > 0.3 && t < S1 + 0.15) { const al = 1 - seg(t, S1, S1 + 0.15), pa: P = [r[0] + Math.cos(a) * (12 + 58 * k), r[1] + Math.sin(a) * (12 + 58 * k)], pb: P = [r[0] + Math.cos(b) * (12 + 58 * k), r[1] + Math.sin(b) * (12 + 58 * k)]; thumb(e.o, pa[0], pa[1] + 52, 1, { trail: [[r[0], r[1] + 52]], a: al }); thumb(e.o, pb[0], pb[1] + 52, 1, { trail: [[r[0], r[1] + 52]], a: al }); if (k > 0) line(e.w, [[r[0] - 5, r[1] - 18 - 4 * k], [r[0] + 5, r[1] - 6], [r[0] - 4, r[1] + 5], [r[0] + 5, r[1] + 18 + 4 * k]], "#FFF3C8", 2 + 3 * k, { glow: 18, a: al }); }
    if (t > S1 && t < S1 + 0.5) { const p = up(M.x, M.y, 40); ring(e.w, p[0], p[1], t - S1, { r: 170, colour: "#FFE08A", w: 6 }); light(g, p[0], p[1], 120, "255,224,138", 0.9 * (1 - seg(t, S1, S1 + 0.3))); sparks(g, p[0], p[1], t - S1, { n: 30, speed: 300, life: 0.5, size: 3.4, colours: ["#fff", "#FFD25E", "#FF9A3A"], seed: 6 } as any); }
    for (const f of BF.slice(2)) flick(e, TB[f.k]!, f.to, f.t);
  },
};

// ------------------------------------------------------------------------- C: bend it
const TC: T[] = [{ x: 92, y: 566, h: 118 }, { x: 128, y: 452, h: 128 }, { x: 250, y: 372, h: 122 }, { x: 196, y: 254, h: 116 }, { x: 92, y: 214, h: 104 }, { x: 304, y: 196, h: 104 }], HC = [{ x: 156, y: 340 }, { x: 304, y: 282 }]; const bend = (a: number, b: number) => (f: number) => lerp(a, b, smooth(seg(f, 0.28, 0.86)));
const d1 = to(TC[1]!, HC[0]!), e1 = to(TC[1]!, TC[2]!), d2 = to(TC[2]!, HC[1]!), e2 = to(TC[2]!, TC[3]!), CF: Fall[] = [{ k: 0, t: 0.5, to: to(TC[0]!, TC[1]!), charge: true }, { k: 1, t: 1.4, rock: 1.12, to: d1, steer: bend(d1, e1) }, { k: 2, t: 2.45, rock: 2.05, to: d2, steer: bend(d2, e2) }, { k: 3, t: 3.45, rock: 3.12, to: to(TC[3]!, TC[4]!) }];
const Cc = {
  from: 3, msLeft: 40000, secs: 4.6, at: [0.42, 1.38, 1.72, 2.02, 2.82, 3.3], score: (t: number) => 116 + CF.filter((f) => t > f.t + F).length * 2,
  draw: (e: Env) => {
    const t = e.t, g = city(e, TC, CF, HC, { used: t > 0.5 ? 1 : 0, block: 3 }); flick(e, TC[0]!, CF[0]!.to, 0.5); flick(e, TC[3]!, CF[3]!.to, 3.45);
    for (const f of [CF[1]!, CF[2]!]) { const q = TC[f.k]!, p = clamp((t - f.t) / F), a = f.steer!(p), r = up(q.x, q.y, q.h * 0.8); if (t > f.t - 0.12 && t < f.t + F + 0.15) { const at = (x: number): P => { const an = f.steer!(x), d = 40 + 78 * x; return [r[0] + Math.cos(an) * d, r[1] + Math.sin(an) * d + 52]; }; const tr: P[] = []; for (let i = 0; i <= 10; i++) tr.push(at(p * (i / 10))); line(e.o, tr, "rgba(255,236,180,.75)", 7); const n = t < f.t ? ([r[0], r[1] + 52] as P) : at(p); thumb(e.o, n[0], n[1], 1, { a: 1 - seg(t, f.t + F, f.t + F + 0.15) }); if (p > 0.1 && p < 1) { const arc: P[] = []; for (let i = 0; i <= 10; i++) arc.push(tip(q, f.steer!(p * (i / 10)), Math.max(0.55, p))); line(e.w, arc, "#FFD25E", 4, { a: 0.7, glow: 14 }); } } void a; }
  },
};
export default { a: A, b: B_, c: Cc } satisfies Scene;

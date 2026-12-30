import { type Env, type P, type Scene, clamp, disc, inQuad, lerp, light, line, outCubic, ring, rnd, seg, smooth, sparks, thumb, within } from "../kit";
// Kinds: 0 dust, 1 moon, 2 rock, 3 gas giant, 4 big world, 5 the sun. Everything is set out in world px round the hole.
interface W { k: number; x: number; y: number; r: number; hue?: number; seed?: number }
const C: P = [195, 388];
const DUST: W[] = Array.from({ length: 34 }, (_, i) => ({ k: 0, x: (rnd(i * 3 + 7) - 0.5) * 620, y: (rnd(i * 5 + 2) - 0.5) * 1500 - 120, r: 1.4 + 1.6 * rnd(i), hue: i }));
function space(e: Env, hole: { x: number; y: number; r: number; inv?: number }, worlds: W[], o: { skim?: number; full?: boolean; skims?: number; ate?: number; stick?: P } = {}) {
  const s = e.s, F = 256; s.tick = 900 + Math.round(e.t * 60); s.ended = 0; s.events = []; s.zoom = 4096; s.inv = hole.inv ?? 0;
  s.x = hole.x * F; s.y = hole.y * F; s.r = hole.r * F; s.mass = s.r * s.r; s.skims = o.skims ?? 2; s.eaten = o.ate ?? 12;
  const sun = s.plan.bodies[0], all = [{ k: 5, x: 260, y: -1500, r: 150 }, ...worlds, ...DUST.filter((d) => Math.hypot(d.x - hole.x, d.y - hole.y) > hole.r + 6)];
  s.plan.bodies = all.map((w) => ({ ...sun, kind: w.k, hx: w.x * F, hy: w.y * F, or: 0, r: w.r * F, hue: (w as W).hue ?? 0 }));
  s.size = all.map((w) => (w.r > 0.3 ? (w.r * F) ** 2 : 0)); s.px = all.map(() => 0); s.py = s.px; s.mark = s.px; s.rim = all.map(() => 0);
  s.skimming = o.skim === undefined ? -1 : o.skim + 1; s.full = o.full ? 1 : 0; s.fresh = 10; s.freshOn = s.skimming; s.ax = o.stick?.[0] ?? 0; s.ay = o.stick?.[1] ?? 0; s.acted = 1;
  e.base(s);
  return (x: number, y: number): P => [C[0] + x - hole.x, C[1] + y - hole.y];
}
const stick = (e: Env, dx: number, dy: number, a = 1) => { const x = 195, y = 742; disc(e.o, x, y, 46, "#fff", { ring: "rgba(255,240,210,0.5)", w: 1.6, a }); thumb(e.o, x + dx * 40, y + dy * 40, 1, { a }); };
const burst = (e: Env, p: P, age: number, r: number, seed = 1) => { if (age < 0) return; const g = e.w; light(g, p[0], p[1], r * 3.4, "255,220,150", 1 - clamp(age / 0.45)); ring(g, p[0], p[1], age, { r: r * 2.4, life: 0.6, w: 7 }); ring(g, p[0], p[1], age - 0.08, { r: r * 1.7, life: 0.6, w: 4, colour: "#FF9A4A" }); sparks(g, p[0], p[1], age, { n: 60, speed: 330, life: 1.1, size: 4.4, seed }); };

// --------------------------------------------------------------------- A: the sling
const HIT = 3.35, BIG = { x: 84, y: -455, r: 62 };
const SHARDS = Array.from({ length: 11 }, (_, i) => { const a = i * 0.571 + 0.3, v = 34 + 62 * rnd(i + 3); return { a, v, r: 9 + 10 * rnd(i * 7 + 1), hue: i }; });
const A = {
  from: 13, secs: 6, at: [0.35, 1.2, 2.3, 3.05, 3.55, 5.3], score: (t: number) => (t < HIT ? 58 : t < 4.3 ? 72 : Math.round(lerp(72, 104, seg(t, 4.3, 5.8)))),
  draw: (e: Env) => {
    const t = e.t, h = { x: lerp(0, 60, smooth(seg(t, 0.4, 2.8))) + lerp(0, 36, smooth(seg(t, 3.6, 5.2))), y: -lerp(0, 235, smooth(seg(t, 0.3, 2.9))) - lerp(0, 220, smooth(seg(t, 3.5, 5.3))), r: 24 };
    const got = 0.95, off = 2.95, orb = 54, ws: W[] = [];
    // A rock comes past, too quick to fall in, and stays.
    const ang = (q: number) => 2.6 + (q - got) * 5.05, at = (q: number): P => [h.x + Math.cos(ang(q)) * orb, h.y + Math.sin(ang(q)) * orb];
    let rock: P | null;
    if (t < got) { const k = t / got, p = at(got); rock = [lerp(-150, p[0], k), lerp(190, p[1], outCubic(k) * 0.4 + k * 0.6)]; } else if (t < off) rock = at(t);
    else { const p = [h.x + 14, h.y - 52] as P, k = seg(t, off, HIT); rock = k < 1 ? [lerp(p[0], BIG.x - 8, k), lerp(p[1], BIG.y + BIG.r, k)] : null; }
    if (rock) ws.push({ k: 2, x: rock[0], y: rock[1], r: 13, hue: 2 });
    ws.push({ k: 1, x: -128, y: -250, r: 9, hue: 1 }, { k: 2, x: -90, y: 150, r: 15, hue: 4 }, { k: 1, x: 150, y: 40, r: 8, hue: 3 });
    let grow = 0;
    if (t < HIT) ws.push({ k: 4, x: BIG.x, y: BIG.y, r: BIG.r, hue: 0 });
    else for (const [i, q] of SHARDS.entries()) { const d = q.v * outCubic(clamp((t - HIT) / 1.1)), x0 = BIG.x + Math.cos(q.a) * d, y0 = BIG.y + Math.sin(q.a) * d, near = 4.25 + i * 0.14, k = inQuad(seg(t, near, near + 0.4)); if (k < 1) ws.push({ k: i % 3 ? 2 : 1, x: lerp(x0, h.x, k), y: lerp(y0, h.y, k), r: q.r * (1 - 0.5 * k), hue: q.hue }); else grow += 2.2; }
    const at0 = space(e, { ...h, r: h.r + grow }, ws, { skims: 3, ate: 12 + Math.round(grow / 2), stick: [10, -34] }), g = e.w;
    if (t > got - 0.1 && t < off) { const pts = Array.from({ length: 16 }, (_, i) => { const p = at(Math.max(got - 0.05, t - i * 0.026)); return at0(p[0], p[1]); }); for (let i = 1; i < 16; i++) line(g, [pts[i - 1]!, pts[i]!], "#FFD9A0", 9 * (1 - i / 16), { a: 0.5 * (1 - i / 16) }); within(g, () => { g.globalAlpha = 0.24; disc(g, C[0], C[1], orb, "#000", { ring: "#FFE4B0", w: 1.4 }); }); }
    if (t > off && t < HIT && rock) { const p = at0(rock[0], rock[1]), q = at0(h.x + 14, h.y - 52); line(g, [q, p], "#FFB357", 12, { a: 0.35, glow: 12 }); line(g, [q, p], "#FFF3D2", 3, { a: 0.8 }); light(g, p[0], p[1], 40, "255,210,140", 0.8); }
    burst(e, at0(BIG.x, BIG.y + 20), t - HIT, BIG.r, 4);
    if (t < off - 0.12 || t > 3.5) stick(e, 0.25, -0.9); else thumb(e.o, 195, 742, t < off + 0.02 ? 1 : 0);
  },
};

// --------------------------------------------------------------------- B: the jet
const Bx = {
  from: 13, secs: 6, at: [0.4, 1.15, 1.62, 2.2, 3.4, 5.2], score: (t: number) => (t < 1.5 ? 81 : t < 3 ? 81 : Math.round(lerp(81, 112, seg(t, 3, 5.4)))),
  draw: (e: Env) => {
    const t = e.t, go = 1.4, far = 2.15, big = { x: 30, y: -150, r: 84 };
    // Drift in close, flick away: the jet fires out of the back of the hole, into the world.
    const x = lerp(0, 0, t), y0 = lerp(140, 26, smooth(seg(t, 0, 1.3))), y = y0 + 150 * outCubic(seg(t, go, far)) - 0 , back = smooth(seg(t, 2.7, 5.4));
    const loop: P = [lerp(x, 28, back) + Math.sin(back * Math.PI) * 58, lerp(y, -150, back)], h = { x: loop[0], y: loop[1], r: 30 };
    const jet = clamp((t - go) / 0.08) * (1 - seg(t, 1.95, 2.25));
    const cut = seg(t, go + 0.08, 2.0), spent = 7 * seg(t, go, 2.0), dustN = 46;
    const ws: W[] = [{ k: 1, x: -130, y: 90, r: 9, hue: 1 }, { k: 2, x: 142, y: 150, r: 14, hue: 5 }, { k: 1, x: -140, y: -330, r: 10, hue: 2 }];
    let ate = 0;
    const rBig = lerp(big.r, 47, smooth(cut));
    if (t < 4.75) ws.push({ k: 3, x: big.x, y: big.y, r: rBig * (1 - inQuad(seg(t, 4.45, 4.75)) * 0.6), hue: 1 }); else ate += 10;
    for (let i = 0; i < dustN; i++) { const b = go + 0.1 + 0.5 * (i / dustN); if (t < b) continue; const side = i % 2 ? 1 : -1, k = outCubic(clamp((t - b) / 1.2)), px = big.x + (rnd(i) - 0.5) * 70 + side * k * (26 + 90 * rnd(i + 50)), py = big.y + 40 - 190 * rnd(i * 3 + 9) + k * (90 + 190 * rnd(i * 5)); const near = Math.hypot(px - h.x, py - h.y) < 82 || t > 3.1 + (i / dustN) * 1.6, w = inQuad(seg(t, 3.0 + (i / dustN) * 1.7, 3.35 + (i / dustN) * 1.7)); void near; if (w >= 1) { ate += 0.32; continue; } ws.push({ k: i % 6 === 0 ? 1 : 0, x: lerp(px, h.x, w), y: lerp(py, h.y, w), r: i % 6 === 0 ? 6.5 : 2.6 + 2.2 * rnd(i + 70), hue: i }); }
    const at = space(e, { ...h, r: h.r - spent + ate }, ws, { skims: 3, ate: 16 }), g = e.w, m = at(big.x, big.y);
    if (jet > 0) {
      const top = m[1] - 260, w = 1 + 0.12 * Math.sin(t * 70), G = (a: number, c: string) => { const q = g.createLinearGradient(0, C[1], 0, top); q.addColorStop(0, c); q.addColorStop(1, "rgba(255,120,40,0)"); within(g, () => { g.globalCompositeOperation = "lighter"; g.globalAlpha = jet; path0(g, [[C[0] - a * 0.35, C[1]], [m[0] - a * w, top], [m[0] + a * w, top], [C[0] + a * 0.35, C[1]]]); g.fillStyle = q; g.fill(); }); };
      G(46, "rgba(255,120,40,0.4)"); G(24, "rgba(255,190,90,0.75)"); G(10, "rgba(255,252,235,1)");
      light(g, C[0], C[1], 90, "255,220,150", 0.8 * jet); light(g, m[0], m[1] + rBig * 0.7, 110, "255,230,170", 0.9 * jet); sparks(g, m[0], m[1] + rBig * 0.6, (t * 2.1) % 0.55, { n: 34, speed: 240, life: 0.55, size: 4, seed: Math.floor(t * 9), dir: 1.57, spread: 3.4 });
    }
    if (t < go - 0.05) stick(e, 0.1, -0.6); else if (t < 1.9) { const k = seg(t, go - 0.05, go + 0.15); thumb(e.o, 195, 690 + 86 * k, 1, { trail: [[195, 690], [195, 690 + 86 * k]] }); } else if (t > 2.6) stick(e, back < 0.5 ? 0.7 : -0.5, -0.7);
  },
};
const path0 = (g: CanvasRenderingContext2D, p: P[]) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); };

// --------------------------------------------------------------------- C: thread the pair
const T0 = 2.35;
const Cx = {
  from: 13, secs: 5.6, at: [0.5, 1.5, 2.35, 3.0, 3.62, 5.0], score: (t: number) => (t < 2 ? 44 : t < 3.4 ? Math.round(lerp(44, 60, seg(t, 2, 2.8))) : Math.round(lerp(66, 96, seg(t, 3.6, 5.2)))),
  draw: (e: Env) => {
    const t = e.t, h = { x: 0, y: lerp(250, -330, smooth(seg(t, 0.2, 4.28))) + lerp(0, 270, smooth(seg(t, 4.0, 5.3))), r: 22 }, mid: P = [0, -64];
    // Two worlds circling each other. The gap is widest when they are side by side.
    const a = (t - T0) * 0.95, sep = lerp(86, 58, seg(t, T0, 3.5)), hit = 3.5;
    const p: P = [mid[0] - Math.cos(a) * sep, mid[1] - Math.sin(a) * sep], q: P = [mid[0] + Math.cos(a) * sep, mid[1] + Math.sin(a) * sep], thin = 15 * seg(t, 2.0, 2.8);
    const ws: W[] = []; let ate = seg(t, 2.0, 2.9) * 6;
    if (t < hit) ws.push({ k: 3, ...{ x: p[0], y: p[1] }, r: 56 - thin, hue: 1 }, { k: 4, ...{ x: q[0], y: q[1] }, r: 54 - thin, hue: 1 });
    else for (let i = 0; i < 26; i++) { const u = rnd(i * 5) * 6.28, d = (30 + 120 * rnd(i + 8)) * outCubic(clamp((t - hit) / 1)), near = 4.2 + (i / 26) * 1.0, k = inQuad(seg(t, near, near + 0.35)); if (k >= 1) { ate += 0.65; continue; } ws.push({ k: i % 4 === 0 ? 2 : i % 4 === 1 ? 1 : 0, x: lerp(mid[0] + Math.cos(u) * d, h.x, k), y: lerp(mid[1] + Math.sin(u) * d, h.y, k), r: i % 4 === 0 ? 11 + 5 * rnd(i) : i % 4 === 1 ? 7.5 : 3.4, hue: i }); }
    ws.push({ k: 1, x: -150, y: 170, r: 10, hue: 4 }, { k: 2, x: 150, y: -350, r: 15, hue: 2 }, { k: 1, x: 130, y: 260, r: 8, hue: 0 });
    const on = t > 1.95 && t < 2.85, at = space(e, { ...h, r: h.r + ate }, ws, { skim: on ? 0 : undefined, full: on, skims: t < 2.6 ? 1 : 3, ate: 9 }), g = e.w;
    if (on) for (const [w, col, n] of [[q, "120,215,255", 1], [p, "255,190,120", 2]] as const) { const m = at(w[0], w[1]), d = Math.hypot(m[0] - C[0], m[1] - C[1]) || 1, r = 41; const from: P = [m[0] + ((C[0] - m[0]) / d) * r, m[1] + ((C[1] - m[1]) / d) * r]; for (let i = 0; i < 22; i++) { const k = (t * 1.6 + i / 22) % 1, bend = Math.sin(k * 3.1) * (n === 1 ? -26 : 26); const x = lerp(from[0], C[0], k), y = lerp(from[1] + (rnd(i) - 0.5) * 44 * (1 - k), C[1], k) + bend; light(g, x, y, 13 * (1 - 0.5 * k), col, 0.9); } light(g, from[0], from[1], 58, col, 0.8); }
    if (on) { light(g, C[0], C[1], 120, "255,226,160", 0.45); }
    burst(e, at(mid[0], mid[1]), t - hit, 58, 8);
    stick(e, 0, t < 3.75 ? -0.95 : 0.9);
  },
};
export default { a: A, b: Bx, c: Cx } satisfies Scene;

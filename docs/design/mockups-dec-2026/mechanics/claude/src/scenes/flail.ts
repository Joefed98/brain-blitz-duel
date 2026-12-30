import { type Env, type P, type Scene, boom, clamp, disc, inQuad, lerp, light, line, outBack, outCubic, ring, rnd, seg, smooth, sparks, thumb, within } from "../kit";
import { FLAIL_CELLS, FLAIL_SPRITE_SCALE } from "../../../../../../../src/lib/arcade/flailArt.data";
import { spaceImage } from "../../../../../../../src/lib/arcade/spaceArt.renderer";
import { flailFit } from "../../../../../../../src/lib/arcade/flail.renderer";
type C = CanvasRenderingContext2D;
const DRONE = 1, ARMOUR = 2, CHARGER = 3, TAU = Math.PI * 2;
interface Foe { kind: number; at: P; to?: P; out?: number; seed?: number }
function sprite(c: C, name: string, x: number, y: number, heading: number, scale = 1) {
  const image = spaceImage("flail", "kit") as CanvasImageSource | null, cell = (FLAIL_CELLS as any)[name]; if (!image || !cell) return;
  const covers = name === "armour" ? TAU / 6 : TAU, turn = (((heading + Math.PI / 2) % covers) + covers) % covers, f = cell.frames === 1 ? 0 : Math.round((turn / covers) * cell.frames) % cell.frames, d = (cell.size / FLAIL_SPRITE_SCALE) * scale;
  c.drawImage(image, cell.x + (f % cell.per) * cell.size, cell.y + Math.floor(f / cell.per) * cell.size, cell.size, cell.size, x - d / 2, y - d / 2, d, d);
}
/** The real arena and raiders; the ship, chain and ball are set out here with the game's own sprites. */
function arena(e: Env, foes: readonly Foe[], killed: number, combo = 0) {
  const s = e.s, t = e.t; s.tick = 1500 + Math.round(t * 60); s.events = []; s.trail = []; s.sx = s.bx = -400 * 256; s.sy = s.by = -400 * 256; s.svx = s.svy = 0; s.speed = 0; s.spin = 0; s.wind = 0; s.combo = 0; s.killed = killed; s.bigs = 2 + (combo >= 4 ? 1 : 0); s.shields = 3; s.inv = 0; s.come = 99;
  s.enemies = foes.flatMap((f, i) => { if (f.out !== undefined && t >= f.out) return []; const to = f.to ?? [195, 400], k = t * 0.09, x = lerp(f.at[0], to[0], k), y = lerp(f.at[1], to[1], k), d = Math.hypot(to[0] - x, to[1] - y) || 1; return [{ id: i + 1, kind: f.kind, x: x * 256, y: y * 256, vx: ((to[0] - x) / d) * 300, vy: ((to[1] - y) / d) * 300, hp: 1, hit: 0, clock: 0, fx: 0, fy: 256, down: 0, pair: 0 }]; });
  const w = e.size.width / 390; void w; e.base(s);
  const g = e.w, fit = flailFit(e.size.width, e.size.height); g.transform(fit.k, 0, 0, fit.k, fit.ox, fit.oy);
  return g;
}
const where = (f: Foe, t: number): P => { const to = f.to ?? [195, 400], k = t * 0.09; return [lerp(f.at[0], to[0], k), lerp(f.at[1], to[1], k)]; };
function chain(c: C, a: P, b: P, hot = 0) { const n = 15, d = Math.hypot(b[0] - a[0], b[1] - a[1]), slack = Math.max(0, 96 - d) * 0.42, mx = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / Math.max(1, d)) * slack, my = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / Math.max(1, d)) * slack, at = (p: number): P => [(1 - p) ** 2 * a[0] + 2 * p * (1 - p) * mx + p * p * b[0], (1 - p) ** 2 * a[1] + 2 * p * (1 - p) * my + p * p * b[1]]; for (const pass of [0, 1]) for (let i = 0; i < n; i++) { const p = at((i + 0.1) / n), q = at((i + 1.05) / n); within(c, () => { c.strokeStyle = pass ? (hot > 0.5 ? "#FFE2B0" : "#D8CFCB") : "#120809"; c.lineWidth = pass ? 1.3 : 3; c.beginPath(); c.ellipse((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.max(1.4, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.56), i % 2 ? 0.7 : 2.1, Math.atan2(q[1] - p[1], q[0] - p[0]), 0, TAU); c.stroke(); }); } }
const ship = (c: C, p: P, a: number, v = 0.7) => { light(c, p[0], p[1], 46, "30,150,255", 0.55); line(c, [p, [p[0] - Math.cos(a) * 34 * v, p[1] - Math.sin(a) * 34 * v]], "#4FC3FF", 5, { a: 0.45, glow: 8 }); sprite(c, "ship", p[0], p[1], a); };
/** The fire the ball leaves behind it. */
function blaze(c: C, at: (t: number) => P, t: number, wide = 17, len = 0.3, from = -9) { const n = 30; within(c, () => { c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (let i = n; i > 0; i--) { const q = t - (i / n) * len; if (q < from) continue; const a = at(q), b = at(Math.min(t, q + len / n)), k = 1 - i / n; for (const [w, col] of [[2, `rgba(232,60,16,${0.34 * k})`], [1.2, `rgba(255,150,40,${0.45 * k})`], [0.5, `rgba(255,240,190,${0.6 * k * k})`]] as const) { c.strokeStyle = col; c.lineWidth = wide * w * (0.25 + 0.75 * k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } } }); }
const ball = (c: C, p: P, a: number, hot: boolean, scale = 1) => { light(c, p[0], p[1], 54 * scale, "255,120,30", hot ? 0.8 : 0.12); sprite(c, hot ? "hot" : "ball", p[0], p[1], a, scale); };
const wrecks = (c: C, foes: readonly Foe[], t: number) => foes.forEach((f, i) => { if (f.out !== undefined && t >= f.out) { const p = where(f, f.out); boom(c, p[0], p[1], t - f.out, f.kind === DRONE ? 34 : 46, i * 7 + 3); } });
const drag = (e: Env, p: P, down = 1, a = 1) => thumb(e.o, p[0] + 2, Math.min(812, p[1] + 52 + 23 + 66), down, { a });

// ------------------------------------------------------------------------- A: let go
const OFF = 1.32, CALL = 2.75, HOME = 3.42, DIRA = -1.12;
const FA: Foe[] = [{ kind: DRONE, at: [208, 330], to: [208, 331], out: 1.55 }, { kind: DRONE, at: [246, 250], to: [246, 251], out: 1.7 }, { kind: ARMOUR, at: [288, 168], to: [288, 169], out: 1.88 }, { kind: DRONE, at: [286, 236], to: [262, 330], out: 2.97 }, { kind: DRONE, at: [226, 206], to: [240, 330], out: 3.1 }, { kind: CHARGER, at: [60, 90], to: [150, 600], out: 3.2 }, { kind: DRONE, at: [356, 620], to: [240, 560] }];
const A = {
  from: 13, secs: 4.8, at: [0.55, 1.3, 1.75, 2.45, 3.0, 3.6], score: (t: number) => 61 + FA.filter((f) => f.out !== undefined && t >= f.out).length * 4 + (t > 3.2 ? 6 : 0),
  draw: (e: Env) => {
    const t = e.t, sh = (q: number): P => [lerp(150, 168, smooth(seg(q, 0, 1.3))) - 66 * smooth(seg(q, 1.4, 2.8)), lerp(520, 470, smooth(seg(q, 0, 1.3))) + 50 * smooth(seg(q, 1.4, 2.8))];
    const ang = (q: number) => DIRA - Math.PI / 2 - (OFF - q) * lerp(5.2, 8.5, seg(q, 0, OFF)), rel = ((): P => { const s = sh(OFF); return [s[0] + Math.cos(DIRA - Math.PI / 2) * 96, s[1] + Math.sin(DIRA - Math.PI / 2) * 96]; })(), far: P = [rel[0] + Math.cos(DIRA) * 462, rel[1] + Math.sin(DIRA) * 462];
    const at = (q: number): P => { if (q < OFF) { const s = sh(q), a = ang(q); return [s[0] + Math.cos(a) * 96, s[1] + Math.sin(a) * 96]; } if (q < CALL) { const k = outCubic(seg(q, OFF, 2.2)); return [lerp(rel[0], far[0], k), lerp(rel[1], far[1], k)]; } const s = sh(q), k = inQuad(seg(q, CALL, HOME)); if (k < 1) return [lerp(far[0], s[0] + 80, k), lerp(far[1], s[1] - 40, k)]; const a = -0.46 + (q - HOME) * 7; return [s[0] + Math.cos(a) * 92, s[1] + Math.sin(a) * 92]; };
    const g = arena(e, FA, 26 + FA.filter((f) => f.out !== undefined && t >= f.out).length), s = sh(t), b = at(t), held = t < OFF || t > HOME, quick = t < 2.0 || t > CALL + 0.12;
    if (quick) blaze(g, at, t, 17, 0.3, t > CALL && t < 3.6 ? CALL : -9);
    if (held) chain(g, s, b, 1); else { const a = Math.atan2(b[1] - s[1], b[0] - s[0]) + Math.sin(t * 9) * 0.2; for (let i = 1; i < 5; i++) disc(g, s[0] + Math.cos(a) * i * 6, s[1] + Math.sin(a) * i * 6 + i, 1.8, "#000", { ring: "#D8CFCB", w: 1.2 }); }
    if (t > CALL && t < HOME) line(g, [s, b], "#7FD8FF", 1.6, { a: 0.5, dash: [3, 7], off: t * 90 });
    ball(g, b, Math.atan2(b[1] - s[1], b[0] - s[0]), quick); ship(g, s, t < 1.4 ? -1.2 : t < 2.8 ? 2.4 : -0.8);
    wrecks(g, FA, t); if (t > HOME) { ring(g, b[0], b[1], t - HOME, { r: 60, colour: "#BFEFFF" }); }
    if (t < OFF) drag(e, s); else if (t < OFF + 0.35) drag(e, sh(OFF), 0, 1 - (t - OFF) / 0.35); else if (t > CALL - 0.05) drag(e, s);
  },
};

// ------------------------------------------------------------------------- B: the lasso
const W0 = 0.55, W1 = 1.75, SW = 3.3;
const FB: Foe[] = [{ kind: DRONE, at: [92, 236], to: [120, 300], out: 3.02 }, { kind: DRONE, at: [130, 196], to: [150, 300], out: 3.1 }, { kind: DRONE, at: [176, 168], to: [180, 300], out: 3.18 }, { kind: DRONE, at: [226, 164], to: [220, 300], out: 3.26 }, { kind: CHARGER, at: [282, 196], to: [250, 300], out: SW + 0.02 }];
const Bx = {
  from: 13, secs: 4.9, at: [0.4, 1.2, 1.8, 2.72, 3.12, 3.42], score: (t: number) => 74 + FB.filter((f) => t >= f.out!).length * 5 + (t > SW ? 9 : 0),
  draw: (e: Env) => {
    const t = e.t, big: P = [205, 330];
    // Fly round it: the chain takes a turn, then another, and the ball bites on its own links.
    const turn = smooth(seg(t, W0, W1)) * TAU * 1.5, a0 = 1.9, r = lerp(98, 74, seg(t, W0, W1));
    const sh = (q: number): P => { if (q < W1) { const u = smooth(seg(q, W0, W1)) * TAU * 1.5, rr = lerp(98, 74, seg(q, W0, W1)), k = smooth(seg(q, 0, W0)); const p: P = [big[0] + Math.cos(a0 - u) * rr, big[1] + Math.sin(a0 - u) * rr]; return [lerp(110, p[0], k), lerp(560, p[1], k)]; } const k = smooth(seg(q, W1, 2.5)); const p: P = [big[0] + Math.cos(a0 - TAU * 1.5) * 74, big[1] + Math.sin(a0 - TAU * 1.5) * 74]; return [lerp(p[0], 198, k), lerp(p[1], 318, k)]; };
    const load = (q: number): P => { const s = sh(q), a = q < 2.2 ? Math.atan2(big[1] - s[1], big[0] - s[0]) : 1.3 + inQuad(seg(q, 2.2, SW)) * 4.25, u = smooth(seg(q, W1, 2.3)); const p: P = [s[0] + Math.cos(a) * 104, s[1] + Math.sin(a) * 104]; return q < W1 ? big : [lerp(big[0], p[0], u), lerp(big[1], p[1], u)]; };
    const g = arena(e, FB, 31 + FB.filter((f) => t >= f.out!).length), s = sh(t), l = load(t), gone = t >= SW, tied = t > W1;
    if (!gone) {
      if (t > 2.45) blaze(g, load, t, 34, 0.34);
      within(g, () => { light(g, l[0], l[1], 74, tied ? "255,130,50" : "255,150,170", 0.5); sprite(g, "armour", l[0], l[1], tied ? t * 5 : t * 0.5, 1.75); });
      const wraps = Math.max(0, turn / TAU);
      if (t < W1) { const ba = a0 - turn - 0.2, tail: P = [big[0] + Math.cos(a0 + 0.4) * 44, big[1] + Math.sin(a0 + 0.4) * 44], bp: P = t < W0 ? [s[0] + 60, s[1] + 74] : [lerp(s[0] + 60, tail[0], smooth(seg(t, W0, W0 + 0.35))), lerp(s[1] + 74, tail[1], smooth(seg(t, W0, W0 + 0.35)))]; coil(g, big, a0 + 0.3, ba, wraps); const tan: P = t < W0 ? bp : [big[0] + Math.cos(ba + 0.5) * 36, big[1] + Math.sin(ba + 0.5) * 36]; chain(g, s, tan, 0); ball(g, bp, 1, false); }
      else { coil(g, l, 0, -TAU * 1.5, 1.5); const d = Math.hypot(l[0] - s[0], l[1] - s[1]) || 1; chain(g, s, [l[0] - ((l[0] - s[0]) / d) * 34, l[1] - ((l[1] - s[1]) / d) * 34], 1); ball(g, [l[0] + 24, l[1] + 22], 1, t > 2.45, 0.9); }
    } else { const p = load(SW); boom(g, p[0], p[1], t - SW, 92, 5); ring(g, p[0], p[1], t - SW, { r: 190, life: 0.6, w: 9 }); const b: P = [s[0] + Math.cos(5.6 + (t - SW) * 5) * 92, s[1] + Math.sin(5.6 + (t - SW) * 5) * 92]; chain(g, s, b, 1); ball(g, b, 0, true); }
    if (Math.abs(t - W1) < 0.3 && t > W1) ring(g, big[0], big[1], t - W1, { r: 80, life: 0.3, colour: "#FFE2B0" });
    const pr = sh(t - 0.03); ship(g, s, t > 2.5 ? -2.2 : Math.atan2(s[1] - pr[1], s[0] - pr[0]));
    wrecks(g, FB, t); drag(e, s);
    void r;
  },
};
/** Links laid round something. */
function coil(c: C, at: P, a0: number, a1: number, turns: number) { const n = Math.max(1, Math.round(turns * 22)); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), r = 34 + (i / Math.max(1, n)) * 6, x = at[0] + Math.cos(a) * r, y = at[1] + Math.sin(a) * r; for (const pass of [0, 1]) within(c, () => { c.strokeStyle = pass ? "#F0DFC8" : "#120809"; c.lineWidth = pass ? 1.4 : 3.4; c.beginPath(); c.ellipse(x, y, 5, i % 2 ? 0.8 : 2.3, a + 1.57, 0, TAU); c.stroke(); }); } }

// ------------------------------------------------------------------------- C: grow and shed
const SH = 3.05, EATS = [0.62, 1.0, 1.4, 1.85];
const RINGF: Foe[] = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + 0.35, r = 176 + 20 * rnd(i); return { kind: i === 3 ? ARMOUR : DRONE, at: [195 + Math.cos(a) * (r + 120), 400 + Math.sin(a) * (r + 120)] as P, to: [195, 400] as P, out: SH + 0.17 + 0.1 * rnd(i + 5) }; });
const Cx = {
  from: 13, secs: 4.8, at: [0.35, 1.05, 1.95, 2.9, 3.14, 3.4], score: (t: number) => 48 + EATS.filter((q) => t >= q).length * 4 + RINGF.filter((f) => t >= f.out!).length * 5,
  draw: (e: Env) => {
    const t = e.t, sh = (q: number): P => [195 + 26 * Math.sin(q * 2.2) * (1 - smooth(seg(q, 2.2, 3))), 410 + 18 * Math.cos(q * 2.2) * (1 - smooth(seg(q, 2.2, 3)))];
    const spin = (q: number) => (q < SH ? -2.6 + q * 4.1 : -2.6 + SH * 4.1 - (q - SH) * 6.5), at = (q: number): P => { const s = sh(q), a = spin(q); return [s[0] + Math.cos(a) * 96, s[1] + Math.sin(a) * 96]; };
    const meals = EATS.map((q, i) => ({ q, p: at(q), i })), n = meals.filter((m) => t >= m.q).length, shed = t >= SH;
    const foes = [...meals.map((m) => ({ kind: DRONE, at: m.p, to: m.p, out: m.q })), ...RINGF];
    const g = arena(e, foes, 18 + n + RINGF.filter((f) => t >= f.out!).length), s = sh(t), b = at(t), size = shed ? 1 : 1 + 0.17 * n;
    blaze(g, at, t, 15 + 5 * (shed ? 0 : n), 0.3); chain(g, s, b, 1);
    if (!shed) for (let i = 0; i < n * 3; i++) { const born = EATS[Math.floor(i / 3)]!, k = outBack(clamp((t - born) / 0.22)), a = i * 2.4 + spin(t) * 0.6, d = (15 + 4.2 * n * rnd(i + 2)) * k; within(g, () => { g.translate(b[0] + Math.cos(a) * d, b[1] + Math.sin(a) * d); g.rotate(a * 1.7); sprite(g, "drone", 0, 0, 0, 0.62 + 0.2 * rnd(i)); }); }
    ball(g, b, spin(t), true, size);
    if (!shed) for (let i = 0; i < n * 2; i++) { const a = i * 2.9 + 1 + spin(t) * 0.6, d = 9 + 3 * n; within(g, () => { g.translate(b[0] + Math.cos(a) * d, b[1] + Math.sin(a) * d); g.rotate(a); sprite(g, "drone", 0, 0, 0, 0.5); }); }
    if (shed) { const p = at(SH), q = t - SH; light(g, p[0], p[1], 220, "255,220,150", 0.9 * (1 - clamp(q / 0.3))); ring(g, p[0], p[1], q, { r: 210, life: 0.45, w: 8 }); RINGF.forEach((f, i) => { const to = where(f, f.out!), u = q / (f.out! - SH); if (u < 1.0) { const x = lerp(p[0], to[0], u), y = lerp(p[1], to[1], u), v = lerp(p[0], to[0], Math.max(0, u - 0.45)), w = lerp(p[1], to[1], Math.max(0, u - 0.45)); line(g, [[v, w], [x, y]], "#FFB347", 8, { a: 0.6, glow: 14 }); line(g, [[v, w], [x, y]], "#FFF3D0", 2.6); within(g, () => { g.translate(x, y); g.rotate(q * 30 + i); sprite(g, "drone", 0, 0, 0, 0.75); }); } }); for (let i = 0; i < 12; i++) { const a = i * 0.52, d = 330 * outCubic(clamp(q / 0.7)); sparks(g, p[0] + Math.cos(a) * d * 0.4, p[1] + Math.sin(a) * d * 0.4, q, { n: 3, speed: 200, life: 0.5, size: 3, seed: i }); } }
    ship(g, s, shed ? 2.4 : -0.7); wrecks(g, foes, t); drag(e, [s[0] + (shed ? -44 * outCubic(seg(t, SH, SH + 0.15)) : 0), s[1]]);
  },
};
export default { a: A, b: Bx, c: Cx } satisfies Scene;

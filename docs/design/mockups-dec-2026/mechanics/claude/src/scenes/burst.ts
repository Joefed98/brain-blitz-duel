import { type Env, type P, type Scene, clamp, disc, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within, bolt } from "../kit";
import { burstCeilingOf, burstRadius } from "../../../../../../../src/lib/arcade/burst";
import { verticalCamera } from "../../../../../../../src/lib/arcade/retroOrbit.renderer";
interface Atom { id: number; size: number; p: P; unstable?: 1 }
const FLOOR = 748, RGB = ["169,108,255", "74,156,255", "82,224,112", "255,188,56"], HEX = ["#B98CFF", "#6CB4FF", "#7CF094", "#FFD070"];
/** Atoms are given where they are on the screen; the game's own camera is turned round to find where that is in its world. */
function chamber(e: Env, atoms: Atom[], o: { x: number; beam?: number | null; hits?: number; pop?: { x: number; y: number; at: number }; fuse?: { x: number; y: number; at: number } }) {
  const s = e.s; s.ended = 0; s.lives = 3; s.invuln = 0; s.wave = 3; s.miss = null; s.shield = 0; s.x = Math.round(o.x * 256); s.targetX = s.x; s.nextWaveAt = 0; const tick = (t: number) => 1500 + Math.round(t * 60); s.tick = tick(e.t);
  const raw = verticalCamera(burstCeilingOf(s), 550, 42, FLOOR - 100, []), inv = (y: number) => { let a = -200, b = 900; for (let i = 0; i < 32; i++) { const m = (a + b) / 2; if (raw(m) < y) a = m; else b = m; } return (a + b) / 2; };
  s.balls = atoms.map((a) => ({ id: a.id, size: a.size, bounce: 0, x: Math.round(a.p[0] * 256), y: Math.round(inv(a.p[1]) * 256), vx: 0, vy: 0, unstable: a.unstable ?? 0 })); s.shots = o.beam != null ? [{ x: s.x, top: Math.round(inv(o.beam) * 256) }] : [];
  s.hits = o.hits ?? 0; if (o.pop) { s.popX = Math.round(o.pop.x * 256); s.popY = Math.round(inv(o.pop.y) * 256); s.popTick = tick(o.pop.at); } s.fu = { ...s.fu, fuseAt: o.fuse && e.t >= o.fuse.at ? tick(o.fuse.at) : -999, fuseX: Math.round((o.fuse?.x ?? 0) * 256), fuseY: Math.round(inv(o.fuse?.y ?? 0) * 256) }; e.base(s); return e.w;
}
void burstRadius;
/** A bounce: up from the floor to `top`, over `beat` seconds, passing `x` at `at` with the top of its arc at `at`. */
const arc = (t: number, x: number, vx: number, top: number, at: number, beat: number, r: number): P => { let q = ((t - at) / beat + 0.5) % 1; if (q < 0) q += 1; const u = q * 2 - 1, foot = 640 - r; let X = x + vx * (t - at); const lo = r + 4, hi = 386 - r, span = hi - lo; X = (((X - lo) % (2 * span)) + 2 * span) % (2 * span); X = lo + (X > span ? 2 * span - X : X); return [X, lerp(top, foot, u * u)]; };
const fling = (p: P, t: number, at: number, vx: number, vy: number, r: number, g = 520): P => { const q = t - at, foot = 640 - r; let y = p[1] + vy * q + 0.5 * g * q * q, x = p[0] + vx * q; const lo = r + 4, hi = 386 - r; if (x > hi) x = 2 * hi - x; if (x < lo) x = 2 * lo - x; if (y > foot) { const v0 = Math.sqrt(vy * vy + 2 * g * (foot - p[1])), t0 = (v0 - vy) / g, q2 = q - t0; y = Math.min(foot, foot - 0.92 * v0 * q2 + 0.5 * g * q2 * q2); } return [x, y]; };
const star = (e: Env, p: P, age: number, size: number) => { if (age < 0 || age > 0.6) return; light(e.w, p[0], p[1], 70, RGB[size]!, 0.9 * (1 - clamp(age / 0.4))); ring(e.w, p[0], p[1], age, { r: 58, colour: "#CFFFFF" }); sparks(e.w, p[0], p[1], age, { n: 14, speed: 220, life: 0.45, size: 3.6, colours: ["#fff", HEX[size]!], seed: size + p[0], square: true } as any); };
const fire = (e: Env, t: number, at: number, x = 262) => { if (t > at - 0.12 && t < at + 0.2) thumb(e.o, x, 610, 1, { a: 1 - seg(t, at + 0.05, at + 0.2) }); };

// ------------------------------------------------------------------------- A: chain reaction
const LY = 318, HITA = 1.35, FA = HITA - 0.3, SPEED = 560, ax = [96, 186, 262, 338], when = ax.map((x) => HITA + (x - ax[0]!) / SPEED), beat = [1.7, 1.42, 1.56, 1.84], vx = [22, -18, 26, -14];
const A = {
  from: 4, msLeft: 61000, secs: 3.6, at: [0.45, 1.24, 1.42, 1.6, 1.82, 2.5], walk: true, score: (t: number) => 62 + when.filter((w) => t >= w).length * 8,
  draw: (e: Env) => {
    const t = e.t, atoms: Atom[] = []; ax.forEach((x, i) => { const w = when[i]!; if (t < w) atoms.push({ id: i + 1, size: 1, p: arc(t, x, vx[i]!, LY, w, beat[i]!, 24) }); else for (const s of [-1, 1]) atoms.push({ id: 10 + i * 2 + (s > 0 ? 1 : 0), size: 2, p: fling([x + s * 8, LY], t, w, s * (72 + 9 * i), -110 - 24 * i, 15) }); });
    const w = chamber(e, atoms, { x: ax[0]! + (t < 0.7 ? lerp(60, 0, smooth(seg(t, 0.1, 0.7))) : 0), beam: t > FA && t < HITA ? lerp(700, LY + 20, seg(t, FA, HITA)) : null, hits: t >= HITA ? 1 : 0, pop: { x: ax[0]!, y: LY, at: HITA } });
    if (t >= HITA) { const nx = ax[0]! + (t - HITA) * SPEED, end = ax[3]!; if (nx < 400) { const x0 = Math.max(ax[0]!, nx - 90), xe = Math.min(nx, 400); line(w, [[x0, LY], [xe, LY]], "#EFFFFF", 4, { glow: 18 }); disc(w, xe, LY, 7, "#fff", { glow: 22 }); light(w, xe, LY, 44, "180,255,255", 0.9); } const lx = ax[0]! - (t - HITA) * SPEED; if (lx > -80) { line(w, [[Math.max(0, lx), LY], [Math.min(ax[0]!, lx + 90), LY]], "#EFFFFF", 4, { glow: 18 }); disc(w, lx, LY, 7, "#fff", { glow: 22 }); } const a = 1 - seg(t, HITA + 0.25, HITA + 0.75); if (a > 0) line(w, [[0, LY], [Math.min(390, nx), LY]], "#8CF6FF", 1.6, { a: 0.5 * a }); void end; }
    ax.forEach((x, i) => i && star(e, [x, LY], t - when[i]!, 1)); fire(e, t, FA);
  },
};

// ------------------------------------------------------------------------- B: leave it standing
const WX = 204, FB = 0.55, UPB = 0.85, off = 1.42, FUSE = 2.72, FP_: P = [306, 372];
const bA = (t: number): P => { const x0 = WX + 35 + 13; const x = t < off ? x0 + (off - t) * 92 : lerp(x0, FP_[0] - 31, seg(t, off, FUSE)); const q = (t - off) / 1.3; return [x, t < off ? 430 - 300 * (off - t) * (off - t) * 0.9 + (off - t) * 40 : lerp(430, 640 - 35, clamp(q * 2.2) ** 2) - (q > 0.4545 ? 232 * (1 - (1 - (q - 0.4545) / 0.545) ** 2) : 0)]; };
const bB = (t: number): P => { const k = seg(t, 0, FUSE); return [351 - 30 * Math.abs(Math.sin(k * 2.6)) + lerp(0, FP_[0] + 31 - 351 + 30 * Math.abs(Math.sin(2.6)), k), FP_[1] - 230 * Math.abs(Math.sin((FUSE - t) * 1.22))]; };
const B = {
  from: 4, msLeft: 61000, secs: 3.8, at: [0.35, 0.95, 1.44, 2.2, 2.74, 3.2], walk: true, score: (t: number) => (t >= FUSE ? 96 : 74),
  draw: (e: Env) => {
    const t = e.t, atoms: Atom[] = [{ id: 7, size: 2, p: arc(t, 62, 30, 360, 0.6, 1.3, 15) }, { id: 8, size: 2, p: arc(t, 120, -34, 330, 1.2, 1.5, 15) }]; if (t < FUSE) atoms.push({ id: 1, size: 0, p: bA(t), unstable: 1 }, { id: 2, size: 0, p: bB(t), unstable: 1 });
    const x = t < 0.45 ? lerp(160, WX, smooth(seg(t, 0, 0.42))) : t < 1.3 ? WX : lerp(WX, 118, smooth(seg(t, 1.3, 2.1))), w = chamber(e, atoms, { x, beam: t > FB && t < UPB ? lerp(700, 44, seg(t, FB, UPB)) : null, fuse: { x: FP_[0], y: FP_[1], at: FUSE } });
    if (t >= UPB) { const wob = t - off, a = 1 - 0.25 * Math.max(0, Math.sin(t * 14)) * (t > 3 ? 1 : 0); within(w, () => { w.globalAlpha = a; for (const [h, c] of [[15, "rgba(30,170,210,.18)"], [9, "rgba(40,200,230,.36)"], [5, "#4CEBFF"], [2, "#fff"]] as const) { w.beginPath(); for (let i = 0; i <= 24; i++) { const y = lerp(44, FLOOR, i / 24), bend = wob > 0 && wob < 0.5 ? -12 * Math.exp(-(((y - 430) / 90) ** 2)) * Math.cos(wob * 26) * (1 - wob / 0.5) : 0; w.lineTo(WX + bend, y); } w.strokeStyle = c; w.lineWidth = h * 2; w.stroke(); } }); light(w, WX, 46, 40, "120,240,255", 0.8); light(w, WX, FLOOR, 50, "120,240,255", 0.8); ring(w, WX, 46, t - UPB, { r: 60, colour: "#8CF6FF" }); }
    if (t >= off) { const p: P = [WX + 10, 430]; ring(w, p[0], p[1], t - off, { r: 50, colour: "#D9C2FF" }); sparks(w, p[0], p[1], t - off, { n: 14, speed: 200, life: 0.4, size: 3.4, dir: 0, spread: 2, colours: ["#fff", "#8CF6FF"], seed: 2, square: true } as any); }
    if (t >= FUSE) { light(w, FP_[0], FP_[1], 240, "255,236,170", 0.95 * (1 - clamp((t - FUSE) / 0.55))); sparks(w, FP_[0], FP_[1], t - FUSE, { n: 46, speed: 380, life: 0.8, size: 5, colours: ["#fff", "#FFD84A", "#B98CFF"], seed: 6, square: true } as any); ring(w, FP_[0], FP_[1], t - FUSE, { r: 170, colour: "#FFF2B0", w: 6 }); } fire(e, t, FB); void bolt; void outCubic;
  },
};

// ------------------------------------------------------------------------- C: at the top
const L: P = [112, 420], T: P = [278, 236], C1 = 0.7, C2 = 1.95;
const C = {
  from: 4, msLeft: 61000, secs: 4.0, at: [0.5, 0.82, 1.12, 1.9, 2.3, 3.1], walk: true, score: (t: number) => (t >= C2 ? 72 : t >= C1 ? 64 : 56),
  draw: (e: Env) => {
    const t = e.t, atoms: Atom[] = [], fell = (u: number): P => [L[0] - (C1 - u) * 30, L[1] - 520 * (C1 - u) + 380 * (C1 - u) ** 2];
    if (t < C1) atoms.push({ id: 1, size: 0, p: fell(t) }); else for (const s of [-1, 1]) atoms.push({ id: 3 + s, size: 1, p: fling([L[0] + s * 12, L[1]], t, C1, s * 150, 430, 24, 520) });
    if (t < C2) atoms.push({ id: 9, size: 0, p: arc(t, T[0], 6, T[1], C2, 3.4, 35) }); else for (const s of [-1, 1]) { const q = t - C2, d = 46 * outCubic(clamp(q / 0.4)) + 16 * q; atoms.push({ id: 11 + s, size: 1, p: [T[0] + s * d, T[1] - 8 * Math.sin(q * 3) + 26 * Math.max(0, q - 0.5) ** 2] }); }
    const b1 = t > C1 - 0.24 && t < C1, b2 = t > C2 - 0.36 && t < C2, x = t < 1 ? 112 : lerp(112, 278, smooth(seg(t, 1.0, 1.5)));
    const w = chamber(e, atoms, { x, beam: b1 ? lerp(700, L[1] + 30, seg(t, C1 - 0.24, C1)) : b2 ? lerp(700, T[1] + 32, seg(t, C2 - 0.36, C2)) : null, hits: t >= C2 ? 2 : t >= C1 ? 1 : 0, pop: t >= C2 ? { x: T[0], y: T[1], at: C2 } : { x: L[0], y: L[1], at: C1 } });
    if (t > C1 && t < C1 + 0.5) for (const s of [-1, 1]) { const p = fling([L[0] + s * 12, L[1]], t, C1, s * 150, 430, 24, 520), a = 1 - (t - C1) / 0.5; for (let i = -1; i < 2; i++) line(w, [[p[0] + i * 12, p[1] - 28], [p[0] + i * 12 - s * 26, p[1] - 96]], "#9CCBFF", 3, { a: 0.7 * a }); }
    if (t >= C2) { ring(w, T[0], T[1], t - C2, { r: 130, colour: "#fff", w: 5 }); light(w, T[0], T[1], 170, "255,255,255", 0.7 * (1 - clamp((t - C2) / 0.4))); for (let i = 0; i < 12; i++) { const a = i * 0.52, d = 60 + 26 * Math.sin(i * 3); disc(w, T[0] + Math.cos(a) * d, T[1] + Math.sin(a) * d * 0.7 + 8 * Math.sin(t * 2 + i), 2, "#fff", { a: 0.7 * (1 - seg(t, 3.2, 4)) }); } }
    fire(e, t, C1 - 0.24); fire(e, t, C2 - 0.36);
  },
};
export default { a: A, b: B, c: C } satisfies Scene;

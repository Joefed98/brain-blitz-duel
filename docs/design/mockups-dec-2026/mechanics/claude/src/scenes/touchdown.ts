import { type Env, type P, type Scene, clamp, disc, lerp, light, line, outCubic, ring, rnd, seg, smooth, sparks, thumb, within } from "../kit";
import { touchdownGroundTop, touchdownPad } from "../../../../../../../src/lib/arcade/touchdown";
import { touchdownMoonView } from "../../../../../../../src/lib/arcade/touchdownMoon.renderer";
import { drawBeacon } from "../../../../../../../src/lib/arcade/touchdownArt.renderer";
type K = [t: number, x: number, y: number, q: number]; const SEED = 330564806, REST = 17;
/** A smooth flight through its marks: place and lean, with its speed for the dials. */
function fly(k: readonly K[], t: number) { const at = (t: number) => { if (t <= k[0]![0]) return k[0]!.slice(1); const n = k.length - 1; if (t >= k[n]![0]) return k[n]!.slice(1); let i = 0; while (k[i + 1]![0] < t) i++; const a = k[i]!, b = k[i + 1]!, h = b[0] - a[0], u = (t - a[0]) / h; return [1, 2, 3].map((j) => { const m = (q: number) => (q <= 0 || q >= n ? 0 : ((k[q + 1]![j]! - k[q - 1]![j]!) / (k[q + 1]![0] - k[q - 1]![0])) * h), u2 = u * u, u3 = u2 * u; return a[j]! * (2 * u3 - 3 * u2 + 1) + m(i) * (u3 - 2 * u2 + u) + b[j]! * (3 * u2 - 2 * u3) + m(i + 1) * (u3 - u2); }); }; const p = at(t), z = at(t - 0.03); return { x: p[0]!, y: p[1]!, q: p[2]!, vx: (p[0]! - z[0]!) / 0.03, vy: (p[1]! - z[1]!) / 0.03 }; }
interface Sky { pad: number; done: number; burn: boolean; fuel: number; pan?: number; dial?: number }
function moon(e: Env, c: { x: number; y: number; q: number; vx: number; vy: number }, o: Sky) {
  const s = e.s, now = 2000 + Math.round(e.t * 60), pan = o.pan ?? 0; s.seed = SEED; const deal = touchdownPad(SEED, "normal", o.pad, 2); let x = c.x; const best = { vy: 200, off: 0, soft: 1000, centre: 1000, fuel: 900, tilt: 0, vx: 0, grades: [3, 3, 3, 3] };
  let hold = 0; if (pan > 0) { hold = now + 24 - 22 * pan; const u = clamp((22 * pan) / 22), k = u * u * (3 - 2 * u); x += Math.round((k * 390) / 1.5) * 1.5; } const f = (o.dial ?? 1) * 1.15;
  Object.assign(s, { rev: 2, level: "normal", pad: o.pad, deal: { ...deal, gusts: [] }, tick: now, padStart: now - 300, phase: pan > 0 ? 1 : 0, holdEnd: hold, refill: 0, x: Math.round(x * 256), y: Math.round(c.y * 256), ang: Math.round(clamp(c.q, -120, 120)), vx: Math.round(c.vx * 16 * f * 0.4), vy: Math.round(c.vy * 16 * f * 0.4), burning: o.burn ? 1 : 0, thrust: o.burn ? 1 : 0, dry: 0, fuel: o.fuel, landings: Array.from({ length: o.done }, () => best), ended: 0, trail: [], pops: [], inGust: 0, gustX: -1, gustY: -1, crashes: 0 });
  e.base(s); return { g: e.w, V: touchdownMoonView({ ...e.size, foot: 16 } as never, false), deal };
}
const L_: P = [44, 796], R_: P = [119, 796], BU: P = [341, 792]; const key = (e: Env, p: P, on: [number, number][]) => { for (const [a, b] of on) if (e.t > a - 0.05 && e.t < b + 0.08) thumb(e.o, p[0], p[1], e.t < b ? 1 : 0.4, { a: 1 - seg(e.t, b, b + 0.08) }); }; const within_ = (t: number, w: [number, number][]) => w.some(([a, b]) => t >= a && t < b);
const kiss = (g: CanvasRenderingContext2D, x: number, y: number, age: number, big = 1) => { if (age < 0 || age > 0.9) return; ring(g, x, y, age, { r: 95 * big, colour: "#FFE07A", w: 5 }); light(g, x, y - 6, 80 * big, "255,190,80", 0.9 * (1 - seg(age, 0.05, 0.5))); sparks(g, x, y - 4, age, { n: 26, speed: 240 * big, life: 0.75, size: 5, dir: -1.57, spread: 3, g: 420, square: true, colours: ["#fff", "#FFE07A", "#FFB52E"], seed: Math.round(x) } as any); };
const dust = (g: CanvasRenderingContext2D, x: number, y: number, t: number, a: number) => { for (let i = 0; i < 14; i++) { const p = (t * 2.4 + i / 14) % 1, d = i % 2 ? 1 : -1; disc(g, x + d * (10 + 95 * p), y - 5 - 16 * p * rnd(i), 5 + 9 * p, i % 3 ? "#8A5CB0" : "#E58AB8", { a: a * 0.5 * (1 - p) }); } };

// ------------------------------------------------------------------------- A: a load on a line
const PA = touchdownPad(SEED, "normal", 1, 2), CA = (PA.padL + PA.padR) / 2, GX = 78, GY = touchdownGroundTop(PA, Math.floor(GX / 12)), LEN = 78, DX = PA.padL + 20;
const kA: K[] = [[0, 30, 170, 40], [0.45, 66, GY - LEN - 26, 0], [0.75, 78, GY - LEN - 13, -10], [1.15, 104, GY - LEN - 60, 62], [1.75, 168, GY - LEN - 96, 34], [2.2, DX + 6, GY - LEN - 84, -66], [2.7, DX - 4, PA.padY - LEN - 52, 8], [3.25, DX, PA.padY - LEN - 13, 0], [3.7, CA - 8, PA.padY - LEN - 30, 30], [4.2, CA, PA.padY - 52, -14], [4.65, CA, PA.padY - REST, 0]];
const swing: [number, number][] = [[0.75, 0], [1.2, -0.62], [1.75, 0.1], [2.15, 0.3], [2.4, 0.86], [2.75, -0.34], [3.0, 0.1], [3.25, 0]], phi = (t: number) => { if (t <= 0.75) return 0; for (let i = 0; i < swing.length - 1; i++) if (t < swing[i + 1]![0]) return lerp(swing[i]![1], swing[i + 1]![1], smooth(seg(t, swing[i]![0], swing[i + 1]![0]))); return 0; };
function crate(g: CanvasRenderingContext2D, x: number, y: number, a: number) { within(g, () => { g.translate(x, y); g.rotate(a); const q = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; q("#12092C", -15, -13.5, 30, 27); q("#B4501C", -13.5, -12, 27, 24); q("#F0912E", -13.5, -12, 27, 4.5); q("#FFD27A", -13.5, -12, 27, 1.5); q("#7A2E18", -13.5, 7.5, 27, 4.5); q("#3A2F72", -13.5, -3, 27, 6); q("#8E7CEC", -13.5, -3, 27, 1.5); q("#58E8FF", -3, -1.5, 6, 3); q("#FFFFFF", -13.5, -12, 3, 3); q("#2A2350", -3, -18, 6, 4.5); }); }
const burnA: [number, number][] = [[0.3, 0.6], [0.8, 1.35], [1.55, 1.75], [2.05, 2.6], [2.8, 3.15], [3.3, 3.55], [3.95, 4.55]];
const A = {
  from: 3, msLeft: 54000, secs: 5.4, at: [0.5, 1.2, 2.42, 3.05, 3.65, 4.95], score: (t: number) => (t < 3.3 ? 32 : t < 4.7 ? 44 : 68),
  draw: (e: Env) => {
    const t = e.t, c = fly(kA, t), { g, V } = moon(e, c, { pad: 1, done: t > 4.65 ? 2 : 1, burn: within_(t, burnA), fuel: 1000 - 60 * t }), X = c.x + V.x0, Y = c.y + V.off, a = phi(t), hung = t > 0.75 && t < 3.25, cx = t <= 0.75 ? GX : hung ? c.x + Math.sin(a) * LEN : DX, cy = t <= 0.75 ? GY - 12 : hung ? c.y + 12 + Math.cos(a) * (LEN - 10) : PA.padY - 13;
    if (t < 3.6) { const rope = t < 0.75 ? smooth(seg(t, 0.3, 0.75)) : 1 - seg(t, 3.28, 3.55), hx = hung || t < 0.75 ? lerp(X, cx + V.x0, rope) : lerp(X, cx + V.x0, rope), hy = lerp(Y + 14, cy + V.off - 17, rope); if (rope > 0) { line(g, [[X, Y + 13], [hx, hy]], "#12092C", 5); line(g, [[X, Y + 13], [hx, hy]], "#D9D2FF", 2, { dash: [4.5, 1.5] } as any); disc(g, hx, hy, 3.5, "#FFE07A", { glow: 8 }); } }
    crate(g, cx + V.x0, cy + V.off, hung ? -a * 0.9 : 0); if (t > 0.75 && t < 1.05) light(g, cx + V.x0, cy + V.off - 14, 34, "255,224,122", 1 - seg(t, 0.8, 1.05)); kiss(g, DX + V.x0, PA.padY + V.off, t - 3.25, 0.7); kiss(g, CA + V.x0, PA.padY + V.off, t - 4.65); key(e, BU, burnA); key(e, R_, [[0.85, 1.1], [1.95, 2.0], [3.35, 3.6]]); key(e, L_, [[1.8, 2.2], [3.85, 4.1]]);
  },
};

// ------------------------------------------------------------------------- B: one burn
const PB = touchdownPad(SEED, "normal", 2, 2), CB = (PB.padL + PB.padR) / 2, DOWN = 2.2, IGN = 1.5; const flyB = (t: number) => { const y0 = -110, y1 = PB.padY - 150, k = clamp(t / IGN), y = t < IGN ? lerp(y0, y1, 0.25 * k + 0.75 * k * k) : lerp(y1, PB.padY - REST, 1 - (1 - seg(t, IGN, DOWN)) ** 2), far = CB > 195 ? -150 : 150, x = CB + far * (1 - clamp(t / DOWN)) ** 1.25, q = t < 0.35 ? 0 : t < IGN ? lerp(0, far < 0 ? -112 : 112, smooth(seg(t, 0.35, 0.95))) : lerp(far < 0 ? -112 : 112, 0, smooth(seg(t, IGN + 0.12, DOWN - 0.12))); return { x, y, q }; };
const B = {
  from: 3, msLeft: 41000, secs: 3.6, at: [0.3, 1.0, 1.46, 1.72, 2.05, 2.6], score: (t: number) => (t < DOWN + 0.05 ? 74 : 110),
  draw: (e: Env) => {
    const t = e.t, p = flyB(t), z = flyB(t - 0.03), c = { ...p, vx: (p.x - z.x) / 0.03, vy: t >= DOWN ? 0 : (p.y - z.y) / 0.03 }, on = t >= IGN && t < DOWN, { g, V } = moon(e, c, { pad: 2, done: t > DOWN ? 3 : 2, burn: on, fuel: on ? 900 - 90 * (t - IGN) : t < IGN ? 900 : 840, dial: 1.1 }), X = p.x + V.x0, Y = p.y + V.off, Yp = PB.padY + V.off, sp = Math.hypot(c.vx, c.vy), dir: P = sp > 1 ? [c.vx / sp, c.vy / sp] : [0, 1];
    if (t < IGN + 0.15 && t > 0.2) { const a = clamp(sp / 420) * (1 - seg(t, IGN, IGN + 0.15)); for (let i = 0; i < 11; i++) { const o = (rnd(i) - 0.5) * 62, l = 40 + 90 * rnd(i * 7), d = 34 + 40 * rnd(i * 3 + Math.floor(t * 24)); const x = X - dir[0] * d - dir[1] * o, y = Y - dir[1] * d + dir[0] * o; line(g, [[x, y], [x - dir[0] * l, y - dir[1] * l]], i % 3 ? "#FFB8E0" : "#fff", 2.2, { a: a * 0.8 }); } }
    if (on) { const w = 1 - 0.5 * seg(t, IGN + 0.4, DOWN), an = ((p.q / 4) * Math.PI) / 180, L = Math.min(150 * w, (Yp - Y - 14) / Math.max(0.5, Math.cos(an))), d: P = [-Math.sin(an), Math.cos(an)], b: P = [X + d[0] * 15, Y + d[1] * 15]; light(g, X + d[0] * 50, Y + d[1] * 50, 120, "255,150,60", 0.7); for (const [ww, col, m] of [[30, "#E23A7A", 0.5], [21, "#FF7A2E", 0.85], [13, "#FFC83A", 1], [6, "#FFFFFF", 1]] as const) line(g, [b, [b[0] + d[0] * L * (ww > 20 ? 1 : ww > 10 ? 0.86 : 0.6), b[1] + d[1] * L * (ww > 20 ? 1 : ww > 10 ? 0.86 : 0.6)]], col, ww * (0.75 + 0.25 * Math.sin(t * 70)), { a: m, cap: "butt" } as any); if (Yp - Y < 130) dust(g, X, Yp, t, seg(Yp - Y, 130, 50)); if (t < IGN + 0.12) light(g, X, Y + 20, 150, "255,250,220", 1 - seg(t, IGN, IGN + 0.12)); }
    kiss(g, X, Yp, t - DOWN, 1.25); if (t > DOWN + 0.05) { const k = outCubic(seg(t, DOWN + 0.05, DOWN + 0.45)); drawBeacon(g, X, Yp - 34, X, lerp(Yp - 40, 230, k), 0.9 * (1 - seg(t, 3.1, 3.6)), 0.8); }
    key(e, CB > 195 ? L_ : R_, [[0.35, 0.95]]); key(e, CB > 195 ? R_ : L_, [[IGN + 0.12, DOWN - 0.12]]); key(e, BU, [[IGN, DOWN]]);
  },
};

// ------------------------------------------------------------------------- C: touch and go
const P1 = touchdownPad(SEED, "normal", 1, 2), P2 = touchdownPad(SEED, "normal", 2, 2), C1 = (P1.padL + P1.padR) / 2, C2 = (P2.padL + P2.padR) / 2, T1 = 1.05, T2 = 2.75, X0 = -30;
const kC: K[] = [[0, C1 - 170, 150, 60], [0.55, C1 - 70, 270, 24], [T1 - 0.02, C1 - 2, P1.padY - REST, 0], [T1 + 0.05, C1 + 6, P1.padY - REST, 4], [T1 + 0.45, C1 + 40, 262, 70], [T1 + 0.9, (C1 + C2) / 2 - 10, 178, 30], [2.25, C2 - 26, 262, -30], [T2 - 0.02, C2 - 2, P2.padY - REST, 0], [T2 + 0.05, C2 + 5, P2.padY - REST, 6], [T2 + 0.5, C2 + 34, 250, 76], [T2 + 1, C2 + 90, 130, 50]], burnC: [number, number][] = [[0.6, 1.85], [2.2, 3.5]];
const Cc = {
  from: 3, msLeft: 47000, secs: 3.7, at: [0.55, 1.08, 1.4, 1.75, 2.78, 3.15], score: (t: number) => (t < T1 ? 32 : t < T2 ? 68 : 104),
  draw: (e: Env) => {
    const t = e.t, c = fly(kC, t), pan = seg(t, T1 + 0.12, T1 + 0.6), after = pan >= 1; const { g, V } = moon(e, c, { pad: after ? 2 : 1, done: t < T1 ? 1 : t < T2 ? 2 : 3, burn: within_(t, burnC), fuel: 980 - 70 * t, pan: after ? 0 : pan }); const sl = after ? -390 : -390 * smooth(pan);
    kiss(g, C1 + V.x0 + sl, P1.padY + V.off, t - T1, 1.1); kiss(g, C2 + V.x0, P2.padY + V.off, t - T2, 1.1); if (t > T1) for (const T of [T1, T2]) { const a = t - T; if (a > 0 && a < 0.6) { const tr: P[] = []; for (let i = 0; i <= 8; i++) { const q = fly(kC, lerp(T, t, i / 8)); tr.push([q.x + V.x0, q.y + V.off + 10]); } line(g, tr, "#FF7A2E", 9, { a: 0.45 * (1 - a / 0.6), glow: 14 }); line(g, tr, "#FFE07A", 3.5, { a: 0.8 * (1 - a / 0.6) }); } }
    for (const [cx, py, T] of [[C1 + sl, P1.padY, T1], [C2, P2.padY, T2]] as const) if (Math.abs(t - T) < 0.35) dust(g, cx + V.x0, py + V.off, t, 1 - Math.abs(t - T) / 0.35);
    key(e, BU, burnC); key(e, L_, [[0.3, 0.55], [1.55, 1.9]]); key(e, R_, [[T1 + 0.05, T1 + 0.4], [T2 + 0.05, T2 + 0.45]]); void X0; void clamp;
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

import { type Env, type P, type Scene, bolt, clamp, disc, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
import { CT_DX, CT_DY, CT_P_ONE } from "../../../../../../../src/lib/arcade/circuit";
import { circuit2Layout } from "../../../../../../../src/lib/arcade/circuit2.renderer";
import { ctPulsePoint } from "../../../../../../../src/lib/arcade/circuitWire.renderer";
type C = CanvasRenderingContext2D; const N = 1, E = 2, S = 4, W = 8, L = circuit2Layout(390, 776);
/** A step of a route: the tile, and the two sides it is run between. */
type Step = [x: number, y: number, from: number, to: number];
const CTR = (x: number, y: number): P => [L.bx + (x + 0.5) * L.cw, L.by + (y + 0.5) * L.ch], pt = (s: Step, p: number): P => ctPulsePoint(L as any, s[2] | s[3], s[0], s[1], s[2], s[3], CT_P_ONE * p) as P;
const base = (seed: number) => Array.from({ length: 48 }, (_, i) => [3, 6, 12, 9, 5, 10, 3, 12, 6, 15, 9, 3][(i * 7 + ((i * i * seed) % 11)) % 12]!);
interface Look { grid: number[]; route: Step[]; k: number; turns?: [x: number, y: number, was: number, at: number][]; fade?: number; pulse?: boolean; tint?: number }
/** The real board: a route run as far as `k` tiles, and the tiles still to be turned as they were before the tap. */
function board(e: Env, o: Look) {
  const s = e.s, t = e.t, now = 1500 + Math.round(t * 60), g = [...o.grid]; s.turned = Array(48).fill(-1); s.laid = Array(48).fill(-1); s.spent = Array(48).fill(-1); s.gen = Array(48).fill(0);
  for (const [x, y, was, at] of o.turns ?? []) { if (t < at) g[y * 6 + x] = was; else s.turned[y * 6 + x] = 1500 + Math.round(at * 60); }
  const i = Math.min(o.route.length - 1, Math.floor(o.k)), p = clamp(o.k - i, 0, 0.999); o.route.slice(0, i).forEach(([x, y], n) => { s.spent[y * 6 + x] = now - Math.round((o.k - n) * 11); }); const st = o.route[i]!;
  Object.assign(s, { grid: g, tick: now, pulse: o.pulse === false ? null : { x: st[0], y: st[1], from: st[2], to: st[3], p: Math.round(p * CT_P_ONE) }, ended: 0, wait: o.pulse === false ? 9e5 : 0, burnTick: -1, sparks: 3, od: 0, freshTick: 0 }); e.base(s); return e.w;
}
const WIRE = [["rgba(14,200,236,.05)", 40], ["rgba(14,200,236,.08)", 30], ["rgba(14,200,236,.14)", 20], ["#10C4EA", 10.8], ["#35DAF6", 9], ["#96F1FF", 7.2], ["#E4FDFF", 5.6], ["#FFFFFF", 4]] as const;
/** A second live wire, drawn as the game draws its first. */
const wire = (g: C, route: Step[], k: number, a = 1, gold = 0) => { const pts: P[] = []; route.forEach((s, i) => { const p = clamp(k - i); if (p > 0) for (let n = 0; n <= 12; n++) pts.push(pt(s, (p * n) / 12)); }); if (pts.length > 1) for (const [c, w] of WIRE) line(g, pts, gold ? c.replace(/14,200,236/, "255,196,60").replace("#10C4EA", "#F0A820").replace("#35DAF6", "#FFC84A").replace("#96F1FF", "#FFE79A").replace("#E4FDFF", "#FFF8DC") : c, w * (1 + 0.5 * gold), { a, cap: "butt" } as any); return pts.at(-1); };
const spark = (g: C, p: P, t: number) => { light(g, p[0], p[1], 46, "12,136,255", 0.95); light(g, p[0], p[1], 26, "120,220,255", 0.9); const b = Math.floor(t * 12); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + ((b * 7 + i * 3) % 5) * 0.08, r = 16 + ((b * 5 + i * 11) % 7) * 1.8; bolt(g, p, [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r], t, { colour: "#4FC4FF", core: "#D8F6FF", w: 1.3, amp: 3, n: 4, a: 0.9, seed: i } as any); } disc(g, p[0], p[1], 5.6, "#fff", { glow: 16 }); };
const tap = (e: Env, x: number, y: number, at: number) => { const t = e.t; if (t > at - 0.1 && t < at + 0.22) { const p = CTR(x, y); thumb(e.o, p[0] + 6, 52 + p[1] + 8, 1, { a: 1 - seg(t, at + 0.06, at + 0.22) }); } };
const glowTile = (g: C, x: number, y: number, rgb: string, a: number) => { if (a <= 0) return; const [cx, cy] = CTR(x, y); within(g, () => { g.globalCompositeOperation = "lighter"; g.globalAlpha = a; const gr = g.createRadialGradient(cx, cy, 4, cx, cy, L.ch * 0.7); gr.addColorStop(0, `rgba(${rgb},.75)`); gr.addColorStop(1, `rgba(${rgb},.18)`); g.fillStyle = gr; g.fillRect(cx - L.cw / 2 + 2, cy - L.ch / 2 + 2, L.cw - 4, L.ch - 4); g.strokeStyle = `rgba(${rgb},1)`; g.lineWidth = 2; g.strokeRect(cx - L.cw / 2 + 3, cy - L.ch / 2 + 3, L.cw - 6, L.ch - 6); }); };
const put = (g: number[], r: Step[]) => { const cross = new Set<number>(); r.forEach(([x, y, a, b]) => { const i = y * 6 + x; if (cross.has(i)) g[i] = 15; else g[i] = a | b; cross.add(i); }); return g; };

// ------------------------------------------------------------------------- A: split it, close it
const HEAD: Step[] = [[0, 3, W, E], [1, 3, W, E]], UP: Step[] = [[1, 3, W, N], [1, 2, S, N], [1, 1, S, E], [2, 1, W, E], [3, 1, W, E], [4, 1, W, S], [4, 2, N, S], [4, 3, N, S]], DOWN: Step[] = UP.map(([x, y, a, b]) => [x, 6 - y, a === N ? S : a === S ? N : a, b === N ? S : b === S ? N : b]);
const gA = put(put(base(3), UP), DOWN); gA[3 * 6] = 10; gA[3 * 6 + 1] = 15; gA[3 * 6 + 4] = 15; gA[3 * 6 + 5] = 9; gA[2 * 6 + 5] = 5; gA[6 + 5] = 12;
const T = 0.27, SPL = 0.42, MEET = SPL + 7.5 * T + 0.14, INSIDE = [[2, 2], [3, 2], [2, 3], [3, 3], [2, 4], [3, 4]], OUT: Step[] = [[4, 3, W, E], [5, 3, W, N], [5, 2, S, N], [5, 1, S, W]];
const cenUp: Step[] = UP.slice(1);
const A = {
  from: 20, secs: 4.1, at: [0.3, 0.72, 1.3, 2.05, 2.64, 3.0], score: (t: number) => Math.round(48 + (t < SPL ? 0 : Math.min(12, ((t - SPL) / T) * 2)) + (t >= MEET + 0.1 ? 18 : 0)),
  draw: (e: Env) => {
    const t = e.t, k = (t - SPL) / T, turns: any = [[4, 1, 6, 1.06], [2, 5, 5, 0.98], [4, 4, 10, 1.62]];
    if (t < SPL) { board(e, { grid: gA, route: HEAD, k: 0.2 + (t / SPL) * 1.3, turns }); }
    else if (t < MEET) board(e, { grid: gA, route: [HEAD[0]!, HEAD[1]!, ...cenUp].slice(0, 9) as Step[], k: Math.min(8.49, 2 + Math.max(0, k - 0.5)), turns });
    else board(e, { grid: gA, route: [HEAD[0]!, ...OUT], k: Math.min(4.8, 1.5 + (t - MEET) / T), turns });
    const w = e.w, mid: P = CTR(1, 3), g = e.o; within(g, () => { g.translate(0, 52);
      if (t >= SPL && t < MEET) { const kk = Math.max(0, k - 0.5); line(w, [mid, [mid[0], mid[1] + L.ch / 2 * clamp(k * 2)]], "#fff", 4); wire(w, HEAD, 1.5); wire(w, DOWN.slice(1), kk); for (const [c, lw] of WIRE) line(w, [[mid[0], mid[1] - (L.ch / 2) * clamp(k * 2)], [mid[0], mid[1] + (L.ch / 2) * clamp(k * 2)]], c, lw, { cap: "butt" } as any); const d = DOWN.slice(1), i = Math.min(6, Math.floor(kk)), p: P = k < 0.5 ? [mid[0], mid[1] + k * L.ch] : pt(d[i]!, clamp(kk - i, 0, 0.5 + (i < 6 ? 0.5 : 0))); spark(w, p, t); ring(w, mid[0], mid[1], t - SPL, { r: 80, colour: "#BFF4FF" }); if (k < 0.5) spark(w, [mid[0], mid[1] - k * L.ch], t); }
      if (t >= MEET) { const q = t - MEET, a = 1 - 0.55 * seg(q, 0.5, 1.2), m = CTR(4, 3); wire(w, UP.slice(1), 6.5, a, 1); wire(w, DOWN.slice(1), 6.5, a, 1); wire(w, [[1, 3, N, S]], 1, a, 1); INSIDE.forEach(([x, y], i) => { const at = 0.06 + (3 - x!) * 0.06 + Math.abs(y! - 3) * 0.05; glowTile(w, x!, y!, "255,206,90", clamp((q - at) / 0.1) * (1 - 0.7 * seg(q, 0.5, 1.2))); void i; }); ring(w, m[0], m[1], q, { r: 160, colour: "#FFF0B8", w: 6 }); light(w, m[0], m[1], 150, "255,240,190", 0.9 * (1 - clamp(q / 0.35))); sparks(w, m[0], m[1], q, { n: 34, speed: 330, life: 0.6, size: 3.4, colours: ["#fff", "#FFD23A", "#7FF1FF"], seed: 5 }); if (q < 1.5) { const kk = 1.5 + q / T, r = [HEAD[0]!, ...OUT] as Step[], i = Math.min(4, Math.floor(kk)); spark(w, pt(r[i]!, clamp(kk - i, 0, 0.99)), t); } }
    }); for (const [x, y, , at] of turns) tap(e, x, y, at); if (t > SPL - 0.16 && t < SPL + 0.2) { const p = mid; thumb(e.o, p[0] + 6, 52 + p[1] + 8, 1, { a: 1 - seg(t, SPL + 0.05, SPL + 0.2) }); } void CT_DX; void CT_DY; void outCubic;
  },
};

// ------------------------------------------------------------------------- B: slide a row
const RB: Step[] = [[2, 1, N, S], [2, 2, N, S], [2, 3, N, E], [3, 3, W, E], [4, 3, W, E], [5, 3, W, E]], g1 = put(base(5), RB); g1[3 * 6] = 12; g1[3 * 6 + 1] = 5; g1[4 * 6 + 5] = 9; g1[4 * 6 + 4] = 6; g1[5 * 6 + 4] = 5; g1[1 * 6 + 2] = 5; g1[2 * 6 + 2] = 5;
const g2 = [...g1]; for (let x = 0; x < 6; x++) g2[18 + x] = g1[18 + ((x + 1) % 6)]!; const RB2: Step[] = [[1, 3, N, E], [2, 3, W, E], [3, 3, W, E], [4, 3, W, E], [5, 3, W, S], [5, 4, N, W], [4, 4, E, S], [4, 5, N, S]];
const TB = 0.34, SL = 1.16, SD = 0.24, kAt = (t: number) => 2.4 + t / TB;
const B = {
  from: 20, secs: 3.4, at: [0.4, 1.12, 1.27, 1.5, 2.1, 2.75], score: (t: number) => Math.round(66 + Math.min(4, t / TB) + Math.max(0, Math.min(4, (t - 1.45) / TB))),
  draw: (e: Env) => {
    const t = e.t, kk = kAt(t), k1 = Math.min(5.92, kk), q = smooth(seg(t, SL, SL + SD));
    if (t < SL + SD) board(e, { grid: g1, route: RB, k: k1 }); else board(e, { grid: g2, route: RB2, k: Math.min(7.9, 3.92 + (t - SL - SD) / TB) });
    if (t >= SL && t < SL + SD) { const cv = e.g.canvas, r = cv.width / 390, y0 = L.by + 3 * L.ch - 0, h = L.ch, m = (e.mem.row ??= document.createElement("canvas")) as HTMLCanvasElement; m.width = cv.width; m.height = Math.round(h * r); m.getContext("2d")!.drawImage(cv, 0, y0 * r, cv.width, h * r, 0, 0, m.width, m.height); const w = e.w; within(w, () => { w.beginPath(); w.rect(L.bx, y0, L.bw, h); w.clip(); w.fillStyle = "#07070A"; w.fillRect(0, y0, 390, h); w.drawImage(m, -q * L.cw, y0, 390, h); w.beginPath(); w.rect(L.bx + L.bw - q * L.cw, y0, L.cw, h); w.clip(); w.drawImage(m, L.bw - q * L.cw, y0, 390, h); }); }
    const a = seg(t, SL - 0.14, SL) * (1 - seg(t, SL + SD, SL + SD + 0.3)), y0 = L.by + 3 * L.ch; if (a > 0) { line(e.w, [[0, y0 + 1], [390, y0 + 1]], "#9BEBFF", 2.4, { a, glow: 14 }); line(e.w, [[0, y0 + L.ch - 1], [390, y0 + L.ch - 1]], "#9BEBFF", 2.4, { a, glow: 14 }); const x = lerp(300, 300 - L.cw, q); thumb(e.o, x, 52 + y0 + L.ch / 2 + 10, 1, { trail: [[300, 52 + y0 + L.ch / 2 + 10]], a }); }
    if (t > SL + SD) { const c = CTR(5, 3); glowTile(e.w, 5, 3, "120,235,255", 0.6 * (1 - seg(t, SL + SD, SL + SD + 0.35))); sparks(e.w, CTR(1.5, 3)[0], y0, t - SL - SD, { n: 12, speed: 150, life: 0.4, size: 2.6, colours: ["#fff", "#35DAF6"], seed: 3 }); void c; }
  },
};

// ------------------------------------------------------------------------- C: over and under
const RC: Step[] = [[2, 0, N, S], [2, 1, N, S], [2, 2, N, S], [2, 3, N, S], [2, 4, N, E], [3, 4, W, N], [3, 3, S, W], [2, 3, E, W], [1, 3, E, N], [1, 2, S, E], [2, 2, W, E], [3, 2, W, N], [3, 1, S, E], [4, 1, W, E], [5, 1, W, S]];
const gC = put(base(2), RC); gC[3 * 6 + 2] = 15; gC[2 * 6 + 2] = 15; const TC = 0.25, X1 = (7.5 - 1.6) * TC, X2 = (10.5 - 1.6) * TC;
const Cc = {
  from: 20, secs: 3.6, at: [0.35, 1.05, 1.56, 1.95, 2.32, 2.9], score: (t: number) => Math.round(84 + Math.min(10, t / TC) + (t >= X1 ? 4 : 0) + (t >= X2 ? 6 : 0)),
  draw: (e: Env) => {
    const t = e.t, k = 1.6 + t / TC; board(e, { grid: gC, route: RC, k: Math.min(14.8, k), turns: [[3, 3, 9, 0.62], [1, 3, 6, 1.0], [1, 2, 3, 1.28]] as any }); const w = e.w;
    for (const [at, x, y, n] of [[X1, 2, 3, 7.5], [X2, 2, 2, 10.5]] as const) { const q = t - at; if (q < 0 || q > 0.8) continue; const c = CTR(x, y), back = n - q * 26; const lit = RC.slice(0, Math.floor(n)); lit.forEach((s, i) => { const d = i - back; if (d > 0 && d < 6) wire(w, [s], 1, (1 - d / 6) * (1 - q / 0.8), 1); }); ring(w, c[0], c[1], q, { r: 96, colour: "#FFF0B8", w: 5 }); glowTile(w, x, y, "255,206,90", 1 - q / 0.8); sparks(w, c[0], c[1], q, { n: 20, speed: 240, life: 0.5, size: 3, colours: ["#fff", "#FFD23A"], seed: n }); }
    if (k < 14.8) { const i = Math.floor(k); spark(w, pt(RC[i]!, k - i), t); } tap(e, 3, 3, 0.62); tap(e, 1, 3, 1.0); tap(e, 1, 2, 1.28);
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

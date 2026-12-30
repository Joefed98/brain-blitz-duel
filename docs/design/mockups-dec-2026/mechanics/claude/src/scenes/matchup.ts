import { type Env, type P, type Scene, clamp, lerp, light, line, outBack, outCubic, ring, seg, smooth, sparks, block, thumb, within } from "../kit";
import { cutLayout, drawCutGem } from "../../../../../../../src/lib/arcade/matchupCut.renderer";
type C = CanvasRenderingContext2D;
/** g gold, r ruby, b sapphire, e emerald, s violet star, p pink, T chest, . empty */
const KEY = "grbesp", kind = (ch: string) => (ch === "T" ? 20 : ch === "." ? -1 : KEY.indexOf(ch)), RGB = ["255,205,70", "255,70,80", "70,150,255", "50,230,120", "200,130,255", "255,100,240"];
type Grid = string[]; interface Move { k: string; c: number; a: number; b: number }
const G = cutLayout({ width: 390, height: 776 } as any), cx = (c: number) => G.x + (c + 0.5) * G.w, cy = (r: number) => G.y + (r + 0.5) * G.h;
/** Gems over a gap come down, new ones off the tray after them. A held column stays where it is. */
function settle(grid: Grid, gone: [number, number][], queues: string[], held = -1): { grid: Grid; moves: Move[]; queues: string[] } {
  const g = grid.map((r) => [...r]), moves: Move[] = [], q = [...queues]; for (const [r, c] of gone) g[r]![c] = ".";
  for (let c = 0; c < 7; c++) { if (c === held) continue; let to = 7; for (let r = 7; r >= 0; r--) if (g[r]![c] !== ".") { if (to !== r) { moves.push({ k: g[r]![c]!, c, a: r, b: to }); g[to]![c] = g[r]![c]!; g[r]![c] = "."; } to--; } const n = to + 1; for (let i = 0; i < n; i++) { const k = q[c]![i] ?? "b"; moves.push({ k, c, a: to - n, b: to }); g[to]![c] = k; to--; } q[c] = q[c]!.slice(n); }
  return { grid: g.map((r) => r.join("")), moves, queues: q };
}
function board(e: Env, grid: Grid, queues: string[], hide: [number, number][] = [], more: Record<string, unknown> = {}) {
  const s = e.s; s.tick = 1500 + Math.round(e.t * 60); s.busyUntil = 0; s.lastAnimation = []; s.lastInvalidTick = -999; s.lastScoreTick = 1500; s.hintTicks = 1e9; s.lastRefills = []; s.ice = Array(56).fill(0); s.treasures = 0; s.goalLeft = [4, 9, 11, 8, 14, 12];
  s.cells = grid.flatMap((r, y) => [...r].map((ch, x) => (hide.some(([a, b]) => a === y && b === x) ? -1 : kind(ch)))); s.queues = queues.map((q) => [...q.padEnd(70, "gbser")].map(kind)); s.heads = [0, 0, 0, 0, 0, 0, 0]; s.prevHeads = s.heads; Object.assign(s, more); e.base(s); return e.w;
}
const gem = (c: C, k: string, x: number, y: number, s = 1) => drawCutGem(c as any, kind(k), x, y, G.r * s);
const fallen = (c: C, moves: Move[], k: number) => { within(c, () => { c.beginPath(); c.rect(0, G.y - 2, 390, G.h * 8 + 4); c.clip(); for (const m of moves) { const d = m.b - m.a, u = clamp(k * (3.4 / Math.max(1.6, Math.sqrt(d) * 1.7))); gem(c, m.k, cx(m.c), lerp(cy(m.a), cy(m.b), u * u)); } }); };
const pop = (c: C, k: string, r: number, col: number, q: number) => { if (q < 0 || q > 0.5) return; const u = q / 0.22, rgb = RGB[kind(k)] ?? "255,220,150", x = cx(col), y = cy(r); light(c, x, y, 50, rgb, 0.8 * (1 - q / 0.5)); if (u < 1) within(c, () => { c.globalAlpha = 1 - u * u; gem(c, k, x, y, 1 + 0.3 * u); }); sparks(c, x, y, q, { n: 9, speed: 150, life: 0.48, size: 3, colours: ["#fff", `rgb(${rgb})`], seed: r * 9 + col }); };
const finger = (e: Env, t: number, at: number, a: P, b: P) => { if (t < at - 0.15 || t > at + 0.28) return; const k = smooth(seg(t, at - 0.05, at + 0.12)); thumb(e.o, lerp(a[0], b[0], k), 52 + lerp(a[1], b[1], k) + 8, 1, { trail: k > 0 ? [[a[0], a[1] + 60]] : undefined, a: 1 - seg(t, at + 0.16, at + 0.28) }); };
const swapped = (grid: Grid, a: [number, number], b: [number, number]): Grid => { const g = grid.map((r) => [...r]); const v = g[a[0]]![a[1]]!; g[a[0]]![a[1]] = g[b[0]]![b[1]]!; g[b[0]]![b[1]] = v; return g.map((r) => r.join("")); };
const sliding = (c: C, grid: Grid, a: [number, number], b: [number, number], k: number) => { gem(c, grid[b[0]]![b[1]]!, lerp(cx(b[1]), cx(a[1]), k), lerp(cy(b[0]), cy(a[0]), k)); gem(c, grid[a[0]]![a[1]]!, lerp(cx(a[1]), cx(b[1]), k), lerp(cy(a[0]), cy(b[0]), k), 1.06); };

// ------------------------------------------------------------------------- A: the great stone
const Q0 = ["gse", "beg", "spb", "ges", "pbg", "esb", "bgp"], A0: Grid = ["sgbepgb", "epsgbes", "bgepsbg", "pserbgs", "gbrpsep", "esrrpbg", "pgbrgse", "bsegbsp"], S1 = 0.7, S2 = 1.75, S3 = 2.8;
// The first swap makes a square of four rubies (rows 4 and 5, columns 2 and 3); the second lays two more along its foot.
const a1: [number, number] = [3, 3], b1: [number, number] = [4, 3], A1 = swapped(A0, a1, b1), a2: [number, number] = [6, 2], b2: [number, number] = [7, 2];
const A1b = A1.map((r, i) => (i === 7 ? "bsrgbsp" : i === 6 ? "pgbrgse" : r)), A2 = swapped(A1b, a2, b2);
const big = (g: C, r0: number, r1: number, glow: number, lift = 0) => { const x = (cx(2) + cx(3)) / 2, y = (cy(r0) + cy(r1)) / 2, h = (r1 - r0 + 1) * G.h; block(g, cx(2) - G.w / 2 + 2, cy(r0) - G.h / 2 + 2, G.w * 2 - 4, h - 4, 9, "#2a0d2c", "#7a3c6a", 1.5); light(g, x, y, 90 + 60 * glow, RGB[1]!, 0.45 + 0.5 * glow); within(g, () => { g.translate(x, y); g.scale(1 + lift, (h / (G.w * 2)) * (1 + lift)); drawCutGem(g as any, 1, 0, 0, G.r * 2.12); }); };
const STONE2: [number, number][] = [[4, 2], [4, 3], [5, 2], [5, 3]], STONE3: [number, number][] = [...STONE2, [6, 2], [6, 3]];
const a3: [number, number] = [4, 5], b3: [number, number] = [4, 4];
const A3 = A2.map((r, i) => (i === 3 ? "psepbgs".slice(0, 4) + "rgs" : i === 5 ? "esrrrbg" : i === 4 ? r.slice(0, 4) + "sr" + r.slice(6) : r)), A4 = swapped(A3, a3, b3);
const LINE: [number, number][] = [[3, 4], [4, 4], [5, 4]], NEAR: [number, number][] = [[3, 2], [3, 3], [7, 2], [7, 3], [4, 1], [5, 1], [6, 1], [6, 4]], ENDA = settle(A4, [...LINE, ...STONE3, ...NEAR], ["egsb", "pbegsbe", "sgebpgs", "bpsegbe", "gsbep", "e", "b"]);
const A = {
  from: 22, secs: 4.6, at: [0.55, 1.02, 2.12, 2.98, 3.2, 3.74], score: (t: number) => (t >= S3 + 0.3 ? 97 : t >= S2 + 0.2 ? 73 : t >= S1 + 0.2 ? 69 : 66),
  draw: (e: Env) => {
    const t = e.t, k1 = smooth(seg(t, S1 - 0.02, S1 + 0.14)), k2 = smooth(seg(t, S2 - 0.02, S2 + 0.14)), k3 = smooth(seg(t, S3 - 0.02, S3 + 0.14)), B = S3 + 0.3, F = B + 0.28;
    const grid = t >= F ? ENDA.grid : t >= S3 + 0.14 ? A4 : t >= S2 + 0.14 ? A3 : t >= S1 + 0.14 ? A1b : A0;
    const moving = (at: number, a: [number, number], b: [number, number]) => (t > at - 0.02 && t < at + 0.14 ? [a, b] : []);
    const land = t >= F && t < F + 0.6, blown = t >= B && t < F, hide = land ? ENDA.moves.map((m) => [m.b, m.c] as [number, number]) : [...moving(S1, a1, b1), ...moving(S2, a2, b2), ...moving(S3, a3, b3), ...(t >= S1 + 0.14 && t < F ? STONE2 : []), ...(t >= S2 + 0.14 && t < F ? STONE3 : []), ...(blown ? [...LINE, ...NEAR] : [])];
    const g = board(e, grid, t >= F ? ENDA.queues : Q0, hide);
    if (moving(S1, a1, b1).length) sliding(g, A0, a1, b1, k1); if (t >= S1 + 0.14 && t < B) { const grow = t >= S2 + 0.14; big(g, 4, grow ? 6 : 5, Math.max(1 - clamp((t - S1 - 0.14) / 0.5), grow ? 1 - clamp((t - S2 - 0.14) / 0.5) : 0, t > S3 + 0.14 ? 1 : 0), 0.12 * Math.max(0, 1 - Math.abs(t - S1 - 0.24) / 0.12) + 0.12 * Math.max(0, 1 - Math.abs(t - S2 - 0.24) / 0.12)); }
    if (moving(S2, a2, b2).length) sliding(g, A1b, a2, b2, k2); if (moving(S3, a3, b3).length) sliding(g, A3, a3, b3, k3);
    for (const [at, y] of [[S1 + 0.14, 4.5], [S2 + 0.14, 5]] as const) ring(g, (cx(2) + cx(3)) / 2, G.y + (y + 0.5) * G.h, t - at, { r: 120, colour: "#FFC2C6" });
    if (t >= B) { const q = t - B, x = (cx(2) + cx(3)) / 2, y = cy(5); [...LINE, ...NEAR].forEach(([r, c]) => pop(g, A4[r]![c]!, r, c, q)); if (q < 0.9) { light(g, x, y, 300, "255,120,110", 0.95 * (1 - clamp(q / 0.6))); ring(g, x, y, q, { r: 230, colour: "#FFE0DC", w: 9, life: 0.6 }); sparks(g, x, y, q, { n: 60, speed: 420, life: 0.85, size: 5, colours: ["#fff", "#FF4A58", "#FF9AA2", "#FFE0B0"], seed: 5 }); for (let i = 0; i < 12; i++) { const a = i * 0.55, d = 210 * outCubic(clamp(q / 0.7)); if (q < 0.7) within(g, () => { g.globalAlpha = 1 - q / 0.7; g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + 120 * q * q); g.rotate(q * 6 + i); drawCutGem(g as any, 1, 0, 0, 13); }); } } }
    if (land) fallen(g, ENDA.moves, (t - F) / 0.42);
    finger(e, t, S1, [cx(a1[1]), cy(a1[0])], [cx(b1[1]), cy(b1[0])]); finger(e, t, S2, [cx(b2[1]), cy(b2[0])], [cx(a2[1]), cy(a2[0])]); finger(e, t, S3, [cx(a3[1]), cy(a3[0])], [cx(b3[1]), cy(b3[0])]); void outBack; void line;
  },
};

// ------------------------------------------------------------------------- B: hold it up
const QB = ["gsb", "bpg", "psgbe", "bpgse", "bspgr", "esb", "bgp"], B0: Grid = ["pbeseps", "sgrgrbp", "bpgsgeb", "gserebg", "ebsesgp", "psbbgbs", "gbpgpsg", "sgbpsbe"];
const HB = 0.35, SB = 0.8, LET = 2.55, POP = 0.16, FALLT = 0.3, H = 3; const sw: [[number, number], [number, number]] = [[5, 5], [5, 4]];
const phases = (() => { let g = swapped(B0, sw[0], sw[1]), q = QB; const out: { at: number; before: Grid; gone: [number, number][]; after: Grid; moves: Move[]; q0: string[]; q1: string[] }[] = []; const run = (at: number, gone: [number, number][], held: number) => { const s = settle(g, gone, q, held); out.push({ at, before: g, gone, after: s.grid, moves: s.moves, q0: q, q1: s.queues }); g = s.grid; q = s.queues; }; run(SB + 0.16, [[5, 2], [5, 3], [5, 4]], H); run(1.5, [[4, 2], [4, 3], [4, 4]], H); run(2.02, [[3, 2], [3, 3], [3, 4]], H); run(LET - POP, [], -1); run(LET + 0.42, [[5, 2], [5, 3], [5, 4], [4, 2], [4, 3], [4, 4]], -1); return out; })();
const B = {
  from: 22, secs: 4.0, at: [0.6, 1.02, 1.56, 2.35, 2.72, 3.06], score: (t: number) => 58 + phases.filter((p) => p.gone.length && t >= p.at).reduce((n, p) => n + p.gone.length, 0),
  draw: (e: Env) => {
    const t = e.t, i = phases.filter((p) => t >= p.at).length - 1, p = phases[i], q = p ? t - p.at : 0, sl = t > SB && t < SB + 0.16;
    let grid = p ? (q < POP ? p.before : p.after) : t >= SB + 0.16 ? swapped(B0, sw[0], sw[1]) : B0; const falling = !!p && q >= POP && q < POP + FALLT, hide: [number, number][] = p ? [...(q < POP ? p.gone : falling ? p.moves.map((m) => [m.b, m.c] as [number, number]) : [])] : sl ? [...sw] : [];
    const held = t > HB && t < LET; if (held) hide.push(...Array.from({ length: 8 }, (_, r) => [r, H] as [number, number]));
    const g = board(e, grid, p ? (q < POP ? p.q0 : p.q1) : QB, hide);
    if (sl) sliding(g, B0, sw[0], sw[1], smooth(seg(t, SB, SB + 0.16)));
    if (held) { const k = outCubic(seg(t, HB, HB + 0.15)), y0 = G.y, low = Math.max(...Array.from({ length: 8 }, (_, r) => r).filter((r) => r < 5 && grid[r]![H] !== "."), 0); within(g, () => { const gr = g.createLinearGradient(0, y0, 0, cy(low) + G.h / 2); gr.addColorStop(0, "rgba(255,226,150,.05)"); gr.addColorStop(1, `rgba(255,226,150,${0.3 * k})`); g.fillStyle = gr; g.fillRect(cx(H) - G.w / 2, y0, G.w, cy(low) + G.h / 2 - y0); }); Array.from({ length: 8 }, (_, r) => r).forEach((r) => { const ch = grid[r]![H]!; if (ch === "." || (p && q < POP && p.gone.some(([a, b]) => a === r && b === H)) || hidden(p, q, r)) return; gem(g, ch, cx(H), cy(r) - (r < 5 ? 2 * k : 0)); }); line(g, [[cx(H) - 23, cy(low) + G.h / 2 + 1], [cx(H) + 23, cy(low) + G.h / 2 + 1]], "#FFE9A8", 4, { glow: 14, a: k }); }
    if (falling) fallen(g, p!.moves, q > 0 ? (q - POP) / FALLT : 0);
    phases.forEach((f) => f.gone.forEach(([r, c]) => pop(g, f.before[r]![c]!, r, c, t - f.at))); if (t > LET + 0.42) for (const r of [4, 5]) light(g, cx(3), cy(r), 170, "255,220,150", 0.8 * (1 - clamp((t - LET - 0.42) / 0.5)));
    finger(e, t, SB, [cx(5), cy(5)], [cx(4), cy(5)]); if (t > HB - 0.1 && t < LET + 0.2) thumb(e.o, cx(H), 52 + cy(1) + 6, 1, { a: 1 - clamp((t - LET) / 0.2) });
  },
};
const hidden = (p: (typeof phases)[number] | undefined, q: number, r: number) => { void p; void q; void r; return false; };

// ------------------------------------------------------------------------- C: reach into the tray
const QC = ["sbg", "pge", "epb", "pse", "gpb", "bse", "egb"], QC2 = ["sbg", "pge", "ppb", "pse", "geb", "bse", "egb"], C0: Grid = ["bgsebgs", "gsebgpe", "epgsepb", "sbbgbes", "pgsbpge", "esgpgbs", "bpegspg", "gsbsebp"], R1 = 0.75, SW = 1.6;
void QC2; const TY = (p: number) => G.tray.y + G.tray.h * [0.7, 0.425, 0.17][p]!, TR = (p: number) => Math.min(G.w * [0.3, 0.262, 0.228][p]!, G.tray.h * [0.3, 0.262, 0.228][p]! * 0.55 * 0.94);
const QF = ["sbg", "pge", "pgb", "psb", "ges", "bse", "egb"], QS = ["sbg", "pge", "gpb".replace("g", "e"), "pse", "gpb", "bse", "egb"];
const cs: [[number, number], [number, number]] = [[4, 3], [3, 3]], C1 = swapped(C0, cs[0], cs[1]), QN = QS.map((q, i) => (i === 2 ? "peb" : q)), D1 = settle(C1, [[3, 1], [3, 2], [3, 3], [3, 4]].slice(0, 4) as [number, number][], QN.map((q, i) => (i === 2 ? "peb" : q)));
void QF; const TOP: [number, number][] = [[0, 1], [0, 2], [0, 3]], D2 = settle(D1.grid, TOP, D1.queues), CL2 = SW + 0.75;
const Cc = {
  from: 22, secs: 3.7, at: [0.45, 0.82, 1.35, 1.86, 2.18, 2.42], score: (t: number) => (t >= CL2 ? 58 : t >= SW + 0.16 ? 50 : 46),
  draw: (e: Env) => {
    const t = e.t, k = smooth(seg(t, R1, R1 + 0.25)), swapQ = t > R1 && t < R1 + 0.25, sl = t > SW && t < SW + 0.16, p1 = t - SW - 0.16, p2 = t - CL2, gone1: [number, number][] = [[3, 1], [3, 2], [3, 3], [3, 4]];
    // The tray: the emerald at the foot of the third column and the pink over it change places.
    const q0 = QS, q = p2 >= POP ? D2.queues : p1 >= POP ? D1.queues : t >= R1 + 0.25 ? QN : q0, f1 = p1 >= POP && p1 < POP + 0.36, f2 = p2 >= POP && p2 < POP + 0.36;
    const grid = p2 >= POP ? D2.grid : p1 >= POP ? D1.grid : t >= SW + 0.16 ? C1 : C0, hide = f2 ? D2.moves.map((m) => [m.b, m.c] as [number, number]) : p2 >= 0 && p2 < POP ? TOP : f1 ? D1.moves.map((m) => [m.b, m.c] as [number, number]) : p1 >= 0 && p1 < POP ? gone1 : sl ? cs : [];
    const g = board(e, grid, swapQ ? q0.map((v, i) => (i === 2 ? ".." + v.slice(2) : v)) : q, hide);
    if (swapQ) { const bow = 13 * Math.sin(k * Math.PI); drawCutGem(g as any, kind("e"), cx(2) - bow, lerp(TY(0), TY(1), k), lerp(TR(0), TR(1), k)); drawCutGem(g as any, kind("p"), cx(2) + bow, lerp(TY(1), TY(0), k), lerp(TR(1), TR(0), k)); }
    if (t > R1 - 0.15 && t < SW + 0.3) { const a = clamp((t - R1 + 0.15) * 8) * (1 - seg(t, SW + 0.1, SW + 0.3)); block(g, cx(2) - G.w * 0.47, G.tray.y + 6, G.w * 0.94, G.tray.h - 16, 9, null, `rgba(255,232,160,${a})`, 2.4); if (t > R1 + 0.25) for (const c of [1, 2, 3]) light(g, cx(c), TY(0), 32, RGB[5]!, 0.7 * a); }
    if (sl) sliding(g, C0, cs[0], cs[1], smooth(seg(t, SW, SW + 0.16))); gone1.forEach(([r, c]) => pop(g, C1[r]![c]!, r, c, p1)); if (f1) fallen(g, D1.moves, (p1 - POP) / 0.36);
    if (p1 > POP + 0.2 && p2 < 0) TOP.forEach(([r, c]) => light(g, cx(c), cy(r), 48, "140,240,255", 0.7)); TOP.forEach(([r, c]) => pop(g, "p", r, c, p2)); if (p2 >= 0) { light(g, cx(2), cy(0), 190, "150,240,255", 0.8 * (1 - clamp(p2 / 0.5))); ring(g, cx(2), cy(0), p2, { r: 150, colour: "#BFF6FF" }); } if (f2) fallen(g, D2.moves, (p2 - POP) / 0.36);
    finger(e, t, R1 + 0.05, [cx(2), TY(0) + 2], [cx(2), TY(1) + 2]); finger(e, t, SW, [cx(3), cy(4)], [cx(3), cy(3)]);
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

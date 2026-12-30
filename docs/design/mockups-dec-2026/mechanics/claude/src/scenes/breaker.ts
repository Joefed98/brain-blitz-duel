import { type Env, type P, type Scene, along, clamp, curve, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
import { BRK_BRICK_H, BRK_BRICK_W, BRK_ROW_PITCH, BRK_WALL_Y, brkWallXOf } from "../../../../../../../src/lib/arcade/breaker";
import { arcView } from "../../../../../../../src/lib/arcade/breakerArc.renderer";
/** One figure a brick: 0 none, 1 glass, 2 tougher, 3 toughest. */
type Wall = string[]; type Cell = [number, number]; const COL = ["#FF2E63", "#FF6B3D", "#FFB928", "#74EE45", "#0CE6BB", "#25DAFF", "#5E74FF", "#C45CFF", "#FF47B8"], K = 390 / 420, H = 792;
const without = (w: Wall, cells: Cell[]) => w.map((row, r) => [...row].map((v, c) => (cells.some(([a, b]) => a === r && b === c) ? "0" : v)).join(""));
const yOf = (e: Env, v: number) => arcView(e.s, H / K).y(v) * K, inv = (e: Env, y: number) => { let a = 0, b = 900; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (yOf(e, m) < y) a = m; else b = m; } return (a + b) / 2; };
const cx = (e: Env, c: number) => (brkWallXOf(e.s) + (c + 0.5) * BRK_BRICK_W) * K, cy = (e: Env, r: number) => yOf(e, BRK_WALL_Y + r * BRK_ROW_PITCH) + (BRK_BRICK_H * K) / 2, BW = BRK_BRICK_W * K, BH = BRK_BRICK_H * K, PAD = H - 72.5;
interface Ball { p: P; d?: P; gold?: boolean }
/** `era` a lower number each time the picture should forget what it saw (so a slab that breaks loose is not drawn as broken). */
function court(e: Env, w: Wall, o: { pad: number; balls: Ball[]; settle?: number; era?: number; quiet?: boolean }) {
  // The game's own word for a long chain is left out: these strips show the move, not the praise.
  if (!document.getElementById('mech-quiet')) document.head.insertAdjacentHTML('beforeend', '<style id="mech-quiet">.feel-callout{display:none!important}</style>');
  const s = e.s; s.maxHp ??= []; e.mem.max ??= w.join("").split("").map(Number); s.bricks = w.join("").split("").map(Number); s.maxHp = e.mem.max.map((v: number) => Math.max(1, v)); s.gold = Array(81).fill(0); s.gild = Array(81).fill(0); s.slide = []; s.slideAt = []; s.lv16 = { ...s.lv16, slideRows: 0 };
  s.lives = 4; s.capsules = []; s.queue = []; s.charged = 0; s.hold = 0; s.held = 0; s.fire = 0; s.beam = 0; s.cleared = false; s.out = 0; s.endedTick = 0; s.dry = 0; s.settle = o.settle ?? 0; s.settleX = o.pad / K; s.paddleX = o.pad / K; s.chain = 0;
  s.balls = o.balls.map((b) => ({ x: Math.round((b.p[0] / K) * 256), y: Math.round(inv(e, b.p[1]) * 256), vx: Math.round((b.d?.[0] ?? 0.3) * 2000), vy: Math.round((b.d?.[1] ?? -1) * 2000), spam: 0, d: 0, c: b.gold ? 1 : 0, l: 0 }));
  if (!e.mem.fresh) { e.mem.fresh = 1; s.tick = 9e8; e.base(s); }
  s.tick = 3000 - 700 * (o.era ?? 0) + Math.round(e.t * 60); e.base(s); return e.w;
}
const at = (pts: P[], k: number): Ball => { const a = along(pts, clamp(k)), b = along(pts, clamp(k) + 0.004), z = along(pts, clamp(k) - 0.004), l = Math.hypot(b.x - z.x, b.y - z.y) || 1; return { p: [a.x, a.y], d: [(b.x - z.x) / l, (b.y - z.y) / l] }; };
const hold = (e: Env, x: number, a = 1) => thumb(e.o, x, 806, 1, { a });
const path = (w: CanvasRenderingContext2D, pts: P[], k: number, rgb: string, a: number) => { const p = Array.from({ length: 28 }, (_, i) => along(pts, Math.max(0, k - 0.5) + Math.min(k, 0.5) * (i / 27))).map((q) => [q.x, q.y] as P); for (let i = 1; i < p.length; i++) line(w, [p[i - 1]!, p[i]!], rgb, 1 + 5 * (i / p.length), { a: a * (i / p.length), cap: "round" } as any); };

// ------------------------------------------------------------------------- A: the wall comes down
const A0: Wall = ["112111211", "111100021", "101000010", "001111111", "001211121", "001112111", "001111211", "000211110", "000011000"], NECK: Cell = [2, 7], ROOT: Cell = [2, 7];
const slab: Cell[] = []; A0.forEach((row, r) => { if (r >= 3) [...row].forEach((v, c) => { if (v !== "0") slab.push([r, c]); }); });
const HA = 1.1, LA = 2.0; void ROOT;
const A = {
  from: 20, secs: 3.9, at: [0.35, 0.95, 1.25, 1.62, 2.06, 2.7], walk: true, score: (t: number) => (t >= LA ? 96 : t >= HA ? 59 : 58),
  draw: (e: Env) => {
    const t = e.t, cut = t >= HA, W1 = without(A0, [NECK]), W2 = without(W1, slab);
    // Up the gap on the left, along under the ceiling, and into the neck.
    const p1: P[] = [[62, PAD - 12], [50, 470], [58, 190]], p0 = [[62, PAD - 12], [26, 330], [64, 128], [cx(e, 6.35), cy(e, 2) + 3]] as P[], p2 = [[cx(e, 6.35), cy(e, 2) + 3], [120, 142], [28, 262], [104, PAD - 12], [70, 420]] as P[]; void p1;
    const b = !cut ? at(p0, seg(t, 0.1, HA)) : at(p2, (t - HA) / 2.1), x = lerp(70, 104, smooth(seg(t, 1.5, 2.1)));
    // The slab's own picture, taken off the wall just before it goes.
    const y0 = cy(e, 3) - BH / 2 - 1, y1 = cy(e, 8) + BH / 2 + 2, x0 = cx(e, 2) - BW / 2, k = e.g.canvas.width / 390;
    if (cut && !e.mem.slab) { const s2 = e.t; court(e, W1, { pad: x, balls: [], era: 0.5 }); const m = document.createElement("canvas"); m.width = Math.round(390 * k); m.height = Math.round((y1 - y0) * k); const g = m.getContext("2d")!; g.beginPath(); for (const [r, c] of slab) g.rect((cx(e, c) - BW / 2) * k, (cy(e, r) - BH / 2 - 1 - y0) * k, BW * k, (BH + 2) * k); g.clip(); g.drawImage(e.g.canvas, 0, y0 * k, 390 * k, (y1 - y0) * k, 0, 0, m.width, m.height); e.mem.slab = m; e.t = s2; }
    const w = court(e, cut ? W2 : A0, { pad: x, balls: [b], era: cut ? 1 : 0 });
    if (cut && t < LA) { const q = (t - HA) / (LA - HA), dy = (H - 12 - y1) * q * q, tilt = 0.05 * Math.min(1, q * 1.6); within(w, () => { w.translate(cx(e, 5), (y0 + y1) / 2 + dy); w.rotate(tilt); w.shadowColor = "#7FA8FF"; w.shadowBlur = 18; w.drawImage(e.mem.slab, -cx(e, 5), -(y1 - y0) / 2, 390, y1 - y0); }); for (let i = 0; i < 16; i++) { const c = 2 + ((i * 5) % 7), xx = cx(e, c) + ((i * 13) % 30) - 15; line(w, [[xx, y0 + dy - 6], [xx, y0 + dy - 20 - 120 * q]], COL[3 + (i % 6)]!, 2, { a: 0.5 * q }); } if (q < 0.5) sparks(w, cx(e, 5), y0, t - HA, { n: 22, speed: 170, life: 0.6, size: 4, g: 600, spread: 6, colours: ["#fff", "#74EE45", "#FFB928"], seed: 2, square: true } as any); }
    if (cut) { ring(w, cx(e, 7), cy(e, 2), t - HA, { r: 90, colour: "#FFE08A" }); sparks(w, cx(e, 7), cy(e, 2), t - HA, { n: 16, speed: 240, life: 0.5, size: 4, colours: ["#fff", "#FFB928"], seed: 7, square: true } as any); }
    if (t >= LA) { const q = t - LA; light(w, cx(e, 5), H - 30, 300, "150,190,255", 0.9 * (1 - clamp(q / 0.6))); slab.forEach(([r, c], i) => sparks(w, cx(e, c), H - 14 - (8 - r) * 17, q, { n: 5, speed: 330, life: 0.9, size: 7, dir: -1.57, spread: 2.2, g: 760, colours: [COL[r]!, COL[r]!, "#fff"], seed: i, square: true } as any)); line(w, [[cx(e, 2) - 20, H - 22], [cx(e, 8) + 20, H - 22]], "#fff", 5 * (1 - clamp(q / 0.4)) + 0.1, { glow: 20, a: 1 - clamp(q / 0.4) }); }
    hold(e, x);
  },
};

// ------------------------------------------------------------------------- B: bend it
const B0: Wall = ["111111111", "121112110", "111111110", "233233230", "233323320", "011111100", "001121000", "000000000", "000000000"], MB = 0.8, IB = 1.66;
const chain: Cell[] = [[2, 6], [1, 5], [2, 4], [1, 3], [2, 2], [0, 7], [2, 1]];
const B = {
  from: 20, secs: 3.5, at: [0.45, 0.84, 1.2, 1.52, 1.95, 2.55], walk: true, score: (t: number) => 71 + 3 * chain.filter((_, i) => t >= IB + 0.02 + i * 0.13).length,
  draw: (e: Env) => {
    const t = e.t, gone = chain.filter((_, i) => t >= IB + 0.02 + i * 0.13), w0 = without(B0, gone), X = (c: number) => cx(e, c), Y = (r: number) => cy(e, r);
    const inP = [[150, 330], [252, PAD - 12]] as P[], bend = curve([[252, PAD - 12], [340, 560], [378, 400], [377, 262], [362, 175], [X(6) + 12, Y(2) + 4]] as P[], 60), hop = [[X(6) + 12, Y(2) + 4], ...chain.slice(1).map(([r, c]) => [X(c), Y(r) + (r === 2 ? -11 : 11)] as P), [X(3), Y(1) + 10]] as P[];
    const b = t < MB ? at(inP, seg(t, 0.15, MB)) : t < IB ? at(bend, outMix(seg(t, MB, IB))) : at(hop, (t - IB) / (0.13 * 7)), x = t < MB - 0.16 ? 178 : lerp(178, 292, seg(t, MB - 0.16, MB + 0.09));
    const w = court(e, w0, { pad: x, balls: [t < IB ? b : { ...b, gold: false }] });
    if (t > MB - 0.12 && t < MB + 0.4) { const a = 1 - seg(t, MB + 0.1, MB + 0.4); for (let i = 0; i < 6; i++) line(w, [[x - 46 - 6 * i, PAD - 6 + i * 2.6], [x - 90 - ((i * 37) % 50), PAD - 6 + i * 2.6]], "#7FF6FF", 2, { a: 0.7 * a }); }
    if (t > MB && t < IB + 0.4) { const k = outMix(seg(t, MB, IB)), a = 1 - seg(t, IB, IB + 0.4); path(w, bend, k, "#5FF3FF", 0.85 * a); if (t < IB) for (let i = 0; i < 3; i++) { const q = t * 26 + i * 2.09; line(w, [[b.p[0] + Math.cos(q) * 13, b.p[1] + Math.sin(q) * 13], [b.p[0] + Math.cos(q + 0.9) * 15, b.p[1] + Math.sin(q + 0.9) * 15]], "#fff", 2, { a: 0.85 }); } }
    ring(w, 252, PAD - 10, t - MB, { r: 60, colour: "#7FF6FF" }); hold(e, x, 1);
  },
};
const outMix = (k: number) => k;

// ------------------------------------------------------------------------- C: strike it
const C0: Wall = ["111111111", "112111211", "111111111", "121111112", "111121111", "211111121", "111211111", "111111111", "000000000"], MC = 0.95, UP = 0.42;
const col4: Cell[] = [[7, 5], [6, 5], [5, 5], [4, 5], [3, 5], [2, 5]];
const Cc = {
  from: 20, secs: 3.0, at: [0.5, 0.86, 0.97, 1.2, 1.44, 1.95], walk: true, score: (t: number) => 34 + 4 * col4.filter((_, i) => t >= MC + 0.26 + i * 0.045).length,
  draw: (e: Env) => {
    const t = e.t, gone = col4.filter((_, i) => t >= MC + 0.26 + i * 0.045), w0 = without(C0, gone), x = 196, lift = 20 * (t < MC ? smooth(seg(t, MC - 0.07, MC)) : 1 - smooth(seg(t, MC + 0.03, MC + 0.2)));
    const end: P = [cx(e, 5) - 2, cy(e, 1) + 14], b = t < MC ? at([[262, 300], [x, PAD - 30]], seg(t, 0.1, MC)) : t < MC + 0.56 ? { ...at([[x, PAD - 30], end], seg(t, MC, MC + 0.52)), gold: true } : at([end, [270, 480], [232, 640]], (t - MC - 0.56) / 1.3); void UP;
    const k = e.g.canvas.width / 390; if (!e.mem.pad) { court(e, C0, { pad: x, balls: [], settle: 99, era: 2 }); const m = document.createElement("canvas"); m.width = 96 * k; m.height = 20 * k; m.getContext("2d")!.drawImage(e.g.canvas, (x - 48) * k, (PAD - 11) * k, 96 * k, 20 * k, 0, 0, m.width, m.height); e.mem.pad = m; }
    const up = lift > 0.5, w = court(e, w0, { pad: up ? -200 : x, balls: [b] });
    if (up) { within(w, () => { light(w, x, PAD - lift, 90, "255,210,58", 0.8); w.beginPath(); w.moveTo(x - 41, PAD - lift + 7); w.lineTo(x - 33, PAD - lift - 7); w.lineTo(x + 33, PAD - lift - 7); w.lineTo(x + 41, PAD - lift + 7); w.closePath(); w.clip(); w.drawImage(e.mem.pad, x - 48, PAD - 11 - lift, 96, 20); }); for (const d of [-30, -12, 12, 30]) line(w, [[x + d, PAD - lift + 12], [x + d, PAD + 16]], "#FFD23A", 2.4, { a: 0.7 }); }
    if (t >= MC) { ring(w, x, PAD - 28, t - MC, { r: 120, colour: "#FFF0B0", w: 6 }); light(w, x, PAD - 28, 150, "255,220,110", 0.9 * (1 - clamp((t - MC) / 0.3))); sparks(w, x, PAD - 28, t - MC, { n: 26, speed: 320, life: 0.45, size: 4, dir: -1.57, spread: 2.6, colours: ["#fff", "#FFD23A"], seed: 4 }); }
    if (t < MC + 0.9 && t >= MC) { const a = 1 - seg(t, MC + 0.5, MC + 0.9); line(w, [[x, PAD - 30], b.gold ? b.p : end], "#FFD23A", 5, { a: 0.4 * a, glow: 14 }); }
    hold(e, x + 60, 0.0); if (t > MC - 0.1 && t < MC + 0.24) thumb(e.o, 300, 640, 1, { a: 1 - seg(t, MC + 0.08, MC + 0.24) }); void outCubic;
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

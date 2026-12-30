import { type Env, type P, type Scene, clamp, disc, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
import { bfCells } from "../../../../../../../src/lib/arcade/blockfall";
type C = CanvasRenderingContext2D;
const Q = 37, X0 = 10, Y0 = 47, cx = (c: number) => X0 + c * Q, cy = (r: number) => Y0 + r * Q, RIM = ["", "#FF4FD8", "#A6FF3A", "#FFB02E", "#36E2F5", "#FF5A5A", "#A57CFF", "#FFFFFF"];
/** The foot of the well, one string a row, last row last. */
type Rows = string[]; const cell = (rows: Rows, r: number, c: number) => Number(rows[r - (20 - rows.length)]?.[c] ?? 0) || 0;
interface Piece { shape: number; turn: number; x: number; y: number }
interface Loose { v: number; c: number; r: number; lit?: number }
/** The real well. The blocks that move between squares are the game's own, copied off a spare frame of it. */
function well(e: Env, rows: Rows, o: { piece?: Piece | null; queue?: number[]; loose?: Loose[]; clear?: { at: number; rows: number[] }; lines: number; hold?: number }) {
  const s = e.s; s.ended = 0; s.queue = o.queue ?? [1, 5, 4, 0, 6]; s.hold = o.hold ?? 0; s.lines = o.lines; s.tick = 1500 + Math.round(e.t * 60);
  if (!e.mem.art) { s.board = Array(220).fill(0); for (let v = 1; v <= 7; v++) s.board[(2 + 10) * 10 + v] = v; s.chain = { phase: 0, rows: [], groups: [], wait: 0 }; s.cleared = []; e.base(s); const k = e.g.canvas.width / 390; e.mem.art = [1, 2, 3, 4, 5, 6, 7].map((v) => { const m = document.createElement("canvas"); m.width = m.height = Math.round(Q * k); m.getContext("2d")!.drawImage(e.g.canvas, cx(v) * k, cy(10) * k, Q * k, Q * k, 0, 0, m.width, m.height); return m; }); }
  s.board = Array(220).fill(0); for (let r = 0; r < 20; r++) for (let c = 0; c < 10; c++) s.board[(r + 2) * 10 + c] = cell(rows, r, c);
  s.chain = o.piece ? null : { phase: 0, rows: [], groups: [], wait: 0 }; if (o.piece) s.piece = { shape: o.piece.shape, turn: o.piece.turn, x: o.piece.x, y: Math.round(o.piece.y) + 2 };
  s.cleared = o.clear && e.t >= o.clear.at ? o.clear.rows.map((r) => r + 2) : []; s.clearTick = o.clear ? 1500 + Math.round(o.clear.at * 60) : -99; e.base(s);
  const g = e.o; g.translate(0, 52); (o.loose ?? []).forEach((b) => draw(e, g, b)); return g;
}
const draw = (e: Env, g: C, b: Loose) => { light(g, cx(b.c) + Q / 2, cy(b.r) + Q / 2, Q * 1.2, "180,220,255", 0.14); within(g, () => { g.drawImage(e.mem.art[b.v - 1], cx(b.c), cy(b.r), Q, Q); if (b.lit) { g.globalAlpha = b.lit; g.fillStyle = "#fff"; g.fillRect(cx(b.c) + 1, cy(b.r) + 1, Q - 2, Q - 2); } }); };
const cells = (p: Piece, r = p.y): Loose[] => bfCells(p.shape, p.turn).map(([i, j]) => ({ v: p.shape + 1, c: p.x + i, r: r + j }));
const streak = (g: C, p: Piece, from: number, to: number, a: number) => { if (a <= 0) return; const cs = new Set(bfCells(p.shape, p.turn).map(([i]) => p.x + i)); within(g, () => { g.globalCompositeOperation = "lighter"; for (const c of cs) { const gr = g.createLinearGradient(0, cy(from), 0, cy(to)); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, RIM[p.shape + 1]!); g.globalAlpha = 0.55 * a; g.fillStyle = gr; g.fillRect(cx(c), cy(from), Q, cy(to) - cy(from)); } }); };
const press = (e: Env, x: number, y: number, a: number, trail?: P[]) => { if (a > 0) within(e.o, () => { e.o.setTransform(e.o.getTransform().translate(0, -52)); thumb(e.o, x, y, 1, { a, trail }); }); };

// ------------------------------------------------------------------------- A: tip the well
const G0: Rows = ["0000500000", "0660550200", "0633050220", "0436644555", "4436440773", "1111066773", "2205577333", "2255470644"];
const pack = (r: string) => r.replace(/0/g, "").padEnd(10, "0"), G1 = G0.map(pack), TIP = 0.75, DR = 2.55, LK = 2.72, CL = 2.76;
const A = {
  from: 25, secs: 4.4, at: [0.4, 0.86, 1.08, 1.6, 2.6, 2.86], score: (t: number) => (t >= CL ? 112 : 94),
  draw: (e: Env) => {
    const t = e.t, tip = smooth(seg(t, TIP - 0.1, TIP + 0.15)) * (1 - smooth(seg(t, 1.3, 1.6))), moving = t > TIP && t < 1.45;
    const loose: Loose[] = []; if (moving) G0.forEach((row, i) => { let n = 0; [...row].forEach((v, c) => { if (v === "0") return; const to = n++, d = c - to; const k = clamp(((t - TIP) * (t - TIP) * 26) / Math.max(0.01, d)); loose.push({ v: Number(v), c: lerp(c, to, k), r: 12 + i }); }); });
    const y = t < DR ? Math.floor(1 + (t - 1.45) * 4) : lerp(5, 16 - 0, clamp((t - DR) / (LK - DR))), bar: Piece = { shape: 0, turn: 1, x: 7, y: t < DR ? y : Math.round(y) }; void y;
    const done = t >= CL, after = [...["0000000000", "0000000000", "0000000000", "0000000000"], ...G1.slice(0, 4)];
    const locked = t >= LK && !done, tee: Piece = { shape: 2, turn: 0, x: 3, y: Math.floor(1 + t * 3) }, bx = 9 - bfCells(0, 1)[0]![0]; bar.x = bx;
    const g = well(e, moving ? [] : done ? after : locked ? [...G1.slice(0, 4), ...G1.slice(4).map((r) => r.slice(0, 9) + "1")] : t < TIP ? G0 : G1, { lines: done ? 22 : 18, queue: t < 1.45 ? [0, 5, 4, 1, 6] : [5, 4, 1, 6, 2], piece: t < 0.7 ? tee : t >= 1.45 && t < LK ? { ...bar, y: t < DR ? Math.floor(1 + (t - 1.45) * 4) : Math.round(lerp(5, 16, clamp((t - DR) / (LK - DR)))) } : t >= 3.3 ? { shape: 5, turn: 0, x: 3, y: Math.floor((t - 3.3) * 4) } : null, loose, clear: { at: CL, rows: [16, 17, 18, 19] } });
    if (tip > 0.01) { const src = (e.mem.cp ??= document.createElement("canvas")); const cv = e.g.canvas; src.width = cv.width; src.height = cv.height; src.getContext("2d")!.drawImage(cv, 0, 0); }
    if (moving) for (let i = 0; i < 26; i++) { const r = 12 + ((i * 7) % 80) / 10, x = 390 - ((t * 900 + i * 97) % 430); line(g, [[x, cy(r)], [x + 60, cy(r)]], "#BFEFFF", 1.6, { a: 0.5 * tip }); }
    if (tip > 0) { light(g, 10, 620, 190, "80,220,255", 0.5 * tip); for (let i = 0; i < 4; i++) sparks(g, 14, cy(12.5 + i * 2), (t * 2 + i * 0.13) % 0.4, { n: 5, speed: 150, life: 0.4, size: 2.4, dir: 0, spread: 2, colours: ["#fff", "#36E2F5"], seed: i }); }
    if (t > TIP - 0.18 && t < TIP + 0.35) { const k = outCubic(seg(t, TIP - 0.1, TIP + 0.15)), a = 1 - seg(t, TIP + 0.2, TIP + 0.35); for (const yy of [400, 482]) press(e, lerp(300, 120, k), yy, a, [[300, yy]]); }
    if (t > DR - 0.1 && t < DR + 0.25) press(e, 300, lerp(520, 640, outCubic(seg(t, DR - 0.08, DR + 0.08))), 1 - seg(t, DR + 0.1, DR + 0.25), [[300, 520]]);
    if (t >= DR && t < DR + 0.4) streak(g, bar, 4, 16, 1 - (t - DR) / 0.4); if (t >= CL) light(g, 195, cy(18), 260, "190,240,255", 0.7 * (1 - clamp((t - CL) / 0.5)));
  },
};

// ------------------------------------------------------------------------- B: leave it hanging
const H0: Rows = ["6000000400", "6660000443", "5520000773", "2250000773"], PIN = 0.8, O1 = 1.6, O2 = 2.35, GO = 3.0, DN = 3.22, HR = 8, FX = (r: string) => r;
const BAR = { shape: 0, turn: 0, x: 3 };
const stackAt = (d: number, n: number): Loose[] => [...Array.from({ length: 4 }, (_, i) => ({ v: 1, c: 3 + i, r: HR + d })), ...(n > 0 ? [[3, -1], [4, -1], [3, -2], [4, -2]] : []).map(([c, r]) => ({ v: 2, c: c!, r: HR + r! + d })), ...(n > 1 ? [[5, -1], [6, -1], [5, -2], [6, -2]] : []).map(([c, r]) => ({ v: 2, c: c!, r: HR + r! + d }))];
const B = {
  from: 25, secs: 4.4, at: [0.45, 0.92, 1.5, 2.4, 3.1, 3.42], score: (t: number) => (t >= DN + 0.05 ? 96 : 84),
  draw: (e: Env) => {
    const t = e.t, n = t >= O2 ? 2 : t >= O1 ? 1 : 0, d = t < GO ? 0 : (19 - HR) * clamp((t - GO) / (DN - GO)) ** 2, done = t >= DN + 0.05;
    const falling: Piece | null = t < PIN ? { ...BAR, y: Math.min(HR - 1, Math.floor(2 + t * 7)) } : null, o = (from: number, x: number): Loose[] => cells({ shape: 1, turn: 0, x, y: 0 }, Math.min(HR - 2, Math.floor(from)));
    const g = well(e, done ? ["0000000000", "0000000000", "0000000000", H0[0]!].map(FX) : H0, { lines: done ? 17 : 14, piece: falling, queue: t < PIN ? [1, 1, 5, 4] : [1, 5, 4, 2], loose: done ? [] : [...(t >= PIN ? stackAt(d, n) : []), ...(t > PIN + 0.25 && t < O1 ? o((t - PIN - 0.25) * 10, 3) : []), ...(t > O1 + 0.2 && t < O2 ? o((t - O1 - 0.2) * 12, 5) : [])], clear: { at: DN + 0.05, rows: [17, 18, 19] } });
    if (t >= PIN && t < GO + 0.3) { const a = 1 - clamp((t - GO) / 0.3), k = outCubic(clamp((t - PIN) / 0.15)); for (const [x, s] of [[cx(3), -1], [cx(7), 1]] as const) { const yy = cy(HR) + Q / 2, off = lerp(26, 0, k); within(g, () => { g.globalAlpha = a; light(g, x + s * 6, yy, 40, "255,220,120", 0.7); line(g, [[x + s * (5 + off), yy - 15], [x + s * (13 + off), yy - 15], [x + s * (13 + off), yy + 15], [x + s * (5 + off), yy + 15]], "#FFE28A", 3.4, { glow: 12 }); }); } ring(g, cx(5), cy(HR) + Q / 2, t - PIN, { r: 100, colour: "#FFE28A" }); }
    if (d > 0 && !done) streak(g, { shape: 1, turn: 0, x: 3, y: 0 }, HR, HR + d - 2, 0.8), streak(g, { shape: 1, turn: 0, x: 5, y: 0 }, HR, HR + d - 2, 0.8);
    if (done) { light(g, 195, cy(18.5), 260, "190,240,255", 0.7 * (1 - clamp((t - DN) / 0.5))); sparks(g, 195, cy(18.5), t - DN, { n: 40, speed: 380, life: 0.7, size: 3, colours: ["#fff", "#A6FF3A", "#FF4FD8"], seed: 4 }); }
    if (t > PIN - 0.15 && t < PIN + 0.45) press(e, 300, 560, 1 - seg(t, PIN + 0.3, PIN + 0.45)); if (t > GO - 0.12 && t < GO + 0.25) press(e, cx(5), cy(HR) + 52 + 26, 1 - seg(t, GO + 0.05, GO + 0.25));
  },
};

// ------------------------------------------------------------------------- C: drive it in
const K0: Rows = ["0000000000", "0060000044", "6660000440", "5513442277", "5520443377", "2255013366"], FL = 1.0, HIT = 1.17, CX = 3;
// The hole is in the second row up, under one amber square.
const Cc = {
  from: 25, secs: 3.4, at: [0.4, 0.95, 1.1, 1.22, 1.42, 2.1], score: (t: number) => (t >= HIT + 0.22 ? 68 : 60),
  draw: (e: Env) => {
    const t = e.t, k = outCubic(clamp((t - HIT) / 0.12)), bx = CX - bfCells(0, 1)[0]![0], done = t >= HIT + 0.22, bar: Piece = { shape: 0, turn: 1, x: bx, y: 0 };
    const top = t < FL ? Math.floor(0 + t * 3.4) : Math.min(13, Math.round(lerp(3, 13, clamp((t - FL) / (HIT - FL))))), hit = t >= HIT && !done, dig = K0.map((r, i) => (i === 3 ? r.slice(0, CX) + "0" + r.slice(CX + 1) : r)), jolt = t > HIT && t < HIT + 0.3 ? 5 * Math.sin((t - HIT) * 60) * (1 - (t - HIT) / 0.3) : 0;
    const settled = ["0000000000", "0000000000", "0001000000", "0061000044", "6661000440", K0[5]!].map((r) => r);
    const g = well(e, done ? settled : hit ? dig : K0, { lines: done ? 13 : 11, piece: t < HIT ? { ...bar, y: top } : t > 2.2 ? { shape: 4, turn: 0, x: 3, y: Math.floor((t - 2.2) * 4) } : null, queue: t < 2.2 ? [4, 2, 5, 1] : [2, 5, 1, 6], loose: hit ? [{ v: Number(K0[3]![CX]), c: CX, r: 17 + k, lit: 0.6 * (1 - k) }, ...[0, 1, 2, 3].map((i) => ({ v: 1, c: CX, r: 13 + i + k, lit: 0.5 * (1 - k) }))] : [], clear: { at: HIT + 0.22, rows: [17, 18] } });
    if (t > FL && t < HIT + 0.35) streak(g, bar, 3, Math.min(14, top + 1), 1 - clamp((t - HIT) / 0.35));
    if (t >= HIT) { const p: P = [cx(CX) + Q / 2, cy(17.5)]; ring(g, p[0], p[1], t - HIT, { r: 130, colour: "#fff", w: 6 }); light(g, p[0], p[1], 150, "255,230,190", 0.9 * (1 - clamp((t - HIT) / 0.3))); sparks(g, p[0], p[1], t - HIT, { n: 26, speed: 300, life: 0.6, size: 3, dir: -1.57, spread: 2.4, colours: ["#fff", "#FFB02E", "#FF4FD8"], seed: 6 }); const q = clamp((t - HIT) / 0.1) * (1 - clamp((t - HIT - 0.2) / 0.15)); for (const [dx, dy] of [[-1.6, -0.5], [-1.2, 0.8], [1.7, -0.6], [1.4, 0.7]]) line(g, [p, [p[0] + dx! * 20 * q, p[1] + dy! * 26 * q], [p[0] + dx! * 44 * q, p[1] + dy! * 40 * q]], "#fff", 2, { a: q }); }
    void jolt; if (t > FL - 0.12 && t < FL + 0.3) press(e, 300, lerp(440, 640, outCubic(seg(t, FL - 0.08, FL + 0.08))), 1 - seg(t, FL + 0.14, FL + 0.3), [[300, 440]]); void disc;
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

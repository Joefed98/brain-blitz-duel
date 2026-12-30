import { type Env, type P, type Scene, along, clamp, curve, disc, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
import { bubCellX, bubCellY, BUB_R } from "../../../../../../../src/lib/arcade/bubble";
import { reefLayout } from "../../../../../../../src/lib/arcade/bubbleReef.renderer";
type C = CanvasRenderingContext2D; type Cell = [number, number];
/** 1 crab red, 2 star yellow, 3 fish green, 4 jelly blue, 5 shell violet, 9 chest */
type Reef = string[]; const L = reefLayout({ width: 390, height: 776 } as any), K = L.k, R = BUB_R * K, X = (x: number) => L.x + x * K, Y = (y: number) => L.y + y * K;
const at = (r: number, c: number): P => [bubCellX(r, c), bubCellY(r, 0)], GUN: P = [195, (L.gy - L.y) / K], RGB = ["", "255,80,90", "255,215,60", "60,230,150", "70,150,255", "185,110,255"];
const without = (g: Reef, cells: Cell[]) => g.map((row, r) => [...row].map((v, c) => (cells.some(([a, b]) => a === r && b === c) ? "0" : v)).join(""));
/** The real reef. Bubbles it does not know how to move are its own pictures, copied from a spare frame. */
function reef(e: Env, g: Reef, o: { roots: number[]; q: number[]; qi?: number; shot?: { v: number; p: P } | null; chests: number }) {
  const s = e.s; const put = (gr: Reef) => { s.grid = Array(200).fill(0); gr.forEach((row, r) => [...row].forEach((v, c) => { s.grid[r * 10 + c] = Number(v); })); };
  s.descents = 0; s.dead = s.cleared = false; s.endedTick = 0; s.boost = 2; s.swaps = 0; s.chests = o.chests; s.acted = 1;
  if (!e.mem.art) { s.tick = 1e9; put(["", "", "", "", "", "", "", "", "0102030405", ""]); s.roots = []; s.queue = [0, 0, 0]; s.queueAt = 0; s.flightColour = 0; e.base(s); const k = e.g.canvas.width / 390; e.mem.art = [1, 2, 3, 4, 5].map((v, i) => { const m = document.createElement("canvas"), n = Math.round(R * 2 * k), p = at(8, i * 2 + 1); m.width = m.height = n; const c = m.getContext("2d")!; c.beginPath(); c.arc(n / 2, n / 2, n / 2, 0, 7); c.clip(); c.drawImage(e.g.canvas, (X(p[0]) - R) * k, (Y(p[1]) - R) * k, n, n, 0, 0, n, n); void v; return m; }); }
  put(g); s.roots = o.roots; s.queue = [...o.q, 2, 4, 1, 3]; s.queueAt = o.qi ?? 0; s.flightColour = o.shot?.v ?? 0; if (o.shot) { s.x = Math.round(o.shot.p[0] * 256); s.y = Math.round(o.shot.p[1] * 256); } s.tick = 1500 + Math.round(e.t * 60); e.base(s); return e.w;
}
const ball = (e: Env, v: number, p: P, a = 1, size = 1) => { const c = e.w, r = R * size; light(c, X(p[0]), Y(p[1]), r * 1.8, RGB[v]!, 0.35 * a); within(c, () => { c.globalAlpha = a; c.drawImage(e.mem.art[v - 1], X(p[0]) - r, Y(p[1]) - r, r * 2, r * 2); }); };
const flash = (e: Env, p: P, age: number, rgb: string, r = 120) => { if (age < 0) return; light(e.w, X(p[0]), Y(p[1]), r * 1.3, rgb, 0.8 * (1 - clamp(age / 0.45))); ring(e.w, X(p[0]), Y(p[1]), age, { r, colour: `rgb(${rgb})` }); };
/** Drag back from the gun, as the game does, and let go. */
const pull = (e: Env, t: number, go: number, dir: P) => { if (t < go - 0.6 || t > go + 0.2) return; const k = smooth(seg(t, go - 0.5, go - 0.12)), x = X(GUN[0]) + dir[0] * 90 * k, y = 52 + Y(GUN[1]) + dir[1] * 62 * k; thumb(e.o, x, y, 1, { a: 1 - seg(t, go, go + 0.2) }); };

// ------------------------------------------------------------------------- A: the current
const A0: Reef = ["5500000042", "110000031", "2430000334", "130000022", "2420001133", "3112000424"[0] + "11200042", "0022400039", "009300091", "0000000002"];
const lA: Cell[] = []; A0.forEach((row, r) => [...row].forEach((v, c) => { if (v !== "0" && c < 5 && !(r === 6 && c > 5)) lA.push([r, c]); }));
const FA = 0.95, HA = 1.95, pA = curve([GUN, [212, 440], [228, 330], [226, 245], [196, 176], [148, 132], at(0, 2)] as P[], 60), BAND: P = [118, 262];
const A = {
  from: 12, secs: 3.9, at: [0.5, 1.28, 1.62, 1.9, 2.2, 2.75], walk: true, score: (t: number) => (t >= HA ? 98 : 42),
  draw: (e: Env) => {
    const t = e.t, k = seg(t, FA, HA), done = t >= HA, f = along(pA, k), w = reef(e, done ? without(A0, lA) : A0, { roots: done ? [8] : [0, 8], q: [5, 1, 3], qi: t >= FA ? 1 : 0, chests: done ? 3 : 2, shot: t > FA && !done ? { v: 5, p: [f.x, f.y] } : null });
    // The current: streaks of small air blowing right to left, in one steady band.
    const [b0, b1] = BAND; within(w, () => { const gr = w.createLinearGradient(0, Y(b0), 0, Y(b1)); gr.addColorStop(0, "rgba(190,245,255,0)"); gr.addColorStop(0.5, "rgba(190,245,255,.13)"); gr.addColorStop(1, "rgba(190,245,255,0)"); w.fillStyle = gr; w.fillRect(0, Y(b0), 390, Y(b1) - Y(b0)); w.beginPath(); w.rect(0, 0, 390, 776); lA.forEach(() => 0); });
    for (let i = 0; i < 26; i++) { const h = (i * 0.618) % 1, y = lerp(b0 + 8, b1 - 8, h), sp = 150 + 90 * Math.sin(h * Math.PI), x = 400 - ((t * sp + i * 137) % 440), wob = 4 * Math.sin(x / 34 + i); const len = 26 + 30 * h; line(w, [[X(x), Y(y + wob)], [X(x + len / 2), Y(y + 4 * Math.sin((x + len / 2) / 34 + i))], [X(x + len), Y(y + 4 * Math.sin((x + len) / 34 + i))]], "#E6FCFF", 1.5, { a: 0.4 }); disc(w, X(x), Y(y + wob), 2.6, "#F4FEFF", { a: 0.7 }); }
    if (t > FA && t < HA + 0.35) { const a = 1 - seg(t, HA, HA + 0.35), pts = Array.from({ length: 24 }, (_, i) => along(pA, k * (i / 23))).map((p) => [X(p.x), Y(p.y)] as P); line(w, pts, "#C9B2FF", 7, { a: 0.22 * a }); line(w, pts, "#FFFFFF", 2, { a: 0.6 * a }); }
    flash(e, at(0, 1), t - HA, "200,150,255", 130); pull(e, t, FA, [-0.16, 1]);
  },
};

// ------------------------------------------------------------------------- B: knock on
const B0: Reef = ["0123400055", "013200024", "0221300033", "012300041", "0013150024", "001100023", "0000000092", "000000039"];
const TIP: Cell = [4, 5], rB: Cell[] = []; B0.forEach((row, r) => [...row].forEach((v, c) => { if (v !== "0" && c >= 7) rB.push([r, c]); }));
const own: Cell[] = [[4, 4], [5, 3], [5, 2], [4, 2]]; const FB = 0.9, HB = 1.5, LB = 1.95, tip = at(...TIP), end: P = at(0, 7), hit: P = [tip[0] - 16, tip[1] + 30], back = at(...TIP);
const B1 = without(B0, [TIP]);
const B = {
  from: 12, secs: 3.7, at: [0.5, 1.3, 1.56, 1.8, 2.06, 2.55], walk: true, score: (t: number) => (t >= LB ? 104 : t >= HB + 0.1 ? 59 : 54),
  draw: (e: Env) => {
    const t = e.t, k = seg(t, FB, HB), struck = t >= HB, settled = t >= HB + 0.1, landed = t >= LB; void back;
    let g = struck ? B1 : B0; if (settled) g = without(g, own); if (landed) g = without(g, rB);
    const w = reef(e, g, { roots: landed ? [2] : [2, 8], q: [1, 3, 4], qi: t >= FB ? 1 : 0, chests: landed ? 3 : 1, shot: t > FB && !settled ? { v: 1, p: struck ? [lerp(hit[0], tip[0], outCubic(seg(t, HB, HB + 0.1))), lerp(hit[1], tip[1], outCubic(seg(t, HB, HB + 0.1)))] : [lerp(GUN[0], hit[0], k), lerp(GUN[1], hit[1], k)] } : null });
    if (struck && !landed) { const q = seg(t, HB, LB), p: P = [lerp(tip[0], end[0], q), lerp(tip[1], end[1], q)]; line(w, [[X(lerp(tip[0], p[0], 0.2)), Y(lerp(tip[1], p[1], 0.2))], [X(p[0]), Y(p[1])]], "#D9C2FF", 12, { a: 0.35 }); line(w, [[X(tip[0]), Y(tip[1])], [X(p[0]), Y(p[1])]], "#fff", 2.4, { a: 0.7 }); ball(e, 5, p); }
    if (t >= HB && t < HB + 0.5) { const c: P = [(hit[0] + tip[0]) / 2, (hit[1] + tip[1]) / 2]; flash(e, c, t - HB, "255,255,255", 70); sparks(w, X(c[0]), Y(c[1]), t - HB, { n: 18, speed: 260, life: 0.4, size: 3, dir: -1, spread: 1.8, colours: ["#fff", "#C7F5FF"], seed: 3 }); }
    flash(e, at(0, 8), t - LB, "200,150,255", 140); pull(e, t, FB, [0.02, 1]);
  },
};

// ------------------------------------------------------------------------- C: catch one
const C0: Reef = ["0330001144", "044000211", "0423000324", "022000043", "0131000320", "033000011", "0149000500", "044000000"], MINE: Cell = [7, 2];
const sec: Cell[] = []; C0.forEach((row, r) => [...row].forEach((v, c) => { if (v !== "0" && c < 5 && r > 0) sec.push([r, c]); })); const all: Cell[] = [[0, 1], [0, 2], ...sec];
const FC = 0.65, HC = 1.2, CT = 1.62, IN = 1.86, F2 = 2.45, H2 = 2.9, blueR: Cell[] = [[0, 8], [0, 9]], rC: Cell[] = []; C0.forEach((row, r) => [...row].forEach((v, c) => { if (v !== "0" && c >= 6) rC.push([r, c]); }));
const C1 = C0.map((r) => r), mineRow = 7, mineAt: P = [at(7, 2)[0] + 4, at(7, 2)[1]]; void MINE; void blueR;
const wall: P = [390 - 22 - BUB_R, 330], topR: P = at(0, 7); const C0b = ["0330001104"].concat(C1.slice(1)); void topR; void C0b;
const pBank: P[] = [GUN, [350, 330], [313, 128]], fallTop = (age: number): P => [mineAt[0] + 14 * age, mineAt[1] + 0.5 * 700 * age * age];
const Cc = {
  from: 12, secs: 4.3, at: [0.4, 1.4, 1.62, 2.2, 2.72, 3.15], walk: true, score: (t: number) => (t >= H2 ? 120 : t >= HC ? 88 : 60),
  draw: (e: Env) => {
    const t = e.t, a = t >= HC, b = t >= H2, first = seg(t, FC, HC), hitP = at(1, 2), k2 = seg(t, F2, H2), g0 = ["0330001155", ...C0.slice(1, 7), "000000000"], g = b ? g0.map(() => "0") : a ? without(g0, all) : g0;
    const sp = along(pBank, k2), w = reef(e, b ? g.map((r) => r) : g, { roots: b ? [] : a ? [8] : [1, 8], q: t >= F2 ? [2, 1, 3] : a ? [2, 1, 3] : [3, 2, 1], qi: 0, chests: a ? 2 : 1, shot: t > FC && !a ? { v: 3, p: [lerp(GUN[0], hitP[0] + 30, first), lerp(GUN[1], hitP[1] - 6, first)] } : t > F2 && !b ? { v: 5, p: [sp.x, sp.y] } : null });
    if (t < F2) { const age = t - HC, free = fallTop(Math.max(0, Math.min(CT, t) - HC)), q = smooth(seg(t, CT, IN)), p: P = t < HC ? mineAt : t < CT ? free : [lerp(free[0], GUN[0], q), lerp(free[1], GUN[1], q) - 60 * Math.sin(q * Math.PI)]; void age; ball(e, 5, p, 1, lerp(1, 1.18, q)); if (t > CT) { ring(w, X(free[0]), Y(free[1]), t - CT, { r: 74, colour: "#fff" }); if (q < 1) line(w, [[X(free[0]), Y(free[1])], [X(p[0]), Y(p[1])]], "#DCC6FF", 5, { a: 0.5 }); } if (t > CT - 0.08 && t < CT + 0.2) thumb(e.o, X(free[0]), 52 + Y(free[1]), 1, { a: 1 - seg(t, CT + 0.06, CT + 0.2) }); }
    if (t > IN) flash(e, GUN, t - IN, "200,150,255", 80); flash(e, at(0, 8), t - H2, "200,150,255", 150); flash(e, hitP, t - HC, "90,240,170", 90); pull(e, t, FC, [0.35, 0.9]); pull(e, t, F2, [-0.62, 0.8]); void rC;
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

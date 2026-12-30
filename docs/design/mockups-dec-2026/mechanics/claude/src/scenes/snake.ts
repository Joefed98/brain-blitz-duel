import { type Env, type P, type Scene, clamp, disc, lerp, light, line, outCubic, ring, rnd, seg, smooth, sparks, thumb, within } from "../kit";
const COLS = 19, CX = 390 / 19, CY = 776 / 34;
const cell = (c: number, r: number) => r * COLS + c;
const at = (k: number): P => [((k % COLS) + 0.5) * CX, (Math.floor(k / COLS) + 0.5) * CY];
/** "5,33 U11 R10": the squares the comet runs through. */
function route(from: string): number[] {
  const [a, ...legs] = from.split(" "), [c0, r0] = a!.split(",").map(Number) as [number, number], out = [cell(c0, r0)]; let c = c0, r = r0;
  for (const l of legs) for (let i = 0; i < Number(l.slice(1)); i++) { if (l[0] === "U") r--; if (l[0] === "D") r++; if (l[0] === "L") c--; if (l[0] === "R") c++; out.push(cell(c, r)); }
  return out;
}
const DIR = (a: number, b: number) => (b === a - COLS ? 0 : b === a + 1 ? 1 : b === a + COLS ? 2 : 3);
function set(e: Env, o: { stars: number[]; gold?: number; rocks?: number[]; warps?: number[] }) {
  const s = e.s; s.tick = 1400 + Math.round(e.t * 60); s.lp.singles = [...o.stars]; s.lp.group = []; s.lp.gold = o.gold ?? -1; s.rocks = o.rocks ?? []; s.warps = o.warps ?? []; s.rockWarn = -1; s.rockSlots = s.rockSlots.map((q: any) => ({ ...q, tick: 9e8 })); s.rockSlot = 0; s.showerWarn = []; s.showerCells = []; s.lp.mark = null; s.stunTo = 0; s.lp.safe = 0; s.dead = false; s.lp.done = 0;
  return s;
}
const body = (s: any, path: number[], n: number, len: number) => { const h = clamp(Math.floor(n), 1, path.length - 1), b = path.slice(Math.max(0, h - len + 1), h + 1).reverse(); s.body = b; s.dir = s.nextDir = DIR(path[h - 1]!, path[h]!); s.lp.trail = 30; s.sinceMove = 0; return h; };
const bead = (e: Env, x: number, y: number, k = 1, hot = 0.4) => { const g = e.w; light(g, x, y, 26, "255,170,40", 0.42 * k); const G = g.createRadialGradient(x - 3, y - 4, 1, x, y, 10.6); G.addColorStop(0, "#FFFBE2"); G.addColorStop(0.35, hot > 0.6 ? "#FFF0A0" : "#FFD85A"); G.addColorStop(1, "#E98A10"); disc(g, x, y, 10.2, G, { a: k }); };
const swipe = (e: Env, t: number, t0: number, x: number, y: number, dx: number, dy: number) => { const k = seg(t, t0 - 0.08, t0 + 0.16); if (t < t0 - 0.1 || t > t0 + 0.3) return; const p: P = [x + dx * smooth(k), y + dy * smooth(k)]; thumb(e.o, p[0], p[1], 1, { trail: [[x, y], [lerp(x, p[0], 0.5), lerp(y, p[1], 0.5)], p], a: 1 - seg(t, t0 + 0.18, t0 + 0.3) }); };
const pop = (e: Env, k: number, age: number, gold = false) => { const [x, y] = at(k); ring(e.w, x, y, age, { r: 26, life: 0.35, colour: gold ? "#FFD95E" : "#D8F4FF", w: 3 }); sparks(e.w, x, y, age, { n: gold ? 18 : 9, speed: 110, life: 0.45, size: 2.4, seed: k, colours: gold ? ["#FFF6C8", "#FFC93D"] : ["#fff", "#A9E4FF"] }); };

// ------------------------------------------------------------------------------ A: throw the loop
const RA = route("2,33 U11 R10 D5 L5 U13 L4 U14"), SP = 10.5, LEAD = 13;
const HIT = 36;                                   // the step on which the loop closes
const IN = [cell(9, 24), cell(10, 24), cell(9, 25)], LINE = [cell(8, 18), cell(11, 17), cell(9, 15), cell(12, 13), cell(8, 12), cell(10, 10), cell(11, 8)], GOLD = cell(10, 13), ROCK = cell(9, 4);
const A = {
  from: 12, secs: 5.8, at: [0.45, 1.75, 2.42, 2.95, 3.5, 4.3], score: (t: number) => { const c = (HIT - LEAD) / SP; return 60 + (t > c ? 9 : 0) + LINE.filter((k) => t > c + 0.2 + (24.5 - Math.floor(k / COLS)) / 15).length * 6 + (t > c + 0.95 ? 10 : 0); },
  draw: (e: Env) => {
    const t = e.t, close = (HIT - LEAD) / SP, n = LEAD + t * SP, fly = Math.max(0, t - close - 0.16), up = Math.min(fly * 15 + Math.min(1, fly * 4), 19.4), broke = close + 0.16 + 18.4 / 15;
    const passed = (k: number) => t > close + 0.16 && Math.floor(k / COLS) + 0.6 > 24.5 - up;
    const s = set(e, { stars: [...(t < close ? IN : []), ...LINE.filter((k) => !passed(k)), cell(15, 27), cell(2, 7), cell(16, 4)], gold: passed(GOLD) ? -1 : GOLD, rocks: [...(t < broke ? [ROCK] : []), cell(15, 12), cell(4, 24)] });
    const len = t < close ? 34 : 13 + Math.min(16, Math.floor((t - close) * SP) ), full = RA;
    if (t < close) body(s, full, n, len);
    else { // the loop has left the tail: the old tail joins on behind the head
      const old = full.slice(0, 16), now = full.slice(HIT, Math.floor(n) + 1), b = [...old, ...now].slice(-len).reverse(); s.body = b; s.dir = s.nextDir = DIR(b[1]!, b[0]!); s.lp.trail = 8; }
    e.base(s);
    const g = e.w, loop = full.slice(17, HIT + 1);
    if (t >= close) {
      const dy = -up * CY, m: P = [9.5 * CX + CX / 2, 25 * CY + dy], k = 1 - seg(t, broke, broke + 0.12);
      if (k > 0) {
        for (let q = 1; q < 5; q++) within(g, () => { g.globalAlpha = 0.16 / q * clamp(up / 3); for (const c of loop) { const [x, y] = at(c); if (Math.floor(c / COLS) >= 26 || q === 1) disc(g, x, y + dy + q * 17, 9 - q, "#FF9A2E"); } });
        within(g, () => { g.globalCompositeOperation = "lighter"; const G = g.createRadialGradient(m[0], m[1], 10, m[0], m[1], 90); G.addColorStop(0, "rgba(255,190,80,0.05)"); G.addColorStop(1, "rgba(255,150,40,0.2)"); g.fillStyle = G; g.fillRect(7.5 * CX, 22.5 * CY + dy, 5 * CX, 5 * CY); });
        loop.forEach((c) => { const [x, y] = at(c); bead(e, x, y + dy, k, t - close < 0.2 ? 1 : 0.4); });
        if (t - close < 0.3) light(g, m[0], m[1], 150, "255,230,150", 0.7 * (1 - (t - close) / 0.3));
      } else { loop.forEach((c, i) => { const [x, y] = at(c); sparks(g, x, y + dy, t - broke, { n: 5, speed: 150, life: 0.8, size: 4, seed: i }); }); }
      IN.forEach((c) => pop(e, c, t - close));
      for (const c of [...LINE, GOLD]) pop(e, c, t - (close + 0.16 + (24.5 - Math.floor(c / COLS) - 0.6) / 15), c === GOLD);
      if (t > broke) { const [x, y] = at(ROCK), q = t - broke; ring(g, x, y, q, { r: 80, life: 0.5 }); light(g, x, y, 120, "255,200,120", 0.8 * (1 - clamp(q / 0.4))); for (let i = 0; i < 12; i++) { const a = rnd(i) * 6.28, v = (60 + 110 * rnd(i + 9)) * outCubic(clamp(q / 0.9)); disc(g, x + Math.cos(a) * v * 0.7, y + Math.sin(a) * v * 0.7, (3 + 4 * rnd(i + 4)) * (1 - clamp(q / 1)), i % 2 ? "#9A7A5E" : "#6B523E"); } }
    }
    swipe(e, t, 0.95, 250, 640, 0, 70); swipe(e, t, 1.42, 270, 690, -70, 0); swipe(e, t, 1.9, 190, 700, 0, -80); swipe(e, t, 3.35, 220, 500, -70, 0);
  },
};

// ------------------------------------------------------------------------------ B: light the fuse
const RB = route("3,31 U7 R4 D4 R5 U7 L4 U5 R7 U6 L10 U5 R5 U3 R4 D6 L6 U9"), Bn = RB.length;
const BS = [cell(4, 27), cell(6, 26), cell(9, 27), cell(11, 23), cell(9, 20), cell(12, 17), cell(9, 15), cell(5, 11), cell(8, 11)], BG = cell(13, 15);
const Bx = {
  from: 12, secs: 5.8, at: [0.4, 1.15, 2.0, 3.0, 3.85, 4.4], score: (t: number) => 92 + BS.filter((k) => t > fuseAt(k)).length * 8 + (t > fuseAt(BG) ? 14 : 0),
  draw: (e: Env) => {
    const t = e.t, step = (q: number) => 62 + q * 7.2, h = Math.min(Bn - 1, Math.floor(step(t))), burnt = t < 1 ? 0 : (t - 1) * 19.5;
    // The crossing: the head meets its own bright tail and the loop drops out, so the flame has nothing left to climb.
    const cross = RB.findIndex((c, i) => RB.indexOf(c) !== i), first = RB.indexOf(RB[cross]!), snap = (cross - 62) / 7.2, cut = t >= snap;
    const s = set(e, { stars: [...BS.filter((k) => t < fuseAt(k)), cell(15, 25), cell(2, 16)], gold: t < fuseAt(BG) ? BG : -1, rocks: [cell(15, 30), cell(1, 21), cell(16, 9)] });
    const end = Math.floor(burnt);
    if (!cut) { s.body = RB.slice(Math.min(end, h - 3), h + 1).reverse(); s.lp.trail = 24; }
    else { s.body = [...RB.slice(Math.min(end, first), first), ...RB.slice(cross, h + 1)].slice(-14).reverse(); s.lp.trail = 6; s.lp.mark = { kind: "empty", tick: s.tick - Math.round((t - snap) * 60), cells: RB.slice(first, cross), stars: [], golds: [], extra: 0 }; }
    s.dir = s.nextDir = DIR(RB[h - 1]!, RB[h]!);
    e.base(s);
    const g = e.w;
    for (let i = Math.max(0, end - 9); i < Math.min(end, cut ? first : 999); i++) { const [x, y] = at(RB[i]!), k = 1 - (end - i) / 10; for (let q = 0; q < 3; q++) disc(g, x + (rnd(i * 5 + q + Math.floor(t * 20)) - 0.5) * 13, y - (1 - k) * 16 + (rnd(i * 9 + q) - 0.5) * 9, 9 * k * (0.5 + 0.5 * rnd(i + q)), ["#FF5A1E", "#FF9A2E", "#FFD85A"][q]!, { a: 0.7 * k }); }
    if (t > 1 && (!cut || end < first)) { const k = clamp(burnt, 0, Bn - 2), i = Math.floor(k), a = at(RB[i]!), b = at(RB[i + 1]!), x = lerp(a[0], b[0], k - i), y = lerp(a[1], b[1], k - i); light(g, x, y, 74, "255,150,50", 0.95); light(g, x, y, 28, "255,250,210", 1); sparks(g, x, y, (t * 2.3) % 0.4, { n: 14, speed: 150, life: 0.4, size: 3, seed: Math.floor(t * 6) }); disc(g, x, y, 8, "#FFFCE8", { glow: 14 }); }
    if (cut) { const [x, y] = at(RB[first]!); const q = t - Math.max(snap, 1 + first / 19.5); if (q > 0) { sparks(g, x, y, q, { n: 22, speed: 120, life: 0.7 }); ring(g, x, y, q, { r: 50 }); } }
    for (const c of [...BS, BG]) pop(e, c, t - fuseAt(c), c === BG);
    swipe(e, t, 1.0, 190, 660, 0, -90);
  },
};
/** When the flame, climbing the tail, comes beside a star. */
function fuseAt(k: number): number { const [x, y] = at(k); let i = RB.findIndex((c) => { const p = at(c); return Math.abs(p[0] - x) < 24 && Math.abs(p[1] - y) < 26; }); if (i < 0) i = 0; return 1 + (i + 0.5) / 19.5; }

// ------------------------------------------------------------------------------ C: cage the wanderer
const RC = route("4,33 U17 R11 D6 L4 D4 L4 U4 L6"), CSP = 10;
const Cx = {
  from: 12, secs: 6, at: [0.5, 1.5, 2.5, 3.35, 3.95, 4.3], score: (t: number) => (t < capC ? 74 : 99),
  draw: (e: Env) => {
    const t = e.t, n = 12 + t * CSP, cap = t >= capC;
    const s = set(e, { stars: [cell(2, 9), cell(8, 6), cell(15, 29), cell(16, 12), cell(1, 26)], rocks: [cell(12, 9), cell(3, 14)] });
    const loop = RC.slice(CF, CR);
    if (!cap) { body(s, RC, n, 60); s.lp.trail = 60; s.lp.bright = 48; }
    else { s.body = [...RC.slice(0, CF), ...RC.slice(CR, Math.min(RC.length, Math.floor(n) + 1))].slice(-16).reverse(); s.dir = s.nextDir = 3; s.lp.trail = 5; s.lp.mark = { kind: "capture", tick: s.tick - Math.round((t - capC) * 60), cells: loop, stars: [], golds: [], extra: 0 }; }
    e.base(s);
    const g = e.w, hops = WAY.filter((w) => w[0] <= t), i = Math.min(hops.length - 1, WAY.length - 2), a = WAY[i]!, b = WAY[i + 1]!, pos = (q: number): P => { let j = 0; while (j < WAY.length - 2 && WAY[j + 1]![0] <= q) j++; const A = WAY[j]!, B = WAY[j + 1]!, k = clamp((q - A[0]) / (B[0] - A[0])); return [lerp(A[1], B[1], k) * CX, lerp(A[2], B[2], k) * CY]; };
    void a; void b;
    if (!cap) {
      const [x, y] = pos(t);
      for (let q = 14; q > 0; q--) { const [u, v] = pos(Math.max(0, t - q * 0.028)); disc(g, u, v, 11 * (1 - q / 16), q > 7 ? "#2D8BFF" : "#7FE4FF", { a: 0.3 * (1 - q / 18) }); }
      light(g, x, y, 60, "120,220,255", 0.8); const G = g.createRadialGradient(x - 4, y - 5, 1, x, y, 15); G.addColorStop(0, "#FFFFFF"); G.addColorStop(0.45, "#BDF3FF"); G.addColorStop(1, "#2C9BE8"); disc(g, x, y, 13, G);
      for (const w of WAY.slice(1, -1)) { ring(g, w[1] * CX, w[2] * CY, t - w[0], { r: 34, life: 0.35, colour: "#BDF3FF", w: 3 }); sparks(g, w[1] * CX, w[2] * CY, t - w[0], { n: 8, speed: 100, life: 0.35, colours: ["#fff", "#8FE6FF"] }); }
    } else { const [x, y] = pos(capC), q = t - capC; for (const d of [0, 0.1, 0.22]) ring(g, x, y, q - d, { r: 130, life: 0.6, colour: "#BDF3FF", w: 6 }); light(g, x, y, 170, "150,230,255", 1 - clamp(q / 0.6)); sparks(g, x, y, q, { n: 46, speed: 260, life: 1.1, size: 4.4, colours: ["#fff", "#9FEAFF", "#3FA8FF", "#FFE07A"] }); }
    swipe(e, t, 0.45, 100, 640, 80, 0); swipe(e, t, 1.55, 260, 560, 0, 80); swipe(e, t, 2.15, 280, 640, -80, 0); swipe(e, t, 2.95, 200, 720, 0, -80);
  },
};
const CR = RC.findIndex((c, i) => RC.indexOf(c) !== i), CF = RC.indexOf(RC[CR]!), capC = (CR - 12) / CSP;
/** The wanderer: time, column, row. It runs straight and bounces off the tail. */
const WAY = [[0, 17.5, 27], [0.55, 14, 30.5], [1.2, 9.2, 25.8], [1.75, 13.2, 21.5], [2.0, 14.9, 19.5], [2.55, 10.4, 17.6], [3.0, 7.6, 21.3], [3.4, 9.4, 25.6], [9, 12, 20]] as const;
export default { a: A, b: Bx, c: Cx } satisfies Scene;
void line;

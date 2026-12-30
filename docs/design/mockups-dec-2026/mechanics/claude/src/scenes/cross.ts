import { type Env, type P, type Scene, along, clamp, curve, disc, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
// The astronaut's own pixels, read out of the game's file so that it can be turned as it floats.
import raw from "../../../../../../../src/lib/arcade/crossDocks.renderer.ts?raw";
type C = CanvasRenderingContext2D;
const SUIT = [...raw.split("const SUIT = [")[1]!.split("] as const")[0]!.matchAll(/"([^"]{22})"/g)].map((m) => m[1]!), INK: Record<string, string> = Object.fromEntries([...raw.split("const SUIT_INK")[1]!.split("};")[0]!.matchAll(/(\w): "(#\w{6})"/g)].map((m) => [m[1]!, m[2]!]));
let suit: HTMLCanvasElement | null = null;
const art = () => { if (!suit) { suit = document.createElement("canvas"); suit.width = 22; suit.height = SUIT.length; const c = suit.getContext("2d")!; SUIT.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") { c.fillStyle = INK[ch]!; c.fillRect(i, j, 1, 1); } })); } return suit; };
const man = (g: C, x: number, y: number, turn = 0, size = 1) => { light(g, x, y, 52, "76,140,255", 0.32); within(g, () => { g.imageSmoothingEnabled = false; g.translate(turn ? x : Math.round(x), turn ? y : Math.round(y)); g.rotate(turn); g.scale(2 * size, 2 * size); g.drawImage(art(), -11, -SUIT.length / 2); }); };
const BAY = ["#38E8FF", "#FF5CC0", "#FFD83C", "#A268FF", "#48F08C"], bayX = (i: number) => 14 + i * 74 + 33;
const crate = (g: C, i: number, x: number, y: number, turn = 0) => within(g, () => { light(g, x, y, 30, "255,255,255", 0.16); g.translate(x, y); g.rotate(turn); g.fillStyle = "#1a0c2c"; g.fillRect(-14, -14, 28, 28); g.fillStyle = BAY[i]!; g.fillRect(-13, -13, 26, 26); g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(-13, -13, 24, 2); g.fillRect(-13, -13, 2, 24); g.fillStyle = "rgba(20,0,50,.4)"; g.fillRect(-13, 11, 26, 2); g.fillRect(11, -13, 2, 26); g.fillStyle = "#fff"; g.beginPath(); const r = 7.6; if (i === 0) [[0, -r], [r, 0], [0, r], [-r, 0]].forEach(([a, b]) => g.lineTo(a!, b!)); else if (i === 1) { g.arc(0, 0, r, 0, 7); g.arc(0, 0, r * 0.45, 0, 7, true); } else if (i === 2) for (let n = 0; n < 10; n++) g.lineTo(Math.sin((n * Math.PI) / 5) * r * (n % 2 ? 0.46 : 1.1), 0.6 - Math.cos((n * Math.PI) / 5) * r * (n % 2 ? 0.46 : 1.1)); else if (i === 3) [[0, -r], [r, r * 0.9], [-r, r * 0.9]].forEach(([a, b]) => g.lineTo(a!, b!)); else { const q = r * 0.36; g.rect(-q, -r, q * 2, r * 2); g.rect(-r, -q, r * 2, q * 2); } g.fill(); });
// Where the rows stand on a 776 screen, by the game's own sum.
const kk = (776 - 640) / 152, at = (a: number, b: number) => a + (b - a) * kk, bays = at(18, 21), bayH = at(36, 44), upper = bays + bayH + at(4, 7) + 3, TR = at(37, 50.5), DK = at(35, 48), BL = at(62, 68), d2 = upper + TR * 3, b0 = d2 + DK, d1 = b0 + BL * 4, low = d1 + DK, pad = low + TR * 3;
const ROW: number[] = []; ROW[13] = bays + bayH / 2; for (let i = 0; i < 3; i++) { ROW[12 - i] = upper + TR * (i + 0.5); ROW[3 - i] = low + TR * (i + 0.5); } ROW[9] = d2 + DK / 2 - 8; ROW[4] = d1 + DK / 2 - 8; for (let i = 0; i < 4; i++) ROW[8 - i] = b0 + BL * (i + 0.5); ROW[0] = pad + 14;
/** One row: which way, how fast (px a second), how long a ship, how far apart, and where one ship's left edge is at a moment. */
interface Lane { dir: 1 | -1; v: number; w: number; gap: number; x: number; when: number; to?: number }
function space(e: Env, lanes: Record<number, Lane>, o: { docked?: number[]; flash?: number; carrying?: number; lives?: number } = {}) {
  const s = e.s; s.tick = 1200 + Math.round(e.t * 60); s.crossStart = 1200; s.crossings = 0; s.lives = o.lives ?? 3; s.dead = false; s.endedTick = 0; s.hop = 0; s.lane = 0; s.col = -40; s.drift = 0; s.hitTick = -1000; s.pauseUntil = 0;
  const ls = s.courses[0].lanes; for (const [r, l] of Object.entries(lanes)) { const L = ls[Number(r) - 1]; L.dir = l.dir; L.speed = Math.round((l.v / 60) * 256); L.period = Math.round(l.gap * 256); L.blockW = Math.round(l.w * 256); L.phase = Math.round((l.x - (l.dir * L.speed * l.when * 60) / 256) * 256); if (L.syms) L.syms = [l.to ?? 0, 3, 4, 1, 2].map((v, i, a) => (i && v === a[0] ? 0 : v)); }
  s.cargo = { ...s.cargo, carrying: o.carrying ?? -1, bays: (o.docked ?? []).reduce((n, b) => n | (1 << b), 0), protectUntil: 0 }; s.timetable = [{ bay: 1, from: 1900, to: 2300 }, { bay: 3, from: 2100, to: 2600 }, { bay: 4, from: 2300, to: 2700 }, { bay: 0, from: 2600, to: 3000 }, { bay: 2, from: 2000, to: 2200 }]; e.base(s); return e.w;
}
const puff = (g: C, x: number, y: number, age: number, seed = 1) => sparks(g, x, y, age, { n: 14, speed: 150, life: 0.5, size: 4, dir: 1.57, spread: 1.6, colours: ["#fff", "#9FF4FF", "#5CB8FF"], seed, square: true } as any);
const bank = (g: C, b: number, age: number) => { if (age < 0) return; const x = bayX(b), y = ROW[13]!; ring(g, x, y, age, { r: 90, colour: BAY[b]! }); light(g, x, y, 120, "255,255,255", 0.8 * (1 - clamp(age / 0.4))); sparks(g, x, y + 16, age, { n: 26, speed: 260, life: 0.7, size: 4, colours: ["#fff", BAY[b]!], seed: b + 3, square: true } as any); };

// ------------------------------------------------------------------------- A: push off
const PO = 1.0, LD = 3.05, p0: P = [92, ROW[4]!], p1: P = [bayX(2), ROW[13]! + 6], fly = (t: number): P => { const k = seg(t, PO, LD); return [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)]; };
const whenAt = (y: number) => PO + ((p0[1] - y) / (p0[1] - p1[1])) * (LD - PO);
/** A ship whose tail has just gone by as the astronaut gets to its row. */
const justGone = (r: number, dir: 1 | -1, v: number, w: number, gap: number, clear: number, to?: number): Lane => { const when = whenAt(ROW[r]!), x = fly(when)[0]; return { dir, v, w, gap, when, x: dir > 0 ? x + clear : x - clear - w, to }; };
const LA: Record<number, Lane> = { 1: { dir: 1, v: 70, w: 84, gap: 341, x: 120, when: 0 }, 2: { dir: -1, v: 95, w: 74, gap: 365, x: 60, when: 0 }, 3: { dir: 1, v: 120, w: 96, gap: 421, x: 240, when: 0 }, 5: justGone(5, 1, 56, 150, 262, 38, 1), 6: justGone(6, -1, 72, 120, 250, 38, 4), 7: justGone(7, 1, 60, 150, 270, 40, 0), 8: justGone(8, 1, 64, 140, 262, 38, 3), 10: justGone(10, -1, 150, 84, 358, 40), 11: justGone(11, 1, 130, 100, 408, 38), 12: justGone(12, -1, 165, 76, 418, 38) };
const A = {
  from: 18, secs: 4.1, at: [0.5, 0.95, 1.6, 2.2, 2.78, 3.2], score: (t: number) => (t >= LD ? 48 : 13),
  draw: (e: Env) => {
    const t = e.t, w = space(e, LA, { docked: t >= LD ? [2] : [] }), [x, y] = fly(t), a = Math.atan2(p1[0] - p0[0], p0[1] - p1[1]), ch = smooth(seg(t, 0.25, 0.85));
    if (t < PO) { const sq = 5 * ch; light(w, x, y + 30, 60 * ch, "120,240,255", 0.9 * ch); man(w, x - Math.sin(a) * sq, y + sq * 0.6, a * ch); crate(w, 2, x - 34, y - 4); thumb(e.o, x + 60 - 26 * ch, 52 + y + 70 * ch + 20, 1, { a: seg(t, 0.15, 0.3) }); if (ch > 0) for (let i = 0; i < 3; i++) line(w, [[x - 13 + i * 13, y + 38], [x - 13 + i * 13 - Math.sin(a) * 20 * ch, y + 38 + 24 * ch]], "#9FF4FF", 3, { a: 0.8 * ch, glow: 8 }); }
    else if (t < LD) { const turn = a + 0.5 * Math.sin((t - PO) * 2.2); for (let i = 1; i < 9; i++) { const q = fly(Math.max(PO, t - i * 0.075)); disc(w, q[0] + 4 * Math.sin(i), q[1] + 30, 4.4 - i * 0.4, "#9FE8FF", { a: 0.5 - i * 0.05 }); } line(w, [[x, y + 4], [x - 24, y + 42]], "#E8F4FF", 2, { a: 0.9 }); crate(w, 2, x - 27, y + 48, 0.35 * Math.sin(t * 3)); man(w, x, y, turn); puff(w, p0[0], p0[1] + 34, t - PO); for (const r of [5, 6, 7, 8, 10, 11, 12]) { const d = t - whenAt(ROW[r]!); if (d > -0.05 && d < 0.3) { const L = LA[r]!, sx = fly(whenAt(ROW[r]!))[0] + (L.dir > 0 ? 24 : -24); sparks(w, sx, ROW[r]!, d + 0.05, { n: 7, speed: 120, life: 0.3, size: 3, colours: ["#fff", "#FFE08A"], seed: r, square: true } as any); } } thumb(e.o, p0[0] + 34, 52 + p0[1] + 90, 1, { a: 1 - seg(t, PO, PO + 0.15) }); }
    else { bank(w, 2, t - LD); }
  },
};

// ------------------------------------------------------------------------- B: a line of crates
// Along the lower ships picking up, over the deck, and through the last three rows with the line swinging behind.
const pB = curve([[330, ROW[6]!], [300, ROW[7]!], [214, ROW[8]!], [150, ROW[9]!], [92, ROW[9]!], [70, ROW[10]!], [80, ROW[11]!], [126, ROW[12]! + 6], [bayX(1) + 36, ROW[12]! - 6], [bayX(2), ROW[12]! - 14], [bayX(3), ROW[12]! - 14], [bayX(4) + 6, ROW[12]! - 12]] as P[], 40);
const kB = (t: number) => 0.08 + 0.92 * seg(t, 0, 3.6), PICK = [0, 0.42, 0.95], DROP = [2.72, 3.1, 3.46], who = [1, 3, 4], BX = [1, 3, 4];
const LB: Record<number, Lane> = { ...LA, 5: { dir: 1, v: 40, w: 150, gap: 300, x: 60, when: 0, to: 0 }, 6: { dir: -1, v: 26, w: 140, gap: 300, x: 258, when: 0, to: 1 }, 7: { dir: -1, v: 26, w: 150, gap: 300, x: 236, when: 0.42, to: 3 }, 8: { dir: -1, v: 34, w: 140, gap: 290, x: 160, when: 0.95, to: 4 }, 10: { dir: 1, v: 150, w: 84, gap: 380, x: 128, when: 1.75, to: 0 }, 11: { dir: -1, v: 130, w: 100, gap: 390, x: 145, when: 2.05 }, 12: { dir: 1, v: 120, w: 76, gap: 520, x: -150, when: 2.3 } };
const drops = [2.62, 3.08, 3.48];
const B = {
  from: 18, secs: 4.2, at: [0.2, 1.05, 1.75, 2.15, 2.8, 3.55], score: (t: number) => 31 + drops.reduce((n, d, i) => n + (t >= d ? 12 + 6 * i : 0), 0),
  draw: (e: Env) => {
    const t = e.t, done = [2, 3, 4].filter((_, i) => t >= drops[i]!), w = space(e, LB, { docked: done }), here = along(pB, kB(t)); void DROP; void who; void BX;
    // The first picked is the last in line; each one swings after the one in front of it.
    const kinds = [2, 3, 4], held = kinds.map((k, i) => ({ k, i })).filter(({ i }) => t >= PICK[i]! && t < drops[i]!);
    const spots: P[] = held.map((_, n) => { const q = along(pB, Math.max(0, kB(t) - 0.062 - n * 0.048)); return [q.x, q.y + 6 * Math.sin(t * 5 + n)]; });
    let from: P = [here.x, here.y + 6]; spots.forEach((p) => { line(w, [from, p], "#E8F4FF", 2, { a: 0.95 }); from = p; }); held.forEach(({ k }, n) => crate(w, k, spots[n]![0], spots[n]![1], 0.18 * Math.sin(t * 4 + n)));
    man(w, here.x, here.y, 0.12 * Math.sin(t * 6)); drops.forEach((d, i) => bank(w, kinds[i]!, t - d)); PICK.forEach((p, i) => { if (i && t >= p) { const q = along(pB, kB(p)); ring(w, q.x, q.y, t - p, { r: 60, colour: BAY[kinds[i]!]! }); } });
  },
};

// ------------------------------------------------------------------------- C: hitch a ride
const h1 = 0.55, h2 = 1.75, h3 = 2.75, HOP = 0.2;
// Row 1 goes right, row 2 comes back left, row 3 right again; each has a flat back to land on.
const LC: Record<number, Lane> = { ...LA, 1: { dir: 1, v: 118, w: 104, gap: 420, x: 62, when: h1 + HOP }, 2: { dir: -1, v: 96, w: 104, gap: 440, x: 204, when: h2 + HOP }, 3: { dir: 1, v: 150, w: 96, gap: 470, x: -20, when: 1.4 }, 5: { ...LA[5]!, x: 40, when: h3 + 0.4, v: 30, to: 2 }, 6: { ...LA[6]!, when: 0, x: 220 }, 7: { ...LA[7]!, when: 0, x: 90 } };
const pos = (r: number, t: number) => LC[r]!.x + LC[r]!.dir * LC[r]!.v * (t - LC[r]!.when);
const C_ = {
  from: 18, secs: 3.8, at: [0.35, 0.66, 1.4, 1.86, 2.5, 3.1], score: (t: number) => (t >= h3 + HOP ? 25 : t >= h2 + HOP ? 19 : t >= h1 + HOP ? 16 : 13),
  draw: (e: Env) => {
    const t = e.t, w = space(e, LC), back = 24, x1 = (u: number) => pos(1, u) + 48, x2 = (u: number) => pos(2, u) + 56, y1 = ROW[1]! - back, y2 = ROW[2]! - back, hop = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 22 * Math.sin(k * Math.PI)];
    let p: P, turn = 0; const sx = 110; if (t < h1) p = [sx, ROW[0]!]; else if (t < h1 + HOP) p = hop([sx, ROW[0]!], [x1(h1 + HOP), y1], seg(t, h1, h1 + HOP)); else if (t < h2) p = [x1(t), y1]; else if (t < h2 + HOP) p = hop([x1(h2), y1], [x2(h2 + HOP), y2], seg(t, h2, h2 + HOP)); else if (t < h3) p = [x2(t), y2]; else p = hop([x2(h3), y2], [x2(h3) - 10, ROW[4]!], outCubic(seg(t, h3, h3 + HOP * 1.6)));
    const riding = (t > h1 + HOP && t < h2) || (t > h2 + HOP && t < h3); if (riding) { const r = t < h2 ? 1 : 2, d = LC[r]!.dir; turn = 0.09 * d; for (let i = 0; i < 5; i++) line(w, [[p[0] - d * (26 + i * 3), p[1] - 26 + i * 13], [p[0] - d * (54 + ((i * 17 + t * 200) % 26)), p[1] - 26 + i * 13]], "#DDF6FF", 2, { a: 0.6 }); }
    man(w, p[0], p[1], turn); for (const [a, r] of [[h1 + HOP, 1], [h2 + HOP, 2]] as const) if (t >= a) { const x = (r === 1 ? x1 : x2)(a); ring(w, x, ROW[r]! - 6, t - a, { r: 64, colour: "#C9FFF3" }); puff(w, x, ROW[r]! - 4, t - a, r); } puff(w, sx, ROW[0]! + 32, t - h1, 5); if (t >= h3 + HOP * 1.6) puff(w, p[0], p[1] + 30, t - h3 - HOP * 1.6, 8);
    for (const h of [h1, h2, h3]) if (t > h - 0.12 && t < h + 0.25) { const k = smooth(seg(t, h - 0.08, h + 0.06)); thumb(e.o, 300, 700 - 60 * k, 1, { trail: [[300, 700]], a: 1 - seg(t, h + 0.1, h + 0.25) }); }
  },
};
export default { a: A, b: B, c: C_ } satisfies Scene;

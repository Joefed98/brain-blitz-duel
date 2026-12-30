import { type Env, type P, type Scene, clamp, disc, lerp, light, outCubic, ring, rrect, seg, smooth, sparks, thumb, within } from "../kit";
import { courtAt } from "../../../../../../../src/lib/arcade/rallyCourt";
import { rallyTableCam } from "../../../../../../../src/lib/arcade/rallyTable.renderer";
import { rallyPaddleY } from "../../../../../../../src/lib/arcade/rally";
import * as attack from "../../../../../../../src/lib/arcade/rallyAttack";
import * as base from "../../../../../../../src/lib/arcade/rally";
const KINDS = { difficult: (({ ...attack, ...base } as any).RALLY_KIND_DIFFICULT ?? 13) as number };
type Leg = readonly [t0: number, a: P, t1: number, b: P];
const go = (legs: readonly Leg[], t: number): { x: number; y: number; vx: number } | null => { const l = legs.find((q) => t >= q[0] && t < q[2]); if (!l) return null; const k = (t - l[0]) / (l[2] - l[0]); return { x: lerp(l[1][0], l[3][0], k), y: lerp(l[1][1], l[3][1], k), vx: l[3][0] - l[1][0] }; };
interface Court { bat: P; w?: number; struck?: number; blue: ReturnType<typeof go>; golds: { b: ReturnType<typeof go>; lit?: boolean }[]; hits?: number; place?: [at: number, kind: number, x: number, setup?: number]; due?: boolean }
const PY = 784 - 88;
function court(e: Env, k: Court) {
  const s = e.s; s.tick = 1500 + Math.round(e.t * 60); s.relaunch = k.blue ? 0 : s.tick - 1; s.rot = 0; s.bumper = null; s.bumper2 = null; s.dead = false;
  const home = rallyPaddleY(s), off = k.bat[1] < home - 4, w = k.w ?? 84;
  s.paddleX = off ? -900 : k.bat[0]; s.aimX = s.paddleX; if (s.atk) s.atk.lv.paddleMin = w; s.lv.paddleStart = w; s.lv.paddleMin = w; s.atk.lv.paddleStart = w; s.atk.due = k.due ? [0] : [];
  if (k.blue) { s.x = k.blue.x * 256; s.y = k.blue.y * 256; s.vx = k.blue.vx; } else { s.x = 210 * 256; s.y = -900 * 256; }
  s.golds = k.golds.flatMap((g, i) => (g.b ? [{ x: g.b.x * 256, y: g.b.y * 256, vx: g.b.vx, vy: 1, spin: 0, spun: 0, ret: 1, lit: g.lit ? 1 : 0, fin: 1, id: i }] : []));
  s.hits = 10 + (k.hits ?? 0); s.goldHits = 6;
  if (k.place && e.t >= k.place[0]) { s.placeAt = 1500 + Math.round(k.place[0] * 60); s.placeKind = k.place[1]; s.placeX = k.place[2]; if (k.place[3] !== undefined) { s.struckTick = s.placeAt; s.struckLeft = k.place[3]; } } else s.placeAt = 0;
  e.base(s);
  const cam = rallyTableCam(420, 784, 776), at = (x: number, y: number) => courtAt(cam, x, y);
  if (off) bat(e, at(k.bat[0] - w / 2, k.bat[1]), at(k.bat[0] + w / 2, k.bat[1]), k.struck ?? 0);
  return { at, home };
}
function bat(e: Env, a: { x: number; y: number; s: number }, b: { x: number; y: number }, hit: number) {
  const g = e.w, w = b.x - a.x, h = 18 * a.s;
  within(g, () => { g.globalCompositeOperation = "lighter"; for (let i = 1; i < 6; i++) { rrect(g, a.x - i * 5, a.y - i * 4, w + i * 10, h + i * 8, 14); g.fillStyle = `rgba(44,236,244,${0.045 + hit * 0.07})`; g.fill(); } });
  rrect(g, a.x, a.y + 8 * a.s, w, h, h / 2); g.fillStyle = "rgba(14,106,102,0.85)"; g.fill();
  const G = g.createLinearGradient(0, a.y, 0, a.y + h); G.addColorStop(0, "#fff"); G.addColorStop(0.35, "#D0FBFF"); G.addColorStop(1, "#2CECF4"); rrect(g, a.x, a.y, w, h, h / 2); g.fillStyle = G; g.fill(); g.fillStyle = "#1CD0E0"; for (const x of [a.x + w * 0.1, a.x + w * 0.9 - 4]) g.fillRect(x, a.y, 4, h);
}
const hitAt = (e: Env, p: { x: number; y: number }, age: number, big = 1, gold = false) => { const c = gold ? "#FFE45E" : "#9FF6FF"; light(e.w, p.x, p.y, 90 * big, gold ? "255,215,90" : "120,240,255", 1 - clamp(age / 0.3)); ring(e.w, p.x, p.y, age, { r: 62 * big, life: 0.4, colour: c, w: 5 }); sparks(e.w, p.x, p.y, age, { n: 20 * big, speed: 260 * big, life: 0.45, size: 3.4, colours: ["#fff", c] }); };
const BLUE = 0; void BLUE;

// ----------------------------------------------------------------------- A: rush the net
const NET = 372, HITA = 1.12, TOP = 60;
const A = {
  from: 20, walk: true, secs: 4.4, at: [0.35, 0.92, 1.16, 1.5, 2.4, 3.05], score: (t: number) => (t < 1.48 ? 88 : 113),
  draw: (e: Env) => {
    aim(e); const t = e.t, home = rallyPaddleY(e.s);
    const gold: Leg[] = [[0, [90, 130], HITA, [236, NET - 8]], [HITA, [236, NET - 8], 1.48, [KX, TOP]], [1.48, [KX, TOP], 4.4, [330, 640]]];
    const blue: Leg[] = [[0, [270, 92], 1.0, [408, 250]], [1.0, [408, 250], 2.95, [66, home - 8]], [2.95, [66, home - 8], 4.4, [250, 230]]];
    const out = smooth(seg(t, 0.7, 0.95)), back = seg(t, 1.35, 2.75), x = t < 0.7 ? lerp(210, 232, t / 0.7) : lerp(lerp(232, 236, out), 78, smooth(back)), y = lerp(home, NET, out) + (home - NET) * smooth(back) * out;
    const q = court(e, { bat: [x, Math.min(home, y)], struck: 1 - clamp((t - HITA) / 0.2), blue: go(blue, t), golds: [{ b: go(gold, t), lit: t < 1.48 }], hits: t > 2.95 ? 1 : 0, place: [1.48, KD, KX], due: t < 1.48 }), g = e.w;
    if (t > 0.7 && t < 1.0) for (let i = 1; i < 7; i++) { const p = q.at(x, lerp(NET, home, (i / 7) * out)); light(g, p.x, p.y, 46, "60,230,255", 0.16); }
    if (t > HITA) { const p = q.at(236, NET); hitAt(e, p, t - HITA, 1.25); if (t < 1.5) { const a = q.at(236, NET), b = go(gold, t)!, c = q.at(b.x, b.y); within(g, () => { g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(255,220,90,0.55)"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); g.stroke(); }); } }
    if (t > 1.48) hitAt(e, q.at(KX, 40), t - 1.48, 1.7, true);
    if (t > 2.95) hitAt(e, q.at(66, home), t - 2.95, 0.9);
    const tx = q.at(x, home).x, lift = 96 * out * (1 - back); thumb(e.o, tx, 806 - lift, 1, { trail: t > 0.72 && t < 1.05 ? [[tx, 806], [tx, 806 - lift]] : [] });
  },
};

// ----------------------------------------------------------------------- B: the cannon
const CRASH = 1.62;
const Bx = {
  from: 20, walk: true, secs: 4.6, at: [0.4, 0.98, 1.4, 1.66, 2.0, 3.0], score: (t: number) => (t < 1.98 ? 63 : 93),
  draw: (e: Env) => {
    aim(e); const t = e.t, home = rallyPaddleY(e.s);
    const blue: Leg[] = [[0, [120, 330], 0.95, [250, home - 8]], [0.95, [250, home - 8], CRASH, [276, 356]], [CRASH, [276, 356], 2.35, [410, 250]], [2.35, [410, 250], 4.1, [190, home - 8]], [4.1, [190, home - 8], 5, [150, 300]]];
    const gold: Leg[] = [[0, [40, 176], CRASH, [262, 340]], [CRASH, [262, 340], 1.98, [KX, TOP]], [1.98, [KX, TOP], 4.6, [120, 560]]];
    const x = lerp(lerp(150, 238, smooth(seg(t, 0.1, 0.85))), 180, smooth(seg(t, 2.3, 3.8)));
    const q = court(e, { bat: [x, home], blue: go(blue, t), golds: [{ b: go(gold, t) }], hits: (t > 0.95 ? 1 : 0) + (t > 4.1 ? 1 : 0), place: [1.98, KD, KX] }), g = e.w;
    if (t > 0.95) hitAt(e, q.at(250, home), t - 0.95, 0.9);
    if (t > CRASH) { const p = q.at(269, 348), k = t - CRASH; hitAt(e, p, k, 1.7); hitAt(e, p, k - 0.05, 1.2, true); within(g, () => { g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - clamp(k / 0.22); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x + Math.cos(a) * 16, p.y + Math.sin(a) * 16); g.lineTo(p.x + Math.cos(a) * (40 + 60 * outCubic(clamp(k / 0.2))), p.y + Math.sin(a) * (40 + 60 * outCubic(clamp(k / 0.2)))); g.stroke(); } }); if (t < 2.02) { const b = go(gold, t); if (b) { const c = q.at(b.x, b.y); within(g, () => { g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(255,220,90,0.6)"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(c.x, c.y); g.stroke(); }); } } }
    if (t > 1.98) hitAt(e, q.at(KX, 40), t - 1.98, 2, true);
    thumb(e.o, q.at(x, home).x, 806, 1);
  },
};

// ----------------------------------------------------------------------- C: soft hands
const SOFT = 0.95;
const Cx = {
  from: 20, walk: true, secs: 5.8, at: [0.55, 1.05, 2.0, 2.85, 3.75, 5.1], score: (t: number) => (t < 2.85 ? 71 : t < 4.3 ? 86 : 106),
  draw: (e: Env) => {
    aim(e); const t = e.t, home = rallyPaddleY(e.s), setX = SETUP[1] + 22;
    // Drawn back as it lands, the bat takes the pace off: blue floats up the court, hangs, and comes back by itself.
    const fl = seg(t, SOFT, 5.0), blue = t < SOFT ? go([[0, [330, 120], SOFT, [210, home - 8]]], t) : t < 5.0 ? { x: lerp(210, 128, smooth(fl)), y: home - 8 - 270 * Math.sin(Math.PI * fl) ** 0.72, vx: -1 } : go([[5.0, [128, home - 8], 5.8, [200, 420]]], t);
    const gold: Leg[] = [[0, [90, 60], 2.0, [330, home - 8]], [2.0, [330, home - 8], 2.85, [setX, TOP]], [2.85, [setX, TOP], 3.7, [286, home - 8]], [3.7, [286, home - 8], 4.3, [KX, TOP]], [4.3, [KX, TOP], 5.9, [330, 560]]];
    const x = t < 1.1 ? lerp(260, 214, smooth(seg(t, 0, 0.9))) : t < 2.1 ? lerp(214, 330, smooth(seg(t, 1.2, 1.9))) : t < 3.8 ? lerp(330, 292, smooth(seg(t, 2.3, 3.5))) : lerp(292, 132, smooth(seg(t, 3.85, 4.85)));
    const give = Math.sin(Math.PI * seg(t, SOFT - 0.2, SOFT + 0.3));
    const q = court(e, { bat: [x, home], blue, golds: [{ b: go(gold, t), lit: t > 2.85 && t < 4.3 }], hits: (t > 2 ? 1 : 0) + (t > 3.7 ? 1 : 0) + (t > 5 ? 1 : 0), place: t < 4.3 ? [2.85, 5, setX, SETUP[1]] : [4.3, KD, KX], due: t > 2.85 && t < 4.3 }), g = e.w;
    if (t > SOFT && t < 5 && blue) { const p = q.at(blue.x, blue.y); light(g, p.x, p.y, 40, "120,220,255", 0.55); within(g, () => { g.globalAlpha = 0.7; g.lineWidth = 2; g.strokeStyle = "#BDEFFF"; for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.09; g.beginPath(); g.arc(p.x, p.y, 17, a, a + 1.1); g.stroke(); } }); }
    if (t > SOFT) { const p = q.at(210, home); ring(g, p.x, p.y, t - SOFT, { r: 34, life: 0.5, colour: "#8FE9FF", w: 3 }); }
    if (t > 2) hitAt(e, q.at(330, home), t - 2, 0.8, true); if (t > 3.7) hitAt(e, q.at(286, home), t - 3.7, 0.9, true); if (t > 2.85) hitAt(e, q.at(setX, 40), t - 2.85, 1.1, true); if (t > 4.3) hitAt(e, q.at(KX, 40), t - 4.3, 1.8, true);
    thumb(e.o, q.at(x, home).x, 786 + 34 * give, 1, { trail: give > 0.2 && t < 1.2 ? [[q.at(x, home).x, 772], [q.at(x, home).x, 786 + 34 * give]] : [] });
    void disc; void PY;
  },
};
/** A difficult finish, and a pink pad's left edge on this deal. */
const KD = KINDS.difficult; let KX = 153, SETUP = [0, 243];
const aim = (e: Env) => { KX = e.s.atk.difficult + 22; SETUP = [0, base.rallyTargetLeft(e.s.spots, e.s.live[0])]; };
export default { a: A, b: Bx, c: Cx } satisfies Scene;

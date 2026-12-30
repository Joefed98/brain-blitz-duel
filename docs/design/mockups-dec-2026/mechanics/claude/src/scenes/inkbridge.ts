import { type Env, type P, type Scene, along, clamp, curve, disc, lerp, lift, light, line, outCubic, path, ring, seg, smooth, sparks, thumb, within } from "../kit";
const F = 256;
const RAIN = ["#FF3044", "#FF7A2E", "#FFD23A", "#49D45E", "#2E9BFF", "#7A4BE8"];
type Leg = readonly [t0: number, a: P, t1: number, b: P, g?: number];
/** The coin's place on a run of legs: falls and hops under gravity, or straight rolls (g 0). */
const fly = (legs: readonly Leg[], t: number): P => { const L = legs.find((l) => t < l[2]) ?? legs.at(-1)!, T = L[2] - L[0], q = clamp(t - L[0], 0, T), g = L[4] ?? 1000, vy = (L[3][1] - L[1][1]) / T - 0.5 * g * T; return [lerp(L[1][0], L[3][0], q / T), L[1][1] + vy * q + 0.5 * g * q * q]; };
interface Sky { spout: number; pot: P; birds: readonly P[]; anchors?: readonly P[]; lines?: readonly (readonly P[])[]; coin?: P | null; home?: number; ink?: number; level?: number; drop?: boolean }
function sky(e: Env, k: Sky) {
  const s = e.s, lvl = { ...s.list[0], spoutX: k.spout, bucketX: k.pot[0], bucketY: k.pot[1], blocks: k.birds.map(([x, y]) => ({ x0: x - 26, x1: x + 26, y, h: 8192 })), anchors: (k.anchors ?? []).map(([x, y]) => ({ x, y })) };
  s.tick = 900 + Math.round(e.t * 60); const n = k.level ?? 2; s.level = n; s.levels = n; s.list = s.list.map(() => lvl); s.ended = 0; s.bend = null; s.dropping = k.drop === false ? 0 : 1; s.draftSegs = []; s.draftStrokeStarts = []; s.draftPenDown = 0; s.ink = (k.ink ?? 300) * F; s.failedBall = null;
  s.segs = []; s.strokeStarts = [];
  for (const l of k.lines ?? []) { s.strokeStarts.push(s.segs.length); for (let i = 1; i < l.length; i++) s.segs.push({ x0: l[i - 1]![0], y0: l[i - 1]![1], x1: l[i]![0], y1: l[i]![1], len: Math.round(Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1])) }); }
  s.holds = { a: s.segs.map(() => 0), b: s.segs.map(() => 0), pins: s.segs.map(() => null) };
  const c = k.coin ?? [k.spout, -90]; s.ball = { ...s.ball, x: c[0] * F, y: c[1] * F };
  if (k.home !== undefined && e.t >= k.home) { s.flashKind = 1; s.flashTick = s.tick - Math.round((e.t - k.home) * 60); s.ball.y = -90 * F; } else { s.flashKind = 0; s.flashTick = -999; }
  e.base(s);
}
const trail = (e: Env, legs: readonly Leg[], t: number, upto: number, n = 22) => { const g = e.w; for (let i = n; i > 0; i--) { const q = t - i * 0.022; if (q < legs[0]![0] || q > upto) continue; const p = fly(legs, q); light(g, p[0], p[1], 15 - i * 0.4, "255,232,140", 0.5 * (1 - i / n)); } };
const land = (e: Env, p: P, age: number, soft = false) => { ring(e.w, p[0], p[1], age, { r: soft ? 24 : 58, life: soft ? 0.3 : 0.45, colour: soft ? "#C9B8FF" : "#FFFFFF", w: soft ? 3 : 5 }); sparks(e.w, p[0], p[1], age, { n: soft ? 5 : 20, speed: soft ? 60 : 210, life: 0.5, size: 3, dir: -1.57, spread: 2.6, colours: soft ? ["#D9CCFF"] : ["#fff", "#FFE27A", "#FF7A5A"] }); };

// ----------------------------------------------------------------------- A: pluck the bridge
const AL: P = [34, 470], AR: P = [262, 426], REL = 1.62, MID: P = [112, 566];
const LEGA: Leg[] = [[0.75, [112, 30], 1.42, [112, 546], 1500], [1.42, [112, 546], REL, [112, 551], 0], [REL, [112, 546], REL + 0.09, [117, 432], 0], [REL + 0.09, [117, 432], 3.0, [326, 128], 1000]];
const A = {
  from: 8, secs: 4.8, at: [0.3, 0.95, 1.45, 1.74, 2.3, 3.25], score: (t: number) => (t < 3 ? 84 : 112),
  draw: (e: Env) => {
    const t = e.t, pull = t < REL ? smooth(seg(t, 0.45, 1.3)) : 0, ring0 = t - REL, wob = ring0 > 0 ? -Math.cos(ring0 * 34) * 44 * Math.exp(-ring0 * 4.2) * clamp(ring0 / 0.03) : 0;
    const base: P = [112, lerp(AL[1], AR[1], (112 - AL[0]) / (AR[0] - AL[0]))], m: P = [112, lerp(base[1], MID[1], pull) + (ring0 > 0 ? (ring0 < 0.09 ? lerp(MID[1] - base[1], -34, ring0 / 0.09) : wob) : 0)];
    const bow = pull > 0.05 || (ring0 > 0 && ring0 < 0.09) ? [AL, [lerp(AL[0], m[0], 0.55), lerp(AL[1], m[1], 0.6)], m, [lerp(m[0], AR[0], 0.45), lerp(m[1], AR[1], 0.4)], AR] as P[] : curve([AL, [(AL[0] + m[0]) / 2, (AL[1] + base[1]) / 2 + (m[1] - base[1]) * 0.72], m, [(AR[0] + m[0]) / 2, (AR[1] + base[1]) / 2 + (m[1] - base[1]) * 0.72], AR], 8);
    const legs = LEGA, home = 3.0, coin = t < 0.75 ? null : t < home ? fly(legs, t) : null;
    trail(e, legs, t, home);
    sky(e, { spout: 112, pot: [326, 138], birds: [[232, 330], [48, 250], [300, 372]], anchors: [AL, AR], lines: [bow], coin, home, ink: 210 });
    if (t > 0.75 && t < home) trail(e, legs, t - 0.03, home, 16);
    land(e, [112, 558], t - 1.42, true); land(e, [117, 440], t - REL - 0.09);
    if (ring0 > 0 && ring0 < 0.5) { light(e.w, 115, 436, 150, "255,250,220", 0.55 * (1 - ring0 / 0.5)); }
    if (t > 0.3 && t < REL + 0.3) thumb(e.o, m[0], (t < REL ? m[1] : MID[1]) + 52 + 30, t > 0.4 && t < REL ? 1 : 0, { a: 1 - seg(t, REL + 0.05, REL + 0.3), trail: pull > 0.1 && t < REL ? [[112, base[1] + 82], [112, m[1] + 82]] : [] });
  },
};

// ----------------------------------------------------------------------- B: red springs, violet holds
/** A stroke whose colours run along it, red where it began to violet where it ended. */
function run(e: Env, pts: readonly P[], share = 1) {
  const g = e.w, n = 72, d = Array.from({ length: n + 1 }, (_, i) => along(pts, (i / n) * share)), all: P[] = d.map((q) => [q.x, q.y]);
  within(g, () => { g.shadowColor = "rgba(20,40,110,0.45)"; g.shadowBlur = 12; g.shadowOffsetY = 8; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 18; g.strokeStyle = "#fff"; path(g, all); g.stroke(); });
  for (let i = 0; i < n; i++) { const c = RAIN[Math.min(5, Math.floor(((i + 0.5) / n) * share * 6))]!; within(g, () => { g.lineCap = i === 0 || i === n - 1 ? "round" : "butt"; g.lineWidth = 13; g.strokeStyle = c; path(g, [all[i]!, all[i + 1]!]); g.stroke(); }); }
  within(g, () => { g.globalAlpha = 0.45; g.translate(0, -3.4); g.lineWidth = 2.4; g.strokeStyle = "#fff"; g.lineCap = "round"; path(g, all); g.stroke(); });
}
const B1: P[] = curve([[46, 430], [120, 452], [196, 452]]), B2: P[] = curve([[190, 540], [252, 566], [330, 600]]);
const B_L1: Leg[] = [[1.05, [96, 30], 1.7, [96, 428], 1500], [1.7, [96, 428], 2.15, [160, 436], 0], [2.15, [160, 436], 2.75, [262, 860], 1300]];
const B_L2: Leg[] = [[4.0, [96, 30], 4.62, [96, 428], 1500], [4.62, [96, 428], 5.75, [276, 556], 1250], [5.75, [276, 556], 5.95, [286, 561], 300], [5.95, [286, 561], 6.35, [318, 577], 0], [6.35, [318, 577], 6.55, [342, 614], 900]];
const Bx = {
  from: 8, secs: 7.8, at: [0.6, 2.05, 3.35, 5.05, 5.95, 6.8], score: (t: number) => (t < 6.55 ? 56 : 84),
  draw: (e: Env) => {
    const t = e.t, first = t < 2.9, legs = first ? B_L1 : B_L2, home = 6.55, live = first ? t > 1.05 && t < 2.75 : t > 4 && t < home;
    if (live) trail(e, legs, t, first ? 2.75 : home);
    sky(e, { spout: 96, pot: [342, 616], birds: [[214, 352], [300, 430], [60, 250]], coin: live ? fly(legs, t) : null, home: first ? undefined : home, level: 1, ink: first ? 260 : 330 });
    const dr = seg(t, 0.1, 0.9), rev = [...B1].reverse();
    if (first) { if (dr > 0) run(e, rev, smooth(dr)); } else { const u = seg(t, 2.95, 3.6), v = seg(t, 3.6, 4.0); if (u > 0) run(e, B1, smooth(u)); if (v > 0) run(e, B2, smooth(v)); }
    if (live) { const c = fly(legs, t); lift(e, c[0], c[1], 18); }
    if (first) land(e, [96, 446], t - 1.7, true); else { land(e, [96, 446], t - 4.62); land(e, [276, 574], t - 5.75, true); if (t > 4.62 && t < 5.0) light(e.w, 96, 446, 110, "255,70,80", 0.8 * (1 - (t - 4.62) / 0.4)); }
    const pen = (pts: readonly P[], a: number, b: number) => { if (t < a - 0.1 || t > b + 0.15) return; const q = along(pts, smooth(seg(t, a, b))); thumb(e.o, q.x, q.y + 52, 1, { a: 1 - seg(t, b, b + 0.15) }); };
    pen(rev, 0.1, 0.9); pen(B1, 2.95, 3.6); pen(B2, 3.6, 4.0);
  },
};

// ----------------------------------------------------------------------- C: one sky
const C1: P[] = curve([[150, 372], [215, 412], [286, 392]]), C2: P[] = curve([[300, 520], [342, 538], [374, 500]]), C3: P[] = curve([[60, 590], [130, 622], [196, 612]]);
const K1: Leg[] = [[0.5, [215, 30], 1.06, [215, 392], 1500], [1.06, [215, 392], 1.95, [62, 500], 1100]];
const K2: Leg[] = [[2.75, [215, 30], 3.29, [215, 392], 1500], [3.29, [215, 392], 3.98, [342, 516], 1100], [3.98, [342, 516], 5.2, [62, 206], 1000]];
const K3: Leg[] = [[5.7, [215, 30], 6.24, [215, 392], 1500], [6.24, [215, 392], 6.93, [342, 516], 1100], [6.93, [342, 516], 7.7, [126, 602], 900], [7.7, [126, 602], 8.4, [330, 640], 1000]];
const Cx = {
  from: 8, secs: 9.2, at: [0.9, 1.8, 3.6, 4.6, 7.3, 8.6], score: (t: number) => (t < 1.95 ? 28 : t < 5.2 ? 56 : t < 8.4 ? 84 : 120),
  draw: (e: Env) => {
    const t = e.t, k = t < 2.3 ? 0 : t < 5.55 ? 1 : 2, legs = [K1, K2, K3][k]!, home = [1.95, 5.2, 8.4][k]!, live = t > legs[0]![0] && t < home;
    const l2 = smooth(seg(t, 2.35, 2.75)), l3 = 1; void l3;
    const part = (pts: P[], s: number): P[] => (s >= 1 ? pts : pts.slice(0, Math.max(2, Math.ceil(pts.length * s))));
    const lines = [C1, ...(t > 2.35 ? [part(C2, l2)] : []), ...(t > 5.55 ? [part(C3, smooth(seg(t, 5.55, 5.85)))] : [])];
    if (live) trail(e, legs, t, home, 34);
    sky(e, { spout: 215, pot: ([[62, 510], [62, 216], [330, 650]] as P[])[k]!, birds: k === 1 ? [[250, 250], [180, 560]] : [[96, 250], [310, 300]], lines, coin: live ? fly(legs, t) : null, home, level: k + 1, ink: 300 });
    for (const [q, p] of [[1.06, [215, 410]], [3.29, [215, 410]], [3.98, [342, 536]], [6.24, [215, 410]], [6.93, [342, 536]], [7.7, [126, 620]]] as [number, P][]) land(e, p, t - q);
    const pen = (pts: readonly P[], a: number, b: number) => { if (t < a - 0.05 || t > b + 0.15) return; const q = along(pts, smooth(seg(t, a, b))); thumb(e.o, q.x, q.y + 52, 1, { a: 1 - seg(t, b, b + 0.15) }); };
    pen(C2, 2.35, 2.75); pen(C3, 5.55, 5.85);
    void disc; void line; void outCubic;
  },
};
export default { a: A, b: Bx, c: Cx } satisfies Scene;

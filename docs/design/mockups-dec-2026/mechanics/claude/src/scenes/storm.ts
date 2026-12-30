import { type Env, type P, type Scene, along, bolt, clamp, curve, disc, lerp, light, line, outCubic, path, pulse, ring, seg, smooth, sparks, thumb, within } from "../kit";
type C = CanvasRenderingContext2D;
const T0 = 900, tk = (t: number) => T0 + Math.round(t * 60), CY = "95,220,235";
interface Orb { at: P; v: P; end?: number; from?: number }
interface Gold { at: P; t0?: number; t1?: number }
interface Band { x: number; w: number; warn: number; go: number; end: number }
/** The real storm: arrows, strikes, gold and the spark all set through the game's own state. */
function storm(e: Env, me: P, was: (t: number) => P, orbs: readonly Orb[], gold: readonly Gold[], bands: readonly Band[] = [], o: { hide?: boolean } = {}) {
  const s = e.s, t = e.t; s.tick = tk(t); s.px = Math.round(me[0] * 256); s.py = Math.round(me[1] * 256); s.hits = s.lv.hits; s.hitTick = -999; s.cover = 0; s.pops = []; s.got = 0; s.out = 0; s.ended = 0; if (o.hide) { s.px = -4000 * 256; }
  s.trail = []; for (let i = 0; i < 15; i++) { const p = o.hide ? ([-4000, 0] as P) : was(t - (i + 1) / 60); s.trail.push(Math.round(p[0] * 256), Math.round(p[1] * 256)); }
  const threats = [...bands.map((b) => ({ k: 0, t0: tk(b.warn), go: tk(b.go), end: tk(b.end), x: b.x * 256, y: 0, w: b.w, vx: 0, vy: 0 })), ...orbs.map((q) => ({ k: 1, t0: T0 - 60, go: T0 - 30, end: q.end !== undefined ? tk(q.end) : T0 + 900, x: Math.round((q.at[0] - q.v[0] * 0.5) * 256), y: Math.round((q.at[1] - q.v[1] * 0.5) * 256), w: 0, vx: Math.round((q.v[0] * 256) / 60), vy: Math.round((q.v[1] * 256) / 60) }))].sort((a, b) => a.t0 - b.t0);
  s.plan = { threats, cells: gold.map((c) => ({ t0: tk(c.t0 ?? -2), end: c.t1 !== undefined ? tk(c.t1) : T0 + 500, x: c.at[0] * 256, y: c.at[1] * 256 })), span: 2000 }; s.tf = threats.map(() => 0); s.lived = [900, 0, 0]; e.base(s); const g = e.w; g.scale(e.size.width / 390, e.size.width / 390); return g;
}
const go = (pts: readonly P[], a: number, b: number) => (t: number): P => { const p = along(pts, smooth(seg(t, a, b))); return [p.x, p.y]; };
/** Relative drag: the thumb rides under the spark, out of its way. */
const drag = (e: Env, p: P, dx = 74, dy = 96, a = 1) => thumb(e.o, clamp(p[0] + dx, 30, 360), clamp(p[1] + dy + 52, 130, 800), 1, { a });
const offset = (pts: readonly P[], d: number): P[] => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / L) * d, p[1] + ((b[0] - a[0]) / L) * d]; });
/** A strike lane that no longer runs straight, in the game's own colours. */
function lane(c: C, pts: P[], w: number, k: number, live: boolean, t: number) {
  if (!live) { line(c, pts, "rgb(130,16,40)", w, { a: 0.36 * k, cap: "butt" }); within(c, () => { c.globalAlpha *= k; for (let i = 1; i < pts.length; i++) { const p = pts[i]!, q = pts[i - 1]!; if (i % 2) continue; const L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, ux = (p[0] - q[0]) / L, uy = (p[1] - q[1]) / L, h = w / 2 - 2; line(c, [[p[0] - uy * h, p[1] + ux * h], [p[0] + uy * h + ux * 13, p[1] - ux * h + uy * 13]], "rgba(214,60,86,0.62)", 4); } for (const d of [-1, 1]) line(c, offset(pts, (d * w) / 2), "#FF5468", 2.3, { dash: [10.6, 6.2], cap: "butt" }); }); return; }
  line(c, pts, "#FF2049", w + 34, { a: 0.18 * k, cap: "butt" }); line(c, pts, "#FF2049", w + 14, { a: 0.3 * k, cap: "butt" }); line(c, pts, "#FF2049", w, { a: k, cap: "butt" }); for (const d of [-1, 1]) line(c, offset(pts, (d * w) / 2), "#FF9AA6", 1.6, { a: k, cap: "butt" });
  const f = Math.floor(t * 20); for (let i = 0; i + 6 < pts.length; i += 6) bolt(c, i ? pts[i]! : pts[0]!, pts[Math.min(pts.length - 1, i + 6)]!, t, { colour: "#FF68C4", core: "#fff", w: 3.4, amp: 11, n: 6, seed: i + f * 0, a: k });
}
const strewn = (c: C, p: P, q: number, seed: number) => { if (q < 0 || q > 0.6) return; light(c, p[0], p[1], 60, "255,225,150", 1 - q / 0.6); sparks(c, p[0], p[1], q, { n: 14, speed: 150, life: 0.55, size: 2.4, colours: ["#FFE9A8", "#fff"], seed }); };

// ------------------------------------------------------------------------- A: plant the rod
const ROD: P = [138, 418], PL = 0.5, BEND = 1.0, GO = 1.95, END = 2.35;
const kink = (k: number): P[] => { const x = 306, mid = lerp(x, ROD[0], k); return curve([[x, -20], [x, 70], [lerp(x, 288, k), 180], [mid, ROD[1]], [lerp(x, 288, k), 640], [x, 760], [x, 800]], 10); };
const onLane = kink(1), HIT = [16, 21, 26, 36, 42].map((i) => onLane[Math.min(i, onLane.length - 1)]!);
const OA: Orb[] = [...HIT.map((p, i) => ({ v: [[30, 62], [-44, 50], [36, 40], [-30, -56], [40, -44]][i] as P, p })).map(({ v, p }) => ({ v, at: [p[0] - v[0] * GO, p[1] - v[1] * GO] as P, end: GO })), { at: [60, 120], v: [-10, 40] }, { at: [350, 420], v: [6, 40] }];
const GA: Gold[] = HIT.map((p, i) => ({ at: p, t0: GO + 0.12, t1: 2.75 + [0.02, 0.2, 0.36, 0.62, 0.84][i]! }));
const meA = (t: number): P => (t < 2.3 ? go(curve([[70, 520], [110, 462], ROD, [92, 452], [62, 560], [70, 590]]), 0, 1.5)(t) : ((): P => { const pts = curve([[70, 590], [120, 330], HIT[0]!, HIT[1]!, HIT[2]!, HIT[3]!, HIT[4]!, [300, 690]], 14); const p = along(pts, smooth(seg(t, 2.3, 3.75)) * 0.98); return [p.x, p.y]; })());
const got = (t: number) => GA.filter((g) => t >= g.t1!).length;
GA.forEach((g) => { for (let t = 2.35; t < 3.8; t += 1 / 60) { const p = meA(t); if (Math.hypot(p[0] - g.at[0], p[1] - g.at[1]) < 17) { g.t1 = t; break; } } });
const A = {
  from: 20, walk: true, secs: 4.4, at: [0.2, 0.62, 1.35, 2.06, 2.62, 3.5], score: (t: number) => 31 + got(t) * 3,
  draw: (e: Env) => {
    const t = e.t, me = meA(t), k = smooth(seg(t, BEND, BEND + 0.3)), g = storm(e, me, meA, OA, GA), live = t >= GO && t < END;
    if (t > 0.75 && t < GO) lane(g, kink(k), 42, clamp((t - 0.75) * 6), false, t); if (live) lane(g, kink(1), 42, 1 - clamp((t - END + 0.15) / 0.15), true, t);
    if (t > PL) { const q = t - PL, dead = clamp((t - END) / 0.3), up = outCubic(clamp(q / 0.15)); if (dead < 1) within(g, () => { g.globalAlpha = 1 - dead; light(g, ROD[0], ROD[1], 50 + 10 * pulse(t, 0.5), CY, 0.6); disc(g, ROD[0], ROD[1] + 10, 11, "", { ring: "#8FEFFF", w: 2 }); line(g, [[ROD[0], ROD[1] + 12], [ROD[0], ROD[1] + 12 - 40 * up]], "#E9C874", 4.5, { glow: 10 }); disc(g, ROD[0], ROD[1] + 10 - 40 * up, 5, "#FFF3CF", { glow: 14 }); }); ring(g, ROD[0], ROD[1], q, { r: 50, colour: "#8FEFFF" }); }
    if (live) HIT.forEach((p, i) => strewn(g, p, t - GO, i)); HIT.forEach((p, i) => { if (t < GO + 0.6 && t > END) strewn(g, p, t - GO, i); if (t > GA[i]!.t1!) strewn(g, p, t - GA[i]!.t1!, i + 9); });
    if (t > PL - 0.08 && t < PL + 0.3) thumb(e.o, 300, 640, 1, { a: 1 - seg(t, PL + 0.1, PL + 0.3) }); drag(e, me, -4, 100);
  },
};

// ------------------------------------------------------------------------- B: carry it home
const EYE = (t: number): P => [lerp(78, 96, smooth(t / 4)), lerp(236, 214, smooth(t / 4))], PICK: P[] = [[92, 486], [150, 560], [226, 600], [300, 548], [252, 470]];
const wayB = curve([[60, 380], ...PICK, [266, 420], [272, 384]], 14), wayB2 = curve([[272, 384], [230, 320], [130, 262], [95, 216]], 14);
const meB = (t: number): P => { const p = t < 2.05 ? along(wayB, smooth(seg(t, 0, 1.95))) : along(wayB2, smooth(seg(t, 2.75, 3.35))); return [p.x, p.y]; };
const WHEN = PICK.map((q) => { for (let t = 0; t < 2.1; t += 1 / 60) { const p = meB(t); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 16) return t; } return 2; });
const BANK = 3.32;
const B = {
  from: 20, walk: true, secs: 4.4, at: [0.55, 1.25, 1.95, 2.45, 3.05, 3.62], score: (t: number) => 44 + PICK.filter((_, i) => t >= BANK + 0.12 + i * 0.09).length * 3,
  draw: (e: Env) => {
    const t = e.t, me = meB(t), eye = EYE(t), bank = t >= BANK;
    const g = storm(e, me, meB, [{ at: [40, 640], v: [36, -20] }, { at: [346, 700], v: [-26, -30] }, { at: [80, 130], v: [30, 46] }, { at: [366, 380], v: [-22, 30] }], PICK.map((p, i) => ({ at: p, t1: WHEN[i]! })), [{ x: 190, w: 62, warn: 1.35, go: 2.1, end: 2.65 }]);
    light(g, eye[0], eye[1], 110, "60,150,200", 0.35); for (const [r, w, a] of [[56, 2.4, 0.9], [48, 1, 0.5]] as const) for (let i = 0; i < 4; i++) within(g, () => { g.strokeStyle = `rgba(110,215,235,${a})`; g.lineWidth = w; g.beginPath(); g.arc(eye[0], eye[1], r, i * 1.5708 + 0.35 + t * 0.5, i * 1.5708 + 1.3 + t * 0.5); g.stroke(); });
    PICK.forEach((p, i) => { if (t < WHEN[i]!) return; const lag = 0.1 * (WHEN.filter((w) => t >= w).length - WHEN.filter((w) => w <= WHEN[i]!).length + 1); let q: P = chase(t, (WHEN.filter((w) => t >= w && w > WHEN[i]!).length + 1) * 24); void lag; if (bank) { const k = seg(t, BANK + i * 0.09, BANK + 0.12 + i * 0.09); q = [lerp(q[0], eye[0], k), lerp(q[1], eye[1], k)]; if (k >= 1) { strewn(g, eye, t - BANK - 0.12 - i * 0.09, i); return; } } const j = clamp((t - WHEN[i]!) / 0.15); cell(g, lerp(p[0], q[0], j), lerp(p[1], q[1], j), 0.86); });
    if (bank) { ring(g, eye[0], eye[1], t - BANK, { r: 120, colour: "#8FEFFF", life: 0.6, w: 6 }); light(g, eye[0], eye[1], 120, "255,220,140", 0.6 * (1 - clamp((t - BANK) / 0.9))); }
    drag(e, me, -6, 104);
  },
};
/** The place `d` px back along the way the spark has come. */
function chase(t: number, d: number): P { let left = d, p = meB(t); for (let q = t; q > -1 && left > 0; q -= 1 / 90) { const n = meB(q - 1 / 90), L = Math.hypot(n[0] - p[0], n[1] - p[1]); left -= L; p = n; if (q < 0.02) return [p[0] - left * 0.2, p[1] - left]; } return p; }
function cell(c: C, x: number, y: number, s = 1) { light(c, x, y, 30, "255,210,120", 0.5); within(c, () => { c.translate(x, y); c.scale(s, s); const hex = (r: number) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI * 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }; hex(11.5); c.fillStyle = "#FFF0BF"; c.fill(); hex(10); const g = c.createLinearGradient(-8, -9, 8, 10); g.addColorStop(0, "#F6DC97"); g.addColorStop(0.5, "#D9B163"); g.addColorStop(1, "#B08838"); c.fillStyle = g; c.fill(); path(c, [[1.6, -6.5], [-4, 1], [-0.6, 1], [-1.6, 6.5], [4, -1.2], [0.6, -1.2]]); c.closePath(); c.fillStyle = "#1B160C"; c.fill(); }); }

// ------------------------------------------------------------------------- C: blink
const FL1 = 1.55, FL2 = 2.85, a1: P = [96, 470], b1: P = [238, 416], a2: P = [330, 330], b2: P = [330, 190];
const meC = (t: number): P => (t < FL1 ? go([[150, 560], [110, 520], a1], 0, 1.2)(t) : t < FL2 ? go(curve([b1, [272, 392], [318, 372], a2]), FL1 + 0.12, FL2 - 0.2)(t) : go([b2, [300, 160], [240, 170]], FL2 + 0.1, 4)(t));
const GC: Gold[] = [{ at: [274, 393], t1: 9 }, { at: [316, 372], t1: 9 }]; GC.forEach((q) => { for (let t = FL1; t < FL2; t += 1 / 60) { const p = meC(t); if (Math.hypot(p[0] - q.at[0], p[1] - q.at[1]) < 16) { q.t1 = t; break; } } });
const Cc = {
  from: 20, walk: true, secs: 4.0, at: [0.7, 1.45, 1.62, 2.3, 2.72, 2.95], score: (t: number) => 52 + GC.filter((q) => t >= q.t1!).length * 3,
  draw: (e: Env) => {
    const t = e.t, me = meC(t), wall = (q: number) => 640 - 118 * q;
    const g = storm(e, me, (q) => (t >= FL1 && q < FL1 ? meC(FL1) : t >= FL2 && q < FL2 ? meC(FL2) : meC(q)), [{ at: [20, 640], v: [34, -74] }, { at: [70, 690], v: [16, -88] }, { at: [130, 700], v: [-6, -92] }, { at: [366, 640], v: [-8, -112] }, { at: [322, 690], v: [3, -124] }], GC, [{ x: 172, w: 58, warn: 0.1, go: 1.0, end: 1.9 }]);
    // The second gap: a closing strike right across, drawn like the first.
    if (t > 1.9) { const y = 262, live = t > 2.55 && t < 3.3; lane(g, Array.from({ length: 27 }, (_, i) => [-10 + i * 16, y] as P), 48, live ? 1 - clamp((t - 3.15) / 0.15) : clamp((t - 1.9) * 5) * (t > 3.3 ? 0 : 1), live, t); }
    // The charge round the spark: a full ring means a blink is ready; a close shave fills it.
    const full = t < FL1 ? 1 : t < FL2 ? clamp((t - FL1 - 0.25) / 0.85) : clamp((t - FL2) * 0.2); within(g, () => { g.strokeStyle = full >= 1 ? "#FFF3CF" : "#8FEFFF"; g.lineWidth = full >= 1 ? 3.4 : 2.4; g.lineCap = "round"; g.shadowColor = "#8FEFFF"; g.shadowBlur = full >= 1 ? 14 : 4; g.beginPath(); g.arc(me[0], me[1], 34, -1.571, -1.571 + 6.283 * Math.max(0.01, full)); g.stroke(); });
    for (const [at, a, b] of [[FL1, a1, b1], [FL2, a2, b2]] as const) { const q = t - at; if (q < 0 || q > 0.45) continue; const k = 1 - q / 0.45; line(g, [a, b], "#8FEFFF", 26 * k, { a: 0.35 * k, glow: 20 }); line(g, [a, b], "#FFFFFF", 9 * k, { a: 0.95 * k, glow: 14 }); for (let i = 0; i < 5; i++) disc(g, lerp(a[0], b[0], i / 5), lerp(a[1], b[1], i / 5), 10, "", { ring: `rgba(190,245,255,${0.8 * k})`, w: 1.6 }); ring(g, b[0], b[1], q, { r: 60, colour: "#CFF8FF" }); ring(g, a[0], a[1], q, { r: 30, colour: "#CFF8FF" }); const u = outCubic(clamp((q + 0.08) / 0.16)), h: P = [a[0] - 4 + (b[0] - a[0]) * 0.5 * u, a[1] + 104 + (b[1] - a[1]) * 0.5 * u]; thumb(e.o, h[0], h[1] + 52, 1, { trail: [[a[0] - 4, a[1] + 156]], a: k }); }
    GC.forEach((q, i) => strewn(g, q.at, t - q.t1!, i)); if ((t < FL1 || t > FL1 + 0.4) && (t < FL2 || t > FL2 + 0.45)) drag(e, me, -4, 104); void wall;
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

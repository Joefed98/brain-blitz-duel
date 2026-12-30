import { type Env, type P, type Scene, clamp, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
import { signalCam, signalX, signalY } from "../../../../../../../src/lib/arcade/beatSignal.renderer";
type C = CanvasRenderingContext2D;
const T0 = 300, BEAT = 28 / 60, INK = [["#3DF5E4", "#12B9AE"], ["#FFE12E", "#FFB52A"], ["#D9A8FF", "#A35CF0"], ["#4CD0FF", "#2F9BE4"]] as const;
interface Note { t: number; l: number; hold?: number; miss?: boolean }
const cam = signalCam(390, 776), FALL = 90, X = (l: number, y = cam.hit) => signalX(cam, l + 0.5, 4, y), yOf = (left: number) => signalY(cam, left * 60, FALL);
/** The real road, sky and keys, with a chart of our own set into the game's state. `extra` strikes light a lane with no note. */
function road(e: Env, notes: readonly Note[], extra: readonly Note[] = [], more: Record<string, unknown> = {}) {
  const s = e.s, t = e.t, tick = T0 + Math.round(t * 60), all = [...notes].sort((a, b) => a.t - b.t); s.tick = tick; s.ended = 0;
  s.chart = { ...s.chart, ticks: all.map((n) => T0 + Math.round(n.t * 60)), lanes: all.map((n) => n.l), holds: all.map((n) => Math.round((n.hold ?? 0) * 60)), swipes: all.map(() => 0), golds: all.map(() => 0), pairs: all.map(() => -1) };
  s.judged = all.map((n) => (t >= n.t + (n.hold ?? 0) ? 1 : 0)); s.holding = [-1, -1, -1, -1, -1]; all.forEach((n, i) => { if (n.hold && t >= n.t && t < n.t + n.hold) s.holding[n.l] = i; }); s.fever = 0;
  const last = [...all.filter((n) => !n.hold), ...extra].filter((n) => t >= n.t).sort((a, b) => a.t - b.t).pop(); s.lastLane = last ? last.l : -1; s.lastJudge = last ? 1 : 0; s.judgeAge = last ? tick - (T0 + Math.round(last.t * 60)) : 999; s.song = { ...s.song, parts: all.map(() => -1) }; Object.assign(s, more);
  e.base(s); return e.w;
}
const quad = (c: C, l0: number, l1: number, y0: number, y1: number, gap = 1.5) => { c.beginPath(); c.moveTo(signalX(cam, l0, 4, y0) + gap, y0); c.lineTo(signalX(cam, l1, 4, y0) - gap, y0); c.lineTo(signalX(cam, l1, 4, y1) - gap, y1); c.lineTo(signalX(cam, l0, 4, y1) + gap, y1); c.closePath(); };
function tile(c: C, l: number, y: number, a = 1, gold = false) { const half = lerp(9, 24, clamp(y / cam.hit)), [face, foot] = gold ? (["#FFE88A", "#FFB52A"] as const) : INK[l]!; if (y < -20) return; within(c, () => { c.globalAlpha *= a; quad(c, l, l + 1, y - half, y + half); const g = c.createLinearGradient(0, y - half, 0, y + half); g.addColorStop(0, "#fff"); g.addColorStop(0.17, "#fff"); g.addColorStop(0.2, face); g.addColorStop(0.68, face); g.addColorStop(0.72, foot); g.addColorStop(1, foot); c.fillStyle = g; if (gold) { c.shadowColor = "#FFD02E"; c.shadowBlur = 40; } c.fill(); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 1.4; c.stroke(); }); }
/** Lines across the road on every beat. */
const bars = (c: C, t: number, a: number, first = 0) => { for (let i = -4; i < 14; i++) { const left = first + i * BEAT - t; if (left > 1.6 || left < -0.05) continue; const y = yOf(left); line(c, [[signalX(cam, 0, 4, y), y], [signalX(cam, 4, 4, y), y]], "#FFE9A8", lerp(1, 4, y / cam.hit), { a: a * (i % 4 ? 0.45 : 0.95), glow: i % 4 ? 0 : 12 }); } };
const taps = (e: Env, list: readonly Note[]) => list.forEach((n) => { const q = e.t - n.t; if (q > -0.07 && q < (n.hold ?? 0) + 0.2) thumb(e.o, X(n.l), 52 + 738, 1, { a: 1 - clamp((q - (n.hold ?? 0) - 0.04) / 0.16) }); });
const pop = (c: C, l: number, q: number, rgb = "255,240,180") => { if (q < 0 || q > 0.5) return; light(c, X(l), cam.hit, 90, rgb, 0.8 * (1 - q / 0.5)); sparks(c, X(l), cam.hit - 6, q, { n: 14, speed: 240, life: 0.45, size: 2.6, dir: -1.57, spread: 1.6, colours: ["#fff", INK[l]![0]], seed: l }); };

// ------------------------------------------------------------------------- A: play the break
const B0 = 0.45, MINE: Note[] = [[0, 0], [1, 2], [1.5, 2], [2, 1], [3, 3], [3.5, 0]].map(([b, l]) => ({ t: B0 + b! * BEAT, l: l! })), BACK = 3.0, RET: Note[] = MINE.map((n) => ({ t: n.t + BACK, l: n.l }));
const A = {
  from: 25, walk: true, secs: 5.4, at: [0.3, 0.97, 1.5, 2.2, 3.1, 4.5], score: (t: number) => 63 + RET.filter((n) => t >= n.t).length * 2,
  draw: (e: Env) => {
    const t = e.t, on = smooth(seg(t, 0, 0.3)) * (1 - smooth(seg(t, 2.6, 3.2))), g = road(e, [...RET, { t: -0.1, l: 1 }], MINE);
    within(g, () => { g.globalCompositeOperation = "lighter"; quad(g, 0, 4, 0, cam.hit); const gr = g.createLinearGradient(0, 0, 0, cam.hit); gr.addColorStop(0, "rgba(255,200,80,0)"); gr.addColorStop(1, `rgba(255,190,60,${0.2 * on})`); g.fillStyle = gr; g.fill(); }); bars(g, t, on, B0);
    MINE.forEach((n) => { const q = t - n.t; if (q >= 0 && q < BACK / 2) tile(g, n.l, yOf(q), 1); else if (q >= BACK / 2 && q < BACK / 2 + 0.25) light(g, X(n.l, 0), 4, 46, "255,240,190", 1 - (q - BACK / 2) / 0.25); pop(g, n.l, q); });
    RET.forEach((n) => pop(g, n.l, t - n.t)); taps(e, [...MINE, ...RET]);
  },
};

// ------------------------------------------------------------------------- B: the slide
const S0 = 1.15, S1 = 3.75, laneAt = (q: number) => { const k = seg(q, S0, S1); return 1.5 - 1.5 * Math.cos(k * Math.PI * 3.0) * (1 - 0.0 * k); };
const TB: Note[] = [{ t: 0.3, l: 1 }, { t: 0.3 + BEAT, l: 2 }, { t: 1.75, l: 0 }, { t: 2.42, l: 3 }, { t: 3.02, l: 1 }, { t: 4.3, l: 0 }];
const B = {
  from: 25, walk: true, secs: 4.6, at: [0.55, 1.2, 1.75, 2.45, 3.05, 3.85], score: (t: number) => 71 + Math.round(8 * seg(t, S0, S1)) + TB.filter((n) => t >= n.t).length,
  draw: (e: Env) => {
    const t = e.t, g = road(e, TB.filter((n) => Math.abs(n.t - 9) > 0));
    // A ribbon of light that wanders over all four lanes.
    const N = 90, pt = (q: number, d: number): P => { const y = Math.min(cam.hit, yOf(q - t)), l = laneAt(q) + 0.5; return [signalX(cam, l + d, 4, y), y]; };
    const a = Math.max(S0, t), b = Math.min(S1, t + 1.62); if (b > a) { const left: P[] = [], right: P[] = [], mid: P[] = []; for (let i = 0; i <= N; i++) { const q = lerp(a, b, i / N); left.push(pt(q, -0.27)); right.push(pt(q, 0.27)); mid.push(pt(q, 0)); } within(g, () => { g.beginPath(); left.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); right.reverse().forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); const gr = g.createLinearGradient(0, 0, 0, cam.hit); gr.addColorStop(0, "rgba(255,130,200,0.75)"); gr.addColorStop(1, "rgba(255,90,180,0.95)"); g.fillStyle = gr; g.shadowColor = "#FF5AB4"; g.shadowBlur = 36; g.fill(); g.shadowBlur = 0; g.strokeStyle = "#FFE3F3"; g.lineWidth = 2; g.stroke(); }); line(g, mid, "#fff", 4, { a: 0.9, glow: 8 }); }
    TB.forEach((n) => pop(g, n.l, t - n.t));
    const on = t >= S0 && t <= S1, fx = X(laneAt(clamp(t, S0, S1))); if (on) { light(g, fx, cam.hit, 100, "255,140,210", 0.9); sparks(g, fx, cam.hit - 4, (t * 2.6) % 0.4, { n: 12, speed: 220, life: 0.4, size: 2.6, dir: -1.57, spread: 2, colours: ["#fff", "#FF9BD6"], seed: Math.floor(t * 6.5) }); }
    if (t >= S1) ring(g, fx, cam.hit, t - S1, { r: 110, colour: "#FFB6E0", w: 6 }); taps(e, TB); if (t > S0 - 0.12 && t < S1 + 0.2) thumb(e.o, fx, 52 + 738, 1, { trail: [0.12, 0.08, 0.04].map((d) => [X(laneAt(clamp(t - d, S0, S1))), 790] as P), a: 1 - clamp((t - S1) / 0.2) });
  },
};

// ------------------------------------------------------------------------- C: by ear
const P1 = [[0, 1], [1, 3], [1.5, 2], [2.5, 0]] as const, SEEN: Note[] = P1.map(([b, l]) => ({ t: 0.3 + b * BEAT, l })), DARK = 0.3 + 4 * BEAT, EAR: Note[] = P1.map(([b, l]) => ({ t: DARK + b * BEAT, l })), LIT = DARK + 3.2 * BEAT;
const NEXT: Note[] = [{ t: LIT + 1.0, l: 2 }, { t: LIT + 1.46, l: 1 }, { t: LIT + 1.7, l: 3 }];
const Cc = {
  from: 25, walk: true, secs: 4.9, at: [0.4, 1.05, 1.95, 2.24, 2.92, 3.85], score: (t: number) => 84 + SEEN.filter((n) => t >= n.t).length + EAR.filter((n) => t >= n.t).length * 2,
  draw: (e: Env) => {
    const t = e.t, dark = smooth(seg(t, DARK - 0.75, DARK - 0.3)) * (1 - smooth(seg(t, LIT, LIT + 0.25))), g = road(e, [...SEEN, ...NEXT], EAR);
    if (dark > 0) { within(g, () => { g.globalAlpha = dark; const gr = g.createLinearGradient(0, 0, 0, cam.hit); gr.addColorStop(0, "rgba(3,4,14,.97)"); gr.addColorStop(0.8, "rgba(3,4,14,.93)"); gr.addColorStop(1, "rgba(3,4,14,.35)"); g.fillStyle = gr; g.fillRect(0, 0, 390, cam.hit - 1); }); const beat = ((t - DARK) / BEAT + 8) % 1; within(g, () => { g.globalAlpha = dark; for (let i = 0; i <= 4; i++) line(g, [[signalX(cam, i, 4, 0), 0], [signalX(cam, i, 4, cam.hit), cam.hit]], "#6C7BC8", 1.4, { a: 0.35 + 0.45 * Math.exp(-beat * 5), glow: 8 }); }); }
    // A lane struck in the dark shows the note that was there.
    EAR.forEach((n, i) => { const q = t - n.t; if (q < 0) return; const up = LIT - t; const y = cam.hit - 120 - (EAR.length - i) * 0 - i * 118; if (q < 9 && up > -0.7) tile(g, n.l, lerp(cam.hit, y, outCubic(clamp(q / 0.3))), 1 - clamp((t - LIT - 0.35) / 0.35), true); if (q < 0.5) within(g, () => { g.globalCompositeOperation = "lighter"; quad(g, n.l, n.l + 1, 0, cam.hit); const gr = g.createLinearGradient(0, 0, 0, cam.hit); gr.addColorStop(0, "rgba(255,210,90,0)"); gr.addColorStop(1, `rgba(255,210,90,${0.8 * (1 - q / 0.5)})`); g.fillStyle = gr; g.fill(); }); pop(g, n.l, q); });
    SEEN.forEach((n) => pop(g, n.l, t - n.t)); if (t > LIT) { const k = 1 - clamp((t - LIT) / 0.7); within(g, () => { g.globalCompositeOperation = "lighter"; quad(g, 0, 4, 0, cam.hit); g.fillStyle = `rgba(255,205,80,${0.4 * k})`; g.fill(); }); } taps(e, [...SEEN, ...EAR, ...NEXT]);
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

import { type Env, type P, type Scene, bolt, clamp, disc, inQuad, lerp, light, line, outCubic, ring, rrect, seg, smooth, sparks, text, thumb, within } from "../kit";
// The console's own places, in screen px.
const DIAL: P = [195, 413], R = 156, CHARGE: P = [99, 731], BANK: P = [298, 731], LAMPS: P[] = [[158, 169], [195, 169], [232, 169]];
interface Desk { value: number; mult?: number; banked: number; lamps?: number; real?: boolean; left?: number; surge?: number; beat?: [from: number, every: number]; press?: [age: number, gain: number]; bank?: [age: number, value: number, clutch: boolean]; gold?: number; seal?: boolean }
function desk(e: Env, d: Desk) {
  const s = e.s, T = 2400 + Math.round(e.t * 60), m = d.mult ?? 1; s.tick = T; s.ended = 0;
  s.held = Math.round(600 * Math.sqrt(clamp((m - 1) / 5))); s.charge = d.value > 0 ? Math.max(1, Math.round((d.value * 10) / m)) : 0; s.banked = d.banked;
  const n = d.lamps ?? 0, end = d.surge !== undefined ? T - Math.round(d.surge * 60) : T + Math.round((d.left ?? 1) * 36), f = T + 9999;
  s.ci = 0; s.cycles = [{ start: 0, lights: d.surge !== undefined ? [1, 2, 3] : [n > 0 ? 1 : f, n > 1 ? 2 : f, n > 2 ? end - 36 : f], end, surge: d.real !== false }];
  const [from, every] = d.beat ?? [0, 0.52], ev = Math.round(every * 60); let k = 2400 + Math.round(from * 60); s.pulses = []; while (k < T + 200) { s.pulses.push({ from: k - ev, hit: k }); k += ev; } s.pi = 0; while (s.pi < s.pulses.length - 1 && s.pulses[s.pi].hit < T - 5) s.pi++; s.spent = -1;
  s.lastPressTick = d.press ? T - Math.round(d.press[0] * 60) : -900; s.lastGain = d.press?.[1] ?? 0; s.lastPress = 2;
  s.lastBankTick = d.gold ? T - 12 : d.bank ? T - Math.round(d.bank[0] * 60) : -900; s.lastBankValue = d.bank?.[1] ?? 0; s.lastBankClutch = d.gold || d.bank?.[2] ? 1 : 0; s.sealUntil = d.seal ? T + 30 : 0; s.lastWipeTick = -1000;
  e.base(s);
}
const tap = (e: Env, t: number, at: number, p: P, hold = 0.12) => { const q = t - at; if (q > -0.22 && q < hold + 0.2) thumb(e.o, p[0], p[1], q > -0.06 && q < hold ? 1 : 0, { a: 1 - clamp((q - hold) / 0.2) }); };
const gainOf = (t: number, taps: readonly number[], start: number, each: number) => start + taps.filter((q) => q <= t).length * each;
const lastOf = (t: number, taps: readonly number[]) => [...taps].reverse().find((q) => q <= t);

// ------------------------------------------------------------------- A: catch the surge
const HIT = 2.86, DROP = 2.5, BNK = 4.35;
const A = {
  from: 20, secs: 5.8, at: [0.55, 1.75, 2.68, 2.93, 3.75, 4.65], score: (t: number) => (t < BNK ? 71 : t < BNK + 0.6 ? Math.round(lerp(71, 199, seg(t, BNK, BNK + 0.6))) : 199),
  draw: (e: Env) => {
    const t = e.t, taps = [0.1, 0.62, 1.14], v0 = gainOf(t, taps, 7800, 700), caught = t >= HIT, roll = smooth(seg(t, HIT + 0.05, HIT + 0.8));
    const value = t >= BNK ? 0 : caught ? Math.round(lerp(9900, 14850, roll) / 10) * 10 : v0 + Math.round(t * 60), last = lastOf(t, taps);
    desk(e, { value, mult: 3.2 + t * 0.2, banked: t < BNK ? 8240 : Math.round(lerp(8240, 23090, smooth(seg(t, BNK + 0.05, BNK + 0.7))) / 10) * 10, lamps: t < 0.4 ? 0 : t < 1.0 ? 1 : t < 1.6 ? 2 : t < DROP ? 3 : 0, left: 1 - seg(t, 1.6, DROP), beat: [0.1, 0.52], press: last !== undefined && t < 2.4 ? [t - last, 700] : t >= HIT && t < BNK ? [t - HIT, 4950] : undefined, gold: caught && t < BNK ? 1 : 0, bank: t >= BNK ? [t - BNK, 14850, false] : undefined });
    const o = e.o;
    if (t > DROP && t < HIT + 0.35) {
      // The surge falls: out of the lamps, round both sides of the dial, and into the pad where the thumb is waiting.
      const k = inQuad(seg(t, DROP, HIT)), fade = 1 - seg(t, HIT, HIT + 0.35);
      for (const side of [-1, 1]) {
        const pts: P[] = [[195 + side * 26, 176], [195 + side * 92, 236], [195 + side * 199, 330], [195 + side * 172, 470], [195 + side * 118, 590], [side < 0 ? 99 : 200, side < 0 ? 690 : 676], [CHARGE[0], CHARGE[1]]], n = pts.length - 1, f = k * n;
        for (let i = 0; i < n; i++) { if (f <= i) break; const u = clamp(f - i), a = pts[i]!, b: P = [lerp(a[0], pts[i + 1]![0], u), lerp(a[1], pts[i + 1]![1], u)]; bolt(o, a, b, t, { colour: "#FF2E55", core: "#FFE9EE", w: 4.4, amp: 13, n: 7, seed: i * 5 + side, a: fade }); }
        const i = Math.min(n - 1, Math.floor(f)), u = clamp(f - i); if (k < 1) light(o, lerp(pts[i]![0], pts[i + 1]![0], u), lerp(pts[i]![1], pts[i + 1]![1], u), 66, "255,70,100", 0.95);
      }
      within(o, () => { o.globalCompositeOperation = "lighter"; o.fillStyle = `rgba(150,10,40,${0.24 * k * fade})`; o.fillRect(0, 52, 390, 792); });
    }
    if (caught) {
      const q = t - HIT; light(o, CHARGE[0], CHARGE[1], 330, "255,226,150", 0.95 * (1 - clamp(q / 0.5))); ring(o, CHARGE[0], CHARGE[1], q, { r: 260, life: 0.7, w: 10, colour: "#FFF0B8" }); ring(o, CHARGE[0], CHARGE[1], q - 0.1, { r: 190, life: 0.6, w: 6, colour: "#FFC83D" }); sparks(o, CHARGE[0], CHARGE[1], q, { n: 60, speed: 460, life: 0.9, size: 4.5 });
      if (t < BNK) { for (let i = 0; i < 5; i++) { const a = i * 1.257 + t * 0.7, b = a + 0.9; bolt(o, [DIAL[0] + Math.cos(a) * R * 0.93, DIAL[1] + Math.sin(a) * R * 0.93], [DIAL[0] + Math.cos(b) * R * 0.93, DIAL[1] + Math.sin(b) * R * 0.93], t, { colour: "#FFB938", core: "#FFFBE0", w: 2.4, amp: 14, seed: i * 9 }); } light(o, DIAL[0], DIAL[1], 230, "255,180,60", 0.32); if (q < 0.5) bolt(o, CHARGE, [DIAL[0] - 60, DIAL[1] + 120], t, { colour: "#FFC83D", core: "#fff", w: 6, amp: 16, a: 1 - q / 0.5 }); }
    }
    for (const q of taps) tap(e, t, q, CHARGE, 0.08);
    if (t > 1.7 && t < HIT + 0.3) thumb(o, CHARGE[0], CHARGE[1], t >= HIT - 0.03 && t < HIT + 0.14 ? 1 : 0, { a: 1 - seg(t, HIT + 0.15, HIT + 0.3) });
    tap(e, t, BNK, BANK);
  },
};

// ------------------------------------------------------------------- B: wind it up
const PRESS = 0.6, EV = 0.55, REL = PRESS + EV * 5, BK2 = 4.0;
const WIND = [0, 600, 1500, 2300, 3400, 4800];
const Bx = {
  from: 20, secs: 5.2, at: [0.35, 1.25, 2.4, 3.1, 3.42, 4.25], score: (t: number) => (t < BK2 ? 84 : Math.round(lerp(84, 158, seg(t, BK2, BK2 + 0.6)))),
  draw: (e: Env) => {
    const t = e.t, n = t < PRESS ? 0 : Math.min(5, Math.floor((t - PRESS) / EV + 0.001)), out = t >= REL, k = seg(t, PRESS + n * EV, PRESS + (n + 1) * EV);
    const value = t >= BK2 ? 0 : out ? Math.round(lerp(2100, 6900, smooth(seg(t, REL, REL + 0.35))) / 10) * 10 : 2100;
    desk(e, { value, mult: 1.7 + t * 0.5, banked: t < BK2 ? 9730 : Math.round(lerp(9730, 18355, smooth(seg(t, BK2 + 0.05, BK2 + 0.6))) / 10) * 10, lamps: t < 1.9 ? 0 : t < 2.6 ? 1 : t < 3.2 ? 2 : t < 4.4 ? 3 : 0, left: 1 - seg(t, 3.2, 4.5), beat: [PRESS, EV], press: out && t < BK2 ? [t - REL, 4800] : undefined, bank: t >= BK2 ? [t - BK2, 8625, true] : undefined });
    const o = e.o;
    if (t >= PRESS && !out) {
      // While it winds, nothing can be banked: the pad is dark.
      within(o, () => { rrect(o, BANK[0] - 57, BANK[1] - 57, 114, 114, 12); o.fillStyle = `rgba(3,6,12,${0.72 * seg(t, PRESS, PRESS + 0.2)})`; o.fill(); });
      const hue = ["#22E6FA", "#38E9FF", "#8FF4FF", "#FFE59A", "#FFC83D"];
      for (let i = 0; i <= Math.min(4, n); i++) { const r = 62 + i * 10.5, full = i < n ? 1 : k, a0 = -1.57 + i * 0.5; within(o, () => { o.beginPath(); o.arc(CHARGE[0], CHARGE[1], r, a0, a0 + 6.283 * full); o.lineWidth = 6.4; o.lineCap = "round"; o.strokeStyle = "#04121A"; o.stroke(); o.lineWidth = 3.6; o.strokeStyle = hue[i]!; o.shadowColor = hue[i]!; o.shadowBlur = 24; o.stroke(); }); if (i === n) { const a = a0 + 6.283 * k, x = CHARGE[0] + Math.cos(a) * r, y = CHARGE[1] + Math.sin(a) * r; light(o, x, y, 30, "255,255,255", 0.95); sparks(o, x, y, (t * 3) % 0.3, { n: 6, speed: 120, life: 0.3, size: 2.6, colours: ["#fff", hue[i]!], seed: Math.floor(t * 9) }); } }
      if (n > 1) for (let i = 0; i < n; i++) { const a = i * 2.1 + Math.floor(t * 12); bolt(o, CHARGE, [CHARGE[0] + Math.cos(a) * (56 + n * 10), CHARGE[1] + Math.sin(a) * (56 + n * 10)], t, { w: 1.6, amp: 9, seed: i, colour: hue[Math.min(4, n)]! }); }
      light(o, CHARGE[0], CHARGE[1], 100 + n * 18, n > 3 ? "255,190,80" : "40,220,255", 0.2 + n * 0.1);
      if (t - (PRESS + n * EV) < 0.25 && n > 0) ring(o, CHARGE[0], CHARGE[1], t - (PRESS + n * EV), { r: 66 + n * 12, life: 0.25, colour: "#fff", w: 4 });
    }
    if (out) { const q = t - REL; for (let i = 0; i < 4; i++) bolt(o, CHARGE, [DIAL[0] - 90 + i * 46, DIAL[1] + 110 - i * 14], t, { colour: i % 2 ? "#22E6FA" : "#FFC83D", w: 5, amp: 18, seed: i * 7, a: 1 - clamp(q / 0.55) }); light(o, DIAL[0], DIAL[1], 300, "150,245,255", 0.8 * (1 - clamp(q / 0.5))); ring(o, DIAL[0], DIAL[1], q - 0.06, { r: 220, life: 0.6, w: 9, colour: "#C9FBFF" }); sparks(o, DIAL[0], DIAL[1] + 60, q, { n: 50, speed: 380, life: 0.8, size: 4, colours: ["#fff", "#6FF0FF", "#FFD36A"] }); }
    if (t > 0.35 && t < REL + 0.25) thumb(o, CHARGE[0], CHARGE[1], t >= PRESS - 0.03 && t < REL ? 1 : 0, { a: 1 - seg(t, REL + 0.05, REL + 0.25) });
    tap(e, t, BK2, BANK);
  },
};

// ------------------------------------------------------------------- C: bank a slice
const S1 = 1.3, S2 = 2.5, S3 = 4.0;
const Cx = {
  from: 20, secs: 5.4, at: [0.5, 1.45, 2.05, 2.68, 3.6, 4.3], score: (t: number) => (t < S1 ? 61 : t < S2 ? 86 : t < S3 ? 104 : 153),
  draw: (e: Env) => {
    const t = e.t, taps = [0.1, 0.62, 1.85, 3.0, 3.5], full = 7400, mult = 3 + t * 0.55;
    const held = t < S1 ? full + gainOf(t, taps, 0, 600) : t < S2 ? 5740 + (t > 1.85 ? 700 : 0) : t < S3 ? 4400 + (t > 3 ? 900 : 0) + (t > 3.5 ? 1000 : 0) : 0, value = held > 0 ? held + Math.round((t % 1) * 90) : 0;
    const b1 = 2867, b2 = 2146, banked = t < S1 ? 7100 : t < S2 ? Math.round(lerp(7100, 7100 + b1, seg(t, S1 + 0.3, S1 + 0.6))) : t < S3 ? Math.round(lerp(7100 + b1, 7100 + b1 + b2, seg(t, S2 + 0.3, S2 + 0.6))) : Math.round(lerp(12113, 17740, seg(t, S3 + 0.05, S3 + 0.6)));
    const last = lastOf(t, taps), at = t >= S3 ? S3 : t >= S2 ? S2 : S1;
    desk(e, { value, mult, banked, lamps: t < 0.9 ? 0 : t < 1.7 ? 1 : t < 2.3 ? 2 : t < 3.1 ? 3 : t < 3.55 ? 0 : 1, real: t > 3.4, left: 1 - seg(t, 2.3, 3.1), beat: [0.1, 0.52], press: last !== undefined && t - last < 0.5 ? [t - last, 600] : undefined, bank: t >= S3 ? [t - S3, 5627, false] : undefined });
    const o = e.o;
    for (const [q0, start] of [[S1, -1.57], [S2, -1.57 + 2.09]] as const) {
      const q = t - q0; if (q < 0 || q > 0.75) continue;
      // A third of the dial comes away in gold and goes down to the bank. The rest never stops.
      const k = inQuad(seg(q, 0.12, 0.42)), c: P = [lerp(DIAL[0], BANK[0], k), lerp(DIAL[1], BANK[1], k)], z = 1 - 0.72 * k, a = 1 - seg(q, 0.42, 0.5), pushed = 16 * outCubic(seg(q, 0, 0.14)), mid = start + 1.05;
      within(o, () => { o.globalAlpha = a; o.translate(c[0] + Math.cos(mid) * pushed, c[1] + Math.sin(mid) * pushed); o.scale(z, z); o.beginPath(); o.moveTo(0, 0); o.arc(0, 0, R * 0.94, start, start + 2.09); o.closePath(); const G = o.createRadialGradient(0, 0, 10, 0, 0, R); G.addColorStop(0, "rgba(255,190,60,0.3)"); G.addColorStop(0.75, "rgba(255,200,70,0.6)"); G.addColorStop(1, "rgba(255,240,170,0.95)"); o.fillStyle = G; o.shadowColor = "#FFC83D"; o.shadowBlur = 40; o.fill(); o.lineWidth = 3.5; o.strokeStyle = "#FFF3C0"; o.stroke(); });
      if (q < 0.42) text(o, `${(q0 === S1 ? b1 : b2).toLocaleString("en-GB")}`, c[0] + Math.cos(mid) * (R * 0.6 * z), c[1] + Math.sin(mid) * (R * 0.6 * z), 30 * Math.max(0.55, z), "#2A1600", { weight: 900 });
      if (q > 0.4) { ring(o, BANK[0], BANK[1], q - 0.4, { r: 110, life: 0.35, colour: "#FFE08A", w: 7 }); sparks(o, BANK[0], BANK[1], q - 0.4, { n: 22, speed: 240, life: 0.4 }); light(o, BANK[0], BANK[1], 120, "255,200,80", 0.8 * (1 - (q - 0.4) / 0.35)); }
    }
    void at; void line; void disc; void LAMPS;
    for (const q of taps) tap(e, t, q, CHARGE, 0.08);
    tap(e, t, S1, BANK, 0.08); tap(e, t, S2, BANK, 0.08); tap(e, t, S3, BANK, 0.5);
  },
};
export default { a: A, b: Bx, c: Cx } satisfies Scene;

/** Puck Rush's three ideas in its real hall: the game's own table, puck, stick, keeper and lamps through its own camera. New: the table's breath out of its air holes and what happens when it stops, the pinch at the rail, the keeper's wrong step. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { prAt, prCamera, prScaleAt } from "../../../../../../src/lib/arcade/puckrushView";
import { cameraMatrices, type CameraMatrices, type CameraPose } from "../../../../../../src/lib/three/projection";
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand, type G } from "../_rig/kit";

type C2 = CanvasRenderingContext2D;
type P = [number, number];
const U = 16384, KY = 1.58, HOME = prCamera(390, 792, "stick");
let CAM: CameraMatrices = HOME;
/** The play camera, slid sideways by `k` so that the rail in your own half comes into view. */
const slid = (k: number, w: number, h: number): CameraPose => ({ eye: [-0.36 * k, 2.2 + 0.1 * k, 2.6 + 0.12 * k], target: [-0.36 * k, 0, 0.32], up: [0, 1, 0], fovY: (2 * Math.atan((18 / 55) * (h / w)) * 180) / Math.PI, near: 0.05, far: 40 });
const at = (x: number, y: number, h = 0): P => { const p = prAt(CAM, x, y, h); return [p.x, p.y + 52]; };
const per = (x: number, y: number) => prScaleAt(CAM, x, y);
interface Shot {
  puck: (t: number) => P; stick: (t: number) => P; keeper: (t: number) => number; strike: number; strikeV: P; goal: number;
  rock?: (t: number) => number; hot?: (t: number) => number; flex?: (t: number) => P; power?: (t: number) => number; lift?: (t: number) => number; spin?: number; rails?: { t: number; x: number; y: number }[];
  dim?: (t: number) => number; slide?: (t: number) => number; under?: (c: C2, t: number) => void; art: (g: G, t: number) => void;
}
const T0 = 700, tk = (t: number) => T0 + Math.round(t * 60);
const scene = (id: string, secs: number, stills: number[], o: Shot): Scene => ({
  id, secs, stills, tick: tk, settle: 14,
  edit(s: any, t: number) {
    const [x, y] = o.puck(t), [mx, my] = o.stick(t), [ox, oy] = o.puck(t - 1 / 60), [px, py] = o.stick(t - 1 / 60), hit = tk(o.strike), [hx, hy] = o.puck(o.strike), k = o.keeper(t);
    Object.assign(s, { phase: 2, serve: 0, readyTick: T0 - 200, phaseTick: T0 - 200, openTick: T0 - 200, x: x * U, y: y * U, vx: (x - ox) * U, vy: (y - oy) * U, spin: t > o.strike ? (o.spin ?? 0) : 0, shotTick: hit, kx: k * U, ktx: k * U, kdir: 0, goals: 5, shots: 5, beats: 0, saves: 0, out: 0, outTick: 0, ended: 0, on: 1, mx: mx * U, my: my * U, tx: mx * U, ty: my * U, m1x: (mx - px) * U, m1y: (my - py) * U, struck: 1, hits: 5, hx: hx * U, hy: hy * U, hvx: o.strikeV[0] * U, hvy: o.strikeV[1] * U, hitTick: t >= o.strike ? hit : T0 - 500, hitV: 0.15 * U });
  },
  hooks: {
    "puckrushView.prCamera": (orig, a, t) => { const k = o.slide?.(t) ?? 0; return k > 0 && a[2] === "stick" ? (CAM = cameraMatrices(slid(k, a[0], a[1]), a[0], a[1])) : (CAM = orig(...a)); },
    "puckrushView.prCamPose": (orig, a, t) => { const k = o.slide?.(t) ?? 0; return k > 0 && a[2] === "stick" ? slid(k, a[0], a[1]) : orig(...a); },
    "puckrushLook.plFrame": (_o, _a, t) => {
      const trail = []; for (let i = 11; i >= 1; i--) { const q = t - i / 60; if (q < o.strike) continue; const [x, y] = o.puck(q); trail.push({ t: i, x, y, back: false }); }
      const [x, y] = o.puck(t), moving = trail.length > 1 && Math.hypot(x - trail[0]!.x, y - trail[0]!.y) > 0.03;
      const speed = (u: number) => { const a = o.stick(u), b = o.stick(u - 1 / 60); return clamp(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.1); };
      let power = 0; for (let i = 0; i < 24; i++) power = Math.max(power, speed(t - i / 60) * 0.93 ** i);
      return { fin: null, mem: { turn: clamp((o.keeper(t + 0.03) - o.keeper(t - 0.03)) * 9, -1, 1), hits: (o.rails ?? []).filter((r) => t >= r.t).map((r) => ({ t: tk(r.t), x: r.x, y: r.y, side: Math.abs(r.x) > 0.99, hard: 1 })), trail, power, hot: 0 }, puck: { x, y }, hot: o.hot?.(t) ?? 0, trail: moving ? trail : [], power: o.power?.(t) ?? power, goal: t >= o.goal ? (t - o.goal) * 60 : 999 };
    },
    "puckrushLook.plKeeper": (_o, _a, t) => ({ x: o.keeper(t), y: KY, tip: 0, hop: 0, rock: o.rock?.(t) ?? 0 }),
    "puckrushLook.plLampGlow": (orig, [s, fin, i], t) => (i === 5 && t > o.goal + 0.12 ? 0.24 + 0.5 * clamp(1 - (t - o.goal - 0.12) / 0.7) : orig(s, fin, i)),
    "puckrushLook.plKnobFlex": (orig, a, t) => { const f = o.flex?.(t); return f ? { x: f[0], y: f[1] } : orig(...a); },
    "puckrushView.prPuckLift": (_o, _a, t) => o.lift?.(t) ?? 0.008,
  },
  three({ T, group, find }, t) {
    const d = o.dim?.(t) ?? 0;
    for (const m of find((q: any) => q.isMesh && q.material?.emissive && q.material.emissive.getHexString?.() === "5dffa6")) (m as any).material.emissiveIntensity = 1.4 * (1 - 0.78 * d);
    if (d <= 0.01) return;
    const m = new T.Mesh(new T.PlaneGeometry(2, 3.6), new T.MeshBasicMaterial({ color: "#020617", transparent: true, opacity: 0.66 * d, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.0025; m.renderOrder = 3; group.add(m);
  },
  art(g, t) { o.art(g, t); },
});
const thumbAt = (g: G, p: P, down: boolean, from?: P[]) => { const q = at(p[0], p[1] - 0.24); g.thumb(q[0], q[1], { down, from: from?.map((f) => at(f[0], f[1] - 0.24)) }); };
/** Sparks thrown over the glass from a point, in the table's own view. */
function chips(c: C2, x: number, y: number, a: number, life: number, dir: number, wide: number, reach: number, col: string, n = 22, seed = 4) {
  if (a <= 0 || a >= life) return; const r = rand(seed), u = a / life;
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (let i = 0; i < n; i++) { const an = dir + (r() - 0.5) * wide, d = reach * (0.3 + 0.7 * r()) * (1 - (1 - u) ** 2), up = 0.12 * r(), h = up * 4 * u * (1 - u), l = 0.05 * (1 - u) + 0.008, p = at(x + Math.cos(an) * d, y + Math.sin(an) * d, h), q = at(x + Math.cos(an) * (d + l), y + Math.sin(an) * (d + l), h); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.strokeStyle = `rgba(${i % 3 ? col : "255,255,255"},${1 - u})`; c.lineWidth = 2.6 * (1 - u) + 0.5; c.stroke(); }
  c.restore();
}
const flat = (c: C2, x: number, y: number, r: number) => { const p = at(x, y), k = per(x, y) * r, a = at(x, y - r), b = at(x, y + r); c.beginPath(); c.ellipse(p[0], (a[1] + b[1]) / 2, k, (a[1] - b[1]) / 2, 0, 0, 7); };

/* A: cut the air. */
const S1 = 0.62, CUT = 1.24, ON = 2.02, V = 2.65, A0: P = [0.03, -0.78], A1: P = [0.23, 1.8], LA = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]), dA: P = [(A1[0] - A0[0]) / LA, (A1[1] - A0[1]) / LA];
const gripAt = V * (CUT - S1), runA = (t: number) => (t < S1 ? 0 : t < CUT ? V * (t - S1) : t < ON ? gripAt + 0.075 * ease(t, CUT, CUT + 0.07) : gripAt + 0.075 + V * (t - ON) * ease(t, ON - 0.05, ON + 0.1));
const goalA = ON + (LA - gripAt - 0.075) / V + 0.03, puckA = (t: number): P => { const s = Math.min(runA(t), LA + 0.12); return [A0[0] + dA[0] * s, A0[1] + dA[1] * s]; };
const cutA = (t: number) => ease(t, CUT - 0.03, CUT + 0.05) * (1 - ease(t, ON - 0.02, ON + 0.12));
/** The breath of the table: a glint over every hole, dying outwards from the puck when it is cut and running back out when it returns. */
function air(c: C2, t: number, from: P) {
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (let y = -1.75; y < 1.5; y += 0.1) for (let x = -0.95; x < 1; x += 0.1) {
    const d = Math.hypot(x - from[0], y - from[1]), off = ease(t, CUT - 0.02 + d * 0.06, CUT + 0.05 + d * 0.06), back = ease(t, ON - 0.03 + d * 0.13, ON + 0.05 + d * 0.13), on = 1 - off + back * off, wave = back * (1 - ease(t, ON + 0.05 + d * 0.13, ON + 0.32 + d * 0.13)); if (on < 0.02) continue;
    const f = 0.6 + 0.4 * Math.sin(t * 9 + x * 13 + y * 7), h = (0.02 + 0.018 * f + 0.03 * wave) * on, a = at(x, y, 0), b = at(x, y, h); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineWidth = per(x, y) * (0.012 + 0.008 * wave); c.strokeStyle = `rgba(168,222,255,${(0.34 * f + 0.4 * wave) * on})`; c.stroke();
  }
  c.restore();
}
/** The cuts you have left: three small lamps let into the front rail. */
function vents(c: C2, t: number) {
  c.save();
  for (let i = 0; i < 3; i++) { const [x, y] = at((i - 1) * 0.17, -1.875, 0.075), lit = i < 2 || t < CUT, pulse = i === 2 && t >= CUT ? clamp(1 - (t - CUT) / 0.3) : 0; c.beginPath(); c.arc(x, y, 7.4, 0, 7); c.fillStyle = "#0A0E30"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#B9C6E8"; c.stroke(); const g = c.createRadialGradient(x - 1.6, y - 2, 0.4, x, y, 5.6); if (lit || pulse) { g.addColorStop(0, "#F2FEFF"); g.addColorStop(0.5, "#6FE6FF"); g.addColorStop(1, "#1590C8"); } else { g.addColorStop(0, "#46508C"); g.addColorStop(1, "#141A46"); } c.beginPath(); c.arc(x, y, 5.4, 0, 7); c.fillStyle = g; c.fill(); if (lit || pulse) { const r = 17 + 16 * pulse, h = c.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(94,226,255,${lit ? 0.42 : 0.8 * pulse})`); h.addColorStop(1, "rgba(94,226,255,0)"); c.globalCompositeOperation = "lighter"; c.fillStyle = h; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalCompositeOperation = "source-over"; } }
  c.restore();
}
const hitA: P = [A0[0] - dA[0] * 0.235, A0[1] - dA[1] * 0.235], stickA = (t: number): P => [keys(t, [[0, 0.1], [0.42, -0.04], [S1, hitA[0]], [0.8, hitA[0] + 0.04], [1.5, 0.02]]), t < 0.44 ? keys(t, [[0, -1.18], [0.42, -1.42]]) : t < S1 ? mix(-1.42, hitA[1], clamp((t - 0.44) / (S1 - 0.44)) ** 1.7) : keys(t, [[S1, hitA[1]], [0.76, hitA[1] + 0.13], [1.5, -1.02]])];
const A: Shot = {
  puck: puckA, stick: stickA, strike: S1, strikeV: [dA[0] * 0.05, dA[1] * 0.05], goal: goalA, dim: cutA, lift: (t) => 0.014 * (1 - cutA(t)),
  keeper: (t) => keys(t, [[0, 0], [0.86, 0], [1.22, 0.2], [1.44, 0.4], [1.62, 0.41], [2.04, -0.06], [2.24, -0.2], [2.5, -0.16]]),
  hot: (t) => 0.75 * ease(t, ON, ON + 0.1),
  art(g, t) {
    const c = g.c, p = puckA(t), stop = puckA(CUT + 0.1), k = cutA(t);
    if (k > 0) { c.save(); c.fillStyle = `rgba(2,4,20,${0.2 * k})`; c.fillRect(0, 52, 390, 792); c.restore(); }
    air(c, t, stop); vents(c, t);
    const a = t - CUT;
    if (a > 0 && a < 2.2) {
      // It scrubs the glass as it grips: a short scar, sparks thrown on ahead, dust knocked out of the holes.
      const back = puckA(CUT - 0.05), f = clamp(1 - (t - ON - 0.2) / 0.7); c.save(); c.globalCompositeOperation = "lighter"; for (const s of [-0.045, 0, 0.045]) { const q = at(back[0] - dA[1] * s, back[1] + dA[0] * s), e = at(p[0] - dA[1] * s, Math.min(p[1], stop[1]) + dA[0] * s); c.beginPath(); c.moveTo(...q); c.lineTo(t < ON ? e[0] : at(stop[0] - dA[1] * s, stop[1])[0], t < ON ? e[1] : at(stop[0], stop[1])[1]); c.strokeStyle = `rgba(255,214,170,${0.42 * f})`; c.lineWidth = 2.4; c.lineCap = "round"; c.stroke(); } c.restore();
      chips(c, stop[0], stop[1] + 0.07, a, 0.42, Math.PI / 2 - 0.1, 1.5, 0.44, "255,190,110", 26, 3);
      if (a < 0.5) { const u = a / 0.5; c.save(); flat(c, stop[0], stop[1], 0.1 + 0.3 * Math.sqrt(u)); c.strokeStyle = `rgba(206,232,255,${0.7 * (1 - u)})`; c.lineWidth = 5 * (1 - u) + 0.6; c.stroke(); c.restore(); }
    }
    if (t < 1.02) thumbAt(g, stickA(t), true, t > 0.46 && t < 0.72 ? [0.12, 0.09, 0.06, 0.03].map((d) => stickA(t - d)) : undefined); else { const q = at(-0.42, -1.5); thumbAt(g, stickA(t), true); g.thumb(q[0] - 26, q[1] + 8, { down: t > CUT - 0.05 && t < ON }); }
  },
};

/* B: the squeeze. */
const POP = 1.62, B0: P = [-0.915, -0.86], B1: P = [-0.21, 1.8], LB = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]), dB: P = [(B1[0] - B0[0]) / LB, (B1[1] - B0[1]) / LB], VB = 5.4;
const press = (t: number) => ease(t, 0.62, 1.5), goalB = POP + LB / VB;
const puckB = (t: number): P => { if (t < POP) { const j = press(t) * 0.0045, s = 0.035 * press(t); return [B0[0] + j * Math.sin(t * 90), B0[1] - 0.035 + s + j * Math.cos(t * 77)]; } const s = Math.min(VB * (t - POP), LB + 0.12); return [B0[0] + dB[0] * s, B0[1] + dB[1] * s]; };
const stickB = (t: number): P => {
  if (t < POP) { const near = ease(t, 0.15, 0.62), an = mix(0.5, 0.98, press(t)), q: P = [B0[0] + 0.236 * Math.cos(an), B0[1] - 0.035 * (1 - press(t)) - 0.236 * Math.sin(an)]; return [mix(-0.42, q[0], near), mix(-1.24, q[1], near)]; }
  const an = 0.98, q: P = [B0[0] + 0.236 * Math.cos(an), B0[1] - 0.236 * Math.sin(an)], k = ease(t, POP, POP + 0.09), rest = ease(t, POP + 0.3, POP + 0.9); return [mix(mix(q[0], -0.838, k), -0.6, rest), mix(mix(q[1], -0.9, k), -1.05, rest)];
};
const B: Shot = {
  puck: puckB, stick: stickB, strike: POP, strikeV: [dB[0] * 0.09, dB[1] * 0.09], goal: goalB, spin: 3, slide: (t) => ease(t, 0.1, 0.7) * (1 - ease(t, POP + 0.12, POP + 0.75)), rails: [{ t: POP, x: -1, y: -0.8 }],
  keeper: (t) => keys(t, [[0, 0.02], [0.8, 0.05], [POP + 0.36, 0.05], [POP + 0.62, 0.02], [POP + 0.9, -0.1], [3.4, -0.04]]), hot: (t) => (t < POP ? press(t) : 1),
  power: (t) => (t < POP ? press(t) : clamp(1 - (t - POP) / 0.7)), flex: (t) => (t < POP ? [0.9 * press(t), 0.25 * press(t)] : [-0.8 * Math.exp(-(t - POP) * 9) * Math.cos((t - POP) * 30), 0]),
  art(g, t) {
    const c = g.c, k = t < POP ? press(t) : 0, p = puckB(t), m = stickB(t);
    if (k > 0.02) {
      // The rail glares where it is pressed, and light leaks out from between the three of them.
      c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; const f = k * (0.86 + 0.14 * Math.sin(t * 60)); for (const [w, a] of [[0.1, 0.2], [0.05, 0.42], [0.018, 1]] as const) { c.beginPath(); c.moveTo(...at(-1, p[1] - 0.1 - 0.16 * k, 0.078)); c.lineTo(...at(-1, p[1] + 0.1 + 0.16 * k, 0.078)); c.strokeStyle = `rgba(214,255,232,${a * f})`; c.lineWidth = w * per(-1, p[1]); c.stroke(); } c.restore();
      const an = Math.atan2(m[1] - p[1], m[0] - p[0]), q = at(p[0] + 0.086 * Math.cos(an), p[1] + 0.086 * Math.sin(an), 0.03), w = at(-0.998, p[1], 0.04); g.glow(q[0], q[1], 8 + 26 * k, "#FFE2A0", 0.95 * k); g.glow(w[0], w[1], 8 + 22 * k, "#EAFFF2", 0.9 * k);
      const r = rand(Math.floor(t * 30)); c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 7 * k; i++) { const a = (r() < 0.5 ? 1.5 : -1.7) + (r() - 0.5) * 0.9, d0 = 0.09 + 0.06 * r(), d1 = d0 + 0.09 * r() * k; c.beginPath(); c.moveTo(...at(p[0] + Math.cos(a) * d0, p[1] + Math.sin(a) * d0, 0.03)); c.lineTo(...at(p[0] + Math.cos(a) * d1, p[1] + Math.sin(a) * d1, 0.05)); c.strokeStyle = `rgba(255,226,160,${0.9 * k})`; c.lineWidth = 1.8; c.stroke(); } c.restore();
    }
    const a = t - POP; chips(c, B0[0], B0[1], a, 0.5, 1.35, 1.1, 0.7, "255,206,120", 30, 7);
    if (a > 0 && a < 0.4) { const u = a / 0.4, q = at(B0[0] + 0.05, B0[1]); g.glow(q[0], q[1], 90 * (1 - u) + 20, "#FFF0C8", 0.9 * (1 - u)); }
    if (t > 0.12 && t < 2.2) thumbAt(g, stickB(t), t > 0.2 && t < POP + 0.28, t > 0.3 && t < 0.72 ? [0.16, 0.12, 0.08, 0.04].map((d) => stickB(t - d)) : undefined);
  },
};

/* C: sell the dummy. */
const S3 = 1.78, C0: P = [0, -0.72], C1: P = [0.23, 1.8], LC = Math.hypot(C1[0] - C0[0], C1[1] - C0[1]), dC: P = [(C1[0] - C0[0]) / LC, (C1[1] - C0[1]) / LC], VC = 3.1, goalC = S3 + LC / VC, hitC: P = [C0[0] - dC[0] * 0.235, C0[1] - dC[1] * 0.235];
const puckC = (t: number): P => { const s = t < S3 ? 0 : Math.min(VC * (t - S3), LC + 0.12); return [C0[0] + dC[0] * s, C0[1] + dC[1] * s]; };
const stickC = (t: number): P => {
  if (t < 0.66) return [keys(t, [[0, 0.2], [0.5, 0.46], [0.66, 0.46]]), keys(t, [[0, -1.25], [0.5, -1.16], [0.66, -1.16]])];
  if (t < 0.92) { const u = clamp((t - 0.66) / 0.26), q = u * u * (3 - 2 * u); return [mix(0.46, -0.42, q), mix(-1.16, -0.86, q) - 0.1 * Math.sin(Math.PI * q)]; }
  if (t < 1.6) { const u = ease(t, 1.0, 1.6), a: P = [-0.42, -0.86], b: P = [-0.42, -1.42], e: P = [-0.085, -1.4]; return [mix(mix(a[0], b[0], u), mix(b[0], e[0], u), u), mix(mix(a[1], b[1], u), mix(b[1], e[1], u), u)]; }
  if (t < S3) { const u = clamp((t - 1.6) / (S3 - 1.6)) ** 1.7; return [mix(-0.085, hitC[0], u), mix(-1.4, hitC[1], u)]; }
  return [keys(t, [[S3, hitC[0]], [2.0, 0.0], [3, 0.05]]), keys(t, [[S3, hitC[1]], [1.94, hitC[1] + 0.13], [3, -1.05]])];
};
const C: Shot = {
  puck: puckC, stick: stickC, strike: S3, strikeV: [dC[0] * 0.052, dC[1] * 0.052], goal: goalC,
  keeper: (t) => keys(t, [[0, 0.03], [0.6, 0.02], [0.88, 0], [1.22, -0.4], [1.5, -0.43], [1.96, -0.41], [2.42, -0.14], [2.7, -0.12]]), hot: (t) => 0.55 * ease(t, S3, S3 + 0.1),
  rock: (t) => (t > 1.96 && t < 2.5 ? -0.6 * Math.sin((t - 1.96) * 12) : 0),
  art(g, t) {
    const c = g.c;
    // The sweep that never touched it: the stick's own light smeared across the glass.
    if (t > 0.68 && t < 1.2) { const f = clamp(1 - (t - 0.92) / 0.28); c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (let i = 0; i < 18; i++) { const u = Math.min(t, 0.92) - 0.17 * (1 - i / 18), v = Math.min(t, 0.92) - 0.17 * (1 - (i + 1) / 18); if (u < 0.66) continue; const p = stickC(u), q = stickC(v), k = i / 18; c.beginPath(); c.moveTo(...at(p[0], p[1])); c.lineTo(...at(q[0], q[1])); c.strokeStyle = `rgba(255,196,96,${0.2 * k * f})`; c.lineWidth = per(p[0], p[1]) * 0.24 * k; c.stroke(); } c.restore(); }
    // The keeper scrubs its track as it throws itself across.
    if (t > 0.94 && t < 1.5) chips(c, C.keeper(t) + 0.1, KY - 0.02, t - 0.94, 0.5, 0.1, 0.9, 0.34, "255,170,214", 14, 5);
    if (t < 2.5) thumbAt(g, stickC(t), true, (t > 0.7 && t < 1.0) || (t > 1.63 && t < 1.9) ? [0.12, 0.09, 0.06, 0.03].map((d) => stickC(t - d)) : undefined);
  },
};
void lin;
export default [scene("a", 3.6, [0.5, 1.02, 1.32, 1.66, 2.16, 2.52], A), scene("b", 3.4, [0.4, 1.0, 1.56, 1.76, 1.98, 2.34], B), scene("c", 3.6, [0.55, 0.86, 1.2, 1.56, 2.14, 2.7], C)] satisfies Scene[];

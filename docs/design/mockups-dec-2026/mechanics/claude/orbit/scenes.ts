/** Orbit's three ideas on its own course to the sun: the game's worlds, rings, craft, exhaust and sun, with the flight set out by hand. World px: x across, y back towards the player (the course runs up −y). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, type G, keys, mix } from "../_rig/kit";
import { glow, paintRibbon } from "@/lib/arcade/orbitSun.renderer";

type P2 = [number, number];
const FP = 256, BASE = 900, FULL = 65536, TAU = Math.PI * 2;
/** One stay at a world: which, its middle, how wide the orbit is, how fast it turns, which way, and when it leaves. */
interface Stay { i: number; c: (t: number) => P2; r: (t: number) => number; w: (t: number) => number; dir: 1 | -1 }
/** A flight: when, how long, and (for a burn) where along it the bend is. */
interface Hop { at: number; secs: number; bend?: { u0: P2; k: number } }
interface Leg { from: number; to: number; pos: (t: number) => P2; vel: (t: number) => P2; stay: Stay | null; angle?: (t: number) => number; since: number }
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const unit = (a: P2): P2 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; };
const on = (s: Stay, t: number, a: number): P2 => add(s.c(t), [Math.cos(a), Math.sin(a)], s.r(t));
/** The heading of the straight line that leaves one orbit along its own way and joins the next along its own. */
function tangent(a: Stay, ta: number, b: Stay, tb: number): P2 {
  const A = a.c(ta), B = b.c(tb), D: P2 = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...D), q = Math.acos(clamp((a.r(ta) * a.dir - b.r(tb) * b.dir) / L, -1, 1)), th = Math.atan2(D[1], D[0]);
  for (const f of [th + q, th - q]) { const m: P2 = [Math.cos(f), Math.sin(f)], u: P2 = [-m[1], m[0]]; if (u[0] * D[0] + u[1] * D[1] > 0) return u; }
  return unit(D);
}
/** Where on an orbit the craft points along u. */
const facing = (s: Stay, u: P2) => Math.atan2(-u[0] * s.dir, u[1] * s.dir);
const turned = (s: Stay, a: number, b: number) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) * 60)); let v = 0; for (let i = 0; i < n; i++) v += s.w(a + ((b - a) * (i + 0.5)) / n) * ((b - a) / n); return v; };
function route(stays: Stay[], hops: Hop[]): (t: number) => Leg {
  const legs: Leg[] = []; let came = -99, angle0: number | null = null;
  stays.forEach((s, n) => {
    const hop = hops[n], next = stays[n + 1];
    const u = hop && next ? (hop.bend ? unit(hop.bend.u0) : tangent(s, hop.at, next, hop.at + hop.secs)) : null;
    const leave = hop && u ? facing(s, u) : null, end = hop?.at ?? 99;
    // Turned back from where it leaves, or on from where it was caught; between two flights it does both, a little quicker or slower.
    const was = angle0, begun = came, own = (t: number) => (was !== null ? was + s.dir * turned(s, begun, t) : leave! - s.dir * turned(s, t, end));
    let fix = 0; if (angle0 !== null && leave !== null) { const d = (leave - own(end)) * s.dir; fix = Math.atan2(Math.sin(d), Math.cos(d)); }
    const start = came, angle = (t: number) => own(t) + (fix ? s.dir * fix * ease(t, start, end) : 0);
    legs.push({ from: came, to: end, stay: s, angle, since: came, pos: (t) => on(s, t, angle(t)), vel: () => [0, 0] });
    if (!hop || !next || !u) return;
    const P0 = on(s, hop.at, leave!), t1 = hop.at + hop.secs;
    if (!hop.bend) {
      const P1 = on(next, t1, facing(next, u)), L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), v: P2 = [(u[0] * L) / hop.secs, (u[1] * L) / hop.secs];
      legs.push({ from: hop.at, to: t1, stay: null, since: hop.at, pos: (t) => add(P0, v, t - hop.at), vel: () => v }); angle0 = facing(next, u);
    } else {
      // Straight on, then round a smooth bend, at one speed all the way.
      const Pb = add(P0, u, hop.bend.k), ghost: Stay = { ...next, r: () => 0.01, c: () => Pb }; const u2 = tangent({ ...ghost, dir: next.dir }, 0, next, t1), Pe = on(next, t1, facing(next, u2)), h = Math.hypot(Pe[0] - Pb[0], Pe[1] - Pb[1]) * 0.36;
      const c1 = add(Pb, u, h * 0.8), c2 = add(Pe, u2, -h * 1.1), pts: P2[] = [P0];
      for (let i = 0; i <= 80; i++) { const k = i / 80, q = 1 - k; pts.push([q ** 3 * Pb[0] + 3 * q * q * k * c1[0] + 3 * q * k * k * c2[0] + k ** 3 * Pe[0], q ** 3 * Pb[1] + 3 * q * q * k * c1[1] + 3 * q * k * k * c2[1] + k ** 3 * Pe[1]]); }
      const far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
      const all = far.at(-1)!, at = (t: number): P2 => { const d = clamp((t - hop.at) / hop.secs) * all; let i = 1; while (i < pts.length - 1 && far[i]! < d) i++; const k = clamp((d - far[i - 1]!) / (far[i]! - far[i - 1]! || 1)); return [mix(pts[i - 1]![0], pts[i]![0], k), mix(pts[i - 1]![1], pts[i]![1], k)]; };
      legs.push({ from: hop.at, to: t1, stay: null, since: hop.at, pos: at, vel: (t) => { const a = at(t - 0.008), b = at(t + 0.008); return [(b[0] - a[0]) / 0.016, (b[1] - a[1]) / 0.016]; } }); angle0 = facing(next, u2);
    }
    came = t1;
  });
  return (t) => legs.find((l) => t < l.to) ?? legs.at(-1)!;
}
/** A world on the course: across, up the course, its half width, its orbit, its colour (0 green, 1 rose, 2 ice, 3 amber). */
type World = [number, number, number, number, number];
interface Shot {
  worlds: Record<number, World>; stays: Stay[]; hops: Hop[]; power: (t: number) => number; eye: (t: number) => { x: number; y: number; yaw: number };
  shift?: (i: number, t: number) => P2; hold?: (t: number) => { down: boolean };
  under?: (v: any, t: number, now: (t: number) => P2) => void; over?: (v: any, t: number, now: (t: number) => P2) => void;
}
const clock = (s: any) => (s.tick - BASE) / 60;
const scene = (id: string, secs: number, stills: number[], o: Shot): Scene => {
  const at = route(o.stays, o.hops), now = (t: number) => at(t).pos(t);
  return {
    id, secs, stills, settle: 150, tick: (t) => BASE + t * 60,
    edit(s) {
      const t = clock(s), leg = at(t), p = leg.pos(t), v = leg.vel(t), near = [...o.stays].reverse().find((q) => t >= 0 && legStart(o, q) <= t) ?? o.stays[0]!;
      const ids = Object.keys(o.worlds).map(Number), lo = Math.min(...ids), hi = Math.max(...ids), last = s.planets[hi], ox = o.worlds[hi]![0] - last.x / FP, oy = o.worlds[hi]![1] - last.y / FP;
      s.planets = s.planets.map((q: any, i: number) => {
        const w = o.worlds[i], d = o.shift?.(i, t) ?? [0, 0];
        if (w) return { ...q, x: Math.round((w[0] + d[0]) * FP), y: Math.round((w[1] + d[1]) * FP), r: w[2] * FP, ring: w[3] * FP, colour: w[4], kind: 0, rot: 0, hazard: -1 };
        return { ...q, x: q.x + ox * FP + (i < lo ? 0 : 0), y: q.y + oy * FP + (i < lo ? 9e5 : 0), hazard: -1 };
      });
      const c = near.i, here = s.planets[c], a = leg.angle?.(t) ?? 0, power = o.power(t);
      Object.assign(s, { cur: c, best: c, reach: 0, finished: 0, ended: 0, warp: 0, hold: 0, holes: [], moons: [], fields: [], dust: [], respawnTick: -100, flying: leg.stay ? 0 : Math.max(1, Math.round((t - leg.from) * 60)), x: Math.round(p[0] * FP), y: Math.round(p[1] * FP), vx: Math.round((v[0] / 60) * FP), vy: Math.round((v[1] / 60) * FP), angle: ((Math.round((a / TAU) * 65536) % 65536) + 65536) % 65536 });
      // An orbit let out or drawn in goes back to its own size once the craft has left it.
      o.stays.forEach((q, n) => { const end = o.hops[n]?.at ?? 99; if (t >= end) s.planets[q.i].ring = Math.round(mix(q.r(end), o.worlds[q.i]![3], ease(t, end, end + 0.5)) * FP); });
      if (leg.stay) { here.ring = Math.round(leg.stay.r(t) * FP); }
      s.race = { ...s.race, here: { ...here, dir: near.dir, omega: Math.round((near.w(t) / 60 / TAU) * 65536) }, charge: FULL * power, launched: FULL * power, caught: leg.since < 0 ? 0 : BASE + Math.round(leg.since * 60), lostAt: -100, why: 0 };
    },
    hooks: {
      "orbitSun.wantedEye": (_, [s]) => o.eye(clock(s)),
      "orbitSun.paintDepths": (orig, a) => { orig(...a); o.under?.(a[0], clock(a[0].s), now); },
      "orbitSun.paintWay": (orig, a) => { orig(...a); o.over?.(a[0], clock(a[0].s), now); },
    },
    art(g: G, t) {
      // The old SET CHECKPOINT button is not part of today's race; the still page leaves it up.
      document.querySelectorAll<HTMLElement>('[data-game-controls="checkpoint"]').forEach((e) => (e.style.visibility = "hidden"));
      const h = o.hold?.(t); if (h) g.thumb(id === "a" ? 312 : 58, 772, { down: h.down });
    },
  };
};
const legStart = (o: Shot, q: Stay) => { const n = o.stays.indexOf(q); return n === 0 ? -99 : o.hops[n - 1]!.at + o.hops[n - 1]!.secs; };
const spot = (v: any, p: P2, up = 0) => v.lens.at(p[0], p[1], up);
/** A ribbon through world points, thinning to its tail (first). */
const ribbon = (v: any, pts: P2[], rgb: string, w: number, a: number) => paintRibbon(v.ctx, pts.map((p, i) => { const q = spot(v, p), k = i / (pts.length - 1); return { x: q.x, y: q.y, w: w * (0.2 + 0.8 * k) * q.s, a: a * k ** 1.3 }; }), rgb, 8);
const shine = (v: any, rgb: string, p: P2, r: number, a: number) => { if (a <= 0.01) return; const q = spot(v, p); v.ctx.save(); v.ctx.globalCompositeOperation = "lighter"; glow(v.ctx, rgb, q.x, q.y, r * q.s, r * q.s * 0.9, a); v.ctx.restore(); };
/** The dust a dragged world leaves: one soft band, brighter at its edges, gone to nothing where it began. */
function wake(v: any, pts: P2[], n: P2, half: number, a: number) {
  const g = v.ctx as CanvasRenderingContext2D, p0 = spot(v, pts[0]!), p1 = spot(v, pts.at(-1)!); g.save(); g.globalCompositeOperation = "lighter";
  for (const [lo, hi, k] of [[-1, 1, 0.35], [-1, -0.72, 1], [0.72, 1, 1], [-0.2, 0.06, 0.5]] as const) { g.beginPath(); const side = (e: number) => pts.map((p, i) => spot(v, add(p, n, half * e * (0.35 + 0.65 * (i / (pts.length - 1)))))); [...side(lo), ...side(hi).reverse()].forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath(); const f = g.createLinearGradient(p0.x, p0.y, p1.x, p1.y); f.addColorStop(0, "rgba(110,190,255,0)"); f.addColorStop(1, `rgba(150,215,255,${a * k})`); g.fillStyle = f; g.fill(); }
  g.restore();
}
/** A ring of light on the course's plane. */
function hoop(v: any, c: P2, r: number, rgb: string, w: number, a: number, dash?: number[]) {
  if (a <= 0.01) return; const g = v.ctx as CanvasRenderingContext2D; g.save(); g.globalCompositeOperation = "lighter"; g.beginPath();
  for (let i = 0; i <= 72; i++) { const q = spot(v, on({ c: () => c, r: () => r } as any, 0, (i / 72) * TAU)); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }
  if (dash) g.setLineDash(dash); const s = spot(v, c).s; g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = w * s; g.stroke(); g.restore();
}

/* A: tow a planet. World 16 hangs far short of 17; held out wide and fast, the craft drags it over. */
const T0 = 0.85, T1 = 3.2;
const drag = (t: number) => { const k = clamp((t - T0) / (T1 + 0.5 - T0)); return k * k * (2.1 - 1.1 * k) * 1.0; };
const HOME: P2 = [-46, 0], towed = (t: number): P2 => [mix(0, 62, drag(t)), mix(0, -372, drag(t))];
const A16: Stay = { i: 16, dir: 1, c: (t) => add(HOME, towed(t)), r: (t) => mix(76, 122, ease(t, T0, T0 + 0.7)), w: (t) => mix(3.1, 8.2, ease(t, T0, T0 + 1.3)) };
const A17: Stay = { i: 17, dir: -1, c: () => [34, -690], r: () => 78, w: () => 4.6 };
const A: Shot = {
  worlds: { 14: [70, 470, 33, 74, 0], 15: [-70, 240, 33, 74, 3], 16: [HOME[0], HOME[1], 35, 76, 2], 17: [34, -690, 34, 78, 3], 18: [-60, -900, 33, 74, 1], 19: [40, -1110, 33, 74, 0], 20: [-50, -1330, 33, 74, 2], 21: [60, -1550, 33, 74, 3] },
  stays: [A16, A17], hops: [{ at: T1, secs: 0.42 }],
  power: (t) => (t < T1 + 0.42 ? mix(0.25, 1, ease(t, T0, T0 + 1.2)) : 0.3),
  shift: (i, t) => (i === 16 ? towed(t) : [0, 0]),
  eye: (t) => ({ x: keys(t, [[0, -20], [T1, 6]]), y: keys(t, [[T0, -60], [2.6, -150], [T1 + 0.1, -240], [4.2, -480]]), yaw: 0.05 }),
  hold: (t) => ({ down: t > T0 && t < T1 }),
  under(v, t) {
    const k = ease(t, T0 + 0.1, T0 + 0.6), c = A16.c(t);
    // Where it used to stand: its own empty orbit, and the dust it left on the way.
    hoop(v, HOME, 76, "116,207,255", 2.2, 0.5 * k, [5, 9]);
    if (t > T0) { const pts = Array.from({ length: 26 }, (_, i) => add(HOME, towed(mix(T0, Math.min(t, 9), i / 25)))); if (Math.hypot(c[0] - HOME[0], c[1] - HOME[1]) > 12) { const d = unit([c[0] - pts[20]![0], c[1] - pts[20]![1]]), n: P2 = [-d[1], d[0]]; wake(v, pts, n, 30, 0.42 * (1 - ease(t, 3.8, 4.8) * 0.4)); } }
  },
  over(v, t, now) {
    if (t < T0 || t > T1) return;
    // The pull: thin light bowed between the world's near side and the craft.
    const p = now(t), c = A16.c(t), d = unit([p[0] - c[0], p[1] - c[1]]), n: P2 = [-d[1], d[0]], k = ease(t, T0, T0 + 0.5);
    for (const e of [-1, 0, 1]) { const a = add(add(c, d, 33), n, e * 13), b = add(p, d, -12), pts = Array.from({ length: 14 }, (_, i) => { const u = i / 13, bow = Math.sin(Math.PI * u) * (e * 9 + 3 * Math.sin(t * 26 + e * 2)); return add([mix(a[0], b[0], u), mix(a[1], b[1], u)], n, bow); }); ribbon(v, pts, "190,232,255", 4.2, 0.75 * k); }
    shine(v, "150,215,255", add(c, d, 34), 34, 0.7 * k);
  },
};

/* B: one burn in hand. */
const B1 = { at: 0.7, secs: 1.25 }, B2 = { at: 2.85, secs: 1.3 };
const B14: Stay = { i: 14, dir: 1, c: () => [-50, 0], r: () => 78, w: () => 3.6 }, B15: Stay = { i: 15, dir: 1, c: () => [72, -330], r: () => 78, w: () => 4.4 }, B18: Stay = { i: 18, dir: -1, c: () => [-30, -1010], r: () => 78, w: () => 4.4 };
const B: Shot = {
  worlds: { 12: [40, 430, 33, 74, 2], 13: [-80, 220, 33, 74, 0], 14: [-50, 0, 34, 78, 2], 15: [72, -330, 34, 78, 0], 16: [-86, -545, 33, 74, 1], 17: [112, -770, 33, 74, 3], 18: [-30, -1010, 34, 78, 0], 19: [70, -1230, 33, 74, 1], 20: [-40, -1450, 33, 74, 2], 21: [60, -1670, 33, 74, 3] },
  stays: [B14, B15, B18], hops: [{ ...B1, bend: { u0: [-0.33, -1], k: 215 } }, { ...B2, bend: { u0: [0.02, -1], k: 330 } }],
  power: (t) => (t < 0.7 ? 0.55 : t < 1.95 ? 0.6 : t < 2.85 ? mix(0.3, 0.95, ease(t, 1.95, 2.85)) : t < 4.15 ? 0.95 : 0.3),
  eye: (t) => ({ x: keys(t, [[0.5, -20], [1.9, 0], [2.8, 10], [4.1, -10]]), y: keys(t, [[0.6, -30], [1.95, -300], [2.8, -350], [4.15, -960]]), yaw: keys(t, [[2.8, 0.04], [4.1, 0]]) }),
  hold: (t) => ({ down: [0.7, 1.21, 2.85, 3.38].some((q) => t >= q - 0.02 && t < q + 0.13) }),
  over(v, t, now) {
    const p = now(t), fires = [1.21, 3.38], back = [B1.at + B1.secs, B2.at + B2.secs];
    const spent = fires.some((f, i) => t >= f && t < back[i]!), since = t - Math.max(-9, ...fires.filter((f) => t >= f));
    // The burn it still has: a bright ring close round the craft, gone once it is spent, back with the next catch.
    const home = Math.max(-9, ...back.filter((b) => t >= b)), k = spent ? 0 : ease(t, home, home + 0.3);
    hoop(v, p, 27, "255,236,170", 2.6, 0.95 * k); hoop(v, p, 27, "255,190,80", 6.5, 0.28 * k);
    if (since < 0.62) {
      // Fired: a blast out of its outer side, and the front of it running away.
      const f = fires.filter((q) => t >= q).at(-1)!, at = now(f), a = now(f - 0.02), b = now(f + 0.24), c = now(f + 0.28), u = unit([at[0] - a[0], at[1] - a[1]]), w = unit([c[0] - b[0], c[1] - b[1]]), side = Math.sign(u[0] * w[1] - u[1] * w[0]) || 1, out: P2 = [u[1] * side, -u[0] * side], q = since / 0.62;
      for (const [o, l, wd] of [[0, 120, 17], [0.35, 88, 10], [-0.35, 88, 10]] as const) { const dir = unit(add(out, u, o - 0.25)), pts = Array.from({ length: 12 }, (_, i) => add(p, dir, 12 + l * (1 - q * 0.5) * (1 - i / 11))); ribbon(v, pts, "0,200,255", wd * (1 - q), 1.0 * (1 - q)); }
      shine(v, "190,240,255", add(p, out, 12), 62, 1 - q); hoop(v, at, 16 + 118 * (1 - (1 - q) ** 2), "170,235,255", 5 * (1 - q) + 0.4, 0.95 * (1 - q));
    }
  },
};

/* C: dive low. */
const D0 = 0.75, D1 = 2.35, DS = 0.92;
const C15: Stay = { i: 15, dir: -1, c: () => [-30, 0], r: (t) => mix(102, 51, ease(t, D0, D0 + 0.75)), w: (t) => keys(t, [[D0, 2.7], [D0 + 0.8, 9.4], [D1, 11.4]]) };
const C19: Stay = { i: 19, dir: 1, c: () => [-26, -960], r: (t) => mix(94, 78, ease(t, D1 + DS, D1 + DS + 0.4)), w: () => 4.6 };
const C: Shot = {
  worlds: { 13: [70, 440, 33, 74, 2], 14: [90, 220, 33, 74, 3], 15: [-30, 0, 36, 102, 0], 16: [112, -240, 33, 74, 1], 17: [-120, -470, 33, 74, 2], 18: [116, -710, 33, 74, 3], 19: [-26, -960, 34, 94, 1], 20: [70, -1180, 33, 74, 0], 21: [-50, -1400, 33, 74, 2], 22: [50, -1620, 33, 74, 3] },
  stays: [C15, C19], hops: [{ at: D1, secs: DS }],
  power: (t) => (t < D1 + DS ? mix(0.2, 1, ease(t, D0, D0 + 1.1)) : 0.35),
  eye: (t) => ({ x: keys(t, [[D1, -10], [D1 + DS, 0]]), y: keys(t, [[0, -40], [D1 - 0.1, -60], [D1 + DS, -900]]), yaw: 0.02 }),
  hold: (t) => ({ down: t > D0 && t < D1 }),
  under(v, t) { hoop(v, [-30, 0], 102, "84,228,134", 1.8, 0.45 * ease(t, D0 + 0.1, D0 + 0.5) * (1 - ease(t, D1, D1 + 0.6)), [5, 9]); },
  over(v, t, now) {
    const low = ease(t, D0 + 0.4, D0 + 0.9), c: P2 = [-30, 0];
    if (t < D1 && low > 0) {
      // Skimming: the air it cuts through burns, and sparks fly off behind it.
      const pts = Array.from({ length: 30 }, (_, i) => { const q = now(t - 0.3 * (1 - i / 29)), d = unit([q[0] - c[0], q[1] - c[1]]); return add(c, d, 38.5); }); ribbon(v, pts, "255,150,60", 12, 0.95 * low); ribbon(v, pts, "255,240,200", 4, 0.9 * low);
      const p = now(t), d = unit([p[0] - c[0], p[1] - c[1]]); shine(v, "255,190,110", add(c, d, 40), 44, 0.95 * low);
      for (let i = 0; i < 26; i++) { const life = 0.34, f = t * 3 + i * 0.618, age = (f - Math.floor(f)) * life, q = now(t - age), q0 = now(t - age - 0.01), e = unit([q[0] - c[0], q[1] - c[1]]), u = unit([q[0] - q0[0], q[1] - q0[1]]), h = (i * 0.377) % 1, go = age * (90 + 190 * h), at = add(add(add(c, e, 42), u, go * 0.75), e, go * 0.8), tail = add(add(at, u, -7), e, -6); ribbon(v, [tail, [mix(tail[0], at[0], 0.5), mix(tail[1], at[1], 0.5)], at], i % 3 ? "255,170,80" : "255,240,210", 3.2 * (1 - age / life), 1.2 * low * (1 - age / life)); }
    }
    const go = t - D1; if (go > 0 && go < 0.5) { const q = go / 0.5; hoop(v, now(D1), 14 + 150 * (1 - (1 - q) ** 2), "200,240,255", 6 * (1 - q) + 0.4, 0.9 * (1 - q)); shine(v, "255,220,160", now(D1), 90, 0.9 * (1 - q)); }
    // Past the worlds it has no need of, each one's orbit lights for a moment.
    if (go > 0) for (const i of [16, 17, 18]) { const w = C.worlds[i]!, when = D1 + (DS * -w[1]) / 960, a = t - when; if (a > 0 && a < 0.45) hoop(v, [w[0], w[1]], 74 + 26 * a, "255,236,190", 4, 0.8 * (1 - a / 0.45)); }
  },
};
export default [
  scene("a", 4.7, [0.55, 1.5, 2.35, 3.1, 3.42, 4.35], A),
  scene("b", 4.9, [0.45, 1.12, 1.33, 2.1, 3.5, 4.4], B),
  scene("c", 4.4, [0.5, 1.2, 1.95, 2.5, 2.95, 3.7], C),
] satisfies Scene[];

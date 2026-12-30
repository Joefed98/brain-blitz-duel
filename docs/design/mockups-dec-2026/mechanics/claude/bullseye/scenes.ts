/** Flightpath's three ideas on its own 3D archery field: the game's stand, bow, arrows, flags and light, set out by hand each frame. Metres: x across, y down the lane, z up. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, type G, keys, mix, rgba } from "../_rig/kit";
import { __priv as F, ArcheryField } from "@/lib/three/games/field3d";
import { __priv as L } from "@/lib/arcade/flightLook.renderer";
import { b } from "@/lib/three/games/lookKit3d";

type V = T.Vector3;
type P2 = [number, number];
type C2 = CanvasRenderingContext2D;
const { faceAt, onScreen, POINT, FACING, RIGHT, UP } = F as any;
const PCT = 88, FAR = -2.3 + (11.3 * 82) / PCT;
/** A point of the face, cm from its middle. */
const face = (x: number, y: number, out = 0.115): V => faceAt(FAR, (x * 0.784) / 60, (y * 0.784) / 60, out);
const START: V = POINT(1);
const STUCK_LEN = 0.8 * (L as any).fpStuckBig(PCT);

/** One arrow's whole life: loosed, how long it flies, how high its arc is, where it strikes, how it stands (towards its nock). */
interface Shaft { at: number; fly: number; high: number; to: V; stand: V; n: number }
const shaft = (at: number, fly: number, high: number, x: number, y: number, stand: P2, n = 0, to = face(x, y)): Shaft => ({ at, fly, high, to, stand: b(stand[0], -1, stand[1]).normalize(), n });
const along = (a: Shaft, v: number): V => START.clone().lerp(a.to, v).add(new T.Vector3(0, 4 * a.high * v * (1 - v), 0));
const lands = (a: Shaft) => a.at + a.fly;
interface Now { tip: V; back: V; len: number; wide: number; flex: number; roll: number; stuck: boolean }
/** Where it is and which way its nock lies at second t; null before it is loosed. */
function where(a: Shaft, t: number): Now | null {
  if (t < a.at) return null;
  if (t >= lands(a)) { const age = t - lands(a); return { tip: a.to, back: a.stand, len: STUCK_LEN, wide: STUCK_LEN * 1.25, flex: 0.03 * Math.exp(-age * 7) * Math.sin(age * 95), roll: a.n * 0.7, stuck: true }; }
  const v = (t - a.at) / a.fly, way = along(a, v + 0.01).sub(along(a, v - 0.01)).normalize().negate();
  const k = v * v, wide = mix(1.075, STUCK_LEN * 1.25, k) * mix(1, 1.15, Math.sin(Math.PI * v));
  return { tip: along(a, v), back: way.lerp(a.stand, k * 0.9).normalize(), len: mix(0.86, STUCK_LEN, k), wide, flex: 0.04 * Math.exp(-(t - a.at) * 6) * Math.sin((t - a.at) * 70), roll: 0.4, stuck: false };
}

interface Look {
  shafts: Shaft[];
  /** The draw: [begins, full, let go] for each arrow. */
  pulls: [number, number, number][];
  /** The sight, cm on the face's plane; null hides it. */
  sight: (t: number) => P2 | null;
  /** Closer in on a point of the face, and the view lifted (signed px). */
  zoom?: (t: number) => number; on?: P2; lift?: (t: number) => number;
  wind?: number;
  under?: (g: C2, to: (v: V) => P2, s: number, t: number) => void;
  air?: (g: C2, to: (v: V) => P2, s: number, t: number) => void;
  hide?: (n: number, t: number) => boolean;
  thumb: (t: number) => { x: number; y: number; down: boolean; from?: P2[] };
}
let frame: { now: any; look: Look; t: number } | null = null;
const scr = (now: any) => (v: V): P2 => { const p = onScreen(v); return [now.f.ox + p.x * now.f.s, now.f.oy + p.y * now.f.s]; };

/* The field asks these where its arrows and its sight are; the scene answers instead of the round. */
const field = ArcheryField.prototype as any;
field.placeLanded = function () {};
field.placeFlight = function () {
  if (!frame) return;
  const { look, t } = frame;
  look.shafts.forEach((a) => {
    const q = where(a, t);
    if (!q || look.hide?.(a.n, t)) return;
    const o = this.take(1, q.stuck ? 4 : 6);
    this.aim(o.o, q.tip, q.back.clone().negate(), q.len, q.roll, q.wide);
    o.flex.value = q.flex;
  });
};
const sightWas = field.placeSight;
field.placeSight = function (now: any, size: any) {
  sightWas.call(this, now, size);
  const at = frame?.look.sight(frame.t);
  if (!at) return void (this.sight.mesh.visible = false);
  const p = scr(now)(face(at[0], at[1])), r = (L as any).fpFaceAt(now.pct).r * 0.325 * now.f.s, w = r + 4 * Math.max(1, now.f.s);
  this.sight.place(size, { x: p[0], y: p[1] }, { x: w, y: 0 }, { x: 0, y: -w });
};

/** A tapering ribbon, newest last. */
function ribbon(g: C2, pts: P2[], colour: string, w: number, a: number) {
  if (pts.length < 3) return;
  const side = pts.map((_, i) => { const q = pts[Math.min(i + 1, pts.length - 1)]!, o = pts[Math.max(i - 1, 0)]!, dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l] as P2; });
  for (const [m, o] of [[2.4, 0.2], [1, 0.75]] as const) for (let i = 1; i < pts.length; i++) {
    const k0 = (i - 1) / (pts.length - 1), k1 = i / (pts.length - 1), A = pts[i - 1]!, B = pts[i]!, n0 = side[i - 1]!, n1 = side[i]!, w0 = (w * m * k0) / 2, w1 = (w * m * k1) / 2;
    g.beginPath(); g.moveTo(A[0] + n0[0] * w0, A[1] + n0[1] * w0); g.lineTo(B[0] + n1[0] * w1, B[1] + n1[1] * w1); g.lineTo(B[0] - n1[0] * w1, B[1] - n1[1] * w1); g.lineTo(A[0] - n0[0] * w0, A[1] - n0[1] * w0); g.closePath();
    g.fillStyle = rgba(colour, a * o * k1 * k1); g.fill();
  }
}
const light = (g: C2, x: number, y: number, r: number, c: string, a: number) => { if (a <= 0.005) return; g.save(); g.globalCompositeOperation = "lighter"; const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, rgba(c, a)); f.addColorStop(0.4, rgba(c, a * 0.35)); f.addColorStop(1, rgba(c, 0)); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
/** Straw and splinters thrown out of the butt. */
function burst(g: C2, x: number, y: number, age: number, s: number, n: number, colours: string[], reach = 60) {
  if (age < 0 || age > 0.75) return;
  const q = age / 0.75; g.save(); g.lineCap = "round";
  for (let i = 0; i < n; i++) { const a = i * 2.399, v = reach * (0.35 + ((i * 0.618) % 1)) * s, d = v * (1 - (1 - q) ** 2.2), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.85 + 70 * s * q * q, l = (3 + ((i * 0.377) % 1) * 7) * s, r = a + q * 5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(r) * l, py + Math.sin(r) * l); g.strokeStyle = colours[i % colours.length]!; g.globalAlpha = (1 - q) ** 0.8; g.lineWidth = (1 + ((i * 0.71) % 1) * 1.4) * s; g.stroke(); }
  g.restore();
}

const hooks = (o: Look): Scene["hooks"] => ({
  "flightLook.fpLookNow": (orig, a, t) => {
    const now = orig(...a), z = o.zoom?.(t) ?? 1, up = o.lift?.(t) ?? 0, on = onScreen(face(...(o.on ?? [0, 0]), 0)), f0 = now.f;
    const f = { ...f0, s: f0.s * z, ox: f0.ox + on.x * f0.s * (1 - z) + (z - 1) * 18 * f0.s, oy: f0.oy + on.y * f0.s * (1 - z) + up * f0.s };
    const pull = o.pulls.find((p, i) => t < p[2] + 0.02 || i === o.pulls.length - 1)!, gone = Math.min(...o.pulls.map((p) => (t >= p[2] ? t - p[2] : 9))) * 60;
    const k = t < pull[2] ? ease(t, pull[0], pull[1]) : 0, held = clamp((t - pull[1]) / 1.4), before = o.pulls.filter((p) => p[2] <= t), last = before.at(-1)?.[2] ?? -9, more = t < pull[2];
    const newest = o.shafts.filter((q) => t >= lands(q)).map(lands).at(-1) ?? -9, jolt = newest > 0 && t - newest < 0.5 ? Math.exp(-(t - newest) * 9) * Math.cos((t - newest) * 40) * 1.6 : 0;
    const nock = more ? clamp((t - last - 0.12) / 0.2) : 0, kick = gone < 20 ? Math.exp(-gone / 5) : 0;
    const out = {
      ...now, f, pct: PCT, shift: { x: 0, y: 0 }, fin: null, jolt, flying: null, sight: !!o.sight(t), left: 3, lift: 0, landed: [],
      flag: { ...(L as any).flagOf(o.wind ?? 2, 1), side: 1 },
      bow: { draw: gone < 40 && k < 0.02 ? -0.42 * Math.exp(-gone / 6) * Math.sin(gone * 1.4 + 1.2) : k, breath: more ? nock * (1 - held * 0.7) : 0, pull: k, dx: Math.sin(t * 2.6) * 1.4 + kick * 5, dy: Math.cos(t * 2.1) * 1.2 - kick * 6 - up * 0.65, arrow: nock },
    };
    frame = { now: out, look: o, t };
    return out;
  },
  "flightLook.drawFlightLookUnder": (orig, a, t) => {
    orig(...a);
    const g = a[0] as C2, now = a[1], to = scr(now);
    for (const q of o.shafts) if (q.high > 1.2 && t > q.at && t < lands(q)) shadow(g, to, q, (t - q.at) / q.fly, now.f.s);
    o.under?.(g, to, now.f.s, t);
  },
  "flightLook.drawFlightLookShades": (_, a, t) => {
    // Long shadows on the straw, away from the sun behind his left shoulder.
    const g = a[0] as C2, now = a[1], to = scr(now); let any = false;
    for (const q of o.shafts) {
      if (t < lands(q) || o.hide?.(q.n, t)) continue;
      any = true; const p = to(q.to), s = now.f.s; g.save(); g.lineCap = "round";
      for (const [w, al] of [[7, 0.13], [4, 0.22]] as const) { g.beginPath(); g.moveTo(...p); g.lineTo(p[0] + 34 * s, p[1] + 44 * s); g.strokeStyle = `rgba(40,20,5,${al})`; g.lineWidth = w * s; g.stroke(); }
      g.restore();
    }
    return any;
  },
  "flightLook.drawFlightLookAir": (_, a, t) => {
    const g = a[0] as C2, now = a[1], to = scr(now), s = now.f.s;
    for (const q of o.shafts) {
      const n = where(q, t); if (!n) continue;
      if (!n.stuck) {
        const v = (t - q.at) / q.fly, tail = n.tip.clone().addScaledVector(n.back, n.len), e = to(tail), pts: P2[] = [];
        for (let i = 0; i <= 18; i++) { const w = v - 0.05 - (0.26 * (18 - i)) / 18; if (w > 0) pts.push(to(along(q, w))); }
        const end = pts.at(-1); if (end) { const dx = e[0] - end[0], dy = e[1] - end[1]; pts.forEach((p, i) => { const m = (i / (pts.length - 1)) ** 2; p[0] += dx * m; p[1] += dy * m; }); ribbon(g, pts, "#FFFFFF", 5.5 * s, 0.75); }
      } else { const p = to(q.to), age = t - lands(q); light(g, p[0], p[1], 60 * s, "#FFE2A0", 0.75 * Math.exp(-age * 7)); burst(g, p[0], p[1], age, s, 14, ["#F4DC9A", "#E9C069", "#D7A13F"], 44); }
    }
    o.air?.(g, to, s, t);
    return true;
  },
});
/** The shadow a high arrow drags up the lane: soft while it is high, sharper as it comes down. */
function shadow(g: C2, to: (v: V) => P2, q: Shaft, v: number, s: number) {
  const p = along(q, v), y = -p.z, near = clamp((v - 0.25) / 0.7), a = to(b(p.x, y - 0.75, 0)), c = to(b(p.x, y + 0.75, 0)), w = (9 * s * 6) / (y + 4);
  g.save(); g.lineCap = "round";
  for (const [m, al] of [[2.6, 0.1], [1.7, 0.16], [0.9, 0.3]] as const) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.lineWidth = w * m * mix(1.3, 0.8, near); g.strokeStyle = `rgba(14,26,4,${al * mix(0.7, 1.25, near) * (1 - ease(v, 0.95, 1))})`; g.stroke(); }
  g.restore();
}
const sway = (x: number, y: number, t: number, a = 1): P2 => [x + a * (2.2 * Math.sin(t * 2.7) + Math.sin(t * 6.1)), y + a * (1.8 * Math.cos(t * 2.2) + Math.sin(t * 5.3))];
const make = (id: string, secs: number, stills: number[], o: Look, more: Partial<Scene> = {}, score: (t: number) => number = () => 3): Scene => ({
  id, secs, stills, tick: () => 60, settle: 40, hooks: hooks(o),
  edit(s, t) {
    const n = score(t), one = { ring: 10, x10: 1, hoopOn: 0, hoop: 0, lx: 0, ly: 0, drawV: 1024, gust: 0 };
    Object.assign(s, { arrowIndex: Math.min(11, n), phase: 1, phaseTick: s.tick - 90, drawV: 1024, aimX: 0, aimY: 0, arrows: Array.from({ length: n }, () => ({ ...one })), total: n * 10, ended: 0 });
  },
  art(g: G, t) { const h = o.thumb(t); if (h) g.thumb(h.x, h.y, { down: h.down, from: h.from }); },
  ...more,
});
/** The thumb: down, pulled down the glass, steered a little, lifted. */
const pulling = (pulls: [number, number, number][], x: (i: number) => number, low = 0): Look["thumb"] => (t) => {
  const i = Math.max(0, pulls.findIndex((p, j) => t < p[2] + 0.22 || j === pulls.length - 1)), p = pulls[i]!, k = ease(t, p[0], p[1]), y0 = 556, y1 = 690 + low, down = t >= p[0] && t < p[2], px = x(i);
  return { x: px + 6 * Math.sin(t * 2), y: mix(y0, y1, k), down, from: down && k > 0.05 ? [[px, y0], [px, mix(y0, y1, k * 0.5)]] : undefined };
};

/* A: same moment. The first goes up over the trees; the second flatter; the third flat. All three strike at HIT. */
const HIT = 3.3;
const aPulls: [number, number, number][] = [[0.02, 0.42, 0.8], [1.15, 1.6, 2.12], [2.36, 2.62, HIT - 0.46]];
const A: Look = {
  shafts: [shaft(0.8, HIT - 0.8, 2.9, -2, 4, [-0.2, 0.85], 0), shaft(2.12, HIT - 2.12, 1.15, 5, -1, [0.62, 0.42], 1), shaft(HIT - 0.46, 0.46, 0.2, -3, -5, [-0.62, 0.12], 2)],
  pulls: aPulls,
  sight: (t) => (t < 0.8 ? sway(0, keys(t, [[0, 10], [0.5, 128]]), t) : t > 1.1 && t < 2.12 ? sway(2, keys(t, [[1.1, 70], [1.6, 46]]), t) : t > 2.34 && t < HIT - 0.46 ? sway(0, keys(t, [[2.34, 18], [2.62, 5]]), t, 0.7) : null),
  lift: (t) => keys(t, [[0, 0], [0.45, 92], [1.0, 92], [1.6, 26], [2.6, 26], [3.3, 0]]),
  zoom: (t) => keys(t, [[HIT + 0.05, 1], [HIT + 0.75, 1.75]]),
  air(g, to, s, t) { const p = to(face(0, 0)), age = t - HIT; if (age < 0) return; light(g, p[0], p[1], 190 * s, "#FFD070", 0.6 * Math.exp(-age * 3.2) + 0.14); burst(g, p[0], p[1], age, s, 40, ["#FFF0C0", "#F4DC9A", "#E9C069", "#D7A13F"], 105); if (age < 0.6) { g.save(); g.globalCompositeOperation = "lighter"; g.beginPath(); g.arc(p[0], p[1], (14 + 118 * (1 - (1 - age / 0.6) ** 2)) * s, 0, 7); g.strokeStyle = rgba("#FFE0A0", 0.75 * (1 - age / 0.6)); g.lineWidth = 5 * s * (1 - age / 0.6) + 0.5; g.stroke(); g.restore(); } },
  thumb: pulling(aPulls, () => 176, 40),
};

/* B: through the ring. */
const RING = 0.31, ROPE = 3.05;
interface Hoop { y: number; in: number; way: number; beat: number }
const mid = (a: Shaft, y: number) => { const v = (y + 1.4) / (FAR + 1.4 - 0.115); return { p: along(a, v), t: a.at + a.fly * v }; };
const B1 = shaft(1.12, 0.62, 0.3, 1, 2, [0.4, 0.3], 0), B2 = shaft(3.36, 0.62, 0.3, -4, -3, [-0.45, 0.24], 1);
/** How far over a hoop hangs: straight down just as the arrow meets it. */
const lean = (h: Hoop, a: Shaft, t: number) => h.way * 0.33 * Math.sin((t - mid(a, h.y).t) * h.beat);
const H1: Hoop = { y: 5.4, in: 0, way: 1, beat: 2.7 }, H2: Hoop = { y: 2.6, in: 2.1, way: -1, beat: 2.35 };
const gold = () => new T.MeshStandardMaterial({ color: "#f6c445", emissive: new T.Color("#8a5c08"), emissiveIntensity: 0.55, metalness: 0.75, roughness: 0.28 });
function hang(k: Three, h: Hoop, a: Shaft, t: number, lit: number, drop: number) {
  const { group } = k, c = mid(a, h.y).p, g = new T.Group(), w = lean(h, a, t), shiver = lit > 0 ? 0.16 * lit * Math.sin(t * 60) : 0;
  g.position.set(c.x, c.y + ROPE + drop, c.z); g.rotation.z = w;
  const m = gold(); if (lit > 0) { m.emissive.set("#d8860a"); m.emissiveIntensity = 0.55 + 0.7 * lit; }
  const ring = new T.Mesh(new T.TorusGeometry(RING, 0.024, 16, 72), m); ring.position.y = -ROPE; ring.rotation.y = shiver;
  const band = new T.MeshStandardMaterial({ color: "#8c2b16", roughness: 0.75 });
  for (let i = 0; i < 6; i++) { const q = new T.Mesh(new T.TorusGeometry(RING, 0.0275, 12, 10, 0.2), band); q.rotation.z = (i * Math.PI) / 3 + 0.42; ring.add(q); }
  const hemp = new T.MeshStandardMaterial({ color: "#d8c194", roughness: 0.95 });
  for (const e of [-1, 1]) { const from = new T.Vector3(e * RING * 0.72, -ROPE + RING * 0.72, 0), to = new T.Vector3(0, -ROPE + 1.05, 0), l = to.distanceTo(from), q = new T.Mesh(new T.CylinderGeometry(0.0085, 0.0085, l, 8), hemp); q.position.copy(from).lerp(to, 0.5); q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()); g.add(q); }
  const top = new T.Mesh(new T.CylinderGeometry(0.0105, 0.0105, 4, 8), hemp); top.position.y = -ROPE + 1.05 + 2; g.add(top);
  const knot = new T.Mesh(new T.SphereGeometry(0.024, 10, 8), hemp); knot.position.y = -ROPE + 1.05; g.add(knot, ring);
  g.traverse((o) => { o.renderOrder = 5; }); group.add(g);
}
const bPulls: [number, number, number][] = [[0.02, 0.45, 1.12], [2.2, 2.65, 3.36]];
const rang = (a: Shaft, h: Hoop, t: number) => { const g = t - mid(a, h.y).t; return g < 0 ? 0 : Math.exp(-g * 3.2); };
const hoops = (t: number) => {
  const first = t < 2.05, a = first ? B1 : B2;
  return [{ h: H1, a, t, lit: rang(a, H1, t), drop: 0 }, ...(t > H2.in ? [{ h: H2, a: B2, t, lit: rang(B2, H2, t), drop: 3.2 * (1 - ease(t, H2.in, H2.in + 0.45)) }] : [])];
};
// One swing runs into the next: the first hoop's beat is stretched so that both meetings fall on it.
{ const gap = mid(B2, H1.y).t - mid(B1, H1.y).t; H1.beat = (Math.PI * 2) / gap; }
const B: Look = {
  shafts: [B1, B2], pulls: bPulls,
  sight: (t) => (t < 1.12 ? sway(0, 2, t, mix(2, 0.6, ease(t, 0, 0.6))) : t > 2.15 && t < 3.36 ? sway(-3, -2, t, mix(2.2, 0.6, ease(t, 2.2, 2.9))) : null),
  zoom: (t) => keys(t, [[1.5, 1], [1.95, 1.22], [2.15, 1.22], [2.5, 1], [3.75, 1], [4.5, 1.45]]),
  under(g, to, s, t) { for (const q of hoops(t)) { const w = lean(q.h, q.a, t), c = mid(q.a, q.h.y).p, x = c.x + Math.sin(w) * ROPE, p = to(b(x, q.h.y, 0)), r = to(b(x + RING, q.h.y, 0))[0] - p[0]; g.save(); g.globalAlpha = 1 - clamp(q.drop); for (const [m, al] of [[8, 0.12], [4, 0.2]] as const) { g.beginPath(); g.ellipse(p[0] + 20 * s, p[1], r, r * 0.16, 0, 0, 7); g.lineWidth = m * s; g.strokeStyle = `rgba(14,26,4,${al})`; g.stroke(); } g.restore(); } },
  air(g, to, s, t) {
    for (const q of hoops(t)) { const m = mid(q.a, q.h.y), age = t - m.t; if (age < 0 || age > 0.7) continue; const w = lean(q.h, q.a, t), c = b(m.p.x + Math.sin(w) * ROPE, q.h.y, m.p.y + ROPE * (1 - Math.cos(w))), p = to(c), r = to(c.clone().add(new T.Vector3(RING, 0, 0)))[0] - p[0]; light(g, p[0], p[1], r * 2.2, "#FFD070", 0.75 * q.lit); }
    const last = lands(B2), p = to(face(-2, 0)), age = t - last; if (age > 0) light(g, p[0], p[1], 150 * s, "#FFD070", 0.55 * Math.exp(-age * 2.5) + 0.12);
  },
  thumb: pulling(bPulls, () => 170),
};

/* C: split the arrow. */
const LAY: P2 = [0.5, 0.5], lie = b(LAY[0], -1, LAY[1]).normalize(), first = face(2, 1);
const nth = (k: number) => first.clone().addScaledVector(lie, k * 0.36 * STUCK_LEN);
const C0 = shaft(-9, 1, 0.2, 2, 1, LAY, 0), C1 = shaft(1.0, 0.56, 0.24, 0, 0, LAY, 1, nth(1)), C2s = shaft(3.42, 0.56, 0.24, 0, 0, LAY, 2, nth(2));
const nock = (k: number) => nth(k).addScaledVector(lie, STUCK_LEN * 0.985);
/** Which way the halves fall: across the shaft, flat to the eye. */
const across = new T.Vector3().crossVectors(lie, (RIGHT as V).clone().cross(UP as V)).normalize(), other = new T.Vector3().crossVectors(across, lie).normalize();
/** A shaft split down its length and curled open: carbon outside, pale fibre inside, half its feathers and nock on each. */
function halves(k: Three, tip: V, open: number, turn: number, from: number) {
  const { group } = k, r = 0.0125, carbon = new T.MeshStandardMaterial({ color: "#141c21", roughness: 0.4, metalness: 0.2, side: T.DoubleSide }), wood = new T.MeshStandardMaterial({ color: "#f3d79a", roughness: 0.75, side: T.DoubleSide, emissive: new T.Color("#6b4a1a"), emissiveIntensity: 0.35 });
  const feather = new T.MeshStandardMaterial({ color: "#f3e8cf", roughness: 0.9, side: T.DoubleSide }), bar = new T.MeshStandardMaterial({ color: "#7d6a4c", roughness: 0.9, side: T.DoubleSide }), red = new T.MeshStandardMaterial({ color: "#c5202a", roughness: 0.6 }), amber = new T.MeshStandardMaterial({ color: "#ff9d1c", roughness: 0.45, emissive: new T.Color("#a04a00"), emissiveIntensity: 0.6 });
  for (const e of [-1, 1]) {
    const out = across.clone().multiplyScalar(e * Math.cos(turn)).addScaledVector(other, e * Math.sin(turn)).normalize(), flat = new T.Vector3().crossVectors(out, lie).normalize();
    // Curls away as an arc whose bend grows to its end.
    const pts: V[] = [], dirs: V[] = []; let p = tip.clone().addScaledVector(lie, from * STUCK_LEN * 0.5), n = 26; const step = (STUCK_LEN * (1 - from * 0.5)) / n;
    for (let i = 0; i <= n; i++) { const u = clamp((i / n - from) / (1 - from)), an = open * (0.32 * Math.min(1, u * 5) + 1.75 * u * u), d = lie.clone().multiplyScalar(Math.cos(an)).addScaledVector(out, Math.sin(an)); pts.push(p.clone()); dirs.push(d); p = p.clone().addScaledVector(d, step); }
    const strip = (lo: number, hi: number, w: number, off: number, m: T.Material, round: boolean) => {
      const pos: number[] = [], ix: number[] = [], cuts = round ? 7 : 1;
      for (let i = 0; i <= n; i++) { const nrm = new T.Vector3().crossVectors(flat, dirs[i]!).normalize(); if (nrm.dot(out) < 0) nrm.negate(); for (let j = 0; j <= cuts; j++) { const a = mix(-Math.PI / 2, Math.PI / 2, j / cuts), q = pts[i]!.clone().addScaledVector(flat, Math.sin(a) * w).addScaledVector(nrm, (round ? Math.cos(a) * w : 0) + off); pos.push(q.x, q.y, q.z); } }
      for (let i = Math.round(lo * n); i < Math.round(hi * n); i++) for (let j = 0; j < cuts; j++) { const o = i * (cuts + 1) + j; ix.push(o, o + 1, o + cuts + 1, o + 1, o + cuts + 2, o + cuts + 1); }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo.computeVertexNormals(); const o = new T.Mesh(geo, m); o.renderOrder = 4; group.add(o);
    };
    strip(0, 0.96, r, 0, carbon, true); strip(0, 0.99, r * 0.96, -0.0006, wood, false); strip(0.6, 0.68, r * 1.12, 0, red, true); strip(0.95, 1, r * 1.2, 0, amber, true);
    // Its feather stands off the outside.
    const vane = (a: number, c: number, hi: number, m: T.Material, lift: number) => { const pos: number[] = [], ix: number[] = [], i0 = Math.round(a * n), i1 = Math.round(c * n); for (let i = i0; i <= i1; i++) { const nrm = new T.Vector3().crossVectors(flat, dirs[i]!).normalize(); if (nrm.dot(out) < 0) nrm.negate(); const u = (i / n - 0.74) / 0.21, h = hi * Math.min(1, u * 2.6) * (u > 0.9 ? 1 - (u - 0.9) * 5 : 1), q0 = pts[i]!.clone().addScaledVector(nrm, r).addScaledVector(flat, lift), q1 = pts[Math.min(n, i + 1)]!.clone().addScaledVector(nrm, r + h).addScaledVector(flat, lift); pos.push(q0.x, q0.y, q0.z, q1.x, q1.y, q1.z); if (i < i1) { const o = (i - i0) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo.computeVertexNormals(); const o = new T.Mesh(geo, m); o.renderOrder = 4; group.add(o); };
    vane(0.76, 0.94, 0.05, feather, 0); for (const q of [0.8, 0.86, 0.91]) vane(q, q + 0.02, 0.05, bar, 0.002);
  }
}
const cPulls: [number, number, number][] = [[0.02, 0.4, 1.0], [2.6, 2.95, 3.42]];
const toNock = (k: number, t: number, a: number): P2 => { // cm on the face's plane where the nock is seen
  const p = onScreen(nock(k)), c = onScreen(face(0, 0)), e = onScreen(face(10, 0)), u = onScreen(face(0, 10)); return sway((p.x - c.x) / ((e.x - c.x) / 10), (p.y - c.y) / ((u.y - c.y) / 10), t, a);
};
const C: Look = {
  shafts: [C0, C1, C2s], pulls: cPulls, on: [14, 12],
  hide: (n, t) => (n === 0 && t >= lands(C1)) || (n === 1 && t >= lands(C2s)),
  sight: (t) => (t < 1 ? toNock(0, t, mix(2.4, 0.35, ease(t, 0.05, 0.6))) : t > 2.6 && t < 3.42 ? toNock(1, t, mix(2.4, 0.35, ease(t, 2.6, 3.1))) : null),
  zoom: (t) => keys(t, [[0.9, 1], [1.5, 1.5], [2.1, 2.35], [2.45, 2.35], [2.95, 1.25], [3.5, 1.25], [4.35, 2.2]]),
  air(g, to, s, t) { for (const [a, k] of [[C1, 0], [C2s, 1]] as const) { const age = t - lands(a); if (age < 0) continue; const p = to(nock(k)); light(g, p[0], p[1], 90 * s, "#FFF0C8", 1.0 * Math.exp(-age * 8)); burst(g, p[0], p[1], age, s, 22, ["#F6E2AE", "#E8C987", "#FFF6DC", "#20292E"], 62); } },
  thumb: pulling(cPulls, () => 180),
};
const opened = (age: number) => (age < 0 ? 0 : 1 - Math.exp(-age * 5) * Math.cos(age * 16) * 0.9);
export default [
  make("a", 4.6, [0.6, 0.98, 1.95, 3.14, 3.36, 4.3], A, {}, (t) => (t < HIT ? 3 : 6)),
  make("b", 4.6, [0.3, 1.27, 1.56, 1.98, 2.95, 3.79], B, { three(k, t) { for (const q of hoops(t)) hang(k, q.h, q.a, t, q.lit, q.drop); } }, (t) => (t < lands(B1) ? 3 : t < lands(B2) ? 4 : 5)),
  make("c", 4.8, [0.7, 1.42, 1.6, 2.3, 3.3, 4.5], C, { three(k, t) { const a = t - lands(C1), c = t - lands(C2s); if (a >= 0) halves(k, first, opened(a), 0, 0.33); if (c >= 0) halves(k, nth(1), opened(c), 1.25, 0.33); } }, (t) => (t < lands(C1) ? 4 : t < lands(C2s) ? 5 : 6)),
] satisfies Scene[];

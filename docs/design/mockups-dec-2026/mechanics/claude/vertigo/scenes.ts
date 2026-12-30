/** Vertigo's three ideas on its real screen: each on a short course of its own, laid by the game's own road builder and seen by its own view. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, type G } from "../_rig/kit";
import { VG_LEVELS } from "../../../../../../src/lib/arcade/vertigo";
import { vgHeading, vgLayout, vgScenePt, type VgLayout } from "../../../../../../src/lib/arcade/vertigoView";
import { __priv as V3 } from "../../../../../../src/lib/three/games/vertigoStone3d";

const U = 1024, R = 0.3;
const v3 = (a: readonly number[]) => new T.Vector3(a[0], a[1], a[2]);

/* ---------------- a course of our own ---------------- */
interface Bit { len: number; turn?: number; kind?: number; hw?: number; wrap?: true; cushion?: true }
/** 0 start, 1 deck, 4 gap, 6 finish: the game's own kinds. `turn`: radians a unit. */
function course(bits: Bit[]) {
  let s = 0;
  const pieces = bits.map((b, i) => {
    const p = { kind: b.kind ?? 1, s1: Math.round(s * U), s2: Math.round((s + b.len) * U), hw: Math.round((b.hw ?? 1) * U), turn: ((b.turn ?? 0) * 1000) / 140, drift: 0, strip: 0, rows: [], safe: [], rowLen: 0, swing: 0, phase: 0, ...(i < bits.length - 1 ? { nx: [i + 1] } : {}), wrap: b.wrap, cushion: b.cushion };
    s += b.len;
    return p;
  });
  const fin = pieces.at(-1)!;
  return { level: "normal", rules: VG_LEVELS.normal, pieces, gems: [], s0: 2 * U, gate: fin.s1 + 614, plain: 2400, rev: 2, routes: [], proof: [], par: 2000, draws: 1 } as any;
}

/* ---------------- one idea: a path for the ball, a camera, extra stone ---------------- */
interface Body { p: T.Vector3; n: T.Vector3 }
interface Idea {
  L: VgLayout;
  secs: number;
  s(t: number): number;
  body(t: number): Body;
  /** The spin (radians a second about a world axis); none: it rolls by the ground it covers. */
  spin?(t: number, roll: T.Vector3): T.Vector3;
  cam(t: number): { eye: T.Vector3; at: T.Vector3; up: T.Vector3; fov: number };
  road?(out: any, L: VgLayout): void;
  /** How fast it looks: the road at the foot streaks. */
  rush?(t: number): number;
}
const turned = new WeakMap<Idea, T.Quaternion[]>();
const STEP = 1 / 120;
function spun(o: Idea, t: number): T.Quaternion {
  let list = turned.get(o);
  if (!list) {
    list = [new T.Quaternion().setFromEuler(new T.Euler(0.4, 0.15, 0))];
    for (let i = 0; i < o.secs / STEP + 4; i++) {
      const a = o.body(i * STEP), b = o.body((i + 1) * STEP), d = b.p.clone().sub(a.p);
      const roll = a.n.clone().cross(d).multiplyScalar(1 / R / STEP);
      const w = o.spin?.(i * STEP, roll) ?? roll, k = w.length() * STEP;
      list.push(k < 1e-6 ? list[i]!.clone() : new T.Quaternion().setFromAxisAngle(w.clone().normalize(), k).multiply(list[i]!));
    }
    turned.set(o, list);
  }
  return list[Math.round(clamp(t / STEP, 0, list.length - 1))]!;
}
const flip = (v: T.Vector3): [number, number, number] => [v.x, -v.z, v.y];
function hooks(o: Idea): Scene["hooks"] {
  return {
    "vertigoStone.sceneOf": (orig, [ctx, s, size], t) => {
      const c = o.cam(t), v = orig(ctx, s, size, { eye: c.eye.toArray(), target: c.at.toArray(), up: c.up.toArray(), fovY: c.fov });
      v.L = o.L;
      v.at = o.s(t);
      if (o.rush) v.rush = o.rush(t);
      return v;
    },
    "vertigoStone.paintBall": (orig, [v, pose, lit, dark], t) => {
      const q = spun(o, t), ax = (x: number, y: number, z: number) => flip(new T.Vector3(x, y, z).applyQuaternion(q));
      orig(v, { ...pose, centre: flip(o.body(t).p), axle: ax(1, 0, 0), ahead: ax(0, 0, -1), up: ax(0, 1, 0), squash: 1, size: 1 }, lit, dark);
    },
    "vertigoStone.paintShadow": () => undefined,
    "vertigoStone.paintBoost": () => undefined,
    "vertigoStone3d.layRoad": (orig, [L, keep]) => {
      const mine = (p: any) => !p.wrap && (!keep || keep(p)), out = orig(L, L === o.L ? mine : keep);
      if (L === o.L) {
        for (const p of L.course.pieces as any[]) if (p.turn && !p.cushion) {
          const there = [] as T.Vector3[], a = p.s1 / U, b = p.s2 / U, hw = p.hw / U - 0.071;
          for (let s = a; s < b - 0.12; s += 2) for (const e of [-1, 1]) there.push(v3(vgScenePt(L, s + Math.min(1, (b - s) / 2), e * hw, -0.035)));
          out.kerbs = out.kerbs.filter((m: T.Matrix4) => !there.some((q) => q.distanceTo(new T.Vector3().setFromMatrixPosition(m)) < 0.01));
          kerbs(out, L, p, hw, -0.035, 1, 1);
        }
        o.road?.(out, L);
      }
      return out;
    },
  };
}
const edit = (o: Idea, more?: (s: any, t: number) => void) => (s: any, t: number) => {
  const at = o.s(t) * U;
  let pi = o.L.course.pieces.findIndex((p) => at < p.s2);
  if (pi < 0) pi = o.L.course.pieces.length - 1;
  Object.assign(s, { phase: 1, s: Math.round(at), u: 0, tu: 0, h: 0, air: 0, pi, route: 0, boost: 0, cells: 1, sp: -1, prog: 0, gi: 0, gemTick: -999, cellTick: -999, boosts: 0, gems: 0, hops: 0, paid: 0, best: Math.round(Math.max(at, t > 1.72 ? o.s(1.72) * U : 0)) + 30 * U, ended: 0, falls: 0 });
  more?.(s, t);
};
/** Where it touches: a soft dark round lying on the surface, tightening as it nears. */
function contact(k: any, p: T.Vector3, n: T.Vector3, gap: number, size = 1) {
  const a = clamp(1 - gap / 1.3);
  if (a <= 0) return;
  k.group.add(disc(p.clone().addScaledVector(n, -gap - R + 0.022), n, 0.36 * size * (1 + gap * 0.5), "10,14,20", 0.62 * a));
}
const pics = new Map<string, T.Texture>();
function soft(rgb: string): T.Texture {
  let m = pics.get(rgb);
  if (!m) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!, f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, `rgba(${rgb},1)`); f.addColorStop(0.45, `rgba(${rgb},.72)`); f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
    pics.set(rgb, (m = new T.CanvasTexture(c)));
    m.colorSpace = T.SRGBColorSpace;
  }
  return m;
}
function disc(p: T.Vector3, n: T.Vector3, r: number, rgb: string, a: number, add = false) {
  const m = new T.Mesh(new T.PlaneGeometry(2 * r, 2 * r), new T.MeshBasicMaterial({ map: soft(rgb), transparent: true, opacity: a, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide, ...(add ? { blending: T.AdditiveBlending } : {}) }));
  m.position.copy(p);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
  return m;
}
const at = (g: G, p: T.Vector3) => g.at3(p.x, p.y, p.z);
/** A strip of light through points of the world, fading to nothing at its tail. `side`: which way it is wide. */
function ribbon(k: any, pts: T.Vector3[], side: (i: number) => T.Vector3, wide: number, colour: string, a: number) {
  const at: number[] = [], tint: number[] = [], ix: number[] = [], c = new T.Color(colour), n = pts.length - 1;
  pts.forEach((p, i) => {
    const f = i / n, w = side(i).clone().normalize().multiplyScalar(wide * (0.25 + 0.75 * f)), v = a * f * f;
    for (const e of [-1, 0, 1]) (at.push(p.x + w.x * e, p.y + w.y * e, p.z + w.z * e), tint.push(...(e ? [0, 0, 0] : [c.r * v, c.g * v, c.b * v])));
    if (i) for (const j of [0, 1]) { const q = i * 3 + j; ix.push(q - 3, q - 2, q + 1, q - 3, q + 1, q); }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(ix);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false }));
  m.frustumCulled = false;
  k.group.add(m);
}
/** The line it has rolled, laid on the road from the ball's foot back. */
function wake(k: any, o: Idea, t: number, secs: number, colour: string, a: number, from = 0) {
  if (a <= 0 || t - from < 0.06) return;
  const N = 30, b = Array.from({ length: N + 1 }, (_, i) => o.body(Math.max(from, t - secs * (1 - i / N))));
  const pts = b.map((q) => q.p.clone().addScaledVector(q.n, -R + 0.02));
  ribbon(k, pts, (i) => { const d = b[Math.min(N, i + 1)]!.p.clone().sub(b[Math.max(0, i - 1)]!.p); return d.lengthSq() < 1e-9 ? new T.Vector3(1, 0, 0) : d.cross(b[i]!.n); }, 0.1, colour, a);
}
/** The ball's own turn, seen: light dragged round it in rings about the axis it spins on. */
function whirl(k: any, o: Idea, t: number, axis: T.Vector3, a: number, colour: string, turn: number) {
  if (a <= 0) return;
  const c = o.body(t).p, e = axis.clone().normalize(), up = Math.abs(e.y) > 0.8 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0), x = up.cross(e).normalize(), y = e.clone().cross(x);
  for (const [z, off, long] of [[-0.86, 0.4, 3.6], [-0.6, 2.2, 4], [-0.28, 4.4, 4.2], [0.05, 1.2, 4], [0.36, 3.1, 4.4], [0.66, 5.2, 4], [0.88, 0.9, 3.6]] as const) {
    const r = R * 1.05 * Math.sqrt(1 - z * z), N = 36;
    const pts = Array.from({ length: N + 1 }, (_, i) => { const q = turn + off - long * (1 - i / N); return c.clone().addScaledVector(e, z * R * 1.05).addScaledVector(x, Math.cos(q) * r).addScaledVector(y, Math.sin(q) * r); });
    ribbon(k, pts, () => e, 0.017, colour, a);
  }
}
/** The game's kerb blocks laid again round a tight bend, each as long as its own side of it. */
function kerbs(out: any, L: VgLayout, p: any, hw: number, y: number, fat: number, tall: number) {
  const a = p.s1 / U, b = p.s2 / U, bend = (p.turn * 140) / 1000, step = bend ? 1 : 2;
  for (const e of [-1, 1]) {
    const long = 1 - e * bend * hw, n = Math.max(1, Math.round(((b - a) * long) / step));
    for (let i = 0; i < n; i++) { const s = mix(a, b, (i + 0.5) / n); out.kerbs.push(V3.pose(vgScenePt(L, s, e * hw, y), vgHeading(L, s), fat, tall, ((b - a) * long) / n / 2)); }
  }
}

/* ================ A: over the edge ================ */
const HALF = 0.72, EDGE = 0.3, THICK = 0.6;
/** The slab's outline by the way round it from the middle of its top (right is positive): place and which way is up there. */
function round(q: number): { u: number; y: number; nu: number; ny: number } {
  const all = 4 * HALF + 2 * Math.PI * EDGE;
  let k = ((q % all) + all) % all;
  if (k <= HALF) return { u: k, y: 0, nu: 0, ny: 1 };
  k -= HALF;
  if (k <= Math.PI * EDGE) { const a = k / EDGE; return { u: HALF + EDGE * Math.sin(a), y: -EDGE + EDGE * Math.cos(a), nu: Math.sin(a), ny: Math.cos(a) }; }
  k -= Math.PI * EDGE;
  if (k <= 2 * HALF) return { u: HALF - k, y: -THICK, nu: 0, ny: -1 };
  k -= 2 * HALF;
  if (k <= Math.PI * EDGE) { const a = Math.PI + k / EDGE; return { u: -HALF + EDGE * Math.sin(a), y: -EDGE + EDGE * Math.cos(a), nu: Math.sin(a), ny: Math.cos(a) }; }
  k -= Math.PI * EDGE;
  return { u: -HALF + k, y: 0, nu: 0, ny: 1 };
}
const ALL = 4 * HALF + 2 * Math.PI * EDGE;
const LA = vgLayout(course([{ kind: 0, len: 6, hw: 1.2 }, { len: 26, hw: HALF + EDGE, wrap: true }, { len: 8, turn: 0.1 }, { len: 9 }, { kind: 6, len: 14, hw: 2.1 }]));
const WALL = 17;
const roadA = (out: any, L: VgLayout) => {
  const s0 = 6, s1 = 32, n = 80, m = 56, last: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const s = mix(s0, s1, i / n), row: number[] = [];
    for (let j = 0; j <= m; j++) { const q = (j / m) * ALL, a = round(q); row.push(out.pave.point(vgScenePt(L, s, a.u, a.y), q / 2 + 0.36, s / 4)); }
    if (i) for (let j = 0; j < m; j++) out.pave.ix.push(last[0]![j]!, last[0]![j + 1]!, row[j + 1]!, last[0]![j]!, row[j + 1]!, row[j]!);
    last[0] = row;
  }
  // What shuts the top: a dry-stone wall of the road's own kerb blocks, right across it, grass in its cap.
  const th = vgHeading(L, WALL) + Math.PI / 2;
  for (let k = 0; k < 6; k++) for (const d of [-0.16, 0.16]) out.kerbs.push(V3.pose(vgScenePt(L, WALL + d * (1 - k * 0.06), (k % 2 ? 0.03 : -0.03) + d * 0.3, 0.13 + k * 0.255), th + (k % 2 ? Math.PI : 0), 2.3, 1.24, 0.99 - k * 0.012));
  for (let i = 0; i < 26; i++) out.tufts.push(V3.pose(vgScenePt(L, WALL + Math.sin(i * 7.1) * 0.2, -0.95 + i * 0.076, i % 3 ? 1.5 : 0), i * 2.3, 0.2 + 0.1 * Math.sin(i * 3)));
  for (let i = 0; i < 40; i++) for (const e of [-1, 1]) if ((i * 13 + (e > 0 ? 5 : 0)) % 4) out.tufts.push(V3.pose(vgScenePt(L, s0 + 0.4 + i * 0.64, e * (HALF + 0.12), -0.03), i * 2.3 + e, 0.13));
};
const qA = (t: number) => keys(t, [[0, -0.25], [0.7, -0.1], [1.15, 0.62], [2.0, HALF + Math.PI * EDGE + 0.35], [2.7, HALF + Math.PI * EDGE + 1.05], [3.55, ALL - HALF - 0.1], [4.1, ALL + 0.05], [4.6, ALL + 0.05]]);
const sA = (t: number) => lin(t, [[0, 8.2], [1.1, 13], [2, 15.9], [2.8, 18.4], [3.6, 21.6], [4.6, 26.6]]);
const onA = (t: number, over = 0) => { const a = round(qA(t)), s = sA(t), h = vgHeading(LA, s), p = v3(vgScenePt(LA, s, a.u + a.nu * (R + over), a.y + a.ny * (R + over))); return { p, n: new T.Vector3(a.nu * Math.cos(h), a.ny, a.nu * Math.sin(h)) }; };
const A: Idea = {
  L: LA, secs: 4.6, s: sA, body: (t) => onA(t),
  cam(t) {
    // Its up is the ground's under the ball, a little late and smoothed, so the world turns over and the road does not.
    const n = new T.Vector3(), w = 14;
    let nu = 0, ny = 0, ru = 0, ry = 0;
    for (let i = 0; i <= w; i++) { const a = round(qA(Math.max(0, t - 0.05 + (i / w - 0.5) * 0.5))); nu += a.nu; ny += a.ny; }
    { const a = round(qA(t)); ru = a.u + a.nu * R; ry = a.y + a.ny * R + EDGE; }
    const l = Math.hypot(nu, ny) || 1; nu /= l; ny /= l;
    const hN = ru * nu + ry * ny, tu = ny, ty = -nu, hT = ru * tu + ry * ty, s = sA(t);
    const on = (ds: number, up: number, k: number) => v3(vgScenePt(LA, s + ds, nu * (hN + up) + tu * hT * k, -EDGE + ny * (hN + up) + ty * hT * k));
    const h = vgHeading(LA, s);
    return { eye: on(-3, 1.55, 0.62), at: on(4.2, -0.7, 0.62), up: n.set(nu * Math.cos(h), ny, nu * Math.sin(h)), fov: 62 + 6 * ease(t, 0.6, 1.2) * (1 - ease(t, 4, 4.5)) };
  },
  road: roadA,
  rush: (t) => 0.3 * ease(t, 0.6, 1.1),
};

/** The race camera, kept behind the ball through a corner sharper than the game deals today: its place and its heading are both smoothed. */
function chase(L: VgLayout, ball: (t: number) => T.Vector3, s: (t: number) => number, t: number, secs: number, fov: number) {
  const eye = new T.Vector3(), look = new T.Vector3();
  let n = 0;
  for (let i = -9; i <= 9; i++) {
    const k = clamp(t + i * 0.035 - 0.05, 0, secs), p = ball(k), a = 0.6 * vgHeading(L, s(k)) + 0.4 * vgHeading(L, s(k) + 2.4);
    eye.add(new T.Vector3(p.x - Math.sin(a) * 3.05, p.y + 1.62, p.z + Math.cos(a) * 3.05));
    look.add(new T.Vector3(p.x + Math.sin(a) * 4.1, p.y - 0.78, p.z - Math.cos(a) * 4.1));
    n++;
  }
  return { eye: eye.divideScalar(n), at: look.divideScalar(n), up: new T.Vector3(0, 1, 0), fov };
}

/* ================ B: put spin on it ================ */
const LB = vgLayout(course([{ kind: 0, len: 6, hw: 1.2 }, { len: 3 }, { kind: 4, len: 2.4 }, { len: 2.5 }, { kind: 4, len: 2.6 }, { len: 1.5 }, { len: 1.6, turn: 0.86 }, { len: 13 }, { kind: 6, len: 14, hw: 2.1 }]));
const E = LB.course.pieces.map((p) => p.s1 / U), HOP1 = [0.75, 1.55] as const, HOP2 = [2.75, 3.6] as const;
const sB = (t: number) => (t < HOP1[1] ? lin(t, [[0, 5.2], [HOP1[0], E[2]! - 0.35], [HOP1[1], E[3]! + 1.7]]) : t < 2.35 ? E[3]! + keys(t, [[1.55, 1.7], [1.72, 1.95], [2.15, 1.1], [2.35, 1.1]]) : t < HOP2[0] ? mix(E[3]! + 1.1, E[4]! - 0.12, ((t - 2.35) / 0.4) ** 1.6) : lin(t, [[HOP2[0], E[4]! - 0.12], [HOP2[1], E[5]! + 0.55], [4.35, E[6]! + 1.75], [5.1, E[7]! + 4.6]]));
const uB = (t: number) => keys(t, [[0, -0.1], [2.35, 0], [2.75, -0.42], [3.6, -0.5], [3.9, -0.15], [4.25, 0.32], [4.7, 0.1], [5.1, 0]]);
const hB = (t: number) => { for (const [[a, b], top] of [[HOP1, 1.05], [HOP2, 1.15]] as const) if (t > a && t < b) { const k = (t - a) / (b - a); return 4 * top * k * (1 - k); } const k = t - HOP1[1], m = t - HOP2[1]; return k > 0 && k < 0.16 ? 0.07 * Math.sin((k / 0.16) * Math.PI) : m > 0 && m < 0.16 ? 0.06 * Math.sin((m / 0.16) * Math.PI) : 0; };
const right = (t: number) => { const h = vgHeading(LB, sB(t)); return new T.Vector3(Math.cos(h), 0, Math.sin(h)); };
const B: Idea = {
  L: LB, secs: 5.1, s: sB,
  body: (t) => ({ p: v3(vgScenePt(LB, sB(t), uB(t), hB(t) + R)), n: new T.Vector3(0, 1, 0) }),
  spin(t, roll) {
    const back = right(t).multiplyScalar(26), side = new T.Vector3(0, -30, 0).addScaledVector(right(t), -8);
    if (t > 1.12 && t < 2.1) return back.multiplyScalar(1 - ease(t, HOP1[1], 2.1));
    if (t > 3.12 && t < 4.25) return side.lerp(roll, ease(t, HOP2[1], 4.2));
    return roll;
  },
  cam: (t) => chase(LB, (k) => { const p = v3(vgScenePt(LB, sB(k), uB(k), R + hB(k) * 0.35)); return p; }, sB, t, 5.1, 62),
};

/* ================ C: kerb shot ================ */
const LC = vgLayout(course([{ kind: 0, len: 5, hw: 1.2 }, { len: 6, cushion: true }, { len: 1.9, turn: -0.5, cushion: true }, { len: 4.6, cushion: true }, { len: 2.1, turn: 0.52, cushion: true }, { len: 12, cushion: true }, { kind: 6, len: 14, hw: 2.1 }]));
const C0: { t: number; s: number; u: number }[] = [
  { t: 0, s: 5.6, u: -0.35 }, { t: 1.25, s: 12.05, u: 0.6 }, { t: 2.45, s: 18.4, u: -0.6 }, { t: 4, s: 26.9, u: 0.15 },
];
const PC = C0.map((c) => v3(vgScenePt(LC, c.s, c.u, R)));
/** Straight lines between the kerbs, as a cushion gives. */
const flatC = (t: number) => { let i = 1; while (i < 3 && t > C0[i]!.t) i++; const a = C0[i - 1]!, b = C0[i]!, k = (t - a.t) / (b.t - a.t); return PC[i - 1]!.clone().lerp(PC[i]!, k).setY(vgScenePt(LC, mix(a.s, b.s, k), 0, R)[1]); };
const sC = (t: number) => { let i = 1; while (i < 3 && t > C0[i]!.t) i++; return mix(C0[i - 1]!.s, C0[i]!.s, (t - C0[i - 1]!.t) / (C0[i]!.t - C0[i - 1]!.t)); };
const C: Idea = {
  L: LC, secs: 4, s: sC,
  body: (t) => ({ p: flatC(t), n: new T.Vector3(0, 1, 0) }),
  cam: (t) => chase(LC, flatC, sC, t, 4, 66),
  rush: () => 0.35,
  road(out, L) {
    // The kerbs stand up into cushions: the same blocks, taller, with a bronze rail along the inside edge.
    out.kerbs = [];
    for (const p of L.course.pieces as any[]) {
      if (!p.cushion) { kerbs(out, L, p, p.hw / U - 0.071, -0.035, 1, 1); continue; }
      kerbs(out, L, p, 0.985, 0.08, 1.35, 1.75);
      for (const e of [-1, 1]) V3.bar(out.bronze, L, p.s1 / U, p.s2 / U, e * 0.89 - 0.02, e * 0.89 + 0.02, 0.1, 0.2);
    }
  },
};
const hitsC = [1.25, 2.45];

export default [
  {
    id: "a", secs: 4.6, stills: [0.35, 1.2, 1.62, 2.3, 3.2, 4.3], settle: 8, tick: (t) => 400 + t * 60, edit: edit(A), hooks: hooks(A),
    three(k, t) {
      const b = A.body(t);
      contact(k, b.p, b.n, 0);
      wake(k, A, t, 0.34, "#FFB84A", 0.5 * ease(t, 0.7, 1.2));
      // The valley's own light, thrown up on the underside.
      const l = new T.DirectionalLight("#bcd8ea", 1.5);
      l.position.set(0.5, -3, 1.2);
      k.group.add(l);
    },
    art(g, t) {
      const x = keys(t, [[0, 178], [0.7, 178], [1.15, 282], [2, 318], [2.6, 326], [3.6, 330], [4.1, 236]]);
      g.thumb(x, 706, { from: t > 0.75 && t < 1.7 ? [[178, 706], [mix(178, x, 0.5), 707]] : undefined });
    },
  },
  {
    id: "b", secs: 5.1, stills: [0.62, 1.25, 1.95, 3.25, 3.95, 4.7], settle: 8, tick: (t) => 400 + t * 60, edit: edit(B), hooks: hooks(B),
    three(k, t) {
      const b = B.body(t), s = sB(t), p = LB.course.pieces.find((q) => s * U < q.s2)!;
      if (p.kind !== 4) contact(k, b.p, b.n, hB(t));
      whirl(k, B, t, right(t), 1 * ease(t, 1.1, 1.22) * (1 - ease(t, 1.8, 2.1)), "#9FEFFF", t * 26);
      whirl(k, B, t, new T.Vector3(0, -1, 0).addScaledVector(right(t), -0.25), 1.1 * ease(t, 3.1, 3.22) * (1 - ease(t, 3.9, 4.25)), "#FFC24A", t * 30);
      wake(k, B, t, 0.42, "#FFB02E", 0.6 * (1 - ease(t, 4.7, 5.1)), HOP2[1]);
      if (t > HOP1[1] && t < 2.6) wake(k, B, t, 0.6, "#8FE8FF", 0.7 * (1 - ease(t, 2.1, 2.5)), HOP1[1]);
    },
    art(g, t) {
      const b = B.body(t);
      for (const [h, col] of [[HOP1[1], "#D8F4FF"], [HOP2[1], "#FFD88A"]] as const) if (t > h && t < h + 0.6) { const q = at(g, B.body(h).p.clone().setY(b.p.y - R)); g.sparks(q[0], q[1], t - h, col, 18, 150, 7); }
      if (t < 0.8) g.thumb(196, 690, { down: t > 0.68 });
      else if (t < 1.5) { const k = ease(t, 0.98, 1.2); g.thumb(196, 610 + 120 * k, { down: t > 0.95 && t < 1.34, from: k > 0.05 ? [[196, 610], [196, 610 + 60 * k]] : undefined }); }
      else if (t < 2.85) g.thumb(196, 690, { down: t > 2.68 });
      else if (t < 3.7) { const k = ease(t, 2.98, 3.22); g.thumb(140 + 130 * k, 690, { down: t > 2.95 && t < 3.36, from: k > 0.05 ? [[140, 690], [140 + 65 * k, 690]] : undefined }); }
      else g.thumb(270, 690, { down: false });
    },
  },
  {
    id: "c", secs: 4, stills: [0.5, 1, 1.32, 1.85, 2.53, 3.4], settle: 8, tick: (t) => 400 + t * 60, edit: edit(C), hooks: hooks(C),
    three(k, t) {
      const b = C.body(t);
      contact(k, b.p, b.n, 0);
      wake(k, C, t, 0.36, "#FFB02E", 0.55);
      for (const h of hitsC) if (t >= h && t < h + 0.35) { const l = new T.PointLight("#ffb84a", 9 * (1 - (t - h) / 0.35), 4, 1.4); l.position.copy(C.body(h).p); k.group.add(l); }
    },
    art(g, t) {
      hitsC.forEach((h, i) => {
        if (t < h || t > h + 0.7) return;
        const q = C0[i + 1]!, p = at(g, v3(vgScenePt(LC, q.s, Math.sign(q.u) * 0.89, 0.2)));
        g.glow(p[0], p[1], 70, "#FFC95A", 0.9 * clamp(1 - (t - h) / 0.3));
        g.sparks(p[0], p[1], t - h, "#FFC95A", 26, 230, 4 + i);
      });
      const x = keys(t, [[0, 170], [0.4, 170], [1.05, 262], [1.5, 250], [2.2, 132], [2.7, 140], [3.4, 196]]);
      g.thumb(x, 706);
    },
  },
] satisfies Scene[];

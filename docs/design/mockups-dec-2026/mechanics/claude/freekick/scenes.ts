/** Top Bins' three ideas in its own stadium: its players, ball, wall, net and lamps, with the flight and the poses set out here. Metres; the goal line is z 0, + x is right. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, mix, type G } from "../_rig/kit";
import { fk8Plan } from "../../../../../../src/lib/arcade/freekickV8";
import { __priv as P } from "../../../../../../src/lib/three/games/freekick10Pose";
import { mixPose, type Pose } from "../../../../../../src/lib/three/games/athleteRig";

type V = [number, number, number];
const AIM = 1, FLY = 2, DONE = 3, SEED = 1042622528, SIZE = 0.84;
const kicks = fk8Plan(SEED, "normal" as never, 10).kicks as any[];

interface Shot {
  k: number;
  secs: number;
  /** The kick lands on the ball, crosses the line, is done with. */
  strike: number;
  cross: number;
  /** Where the ball goes, strike to net, by its distance out (z falls all the way). */
  way: V[];
  /** Seconds → how much of the way out it has come (0 the spot, 1 the line). */
  run?(t: number): number;
  keeper: { x: number; y: number; from?: number; go: number };
  lift?(t: number): number;
  hero(t: number): { pose: Pose; back: number; left: number };
  cam(t: number): { eye: V; at: V; fov?: number } | null;
  /** How far the game's own camera has given way to that one. */
  moved(t: number): number;
  gold: boolean;
  before: number;
}
const curves = new WeakMap<Shot, T.Vector3[]>();
/** The way, sampled evenly in z from the spot to a metre and a half behind the line. */
function path(o: Shot): T.Vector3[] {
  let c = curves.get(o);
  if (!c) {
    const pts = o.way.map((q) => new T.Vector3(...q)), z0 = pts[0]!.z, z1 = pts.at(-1)!.z;
    const fine = new T.CatmullRomCurve3(pts, false, "centripetal").getPoints(1200);
    c = []; let j = 0;
    for (let i = 0; i <= 400; i++) { const z = mix(z0, z1, i / 400); while (j < fine.length - 2 && fine[j + 1]!.z > z) j++; const a = fine[j]!, b = fine[j + 1]!; c.push(a.clone().lerp(b, clamp((a.z - z) / Math.max(1e-6, a.z - b.z)))); }
    curves.set(o, c);
  }
  return c;
}
const along = (o: Shot, z: number) => { const c = path(o), f = clamp((c[0]!.z - z) / (c[0]!.z - c[400]!.z)) * 400, i = Math.min(399, Math.floor(f)); return c[i]!.clone().lerp(c[i + 1]!, f - i); };
const zAt = (o: Shot, t: number) => { const z0 = o.way[0]![2]; return t <= o.strike ? z0 : t < o.cross ? z0 * (1 - (o.run?.(t) ?? (t - o.strike) / (o.cross - o.strike))) : Math.max(o.way.at(-1)![2], -(t - o.cross) * 9); };
const ball = (o: Shot, t: number) => along(o, zAt(o, t));
/** The strike's own clock, in the game's ticks: a flight here takes a little longer than one in the game. */
const flown = (o: Shot, t: number) => (t - o.strike) * 60;

const edit = (o: Shot) => (s: any, t: number) => {
  const b = ball(o, t), air = t >= o.strike, done = t >= o.cross, i = o.k, end = o.way.find((q) => q[2] <= 0.2) ?? o.way.at(-1)!;
  s.k = i; s.mode = 0; s.runAt = -1; s.passAt = -1; s.shot = null; s.res = null; s.strike = null;
  s.outs = s.outs.map((_: number, j: number) => (j < i ? 1 : j === i && done ? 1 : -1));
  s.flags = s.flags.map((_: number, j: number) => (j < i ? (j < o.before ? 1 : 0) : j === i && done && o.gold ? 1 : 0));
  s.at = s.at.map((_: number, j: number) => (j === i * 2 ? end[0] * 1000 : j === i * 2 + 1 ? end[1] * 1000 : 0));
  s.goals = i + (done ? 1 : 0); s.units = s.goals; s.targets = o.before + (done && o.gold ? 1 : 0);
  s.phase = done ? DONE : air ? FLY : AIM;
  s.kickTick = s.tick - Math.round(flown(o, t));
  s.phaseTick = s.tick - Math.round((t - (done ? o.cross : air ? o.strike : 0)) * 60);
  s.fly = air ? { t: Math.round(flown(o, t)), x: b.x * 256000, y: b.y * 256000, z: b.z * 256000, vx: 0, vy: 0, vz: 0, spin: 0, k0: (o.keeper.from ?? 0) * 1000, tx: o.keeper.x * 1000, ty: o.keeper.y * 1000, out: done ? 1 : 0, outT: done ? Math.round((o.cross - o.strike) * 60) : 0, cx: 0, cy: 0, past: 1, under: 0, frame: 0 } : null;
};
const hooks = (o: Shot): Scene["hooks"] => ({
  "freekick3dLayout.fk3dLayout": (orig, a, t) => {
    const l = orig(...a), up = o.lift?.(t) ?? 0;
    l.jump = clamp(up / 0.45);
    l.wall.forEach((m: any, i: number) => (m.lift = up * (0.9 + 0.1 * Math.sin(i * 2.4))));
    return l;
  },
  "freekick10Pose.fk10KeeperPose": (orig, [s], t) => {
    const w = (t - o.keeper.go) * 60;
    if (w < 0 || !s.fly) return orig({ ...s, fly: null, sides: [] });
    // His dive runs on the game's own clock from when he goes; his landing is the game's too.
    return orig({ ...s, phase: w > 46 ? DONE : FLY, fly: { ...s.fly, t: Math.round(20 + w), out: w > 46 ? 1 : 0, outT: w > 46 ? 66 : 0 } });
  },
  "freekick10Pose.fk10HeroPlaced": (_orig, _a, t) => {
    const h = o.hero(t), k = kicks[o.k], bx = k.bx / 1000, bz = k.bz / 1000, d = Math.hypot(bx, bz), hx = -bx / d, hz = -bz / d, b = h.back * SIZE, l = h.left * SIZE;
    return { pose: h.pose, x: bx - hx * b + hz * l, z: bz - hz * b - hx * l, yaw: Math.atan2(hx, hz) };
  },
});
/** The number 10 from the strike on: through the ball, then watching, then arms up. */
const after = (o: Shot, t: number, cheer = 0.35): { pose: Pose; back: number; left: number } => {
  const f = flown(o, t);
  let pose = f < 8 ? mixPose(P.HIT, P.FOLLOW, clamp(f / 8)) : mixPose(P.FOLLOW, P.WATCH, ease(f, 11, 26));
  pose = mixPose(pose, P.FK10_ARMS, ease(t, o.cross + 0.05, o.cross + cheer));
  const a = f < 8 ? [mix(0.22, 0.02, clamp(f / 8)), mix(0.37, 0.34, clamp(f / 8))] : [mix(0.02, -0.42, ease(f, 8, 26)), mix(0.34, 0.6, ease(f, 8, 26))];
  return { pose, back: a[0]!, left: a[1]! };
};
/** Waiting, then two strides in and the boot drawn back. */
const runUp = (t: number, from: number, to: number): { pose: Pose; back: number; left: number } => {
  const k = clamp((t - from) / (to - from)), run = k * 11;
  const load = mixPose(mixPose(P.READY, P.runPose(1.2 + run * 0.62, 14), ease(run, 0, 3)), P.BACK, ease(run, 4, 8));
  return { pose: mixPose(load, P.HIT, ease(run, 9, 11)), back: mix(0.52, 0.22, 1 - (1 - k) ** 1.7), left: mix(0.58, 0.37, 1 - (1 - k) ** 1.7) };
};

/** Moves the camera between the game's own place and ours. */
function move(k: Three, o: Shot, t: number) {
  const m = o.moved(t), c = o.cam(t);
  if (!c || m <= 0) return;
  const cam = k.camera, e0 = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), f0 = new T.Vector3(0, 0, -1).transformDirection(cam.matrixWorld);
  const eye = e0.clone().lerp(new T.Vector3(...c.eye), m), at = e0.clone().addScaledVector(f0, 16).lerp(new T.Vector3(...c.at), m);
  cam.matrixWorld.lookAt(eye, at, new T.Vector3(0, 1, 0)).setPosition(eye);
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  if (c.fov) {
    const p = cam.projectionMatrix.elements, want = 1 / Math.tan((c.fov * Math.PI) / 360), f = mix(p[5]!, want, m) / p[5]!, aim = mix(p[9]!, 0, m);
    p[0]! *= f; p[5]! *= f; p[9] = aim;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
}
/** A strip that faces the eye: `a(i)` is its light at each point, `w(i)` its half width. */
function strip(k: Three, pts: T.Vector3[], colour: (f: number) => string, a: (f: number) => number, w: (f: number) => number) {
  if (pts.length < 2) return;
  const eye = new T.Vector3().setFromMatrixPosition(k.camera.matrixWorld), at: number[] = [], tint: number[] = [], ix: number[] = [], n = pts.length - 1, c = new T.Color();
  pts.forEach((p, i) => {
    const f = i / n, d = pts[Math.min(n, i + 1)]!.clone().sub(pts[Math.max(0, i - 1)]!), s = d.cross(eye.clone().sub(p)).normalize().multiplyScalar(w(f)), v = a(f);
    c.set(colour(f));
    for (const e of [-1, 0, 1]) (at.push(p.x + s.x * e, p.y + s.y * e, p.z + s.z * e), tint.push(...(e ? [0, 0, 0] : [c.r * v, c.g * v, c.b * v])));
    if (i) for (const j of [0, 1]) { const q = i * 3 + j; ix.push(q - 3, q - 2, q, q - 2, q + 1, q); }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(ix);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }));
  m.frustumCulled = false; m.renderOrder = 7;
  k.group.add(m);
}
/** The way the ball has come. `keep`: how long it hangs, in seconds. */
function wake(k: Three, o: Shot, t: number, keep: number, colour: (t: number) => string, bright = 0.75) {
  if (t < o.strike + 0.03) return;
  const t0 = Math.max(o.strike, t - keep), N = 70, end = Math.min(t, o.cross + 0.1), fade = 1 - ease(t, o.cross + 0.6, o.cross + 1.1);
  const at = (f: number) => mix(t0, end, f);
  strip(k, Array.from({ length: N + 1 }, (_, i) => ball(o, at(i / N))), (f) => colour(at(f)), (f) => bright * f ** 1.3 * fade, (f) => 0.03 + 0.055 * f);
}
/** The drawn shot, as Draw the shot shows it: a white line along the flight, beads running on it. `upto`: how much is drawn. */
function drawn(k: Three, pts: T.Vector3[], upto: number, t: number, a = 1) {
  if (upto <= 0.02 || a <= 0) return;
  const n = Math.max(2, Math.round((pts.length - 1) * upto)), cut = pts.slice(0, n + 1);
  strip(k, cut, () => "#FFFFFF", () => 0.6 * a, () => 0.05);
  const eye = new T.Vector3().setFromMatrixPosition(k.camera.matrixWorld);
  for (let i = 0; i < 9; i++) {
    const f = ((i + ((t * 1.6) % 1)) / 9) * 1, j = f * (pts.length - 1);
    if (j > n) continue;
    const p = pts[Math.floor(j)]!, m = new T.Mesh(new T.CircleGeometry(0.075, 18), new T.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: a * 0.95, depthWrite: false, fog: false }));
    m.position.copy(p); m.lookAt(eye); m.renderOrder = 8;
    k.group.add(m);
  }
}
const spot = (g: G, v: { x: number; y: number; z: number }): [number, number] => { const q = g.at3(v.x, v.y, v.z); return [q[0], q[1]]; };
const tip = (g: G, v: T.Vector3): [number, number] => { const q = spot(g, v); return [q[0], q[1] + 44]; };
/** The finger drawing the line: where its end stands, 44 px over the fingertip. */
const finger = (g: G, pts: T.Vector3[], upto: number, down: boolean) => {
  const n = Math.round((pts.length - 1) * upto), from: [number, number][] = [];
  for (let i = Math.max(0, n - 60); i < n; i += 12) from.push(tip(g, pts[i]!));
  const p = tip(g, pts[n]!);
  g.thumb(p[0], p[1], { down, from: down && from.length ? from : undefined });
};
/** A flash where it strikes something. */
function flash(k: Three, p: T.Vector3, age: number, colour: string) {
  if (age < 0 || age > 0.35) return;
  const l = new T.PointLight(colour, 9 * (1 - age / 0.35), 4, 1.6);
  l.position.copy(p).add(new T.Vector3(0, 0, 0.3));
  k.group.add(l);
}
const line = (way: V[]) => { const c = new T.CatmullRomCurve3(way.map((q) => new T.Vector3(...q)), false, "centripetal"); return c.getPoints(200); };

/* ================ A: aftertouch ================ */
const A: Shot = {
  k: 0, secs: 4.6, strike: 1.3, cross: 3.05, gold: true, before: 0,
  way: [[-1.844, 0.11, 24.24], [-2.55, 0.75, 20], [-3.05, 1.5, 15.5], [-2.3, 1.95, 11.6], [-0.9, 2.2, 8.2], [-0.45, 2.25, 5.6], [-1.25, 2.2, 3], [-3.1, 1.95, 0], [-3.3, 1.85, -1.5]],
  keeper: { x: 3.1, y: 1.7, from: 0, go: 2.02 },
  hero: (t) => (t < 1.3 ? runUp(t, 0.95, 1.3) : after(A, t)),
  // Up and over the wall, so the whole goal and the whole bend are seen.
  cam: (t) => ({ eye: [mix(-1.7, -0.5, ease(t, 1.6, 2.6)), mix(3.2, 4.1, ease(t, 1.5, 2.4)), mix(27, 19.6, ease(t, 1.5, 2.7))], at: [-0.1, 1.0, 0], fov: 47 }),
  moved: (t) => ease(t, 1.4, 2.3) * (1 - ease(t, 3.75, 4.5)),
};
/** What was drawn: round the wall and into the far corner. The rest is done in the air. */
const planA = line([[-1.844, 0.11, 24.24], [-2.55, 0.75, 20], [-3.05, 1.5, 15.5], [-2.3, 1.95, 11.6], [-0.3, 2.2, 7.2], [3.0, 1.95, 0]]);

/* ================ B: under the wall ================ */
const B: Shot = {
  k: 9, secs: 4.4, strike: 2.0, cross: 3.3, gold: false, before: 4,
  way: [[1.001, 0.11, 23.48], [1.42, 0.11, 18], [1.78, 0.11, 14.33], [2.45, 0.11, 7.5], [3.3, 0.13, 0], [3.42, 0.14, -1.5]],
  keeper: { x: 3.2, y: 0.3, from: -0.35, go: 2.86 },
  lift: (t) => { const u = clamp((t - 1.84) / 1.2); return u <= 0 || u >= 1 ? 0 : 0.62 * (1 - (2 * u - 1) ** 2); },
  hero(t) {
    if (t >= 2) return after(B, t);
    // Two strides, then he checks: planted, the boot held back over the ball, the arms thrown out.
    const w = clamp((t - 0.85) / 0.45), stride = mixPose(P.READY, P.runPose(1.2 + w * 6.4, 14), ease(w, 0, 0.25)), checked = mixPose(stride, P.BACK, ease(t, 1.22, 1.42));
    const bob = Math.sin(clamp((t - 1.42) / 0.4) * Math.PI) * 0.05, hang: Pose = { ...P.BACK, footR: [-0.26, 0.5 - bob * 2, -0.5], pelvis: [0.02, 0.88 - bob, -0.05], handL: [0.74, 1.5 + bob, 0.1], handR: [-0.62, 1.42 + bob, -0.2] };
    const pose = t < 1.42 ? checked : mixPose(mixPose(P.BACK, hang, ease(t, 1.42, 1.56)), P.HIT, ease(t, 1.82, 2));
    return { pose, back: keys(t, [[0, 1.75], [0.85, 1.75], [1.36, 0.42], [1.8, 0.38], [2, 0.22]]), left: keys(t, [[0, 0.8], [0.85, 0.8], [1.36, 0.44], [2, 0.37]]) };
  },
  cam: (t) => ({ eye: [mix(1.35, 1.9, ease(t, 2.1, 3)), 0.62, mix(18.8, 12.6, ease(t, 2.35, 3.25))], at: [mix(1.75, 2.1, ease(t, 2.4, 3.1)), mix(0.85, 0.95, ease(t, 2.4, 3)), 0], fov: 40 }),
  moved: (t) => ease(t, 1.98, 2.38),
};
const planB = path(B).filter((p) => p.z > 0.02);

/* ================ C: in off the woodwork ================ */
const POST: V = [-3.49, 1.42, 0.06];
const C: Shot = {
  k: 2, secs: 4.4, strike: 1.25, cross: 2.62, gold: true, before: 2,
  way: [[3.792, 0.11, 19.31], [2.6, 0.9, 14.6], [1.35, 1.72, 10.1], [-0.6, 2.02, 6.3], POST, [-2.75, 1.05, -1.5]],
  keeper: { x: -3.0, y: 1.0, from: 0.95, go: 1.96 },
  hero: (t) => (t < 1.25 ? runUp(t, 0.9, 1.25) : after(C, t)),
  cam: (t) => ({ eye: [mix(1.6, -1.35, ease(t, 1.7, 2.6)), mix(2, 1.55, ease(t, 1.7, 2.6)), mix(20, 6.6, ease(t, 1.7, 2.62)) + 1.2 * ease(t, 3, 4)], at: [mix(-0.6, -2.7, ease(t, 1.6, 2.5)), 1.35, 0], fov: 40 }),
  moved: (t) => ease(t, 1.45, 2.4) * (1 - ease(t, 3.2, 3.9)),
};
const planC = path(C).filter((p) => p.z > 0.04);
const CORNERED = (k: Three, a: number) => {
  // The inside edge of the frame is the target: the same gold as the corner rings, laid down the inner face of the posts and the bar.
  const m = () => new T.MeshBasicMaterial({ color: "#ffd670", transparent: true, opacity: a, depthWrite: false, fog: false });
  for (const s of [-1, 1]) { const q = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 2.42, 10), m()); q.position.set(s * 3.597, 1.22, 0.02); q.renderOrder = 6; k.group.add(q); }
  const b = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 7.18, 10).rotateZ(Math.PI / 2), m()); b.position.set(0, 2.44, 0.02); b.renderOrder = 6; k.group.add(b);
};
const rings = (k: Three, show: boolean) => { for (const o of k.find((q) => (q as T.Mesh).geometry?.type === "RingGeometry" && (q.parent as any)?.children.length === 2 && q.parent!.position.z < 0)) o.parent!.visible = show; };

export default [
  {
    id: "a", secs: 4.6, stills: [0.7, 1.42, 2.08, 2.5, 2.8, 3.35], settle: 10, tick: (t) => 400 + t * 60, edit: edit(A), hooks: hooks(A),
    three(k, t) {
      move(k, A, t);
      drawn(k, planA, ease(t, 0.1, 0.75), t, 1 - ease(t, 0.95, 1.2));
      wake(k, A, t, 2.4, (x) => (x > 2.1 ? "#59D8FF" : "#FFFFFF"), 0.9);
    },
    art(g, t) {
      if (t < 0.95) { finger(g, planA, ease(t, 0.1, 0.75), t < 0.86); return; }
      if (t < 1.75) return;
      // The second touch: down anywhere, dragged across, the store of spin round it running out.
      const x = keys(t, [[2.05, 268], [2.75, 118]]), down = t > 1.9 && t < 2.9;
      if (t < 3.2) {
        g.thumb(x, 640, { down, from: x < 262 && down ? [[Math.min(268, x + 90), 640], [x + 40, 640]] : undefined });
        const left = 1 - 0.82 * ease(t, 2.05, 2.8), c = g.c;
        c.save(); c.lineCap = "round"; c.lineWidth = 4; c.globalAlpha = 1 - ease(t, 2.95, 3.2);
        c.strokeStyle = "rgba(10,22,58,.6)"; c.beginPath(); c.arc(x, 640, 34, 0, 7); c.stroke();
        c.strokeStyle = "#59D8FF"; c.shadowColor = "#59D8FF"; c.shadowBlur = 8; c.beginPath(); c.arc(x, 640, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); c.stroke(); c.restore();
      }
    },
  },
  {
    id: "b", secs: 4.4, stills: [0.6, 1.78, 2.36, 2.56, 2.95, 3.6], settle: 10, tick: (t) => 400 + t * 60, edit: edit(B), hooks: hooks(B),
    three(k, t) {
      move(k, B, t);
      drawn(k, planB, ease(t, 0.1, 0.65), t, 1 - ease(t, 0.8, 1));
      wake(k, B, t, 0.7, () => "#FFFFFF", 0.7);
    },
    art(g, t) {
      if (t < 0.85) finger(g, planB, ease(t, 0.1, 0.65), t < 0.74);
      else if (t < 2.1) g.thumb(300, 610, { down: t > 1.24 && t < 1.42 || t > 1.72 && t < 1.86 });
    },
  },
  {
    id: "c", secs: 4.4, stills: [0.7, 1.4, 2.2, 2.65, 2.85, 4], settle: 10, tick: (t) => 400 + t * 60, edit: edit(C), hooks: hooks(C),
    three(k, t) {
      move(k, C, t);
      rings(k, false);
      const age = t - C.cross;
      CORNERED(k, age > 0 ? 0.55 + 0.45 * (1 - ease(age, 0.2, 1.2)) : 0.62);
      drawn(k, planC, ease(t, 0.1, 0.75), t, 1 - ease(t, 0.95, 1.15));
      wake(k, C, t, 1, (x) => (x > C.cross ? "#FFCF60" : "#FFFFFF"), 0.5);
      flash(k, new T.Vector3(...POST), age, "#ffcf70");
    },
    art(g, t) {
      if (t < 0.98) finger(g, planC, ease(t, 0.1, 0.75), t < 0.88);
      const age = t - C.cross, p = spot(g, { x: -3.58, y: POST[1], z: 0.05 });
      if (age > 0 && age < 0.8) { g.glow(p[0], p[1], 95, "#FFCF60", 0.7 * clamp(1 - age / 0.4)); g.sparks(p[0], p[1], age, "#FFCF60", 28, 220, 5); }
    },
  },
] satisfies Scene[];

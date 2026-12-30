/**
 * Top Bins freekickRev 10's players as drawn (display only; never read by the sim): the number 10 who runs up and strikes,
 * and the keeper, whose body is the sim's own line from gloves to boots (fk10Keeper), so the dive on the screen is the one
 * that saves. One set of joints for the 2D renderer and the 3D view, in metres; no three.js import.
 */
import { FREEKICK_REV_11, fk11Kick, FK8_FLIGHT, FK8_KICKS, FK8_OUT_GOAL, FK8_OVER, FK8_SETTLE, FK8_SETUP, fk8KeeperStart, fk8KickOf, fk8Settings, fk8StrikePoint, fk10Kick, fk10Tick, type Fk8State } from "./freekickV8";
import { FK10_CHEST, FK10_MISTIMED, FK10_KEEPER_Z, fk10Keeper, type Fk10Fly } from "./freekickV10";

export type Fk10Joint = "pelvis" | "chest" | "hipL" | "hipR" | "kneeL" | "kneeR" | "footL" | "footR" | "shL" | "shR" | "elL" | "elR" | "haL" | "haR" | "head";
type V = [number, number, number];
export type Fk10Joints = Record<Fk10Joint, V>;

const mix = (a: Fk10Joints, b: Fk10Joints, t: number): Fk10Joints => {
  const out = {} as Fk10Joints;
  for (const k of Object.keys(a) as Fk10Joint[]) out[k] = [0, 1, 2].map((i) => a[k][i]! + (b[k][i]! - a[k][i]!) * t) as V;
  return out;
};
const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/* ------------------------------------------------------------------ the number 10 (his own frame: x to his left, z to goal) */

const STAND: Fk10Joints = {
  pelvis: [0, 0.95, 0], chest: [0, 1.33, 0.02], head: [0, 1.66, 0.03], hipL: [0.11, 0.92, 0], hipR: [-0.11, 0.92, 0],
  kneeL: [0.13, 0.5, 0.04], kneeR: [-0.13, 0.5, 0.02], footL: [0.15, 0.07, 0.02], footR: [-0.15, 0.07, -0.04],
  shL: [0.2, 1.44, 0], shR: [-0.2, 1.44, 0], elL: [0.29, 1.18, 0], elR: [-0.29, 1.18, 0], haL: [0.27, 0.93, 0.08], haR: [-0.27, 0.93, 0.08],
};
/** The leg drawn back, the far arm out for balance. */
const BACK: Fk10Joints = {
  pelvis: [0.02, 0.92, -0.06], chest: [0.08, 1.3, 0.04], head: [0.1, 1.62, 0.1], hipL: [0.12, 0.89, -0.04], hipR: [-0.1, 0.9, -0.08],
  kneeL: [0.15, 0.48, 0.1], kneeR: [-0.18, 0.55, -0.24], footL: [0.15, 0.07, 0.05], footR: [-0.2, 0.58, -0.62],
  shL: [0.27, 1.42, 0.1], shR: [-0.11, 1.42, -0.04], elL: [0.5, 1.34, 0.16], elR: [-0.3, 1.22, -0.2], haL: [0.72, 1.42, 0.22], haR: [-0.44, 1.05, -0.3],
};
/** The boot on the ball (which sits at x −0.28, z 0.28 in his frame once his standing foot is planted). */
const HIT: Fk10Joints = {
  ...BACK, chest: [0.12, 1.28, -0.02], head: [0.13, 1.6, 0.08], hipR: [-0.1, 0.88, -0.01],
  kneeR: [-0.22, 0.5, 0.1], footR: [-0.27, 0.11, -0.01], elL: [0.52, 1.3, 0.02], haL: [0.74, 1.36, -0.04], elR: [-0.32, 1.24, 0.02], haR: [-0.46, 1.08, 0.12],
};
/** Through it: the leg up across him, leaning back. */
const THROUGH: Fk10Joints = {
  ...HIT, chest: [0.12, 1.3, -0.12], head: [0.14, 1.63, -0.06], kneeR: [-0.08, 0.98, 0.36], footR: [0.02, 1.02, 0.76],
  elL: [0.48, 1.26, -0.2], haL: [0.68, 1.22, -0.36], elR: [-0.32, 1.26, 0.12], haR: [-0.42, 1.18, 0.34],
};
const ARMS_UP: Fk10Joints = { ...STAND, chest: [0, 1.34, -0.03], head: [0, 1.68, -0.04], elL: [0.42, 1.6, 0], elR: [-0.42, 1.6, 0], haL: [0.5, 1.88, 0], haR: [-0.5, 1.88, 0] };

function stride(phase: number): Fk10Joints {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return {
    ...STAND, pelvis: [0, 0.93, 0.02], chest: [0, 1.3, 0.13], head: [0, 1.62, 0.2],
    kneeL: [0.12, 0.56, 0.22 * s + 0.08], footL: [0.13, 0.1 + Math.max(0, -c) * 0.24, 0.36 * s - 0.08], kneeR: [-0.12, 0.56, -0.22 * s + 0.08], footR: [-0.13, 0.1 + Math.max(0, c) * 0.24, -0.36 * s - 0.08],
    elL: [0.28, 1.2, -0.2 * s], haL: [0.26, 1.1, -0.06 * s + 0.14], elR: [-0.28, 1.2, 0.2 * s], haR: [-0.26, 1.1, 0.06 * s + 0.14],
  };
}

/** Where he waits and where he plants his foot (m back from the ball and to its left). */
export const FK10_WAIT = { back: 0.72, left: 0.68 };
export const FK10_PLANT = { back: 0.28, left: 0.28 };
/** The run-up's length (ticks): the finger's own time on the glass, so the boot is there as it lifts. */
export const FK10_RUN_TICKS = 11;

/** Turns his own frame into the world's. */
function toWorld(j: Fk10Joints, x: number, z: number, hx: number, hz: number): Fk10Joints {
  const out = {} as Fk10Joints;
  // Ahead is (hx, hz); his left is (hz, −hx).
  for (const k of Object.keys(j) as Fk10Joint[]) out[k] = [x + j[k][0] * hz + j[k][2] * hx, j[k][1], z - j[k][0] * hx + j[k][2] * hz];
  return out;
}

/** The number 10 in the world, or null before a kick is up. */
export function fk10Hero(s: Readonly<Fk8State>): Fk10Joints {
  const p = fk8StrikePoint(s as Fk8State);
  const bx = p.x / 1000;
  const bz = p.z / 1000;
  const d = Math.hypot(bx, bz) || 1;
  const hx = -bx / d;
  const hz = -bz / d;
  const struck = s.fly != null;
  const t = struck ? s.tick - s.kickTick : 0;
  const run = (s.runAt ?? -1) >= 0 ? s.tick - s.runAt! : -1;
  // The short pass: he comes on to the ball as the ring closes, and waits a step short of it for the flick.
  let go = struck ? 1 - ease((t - 12) / 26) : run >= 0 ? Math.min(0.94, 1 - (1 - Math.min(1, run / FK10_RUN_TICKS)) ** 2) : 0;
  let j: Fk10Joints;
  if (struck) {
    if (t < 9) j = mix(HIT, THROUGH, ease(t / 9));
    else {
      // Two steps back the way he came, out of the way of the goal.
      const steps = mix(stride(((t - 12) / 13) * Math.PI), STAND, ease((t - 30) / 8));
      j = mix(THROUGH, steps, ease((t - 10) / 10));
    }
    const done = s.phase === FK8_SETTLE || s.phase === FK8_OVER;
    if (done && s.outs[Math.min(s.k, FK8_KICKS - 1)] === FK8_OUT_GOAL) j = mix(j, ARMS_UP, ease((s.tick - s.phaseTick) / 14));
  } else if (run >= 0) {
    j = mix(stride((run / FK10_RUN_TICKS) * Math.PI * 2 + Math.PI / 2), BACK, ease((run - 4) / 5));
  } else j = STAND;
  if (s.phase === FK8_SETUP) go = 0;
  // Straight in at the ball, both feet down where he plants.
  const back = FK10_WAIT.back + (FK10_PLANT.back - FK10_WAIT.back) * go;
  const left = FK10_WAIT.left + (FK10_PLANT.left - FK10_WAIT.left) * go;
  return toWorld(j, bx - hx * back + hz * left, bz - hz * back - hx * left, hx, hz);
}

/** Back from the ball and to its left (m), beat by beat: waiting, planted, through it, watching. */
const AT = { wait: [0.52, 0.58], plant: [0.22, 0.37], through: [0.02, 0.34], watch: [-0.42, 0.6] } as const;
/** Ticks: the leg through the ball, and landed after it. */
/** How big he is drawn (he is scenery: nothing hits him): the signed picture's kicker, a third of the screen's height. */
export const FK10_HERO_SIZE = 0.84;
export const FK10_THROUGH_T = 8;
export const FK10_LAND_T = 26;
/** Where the signed number 10 stands (m), and which way he faces (radians about y): both of the round's stadium views. */
export function fk10HeroAt(s: Readonly<Fk8State>): { x: number; z: number; yaw: number } {
  const p = fk8StrikePoint(s as Fk8State);
  const bx = p.x / 1000, bz = p.z / 1000, d = Math.hypot(bx, bz) || 1, hx = -bx / d, hz = -bz / d;
  const mid = (a: readonly [number, number], b: readonly [number, number], k: number): readonly [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  let at: readonly [number, number] = AT.wait;
  if (s.fly != null) {
    const t = s.tick - s.kickTick;
    at = t < FK10_THROUGH_T ? mid(AT.plant, AT.through, ease(t / FK10_THROUGH_T)) : mid(AT.through, AT.watch, ease((t - FK10_THROUGH_T) / (FK10_LAND_T - FK10_THROUGH_T)));
  } else if ((s.runAt ?? -1) >= 0 && s.phase !== FK8_SETUP) at = mid(AT.wait, AT.plant, 1 - (1 - Math.min(1, (s.tick - s.runAt!) / FK10_RUN_TICKS)) ** 1.7);
  // Ahead is (hx, hz); his left is (hz, −hx). Drawn smaller, he stands that much nearer, so his boot still meets the ball.
  const [b, l] = [at[0] * FK10_HERO_SIZE, at[1] * FK10_HERO_SIZE];
  return { x: bx - hx * b + hz * l, z: bz - hz * b - hx * l, yaw: Math.atan2(hx, hz) };
}

/* ------------------------------------------------------------------ the keeper */

const unit = (x: number, y: number): [number, number] => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

/** The keeper in the world: his gloves, middle and boots on the sim's line. `seen` 0 (waiting, crouched) … 1 (going). */
export function fk10KeeperJoints(s: Readonly<Fk8State>): Fk10Joints {
  const L = fk8Settings(s.level, s.freekickRev);
  const f = s.fly ?? null;
  const k0 = f ? f.k0 : fk8KeeperStart(s.level, s.sides, s.freekickRev);
  const t = f ? f.t : 0;
  // Once the ball is dealt with he falls the rest of the way.
  const end = f && f.out && f.outT ? Math.min(t, f.outT + 6) : t;
  const g = fk10Keeper(L, k0, f ? f.tx : k0, f ? f.ty : FK10_CHEST, end);
  const z = FK10_KEEPER_Z / 1000;
  const B: [number, number] = [g.bx / 1000, g.by / 1000];
  const H: [number, number] = [g.hx / 1000, g.hy / 1000];
  const G: [number, number] = [g.lx / 1000, g.ly / 1000];
  const legs = unit(G[0] - B[0], G[1] - B[1]);
  const reach = Math.min(1, g.ext / 950);
  const toH = unit(H[0] - B[0], H[1] - B[1]);
  const up = unit(-legs[0] * (1 - reach) + toH[0] * reach, -legs[1] * (1 - reach) + toH[1] * reach + 1e-6);
  // Across him, on the screen: to his own left as he faces us (+x upright).
  const ac: [number, number] = [up[1], -up[0]];
  const at = (o: [number, number], a: number, u: number, v = up, dz = 0): V => [o[0] + ac[0] * a + v[0] * u, o[1] + ac[1] * a + v[1] * u, z + dz];
  const bend = 0.24 * (1 - reach);
  const mid = (side: number): V => [(B[0] + up[0] * 0.28 + H[0]) / 2 + ac[0] * side * (0.12 + bend), (B[1] + up[1] * 0.28 + H[1]) / 2 + ac[1] * side * (0.12 + bend), z + 0.1];
  const going: Fk10Joints = {
    pelvis: at(B, 0, 0.2, legs), chest: at(B, 0, 0.15), head: at(B, 0, 0.47, up, 0.03), hipL: at(B, 0.1, 0.23, legs), hipR: at(B, -0.1, 0.23, legs),
    kneeL: at(B, 0.13, 0.62, legs, 0.1), kneeR: at(B, -0.12, 0.6, legs, 0.12), footL: at(B, 0.12, 1.0, legs), footR: at(B, -0.1 - 0.06 * reach, 1.05 - 0.22 * reach, legs, -0.04),
    shL: at(B, 0.18, 0.28), shR: at(B, -0.18, 0.28), elL: mid(1), elR: mid(-1), haL: [H[0] + ac[0] * 0.08 + toH[0] * 0.05 * reach, H[1] + ac[1] * 0.08 + toH[1] * 0.05 * reach, z + 0.08], haR: [H[0] - ac[0] * 0.08 + toH[0] * 0.05 * reach, H[1] - ac[1] * 0.08 + toH[1] * 0.05 * reach, z + 0.08],
  };
  const x = k0 / 1000;
  const ready: Fk10Joints = {
    pelvis: [x, 0.84, z], chest: [x, 1.2, z + 0.1], head: [x, 1.53, z + 0.14], hipL: [x + 0.11, 0.82, z], hipR: [x - 0.11, 0.82, z],
    kneeL: [x + 0.26, 0.48, z + 0.16], kneeR: [x - 0.26, 0.48, z + 0.16], footL: [x + 0.32, 0.07, z], footR: [x - 0.32, 0.07, z],
    shL: [x + 0.2, 1.32, z + 0.08], shR: [x - 0.2, 1.32, z + 0.08], elL: [x + 0.4, 1.1, z + 0.14], elR: [x - 0.4, 1.1, z + 0.14], haL: [x + 0.5, 1.24, z + 0.22], haR: [x - 0.5, 1.24, z + 0.22],
  };
  // On his toes until he goes; a crouch into the push as his reaction runs out.
  const j = mix(ready, going, f ? ease((t - L.react + 1) / 5) : 0);
  if (f && t > end) {
    const drop = 0.5 * 9.81 * ((t - end) / 60) ** 2;
    const low = Math.min(...Object.values(j).map((p) => p[1]));
    const fall = Math.min(drop, Math.max(0, low - 0.1));
    for (const k of Object.keys(j) as Fk10Joint[]) j[k] = [j[k][0], Math.max(0.09, j[k][1] - fall - Math.max(0, Math.min(1, (t - end) / 26)) * Math.max(0, j[k][1] - fall - low) * (reach > 0.9 ? 0.55 : 0)), j[k][2]];
  }
  return j;
}

/* ------------------------------------------------------------------ the ball's trace */

const traces = new Map<string, { x: number; y: number; z: number }[]>();
/** The ball's way so far, from the strike (mm; the sim's own flight again), or none before it. */
export function fk10Trace(s: Readonly<Fk8State>): readonly { x: number; y: number; z: number }[] {
  if (!s.fly || !s.strike || (s.phase !== FK8_FLIGHT && s.phase !== FK8_SETTLE)) return [];
  const key = `${s.seed}:${s.level}:${s.k}:${s.kickTick}:${s.strike.vx}:${s.strike.vy}:${s.strike.vz}:${s.strike.spin}`;
  let path = traces.get(key);
  if (!path) {
    const k = fk8KickOf(s as Fk8State);
    const p = fk8StrikePoint(s as Fk8State);
    // The same strike again: the ball leaves as it left.
    const left = s.freekickRev >= FREEKICK_REV_11 ? fk11Kick(k, s.level, p.x, p.z, { a: 0, b: 100, c: 0, d: 500 }, s.fly.k0) : fk10Kick(k, s.level, p.x, p.z, { a: 0, b: 4000, c: 0, d: 0 }, s.fly.k0);
    let f: Fk10Fly = { ...left.fly, vx: s.strike.vx, vy: s.strike.vy, vz: s.strike.vz, spin: s.strike.spin, tx: s.fly.tx, ty: s.fly.ty, t: 0 };
    path = [{ x: p.x, y: 110, z: p.z }];
    // (Struck off the stride it is decided at once and slides on.)
    while (path.length < (s.fly.out === FK10_MISTIMED ? 46 : 200) && !f.out) {
      f = fk10Tick(f, k, s.level, s.freekickRev);
      path.push({ x: f.x / 256, y: f.y / 256, z: f.z / 256 });
    }
    if (traces.size > 40) traces.clear();
    traces.set(key, path);
  }
  return path.slice(0, Math.max(1, s.fly.t + 1));
}

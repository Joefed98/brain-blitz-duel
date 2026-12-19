/**
 * Orbit's 3D placement (the Action redesign build, 18 Dec 2026; display only, never read by the sim). Three-free, so
 * three-orbit-check measures exactly what orbit3d.ts draws.
 *
 * The signed Action gallery (#712, round 3, `01-orbit.html`): a chase camera low behind and above the rocket, pitched
 * down about 19°, turning with the course (60 % of the way to the next planet's heading), so the planets ahead stand on
 * the course's plane and run off towards the sun. The sim's plane is the scene's ground: a world point (x, y) in px is
 * scene (x, 0, y), as projection.ts's frames; the course climbs towards −y, so "ahead" is −z.
 *
 * The bounds rule (CLAUDE.md rule 3): the rocket flies in the plane (height 0), so every colliding thing is drawn as a
 * body centred on its sim point in that plane whose section by the plane is exactly its collision circle: planets,
 * moons, the sun and rocks as spheres of their collision radius, stardust as a cluster inside its 4 px pickup, black
 * holes as a disc of their radius, belts as rocks inside the belt's 2 px half width. The rocket's model lies inside a
 * sphere of the hit circle's radius (10 px) round its sim point. three-orbit-check projects every piece through the
 * camera and holds the drawn silhouette within 2 px of the bound's.
 */
import { FP, ORBIT_EIGHT, ORBIT_ROCKET_DIAMETER, orbitLobes, type Planet } from "@/lib/arcade/orbit";
import { cameraMatrices, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";
import { ease, type RigMemory } from "../rig";

/**
 * The camera's pitch below the horizon, radians. Joe's review of #762, round 2 (19 Dec 2026): the course fills the screen
 * as the mockup's frames do (no empty top third), so the camera sits closer and looks down more steeply than round 2's
 * O2.camera (0.33, 150 back, 78 high, 30 lead, 0.62 down): the held planet low on the screen, the next planets climbing
 * it, the horizon near the top. Display only.
 */
export const ORBIT3D_PITCH = 0.72;
/**
 * The mockup's world unit in sim px: its orbit ring is 50 units, the sim's is 98 px (`Planet.ring`), so every mockup
 * distance is scaled by 98 / 50 and the planets fill the screen as drawn.
 */
export const ORBIT3D_UNIT = 98 / 50;
/** How far behind the focus the eye sits, world px, and how high (round 2: 160 and 180). */
export const ORBIT3D_BACK = 160;
export const ORBIT3D_HIGH = 180;
/** The focal length as a share of the view's width (the mockup's 1.1), and the focus's place down the screen (0.66). */
export const ORBIT3D_FOCAL = 1.1;
export const ORBIT3D_FOCUS_DOWN = 0.66;
/** The focus sits this far ahead of the rocket or held planet, world px (round 2: 20). */
export const ORBIT3D_LEAD = 20;
/** The camera turns this share of the way to the course's heading (the mockup's 0.6). */
export const ORBIT3D_YAW_SHARE = 0.6;
/** Easing of the focus and heading, ms (the mockup averages the last second; this is its time constant). */
export const ORBIT3D_TAU_MS = 320;
/** The far plane, world px: the sun forty planets on stays in view. */
export const ORBIT3D_FAR = 9000;
/** The rocket's hit radius, px (ORBIT_ROCKET_DIAMETER / 2). */
export const ORBIT3D_ROCKET_R = ORBIT_ROCKET_DIAMETER / 2 / FP;

export interface Orbit3dFocus {
  x: number;
  y: number;
  yaw: number;
}

/** A body the 3D view draws: centre in world px and the radius of its collision circle (the drawn sphere's). */
export interface Orbit3dBody {
  x: number;
  y: number;
  r: number;
}

/** A planet's drawn bodies: one sphere, or a figure-eight's two lobes (as the 2D renderer draws them). */
export function orbit3dPlanetBodies(p: Planet): Orbit3dBody[] {
  const x = p.x / FP;
  const y = p.y / FP;
  if (p.kind !== ORBIT_EIGHT) return [{ x, y, r: p.r / FP }];
  const lobe = orbitLobes(p) / FP;
  const r = (p.r * 0.8) / FP;
  return [{ x: x - lobe, y, r }, { x: x + lobe, y, r }];
}

/** What the camera wants for a state, before easing: the held planet (in orbit) or the rocket (in flight), and the course's heading. */
export function orbit3dWant(state: { planets: Planet[]; cur: number; flying: number; x: number; y: number; warp?: number }): Orbit3dFocus {
  const here = state.planets[state.cur]!;
  const next = state.planets[Math.min(state.planets.length - 1, state.cur + 1)]!;
  const inOrbit = state.flying === 0 && !(state.warp ?? 0);
  const fx = (inOrbit ? here.x : state.x) / FP;
  const fy = (inOrbit ? here.y : state.y) / FP;
  const dx = (next.x - here.x) / FP;
  const dy = (next.y - here.y) / FP;
  // Heading 0 = straight up the world (−y); positive turns right (+x).
  const raw = dx === 0 && dy === 0 ? 0 : Math.atan2(dx, -dy);
  return { x: fx, y: fy, yaw: raw * ORBIT3D_YAW_SHARE };
}

/** The eased focus (rig memory, stepped by the frame's age; the first frame goes straight there). */
export function orbit3dFocus(mem: RigMemory, want: Orbit3dFocus, dtMs: number): Orbit3dFocus {
  const prev = mem.v["yaw"];
  let yaw = want.yaw;
  if (prev !== undefined) while (yaw - prev > Math.PI) yaw -= Math.PI * 2;
  if (prev !== undefined) while (yaw - prev < -Math.PI) yaw += Math.PI * 2;
  return {
    x: ease(mem, "x", want.x, dtMs, ORBIT3D_TAU_MS),
    y: ease(mem, "y", want.y, dtMs, ORBIT3D_TAU_MS),
    yaw: ease(mem, "yaw", yaw, dtMs, ORBIT3D_TAU_MS),
  };
}

/** The forward (course) direction in the world for a heading: (sin yaw, −cos yaw). */
export function orbit3dForward(yaw: number): [number, number] {
  return [Math.sin(yaw), -Math.cos(yaw)];
}

/**
 * The chase camera for a focus on a W × H view: the eye ORBIT3D_BACK behind and ORBIT3D_HIGH above the focus (moved
 * ORBIT3D_LEAD ahead), the focal length ORBIT3D_FOCAL × W, and the lens's centre ray pitched ORBIT3D_PITCH down, landing
 * ORBIT3D_FOCUS_DOWN of the way down the screen (a shifted lens, `centreDown`), exactly the mockup's projection.
 */
export function orbit3dPose(f: Orbit3dFocus, W: number, H: number): CameraPose {
  const [ux, uy] = orbit3dForward(f.yaw);
  const cx = f.x + ux * ORBIT3D_LEAD;
  const cy = f.y + uy * ORBIT3D_LEAD;
  const eye: Vec3 = [cx - ux * ORBIT3D_BACK, ORBIT3D_HIGH, cy - uy * ORBIT3D_BACK];
  const F = W * ORBIT3D_FOCAL;
  const dir: Vec3 = [ux * Math.cos(ORBIT3D_PITCH), -Math.sin(ORBIT3D_PITCH), uy * Math.cos(ORBIT3D_PITCH)];
  const fovY = (2 * Math.atan(H / 2 / F) * 180) / Math.PI;
  return { eye, target: [eye[0] + dir[0] * 100, eye[1] + dir[1] * 100, eye[2] + dir[2] * 100], up: [0, 1, 0], fovY, near: 4, far: ORBIT3D_FAR, centreDown: ORBIT3D_FOCUS_DOWN };
}

export function orbit3dCamera(f: Orbit3dFocus, W: number, H: number): CameraMatrices {
  return cameraMatrices(orbit3dPose(f, W, H), W, H);
}

/**
 * The rocket's model points (three-free, in its own frame: +x the nose, +y up, +z its right), inside the hit sphere: nose
 * at +10, fins to −9, ±6 across the fins, the body ±4. orbit3d.ts builds its lathe, fins and window from these numbers
 * and lays the model along the heading, tipped back to face the camera (`orbit3dRocketTip`) so it reads at the 2D
 * sprite's length on screen; the check projects these points.
 */
/**
 * The rocket model's scale (round 2, 19 Dec 2026): 1.2 × the numbers below, so its furthest point (11.6 px) stays inside
 * the 10 px hit sphere plus the bounds rule's 2 px.
 */
export const ORBIT3D_ROCKET_SCALE = 1.2;
export const ORBIT3D_ROCKET = {
  nose: 9.6,
  tail: -8.6,
  body: 3.9,
  fin: 6.4,
  finFrom: -7.4,
  finTo: -3.2,
} as const;
export function orbit3dRocketPoints(): Vec3[] {
  const R = ORBIT3D_ROCKET;
  const pts: Vec3[] = [];
  const ring = (x: number, r: number) => {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      pts.push([x, Math.cos(a) * r, Math.sin(a) * r]);
    }
  };
  pts.push([R.nose, 0, 0]);
  ring(6, R.body * 0.7);
  ring(2, R.body);
  ring(-6, R.body * 0.95);
  ring(R.tail, R.body * 0.8);
  for (const s of [-1, 1]) {
    pts.push([R.finFrom, 0, s * R.fin], [R.finTo, 0, s * R.body], [R.finFrom, s * R.fin, 0]);
  }
  return pts.map((p) => [p[0] * ORBIT3D_ROCKET_SCALE, p[1] * ORBIT3D_ROCKET_SCALE, p[2] * ORBIT3D_ROCKET_SCALE]);
}

/**
 * The angle the rocket is tipped back (about its own right axis) so it reads at length against the steep view: 0.7 of
 * the way to square on to the eye's line to the focus (round 2; round 1 tipped it by the pitch and half the eye's angle).
 */
export function orbit3dRocketTip(): number {
  return (Math.PI / 2 - Math.atan2(ORBIT3D_HIGH, ORBIT3D_BACK + ORBIT3D_LEAD)) * 0.7;
}

/** A model point → the scene, for a rocket at world (x, y) heading (hx, hy) (any length). */
export function orbit3dRocketToScene(p: Vec3, x: number, y: number, hx: number, hy: number): Vec3 {
  const len = Math.hypot(hx, hy) || 1;
  const ux = hx / len;
  const uy = hy / len;
  const tip = orbit3dRocketTip();
  // Tip back about the right axis: the nose rises.
  const ax = p[0] * Math.cos(tip) - p[1] * Math.sin(tip);
  const ay = p[0] * Math.sin(tip) + p[1] * Math.cos(tip);
  const az = p[2];
  // Lay along the heading: model +x → world (ux, uy); model +z → the right of the heading (−uy, ux).
  return [x + ax * ux - az * uy, ay, y + ax * uy + az * ux];
}

/** The rocket's heading in world px: its velocity in flight, its orbit's tangent in orbit (as the 2D renderer). */
export function orbit3dHeading(state: { flying: number; vx: number; vy: number }, tangent: () => { u: number; v: number }): [number, number] {
  if (state.flying !== 0 && (state.vx !== 0 || state.vy !== 0)) return [state.vx, state.vy];
  const t = tangent();
  return [t.u, t.v];
}

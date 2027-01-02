/**
 * Downhill's chase view (Dec 2026, Joe: "the camera just behind and above Captain Joulz skiing down the mountain";
 * docs/arcade-standard/downhill.md). Display and measurement only: the renderer draws through it and the skill-band
 * bots and the oracle ask it what the camera shows. Never imported by the sim or the server replay, so the sim stays
 * exactly as it was (integer, deterministic, seeded).
 *
 * The course in metres: the sim's world px at 20 px a metre. x across (0 at the course's centre line, the sim's x 195),
 * z down the hill (the sim's y), y up; the slope falls DV_SLOPE metres for every metre down the hill (about 17°).
 * The camera sits DV_CAM_BACK metres behind the skier and DV_CAM_UP above the snow, looking at a point DV_CAM_LOOK
 * metres ahead (a steep look down the slope, about 50°, as Apex's chase camera, so the course ahead spreads
 * down the picture instead of bunching at the horizon), partway across toward the skier's side and turned a little toward where the skis are heading. It is set
 * from the state alone (place and speeds), so a still, a replay and a bot see the same picture.
 */
import { chaseCam, chaseOnScreen, project, type ChaseCam, type V3 } from "./chaseCam";
import { downhillWorld, DH_FENCE_L, DH_FENCE_R, DH_H, DH_SKIER_R, DH_START_X, DH_W, type DownhillPlan, type DownhillSlope, type DownhillState } from "./downhill";

export const DV_W = DH_W;
export const DV_H = DH_H;
/** The slim HUD strip at the top of the world (px). */
export const DV_HUD_H = 46;

/** World px to metres. */
export const DV_PX_PER_M = 20;
/** The slope: metres down for every metre down the hill. */
export const DV_SLOPE = 0.3;

/** Across (m) of a sim x (1/1 px), and along (m) of a sim y (px). */
export const dvX = (xPx: number): number => (xPx - DH_START_X) / DV_PX_PER_M;
export const dvZ = (yPx: number): number => yPx / DV_PX_PER_M;
/**
 * A hill's shape: the snow's height at `z` metres down it, and its slope there (metres down for each metre along).
 * downhillRev 1 and 2 have one even slope (DV_FLAT); downhillRev 3's comes from the plan's own slopes (dvHill).
 */
export interface DvHill {
  y(z: number): number;
  slope(z: number): number;
}
export const DV_FLAT: DvHill = { y: (z) => -z * DV_SLOPE, slope: () => DV_SLOPE };
const hills = new WeakMap<readonly DownhillSlope[], DvHill>();
/** The hill of a course: the sim's slopes added up (straight between its places, so the height is a smooth curve). */
export function dvHill(plan: Pick<DownhillPlan, "hill">): DvHill {
  const at = plan.hill;
  if (!at) return DV_FLAT;
  let hill = hills.get(at);
  if (hill) return hill;
  const z = at.map((p) => p.y / DV_PX_PER_M);
  const g = at.map((p) => p.g / 1000);
  const h = [0];
  for (let i = 1; i < z.length; i++) h.push(h[i - 1]! - ((g[i - 1]! + g[i]!) / 2) * (z[i]! - z[i - 1]!));
  const last = z.length - 1;
  const seg = (v: number): number => {
    let i = 0;
    while (i < last - 1 && v >= z[i + 1]!) i++;
    return i;
  };
  const slope = (v: number): number => {
    if (v <= z[0]!) return g[0]!;
    if (v >= z[last]!) return g[last]!;
    const i = seg(v);
    return g[i]! + ((g[i + 1]! - g[i]!) * (v - z[i]!)) / (z[i + 1]! - z[i]!);
  };
  hill = {
    slope,
    y: (v) => {
      if (v <= z[0]!) return h[0]! - (v - z[0]!) * g[0]!;
      if (v >= z[last]!) return h[last]! - (v - z[last]!) * g[last]!;
      const i = seg(v);
      return h[i]! - ((g[i]! + slope(v)) / 2) * (v - z[i]!);
    },
  };
  hills.set(at, hill);
  return hill;
}
/** The snow's height at `z` metres down the hill. */
export const dvSnowY = (z: number, hill: DvHill = DV_FLAT): number => hill.y(z);
/** A point on (or `up` metres above) the snow at sim px (x, y). */
export function dvPoint(xPx: number, yPx: number, up = 0, hill: DvHill = DV_FLAT): V3 {
  const z = dvZ(yPx);
  return { x: dvX(xPx), y: hill.y(z) + up, z };
}
/** The fence lines (m across) a stamp plays between: where the skier's edge stops. */
export function dvFences(rev: number): readonly [number, number] {
  const w = downhillWorld(rev);
  return [dvX(w.fenceL - DH_SKIER_R), dvX(w.fenceR + DH_SKIER_R)];
}

/** The fence lines (m across): where the skier's edge stops. */
export const DV_FENCE_L = dvX(DH_FENCE_L - DH_SKIER_R);
export const DV_FENCE_R = dvX(DH_FENCE_R + DH_SKIER_R);

/** The camera. */
export const DV_CAM_BACK = 7;
export const DV_CAM_UP = 10;
export const DV_CAM_LOOK = 9;
export const DV_CAM_LOOK_UP = 0;
/** The camera's share of the skier's place across (the rest keeps the course's centre in the picture). */
export const DV_CAM_FOLLOW = 0.7;
/** How far the look turns toward the skis' heading (m at the look point per unit of across ÷ down speed). */
export const DV_CAM_YAW = 2;
/** The picture leans with the skier's carve (radians at full sideways speed). */
export const DV_CAM_ROLL = 0.07;
export const DV_FOCAL = 400;
export const DV_CX = DV_W / 2;
export const DV_CY = 400;
/** The farthest the view draws (m ahead of the camera): past it the slope fades into the night. */
export const DV_FAR = 70;

/** A camera and the hill it stands on. */
export interface HillCam extends ChaseCam {
  hill: DvHill;
  far: number;
  /** The fence lines it draws (m across). */
  fenceL: number;
  fenceR: number;
}

/**
 * downhillRev 3's camera (the signed drawing, sports direction-fix/downhill, 23 Dec 2026; view only): raised and tipped
 * down, so the snow line ahead sits in the top quarter of the world and the slope he is about to ski fills the middle.
 * The hill's steepness changes, so the height and the tip come from the snow ahead of him (dv3Tip), not from fixed angles.
 */
export const DV3_CAM = { back: 5.6, up: 5.8, look: 19, follow: 0.86, yaw: 4, far: 150, focal: 686, cy: 360 } as const;
/** downhillRev 5: the race's two ways and long bends take him far off the middle, so the camera keeps with him and turns less. */
export const DV5_CAM = { ...DV3_CAM, follow: 0.98, yaw: 1.6 } as const;
/** Where dv3Tip aims (world px of DV_H): the snow line ahead, the skier's boots, and the boots' share of the aim. */
export const DV3_AIM = { horizon: 116, boots: 555, share: 0.3, ahead: 70 } as const;
/** The lowest the snow line ahead may sit: a quarter of the way down the world (proved by three-downhill-check). */
export const DV3_HORIZON_MAX = DV_H / 4;

/** The highest line of sight to the snow ahead from (z − back, eye): its rise a metre (negative looks down). */
export function dv3Skyline(z: number, back: number, eye: number, hill: DvHill): number {
  let rise = -Infinity;
  for (let d = 20; d <= DV3_CAM.far; d += 5) rise = Math.max(rise, (hill.y(z + d) - eye) / (d + back));
  return rise;
}

/**
 * How high the camera stands (m, the scene's own height) and how far it is tipped down (radians) for a skier `z` metres
 * down the hill, `back` metres behind him and `up` metres above the slope ahead carried back to it, on a lens of `focal`
 * px whose middle is DV3_CAM.cy.
 */
export function dv3Tip(z: number, back: number, up: number, focal: number, hill: DvHill): { eye: number; tip: number } {
  const here = hill.y(z);
  const ahead = (here - hill.y(z + DV3_AIM.ahead)) / DV3_AIM.ahead;
  const eye = Math.max(here + ahead * back + up, hill.y(z - back) + up * 0.6);
  const toLine = Math.atan(-dv3Skyline(z, back, eye, hill)) + Math.atan((DV3_CAM.cy - DV3_AIM.horizon) / focal);
  const toBoots = Math.atan((eye - here) / back) - Math.atan((DV3_AIM.boots - DV3_CAM.cy) / focal);
  return { eye, tip: toLine + (toBoots - toLine) * DV3_AIM.share };
}

/** The camera for a skier at sim (px, py) in 1/256 px, with speeds (vx, vy) and the level's full sideways speed. */
export function downhillCam(px256: number, py256: number, vx: number, vy: number, latMax: number, hill: DvHill = DV_FLAT, race = false): HillCam {
  const flat = hill === DV_FLAT;
  const c = flat ? { back: DV_CAM_BACK, up: DV_CAM_UP, look: DV_CAM_LOOK, follow: DV_CAM_FOLLOW, yaw: DV_CAM_YAW, far: DV_FAR, focal: DV_FOCAL, cy: DV_CY } : race ? DV5_CAM : DV3_CAM;
  const x = dvX(px256 / 256);
  const z = dvZ(py256 / 256);
  const cx = x * c.follow;
  const heading = vy > 0 ? Math.max(-1, Math.min(1, vx / vy)) : 0;
  const t = flat ? null : dv3Tip(z, c.back, c.up, c.focal, hill);
  const pos: V3 = { x: cx, y: t ? t.eye : hill.y(z - c.back) + c.up, z: z - c.back };
  const at: V3 = { x: cx + (x - cx) * 0.35 + heading * c.yaw, y: t ? t.eye - Math.tan(t.tip) * (c.back + c.look) : hill.y(z + c.look) + DV_CAM_LOOK_UP, z: z + c.look };
  const roll = latMax > 0 ? -DV_CAM_ROLL * Math.max(-1, Math.min(1, vx / latMax)) : 0;
  return { ...chaseCam(pos, at, roll, c.focal, DV_CX, c.cy, 0.3), hill, far: c.far, fenceL: DV_FENCE_L, fenceR: DV_FENCE_R };
}

/** The camera a state is drawn through. */
export function downhillStateCam(s: Pick<DownhillState, "px" | "py" | "vx" | "vy" | "lv" | "plan" | "rev">): HillCam {
  const [fenceL, fenceR] = dvFences(s.rev);
  return { ...downhillCam(s.px, s.py, s.vx, s.vy, s.lv.lat, dvHill(s.plan), s.rev >= 5), fenceL, fenceR };
}

/** Whether the camera shows a thing at sim px (x, y), `up` metres above the snow (on the world's picture under the HUD). */
export function downhillSees(cam: HillCam, xPx: number, yPx: number, up = 0.9): boolean {
  return chaseOnScreen(cam, dvPoint(xPx, yPx, up, cam.hill), 0, DV_HUD_H, DV_W, DV_H, cam.far);
}

/** How far down the hill (px from the skier) the camera shows the course's centre line ahead: the view's reach. */
export function downhillReachPx(cam: HillCam, py256: number, xPx = DH_START_X): number {
  const y0 = py256 / 256;
  let reach = 0;
  for (let d = 0; d <= cam.far * DV_PX_PER_M; d += 10) {
    const p = project(cam, dvPoint(xPx, y0 + d, 0, cam.hill));
    if (p && p.y >= DV_HUD_H && p.y <= DV_H && p.z <= cam.far) reach = d;
  }
  return reach;
}

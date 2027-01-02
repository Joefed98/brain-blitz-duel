/**
 * Curl Champ's cameras (curlRev 5 on; the signed drawings, sports review-fix/curling, 23 Dec 2026), one set for the 2D
 * view and the 3D one. Display only: chosen from the sim's state alone, never imported by a sim or the server replay.
 *
 * Metres: x across (the sim's +x is the screen's right), z along the sheet from the near hog line (the far tee at
 * 28.35), h above the ice.
 *
 *  - aim: raised, looking down the sheet, the far house more than half the screen wide. The start is off the bottom of
 *    the picture, so a rail across the ice (CURL_RAIL_Z) shows where the stone will start.
 *  - throw: behind the thrower at the release, easing in behind the running stone, then slowing to a stand short of the
 *    house, so the stone runs on into a still picture and nothing that hits it there can jerk the view.
 *    On curlRev 7 it swings from the aim to behind the hero as he pushes off, and slides out with him to the release.
 *  - house: from overhead, for the red team's turn, a stone out of play and the end.
 *
 * On curlRev 9 no camera is ever cut to: each change is an ease worked out from the state alone (curlPose9), so the same
 * tick always gives the same picture. The aim stands still while the throw is set, the camera flies back behind the hero over
 * his slide, waits on a stone that has stopped, and only then eases back up to the aim.
 */
import { CU, CURL_AIM, CURL_OPP_SHOW, CURL_SLIDE, CURL_TRAVEL, CURL7_RUNUP, CURL7_SWING_TICKS, curlSlideTicksFor, HOG_NEAR, type CurlingState } from "./curling";

export type CurlShot = "aim" | "throw" | "house";

export interface CurlPose {
  eye: { x: number; h: number; z: number };
  at: { x: number; h: number; z: number };
  /** Up the picture, degrees. */
  fovY: number;
}

/** The far tee (m from the near hog line). */
export const CURL_TEE_Z = HOG_NEAR / 100;

/** The aim: curlRev 7's signed framing, and curlRev 5 and 6's own, which sits clear of the buttons they had. */
export const CURL_CAM_AIM_V5: CurlPose = { eye: { x: 0, h: 5.85, z: CURL_TEE_Z - 11.3 }, at: { x: 0, h: 0, z: CURL_TEE_Z - 3.4 }, fovY: 50.9 };
export const CURL_CAM_AIM: CurlPose = { eye: { x: 0, h: 5.85, z: CURL_TEE_Z - 11.3 }, at: { x: 0, h: 0, z: CURL_TEE_Z - 2.96 }, fovY: 48.3 };
/** The start rail's place on the ice while aiming (m from the near hog line). */
export const CURL_RAIL_Z = CURL_TEE_Z - 7.1;
/** Behind the thrower, then behind the running stone: offsets from the stone (m). */
export const CURL_CAM_RELEASE: CurlPose = { eye: { x: 0.3, h: 2.35, z: -5.9 }, at: { x: -0.06, h: 0, z: 2.6 }, fovY: 44.2 };
export const CURL_CAM_SWEEP: CurlPose = { eye: { x: 0.2, h: 2.03, z: -4.25 }, at: { x: 0.34, h: 0.33, z: 2 }, fovY: 47.2 };
/** The ease from the one to the other (seconds after the release of the stone). */
export const CURL_CAM_EASE = [0.9, 2.3] as const;
/** The camera keeps with the stone to `from`, then slows, never past `from + run` (m from the near hog line). */
export const CURL_CAM_HOLD = { from: 22, run: 4 } as const;
export const CURL_CAM_HOUSE: CurlPose = { eye: { x: 0, h: 5.3, z: CURL_TEE_Z - 4.3 }, at: { x: 0, h: 0, z: CURL_TEE_Z + 0.35 }, fovY: 44 };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (k: number) => {
  const t = clamp01(k);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** curlRev 9: the camera waits on a stopped stone this long, then takes this long back to the aim; and to the house for the red (ticks). */
export const CURL9_CAM_WAIT = 14;
export const CURL9_CAM_BACK = 46;
export const CURL9_CAM_RED = 44;
/** curlRev 9: stone on stone knocks the picture this far (m) for this long (ticks). */
const KNOCK_M = 0.014;
const KNOCK_TICKS = 16;

export const mixPose = (a: CurlPose, b: CurlPose, k: number): CurlPose => ({
  eye: { x: lerp(a.eye.x, b.eye.x, k), h: lerp(a.eye.h, b.eye.h, k), z: lerp(a.eye.z, b.eye.z, k) },
  at: { x: lerp(a.at.x, b.at.x, k), h: lerp(a.at.h, b.at.h, k), z: lerp(a.at.z, b.at.z, k) },
  fovY: lerp(a.fovY, b.fovY, k),
});

type Seen = Pick<CurlingState, "phase" | "active" | "live" | "over" | "x" | "y" | "travelTicks" | "swing" | "pushX" | "out"> & { rev?: number };
type Seen9 = Seen & Pick<CurlingState, "tick" | "restTick" | "hits" | "hitTick" | "theirs" | "thrown" | "slide" | "redPlan" | "redNext" | "redShow">;

/** curlRev 9: how far the camera is on its way: from the stone last thrown or the house (0) to the aim (1), for a state that aims. */
export function curlBack(s: Pick<CurlingState, "tick" | "restTick" | "thrown">): number {
  return s.thrown === 0 ? 1 : smooth((s.tick - s.restTick - CURL9_CAM_WAIT) / CURL9_CAM_BACK);
}
/** curlRev 9: how far he is through his slide out (0 to 1). */
export const curlSlideK = (s: Pick<CurlingState, "slide" | "rev">): number => smooth((s.slide ?? 0) / curlSlideTicksFor(s.rev));

/** Behind your stone `i` as it runs, or where it stopped. */
function follow(s: Seen, i: number, ticks: number): CurlPose {
  return curlPose({ ...s, rev: 7, over: 0, phase: CURL_TRAVEL, active: i, live: s.live.map(() => 1), travelTicks: ticks });
}

function curlPose9(s: Seen9): CurlPose {
  const last = s.theirs + s.thrown - 1;
  if (s.phase === CURL_SLIDE) {
    const x = (s.pushX ?? 0) / 100;
    const z = ((s.out ?? 0) / CU - CURL7_RUNUP) / 100;
    const r = CURL_CAM_RELEASE;
    return mixPose(CURL_CAM_AIM, { eye: { x: x + r.eye.x, h: r.eye.h, z: z + r.eye.z }, at: { x: x + r.at.x, h: r.at.h, z: z + r.at.z }, fovY: r.fovY }, curlSlideK(s as CurlingState));
  }
  if (s.phase === CURL_TRAVEL) {
    const p = follow(s, s.active, s.travelTicks);
    const age = s.tick - s.hitTick;
    if (!s.hits || age < 0 || age >= KNOCK_TICKS) return p;
    const jolt = KNOCK_M * (1 - age / KNOCK_TICKS) ** 2 * Math.cos(age * Math.PI / KNOCK_TICKS);
    return { ...p, at: { ...p.at, h: p.at.h + jolt }, eye: { ...p.eye, h: p.eye.h - jolt * 0.35 } };
  }
  if (s.phase === CURL_OPP_SHOW) return mixPose(follow(s, last, 1000), CURL_CAM_HOUSE, smooth((s.redShow ?? 0) / CURL9_CAM_RED));
  if (s.phase === CURL_AIM) {
    const k = curlBack(s);
    if (k >= 1) return CURL_CAM_AIM;
    const red = s.redPlan?.[(s.redNext ?? 0) - 1];
    return mixPose(red && red[1] === s.thrown ? CURL_CAM_HOUSE : follow(s, last, 1000), CURL_CAM_AIM, k);
  }
  return CURL_CAM_HOUSE;
}

/** Which camera a state is seen through. */
export function curlShot(s: Pick<CurlingState, "phase" | "active" | "live" | "over" | "swing"> & Partial<Pick<CurlingState, "rev" | "tick" | "restTick" | "thrown" | "redShow">>): CurlShot {
  if (s.over) return "house";
  if ((s.rev ?? 7) >= 9) {
    // Anything on its way between two cameras is drawn as the moving one.
    if (s.phase === CURL_AIM) return curlBack(s as CurlingState) >= 1 ? "aim" : "throw";
    if (s.phase === CURL_OPP_SHOW) return (s.redShow ?? 0) >= CURL9_CAM_RED ? "house" : "throw";
    return s.phase === CURL_SLIDE || s.phase === CURL_TRAVEL ? "throw" : "house";
  }
  if (s.phase === CURL_SLIDE) return "throw";
  if (s.phase === CURL_AIM) return (s.swing ?? 0) > 0 ? "throw" : "aim";
  if (s.phase === CURL_TRAVEL && s.active >= 0 && s.live[s.active]) return "throw";
  return "house";
}

/** The camera for a state. */
export function curlPose(s: Seen): CurlPose {
  if ((s.rev ?? 7) >= 9 && !s.over) return curlPose9(s as Seen9);
  const shot = curlShot(s);
  if (shot === "aim") return (s.rev ?? 7) >= 7 ? CURL_CAM_AIM : CURL_CAM_AIM_V5;
  if (shot === "house") return CURL_CAM_HOUSE;
  if (s.phase !== CURL_TRAVEL) {
    // The delivery: from the aim to behind him, then out with him.
    const k = smooth((s.swing ?? 0) / CURL7_SWING_TICKS);
    const x = (s.pushX ?? 0) / 100;
    const z = ((s.out ?? 0) / CU - CURL7_RUNUP) / 100;
    const from = CURL_CAM_AIM;
    const to = CURL_CAM_RELEASE;
    const mix = (a: CurlPose["eye"], b: CurlPose["eye"]) => ({ x: lerp(a.x, x + b.x, k), h: lerp(a.h, b.h, k), z: lerp(a.z, z + b.z, k) });
    return { eye: mix(from.eye, to.eye), at: mix(from.at, to.at), fovY: lerp(from.fovY, to.fovY, k) };
  }
  const k = smooth((s.travelTicks / 60 - CURL_CAM_EASE[0]) / (CURL_CAM_EASE[1] - CURL_CAM_EASE[0]));
  const sx = s.x[s.active]! / CU / 100;
  const sz = (HOG_NEAR - s.y[s.active]! / CU) / 100;
  const past = Math.max(0, sz - CURL_CAM_HOLD.from);
  const z = Math.min(sz, CURL_CAM_HOLD.from) + CURL_CAM_HOLD.run * (1 - Math.exp(-past / CURL_CAM_HOLD.run));
  // As it slows it turns from the stone's line to the sheet's.
  const x = sx * (1 - smooth(past / CURL_CAM_HOLD.run));
  const a = CURL_CAM_RELEASE;
  const b = CURL_CAM_SWEEP;
  return {
    eye: { x: x + lerp(a.eye.x, b.eye.x, k), h: lerp(a.eye.h, b.eye.h, k), z: z + lerp(a.eye.z, b.eye.z, k) },
    at: { x: x + lerp(a.at.x, b.at.x, k), h: lerp(a.at.h, b.at.h, k), z: z + lerp(a.at.z, b.at.z, k) },
    fovY: lerp(a.fovY, b.fovY, k),
  };
}

/** A camera as the 2D renderer's ground projection (curling.renderer.ts CurlView), for a world `w` × `h` px. */
export interface CurlGround {
  horizon: number;
  camY: number;
  focal: number;
  hf: number;
  /** The camera's place across the sheet (cm) and the column that line stands on (world px). */
  camX: number;
  cx: number;
  /** How much of a height shows, the camera looking down (the pitch's cosine). */
  tilt: number;
}

/**
 * A pinhole camera pitched down sees the ice exactly as a level one with a longer lens a little further back and the
 * horizon moved up the picture, so the 2D renderer's own projection draws these cameras with no error in depth. The
 * few degrees the throw camera turns across are drawn as a shift of the picture.
 */
export function curlGround(p: CurlPose, w: number, h: number): CurlGround {
  const run = p.at.z - p.eye.z;
  const pitch = Math.atan2(p.eye.h - p.at.h, run);
  const f = h / 2 / Math.tan((p.fovY * Math.PI) / 360);
  const cos = Math.cos(pitch);
  const tan = Math.tan(pitch);
  const focal = f / cos;
  return {
    horizon: h / 2 - f * tan,
    camY: HOG_NEAR - 100 * (p.eye.z - p.eye.h * tan),
    focal,
    hf: (f * p.eye.h * 100) / (cos * cos),
    camX: p.eye.x * 100,
    cx: w / 2 - (focal * (p.at.x - p.eye.x)) / (run + p.eye.h * tan),
    tilt: cos,
  };
}

/**
 * The aim line while aiming: the level's share (`part`: 1 the whole, 3 a third, 0 none; CURL_LEVEL_AIDS) of the stretch
 * of the stone's path this camera shows, from the start rail to where the stone would stop. `path` is the whole path (cm).
 */
export function curlAimShown(path: readonly { x: number; y: number }[], part: number): { x: number; y: number }[] | null {
  if (part <= 0) return null;
  const seen = path.filter((p) => p.y <= HOG_NEAR - CURL_RAIL_Z * 100);
  let total = 0;
  for (let i = 1; i < seen.length; i++) total += Math.hypot(seen[i]!.x - seen[i - 1]!.x, seen[i]!.y - seen[i - 1]!.y);
  let run = 0;
  let n = Math.min(1, seen.length);
  while (n < seen.length && run * part < total) {
    run += Math.hypot(seen[n]!.x - seen[n - 1]!.x, seen[n]!.y - seen[n - 1]!.y);
    n++;
  }
  return seen.slice(0, n);
}

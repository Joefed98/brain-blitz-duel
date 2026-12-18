/**
 * Slipstream's 3D layout (Sports, Dec 2026; display only, never read by the sim). Pure arithmetic with no three.js
 * import: where the sim's race stands in the 3D scene (metres, Joe's signed-off gallery #725 round 3), the chase camera
 * and the finishes' cameras, and every drawn size that must match a bound of the sim's. The view (slipstream3d.ts)
 * places its meshes from this, and three-slipstream-check projects the same numbers to prove the bounds rule
 * (CLAUDE.md rule 3).
 *
 * Frames: the track is slipstreamView.ts's (the 2D view's and the bots'): a point `s` metres round the lap, `e` metres
 * up the banking, `up` above the boards is trackPoint(s, e, up) in the plane (x, z, y up); the scene is three.js's
 * right-handed space, so a track point (x, y, z) stands at (x, y, −z) (the gallery's V()).
 *
 * The sim's bounds drawn here:
 *  - a slipstream (slipstreamDraftOf): behind a rival, in his lane (the lanes split at lat 128: trackE(128) = 2.4 m up
 *    the banking), from his place back exactly lv.draftGap. The cyan wedge covers exactly that: from the rival's s back
 *    draftGap / 256 m, across his lane's band (the lane's line ± 0.9 m, so its inner side is the split line itself);
 *  - the swoop's dive window (slipstreamExitGap ≤ swoopGood, perfect ≤ swoopPerfect): the gold chevrons high on the
 *    banking round each bend's exit, the bright band ± swoopPerfect / 256 m, the dim bands out to ± swoopGood / 256 m;
 *  - the cover window (slipstreamOpenAttack): the gold ring 1.3 m behind the attacker's wheel, in his lane.
 */
import { SS_EXIT_1, SS_LAP, SS_M, type SlipstreamLevel } from "@/lib/arcade/slipstream";
import { bankAt, lineAt, SV_IN_E, SV_OUT_E, trackE, trackPoint } from "@/lib/arcade/slipstreamView";
import { cameraMatrices, project, type CameraPose, type Vec3 } from "../projection";

/** A track point in the scene: s round, e up the banking, up above the boards. */
export const ss3dP = (s: number, e: number, up = 0): [number, number, number] => {
  const p = trackPoint(s, e, up);
  return [p.x, p.y, -p.z];
};

/** The straights' banking (the camera's roll is a third of the banking past it). */
const BANK_STRAIGHT = (13 * Math.PI) / 180;

/** The frame at a track point (scene): forward, the surface's normal, across (up the banking), outward and the bank. */
export function ss3dFrame(s: number, e: number): { fwd: Vec3; normal: Vec3; across: Vec3; out: Vec3; bank: number } {
  const l = lineAt(s);
  const fwd: Vec3 = [Math.cos(l.h), 0, -Math.sin(l.h)];
  const out: Vec3 = [Math.sin(l.h), 0, Math.cos(l.h)];
  const b = e > 0 ? bankAt(s) : 0;
  const across: Vec3 = [out[0] * Math.cos(b), Math.sin(b), out[2] * Math.cos(b)];
  const normal: Vec3 = [-out[0] * Math.sin(b), Math.cos(b), -out[2] * Math.sin(b)];
  return { fwd, normal, across, out, bank: b };
}

/** Drawn sizes (m), each from the sim's. */
export const SS3D = {
  /** The lanes' split (the sim's lat 128): a slipstream's band ends on it. */
  splitE: trackE(128),
  /** A slipstream's band: its lane's line ± this (the inside lane 0.6 … 2.4 m, the outside 2.4 … 4.2 m). */
  draftHalf: trackE(128) - SV_IN_E,
  /** The chevrons' band up the banking (the gallery's). */
  chevE0: 3.9,
  chevE1: 6.7,
  /** The cover ring: this far behind the attacker's wheel, its radii (the gallery's), and its scale as the window runs. */
  ringBack: 1.3,
  ringR0: 0.7,
  ringR1: 0.86,
} as const;

/** A lane's line up the banking (the sim's two lanes: lat < 128 inside, ≥ 128 outside). */
export const ss3dLaneE = (lat: number): number => (lat >= 128 ? SV_OUT_E : SV_IN_E);

/** A slipstream's bound (s0 … s1 round the race, m; e0 … e1 up the banking): behind a rival at race metres `s`. */
export function ss3dDraftBound(s: number, lat: number, lv: Pick<SlipstreamLevel, "draftGap">): { s0: number; s1: number; e0: number; e1: number } {
  const e = ss3dLaneE(lat);
  return { s0: s - lv.draftGap / SS_M, s1: s, e0: e - SS3D.draftHalf, e1: e + SS3D.draftHalf };
}

/** The bends' exits (m round the lap): bend 1's and bend 2's (the lap line). */
export const SS3D_EXITS = [SS_EXIT_1 / SS_M, SS_LAP / SS_M] as const;

/** The dive window's bands round an exit (m round the lap): the perfect band, and the good bands either side of it. */
export function ss3dChevronBands(exit: number, lv: Pick<SlipstreamLevel, "swoopPerfect" | "swoopGood">): { perfect: [number, number]; good: [[number, number], [number, number]] } {
  const p = lv.swoopPerfect / SS_M;
  const g = lv.swoopGood / SS_M;
  return { perfect: [exit - p, exit + p], good: [[exit - g, exit - p], [exit + p, exit + g]] };
}

/** The cover ring's place: behind the attacker (race metres `s`, lane `lat`), and its scale with the window left. */
export function ss3dRing(s: number, lat: number, left: number): { s: number; e: number; scale: number } {
  return { s: s - SS3D.ringBack, e: trackE(lat), scale: 1 + 0.4 * Math.min(1, Math.max(0, left)) };
}

/* ================================ Cameras ================================ */

export const smoothK = (k: number): number => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
export const easeK = (t: number, a: number, b: number): number => smoothK((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: Vec3, b: Vec3, k: number): [number, number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export const SS3D_CAM = {
  up: 3,
  ahead: 22,
  fov: 58,
  fovTall: 4,
  tallAspect: 0.5,
  near: 0.1,
  far: 600,
  /**
   * Joe's rule: in play Captain Joulz is 8–10 % of the screen's width. The gallery's back distance (12.5 m, more on
   * a tall phone and high on the banking) puts him at 9.2 % on a straight and past 10 % in a bend (the camera trailing
   * round the curve sees the bike three-quarter on), so the distance is solved each frame for his box (below) at this
   * share; three-slipstream-check measures the drawn rider over real runs.
   */
  share: 0.09,
  backMin: 7,
  backMax: 40,
} as const;

/** His box in his own frame (m; +x forward, +y the surface's normal, +z right): the bike, his body and the cape. */
export const SS3D_RIDER_BOX = { x0: -0.86, x1: 0.88, y0: 0, y1: 1.42, z0: -0.24, z1: 0.24 } as const;

/** The display easing the camera keeps (eased with real time, never read by the sim): the lens's kicks, 0 … 1. */
export interface SlipstreamCamEase {
  swoop: number;
  sprint: number;
}

/** The chase camera behind a rider at race metres `s`, `e` up the banking, for a given back distance. */
function chaseAt(s: number, e: number, back: number, fov: number): CameraPose {
  const IN = SV_IN_E + 0.1;
  const eCam = lerp(IN, e, 0.95);
  const cp = ss3dP(s - back, eCam, SS3D_CAM.up);
  const you = ss3dP(s, e, 0.9);
  let rx = you[0] - cp[0];
  let rz = you[2] - cp[2];
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  const ahead = ss3dP(s + SS3D_CAM.ahead, lerp(IN, e, 0.6), 0.4);
  const raw: Vec3 = [you[0] + rx * SS3D_CAM.ahead, you[1], you[2] + rz * SS3D_CAM.ahead];
  const look = lerp3(raw, ahead, 0.25);
  look[1] = lerp(you[1], look[1], 0.5) - 0.6;
  const n = ss3dFrame(s - back, eCam).normal;
  const up = lerp3([0, 1, 0], n, 1 / 3);
  return { eye: cp, target: look, up, fovY: fov, near: SS3D_CAM.near, far: SS3D_CAM.far };
}

/** His box's eight corners in his own frame (the proxy when no drawn points are given). */
export const SS3D_RIDER_CORNERS: readonly Vec3[] = (() => {
  const b = SS3D_RIDER_BOX;
  const out: Vec3[] = [];
  for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) out.push([x, y, z]);
  return out;
})();

/**
 * The share of the screen's width he takes through a pose (aspect = width ÷ height): `pts` are points of him in his
 * own frame (+x forward, +y the boards' normal, +z right; the view passes a sample of his drawn mesh as posed).
 */
export function ss3dShare(pose: CameraPose, s: number, e: number, aspect: number, pts: readonly Vec3[] = SS3D_RIDER_CORNERS): number {
  const W = 1000 * aspect;
  const cam = cameraMatrices(pose, W, 1000);
  const f = ss3dFrame(s, e);
  const z: Vec3 = [f.fwd[1] * f.normal[2] - f.fwd[2] * f.normal[1], f.fwd[2] * f.normal[0] - f.fwd[0] * f.normal[2], f.fwd[0] * f.normal[1] - f.fwd[1] * f.normal[0]];
  const o = ss3dP(s, e);
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const [lx, ly, lz] of pts) {
    const q = project(cam, [o[0] + f.fwd[0] * lx + f.normal[0] * ly + z[0] * lz, o[1] + f.fwd[1] * lx + f.normal[1] * ly + z[1] * lz, o[2] + f.fwd[2] * lx + f.normal[2] * ly + z[2] * lz]);
    x0 = Math.min(x0, q.x);
    x1 = Math.max(x1, q.x);
  }
  return (x1 - x0) / W;
}

/** The lens in play: the gallery's 58° (+4° on a tall phone), widening for a swoop's burst and a sprint. */
export function ss3dFov(ease: SlipstreamCamEase, aspect: number): number {
  const fov = SS3D_CAM.fov + 6 * ease.swoop + 3 * ease.sprint;
  return aspect < SS3D_CAM.tallAspect ? fov + SS3D_CAM.fovTall : fov;
}

/** The gallery's back distance: 12.5 m, further on a tall phone and banked high (where he reads wider). */
export function ss3dGalleryBack(s: number, e: number, aspect: number): number {
  const bankK = Math.min(1, Math.max(0, (bankAt(s) - 0.227) / 0.506)) * Math.min(1, Math.max(0.4, e / 4));
  return 12.5 * (1 + 0.2 * bankK) * Math.sqrt(0.61 / Math.max(0.3, aspect));
}

/**
 * The play camera (the gallery's chase: behind you on the track, 3 m up, looking 22 m on, a third of the banking's
 * roll). Its distance starts at the gallery's and is corrected so he is SS3D_CAM.share of the screen's width (`pts`:
 * points of him in his own frame, as ss3dShare): the share falls as the camera backs off, so a few steps of
 * back × share ÷ target settle it.
 */
export function ss3dPlayPose(s: number, e: number, ease: SlipstreamCamEase, aspect: number, pts?: readonly Vec3[]): CameraPose {
  const fov = ss3dFov(ease, aspect);
  let back = ss3dGalleryBack(s, e, aspect);
  for (let i = 0; i < 6; i++) {
    const sh = ss3dShare(chaseAt(s, e, back, fov), s, e, aspect, pts);
    const next = Math.min(SS3D_CAM.backMax, Math.max(SS3D_CAM.backMin, (back * sh) / SS3D_CAM.share));
    if (Math.abs(next - back) < 0.02) {
      back = next;
      break;
    }
    back = next;
  }
  return chaseAt(s, e, back, fov);
}

/** The win: ahead of him on the outside, looking back at the line and the pack, closing in as his arms go up. */
export function ss3dWinPose(s: number, e: number, t: number, aspect: number): CameraPose {
  const k = easeK(t, 0.6, 2.4);
  const eye = ss3dP(s + lerp(15, 17, k), e + lerp(3.4, 2.4, k), lerp(3.2, 2.6, k));
  const target = ss3dP(s - lerp(3, 0, k), e + 0.3, 1.0);
  const fov = aspect < SS3D_CAM.tallAspect ? SS3D_CAM.fov + SS3D_CAM.fovTall : SS3D_CAM.fov;
  return { eye, target, up: [0, 1, 0], fovY: fov, near: SS3D_CAM.near, far: SS3D_CAM.far };
}

/** The loss (and the buzzer): from the play camera up and back behind him, looking on at the pack ahead. */
export function ss3dLossPose(play: CameraPose, s: number, e: number, t: number): CameraPose {
  const k = easeK(t, 0.8, 2.6);
  return { ...play, eye: lerp3(play.eye, ss3dP(s - 9, e + 0.6, 3.6), k), target: lerp3(play.target, ss3dP(s + 14, SV_IN_E + 1.1, 0.8), k) };
}

/** The reveal's picture: the oval from straight above (the gallery's). */
export const SS3D_REVEAL_POSE: CameraPose = { eye: [0, 150, 0], target: [0, 0, 0], up: [1, 0, 0], fovY: 44, near: 1, far: 900 };

/* ================================ The finishes (display) ================================ */

/** His speed (m/s) from the sim's (1/256 m a tick). */
export const ss3dMps = (v: number): number => (v / SS_M) * 60;

/** After the line (t s since the end, from s0 at v0 m/s): he coasts on, easing down towards 9 m/s over 3 s. */
export function ss3dCoast(s0: number, v0: number, t: number): { s: number; v: number } {
  const v1 = Math.min(v0, 9);
  const tau = 1.2;
  // v(t) = v1 + (v0 − v1) e^(−t/τ)
  return { s: s0 + v1 * t + (v0 - v1) * tau * (1 - Math.exp(-t / tau)), v: v1 + (v0 - v1) * Math.exp(-t / tau) };
}

/** The pedals' angle (rad) from the distance ridden (a 0.34 m wheel turning 2.6 times a crank turn). */
export const ss3dCrank = (s: number, phase = 0): number => s / 0.34 / 2.6 + phase;

/** Banking past the straights' (for the camera's lean and the checks). */
export const ss3dBankK = (s: number): number => bankAt(s) - BANK_STRAIGHT;

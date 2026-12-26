/**
 * Top Bins' 3D layout (freekickRev 8, comebacks build 2; display only, never read by the sim). Pure arithmetic with no
 * three.js import: where the 3D view (freekick3d.ts) stands the ball, the hoop and each modelled player, in metres in
 * the sim's frame (x across, + right; y up; z out from the goal line toward the kicker), read from the same pose the 2D
 * renderer draws (fk8Pose). three-freekick-check projects these numbers through the sim's camera to prove the bounds
 * rule (CLAUDE.md rule 3).
 *
 * Bounds, from the sim (freekickV8.ts) and the 2D renderer: the ball is the sim's 110 mm sphere drawn up to 1.8 world px
 * over it (the mockup's ball is the size the bounds rule allows); the hoop's rim starts at the sim's hoop radius; a wall
 * man stands 520 mm across and 1.85 m tall (lifted by the jump), the keeper 1.88 m with his gloves' outer edge at his low
 * reach (FK8_REACH_LOW) either side; the runner 1.82 m. Once a kick has settled the keeper dives at the ball (scenery:
 * the sim has finished with that kick).
 */
import {
  FK8_BALL_R,
  FK8_KICKS,
  FK8_OUT_GOAL,
  FK8_OUT_SAVED,
  FK8_OVER,
  FK8_REACH_LOW,
  FK8_SETTLE,
  FK8_WALL_H,
  fk8Hoop,
  fk8KickOf,
  fk8StrikePoint,
  type Fk8State,
} from "@/lib/arcade/freekickV8";
import { FK8_MAN_W, FK8_RUNNER_H, fk8Pose, fk8WallMen } from "@/lib/arcade/freekickV8.renderer";

/** The rig's base height to the top of its head and its half-width at the shoulders (sports3dKit.ts), m. */
export const FK3D_RIG_H = 1.77;
export const FK3D_RIG_HALF_W = 0.285;
/** The keeper's height (the 2D keeper's 1880 mm), his glove ball's radius and the keeper's z (the 2D keeper's 400 mm). */
export const FK3D_KEEPER_H = 1.88;
export const FK3D_GLOVE_R = 0.075;
export const FK3D_KEEPER_Z = 0.4;
/** Where the keeper's gloves sit, m: centred so the glove's outer edge is at his low reach, at shoulder height. */
export const FK3D_GLOVE_X = FK8_REACH_LOW / 1000 - FK3D_GLOVE_R;
export const FK3D_GLOVE_Y = 1.45;
/** The drawn ball's extra radius over the sim's, world px (the bounds rule allows 2). */
export const FK3D_BALL_PAD_PX = 1.8;
/** The hoop's tube, as a share of its radius (its inner edge on the sim's radius). */
export const FK3D_HOOP_TUBE = 0.16;
/** Ticks the keeper takes to fly into his dive once a kick has settled. */
const DIVE_TICKS = 14;

export interface Fk3dFigure {
  x: number;
  z: number;
  /** Feet off the turf, m. */
  lift: number;
  /** The rig's scale across and up (it faces the ball: yaw, radians about y). */
  sx: number;
  sy: number;
  yaw: number;
}

export interface Fk3dLayout {
  ball: { x: number; y: number; z: number; r: number };
  hoop: { x: number; y: number; r: number; tube: number };
  /** freekickRev 9: a target in both upper corners (the other one is this one mirrored). */
  both: boolean;
  wall: Fk3dFigure[];
  /** The wall's jump (0…1) for the knees, and whether it is the late jumper's kick. */
  jump: number;
  keeper: Fk3dFigure & { tilt: number; dive: number };
  ghost: { x: number; dir: number } | null;
  runner: Fk3dFigure | null;
  defender: Fk3dFigure | null;
  /** A settled goal: where it crossed (m) and whether through the hoop. */
  goal: { x: number; y: number; topBin: boolean } | null;
  saved: boolean;
}

/**
 * The layout for a state. `ppmAtBall` is world px per metre at the ball (fk8PxPerMetre through the sim's camera), so the
 * ball's extra 1.8 px is exact on every framing.
 */
export function fk3dLayout(s: Readonly<Fk8State>, ppmAtBall: number): Fk3dLayout {
  const k = fk8KickOf(s as Fk8State);
  const pose = fk8Pose(s);
  const sp = fk8StrikePoint(s as Fk8State);
  const face = (x: number, z: number) => Math.atan2(sp.x / 1000 - x, sp.z / 1000 - z);
  const ball = { x: pose.ball.x / 1000, y: pose.ball.y / 1000, z: pose.ball.z / 1000, r: FK8_BALL_R / 1000 + FK3D_BALL_PAD_PX / Math.max(1, ppmAtBall) };
  const h = fk8Hoop(k);
  const hoop = { x: h.x / 1000, y: h.y / 1000, r: h.r / 1000, tube: (h.r / 1000) * FK3D_HOOP_TUBE };
  // A wall man: 520 mm across (the rig's shoulders narrowed to it) and 1.85 m tall.
  const wsx = (FK8_MAN_W / 2000 / FK3D_RIG_HALF_W) * 1;
  const wsy = FK8_WALL_H / 1000 / FK3D_RIG_H;
  const lift = pose.lift / 1000;
  const wall = fk8WallMen(k).map((m) => ({ x: m.x / 1000, z: m.z / 1000, lift, sx: wsx, sy: wsy, yaw: face(m.x / 1000, m.z / 1000) }));
  const jump = Math.min(1, lift / 0.45);
  // The keeper: square to the kicker, tipping toward where he is going; once the kick has settled, diving at the ball.
  const settled = s.phase === FK8_SETTLE || s.phase === FK8_OVER;
  const kk = Math.min(s.k, FK8_KICKS - 1);
  const out = s.outs[kk] ?? -1;
  const ksy = FK3D_KEEPER_H / FK3D_RIG_H;
  let tilt = -pose.lean * 0.3;
  let dive = 0;
  let kx = pose.kx / 1000;
  const cross = settled && (out === FK8_OUT_GOAL || out === FK8_OUT_SAVED) ? { x: (s.at[kk * 2] ?? 0) / 1000, y: (s.at[kk * 2 + 1] ?? 0) / 1000 } : null;
  if (cross && s.res) {
    dive = Math.max(0, Math.min(1, (pose.t - s.res.endT) / DIVE_TICKS));
    if (s.phase === FK8_OVER) dive = 1;
    // Arms over the head (2.05 m from his feet at full stretch) pointed at the ball; short of it on a goal.
    const want = -Math.atan2(cross.x - kx, Math.max(0.2, cross.y));
    const reach = out === FK8_OUT_SAVED ? want : want * 0.82;
    tilt = tilt + (reach - tilt) * dive;
    if (out === FK8_OUT_SAVED) kx = kx + (cross.x - 2.0 * Math.sin(-reach) - kx) * dive * 0.5;
  }
  const keeper = { x: kx, z: FK3D_KEEPER_Z, lift: 0, sx: ksy, sy: ksy, yaw: 0, tilt, dive };
  const ghost = pose.ghost !== null ? { x: pose.ghost / 1000, dir: Math.sign(pose.ghost) } : null;
  const rsy = FK8_RUNNER_H / 1000 / FK3D_RIG_H;
  const runner = pose.runner ? { x: pose.runner.x / 1000, z: pose.runner.z / 1000, lift: 0, sx: wsx, sy: rsy, yaw: face(pose.runner.x / 1000, pose.runner.z / 1000) } : null;
  const defender = pose.defender ? { x: pose.defender.x / 1000, z: pose.defender.z / 1000, lift: 0, sx: wsx, sy: wsy, yaw: face(pose.defender.x / 1000, pose.defender.z / 1000) } : null;
  const flags = s.flags[kk] ?? 0;
  const goal = cross && out === FK8_OUT_GOAL ? { x: cross.x, y: cross.y, topBin: (flags & 1) === 1 } : null;
  return { ball, hoop, both: k.both === true, wall, jump, keeper, ghost, runner, defender, goal, saved: !!cross && out === FK8_OUT_SAVED };
}

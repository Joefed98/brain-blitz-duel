/**
 * Iron Wall's 3D placement (the Action redesign build, 18 Dec 2026; display only, never read by the sim). Three-free,
 * so three-bastion-check measures exactly what bastion3d.ts draws.
 *
 * The signed Action gallery (#712, rounds 3–5, `02-iron-wall.html`): first person from the wall, today's layout and
 * view exactly (bastionView.ts): the world is 390 × 720, the horizon at view y 190, a ground point at depth z (world px)
 * at view y = 190 + 410·S with S = s^P (s = K / (K + z), K = 320, P = 350 / 410) and a lateral offset X (px at the wall)
 * at view x = 195 + X·S. A pinhole camera draws exactly that: the eye BT3D_EYE above the ground, looking level down the
 * road, focal length BT3D_F (world px), its lens's centre on the horizon (190 of 720 down), and the ground point placed
 * at scene depth D = BT3D_F / S. So the 3D road, field and town lie under today's tanks, crosshair and gun to the pixel
 * (three-bastion-check), and the tanks stay today's art on the sim's own rectangles (the gallery's round 4: "drawn on
 * the sim's own rectangles at today's lanes and projection"), drawn over the 3D world on the 2D layer.
 *
 * Scene frame: x right (world px at the wall), y up, −z down the road (scene z = −D).
 */
import { BT2_HORIZON_Y, BT2_K, BT2_VP_X, BT2_WALL_Y, BT2_WORLD_H, BT2_WORLD_W } from "@/lib/arcade/bastionTank";
import { BT_VIEW_HORIZON, BT_VIEW_P } from "@/lib/arcade/bastionView";
import { cameraMatrices, type CameraMatrices, type CameraPose } from "../projection";

/** The focal length in world px (any value draws the same picture; the scene's depths are in this unit). */
export const BT3D_F = 1000;
/** The eye's height above the ground: the wall's view y less the horizon's (410 world px). */
export const BT3D_EYE = BT2_WALL_Y - BT_VIEW_HORIZON;
/** The ruined town runs up both sides of the road to this depth (world px; the gallery's round 5). */
export const BT3D_TOWN_Z = 9000;
/** The nearest wall of any block stands at least this far out (the gallery's 232; the road's half width is 192). */
export const BT3D_TOWN_OUT = 232;
/** The road's half width at the wall, px. */
export const BT3D_ROAD_HALF = 192;

/** The view's depth scale S at depth z (world px): (K / (K + z))^P. */
export function bt3dS(z: number): number {
  return Math.pow(BT2_K / (BT2_K + Math.max(0, z)), BT_VIEW_P);
}

/** The scene depth D (scene −z) of world depth z: BT3D_F / S. The wall line (z 0) is at D = BT3D_F. */
export function bt3dDepth(z: number): number {
  return BT3D_F / bt3dS(z);
}

/** A ground point (lateral X px at the wall, depth z px) in the scene. */
export function bt3dGround(x: number, z: number, h = 0): [number, number, number] {
  return [x, h, -bt3dDepth(z)];
}

/** The scene's far plane: past the town's far end. */
export const BT3D_FAR = bt3dDepth(BT3D_TOWN_Z * 1.6);

/**
 * The camera on a canvas W × H that shows the 390 × 720 world scaled to fit (the stage's fitWorld: the canvas has the
 * world's aspect): the eye over the road's centre line at BT3D_EYE, level, the lens's centre on the horizon.
 */
export function bt3dPose(): CameraPose {
  const fovY = (2 * Math.atan(BT2_WORLD_H / 2 / BT3D_F) * 180) / Math.PI;
  return {
    eye: [0, BT3D_EYE, 0],
    target: [0, BT3D_EYE, -100],
    up: [0, 1, 0],
    fovY,
    near: 20,
    far: BT3D_FAR,
    centreDown: BT_VIEW_HORIZON / BT2_WORLD_H,
  };
}

export function bt3dCamera(W: number, H: number): CameraMatrices {
  return cameraMatrices(bt3dPose(), W, H);
}

/** Today's view of a ground point (bastionView.ts), in world px: the reference three-bastion-check holds the camera to. */
export function bt3dTodayView(x: number, z: number): { x: number; y: number } {
  const S = bt3dS(z);
  return { x: BT2_VP_X + x * S, y: BT_VIEW_HORIZON + (BT2_WALL_Y - BT_VIEW_HORIZON) * S };
}

/** One block of the ruined town: a house (gable or flat roof) on a plot, its near wall `out` px from the road's centre. */
export interface Bt3dBlock {
  side: -1 | 1;
  /** The nearest wall's distance out from the road's centre line, px at the wall scale. */
  out: number;
  /** Its width across (away from the road), px. */
  w: number;
  /** Its near and far depth (world px). */
  z0: number;
  z1: number;
  /** Its walls' height, px (the wall scale). */
  h: number;
  /** 0 gable roof along the road, 1 gable across, 2 flat roof with a broken parapet. */
  roof: 0 | 1 | 2;
  /** A shell hole through the roof (0 none). */
  holed: 0 | 1;
  /** Burning (a fire in a window and a smoke column). */
  fire: 0 | 1;
  /** Colour picks (0–3) for wall and roof. */
  tone: number;
}

function hash(n: number): number {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * The town (fixed for every run): rows of shelled houses up both sides of the road from the wall to BT3D_TOWN_Z, the
 * plots growing a little with depth so the rows keep their rhythm, each far row reaching past the screen's edge, with
 * side streets (gaps) every few plots. Every block's nearest wall is at least BT3D_TOWN_OUT out.
 */
export function bt3dTown(): Bt3dBlock[] {
  const out: Bt3dBlock[] = [];
  let n = 0;
  for (const side of [-1, 1] as const) {
    let z = 40 + (side > 0 ? 30 : 0);
    let plot = 0;
    while (z < BT3D_TOWN_Z) {
      const grow = 1 + z / 2200;
      const len = (34 + hash(n++) * 22) * grow;
      plot++;
      // A side street every five or six plots.
      if (plot % 6 === 0) {
        z += 26 * grow;
        continue;
      }
      // Rows outwards: the screen's edge at this depth is 195 / S px out; fill past it.
      const edge = BT2_WORLD_W / 2 / bt3dS(z) + 120;
      let x = BT3D_TOWN_OUT + hash(n++) * 18 * grow;
      let row = 0;
      while (x < edge && row < 80) {
        const w = (30 + hash(n++) * 20) * grow;
        const r = hash(n++);
        const h = (18 + hash(n++) * 16) * (r < 0.3 ? 1.5 : 1) * Math.min(1.8, grow);
        out.push({
          side,
          out: x,
          w,
          z0: z + 4,
          z1: z + len - 5 * grow,
          h,
          roof: r < 0.42 ? 0 : r < 0.72 ? 1 : 2,
          holed: hash(n++) < 0.22 ? 1 : 0,
          fire: hash(n++) < 0.05 ? 1 : 0,
          tone: Math.floor(hash(n++) * 4),
        });
        // A lane between rows: a little wider every few rows.
        x += w + (row % 3 === 2 ? 26 : 8) * grow;
        row++;
      }
      z += len;
    }
  }
  return out;
}

/** The sim's own horizon and wall (for the check's reference). */
export const BT3D_SIM = { horizon: BT2_HORIZON_Y, wall: BT2_WALL_Y } as const;

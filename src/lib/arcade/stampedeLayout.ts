/**
 * Stampede's camera (display only): one fixed view from behind and above the squad, the mockup's own angle, 12 in 100 further
 * back so the whole width of the road fits a phone at the squad's feet. One unit is 10 px of the sim; x across, y up the
 * road from the squad's middle, z up. The baked road (public/action/stampede/road.webp) was rendered through this camera.
 */
export const ST_CAM_Y = -36.34;
export const ST_CAM_Z = 30.24;
const LEN = Math.hypot(ST_CAM_Y - 13.5, ST_CAM_Z);
const COS = (13.5 - ST_CAM_Y) / LEN;
const SIN = ST_CAM_Z / LEN;
/** The lens, in px of a 390 px wide screen. */
const FOCAL = 682;
/** The road picture's rows and the squad's row on it, for a 390 px wide screen. */
export const ST_ROAD_W = 600;
export const ST_ROAD_H = 900;
/** How far across the camera goes with the squad (share), so both edges stay in sight. */
export const ST_PAN = 0.28;
/** How far up the road things are drawn (units). */
export const ST_FAR = 150;
/** The near edge of what the screen shows (units behind the squad's middle). */
export const ST_NEAR = -17;

export interface StView {
  W: number;
  H: number;
  /** Screen px a 390-wide px. */
  k: number;
  /** The squad's row on the screen, and the row the camera looks straight at. */
  oy: number;
  cy: number;
  /** The camera across (units). */
  pan: number;
}

const up0 = -ST_CAM_Y * SIN - ST_CAM_Z * COS;
const depth0 = -ST_CAM_Y * COS + ST_CAM_Z * SIN;
/** The squad's row under the row the camera looks at (390-wide px). */
export const ST_FOOT = (-up0 * FOCAL) / depth0;

export function stView(W: number, H: number, squadX: number): StView {
  const k = Math.min(W / 390, H / 560);
  const oy = H * 0.665;
  return { W, H, k, oy, cy: oy - ST_FOOT * k, pan: squadX * ST_PAN };
}

/** Where a point stands on the screen, and how many px a unit is there. */
export function stPoint(v: StView, x: number, y: number, z = 0): { x: number; y: number; u: number } {
  const dy = y - ST_CAM_Y;
  const dz = z - ST_CAM_Z;
  const depth = Math.max(4, dy * COS - dz * SIN);
  const u = (FOCAL * v.k) / depth;
  return { x: v.W / 2 + (x - v.pan) * u, y: v.cy - (dy * SIN + dz * COS) * u, u };
}
/** The horizon's row: the ground slides across by the camera's move, the more the further under it. */
export const stHorizon = (v: StView): number => v.cy - (SIN / COS) * FOCAL * v.k;

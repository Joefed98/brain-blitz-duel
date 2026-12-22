/**
 * Turntable's gear plate, the shared half (ringsRev 5, comebacks build 2, 18 Dec 2026; display and input mapping only).
 * Pure arithmetic with no three.js import: the stage, the 2D fallback, the 3D view and the checks all place the plate,
 * the gears, the marks, the tags and the taps from this one layout, so what is drawn is what is tapped.
 *
 * Plate units: a big ring's radius is 1 (the gallery's). The train is laid out as the gallery's (source/games/rings.js
 * buildLayout), turned to the angle that best fills the box (a turned train is the same puzzle), then the plate is grown
 * in its short direction until, through the real camera, it fills the box edge to edge (the gallery's solvePlate).
 *
 * Scene: plate unit (u, v) → scene (cx + u·s, 0, cz + v·s) in CSS px, the 3D engine's ground plane (projection.ts). The
 * 3D view looks down leaned back 26 degrees (the gallery's LEAN); the 2D fallback is the same plate seen straight down
 * (lean 0), drawn 1:1.
 */
import { GEAR_KIND, gearNeighbours, type GearTrain } from "@/lib/duel/ringsGear";
import { cameraMatrices, project, topDownPose, unproject, type CameraMatrices } from "./projection";

/** The gallery's camera: leaned back 26 degrees, a 32 degree field of view. */
export const GEAR_LEAN_DEG = 26;
export const GEAR_FOV = 32;
/** A mark sits this far outside its ring's teeth (plate units). */
export const GEAR_MARK_D = 0.32;
/** Margins round the gears and marks inside the plate (the gallery's 0.55 in all), and the bezel's overhang. */
const PAD = 0.55;
/** The gears' heights above the plate (plate units): the enamel face, the top of the teeth, the hub. */
export const GEAR_FACE_Y = 0.06;
export const GEAR_TOP_Y = 0.3;

export interface GearRingPlace {
  i: number;
  kind: "B" | "P";
  R: number;
  steps: number;
  teeth: number;
  /** Centre in plate units. */
  u: number;
  v: number;
  /** The mark's direction from the centre, radians (plate angle: (cos a, −sin a) in (u, v)). */
  target: number;
  /** The teeth's phase so a child's gap meets its parent's tooth at the contact point (the gallery's). */
  phase: number;
  parent: number;
  nb: number[];
}

export interface GearPlateLayout {
  /** The box (CSS px). */
  width: number;
  height: number;
  lean: number;
  /** px per plate unit, and the plate's centre in the scene (px). */
  s: number;
  cx: number;
  cz: number;
  /** The plate's size in plate units (the bezel's outer edge). */
  pw: number;
  ph: number;
  rings: GearRingPlace[];
  /** The camera the 3D view draws with and the DOM maps taps and tags with. */
  cam: CameraMatrices;
}

function placeTrain(train: GearTrain, rotDeg: number): { rings: GearRingPlace[]; w: number; h: number } {
  const rings: GearRingPlace[] = [];
  const nb = gearNeighbours(train);
  train.rings.forEach(([kind, parent, deg], i) => {
    const g = GEAR_KIND[kind];
    let u = 0;
    let v = 0;
    if (parent >= 0) {
      const p = rings[parent]!;
      const d = p.R + g.R;
      const a = ((deg + rotDeg) * Math.PI) / 180;
      u = p.u + Math.cos(a) * d;
      v = p.v - Math.sin(a) * d;
    }
    rings.push({ i, kind, R: g.R, steps: g.steps, teeth: g.teeth, u, v, target: 0, phase: 0, parent, nb: nb[i]!.slice() });
  });
  // Marks: the free direction furthest from every neighbour, a little toward the screen's bottom (the gallery's rule).
  for (const r of rings) {
    const dirs = r.nb.map((j) => Math.atan2(-(rings[j]!.v - r.v), rings[j]!.u - r.u));
    let best = 0;
    let bestD = -1;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + Math.PI / 8;
      let m = 9;
      for (const d of dirs) m = Math.min(m, Math.abs(((a - d + Math.PI * 3) % (Math.PI * 2)) - Math.PI));
      const score = m + 0.05 * Math.sin(-a);
      if (score > bestD) {
        bestD = score;
        best = a;
      }
    }
    r.target = best;
  }
  // Mesh phases (the gallery's): a child's gap meets its parent's tooth at the contact point.
  for (const r of rings) {
    if (r.parent < 0) continue;
    const p = rings[r.parent]!;
    const th = Math.atan2(-(r.v - p.v), r.u - p.u);
    const pp = (Math.PI * 2) / p.teeth;
    const near = p.phase + Math.round((th - p.phase) / pp) * pp;
    const pc = (Math.PI * 2) / r.teeth;
    r.phase = th + Math.PI + ((th - near) * p.R) / r.R - pc * 0.5;
  }
  // Centre on the gears and their marks.
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  const grow = (u: number, v: number, e: number) => {
    minU = Math.min(minU, u - e);
    maxU = Math.max(maxU, u + e);
    minV = Math.min(minV, v - e);
    maxV = Math.max(maxV, v + e);
  };
  for (const r of rings) {
    grow(r.u, r.v, r.R + 0.08);
    const md = r.R + GEAR_MARK_D;
    grow(r.u + Math.cos(r.target) * md, r.v - Math.sin(r.target) * md, 0.24);
  }
  const cu = (minU + maxU) / 2;
  const cv = (minV + maxV) / 2;
  for (const r of rings) {
    r.u -= cu;
    r.v -= cv;
  }
  return { rings, w: maxU - minU, h: maxV - minV };
}

const TRAIN_CACHE = new Map<string, { rings: GearRingPlace[]; w: number; h: number }>();

/** The train turned to fill a box of this aspect (height / width) best: the gallery's bestLayout, 5 degree steps. */
function bestTrain(train: GearTrain, aspect: number, lean: number): { rings: GearRingPlace[]; w: number; h: number } {
  const key = `${train.rings.map((r) => r.join(":")).join("|")}@${aspect.toFixed(3)}@${lean}`;
  const hit = TRAIN_CACHE.get(key);
  if (hit) return hit;
  const k = Math.cos(((lean * Math.PI) / 180) * 0.9);
  let best: { s: number; L: ReturnType<typeof placeTrain> } | null = null;
  for (let rot = 0; rot < 360; rot += 5) {
    const L = placeTrain(train, rot);
    const s = Math.min(1 / (L.w + 0.4), aspect / ((L.h + 0.4) * k));
    if (!best || s > best.s + 1e-6) best = { s, L };
  }
  TRAIN_CACHE.set(key, best!.L);
  return best!.L;
}

/** The plate's corners (with the bezel and its height) in the scene, for fitting. */
function plateCorners(pw: number, ph: number, s: number, cx: number, cz: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [-0.45, 0.4]) out.push([cx + (sx * (pw + 0.12) * s) / 2, y * s, cz + (sz * (ph + 0.12) * s) / 2]);
  return out;
}

function boxOf(cam: CameraMatrices, pts: readonly [number, number, number][]): { x0: number; x1: number; y0: number; y1: number } {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of pts) {
    const q = project(cam, p);
    x0 = Math.min(x0, q.x);
    x1 = Math.max(x1, q.x);
    y0 = Math.min(y0, q.y);
    y1 = Math.max(y1, q.y);
  }
  return { x0, x1, y0, y1 };
}

/**
 * The plate for a train in a W × H box (CSS px), seen at `lean` degrees: the train turned to fill it, the plate grown
 * in its short direction and scaled until, through the camera, it fills the box edge to edge (2 px clear at the sides,
 * 2 px top and bottom), centred.
 */
export function gearPlateLayout(train: GearTrain, width: number, height: number, lean = GEAR_LEAN_DEG): GearPlateLayout {
  const W = Math.max(120, width);
  const H = Math.max(160, height);
  const L = bestTrain(train, H / W, lean);
  const pose = topDownPose(W, H, { fovY: GEAR_FOV, leanDeg: lean });
  const cam = cameraMatrices(pose, W, H);
  const pw0 = L.w + PAD;
  const ph0 = L.h + PAD;
  let pw = pw0;
  let ph = ph0;
  let s = 1;
  let cx = W / 2;
  let cz = H / 2;
  const maxW = W - 4;
  const maxH = H - 4;
  // Scale to fit (binary search on s), then grow the short side so the plate's screen box takes the box's shape.
  const fitScale = () => {
    let lo = 1;
    let hi = 2000;
    for (let it = 0; it < 40; it++) {
      const mid = (lo + hi) / 2;
      const b = boxOf(cam, plateCorners(pw, ph, mid, cx, cz));
      if (b.x1 - b.x0 > maxW || b.y1 - b.y0 > maxH) hi = mid;
      else lo = mid;
    }
    s = lo;
  };
  for (let it = 0; it < 12; it++) {
    fitScale();
    const b = boxOf(cam, plateCorners(pw, ph, s, cx, cz));
    // Centre the plate's screen box in the box (the lean pushes it off by a little; move it along the plate's depth).
    cz += ((maxH + 4) / 2 - (b.y0 + b.y1) / 2) * 0.9;
    cx += (W / 2 - (b.x0 + b.x1) / 2) * 0.9;
    const k = (b.y1 - b.y0) / (b.x1 - b.x0) / (maxH / maxW);
    if (Math.abs(k - 1) < 0.003) continue;
    if (k < 1) ph /= k;
    else if (ph > ph0) ph = Math.max(ph0, ph / k);
    else pw = Math.max(pw0, pw * k);
  }
  fitScale();
  return { width: W, height: H, lean, s, cx, cz, pw, ph, rings: L.rings, cam };
}

/** A plate point (u, v) at height y (plate units) → box px. */
export function gearToScreen(L: GearPlateLayout, u: number, v: number, y = 0): { x: number; y: number } {
  const q = project(L.cam, [L.cx + u * L.s, y * L.s, L.cz + v * L.s]);
  return { x: q.x, y: q.y };
}

/** The ring a tap at box px (x, y) lands on (the ring's top, its teeth and a little more), or −1. */
export function gearRingAt(L: GearPlateLayout, x: number, y: number): number {
  const hit = unproject(L.cam, x, y, 0.16 * L.s);
  if (!hit) return -1;
  const u = (hit[0] - L.cx) / L.s;
  const v = (hit[2] - L.cz) / L.s;
  let best = -1;
  let bestD = Infinity;
  for (const r of L.rings) {
    const d = Math.hypot(u - r.u, v - r.v) / (r.R + 0.18);
    if (d <= 1 && d < bestD) {
      bestD = d;
      best = r.i;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ the pose: what the plate shows this frame */

export interface GearPlatePose {
  /** Each ring's turn in its own steps (fractional while turning): 0 = its jewel on its mark. */
  pos: number[];
  /** Each ring's jewel on its mark (whole positions only: a ring mid-turn is not lined up). */
  lined: boolean[];
  picked: number;
  /** Rings that turn with the picked ring (dashed halo), and the ones that stay still (dimmed). */
  moves: boolean[];
  still: boolean[];
  /** The meshing points a turn of the picked ring drives (pairs of rings). */
  sparks: [number, number][];
  /** While a turn plays: each ring's way (+1 right, −1 left, 0 still), and which is the turned ring. */
  turning: number[] | null;
  turned: number;
  locked: number;
  /** The finish: lit marks and a brighter plate (win), a dimmed plate with red stray marks (loss). */
  finish: "win" | "loss" | null;
}

/** The pose for positions, a pick and an optional turn in progress (`t` 0..1 eased by the caller). */
export function gearPose(train: GearTrain, pos: readonly number[], opts: { picked: number; turn?: { from: readonly number[]; ring: number; dir: 1 | -1; t: number } | null; finish?: "win" | "loss" | null; showReach?: boolean }): GearPlatePose {
  const nb = gearNeighbours(train);
  const n = train.rings.length;
  const turn = opts.turn ?? null;
  const shown = pos.slice();
  let turning: number[] | null = null;
  if (turn) {
    turning = new Array<number>(n).fill(0);
    turning[turn.ring] = turn.dir;
    for (const j of nb[turn.ring]!) turning[j] = -turn.dir;
    for (let j = 0; j < n; j++) shown[j] = turn.from[j]! + turning[j]! * turn.t;
  }
  const reachOf = turn ? turn.ring : opts.showReach === false ? -1 : opts.picked;
  const moves = new Array<boolean>(n).fill(false);
  const still = new Array<boolean>(n).fill(false);
  const sparks: [number, number][] = [];
  if (reachOf >= 0 && opts.finish == null) {
    for (const j of nb[reachOf]!) {
      moves[j] = true;
      sparks.push([reachOf, j]);
    }
    for (let j = 0; j < n; j++) if (j !== reachOf && !moves[j]) still[j] = true;
  }
  return {
    pos: shown,
    lined: pos.map((p, j) => (!turning || turning[j] === 0) && p === 0),
    picked: opts.finish ? -1 : turn ? turn.ring : opts.picked,
    moves,
    still,
    sparks,
    turning,
    turned: turn ? turn.ring : -1,
    locked: train.locked,
    finish: opts.finish ?? null,
  };
}

/** A ring's angle (radians, plate angle) at a (fractional) position: its mark's direction less the turned steps. */
export function gearAngle(r: GearRingPlace, p: number): number {
  return r.target - (p * Math.PI * 2) / r.steps;
}

/** The rings' inlay colours, in ring order (the gallery's COLOURS; game art, DESIGN.md section 9). */
export const GEAR_JEWEL = [
  "#FF8A2A", // design-lint-ignore: game art (orange inlay)
  "#3D8BFF", // design-lint-ignore: game art (blue inlay)
  "#FF3B5C", // design-lint-ignore: game art (red inlay)
  "#2FD27A", // design-lint-ignore: game art (green inlay)
  "#FFC93A", // design-lint-ignore: game art (yellow inlay)
  "#22D3E6", // design-lint-ignore: game art (teal inlay)
] as const;

/**
 * The build fix for the bare corners (design.md "Signed off"): a marquetry fan in each corner of the plate, as large as
 * the wood there allows (clear of every gear, mark and the stringing), none when it would be under 0.45 units. Plate
 * units; (u, v) is the fan's corner point, inside the stringing.
 */
export function gearCornerFans(L: Pick<GearPlateLayout, "pw" | "ph" | "rings">): { u: number; v: number; r: number; su: number; sv: number }[] {
  const out: { u: number; v: number; r: number; su: number; sv: number }[] = [];
  for (const su of [-1, 1])
    for (const sv of [-1, 1]) {
      const u = su * (L.pw / 2 - 0.62);
      const v = sv * (L.ph / 2 - 0.62);
      let r = 1.9;
      for (const ring of L.rings) {
        r = Math.min(r, Math.hypot(ring.u - u, ring.v - v) - ring.R - 0.2);
        const md = ring.R + GEAR_MARK_D;
        r = Math.min(r, Math.hypot(ring.u + Math.cos(ring.target) * md - u, ring.v - Math.sin(ring.target) * md - v) - 0.32);
      }
      if (r >= 0.45) out.push({ u, v, r, su, sv });
    }
  return out;
}

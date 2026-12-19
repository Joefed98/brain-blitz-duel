/**
 * Outpost's models as plain geometry (display only; three-free): the signed round-4 Blender script's shapes
 * (`src/3d/outpost.py` in #752: the hex plinths with their gold trim, the bipyramid crystals, the Mortar's dome and ember,
 * each upgrade's extra pieces, the core on its dais, the portals), built 1.15 times wider and 1.35 times taller (the
 * towers) and 1.2 times taller (the core), as round 4 asks. Both renderers draw exactly these: the 2D fallback fills the
 * faces through the shared camera (outpostScene.ts `opProject`), the 3D view turns them into meshes. So a crystal stands
 * at the same pixels either way, and the bounds check measures one shape.
 *
 * Ground metres, z up (the sim's units divided by OP_U).
 */
import { OP_CS, OP_CZ, OP_TS, OP_TZ, type Vec3 } from "./outpostScene";

export const OP_TOWER_COL = ["#FFC83A", "#5EE6FF", "#FF7A3D"] as const; // design-lint-ignore: game art (the mockup's TCOL)
export const OP_PLINTH = "#2A2458"; // design-lint-ignore: game art
export const OP_TRIM = "#E8B54A"; // design-lint-ignore: game art
export const OP_CORE = "#C9C2FF"; // design-lint-ignore: game art
export const OP_CORE_WIN = "#FFD978"; // design-lint-ignore: game art
export const OP_CORE_LOSS = "#FF6A82"; // design-lint-ignore: game art
export const OP_DOME = "#3A2E6E"; // design-lint-ignore: game art
export const OP_EMBER = "#FF8A3D"; // design-lint-ignore: game art
export const OP_PORTAL = "#FF5AB0"; // design-lint-ignore: game art
export const OP_PORTAL_IN = "#5A1240"; // design-lint-ignore: game art

/** How a face is lit: a crystal glows in its own colour, stone and trim take the light. */
export type OpMat = "crystal" | "stone" | "trim" | "dome";

export interface OpFace {
  pts: Vec3[];
  col: string;
  mat: OpMat;
  /** 0..1: how much of its own colour it gives off (a crystal whose ring is full glows brighter). */
  glow: number;
}
/** A sphere (the Mortar's dome and embers): centre, radius, its height scale, colour, material. */
export interface OpBall {
  c: Vec3;
  r: number;
  sz: number;
  col: string;
  mat: OpMat;
  glow: number;
}
/** A ring (a torus seen as a band): centre, radius, tube; flat (horizontal) or standing (facing `yaw`). */
export interface OpRing {
  c: Vec3;
  R: number;
  tube: number;
  col: string;
  flat: boolean;
  yaw: number;
  glow: number;
}
export interface OpModel {
  faces: OpFace[];
  balls: OpBall[];
  rings: OpRing[];
}

export const newModel = (): OpModel => ({ faces: [], balls: [], rings: [] });

/** Rotates a point about the x then y axis (a crystal's tilt), round the origin. */
function tilt(p: Vec3, tx: number, ty: number): Vec3 {
  const [x, y, z] = p;
  const y1 = y * Math.cos(tx) - z * Math.sin(tx);
  const z1 = y * Math.sin(tx) + z * Math.cos(tx);
  const x2 = x * Math.cos(ty) + z1 * Math.sin(ty);
  const z2 = -x * Math.sin(ty) + z1 * Math.cos(ty);
  return [x2, y1, z2];
}

/**
 * A bipyramid as Blender's: `sides` round, radius `r` at `waist` of its height (from the base), standing on (x, y, z0),
 * `h` tall; tilted (tx, ty) about its base; scaled (sx across, sz up) about the model's own origin (ox, oy, 0).
 */
export function bipyramid(m: OpModel, x: number, y: number, z0: number, r: number, h: number, col: string, opts: {
  sides?: number; waist?: number; tx?: number; ty?: number; glow?: number; mat?: OpMat; sx?: number; sz?: number; ox?: number; oy?: number; rot?: number;
} = {}): void {
  const n = opts.sides ?? 4;
  const waist = opts.waist ?? 0.5;
  const sx = opts.sx ?? 1;
  const sz = opts.sz ?? 1;
  const ox = opts.ox ?? x;
  const oy = opts.oy ?? y;
  const rot = opts.rot ?? Math.PI / 4;
  const place = (p: Vec3): Vec3 => {
    const t = tilt(p, opts.tx ?? 0, opts.ty ?? 0);
    const wx = x + t[0];
    const wy = y + t[1];
    const wz = z0 + t[2];
    return [ox + (wx - ox) * sx, oy + (wy - oy) * sx, wz * sz];
  };
  const bottom = place([0, 0, 0]);
  const top = place([0, 0, h]);
  const ring: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 2 * Math.PI) / n;
    ring.push(place([r * Math.cos(a), r * Math.sin(a), h * waist]));
  }
  const glow = opts.glow ?? 0.5;
  const mat = opts.mat ?? "crystal";
  for (let i = 0; i < n; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % n]!;
    m.faces.push({ pts: [a, b, top], col, mat, glow });
    m.faces.push({ pts: [b, a, bottom], col, mat, glow: glow * 0.7 });
  }
}

/** A hex prism (a plinth or dais): radius `r`, from z0 up `h`, flat sides as Blender's `rot = pi/6`; a trim band on its top edge. */
export function hexPrism(m: OpModel, x: number, y: number, z0: number, r: number, h: number, col: string, trim: string | null, sx = 1, sz = 1, ox = x, oy = y): void {
  const pt = (a: number, z: number, rr = r): Vec3 => [ox + (x + rr * Math.cos(a) - ox) * sx, oy + (y + rr * Math.sin(a) - oy) * sx, z * sz];
  const as = [0, 1, 2, 3, 4, 5].map((i) => Math.PI / 6 + (i * Math.PI) / 3);
  const top = as.map((a) => pt(a, z0 + h));
  m.faces.push({ pts: top, col, mat: "stone", glow: 0 });
  for (let i = 0; i < 6; i++) {
    const a = as[i]!;
    const b = as[(i + 1) % 6]!;
    m.faces.push({ pts: [pt(a, z0), pt(b, z0), pt(b, z0 + h), pt(a, z0 + h)], col, mat: "stone", glow: 0 });
    if (trim) m.faces.push({ pts: [pt(a, z0 + h - 0.03, r + 0.012), pt(b, z0 + h - 0.03, r + 0.012), pt(b, z0 + h, r + 0.012), pt(a, z0 + h, r + 0.012)], col: trim, mat: "trim", glow: 0.35 });
  }
}

/** A built tower on its socket (the Blender script's `tower`), scaled OP_TS across and OP_TZ up about the socket. */
export function towerModel(m: OpModel, x: number, y: number, kind: number, path: number, ready: boolean): void {
  const S = { sx: OP_TS, sz: OP_TZ, ox: x, oy: y };
  const up = path >= 0;
  const col = OP_TOWER_COL[kind]!;
  const glow = ready ? 0.95 : 0.55;
  const h0 = 0.1;
  hexPrism(m, x, y, h0, 0.4, 0.2, OP_PLINTH, OP_TRIM, S.sx, S.sz);
  let top = h0 + 0.2;
  if (up) {
    hexPrism(m, x, y, top, 0.3, 0.16, OP_PLINTH, OP_TRIM, S.sx, S.sz);
    top += 0.16;
  }
  if (kind === 0) {
    const lance = up && path === 1;
    const hgt = lance ? 1.85 : 1.5;
    bipyramid(m, x, y, top, 0.24, hgt, col, { sides: 4, waist: 0.55, glow, ...S });
    if (lance) m.rings.push({ c: [x, y, (top + hgt * 0.62) * OP_TZ], R: 0.28 * OP_TS, tube: 0.025 * OP_TS, col: OP_TRIM, flat: true, yaw: 0, glow: 0.5 });
    if (up && path === 0) {
      for (let j = 0; j < 3; j++) {
        const a = j * 2.094 + 0.4;
        bipyramid(m, x + 0.36 * Math.cos(a), y + 0.36 * Math.sin(a), top + 0.45, 0.07, 0.45, col, { sides: 4, glow, ...S });
      }
    }
  } else if (kind === 1) {
    bipyramid(m, x, y, top, 0.2, 1.4, col, { sides: 6, glow, ...S, rot: 0 });
    bipyramid(m, x - 0.19, y + 0.02, top, 0.12, 0.85, col, { sides: 5, ty: -0.45, glow, ...S, rot: 0 });
    bipyramid(m, x + 0.19, y - 0.02, top, 0.13, 0.95, col, { sides: 5, ty: 0.42, glow, ...S, rot: 0 });
    if (up && path === 0) {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        bipyramid(m, x + 0.36 * Math.cos(a), y + 0.36 * Math.sin(a), top - 0.16, 0.06, 0.4, col, { sides: 5, tx: -0.4 * Math.sin(a), ty: 0.4 * Math.cos(a), glow, ...S, rot: 0 });
      }
    }
    if (up && path === 1) {
      for (let j = 0; j < 3; j++) {
        const a = j * 2.094;
        bipyramid(m, x + 0.12 * Math.cos(a), y + 0.12 * Math.sin(a), top + 0.55, 0.06, 0.55, col, { sides: 4, tx: -0.9 * Math.sin(a), ty: 0.9 * Math.cos(a), glow, ...S });
      }
    }
  } else {
    m.balls.push({ c: [x, y, top * OP_TZ], r: 0.34 * OP_TS, sz: (0.8 * OP_TZ) / OP_TS, col: OP_DOME, mat: "dome", glow: 0 });
    const embers: [number, number][] = up && path === 0 ? [[-0.13, -0.05], [0.13, -0.05], [0, 0.12]] : [[0, 0]];
    const er = up && path === 0 ? 0.11 : 0.16;
    for (const [ex, ey] of embers) m.balls.push({ c: [x + ex * OP_TS, y + ey * OP_TS, (top + 0.4) * OP_TZ], r: er * OP_TS, sz: 1, col: OP_EMBER, mat: "crystal", glow: ready ? 1 : 0.7 });
  }
}

/** The tower's crystal tip (metres): where the Bolt's shot leaves and the call-out points. */
export function towerTip(x: number, y: number, kind: number, path: number): Vec3 {
  const top = 0.3 + (path >= 0 ? 0.16 : 0);
  const h = kind === 0 ? (path === 1 ? 1.85 : 1.5) : kind === 1 ? 1.4 : 0.56;
  return [x, y, (top + h) * OP_TZ];
}

/** The core on its dais (the Blender script's `core`): whole, gold (held) or snapped (fallen). */
export function coreModel(m: OpModel, x: number, y: number, fin: "" | "win" | "loss"): void {
  const dead = fin === "loss";
  const col = fin === "win" ? OP_CORE_WIN : dead ? OP_CORE_LOSS : OP_CORE;
  const glow = fin === "win" ? 1 : dead ? 0.8 : 0.7;
  hexPrism(m, x, y, 0, 1.05, 0.22, OP_PLINTH, dead ? OP_CORE_LOSS : OP_TRIM);
  hexPrism(m, x, y, 0.22, 0.75, 0.16, OP_PLINTH, OP_TRIM);
  const S = { sx: OP_CS, sz: OP_CZ, ox: x, oy: y };
  if (!dead) bipyramid(m, x, y, 0.38, 0.42, 2.4, col, { sides: 6, waist: 0.5, glow, ...S, rot: 0 });
  else {
    bipyramid(m, x, y, 0.38, 0.42, 1.1, col, { sides: 6, waist: 1.0, glow, ...S, rot: 0 });
    bipyramid(m, x + 0.55, y - 0.3, 0.55, 0.34, 1.5, col, { sides: 6, tx: 0.3, ty: 1.45, glow, ...S, rot: 0 });
  }
  const shards: [number, number, number, number][] = [[-0.5, 0.1, 1.2, 0.35], [0.5, 0.15, 1.35, -0.32], [-0.2, -0.45, 0.9, 0.25], [0.3, -0.45, 0.8, -0.3]];
  for (const [ox, oy, hh, tl] of shards) bipyramid(m, x + ox, y + oy, 0.3, 0.17, hh * (dead ? 0.6 : 1), col, { sides: 5, tx: tl * 0.6, ty: tl, glow, ...S, rot: 0 });
  if (fin === "win") {
    for (const [rz, rr] of [[1.0, 1.25], [1.9, 0.95], [2.7, 0.7]] as const) m.rings.push({ c: [x, y, rz * OP_CZ], R: rr, tube: 0.03, col: OP_CORE_WIN, flat: true, yaw: 0, glow: 1 });
  }
}

/** The core crystal's tip (metres): the hearts float above it. */
export function coreTip(x: number, y: number): Vec3 {
  return [x, y, (0.38 + 2.4) * OP_CZ];
}

/** A portal at a gate: a low plinth and a standing pink ring facing the camera (`yaw` about z). */
export function portalModel(m: OpModel, x: number, y: number, yaw: number): void {
  hexPrism(m, x, y, 0, 0.5, 0.12, OP_PLINTH, null);
  m.rings.push({ c: [x, y, 0.82], R: 0.58, tube: 0.08, col: OP_PORTAL, flat: false, yaw, glow: 1 });
}

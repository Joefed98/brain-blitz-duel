/**
 * The chase camera's maths (Dec 2026; Downhill and Slipstream, docs/arcade-standard/downhill.md, slipstream.md):
 * display only, never imported by a sim or the server replay. One true 3D pinhole camera (position, a look-at point,
 * a roll), the projection of a world point onto the world's canvas, and polygon clipping at the near plane, so the
 * renderers draw the course in perspective and the skill-band bots can ask exactly what the camera shows
 * (`chaseOnScreen`). It follows Apex's chase view (racing.renderer.ts: focal length, camera height and distance
 * behind, a horizon row) with a real look-at and roll instead of pseudo-3D curve offsets, because both new courses
 * are real shapes (a slope with gates, a banked oval).
 *
 * Units: metres in the world (x across, y up, z along), world px on the canvas. Floats are fine: nothing here feeds a
 * sim; the same file is identical on both games' branches.
 */

export interface V3 {
  x: number;
  y: number;
  z: number;
}

export interface ChaseCam {
  /** The camera's place and its unit axes: right, up, forward. */
  pos: V3;
  r: V3;
  u: V3;
  f: V3;
  /** Focal length (world px at 1 m depth), the image centre on the canvas, and the near plane (m). */
  focal: number;
  cx: number;
  cy: number;
  near: number;
  /** The roll's sine and cosine (a turn of the picture round its centre). */
  rs: number;
  rc: number;
}

export interface Projected {
  x: number;
  y: number;
  /** Depth in front of the camera (m) and world px per metre at that depth. */
  z: number;
  k: number;
}

const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const norm = (a: V3): V3 => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};

/** A camera at `pos` looking at `at`, the picture turned by `roll` radians (positive turns it clockwise). */
export function chaseCam(pos: V3, at: V3, roll: number, focal: number, cx: number, cy: number, near = 0.3): ChaseCam {
  const f = norm(sub(at, pos));
  // Right = up × forward (x to the right when z runs away and y is up).
  const r = norm(cross({ x: 0, y: 1, z: 0 }, f));
  const u = cross(f, r);
  return { pos, r, u, f, focal, cx, cy, near, rs: Math.sin(roll), rc: Math.cos(roll) };
}

/** Camera-space coordinates (right, up, depth) of a world point. */
export function camSpace(c: ChaseCam, p: V3): V3 {
  const d = sub(p, c.pos);
  return { x: dot(d, c.r), y: dot(d, c.u), z: dot(d, c.f) };
}

/** A camera-space point on the canvas (no depth test: call with z > 0). */
export function screenOf(c: ChaseCam, q: V3): Projected {
  const k = c.focal / q.z;
  const sx = q.x * k;
  const sy = -q.y * k;
  return { x: c.cx + sx * c.rc - sy * c.rs, y: c.cy + sx * c.rs + sy * c.rc, z: q.z, k };
}

/** A world point on the canvas, or null behind the near plane. */
export function project(c: ChaseCam, p: V3): Projected | null {
  const q = camSpace(c, p);
  return q.z < c.near ? null : screenOf(c, q);
}

/**
 * A world polygon clipped to the near plane and projected (Sutherland–Hodgman against z = near): its canvas points
 * and its mean depth (for drawing far to near), or null when it is wholly behind.
 */
export function projectPoly(c: ChaseCam, pts: readonly V3[]): { pts: Projected[]; z: number } | null {
  const q = pts.map((p) => camSpace(c, p));
  const out: V3[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!;
    const b = q[(i + 1) % q.length]!;
    const ain = a.z >= c.near;
    const bin = b.z >= c.near;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (c.near - a.z) / (b.z - a.z);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: c.near });
    }
  }
  if (out.length < 3) return null;
  let z = 0;
  for (const p of out) z += p.z;
  return { pts: out.map((p) => screenOf(c, p)), z: z / out.length };
}

/** Whether a world point shows inside the canvas rectangle [x0, x1] × [y0, y1] and no farther than `far` (m). */
export function chaseOnScreen(c: ChaseCam, p: V3, x0: number, y0: number, x1: number, y1: number, far = Infinity): boolean {
  const s = project(c, p);
  return s !== null && s.z <= far && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1;
}

/** A projected polygon as a canvas path (appended to `path`, or a new one). */
export function polyPath(pts: readonly Projected[], path: Path2D | CanvasRenderingContext2D): void {
  path.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i]!.x, pts[i]!.y);
  path.closePath();
}

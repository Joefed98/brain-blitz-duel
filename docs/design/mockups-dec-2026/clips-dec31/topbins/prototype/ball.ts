/**
 * The ball, in metres and seconds: gravity, air drag, side spin (the bend), a bounce, a skid that turns into a roll, and grass
 * that slows it. Nobody steers it after it is struck: `fly` is the whole of its life from the boot on.
 */
export const DT = 1 / 60;
export const R = 0.11;
export interface Pt { x: number; y: number; z: number; v: number }
export interface Vel { x: number; y: number; z: number }
const G = 9.81, DRAG = 0.0133, BEND = 0.34, GRASS = 0.85, SKID = 3.2, BOUNCE = 0.56;

/** From (x, y, z) at `v`, spinning `spin` (−1 … 1, + bends to the striker's right as he looks along it), one point a tick. */
export function fly(x: number, y: number, z: number, v: Vel, spin: number, n = 230, stop?: (p: Pt) => boolean): Pt[] {
  let { x: vx, y: vy, z: vz } = v, s = spin, skid = Math.hypot(vx, vz) * 0.24;
  const out: Pt[] = [{ x, y, z, v: Math.hypot(vx, vy, vz) }];
  for (let i = 0; i < n; i++) {
    const h = Math.hypot(vx, vz), sp = Math.hypot(h, vy);
    const down = y <= R + 0.005 && Math.abs(vy) < 0.7;
    let a = DRAG * sp;
    if (down) {
      const fr = GRASS + (skid > 0 ? SKID : 0);
      skid -= fr * DT;
      a += h > 0.01 ? fr / h : 0;
    }
    const k = Math.max(0, 1 - a * DT);
    // To the right of the way it is going: (−vz, vx) with x right and z toward us.
    const b = BEND * s * DT, nx = -vz, nz = vx;
    vx = vx * k + nx * b; vz = vz * k + nz * b;
    s *= down ? 0.991 : 0.9965;
    if (down) { vy = 0; y = R; } else { vy = vy * k - G * DT; }
    x += vx * DT; z += vz * DT; y += vy * DT;
    if (!down && y < R) {
      y = R; vy = -vy * BOUNCE; vx *= 0.78; vz *= 0.78;
      if (vy < 0.8) { vy = 0; skid = 0; }
    }
    const p = { x, y, z, v: Math.hypot(vx, vy, vz) };
    out.push(p);
    if (stop?.(p) || (down && Math.hypot(vx, vz) < 0.25)) break;
  }
  return out;
}

/** What a player asked for: where the line ends, its bow (m at half way, + right of the way it goes), and how briskly (0 … 1). */
export interface Kick { type: "pass" | "lob" | "shot"; x: number; y: number; z: number; bow: number; power: number; head?: boolean }
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const passPace = (p: number): number => 6.5 + 15 * clamp(p, 0, 1);
export const shotPace = (p: number): number => 20 + 9 * clamp(p, 0, 1);

/** The strike that sends the ball through the end of the line, and the whole flight that follows. */
export function strike(x: number, y: number, z: number, k: Kick): Pt[] {
  const d = Math.hypot(k.x - x, k.z - z) || 1;
  const pace = k.type === "shot" ? (k.head ? 11 + 6 * k.power : shotPace(k.power)) : passPace(k.power);
  const lob = k.type === "lob", shot = k.type === "shot";
  // A lifted ball: drawn slowly it floats, drawn briskly it is whipped.
  let up = lob ? (46 - 26 * k.power) * (Math.PI / 180) : 0;
  let v0 = lob ? Math.sqrt((9.81 * d) / Math.max(0.3, Math.sin(2 * up))) * 1.05 : pace;
  let vy = lob ? 0 : shot ? ((k.y - y) * v0) / d + (9.81 * d) / (2 * v0) : 0;
  const T = d / Math.max(4, v0 * (lob ? Math.cos(up) : 0.88));
  let spin = clamp((-8 * k.bow) / (T * T) / (BEND * v0 * (lob ? Math.cos(up) : 0.88)), -1, 1);
  if (Math.abs(k.bow) < 0.12) spin = 0;
  const base = Math.atan2(k.x - x, k.z - z);
  let turn = 0, path: Pt[] = [];
  for (let i = 0; i < 16; i++) {
    const a = base + turn, h = lob ? v0 * Math.cos(up) : v0, u = lob ? v0 * Math.sin(up) : vy;
    const v = shot ? (() => { const q = Math.hypot(h, u), f = v0 / q; return { x: Math.sin(a) * h * f, y: u * f, z: Math.cos(a) * h * f }; })() : { x: Math.sin(a) * h, y: u, z: Math.cos(a) * h };
    path = fly(x, y, z, v, spin, 230);
    // Where it is level with the end of the line.
    let j = path.findIndex((p) => Math.hypot(p.x - x, p.z - z) >= d);
    if (j < 0) j = path.length - 1;
    const p = path[j]!;
    const miss = Math.atan2(k.x - x, k.z - z) - Math.atan2(p.x - x, p.z - z);
    turn += Math.atan2(Math.sin(miss), Math.cos(miss));
    let ey = 0;
    if (shot) { ey = k.y - p.y; vy += (ey * v0) / d * 0.9; }
    if (lob) {
      // It comes down through the end of the line.
      const down = path.findIndex((q, n) => n > 3 && q.y <= k.y && q.y < path[n - 1]!.y);
      const got = down > 0 ? Math.hypot(path[down]!.x - x, path[down]!.z - z) : d * 1.3;
      ey = got - d;
      v0 *= clamp(Math.sqrt(d / Math.max(1, got)), 0.8, 1.25);
    }
    if (Math.abs(miss) * d < 0.02 && Math.abs(ey) < 0.05) break;
  }
  return path;
}

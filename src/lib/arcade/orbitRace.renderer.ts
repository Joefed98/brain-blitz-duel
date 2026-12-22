/**
 * What the race to the sun (orbitRev 20, orbitRace.ts) draws that the older stamps don't: the charge, shown by the exhaust
 * and by the trail along the orbit, which grows round it and turns from cyan to gold as it fills. Observes the sim only.
 */
import { orbitPos } from "./orbit";
import { OR, type OrbitRaceState } from "./orbitRace";

const FP = 256;
const EMPTY = [34, 228, 255] as const;
const FULL = [255, 201, 77] as const;

/** The charge showing, 0 to 1: building in orbit, the launch's own in flight. */
export function racePower(s: OrbitRaceState): number {
  return Math.max(0, Math.min(1, (s.flying > 0 ? s.race.launched : s.race.charge) / OR.full));
}
/** The charge's colour as red, green and blue (0 to 255). */
export function racePowerRgb(power: number): [number, number, number] {
  return EMPTY.map((v, i) => Math.round(v + (FULL[i]! - v) * power)) as [number, number, number];
}
/** The trail along the orbit behind the rocket, newest first (world px): a full lap of it at a full charge. */
export function raceTrail(s: OrbitRaceState, points = 48): { x: number; y: number }[] {
  if (s.flying > 0 || (s.warp ?? 0) > 0 || (s.hold ?? 0) > 0) return [];
  const here = s.race.here;
  const span = Math.trunc(62000 * racePower(s));
  const n = Math.ceil((points * span) / 62000);
  const out = [];
  for (let k = 0; k <= n; k++) {
    const at = orbitPos(here, (s.angle - here.dir * Math.trunc((span * k) / Math.max(1, n))) & 65535);
    out.push({ x: at.x / FP, y: at.y / FP });
  }
  return out;
}

/** The trail on the 2D view. */
export function drawRaceTrail(ctx: CanvasRenderingContext2D, s: OrbitRaceState, cam: { x: number; y: number }): void {
  const pts = raceTrail(s);
  if (pts.length < 2) return;
  const [r, g, b] = racePowerRgb(racePower(s));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  for (let k = 1; k < pts.length; k++) {
    ctx.strokeStyle = `rgba(${r},${g},${b},${(0.95 * (1 - (0.75 * k) / pts.length)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(pts[k - 1]!.x - cam.x, pts[k - 1]!.y - cam.y);
    ctx.lineTo(pts[k]!.x - cam.x, pts[k]!.y - cam.y);
    ctx.stroke();
  }
  ctx.restore();
}

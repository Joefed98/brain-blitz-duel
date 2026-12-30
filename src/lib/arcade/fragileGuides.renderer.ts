/** Hand and trajectory feedback for Fragile. The simulation doesn't read any of this. */
import {
  FR_FLOOR_Y,
  FR_FP,
  FR_POP,
  FR_RACK_REACH,
  FR_RACK_X,
  FR_RACK_Y,
  FR_REACH,
  FR_W,
  FRAGILE_LEVELS,
  type FragileFlyer,
  type FragileState,
} from "./fragile";

/**
 * The first spike contact on this course. Advance the same fixed-point
 * gravity and damped wall bounce as the sim. A later flick or collision
 * changes the projection on the very next draw. Only falling glass calls
 * this, within 360 px of the floor (at most 82 ticks, no allocations).
 */
export function fragileLanding(s: FragileState, e: FragileFlyer): number {
  const globe = s.rack[e.id]!;
  const lv = FRAGILE_LEVELS[s.level];
  const g = globe.heavy ? lv.heavyG : lv.g;
  const r = globe.r * FR_FP;
  const end = FR_FLOOR_Y * FR_FP - r;
  let { x, y, vx, vy } = e;
  while (y < end) {
    vy += g;
    x += vx;
    y += vy;
    if (x < r) {
      x = r;
      vx = Math.trunc((Math.abs(vx) * 4) / 5);
    } else if (x > FR_W * FR_FP - r) {
      x = FR_W * FR_FP - r;
      vx = -Math.trunc((Math.abs(vx) * 4) / 5);
    }
  }
  return x / FR_FP;
}

type Context = CanvasRenderingContext2D;
function ink(ctx: Context, inner: string) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#082e52";
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = inner;
  ctx.stroke();
}

// Four open corners leave the rim, the crack and the gold timer clear.
function brackets(ctx: Context, x: number, y: number, r: number, inner: string) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * Math.PI) / 2;
    ctx.moveTo(x + r * Math.cos(a - 0.38), y + r * Math.sin(a - 0.38));
    ctx.arc(x, y, r, a - 0.38, a + 0.38);
  }
  ink(ctx, inner);
}

export function drawFragileGuides(ctx: Context, s: FragileState) {
  const px = s.path[0] ?? -100;
  const py = s.path[1] ?? -100;
  ctx.save();
  if (s.next < s.rack.length && !s.load) {
    const globe = s.rack[s.next]!;
    const touched = s.down && (px - FR_RACK_X) ** 2 + (py - FR_RACK_Y) ** 2 < FR_RACK_REACH ** 2;
    // Show the stand's own sideways push, before the player adds theirs.
    const empty = !s.up.length;
    const dx = (globe.tip / FR_FP) * (empty ? 9 : 6);
    const top = FR_RACK_Y - globe.r - (empty ? 55 : 32);
    if (touched) brackets(ctx, FR_RACK_X, FR_RACK_Y, globe.r + 7, "#ffffff");
    ctx.beginPath();
    ctx.moveTo(FR_RACK_X, FR_RACK_Y - globe.r - 9);
    ctx.lineTo(FR_RACK_X + dx, top);
    ctx.moveTo(FR_RACK_X + dx - 9 - dx * 0.2, top + 9 - dx * 0.2);
    ctx.lineTo(FR_RACK_X + dx, top);
    ctx.lineTo(FR_RACK_X + dx + 9 - dx * 0.2, top + 9 + dx * 0.2);
    ink(ctx, touched ? "#ffe37a" : "#ffffff");
  }
  for (const e of s.up) {
    const x = e.x / FR_FP;
    const y = e.y / FR_FP;
    const r = s.rack[e.id]!.r;
    const dy = y - py;
    const under = Math.max(0, Math.min(24, dy));
    const ready = s.down && e.cd <= 1 && (x - px) ** 2 + (dy - under) ** 2 < (r + FR_REACH) ** 2;
    let caught = false;
    // The actual contact, including every globe on a double save. Follow its
    // identity for 400 ms through crossings instead of pulsing the old spot.
    for (let i = s.pops.length - 1; i >= 0; i--) {
      const p = s.pops[i]!;
      if (s.tick - p.t >= 24) break;
      if (p.z === e.id && (p.k === FR_POP.launch || p.k === FR_POP.flick)) {
        caught = true;
        break;
      }
    }
    if (ready || caught) brackets(ctx, x, y, r + 9, ready ? "#ffffff" : "#a5ffda");
  }
  ctx.restore();
}

export function fragileCursor(ctx: Context, x: number, y: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ink(ctx, "#ffffff");
  ctx.restore();
}

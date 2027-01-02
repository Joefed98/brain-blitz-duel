/**
 * Swallow the Sun's scripted players (tool code: floats allowed; the sim only ever sees whole stick px).
 * `Hunter` is the one set of knobs; the oracle searches over it, the skill table names three of them.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { DUST, FLARE_HALF, FLARE_LEN, flareAngle, SUN, SWALLOW_FEEL, SWALLOW_LEVELS, SWALLOW_WORLDS, swallowAt, swallowClampStick, swallowRevOf, type SwallowState } from "../src/lib/arcade/swallow";
import { gauss, rndOf, type Rnd } from "./flail-bots";
export { rndOf, type Rnd };

export interface Hunter {
  /** Ticks between looks; the share of looks that miss the danger; aim noise (radians). */
  look: number;
  blind: number;
  noise: number;
  /** Skims worlds up to this many times its own size (0: never). */
  skim: number;
  /** Where in the band it rides (0 touching … 1 the edge), and which way round. */
  ride: number;
  dir: 1 | -1;
  /** How it weighs a world against dust, and distance. */
  world: number;
  far: number;
  /** Room it keeps from what is bigger, in its own radii. */
  room: number;
  /** Goes for the sun from this tick (the rest first). */
  sunFrom: number;
  /** The search's own: this world and no other, while it is there. */
  only?: number;
}
export const HUNTERS: Readonly<Record<"careless" | "good" | "great", Hunter>> = {
  careless: { look: 26, blind: 0.5, noise: 0.5, skim: 0, ride: 0.6, dir: 1, world: 0.1, far: 14, room: 0.8, sunFrom: 0 },
  good: { look: 12, blind: 0.05, noise: 0.2, skim: 1.5, ride: 0.65, dir: 1, world: 0.4, far: 14, room: 1, sunFrom: 2600 },
  great: { look: 5, blind: 0, noise: 0.06, skim: 1.9, ride: 0.5, dir: 1, world: 1, far: 14, room: 0.8, sunFrom: 2100 },
};
export interface Mind {
  id: number;
  ax: number;
  ay: number;
  seen: number;
}
export const mindOf = (): Mind => ({ id: -1, ax: 0, ay: 0, seen: -99 });

export function hunt(s: SwallowState, m: Mind, p: Hunter, r: Rnd): ArcadeInputEvent | null {
  if (s.tick - m.seen < p.look && m.seen >= 0) return null;
  m.seen = s.tick;
  const lv = SWALLOW_LEVELS[s.plan.level];
  const stick = SWALLOW_FEEL[swallowRevOf(s.rev)].stick;
  const hx = s.x / 256;
  const hy = s.y / 256;
  const hr = s.r / 256;
  const zoom = s.zoom / 4096;
  const view = 260 / zoom;
  const bodies: { i: number; x: number; y: number; r: number; k: number; got: boolean }[] = [];
  for (let i = 0; i < s.size.length; i++) {
    if (!s.size[i]) continue;
    const b = s.plan.bodies[i]!;
    if (b.kind !== SUN && Math.hypot(b.hx / 256 - hx, b.hy / 256 - hy) > view * 2.6 + b.or / 256) continue;
    const a = swallowAt(s, i);
    bodies.push({ i, x: a.x / 256, y: a.y / 256, r: Math.sqrt(s.size[i]!) / 256, k: b.kind, got: (s.mark[i]! & 1) === 1 });
  }
  let tg: (typeof bodies)[number] | null = null;
  let bv = -1;
  for (const b of bodies) {
    const d = Math.max(1, Math.hypot(b.x - hx, b.y - hy) - hr - b.r);
    let v: number;
    if (b.k === SUN && s.tick < p.sunFrom && (s.eaten < SWALLOW_WORLDS || p.sunFrom > 9000)) continue;
    if (b.r < hr * 0.999 || b.got) v = (b.r * b.r * 0.62 + 8 + (b.k === SUN ? 9e5 : b.k !== DUST ? hr * hr * p.world + 60 * p.world : 0)) / (d + p.far / zoom);
    else if (p.skim && b.r < hr * p.skim * (b.k === SUN ? 1.25 : 1)) v = (b.r * b.r * 0.8 + hr * hr * p.world) / (d + 60 / zoom);
    else continue;
    if (d > view * 1.4) v *= 0.15;
    if (b.i === m.id) v *= 1.5;
    if (b.i === p.only) v = 1e12;
    if (v > bv) {
      bv = v;
      tg = b;
    }
  }
  m.id = tg ? tg.i : -1;
  let ax = -hx;
  let ay = -hy;
  if (tg) {
    const dx = tg.x - hx;
    const dy = tg.y - hy;
    const d = Math.hypot(dx, dy) || 1;
    ax = dx / d;
    ay = dy / d;
    if (!tg.got && tg.r >= hr * 0.999) {
      const gap = d - hr - tg.r;
      const w = ((hr * lv.band) / 1000 + 3) * p.ride;
      const t = Math.max(-1, Math.min(1, (gap - w) / (hr * 0.45)));
      // Round the way it is already going, or its own way from a standstill.
      const swing = s.vx * -ay + s.vy * ax;
      const round = Math.abs(swing) > 60 ? Math.sign(swing) : p.dir;
      const rx = ax;
      const ry = ay;
      ax = rx * t - ry * round;
      ay = ry * t + rx * round;
    }
  } else {
    // Nothing worth it in sight: on along the spiral to the nearest world left.
    let near = Infinity;
    for (let i = 0; i < s.size.length; i++) {
      const b = s.plan.bodies[i]!;
      if (!s.size[i] || b.kind === DUST || (b.kind === SUN && s.eaten < SWALLOW_WORLDS) || b.r > s.r * 2.6) continue;
      const d = Math.hypot(b.hx - s.x, b.hy - s.y) - b.r;
      if (d < near) {
        near = d;
        ax = b.hx / 256 - hx;
        ay = b.hy / 256 - hy;
      }
    }
    const d = Math.hypot(ax, ay) || 1;
    ax /= d;
    ay /= d;
  }
  if (r() >= p.blind) {
    for (const b of bodies) {
      if (b.r < hr * 0.999 || b.got || b === tg) continue;
      const dx = hx - b.x;
      const dy = hy - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const gap = d - hr - b.r;
      const w = hr * p.room + 6;
      if (gap < w) {
        const k = (1 - gap / w) * 1.9;
        const side = Math.sign(ax * -dy + ay * dx) || 1;
        ax += (dx / d) * k - (dy / d) * k * 0.5 * side;
        ay += (dy / d) * k + (dx / d) * k * 0.5 * side;
      }
    }
    if (lv.flares && Math.hypot(hx, hy) < 168 + FLARE_LEN + hr + 60) {
      const a0 = (flareAngle(s.plan, s.tick + 26) / 65536) * Math.PI * 2;
      for (let f = 0; f < 2; f++) {
        const cx = Math.cos(a0 + f * Math.PI);
        const cy = Math.sin(a0 + f * Math.PI);
        const along = hx * cx + hy * cy;
        const off = hy * cx - hx * cy;
        const w = hr + FLARE_HALF + 46;
        if (along > 0 && Math.abs(off) < w) {
          const k = (1 - Math.abs(off) / w) * 3 * (off < 0 ? -1 : 1);
          ax += -cy * k;
          ay += cx * k;
        }
      }
    }
  }
  const a = Math.atan2(ay, ax) + gauss(r) * p.noise;
  const g = Math.max(0.35, Math.min(1, Math.hypot(ax, ay))) * stick;
  const st = swallowClampStick(Math.round(Math.cos(a) * g), Math.round(Math.sin(a) * g), stick);
  if (st.x === m.ax && st.y === m.ay) return null;
  m.ax = st.x;
  m.ay = st.y;
  return { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: st.x, b: st.y, c: 0, d: 0 };
}

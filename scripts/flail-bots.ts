/**
 * Flail's scripted players (tool code: floats allowed, the sim never sees anything but whole-px targets).
 *
 * Every player works the same way a thumb does: it carries a small circle round the arena and leads the ball round it,
 * so the ball winds up; what differs is how well it leads, how fast it sees, how it moves the circle and what it goes for.
 * `Pilot` is the one set of knobs; the oracle searches over it, the skill table names three of them.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { ARMOUR, BOSS, CHARGER, CHARGE, FLAIL_LEVELS, FLAIL_R, GUARD, MINE, flailClampTarget, TWIN, type FlailEnemy, type FlailState } from "../src/lib/arcade/flail";

export interface Pilot {
  /** The circle's radius (px) and how far ahead of the ball the ship leads (radians). */
  c: number;
  lead: number;
  /** How fast the circle's centre moves (px a tick), and how close it wants to be to its target. */
  go: number;
  want: number;
  /** How far enemies are kept from the ship, and how hard. */
  keep: number;
  push: number;
  /** Which way round. */
  dir: 1 | -1;
  /** What it goes for: the weight of a crowd against the nearest one, and patience before the first ship. */
  crowd: number;
  /** Ticks between looks and how late it sees. */
  look: number;
  /** Aim noise, radians. */
  noise: number;
  /** Goes after mines with ships near. */
  mines: number;
  /** Swings back the other way once this share of the ball's turns is used (over 1: only once it has gone cold). */
  turn: number;
  /** How fast it flies round to a plate's back, as a share of `go` (0.55 when absent). */
  slide?: number;
  /** Sends the target only every so many ticks (the search's: a shorter log). */
  every?: number;
}

export const SKILLS: Readonly<Record<"careless" | "good" | "great", Pilot>> = {
  careless: { c: 12, lead: 0.8, go: 2.2, want: 70, keep: 60, push: 1, dir: 1, crowd: 0, look: 30, noise: 0.75, mines: 0, turn: 1.25 },
  good: { c: 38, lead: 1.4, go: 4.2, want: 88, keep: 92, push: 2, dir: 1, crowd: 0.9, look: 20, noise: 0.4, mines: 0, turn: 0.95, slide: 0.8 },
  // The best steady style found over a few hundred: 200 ms between looks, a shaky aim, nothing planned.
  great: { c: 42.36, lead: 1.49, go: 4.83, want: 85.14, keep: 98.25, push: 2.2, dir: 1, crowd: 1.3, look: 12, noise: 0.15, mines: 0.6, turn: 0.88, slide: 1.09 },
};

export type Rnd = () => number;
export function rndOf(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const gauss = (r: Rnd) => r() + r() + r() + r() - 2;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** A player's memory between ticks: plain numbers, so a search can copy it with the state. */
export interface Mind {
  cx: number;
  cy: number;
  target: number;
  seen: number;
  lastX: number;
  lastY: number;
  /** Which way round it is swinging now (0: the pilot's own way), and since when it has been cold. */
  way: number;
  chill: number;
}
export const mindOf = (s: FlailState): Mind => ({ cx: s.sx / 256, cy: s.sy / 256, target: 0, seen: -99, lastX: s.tx, lastY: s.ty, way: 0, chill: 0 });

/** One tick of play: the target the thumb sends, or null when it hasn't moved a whole pixel. */
export function fly(s: FlailState, m: Mind, p: Pilot, r: Rnd): ArcadeInputEvent | null {
  const sx = s.sx / 256;
  const sy = s.sy / 256;
  const lv = FLAIL_LEVELS[s.plan.level];
  const at = (e: FlailEnemy) => [e.x / 256, e.y / 256] as const;
  if (s.tick - m.seen >= p.look || !s.enemies.some((e) => e.id === m.target)) {
    m.seen = s.tick;
    let best = Infinity;
    m.target = 0;
    for (const e of s.enemies) {
      if (e.down) continue;
      const [ex, ey] = at(e);
      let d = Math.hypot(ex - m.cx, ey - m.cy);
      let near = 0;
      for (const q of s.enemies) if (q !== e && q.kind !== MINE && Math.hypot(q.x / 256 - ex, q.y / 256 - ey) < 80) near++;
      if (e.kind === MINE) {
        if (!p.mines || near < 2) continue;
        d -= p.mines * 60 * near;
      } else d -= p.crowd * 28 * near;
      if (e.kind === ARMOUR) d += 25;
      if (e.kind === BOSS) d += s.enemies.length > 2 ? 90 : 0;
      if (e.kind === CHARGER && e.clock % CHARGE.cycle >= CHARGE.lock) d += 60;
      if (ex < 12 || ex > 378 || ey < 24 || ey > 712) d += 120;
      if (d < best) {
        best = d;
        m.target = e.id;
      }
    }
  }
  let mx = 0;
  let my = 0;
  const t = s.enemies.find((e) => e.id === m.target);
  if (t) {
    const [ex, ey] = at(t);
    const dx = ex - m.cx;
    const dy = ey - m.cy;
    const d = Math.hypot(dx, dy) || 1;
    const plate = t.kind === GUARD || (t.kind === BOSS && lv.bossTurn > 0);
    const want = plate ? p.want - 10 + (t.kind === BOSS ? 12 : 0) : t.kind === BOSS ? p.want + 22 : p.want;
    const f = clamp((d - want) / 30, -1, 1) * p.go;
    mx = (dx / d) * f;
    my = (dy / d) * f;
    if (plate) {
      // Slide round towards its back.
      const back = Math.sign(t.fx * dy - t.fy * dx) || 1;
      mx += (-dy / d) * back * p.go * (p.slide ?? 0.55);
      my += (dx / d) * back * p.go * (p.slide ?? 0.55);
    }
  }
  for (const q of s.enemies) {
    if (q.down) continue;
    const [qx, qy] = at(q);
    const dx = m.cx - qx;
    const dy = m.cy - qy;
    const d = Math.hypot(dx, dy) || 1;
    const room = p.keep + FLAIL_R[q.kind] - 13 + (q.kind === MINE ? 8 : 0);
    if (d < room) {
      mx += ((dx / d) * p.go * p.push * (room - d)) / 40;
      my += ((dy / d) * p.go * p.push * (room - d)) / 40;
    }
    if (q.kind === CHARGER && q.clock % CHARGE.cycle > CHARGE.lock - 14) {
      // Off its line.
      const side = Math.sign(q.fx * dy - q.fy * dx) || 1;
      const l = Math.abs(q.fx * dy - q.fy * dx) / 256;
      if (l < 46 && q.fx * dx + q.fy * dy > 0) {
        mx += ((-q.fy / 256) * side * p.go * p.push * (46 - l)) / 30;
        my += ((q.fx / 256) * side * p.go * p.push * (46 - l)) / 30;
      }
    }
  }
  mx += (195 - m.cx) * 0.004 * p.go;
  my += (400 - m.cy) * 0.004 * p.go;
  const sp = Math.hypot(mx, my);
  const top = p.go * 1.6;
  if (sp > top) {
    mx *= top / sp;
    my *= top / sp;
  }
  m.cx = clamp(m.cx + mx, 40, 350);
  m.cy = clamp(m.cy + my, 60, 690);
  const ph = Math.atan2(s.by / 256 - sy, s.bx / 256 - sx);
  if (!m.way) m.way = p.dir;
  // Swing back before the ball goes cold, or a moment after it has.
  const used = (s.wind * m.way) / (lv.turns * 65536);
  m.chill = used >= 1 ? m.chill + 1 : 0;
  if (p.turn <= 1 ? used >= p.turn : m.chill > (p.turn - 1) * 160) {
    m.way = -m.way;
    m.chill = 0;
  }
  const a = ph + m.way * p.lead + gauss(r) * p.noise;
  if (p.every && s.tick % p.every) return null;
  const g = flailClampTarget(Math.round(m.cx + Math.cos(a) * p.c), Math.round(m.cy + Math.sin(a) * p.c));
  if (g.x === m.lastX && g.y === m.lastY) return null;
  m.lastX = g.x;
  m.lastY = g.y;
  return { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: g.x, b: g.y, c: 0, d: 0 };
}
export const isTwin = (e: FlailEnemy) => e.kind === TWIN;

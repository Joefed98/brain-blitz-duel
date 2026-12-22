/**
 * Orbit orbitRev 20: builds the race's courses offline (docs/arcade-standard/orbit.md "orbitRev 20"). The deal
 * (orbit-race-deal.ts) proves them and stores them; no phone or server ever builds one.
 */
import { icos, isin } from "../src/lib/arcade/trig";
import { isqrt, rngBelow } from "../src/lib/arcade/engine";
import { FP, innerLobe, orbitBeltRadius, orbitExtent, orbitPos, phaseRate, ORBIT_CIRCLE, ORBIT_EIGHT, ORBIT_ELLIPSE, ORBIT_ROCKET_DIAMETER, ORBIT_TOTAL, type Planet } from "../src/lib/arcade/orbit";
import { OR, ORBIT_RACE_LEVELS, raceFlight, racePlanet, raceShape, raceVel, type OrbitRaceLevel, type RaceCourse } from "../src/lib/arcade/orbitRace";
import type { OrbitRock } from "../src/lib/arcade/orbitRev3";

const BODY = ORBIT_ROCKET_DIAMETER / 2;

/** Course trial numbers: px between two orbits (with and without something in the gap), and the lean of a hop off straight ahead (65,536 a turn). */
export const OR_COURSE = { near: 56, nearMore: 64, far: 104, farMore: 40, lean: [2800, 9800], width: 1000, apart: 26, tries: 40 } as const;

/** A lap's launch angles from an orbit, one a tick. */
export function raceLap(here: Planet): number[] {
  const out: number[] = [];
  let a = 0, turned = 0;
  while (turned < 65536 && out.length < 400) {
    out.push(a);
    const r = phaseRate(here, a);
    turned += r;
    a = (a + here.dir * r) & 65535;
  }
  return out;
}
export interface RaceWindow {
  /** The longest run of launch ticks that lands where wanted, its middle angle and its length. */
  angle: number;
  len: number;
}
/** The longest stretch of a lap round planet `i` (caught at `depth`) from which a launch lands on planet `to`. The belts are left out. */
export function raceWindow(c: RaceCourse, i: number, to: number, depth: number, charge: number, limit: number): RaceWindow {
  const here = racePlanet(c.planets[i]!, depth);
  const goal = c.planets[to]!;
  const lap = raceLap(here);
  const ok = lap.map((a) => {
    if (innerLobe(here, a)) return false;
    // A launch flies straight: one that passes the planet wide can't land on it.
    const at = orbitPos(here, a), v = raceVel(here, a, charge);
    const wx = goal.x - at.x, wy = goal.y - at.y;
    const vlen = isqrt(v.vx * v.vx + v.vy * v.vy) + 1;
    if (wx * v.vx + wy * v.vy <= 0 || Math.abs(wx * v.vy - wy * v.vx) > (orbitExtent(goal) + 4 * FP) * vlen) return false;
    const f = raceFlight(c, i, here, at, a, charge, -1, limit);
    return f.hit === "planet" && f.to === to;
  });
  let best: RaceWindow = { angle: 0, len: 0 };
  const n = lap.length;
  if (ok.every(Boolean)) return { angle: lap[0]!, len: n };
  for (let s = 0; s < n; s++) {
    if (!ok[s] || ok[(s + n - 1) % n]) continue;
    let len = 0;
    while (ok[(s + len) % n]) len++;
    if (len > best.len) best = { angle: lap[(s + (len >> 1)) % n]!, len };
  }
  return best;
}
/** The longest stretch of a lap round planet `i` from which a launch flies into black hole `h`. */
export function holeWindow(c: RaceCourse, i: number, h: number, depth: number, charge: number): number {
  const here = racePlanet(c.planets[i]!, depth);
  const ok = raceLap(here).map((a) => {
    if (innerLobe(here, a)) return false;
    const f = raceFlight(c, i, here, orbitPos(here, a), a, charge, -1);
    return f.hit === "hole" && f.to === c.holes[h]!.to;
  });
  let best = 0, run = 0;
  for (const good of [...ok, ...ok]) {
    run = good ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
/** An uncharged launch must reach the next planet inside this share of its longest flight. */
const EASY_LIMIT = Math.trunc((OR.flight * 85) / 100);
/** A launch from planet `i` reaches the next one for `need` ticks in a row, from the deepest orbit out to the shallowest. */
const lands = (c: RaceCourse, i: number, need: number): boolean => [0, 64, 160, 256].every((depth) => raceWindow(c, i, i + 1, depth, 0, EASY_LIMIT).len >= need);

const dist = (ax: number, ay: number, bx: number, by: number): number => isqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));

/** A list in a drawn order. */
function shuffled(list: readonly number[], draw: (n: number) => number): number[] {
  const left = [...list], out: number[] = [];
  while (left.length) out.push(left.splice(draw(left.length), 1)[0]!);
  return out;
}

/** One try at a course (no planets when it got stuck). */
export function attempt(seed: number, level: OrbitRaceLevel): RaceCourse {
  const cfg = ORBIT_RACE_LEVELS[level];
  let rng = (seed ^ 0x5b17c0de) | 0;
  const draw = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  // Which hops hold an asteroid field (their planets stand further apart), spread along the course.
  const fieldHops: number[] = [];
  const wide = cfg.fields ? cfg.fields + 6 : 0;
  for (let k = 0; k < wide; k++) fieldHops.push(4 + Math.trunc((k * 34) / wide) + draw(Math.max(1, Math.trunc(34 / wide))));
  const c: RaceCourse = { planets: [], holes: [], moons: [], fields: [] };
  const first = raceShape(level, 0, ORBIT_CIRCLE);
  c.planets.push({ x: Math.trunc(OR_COURSE.width / 2) * FP, y: 0, ...first, dir: draw(2) ? 1 : -1, hazard: -1, colour: 0, kind: ORBIT_CIRCLE, rot: 0 });
  let side = draw(2) ? 1 : -1;
  let run = 0;
  let backs = 0;
  for (let i = 1; i <= ORBIT_TOTAL; i++) {
    const prev = c.planets[i - 1]!;
    let placed: Planet | null = null;
    if (run >= 1 + draw(2)) {
      side = -side;
      run = 0;
    }
    for (let t = 0; t < OR_COURSE.tries && !placed; t++) {
      const roll = draw(12);
      const plain = i === ORBIT_TOTAL || t > 24;
      const kind = plain ? ORBIT_CIRCLE : cfg.eight && i >= cfg.eight && roll < 2 ? ORBIT_EIGHT : cfg.ellipse && i >= cfg.ellipse && roll >= 2 && roll < 6 ? ORBIT_ELLIPSE : ORBIT_CIRCLE;
      const field = fieldHops.includes(i - 1);
      const gap = (field ? OR_COURSE.far + draw(OR_COURSE.farMore) : OR_COURSE.near + draw(OR_COURSE.nearMore)) * FP;
      const lean = side * (OR_COURSE.lean[0] + draw(OR_COURSE.lean[1] - OR_COURSE.lean[0]));
      const p: Planet = { x: 0, y: 0, ...raceShape(level, i, kind), dir: kind === ORBIT_EIGHT ? -1 : draw(2) ? 1 : -1, hazard: -1, colour: i % 4, kind, rot: kind === ORBIT_ELLIPSE ? draw(16) * 4096 : 0 };
      const d = orbitExtent(prev) + orbitExtent(p) + gap;
      p.x = prev.x + Math.trunc((d * isin(lean)) / 16384);
      p.y = prev.y - Math.trunc((d * icos(lean)) / 16384);
      p.x -= p.x % FP;
      p.y -= p.y % FP;
      if (p.x < orbitExtent(p) || p.x > OR_COURSE.width * FP - orbitExtent(p)) {
        side = -side;
        continue;
      }
      if (c.planets.some((q, j) => j < i - 1 && dist(p.x, p.y, q.x, q.y) < orbitExtent(p) + orbitExtent(q) + OR_COURSE.apart * FP)) continue;
      c.planets.push(p);
      // An uncharged launch reaches it from the deepest and the shallowest orbit alike.
      const ok = lands(c, i - 1, cfg.window);
      if (ok) placed = p;
      else c.planets.pop();
    }
    if (!placed) {
      // Stuck: take the last few planets back up and try them another way.
      if (++backs > 60) return { ...c, planets: [] };
      c.planets.length = Math.max(1, i - 3);
      i = c.planets.length - 1;
      side = draw(2) ? 1 : -1;
      run = 0;
      continue;
    }
    run += 1;
  }
  const clear = (x: number, y: number, r: number): boolean =>
    c.planets.every((p) => dist(x, y, p.x, p.y) >= orbitExtent(p) + r) &&
    c.moons.every((m) => dist(x, y, m.x, m.y) >= r + OR.assist) &&
    c.holes.every((h) => dist(x, y, h.x, h.y) >= r + OR.hole + BODY + 8 * FP) &&
    c.fields.every((f) => f.rocks.every((k) => dist(x, y, k.x, k.y) >= r + k.r));
  // Through an asteroid field the way is a little narrower.
  const holds = (i: number): boolean => {
    const need = fieldHops.includes(i) ? Math.max(5, cfg.window - 3) : cfg.window;
    return lands(c, i, need);
  };
  // Asteroid fields: rocks either side of the middle of the hop's launch, half-way across.
  const used: number[] = [];
  for (const h of shuffled(fieldHops, draw)) {
    if (c.fields.length >= cfg.fields) break;
    const w = raceWindow(c, h, h + 1, 128, 0, EASY_LIMIT);
    const here = racePlanet(c.planets[h]!, 128);
    const at = orbitPos(here, w.angle);
    const v = raceVel(here, w.angle, 0);
    const f = raceFlight(c, h, here, at, w.angle, 0, -1);
    const speed = Math.max(1, isqrt(v.vx * v.vx + v.vy * v.vy));
    // Half-way between the two orbits' edges along the line.
    const leave = Math.max(0, orbitExtent(c.planets[h]!) - here.ring);
    const mid = Math.trunc((dist(at.x, at.y, f.x, f.y) + leave) / 2);
    const mx = at.x + Math.trunc((v.vx * mid) / speed), my = at.y + Math.trunc((v.vy * mid) / speed);
    const nx = -v.vy, ny = v.vx;
    const rocks: OrbitRock[] = [];
    for (const s of [-1, 1]) {
      let off = cfg.gap * FP;
      for (let k = 0; k < 3; k++) {
        const r = (11 + draw(5)) * FP;
        off += r;
        const x = mx + Math.trunc((s * nx * off) / speed), y = my + Math.trunc((s * ny * off) / speed);
        off += r + 2 * FP;
        if (!clear(x, y, r + BODY + 2 * FP)) break;
        rocks.push({ x: x - (x % FP), y: y - (y % FP), r });
      }
    }
    if (rocks.length < 2) continue;
    const g = cfg.gap * FP;
    c.fields.push({ ax: mx - Math.trunc((nx * g) / speed), ay: my - Math.trunc((ny * g) / speed), bx: mx + Math.trunc((nx * g) / speed), by: my + Math.trunc((ny * g) / speed), rocks });
    if (holds(h)) used.push(h);
    else c.fields.pop();
  }
  // Slingshot moons: beside the flight that passes a planet, so part of a charge does the work of a full one.
  for (let k = 0; k < cfg.moons; k++) {
    const from = 2 + Math.trunc((k * 35) / cfg.moons);
    for (let t = 0; t < 8; t++) {
      const h = from + t;
      if (h + 2 > ORBIT_TOTAL || used.includes(h)) continue;
      const w = raceWindow(c, h, h + 2, 128, OR.full, OR.flight);
      if (w.len < 3) continue;
      const here = racePlanet(c.planets[h]!, 128);
      const at = orbitPos(here, w.angle);
      const v = raceVel(here, w.angle, 0);
      const speed = Math.max(1, isqrt(v.vx * v.vx + v.vy * v.vy));
      let done = false;
      for (const along of [110, 140, 90, 170]) {
        for (const s of draw(2) ? [1, -1] : [-1, 1]) {
          const x = at.x + Math.trunc((v.vx * along * FP) / speed) + Math.trunc((-v.vy * s * 31 * FP) / speed);
          const y = at.y + Math.trunc((v.vy * along * FP) / speed) + Math.trunc((v.vx * s * 31 * FP) / speed);
          if (done || !clear(x, y, OR.moon + BODY + 4 * FP)) continue;
          c.moons.push({ x: x - (x % FP), y: y - (y % FP) });
          if (holds(h) && raceWindow(c, h, h + 2, 128, OR.full, OR.flight).len >= 3) done = true;
          else c.moons.pop();
        }
      }
      if (done) break;
    }
  }
  // Black holes: a small target off to one side, four or five planets' worth of course.
  for (let k = 0; k < cfg.holes; k++) {
    const from = 3 + Math.trunc((k * 30) / cfg.holes) + draw(4);
    for (let t = 0; t < 6; t++) {
      const h = from + t, to = h + 4 + draw(2);
      if (to >= ORBIT_TOTAL) break;
      const here = racePlanet(c.planets[h]!, 128);
      const lap = raceLap(here);
      const spots: { x: number; y: number }[] = [];
      for (let q = 0; q < lap.length; q += 3) {
        if (innerLobe(here, lap[q]!)) continue;
        const at = orbitPos(here, lap[q]!);
        const v = raceVel(here, lap[q]!, 0);
        const speed = Math.max(1, isqrt(v.vx * v.vx + v.vy * v.vy));
        const f = raceFlight(c, h, here, at, lap[q]!, 0, -1);
        const room = dist(at.x, at.y, f.x, f.y);
        for (const d of [100, 125, 150]) {
          if (d * FP > room - 30 * FP) continue;
          const x = at.x + Math.trunc((v.vx * d * FP) / speed), y = at.y + Math.trunc((v.vy * d * FP) / speed);
          if (clear(x, y, OR.hole + BODY + 14 * FP)) spots.push({ x: x - (x % FP), y: y - (y % FP) });
        }
      }
      let done = false;
      while (spots.length && !done) {
        const spot = spots.splice(draw(spots.length), 1)[0]!;
        c.holes.push({ from: h, to, ...spot });
        // It is never in the way of the plain route.
        if (holeWindow(c, h, c.holes.length - 1, 0, 0) >= 5 && holeWindow(c, h, c.holes.length - 1, 256, 0) >= 5 && [h - 1, h, h + 1].every((j) => j < 0 || j >= ORBIT_TOTAL || holds(j))) done = true;
        else c.holes.pop();
      }
      if (done) break;
    }
  }
  // Belts: round planets with room for them.
  const roomy = c.planets.flatMap((p, i) => (i >= 6 && i < ORBIT_TOTAL && p.kind !== ORBIT_EIGHT && !used.includes(i) && !used.includes(i - 1) &&
    c.planets.every((q, j) => j === i || dist(p.x, p.y, q.x, q.y) >= orbitBeltRadius(p) + BODY + 4 * FP + orbitExtent(q)) ? [i] : []));
  for (let k = 0; k < cfg.belts && roomy.length; k++) {
    const i = roomy.splice(draw(roomy.length), 1)[0]!;
    c.planets[i] = { ...c.planets[i]!, hazard: draw(64) * 1024 };
  }
  return c;
}
/** Whether a dealt course has everything its level promises. */
export function raceCourseWhole(c: RaceCourse, level: OrbitRaceLevel): boolean {
  const cfg = ORBIT_RACE_LEVELS[level];
  return c.planets.length === ORBIT_TOTAL + 1 && c.fields.length === cfg.fields && c.moons.length === cfg.moons && c.holes.length === cfg.holes && c.planets.filter((p) => p.hazard >= 0).length >= Math.trunc((cfg.belts * 2) / 3);
}


/** The course for a seed and level: the first try that has everything the level promises, or null. */
export function raceCourse(seed: number, level: OrbitRaceLevel, tries = 40): RaceCourse | null {
  for (let t = 0; t < tries; t++) {
    const c = attempt((Math.imul(seed, 0x9e3779b1) ^ Math.imul(t + 1, 0x85ebca6b)) | 0, level);
    if (c.planets.length && raceCourseWhole(c, level)) return c;
  }
  return null;
}

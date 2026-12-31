/**
 * Landing Lights' deal (landingRev 1): the arrival schedule, built once on the server from the room seed and stored, with
 * its proof. Each arrival is added only when a planner (the oracle) can draw it a path, through the real sim
 * (landing.ts), that keeps every plane clear of every other (no touch, no close call), lands it before its fuel runs
 * out and lands every plane already in the air. The planner's own drag log is kept beside the schedule (never stored on
 * the round), so a check can send it through the server's replay and see the deal reach 200.
 *
 * The planner draws like a player: it presses on the plane, then moves its finger 42 px below each point it wants (the
 * line's end leads the finger), one point a tick, and lets go on the runway of the plane's colour. It holds one plane at
 * a time. Routes tried: straight to the runway's approach point and in, then by way of one of a grid of points, the
 * shortest first.
 *
 * landingRev 2 (22 Dec 2026, docs/gameplay/games/landing.md): its own stream; each plane comes in away from the one
 * before it, and Expert's deal is kept only if the clean run has two separate peaks of seven planes (landingPeaks).
 */
import { saltSeed, seededRng, type SeededRng } from "@/lib/duel/seededRng";
import type { ArcadeInputEvent } from "./engine";
import {
  LANDING_LEVEL_SPECS,
  LL_FP,
  LL_H,
  LL_HELIPAD,
  LL_HELI_C,
  LL_INPUT,
  LL_KIND_HELI,
  LL_KIND_JET,
  LL_KIND_PROP,
  LL_OFF,
  LL_OFF_RAMP,
  LL_RUN_TICKS,
  LL_W,
  LANDING_REV,
  LL_FUEL_UNITS,
  LANDING_REV_FIRST,
  LANDING_REV_TRAFFIC,
  LL_PEAKS,
  LL_PEAK_PLANES,
  LL_PEAK_TICKS,
  LL_LULL_TICKS,
  LL_TOUCH,
  LL_WARN,
  LL_CLOSE_TICKS,
  landingFlightPath,
  LL_STAGGER,
  landingAdvance,
  landingApproach,
  landingClone,
  landingInit,
  landingIsOver,
  landingPeaks,
  landingRunways,
  landingScoreParts,
  type LandingArrival,
  type LandingLevel,
  type LandingState,
} from "./landing";

/** The planner keeps planes at least this far apart (px): clear of the touch (36) with room to spare. */
const SAFE = 52;
/** The last arrival comes no later than this (ticks; 71 s). */
const LAST_ARRIVAL = 4260;
/** A busy field puts the next arrival back this much (ticks). */
const BACKOFF = 30;
/** Arrivals tried for one slot before it is put back. */
const TRIES_PER_SLOT = 6;
/** Whole deals tried before giving up (none has needed a second in the checks). */
const DEAL_TRIES = 40;

export interface LandingDeal {
  arrivals: LandingArrival[];
  /** The planner's drag log (one event a tick), for the checks; never sent to a phone. */
  events: ArcadeInputEvent[];
  /** The planner's landing points (at least the level's goal). */
  pts: number;
}

type Point = { x: number; y: number };

/** Waypoints the planner may route by (px). */
const GRID: readonly Point[] = (() => {
  const out: Point[] = [];
  for (const x of [50, 115, 180, 245, 310]) for (const y of [120, 200, 280, 360, 440, 520, 590]) out.push({ x, y });
  return out;
})();

function entryPoint(rng: SeededRng): Point {
  const side = rng.below(4);
  const f = 0.12 + rng.next() * 0.76;
  if (side === 0) return { x: Math.round(f * LL_W), y: -14 };
  if (side === 1) return { x: LL_W + 14, y: Math.round(f * LL_H) };
  if (side === 2) return { x: Math.round(f * LL_W), y: LL_H + 14 };
  return { x: -14, y: Math.round(f * LL_H) };
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The points a route ends with for a plane of colour c (approach point and a point on the runway, or the pad). */
function finalPoints(level: LandingLevel, c: number): Point[] {
  if (c === LL_HELI_C) return [{ x: LL_HELIPAD.x, y: LL_HELIPAD.y }];
  const r = landingRunways(level).find((q) => q.c === c)!;
  const ap = landingApproach(r);
  return [ap, { x: r.x + r.dx * 12, y: r.y + r.dy * 12 }];
}

/** The drag that draws `route` for the plane at (px, py): press, one point a tick, release; null if it cannot. */
function dragFor(start: Point, route: Point[], t0: number): ArcadeInputEvent[] | null {
  const out: ArcadeInputEvent[] = [{ t: t0, k: LL_INPUT, a: start.x, b: start.y, c: 1, d: 0 }];
  let last = start;
  let finger = start;
  for (const w of route) {
    if (dist(w, last) <= 8) return null;
    finger = { x: w.x, y: w.y + LL_OFF };
    if (finger.y > LL_H || finger.x < 0 || finger.x > LL_W) return null;
    if (Math.hypot(finger.x - start.x, finger.y - start.y) < LL_OFF_RAMP + 1) return null;
    out.push({ t: t0 + out.length, k: LL_INPUT, a: finger.x, b: finger.y, c: 1, d: 0 });
    last = w;
  }
  out.push({ t: t0 + out.length, k: LL_INPUT, a: finger.x, b: finger.y, c: 0, d: 0 });
  return out;
}

/** The closest two planes are, squared (FP²); Infinity with fewer than two. */
function minGap2(s: LandingState): number {
  let best = Infinity;
  const ps = s.planes;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const dx = ps[i]!.x - ps[j]!.x;
      const dy = ps[i]!.y - ps[j]!.y;
      const d = dx * dx + dy * dy;
      if (d < best) best = d;
    }
  }
  return best;
}

const SAFE2 = SAFE * LL_FP * (SAFE * LL_FP);

/** A tick is clean: no touch, no close call, no diversion, every pair at least SAFE apart. */
function clean(s: LandingState): boolean {
  return !s.crash && s.close === 0 && s.diverts.length === 0 && minGap2(s) >= SAFE2;
}

/**
 * Runs `s` (a copy) on with `events` until every plane in the air has landed (or the round ends); true when every
 * tick stays clean and the plane `id` lands.
 */
function holdsClear(s: LandingState, events: Map<number, ArcadeInputEvent>, id: number): boolean {
  while (!landingIsOver(s)) {
    landingAdvance(s, events.get(s.tick + 1) ?? null);
    if (!clean(s)) return false;
    if (s.planes.length === 0 && s.next >= s.arrivals.length) break;
  }
  if (s.crash) return false;
  return s.tick >= LL_RUN_TICKS || s.landings.some((l) => l.id === id);
}

function tryDeal(seed: number, level: LandingLevel, attempt: number, rev: number): LandingDeal | null {
  const spec = LANDING_LEVEL_SPECS[level];
  const rng = seededRng(saltSeed(seed, `landing${rev >= LANDING_REV_TRAFFIC ? rev : ""}:${level}:${attempt}`));
  const rws = landingRunways(level);
  const arrivals: LandingArrival[] = [];
  const events = new Map<number, ArcadeInputEvent>();
  let base = landingInit(level, arrivals, rev);
  /** Where the last plane came in (landingRev 2 keeps the next one away from it). */
  let entered: Point | null = null;
  let pointerFree = 1;
  let slot = 60;
  const stepBaseTo = (tick: number) => {
    while (base.tick < tick && !landingIsOver(base)) landingAdvance(base, events.get(base.tick + 1) ?? null);
  };
  while (slot <= LAST_ARRIVAL) {
    stepBaseTo(slot - 1);
    if (landingIsOver(base)) return null;
    if (base.planes.length >= spec.maxAir) {
      slot += BACKOFF;
      continue;
    }
    const index = arrivals.length;
    let placed = false;
    for (let attemptAt = 0; attemptAt < TRIES_PER_SLOT && !placed; attemptAt++) {
      const heli = spec.heliEvery > 0 && index % spec.heliEvery === spec.heliEvery - 2;
      const jet = !heli && spec.jetEvery > 0 && index % spec.jetEvery === 1;
      const kind = heli ? LL_KIND_HELI : jet ? LL_KIND_JET : LL_KIND_PROP;
      let e = entryPoint(rng);
      if (rev >= LANDING_REV_TRAFFIC) for (let k = 0; k < 20 && entered && dist(e, entered) < LL_STAGGER; k++) e = entryPoint(rng);
      // Most planes are for the runway nearest where they come in (three in five), the rest for any runway.
      const nearest = rws.reduce((a, b) => (dist(e, landingApproach(b)) < dist(e, landingApproach(a)) ? b : a));
      const c = heli ? LL_HELI_C : rng.next() < 0.6 ? nearest.c : rws[rng.below(rws.length)]!.c;
      const fuel = spec.fuel && !heli && index % 4 === 3 ? 1 : 0;
      const tx = Math.round(LL_W * (0.3 + rng.next() * 0.4));
      const ty = Math.round(LL_H * (0.3 + rng.next() * 0.4));
      arrivals.push([slot, e.x, e.y, tx, ty, c, kind, fuel]);
      // Fly on until the plane is in reach (inside the field, with no other plane near it) and the finger is free.
      const s = landingClone(base);
      let ready = false;
      while (!landingIsOver(s) && s.tick < LL_RUN_TICKS - 30) {
        landingAdvance(s, events.get(s.tick + 1) ?? null);
        if (!clean(s)) break;
        const p = s.planes.find((q) => q.id === index);
        if (!p) continue;
        if (!p.inside || s.tick + 1 < pointerFree) continue;
        const near = s.planes.some((q) => q.id !== index && Math.hypot((q.x - p.x) / LL_FP, (q.y - p.y) / LL_FP) < 40);
        if (near) continue;
        ready = true;
        break;
      }
      if (ready) {
        const p = s.planes.find((q) => q.id === index)!;
        const start = { x: Math.trunc(p.x / LL_FP), y: Math.trunc(p.y / LL_FP) };
        const fin = finalPoints(level, c);
        const routes: Point[][] = [fin];
        const byDetour = GRID.map((w) => ({ w, len: dist(start, w) + dist(w, fin[0]!) })).sort((a, b) => a.len - b.len);
        for (const { w } of byDetour.slice(0, 18)) routes.push([w, ...fin]);
        for (const route of routes) {
          const drag = dragFor(start, route, s.tick + 1);
          if (!drag) continue;
          const trial = new Map(events);
          for (const ev of drag) trial.set(ev.t, ev);
          if (!holdsClear(landingClone(s), trial, index)) continue;
          for (const ev of drag) events.set(ev.t, ev);
          pointerFree = drag[drag.length - 1]!.t + 1;
          placed = true;
          entered = e;
          break;
        }
      }
      if (!placed) arrivals.pop();
    }
    const gap = Math.round(spec.gap[0] + ((spec.gap[1] - spec.gap[0]) * slot) / LL_RUN_TICKS);
    slot += placed ? gap : BACKOFF;
  }
  // The whole round, from the start, with the planner's log: it must be clean to the end and reach the goal.
  const list = [...events.values()].sort((a, b) => a.t - b.t);
  let s = landingInit(level, arrivals, rev);
  while (!landingIsOver(s)) s = landingAdvance(s, events.get(s.tick + 1) ?? null);
  const parts = landingScoreParts(s);
  if (s.crash || s.close || s.diverts.length || s.pts < spec.goal || parts.score !== 200) return null;
  // landingRev 2, Expert: the clean run has its separate traffic peaks.
  if (level === "expert" && s.rec && landingPeaks(s.rec.spells) < LL_PEAKS) return null;
  return { arrivals, events: list, pts: s.pts };
}

/** The deal for a room seed and level; the same seed and level always give the same schedule. */
export function dealLanding(seed: number, level: LandingLevel, rev: number = LANDING_REV_FIRST): LandingDeal {
  for (let attempt = 0; attempt < DEAL_TRIES; attempt++) {
    const deal = rev >= LANDING_REV ? manifest(seed, level, attempt) : tryDeal(seed, level, attempt, rev);
    if (deal) return deal;
  }
  throw new Error(`landing: no deal for seed ${seed} at ${level}`);
}

/* ---- Revision 3. A finite manifest rather than traffic continuing past the landing target. ---- */

interface Flight {
  arrival: LandingArrival;
  drag: ArcadeInputEvent[];
  /** Pairs of fixed-point positions, starting on the arrival tick and including the landing tick. */
  track: number[];
}

const firstTick = (f: Flight) => f.arrival[0];
const lastTick = (f: Flight) => firstTick(f) + f.track.length / 2 - 1;

/** Plan locally first. Aircraft move independently until a contact. We can reject a bad overlap
 * without flying all the other aircraft again. The full proof below still runs the actual sim. */
function flight(level: LandingLevel, arrival: LandingArrival, via?: Point): Flight | null {
  const s = landingInit(level, [arrival], LANDING_REV);
  s.tick = arrival[0] - 1;
  const track: number[] = [];
  const advance = (input: ArcadeInputEvent | null) => {
    landingAdvance(s, input);
    const p = s.planes[0]!;
    track.push(p.x, p.y);
    return p;
  };
  // Give the pilot time to see the whole plane and to start the drag.
  let p = advance(null);
  while (!p.inside && s.tick - arrival[0] < 140) p = advance(null);
  if (!p.inside) return null;
  for (let i = 0; i < 24; i++) p = advance(null);
  const start = { x: Math.trunc(p.x / LL_FP), y: Math.trunc(p.y / LL_FP) };
  const finish = finalPoints(level, p.c).at(-1)!;
  const drag = dragFor(start, via ? [via, finish] : [finish], s.tick + 1);
  if (!drag) return null;
  for (let i = 0; i < drag.length; i++) {
    const e = drag[i]!;
    e.t = drag[0]!.t + i * 8;
    while (s.tick < e.t - 1) advance(null);
    p = advance(e);
  }
  if (!p.ok) return null;
  const route = landingFlightPath(s, p, 1450);
  if (!route.landed) return null;
  return { arrival, drag, track: track.concat(route.path) };
}

function retime(f: Flight, tick: number): Flight {
  const [start, ...rest] = f.arrival;
  return { arrival: [tick, ...rest], track: f.track, drag: f.drag.map((e) => ({ ...e, t: e.t + tick - start })) };
}

function separated(a: Flight, b: Flight, clearance = SAFE, hold = LL_CLOSE_TICKS - 10): boolean {
  const start = Math.max(firstTick(a), firstTick(b));
  const end = Math.min(lastTick(a), lastTick(b));
  let near = 0;
  for (let t = start; t <= end; t++) {
    const i = (t - firstTick(a)) * 2;
    const j = (t - firstTick(b)) * 2;
    const dx = a.track[i]! - b.track[j]!;
    const dy = a.track[i + 1]! - b.track[j + 1]!;
    const d = dx * dx + dy * dy;
    if (d < (clearance * LL_FP) ** 2) return false;
    near = d < (LL_WARN * LL_FP) ** 2 ? near + 1 : 0;
    if (near > hold) return false;
  }
  return true;
}

/** The two direct routes reach one threshold together. There is room to hold the earlier plane
 * out to the side and let the short-fuel flight through first. All other paths stay open to play. */
function opening(rng: SeededRng, level: LandingLevel): Flight[] | null {
  if (level === "easy") return [];
  const strip = rng.below(3);
  const side = strip === 1 ? LL_W + 10 : -10;
  const y = [47, 56, 351][strip]! + rng.below(35);
  const other = [275, 269, 589][strip]! + rng.below(29);
  const first: LandingArrival = [1, side, y, 180, y + 50, strip, LL_KIND_PROP, 0];
  const second: LandingArrival = [1, side, other, 180, other - 25, strip, LL_KIND_PROP, 1];
  const direct = flight(level, first);
  const urgent = flight(level, second);
  if (!direct || !urgent) return null;
  const slot = lastTick(direct) - lastTick(urgent) + 1 + rng.below(21) - 10;
  if (slot < 100 || slot > 240) return null;
  const priority = retime(urgent, slot);
  if (separated(direct, priority, LL_TOUCH, LL_RUN_TICKS)) return null;
  const via = { x: (strip === 1 ? 123 : 135) + rng.below(42), y: y + 28 + rng.below(35) };
  const hold = flight(level, first, via);
  if (!hold || lastTick(hold) <= lastTick(priority) || !separated(hold, priority)) return null;
  // One uncomplicated clearance before the contested strip. The first plane is already on
  // final when the pair arrives, so a missed holding decision need not wipe out the whole run.
  const right = side < 0;
  const row = (right ? 202 : 115) + rng.below(41);
  const warm = flight(level, [1, right ? LL_W + 10 : -10, row, 180, row + 42, right ? 1 : 0, LL_KIND_PROP, 0]);
  if (!warm) return null;
  const shift = lastTick(warm) - 94;
  const early = retime(hold, 1 + shift);
  if (shift < 60 || !separated(warm, early)) return null;
  return [warm, early, retime(priority, slot + shift)];
}

/** Two deliberately compressed waves with a quieter stretch between them. */
const PEAK_STARTS = [5, 18] as const;
function slotsFor(level: LandingLevel, n: number, rng: SeededRng, pair: Flight[]): number[] {
  const start = pair.length ? firstTick(pair.at(-1)!) : 1;
  const slots = pair.length ? pair.map(firstTick) : [start];
  const weights: number[] = [];
  for (let i = slots.length; i < n; i++) {
    const rush = level === "expert" && PEAK_STARTS.some((k) => i > k && i < k + LL_PEAK_PLANES);
    weights.push(rush ? 64 + rng.below(9) : 195 - Math.floor(50 * i / n) + rng.below(30));
  }
  const sum = weights.reduce((a, b) => a + b, 0);
  let time = 0;
  for (const w of weights) {
    time += w;
    slots.push(Math.max(slots.at(-1)! + 64, start + Math.round((3900 - start) * time / sum)));
  }
  return slots;
}

function manifest(seed: number, level: LandingLevel, attempt: number): LandingDeal | null {
  const spec = LANDING_LEVEL_SPECS[level];
  const rng = seededRng(saltSeed(seed, `landing3:${level}:${attempt}`));
  let flights = opening(rng, level);
  for (let j = 1; !flights && j < 8; j++) flights = opening(rng, level);
  if (!flights) return null;
  const fuelCount = spec.fuel ? Math.floor(spec.goal / 5) : 0;
  const n = spec.goal - fuelCount * (LL_FUEL_UNITS - 1);
  const slots = slotsFor(level, n, rng, flights);
  const strips = landingRunways(level);
  const endAt = LL_RUN_TICKS - 60 - rng.below(21);
  // One tight approach can leave no space for a later aircraft. Reconsider just that
  // part of the wave before falling back to a new timetable.
  const fixed = flights.length;
  let retries = 0;
  for (let i = fixed; i < n; i++) {
    const slot = slots[i]!;
    const prev = flights.at(-1);
    const heli = spec.heliEvery > 0 && i % spec.heliEvery === spec.heliEvery - 2;
    const jet = !heli && spec.jetEvery > 0 && i % spec.jetEvery === 2;
    const kind = heli ? LL_KIND_HELI : jet ? LL_KIND_JET : LL_KIND_PROP;
    // The first low tank is the third arrival. The following ones land in different waves.
    const fuel = i % 4 === 1 && i < 4 * fuelCount ? 1 : 0;
    const peak = level === "expert" ? PEAK_STARTS.find((k) => i >= k && i < k + LL_PEAK_PLANES) : undefined;
    const earliest = peak === undefined ? slots[i + 1] ?? 0 : slots[peak + LL_PEAK_PLANES - 1]! + LL_PEAK_TICKS;
    const latest = peak === undefined ? endAt : slots[peak + 11]! - LL_LULL_TICKS;
    const last = i === n - 1;
    let accepted = false;
    for (let j = 0; j < 40 && !accepted; j++) {
      const e = i === 0 ? { x: -10, y: 122 + rng.below(60) } : entryPoint(rng);
      if (prev && dist(e, { x: prev.arrival[1], y: prev.arrival[2] }) < LL_STAGGER) continue;
      const nearest = strips.reduce((a, b) => dist(e, landingApproach(a)) < dist(e, landingApproach(b)) ? a : b);
      const c = heli ? LL_HELI_C : i === 0 || rng.next() < 0.65 ? nearest.c : strips[rng.below(strips.length)]!.c;
      const tx = 110 + rng.below(141);
      const ty = i === 0 ? e.y + 26 : 195 + rng.below(251);
      const a: LandingArrival = [slot, e.x, e.y, tx, ty, c, kind, fuel];
      let plan = flight(level, a, j % 4 === 3 ? GRID[rng.below(GRID.length)] : undefined);
      if (!plan) continue;
      if (last) plan = retime(plan, endAt - (lastTick(plan) - slot));
      const start = firstTick(plan);
      if (prev && (start < firstTick(prev) + 60 || plan.drag[0]!.t <= prev.drag.at(-1)!.t + 8)) continue;
      if (lastTick(plan) < earliest || lastTick(plan) > latest) continue;
      const active = flights.filter((f) => lastTick(f) >= start);
      if (prev && (!active.length || active.length >= spec.maxAir)) continue;
      if (!active.every((f) => separated(f, plan))) continue;
      flights.push(plan);
      accepted = true;
    }
    if (!accepted) {
      if (++retries > 8) return null;
      flights.length = Math.max(fixed, i - 2);
      i = flights.length - 1;
    }
  }

  const arrivals = flights.map((f) => f.arrival);
  const events = flights.flatMap((f) => f.drag);
  const s = landingInit(level, arrivals, LANDING_REV);
  let e = 0;
  while (!landingIsOver(s)) landingAdvance(s, events[e]?.t === s.tick + 1 ? events[e++]! : null);
  if (s.landings.length !== n || s.pts !== spec.goal || s.close || s.crash || landingScoreParts(s).score !== 200) return null;
  if (level === "expert" && landingPeaks(s.rec!.spells) < LL_PEAKS) return null;
  return { arrivals, events, pts: s.pts };
}

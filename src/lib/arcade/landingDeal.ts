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
  LANDING_REV_RECORD,
  landingLevelSpec,
  LANDING_REV_FIRST,
  LL_PEAKS,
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
  const spec = landingLevelSpec(level, rev);
  // Revision 4 leaves Normal and Hard as revision 3 has them, so they keep its boards too.
  const salt = rev === 4 && (level === "normal" || level === "hard") ? 3 : rev;
  const rng = seededRng(saltSeed(seed, `landing${rev >= LANDING_REV_RECORD ? salt : ""}:${level}:${attempt}`));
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
      if (rev >= LANDING_REV_RECORD) for (let k = 0; k < 20 && entered && dist(e, entered) < LL_STAGGER; k++) e = entryPoint(rng);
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
  // landingRev 2, Expert: the clean run has its separate traffic peaks (one is enough on landingRev 3's calmer field).
  if (level === "expert" && s.rec && landingPeaks(s.rec.spells) < (rev >= 3 ? 1 : LL_PEAKS)) return null;
  return { arrivals, events: list, pts: s.pts };
}

/** The deal for a room seed and level; the same seed and level always give the same schedule. */
export function dealLanding(seed: number, level: LandingLevel, rev: number = LANDING_REV_FIRST): LandingDeal {
  for (let attempt = 0; attempt < DEAL_TRIES; attempt++) {
    const deal = tryDeal(seed, level, attempt, rev);
    if (deal) return deal;
  }
  throw new Error(`landing: no deal for seed ${seed} at ${level}`);
}

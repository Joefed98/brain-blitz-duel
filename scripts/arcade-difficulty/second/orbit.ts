/**
 * Orbit's second pair of hands (2 Jan 2027), written apart from the first: no search of launches through the sim. The player follows
 * the rocket round, holds a straight edge along its nose, and goes when a planet ahead sits well inside that line and inside
 * the charge's reach. Strengths differ in how far up the road they look, how much of the hazards they take in, how well the
 * line must sit before they trust it, and how true the press is.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { orbitExtent } from "../../../src/lib/arcade/orbit";
import { raceFlight, raceLit, raceNumbers, raceStep, raceVel, type OrbitRaceState } from "../../../src/lib/arcade/orbitRace";
import { raceStateCourse, tapAt } from "../../orbit-race-oracle";
import { gameOf, play } from "../bands";
import { personFor, type Player, type Strength } from "../lib";

const HANDS: Record<Strength, { skip: number; sees: number; trust: number; press: number; slow: number; worth: number }> = {
  beginner: { skip: 0, sees: 0.35, trust: 0.35, press: 5.5, slow: 55, worth: 20 },
  good: { skip: 1, sees: 0.85, trust: 0.4, press: 3, slow: 22, worth: 45 },
  master: { skip: 3, sees: 1, trust: 0.35, press: 1.2, slow: 4, worth: 62 },
};

export const player: Player = (p, strength) => {
  const game = gameOf(p), h = HANDS[strength], human = personFor("orbit-second", p.seed, strength);
  let s = game.init(p.seed) as unknown as OrbitRaceState;
  const events: ArcadeInputEvent[] = [], course = raceStateCourse(s), o = raceNumbers(s.race);
  let press = -1, looked = false;
  while (!game.isOver(s as never)) {
    const circling = s.flying === 0 && !(s.hold ?? 0) && !(s.warp ?? 0);
    if (circling && !looked) {
      looked = true;
      const from = s.tick + human.reactTicks() + human.int(0, h.slow), far = human.chance(0.6) ? h.skip : Math.min(1, h.skip), wary = human.chance(h.sees);
      let best = { t: s.tick + 75, c: Number.POSITIVE_INFINITY };
      let a = s;
      for (let n = 0; n < 340; n++) {
        a = raceStep(a, null);
        if (a.tick + 1 < from || !raceLit(a.race)) continue;
        const v = raceVel(a.race.here, a.angle, a.race.charge, o), speed = Math.hypot(v.vx, v.vy), reach = speed * o.flight * 0.96;
        // The first planet the line runs through, and how near its middle.
        let hit = { j: -1, along: Number.POSITIVE_INFINITY, off: 1 };
        for (let j = 0; j < a.planets.length; j++) {
          if (j === a.cur) continue;
          const q = a.planets[j]!, dx = q.x - a.x, dy = q.y - a.y, along = (dx * v.vx + dy * v.vy) / speed, off = Math.abs(dx * v.vy - dy * v.vx) / speed / orbitExtent(q);
          if (along > 0 && off < 1 && along - orbitExtent(q) < reach && along < hit.along) hit = { j, along, off };
        }
        if (hit.j <= a.cur || hit.j > a.cur + 1 + far || 1 - hit.off < h.trust) continue;
        if (wary && raceFlight(course, a.cur, a.race.here, { x: a.x, y: a.y }, a.angle, a.race.charge, a.tick + 1).hit === "crash") continue;
        const c = a.tick + hit.along / speed - s.tick - h.worth * (hit.j - a.cur) + 30 * hit.off;
        if (c < best.c) best = { t: a.tick + 1, c };
      }
      press = Math.max(s.tick + 1, Math.round(best.t + h.press * human.normal()));
    }
    let e: ArcadeInputEvent | null = null;
    if (press >= 0 && s.tick + 1 >= press) {
      events.push((e = tapAt(s.tick + 1)));
      press = -1;
    }
    if (e || !circling) looked = false;
    s = game.step(s as never, e) as unknown as OrbitRaceState;
  }
  return play(p, { events }, (e) => ((e as { finished?: number }).finished ? (game.runTicks - (e as { tick: number }).tick) / 60 : null));
};

/**
 * Orbit orbitRev 20: a planner for the race (docs/arcade-standard/orbit.md "orbitRev 20"). It looks at every launch a rocket
 * could make from the orbit it is in, keeps the ones a thumb could make (the same planet for OP.steady ticks either side,
 * a press at least OP.react ticks after the catch), and carries the quickest few arrivals at each planet forward to the sun.
 * The plan is a list of taps the real sim plays back.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { innerLobe, ORBIT_INPUT_TAP, ORBIT_TOTAL } from "../src/lib/arcade/orbit";
import { OR, raceFlight, raceLit, raceStep, type OrbitRaceState, type RaceCourse, type RaceFlight } from "../src/lib/arcade/orbitRace";

/** What the planner allows itself: a thumb's limits. */
export const OP = { steady: 2, react: 12, look: 190, wait: 600, beam: 4 } as const;

export const tapAt = (t: number): ArcadeInputEvent => ({ t, k: ORBIT_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 });
export const raceStateCourse = (s: OrbitRaceState): RaceCourse => ({ planets: s.planets, holes: s.holes!, moons: s.moons as never, fields: s.fields as never, ...(s.race.body === undefined ? {} : { body: s.race.body }), ...(s.race.paced ? { paced: s.race.paced } : {}) });

export interface RaceOption {
  /** The tick of the tap, and the flight it makes. */
  t: number;
  flight: RaceFlight;
  charge: number;
  /** Ticks either side of it that land in the same place (up to 9). */
  room: number;
}
/** Every launch from this orbit over the next `look` ticks. */
export function raceOptions(s0: OrbitRaceState, look: number = OP.look): RaceOption[] {
  const course = raceStateCourse(s0);
  const raw: RaceOption[] = [];
  let s = s0;
  for (let n = 0; n < look && !s.ended; n++) {
    const next = raceStep(s, null);
    if (!(s.hold ?? 0) && !(s.warp ?? 0) && s.flying === 0 && raceLit(s.race)) {
      const here = s.race.here;
      const flight: RaceFlight = innerLobe(here, s.angle)
        ? { hit: "crash", to: -1, ticks: 0, depth: 0, slung: false, x: s.x, y: s.y }
        : raceFlight(course, s.cur, here, { x: s.x, y: s.y }, s.angle, s.race.charge, s.tick + 1);
      raw.push({ t: s.tick + 1, flight, charge: s.race.charge, room: 0 });
    }
    s = next;
  }
  const same = (a: RaceOption | undefined, b: RaceOption): boolean => !!a && a.flight.hit === b.flight.hit && a.flight.to === b.flight.to;
  raw.forEach((o, i) => {
    let left = 0, right = 0;
    while (left < 9 && same(raw[i - left - 1], o)) left++;
    while (right < 9 && same(raw[i + right + 1], o)) right++;
    o.room = Math.min(left, right);
  });
  return raw;
}

interface Node {
  state: OrbitRaceState;
  taps: number[];
}
export interface RacePlan {
  taps: number[];
  events: ArcadeInputEvent[];
  state: OrbitRaceState;
}
const landed = (s: OrbitRaceState, tap: number): OrbitRaceState => {
  while (s.tick + 1 < tap) s = raceStep(s, null);
  s = raceStep(s, tapAt(tap));
  while (s.flying > 0 && !s.ended) s = raceStep(s, null);
  while ((s.warp ?? 0) > 0 && !s.ended) s = raceStep(s, null);
  return s;
};
/** The quickest plan the beam finds to the sun, or null. `keep` can refuse kinds of launch (the route bots). */
export function racePlan(start: OrbitRaceState, opts: { beam?: number; steady?: number; react?: number; keep?: (o: RaceOption, s: OrbitRaceState) => boolean } = {}): RacePlan | null {
  const beam = opts.beam ?? OP.beam, steady = opts.steady ?? OP.steady, react = opts.react ?? OP.react;
  const at: Node[][] = Array.from({ length: ORBIT_TOTAL + 1 }, () => []);
  at[0]!.push({ state: start, taps: [] });
  for (let i = 0; i < ORBIT_TOTAL; i++) {
    const nodes = at[i]!.sort((a, b) => a.state.tick - b.state.tick).slice(0, beam);
    for (const node of nodes) {
      const from = node.state.tick + react;
      const best = new Map<string, RaceOption>();
      const good = (o: RaceOption): boolean =>
        o.t >= from && o.room >= steady && (o.flight.hit === "planet" || o.flight.hit === "hole") && o.flight.to > i && (!opts.keep || opts.keep(o, node.state));
      let found = raceOptions(node.state).filter(good);
      // A belt across the way out: wait for it to turn.
      if (!found.length) found = raceOptions(node.state, OP.wait).filter(good);
      for (const o of found) {
        // The soonest arrival at each planet, and the soonest that is caught deep.
        const land = o.t + o.flight.ticks + (o.flight.hit === "hole" ? OR.warp : 0);
        for (const key of [`${o.flight.to}`, ...(o.flight.depth < 110 ? [`${o.flight.to}d`] : [])]) {
          const had = best.get(key);
          if (!had || land < had.t + had.flight.ticks + (had.flight.hit === "hole" ? OR.warp : 0)) best.set(key, o);
        }
      }
      for (const o of new Set(best.values())) {
        const state = landed(node.state, o.t);
        if (state.finished || (!state.ended && state.cur === o.flight.to)) at[o.flight.to]!.push({ state, taps: [...node.taps, o.t] });
      }
    }
    at[i] = [];
  }
  const done = at[ORBIT_TOTAL]!.filter((n) => n.state.finished).sort((a, b) => a.state.tick - b.state.tick)[0];
  return done ? { taps: done.taps, events: done.taps.map(tapAt), state: done.state } : null;
}

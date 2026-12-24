/**
 * Moon Climb's race (ricoRev 9): a planner that climbs a tower through the real step, one move at a time (a wait and a
 * leap, a double jump, a lantern ride and a kick, a vine climbed), keeping the best few hundred positions. It proves the
 * dealt towers and plays the archive's perfect run. Never closer than GAP ticks between two inputs: a thumb's pace.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { MODE_CLING, MODE_FLIGHT, MODE_RIDE, NINJA_INPUT_TAP, NINJA_RUN_TICKS } from "../src/lib/arcade/ricochetNinja";
import { MOON_REV_RACE, moonRaceInit, moonRaceStep, moonRaceSurface, SURF_VINE, type MoonRaceLevel, type MoonRaceState } from "../src/lib/arcade/moonRace";

/** Ticks between a press and its release, and from a release to the next press, at least. */
export const PRESS = 4;
export const GAP = 4;
const ev = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: NINJA_INPUT_TAP, a, b, c: 0, d: 0 });

interface Node {
  s: MoonRaceState;
  free: number;
  from: Node | null;
  events: ArcadeInputEvent[];
}
/** Plays `events` on from a node until the move is over (clinging or riding again), or null where it is hit. */
function play(n: Node, events: ArcadeInputEvent[]): Node | null {
  let s = n.s;
  const last = events[events.length - 1]!.t;
  let i = 0;
  while (!s.ended) {
    const e = events[i]?.t === s.tick + 1 ? events[i++]! : null;
    s = moonRaceStep(s, e);
    if (s.hits > n.s.hits) return null;
    if (s.tick >= last && (s.mode === MODE_CLING || (s.mode === MODE_RIDE && s.ride > 60))) break;
  }
  return { s, free: last + GAP, from: n, events };
}
function moves(n: Node): ArcadeInputEvent[][] {
  const out: ArcadeInputEvent[][] = [];
  const t0 = Math.max(n.s.tick + 1, n.free);
  const tap = (t: number, a = 0) => [ev(t, a, 1), ev(t + PRESS, a, -1)];
  if (n.s.mode === MODE_RIDE) {
    for (const w of [4, 12, 24, 40]) for (const a of [-1, 1]) for (const d of [0, 14]) out.push(d ? [...tap(t0 + w, a), ...tap(t0 + w + d)] : tap(t0 + w, a));
    return out;
  }
  if (moonRaceSurface(n.s) === SURF_VINE) {
    for (const h of [0, 14, 24, 36, 50, 66]) {
      const climb = h ? [ev(t0, 0, 1), ev(t0 + h, 0, -1)] : [];
      const t = h ? t0 + h + GAP : t0;
      for (const d of [0, 12]) out.push(d ? [...climb, ...tap(t), ...tap(t + PRESS + d)] : [...climb, ...tap(t)]);
    }
    return out;
  }
  for (const w of [0, 4, 9, 15, 24]) for (const d of [0, 8, 12, 16]) out.push(d ? [...tap(t0 + w), ...tap(t0 + w + d)] : tap(t0 + w));
  return out;
}

export interface MoonRacePlan {
  finish: number | null;
  events: ArcadeInputEvent[];
}
/** The quickest climb found, its first press no sooner than `from`. */
export function moonRacePlan(seed: number, level: MoonRaceLevel, keep = 60, from = 12, rev = MOON_REV_RACE): MoonRacePlan {
  let beam: Node[] = [{ s: moonRaceInit(seed, level, rev), free: from, from: null, events: [] }];
  let best: Node | null = null;
  for (let g = 0; g < 160 && beam.length; g++) {
    const next = new Map<string, Node>();
    for (const n of beam)
      for (const m of moves(n)) {
        const c = play(n, m);
        if (!c || c.s.tick >= (best?.s.tick ?? NINJA_RUN_TICKS)) continue;
        if (c.s.ended === 2) {
          best = c;
          continue;
        }
        if (c.s.ended) continue;
        const key = `${c.s.wall}:${c.s.mode}:${c.s.ledge}:${c.s.y >> 11}:${c.s.tick >> 2}`;
        const was = next.get(key);
        if (!was || c.s.tick < was.s.tick) next.set(key, c);
      }
    // The pace a clean climb holds is about 4 px a tick: keep the positions furthest ahead of it.
    beam = [...next.values()].sort((a, b) => b.s.y - b.s.tick * 1050 - (a.s.y - a.s.tick * 1050) || a.s.tick - b.s.tick).slice(0, keep);
  }
  const events: ArcadeInputEvent[] = [];
  for (let n: Node | null = best; n; n = n.from) events.unshift(...n.events);
  return { finish: best ? best.s.tick : null, events: events.filter((e) => e.t <= (best?.s.tick ?? 0)) };
}
void MODE_FLIGHT;

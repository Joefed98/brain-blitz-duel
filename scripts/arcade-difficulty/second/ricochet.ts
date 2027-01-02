/**
 * Moon Climb's second pair of hands (2 Jan 2027), written apart from the skill-band climber (arcade-skill-bands/bots/moonRace.ts).
 * It sees the blades a little off from where they are, misses some of the stars, and takes the leap that climbs fastest for its time
 * of those it thinks are safe a little early and a little late as well. Only a master thinks of the leap after that one.
 */
import { MODE_CLING, MODE_RIDE, NINJA_INPUT_TAP } from "../../../src/lib/arcade/ricochetNinja";
import { moonRaceSurface, SURF_VINE, type MoonRaceState } from "../../../src/lib/arcade/moonRace";
import { SURF_ICE, SURF_MOSS } from "../../../src/lib/arcade/ricochetNinja";
import type { ArcadeGame, ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { gameOf, play } from "../bands";
import type { Player, Strength } from "../lib";

interface Hands {
  /** Ticks from a landing to the next press at the soonest, and the thumb's error. */
  ready: number;
  sd: number;
  /** px the blades are misread by, the share of stars he sees, how often he leaps without looking. */
  eye: number;
  stars: number;
  careless: number;
  /** The waits he has in his hands. */
  waits: readonly number[];
  /** Ticks early and late a leap must be safe at, and whether he looks for a way on from where it lands. */
  margin: number;
  ahead: boolean;
}
const HANDS: Record<Strength, Hands> = {
  beginner: { ready: 17, sd: 4.5, eye: 30, stars: 0.3, careless: 0.2, waits: [0, 20], margin: 0, ahead: false },
  good: { ready: 8, sd: 2.2, eye: 12, stars: 0.75, careless: 0.05, waits: [0, 8, 16, 26], margin: 2, ahead: false },
  master: { ready: 4, sd: 0.8, eye: 3, stars: 0.97, careless: 0.005, waits: [0, 5, 10, 15, 20, 26], margin: 1, ahead: true },
};
const TAP = 4;
const ev = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: NINJA_INPUT_TAP, a, b, c: 0, d: 0 });

export function climb(game: ArcadeGame<MoonRaceState, ArcadeInputEvent | null>, seed: number, strength: Strength): { events: ArcadeInputEvent[] } {
  const h = HANDS[strength];
  let r = (seed * 2654435761 + strength.length * 40503) >>> 0;
  const rnd = (): number => {
    r = (r + 0x6d2b79f5) >>> 0;
    let x = Math.imul(r ^ (r >>> 15), 1 | r);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const off = (sd: number): number => Math.round(sd * (rnd() + rnd() + rnd() + rnd() - 2) * 1.73);
  const out: ArcadeInputEvent[] = [];
  let s = game.init(seed);
  // What he makes of the tower: each blade misread once, each star seen or not.
  const blades = s.tower.katanas.map((k) => ({ ...k, y: k.y + off(h.eye) })).sort((a, b) => a.y - b.y);
  const stars = s.tower.shurikens.filter(() => rnd() < h.stars);
  const real = s.tower;
  const seenOf = (y: number) => ({ ...real, katanas: blades.filter((k) => Math.abs(k.y - y) < 800), shurikens: stars.filter((q) => Math.abs(q.y0 - y) < 800) });
  const list = (w: number, hold: number, a: number, d: number, t: number): ArcadeInputEvent[] => {
    const e: ArcadeInputEvent[] = [];
    let at = t + w;
    if (hold) {
      e.push(ev(at, 0, 1), ev(at + hold, 0, -1));
      at += hold + TAP;
    }
    e.push(ev(at, a, 1), ev(at + TAP, a, -1));
    if (d) e.push(ev(at + TAP + d, 0, 1), ev(at + TAP + d + TAP, 0, -1));
    return e;
  };
  while (!game.isOver(s)) {
    if (s.mode !== MODE_CLING && s.mode !== MODE_RIDE) {
      s = game.step(s, null);
      continue;
    }
    const vine = s.mode === MODE_CLING && moonRaceSurface(s) === SURF_VINE;
    const t = s.tick + Math.max(2, h.ready + off(h.sd));
    const tries: [number, number, number, number][] = [];
    if (s.mode === MODE_RIDE) for (const w of [10, 40, 75]) for (const a of [-1, 1]) for (const d of [0, 10]) tries.push([w, 0, a, d]);
    else if (vine) for (const hold of [14, 34, 60]) for (const d of [0, 8]) tries.push([0, hold, 0, d]);
    else for (const w of h.waits) for (const d of [0, 5, 10]) tries.push([w, 0, 0, d]);
    let best = tries[Math.floor(rnd() * tries.length)]!;
    if (rnd() >= h.careless) {
      const view = { ...s, tower: seenOf(s.y >> 8) } as MoonRaceState;
      /** Where a leap ends, or null where it is hit. */
      const see = (from: MoonRaceState, e: readonly ArcadeInputEvent[]): MoonRaceState | null => {
        const last = e[e.length - 1]!.t;
        let q = from;
        let i = 0;
        while (!game.isOver(q)) {
          q = game.step(q, e[i]?.t === q.tick + 1 ? e[i++]! : null);
          if (q.hits > from.hits) return null;
          if (q.tick >= last && (q.mode === MODE_CLING || (q.mode === MODE_RIDE && q.ride > 60))) break;
        }
        return q;
      };
      let most = -1e9;
      for (const p of tries) {
        const q = see(view, list(...p, t));
        // The climb a tick, a landing that slides worse and one that holds better.
        const surf = q?.mode === MODE_CLING ? moonRaceSurface(q) : SURF_VINE;
        let v = q ? (q.y - view.y) / 256 / (q.tick - s.tick + 4) + (surf === SURF_ICE ? -0.6 : surf === SURF_MOSS || surf === SURF_VINE ? 0.5 : 0) : -50;
        if (v <= most) continue;
        if (q && h.margin && p[0] >= h.margin && !see(view, list(...p, t - h.margin))) v -= 20;
        if (q && h.margin && !see(view, list(...p, t + h.margin))) v -= 20;
        if (q && h.ahead && !q.ended && q.mode === MODE_CLING && ![0, 8, 16].some((w) => [0, 8].some((d) => see(q, list(w, 0, 0, d, q.tick + h.ready))))) v -= 15;
        if (v > most) {
          most = v;
          best = p;
        }
      }
    }
    const [w, hold, a, d] = best;
    const e = list(Math.max(0, w + off(h.sd)), hold, a, d ? Math.max(1, d + off(h.sd)) : 0, t);
    const last = e[e.length - 1]!.t;
    let i = 0;
    while (!game.isOver(s) && s.tick < last) {
      const now = e[i]?.t === s.tick + 1 ? e[i++]! : null;
      if (now) out.push(now);
      s = game.step(s, now);
    }
  }
  return { events: out };
}

export const player: Player = (p, strength) =>
  play(p, climb(gameOf(p) as never, p.seed, strength), (s) => (s.ended === 2 ? (gameOf(p).runTicks - s.tick) / 60 : null));

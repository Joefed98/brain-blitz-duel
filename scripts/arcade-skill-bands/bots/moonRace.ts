/**
 * Moon Climb's race (ricoRev 9): the climber of bots/ricochet.ts with the race's moves. At each landing the player weighs
 * a few plans on the real sim (how long to crouch, whether and when to double jump; on a vine how far to climb; on a
 * lantern when and which way to kick) by the height won against the time it takes, a hit costing a lot, and looks one
 * leap further from the better ones. The pick is blurred by the skill's judgement, and every press goes through the
 * Human: no sooner than a moment after the landing, with the skill's timing error, and the odd stray tap.
 */
import { MODE_CLING, MODE_RIDE, NINJA_INPUT_TAP } from "../../../src/lib/arcade/ricochetNinja";
import { moonRaceSurface, SURF_VINE, type MoonRaceState } from "../../../src/lib/arcade/moonRace";
import type { SkillBot } from "../bot";
import type { SkillLevel } from "../human";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";

const press = (t: number, a = 0): ArcadeInputEvent => ({ t, k: NINJA_INPUT_TAP, a, b: 1, c: 0, d: 0 });
const lift = (t: number): ArcadeInputEvent => ({ t, k: NINJA_INPUT_TAP, a: 0, b: -1, c: 0, d: 0 });
/** How long a finger stays down on a tap, ticks. */
const HOLD = 4;
const PACE = 3.7;
/** A plan: wait `w`, (on a vine, first hold for `h`), leap or kick towards `a`, then double jump `d` ticks later (0: none). */
interface Plan {
  w: number;
  h: number;
  a: number;
  d: number;
}
const WALL: Plan[] = [0, 3, 6, 10, 15, 24].flatMap((w) => [0, 6, 10, 14, 18].map((d) => ({ w, h: 0, a: 0, d })));
const VINE: Plan[] = [0, 15, 26, 40, 56, 70].flatMap((h) => [0, 12].map((d) => ({ w: 0, h, a: 0, d })));
const RIDE: Plan[] = [0, 8, 18, 34, 60].flatMap((w) => [-1, 1].flatMap((a) => [0, 14].map((d) => ({ w, h: 0, a, d }))));
const plansFor = (s: MoonRaceState): Plan[] => (s.mode === MODE_RIDE ? RIDE : moonRaceSurface(s) === SURF_VINE ? VINE : WALL);

function eventsOf(p: Plan, t: number, vine: boolean): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  let at = t + p.w;
  if (p.h) {
    out.push(press(at), lift(at + p.h));
    at += p.h + HOLD;
  }
  out.push(press(at, p.a), lift(at + HOLD));
  if (p.d) {
    const j = Math.max(at + (vine ? HOLD : 0) + p.d, at + HOLD + 1);
    out.push(press(j), lift(j + HOLD));
  }
  return out;
}

export const moonRaceBot: SkillBot = ({ game, seed, human }) => {
  const level = human.level as SkillLevel;
  const perfect = level === "perfect";
  const events: ArcadeInputEvent[] = [];
  const run = (s0: MoonRaceState, list: ArcadeInputEvent[]): { s: MoonRaceState; hit: boolean } => {
    let s = s0;
    const last = list[list.length - 1]!.t;
    let i = 0;
    while (!game.isOver(s)) {
      s = game.step(s, list[i]?.t === s.tick + 1 ? list[i++]! : null) as MoonRaceState;
      if (s.hits > s0.hits) return { s, hit: true };
      if (s.tick >= last && (s.mode === MODE_CLING || (s.mode === MODE_RIDE && s.ride > 60))) break;
    }
    return { s, hit: false };
  };
  const value = (s0: MoonRaceState, r: { s: MoonRaceState; hit: boolean }): number =>
    r.hit ? -300 : (r.s.y - s0.y) / 256 - PACE * (r.s.tick - s0.tick) + (r.s.ended === 2 ? 400 : 0);
  let s = game.init(seed) as MoonRaceState;
  let first = true;
  while (!game.isOver(s)) {
    if (s.mode !== MODE_CLING && s.mode !== MODE_RIDE) {
      s = game.step(s, null) as MoonRaceState;
      continue;
    }
    // The hands: a landing is seen coming, so the next press can follow it within a few ticks; a first look takes longer.
    const ready = perfect ? 3 : first ? Math.max(10, human.reactTicks()) : Math.max(1, human.reactTicks() - 12);
    first = false;
    const vine = s.mode === MODE_CLING && moonRaceSurface(s) === SURF_VINE;
    const plans = plansFor(s);
    const from = s;
    const t = s.tick + ready;
    const tried = plans.map((p) => run(from, eventsOf(p, t, vine)));
    const values = tried.map((r) => value(from, r));
    const order = values.map((_, i) => i).sort((a, b) => values[b]! - values[a]!);
    for (const i of order.slice(0, 6)) {
      const n = tried[i]!;
      if (n.hit || game.isOver(n.s)) continue;
      const nv = moonRaceSurface(n.s) === SURF_VINE && n.s.mode === MODE_CLING;
      let best = -300;
      for (const q of plansFor(n.s)) if ((q.w <= 24 && q.h !== 70) || q.w === 0) best = Math.max(best, value(n.s, run(n.s, eventsOf(q, n.s.tick + 3, nv))));
      values[i] = values[i]! + 0.6 * best;
    }
    const pick = perfect ? values.indexOf(Math.max(...values)) : Math.max(0, human.pick(values));
    const plan = plans[pick]!;
    const list = eventsOf({ ...plan, w: Math.max(0, plan.w + (perfect ? 0 : human.timingTicks())), d: plan.d ? Math.max(HOLD + 1, plan.d + (perfect ? 0 : human.timingTicks(1.2))) : !perfect && human.slip(0.5) ? human.int(HOLD + 1, 20) : 0 }, t, vine);
    // Played as pressed: a press after the landing or a hit still lands in the log, as a thumb's would.
    let i = 0;
    const last = list[list.length - 1]!.t;
    while (!game.isOver(s) && s.tick < last) {
      const e = list[i]?.t === s.tick + 1 ? list[i++]! : null;
      if (e) events.push(e);
      s = game.step(s, e) as MoonRaceState;
    }
  }
  return { events };
};

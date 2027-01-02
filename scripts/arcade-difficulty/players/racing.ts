/**
 * Apex's three drivers (2 Jan 2027). The skill-band driver (arcade-skill-bands/bots/racing.ts) sees its own car a quarter of a
 * second late and never allows for it, so it brakes on and on past the speed it wanted: even its elite one took corners at half
 * the speed they hold, and was on the gravel more than its good one. A person knows what their own pedal is doing. These drivers
 * read the same road, with the same brakes and thumb, but allow for the lag as well as their strength lets them.
 */
import { inputAt, recordInput, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { racingBalanceSpeed, racingGoTick, racingPushReady, racingTrackOf, RACING_BRAKE, RACING_INPUT_PUSH, RACING_INPUT_STICK, RACING_LAP_SEGS, RACING_LAPS, RACING_RUN_TICKS, RACING_SEG, type RacingState } from "../../../src/lib/arcade/racing";
import type { Human } from "../../arcade-skill-bands/human";
import { racingDriverInput, racingStickFor, racingV6Line } from "../../racing-oracle";
import review, { BEGINNER, GOOD, one } from "../../ranked-review/players/racing";
import { gameOf, play } from "../bands";
import type { NoSkill } from "../noSkill";
import { personFor, type Player, type Strength } from "../lib";

interface Driver {
  /** The share of a corner's speed he means to carry, how much he misjudges it by, and how late he brakes. */
  share: number;
  spread: number;
  brake: number;
  /** How much of the lag he allows for (0 none, 1 all of it), and how far out his feel for speed and place is. */
  feel: number;
  vSd: number;
  xSd: number;
  /** Ticks between thumb moves, and the steps his thumb can hold. */
  every: number;
  quant: number;
  gain: number;
  /** One corner in this many is taken far too fast. */
  slip: number;
  lane: boolean;
  push: boolean;
}
const DRIVERS: Record<Strength, Driver> = {
  beginner: { share: 0.72, spread: 0.2, brake: 0.55, feel: 0.35, vSd: 0.05, xSd: 5000, every: 9, quant: 20, gain: 0.08, slip: 0.12, lane: false, push: false },
  good: { share: 0.85, spread: 0.09, brake: 0.75, feel: 0.75, vSd: 0.02, xSd: 2500, every: 6, quant: 10, gain: 0.12, slip: 0.04, lane: false, push: true },
  master: { share: 0.96, spread: 0.03, brake: 0.9, feel: 1, vSd: 0.006, xSd: 900, every: 4, quant: 5, gain: 0.18, slip: 0.005, lane: true, push: true },
};

/** What he means to do at every segment of the race: each corner judged once, each braking point worked back from it. */
function plan(state: RacingState, d: Driver, human: Human): Int32Array {
  const track = racingTrackOf(state);
  const n = RACING_LAP_SEGS * RACING_LAPS;
  const share = new Float64Array(n).fill(d.share);
  for (let lap = 0; lap < RACING_LAPS; lap++)
    for (const c of track.corners) {
      let m = d.share * (1 + d.spread * human.normal());
      if (human.u() < d.slip) m = Math.max(m, 1.05 + 0.12 * human.u());
      m = Math.min(1.2, Math.max(0.45, m));
      for (let k = -4; k < c.len + 4; k++) share[(lap * RACING_LAP_SEGS + c.start + k + n) % n] = m;
    }
  const lim = Int32Array.from(share, (m, i) => Math.floor(racingBalanceSpeed(track.curve[i % RACING_LAP_SEGS]!) * m));
  const dec = 2 * RACING_BRAKE * d.brake * RACING_SEG;
  for (let k = 2 * n - 1; k >= 0; k--) {
    const next = lim[(k + 1) % n]!;
    lim[k % n] = Math.min(lim[k % n]!, Math.floor(Math.sqrt(next * next + dec)));
  }
  return lim;
}

export function drive(game: ReturnType<typeof gameOf>, seed: number, human: Human, d: Driver): ArcadeInputEvent[] {
  let s = game.init(seed) as RacingState;
  const profile = plan(s, d, human);
  const events: ArcadeInputEvent[] = [];
  const past: RacingState[] = [];
  let next = racingGoTick(s.rev) + human.reactTicks();
  let held = "";
  let pushAt = 0;
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const t = s.tick + 1;
    past.push(s);
    if (d.push && !s.pushAt && racingPushReady(s) && s.pedal > 0) pushAt ||= t + human.reactTicks();
    if (pushAt && (!racingPushReady(s) || s.pedal <= 0)) pushAt = 0;
    if (pushAt && t >= pushAt && !s.pushAt) recordInput(events, { t, k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0, d: 0 }, game.inputRanges);
    else if (t >= next) {
      const old = past[Math.max(0, past.length - 1 - human.lagTicks())]!;
      const feel = (a: number, b: number) => a + (b - a) * d.feel;
      const seen = { s: feel(old.s, s.s), v: Math.max(0, feel(old.v, s.v) * (1 + d.vSd * human.normal())), x: feel(old.x, s.x) + d.xSd * human.normal() };
      const ctl = racingDriverInput(s, profile, { share: d.share, brakeShare: d.brake, look: d.every, line: racingV6Line({ ...s, s: seen.s }, { lane: d.lane, pushFrom: null }), gain: d.gain }, seen);
      const hold = (v: number) => Math.max(-100, Math.min(100, Math.round(v / d.quant) * d.quant));
      const [a, b] = [hold(racingStickFor(s.rev, ctl.steer) + human.aim((100 / 60) * (46 / 64))), hold(ctl.pedal)];
      if (`${a},${b}` !== held) recordInput(events, { t, k: RACING_INPUT_STICK, a, b, c: 0, d: 0 }, game.inputRanges);
      held = `${a},${b}`;
      next = t + Math.max(1, d.every + human.int(-1, 1));
    }
    s = game.step(s, inputAt(events, t)) as RacingState;
  }
  return events;
}

/** Apex: the spare is the race clock left at the line. */
export const player: Player = (p, strength) =>
  play(p, { events: drive(gameOf(p), p.seed, personFor("racing", p.seed, strength), DRIVERS[strength]) }, (s) => (s.finishTick ? (racingGoTick(s.rev) + RACING_RUN_TICKS - s.finishTick) / 60 : null));
export const driverOf = (strength: Strength): Driver => DRIVERS[strength];

/** The ranked review's drivers with one idea (never brake), and their near relatives: a steadier hand, and other set pedals. */
export const noSkill: NoSkill = {
  ...review.rules,
  "thumb up and never brake, steer to the middle (a master's hands)": one(100, { lag: 9, every: 3, off: 4, go: 9 }),
  "three quarters throttle, never brake (a good player's hands)": one(70, GOOD),
  "half throttle, never brake (a good player's hands)": one(50, GOOD),
  "a third throttle, never brake (a good player's hands)": one(30, GOOD),
  "three quarters throttle, never brake (a beginner's hands)": one(70, BEGINNER),
};

/**
 * Slipstream. The beginner is the skill-band bot's weak rider (scripts/slipstream-bots.ts): sits in the line, never swoops.
 *
 * The good player and the master ride here instead (2 Jan 2027): the skill-band riders sat on the slowest wheel with a full
 * energy bar for most of the race whenever nobody was within 12 m ahead, which no good player does. These two race as the
 * screen teaches: recover in a wheel, attack when the bar is full enough, go for the next wheel in the picture, swoop off
 * every bend and sprint for the line. The master spends the bar down to nearly nothing, sprints as soon as the bar reaches
 * the white mark and allows for their own thumb in the dive; the good player keeps some back, goes for the line by feel and
 * times the dive more loosely. Both see only the chase camera's picture, a reaction late, and press a thumb's travel after
 * deciding (the Human's limits).
 */
import { recordInput, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import {
  slipstreamGameFor, slipstreamInBend, slipstreamSprintNeed, SS_E_MAX, SS_INPUT_RIDE, SS_INPUT_SWIPE, SS_LAP_M, SS_LAPS, SS_M, SS_RIVALS, SS_SWIPE_DOWN, SS_SWIPE_LEFT, SS_SWIPE_RIGHT, SS_SWIPE_UP,
  type SlipstreamState,
} from "../../../src/lib/arcade/slipstream";
import type { Level } from "../../../src/lib/levels/levels";
import type { Human } from "../../arcade-skill-bands/human";
import { slipstreamBotEvents } from "../../slipstream-bots";
import { cameraView, metresToExit, type Ride, type RiderView } from "../../slipstream-oracle";
import review, { hold } from "../../ranked-review/players/slipstream";
import { gameOf, play, stampOf } from "../bands";
import type { NoSkill } from "../noSkill";
import { personFor, SKILL_OF, type Player, type Strength } from "../lib";

interface Racer {
  /** Attacks with this much energy and eases off at this little. */
  hi: number;
  lo: number;
  /** Sprints for the line: as soon as the bar reaches its white mark (0), or this far out, m [least, most]. */
  finalM: readonly [number, number] | null;
  /** How far before the exit the dive is decided (their thumb lands later), and how loosely it is timed (m, sd). */
  leadM: number;
  diveSd: number;
  thinkMs: number;
  slip: number;
}
export const RACERS: Record<Exclude<Strength, "beginner">, Racer> = {
  good: { hi: 850, lo: 300, finalM: [90, 180], leadM: 4.5, diveSd: 2, thinkMs: 220, slip: 0.6 },
  master: { hi: 550, lo: 60, finalM: null, leadM: 3.9, diveSd: 0.4, thinkMs: 140, slip: 0.3 },
};

/** The race's length (slipstreamRev 1 to 3: three laps). */
const distOf = (s: SlipstreamState): number => (s.rivals as { dist?: number }).dist ?? SS_LAP_M * SS_LAPS * SS_M;

function racer(shape: Racer, human: Human) {
  const finalM = shape.finalM ? shape.finalM[0] + human.u() * (shape.finalM[1] - shape.finalM[0]) : null;
  let attack = false;
  let lead = shape.leadM;
  return (s: SlipstreamState, see: RiderView): Ride => {
    const dist = distOf(s);
    const togo = dist - s.pos;
    const lane = s.lat >= 128 ? 1 : 0;
    const ahead = Array.from({ length: SS_RIVALS }, (_, i) => see(i))
      .filter((o): o is { pos: number; lat: number; v: number } => o !== null && o.pos > s.pos && o.pos < dist)
      .sort((a, b) => a.pos - b.pos);
    const laneOf = (o: { lat: number }) => (o.lat >= 128 ? 1 : 0);
    const blocked = (l: number, m: number) => ahead.some((o) => laneOf(o) === l && o.pos - s.pos < m * SS_M);
    const home = finalM === null ? s.energy >= slipstreamSprintNeed(s) : togo <= finalM * SS_M;
    // The swoop: up in the last of the bend, down at the gold arrows.
    const toExit = metresToExit(s.pos);
    if (s.up === 0 && s.height === 0 && slipstreamInBend(s.pos) && toExit <= 24 && toExit > 13 && togo > 12 * SS_M) {
      lead = shape.leadM + shape.diveSd * human.normal();
      return { sprint: home || attack ? 1 : 0, lane, swipe: SS_SWIPE_UP };
    }
    if (s.up === 1) return toExit <= lead || toExit > 30 ? { sprint: home || attack ? 1 : 0, lane, swipe: SS_SWIPE_DOWN } : { sprint: home ? 1 : 0, lane };
    if (s.energy >= shape.hi) attack = true;
    else if (s.energy <= shape.lo) attack = false;
    if (home || attack) return { sprint: 1, lane: blocked(lane, 4) && !blocked(1 - lane, 4) ? 1 - lane : lane };
    // Recovering: onto the nearest wheel; a rival going past to a side is covered with a swipe.
    const next = ahead[0];
    if (!next || next.pos - s.pos > 14 * SS_M) return { sprint: 0, lane: 0 };
    const to = laneOf(next);
    if (to !== lane && s.cover < 0) return { sprint: 0, lane: to, swipe: to ? SS_SWIPE_RIGHT : SS_SWIPE_LEFT };
    return { sprint: 0, lane: to };
  };
}

export function raceEvents(seed: number, level: Level | null, strength: Exclude<Strength, "beginner">, human: Human, rev: number): ArcadeInputEvent[] {
  const shape = RACERS[strength];
  const rider = racer(shape, human);
  const game = slipstreamGameFor(level, rev);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  let nextThink = 1 + human.reactTicks();
  const pending: [number, Ride][] = [];
  let sent = { sprint: 0, lane: 0 };
  const was: [number, number][] = [[s.pos, s.lat]];
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    if (s.tick >= nextThink) {
      const late = Math.max(0, s.tick - human.reactTicks());
      let r = rider(s, cameraView(s, late, was[late]![0], was[late]![1]));
      if (r.sprint && human.slip(shape.slip)) r = { ...r, sprint: 0 };
      pending.push([t + human.lagTicks() + human.moveTicks(), r]);
      nextThink = s.tick + human.thinkTicks(shape.thinkMs);
    }
    let ev: ArcadeInputEvent | null = null;
    let take: Ride | null = null;
    while (pending.length && pending[0]![0] <= t) {
      take = pending.shift()![1];
      if (take.swipe) break;
    }
    if (take?.swipe) {
      ev = recordInput(events, { t, k: SS_INPUT_SWIPE, a: take.swipe, b: 0, c: 0, d: 0 }, game.inputRanges);
      if (take.swipe === SS_SWIPE_LEFT || take.swipe === SS_SWIPE_RIGHT) sent = { sprint: sent.sprint, lane: take.swipe === SS_SWIPE_RIGHT ? 1 : 0 };
    } else if (take && (take.sprint !== sent.sprint || take.lane !== sent.lane)) {
      sent = { sprint: take.sprint, lane: take.lane };
      ev = recordInput(events, { t, k: SS_INPUT_RIDE, a: take.sprint, b: take.lane, c: 0, d: 0 }, game.inputRanges);
    }
    s = game.step(s, ev);
    was.push([s.pos, s.lat]);
  }
  return events;
}

export function slipstreamRaceEvents(seed: number, level: Level, strength: Strength, rev: number): ArcadeInputEvent[] {
  const human = personFor("slipstream", seed, strength);
  const lv = level === "normal" ? null : level;
  return strength === "beginner" ? slipstreamBotEvents(seed, lv, SKILL_OF[strength], human, rev).events : raceEvents(seed, lv, strength, human, rev);
}

/** The spare is the clock left at the line. */
export const player: Player = (p, strength, level) =>
  play(p, { events: slipstreamRaceEvents(p.seed, level, strength, stampOf(p)!) }, (s) => (s.ended === 1 ? (gameOf(p).runTicks - s.endTick) / 60 : null));

/** The ranked review's riders with one rule (one touch, then the phone down), and their near relatives: drumming and set sprints. */
const drum = (a: number) => hold((_s, t) => t % Math.round(60 / a) < Math.round(30 / a));
export const noSkill: NoSkill = {
  ...review.rules,
  "sit in the line, then hold Sprint for the last two laps": hold((s) => s.pos >= 3 * SS_LAP_M * SS_M),
  "sit in the line, then hold Sprint for the last of the five laps": hold((s) => s.pos >= 4 * SS_LAP_M * SS_M),
  "sit in the line, then hold Sprint for the last half lap": hold((s) => s.pos >= 4.5 * SS_LAP_M * SS_M),
  "hold Sprint whenever the bar is over half": hold((s) => s.energy * 2 > SS_E_MAX),
  "drum on Sprint three times a second": drum(3),
  "drum on Sprint four times a second": drum(4),
  "drum on Sprint six times a second": drum(6),
};

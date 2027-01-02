/**
 * Jump Start: one thumb. Tap to jump the red arm, hold to duck the amber one. Every lap is a little faster, and later the arms
 * turn round (docs/live/party-games.md; signed: docs/design/mockups-dec-2026/party-games, tv-round, `jump`).
 *
 * The thumb crouches the figure at once; let go quickly and it springs. So a hold is a duck from the first instant, and a tap is a
 * jump. An arm that has just gone by can still be cleared for a moment: what is on the TV is a little behind the match, and a
 * player must never lose a lamp to a jump they saw themselves make.
 */
import { chance, emptySeats, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, placeWorth, seconds, shuffled, type PartySeat, type PartyState } from "./kit";

export const JUMP = {
  readyTicks: seconds(4),
  runTicks: seconds(72),
  cheerTicks: seconds(4.5),
  lamps: 3,
  /** A lap at the start and at the end, in ticks. */
  lap: [290, 138] as const,
  /** When the second arm comes, and the amber one; from when the arms turn round, and how often. */
  secondAt: seconds(11),
  amberAt: seconds(22),
  turnsAt: seconds(33),
  turnEvery: seconds(9),
  /** The arms slow, stop and go the other way over this long. */
  turnTicks: 80,
  /** A press let go within this many ticks is a jump. */
  tapTicks: 13,
  airTicks: 34,
  /** How late a jump or a duck may be. */
  grace: 12,
  stunTicks: 46,
  safeTicks: 70,
  /** Back in with one lamp after this many cleared running, until the last stretch. */
  backAfter: 6,
  lampAfter: 12,
  lastStretch: seconds(50),
} as const;
/** An angle is a whole 65,536th of a turn, times this. */
export const ARM_ONE = 256;
const TURN = 65_536 * ARM_ONE;
export const JUMP_EVENT = { jump: 1, hit: 2, out: 3, back: 4, arm: 5, turn: 6, go: 7, end: 8, lamp: 9 } as const;

export interface Jumper extends PartySeat {
  /** Where on the ring they stand, 0 up to 65,535. */
  spot: number;
  /** Ticks the button has been down, and ticks left in the air. */
  down: number;
  air: number;
  /** An arm that has gone by uncleared: 1 red, 2 amber, and ticks left to clear it. */
  due: number;
  dueFor: number;
  stun: number;
  safe: number;
  lamps: number;
  /** Cleared running, and in all, and how many have come. */
  run: number;
  cleared: number;
  came: number;
  /** When they lost their last lamp, in ticks; 0 while they have one. */
  out: number;
  /** The most of the match they lasted, for their place. */
  lasted: number;
  place: number;
}
export interface JumpState extends PartyState<Jumper> {
  part: 0 | 1 | 2;
  at: number;
  /** Where the arms are, and which way they go, 1 or -1. */
  angle: number;
  way: number;
  /** Ticks left of a turn round. */
  turning: number;
  /** 0 not there, 1 red, 2 amber: each a third of a turn on. */
  arms: [number, number, number];
}
const fresh = (): Jumper => ({ ...newPad(), spot: 0, down: 0, air: 0, due: 0, dueFor: 0, stun: 0, safe: 60, lamps: JUMP.lamps, run: 0, cleared: 0, came: 0, out: 0, lasted: 0, place: 0 });

/** How far the arms go this tick, before any turn round. */
export function armSpeed(at: number): number {
  const t = Math.min(at, JUMP.runTicks);
  const lap = JUMP.lap[0] + part(JUMP.lap[1] - JUMP.lap[0], t, JUMP.runTicks);
  return Math.floor(TURN / lap);
}
export const ducking = (p: Jumper): boolean => p.down > 0 && p.air === 0;
const clears = (p: Jumper, kind: number): boolean => (kind === 1 ? p.air > 0 : ducking(p));

function hit(s: JumpState, seat: number): void {
  const p = s.seats[seat]!;
  Object.assign(p, { due: 0, dueFor: 0, run: 0, stun: JUMP.stunTicks, safe: JUMP.safeTicks, air: 0, down: 0 });
  happened(s, JUMP_EVENT.hit, seat, 0, 0, p.lamps);
  if (!p.lamps) return;
  if (--p.lamps === 0) {
    Object.assign(p, { out: s.at, lasted: s.at });
    happened(s, JUMP_EVENT.out, seat);
  }
}
function cleared(s: JumpState, seat: number): void {
  const p = s.seats[seat]!;
  p.due = p.dueFor = 0;
  p.cleared++;
  p.run++;
  if (p.out ? p.run >= JUMP.backAfter && s.at < JUMP.lastStretch : p.lamps < JUMP.lamps && p.run % JUMP.lampAfter === 0) {
    happened(s, p.out ? JUMP_EVENT.back : JUMP_EVENT.lamp, seat);
    Object.assign(p, { lamps: p.lamps + 1, out: 0, run: 0 });
  }
}

const LENGTH = JUMP.readyTicks + JUMP.runTicks + JUMP.cheerTicks;
export const jumpStart = partySim<JumpState>({
  id: "jumpstart",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: JUMP.readyTicks + JUMP.lastStretch,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, angle: 0, way: 1, turning: 0, arms: [1, 0, 0] }),
  step(prev, turn) {
    const { s, news } = partyTurn<Jumper, JumpState>(prev, turn, fresh);
    s.arms = [...s.arms];
    if (s.tick === 1) {
      const seats = shuffled(s, news.fresh);
      const first = chance(s, 65_536);
      seats.forEach((seat, i) => (s.seats[seat]!.spot = (first + Math.floor((65_536 * i) / seats.length)) % 65_536));
      // The first arm starts just past somebody, so everybody has most of a lap to watch it come.
      s.angle = ((first + 2_000) % 65_536) * ARM_ONE;
    } else for (const seat of news.fresh) {
      // A latecomer: in the widest gap, a lamp down.
      const spots = s.seats.flatMap((p, i) => (p && i !== seat ? [p.spot] : [])).sort((a, b) => a - b);
      const gaps = spots.map((a, i) => ((spots[(i + 1) % spots.length]! - a + 65_536) % 65_536 || 65_536));
      const widest = gaps.indexOf(Math.max(...gaps));
      Object.assign(s.seats[seat]!, { spot: ((spots[widest] ?? 0) + Math.floor((gaps[widest] ?? 0) / 2)) % 65_536, lamps: 2, safe: 200 });
    }
    for (const seat of news.back) Object.assign(s.seats[seat]!, { safe: 120, due: 0, dueFor: 0 });
    s.at++;
    for (const [i, p] of s.seats.entries()) {
      if (!p?.here) continue;
      if (p.safe) p.safe--;
      if (p.stun) {
        p.stun--;
        p.down = 0;
        continue;
      }
      if (p.air) p.air--;
      // Down at once; let go soon, and up.
      const was = p.down;
      p.down = p.held && !p.air && (was > 0 || news.pressed[i]) ? was + 1 : 0;
      if ((news.released[i] || (!p.held && was > 0)) && !p.air && was <= JUMP.tapTicks) {
        p.air = JUMP.airTicks;
        happened(s, JUMP_EVENT.jump, i);
      }
    }
    if (s.part === 0) {
      if (s.at >= JUMP.readyTicks) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, JUMP_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 2) return s;
    if (s.at === JUMP.secondAt || s.at === JUMP.amberAt) {
      // A new arm joins behind the others, a third of a turn on.
      s.arms[s.at === JUMP.secondAt ? 1 : 2] = s.at === JUMP.secondAt ? 1 : 2;
      happened(s, JUMP_EVENT.arm, -1, 0, 0, s.at === JUMP.secondAt ? 1 : 2);
    }
    if (s.at >= JUMP.turnsAt && (s.at - JUMP.turnsAt) % JUMP.turnEvery === 0 && s.at < JUMP.runTicks - 200) {
      s.turning = JUMP.turnTicks;
      happened(s, JUMP_EVENT.turn, -1);
    }
    let speed = armSpeed(s.at);
    if (s.turning) {
      const half = JUMP.turnTicks / 2;
      speed = part(speed, Math.abs(s.turning - half), half);
      if (--s.turning === half) s.way = -s.way;
    }
    const before = s.angle;
    s.angle = (((s.angle + s.way * speed) % TURN) + TURN) % TURN;
    s.arms.forEach((kind, k) => {
      if (!kind) return;
      const from = Math.floor((before + (k * TURN) / 3) / ARM_ONE) % 65_536;
      for (const [i, p] of s.seats.entries()) {
        if (!p?.here) continue;
        const ahead = s.way > 0 ? (p.spot - from + 65_536) % 65_536 : (from - p.spot + 65_536) % 65_536;
        if (ahead === 0 || ahead * ARM_ONE > speed || p.safe) continue;
        p.came++;
        // Nobody is steering: it keeps out of the way now and then, and no better.
        if (clears(p, kind) || (onItsOwn(p) && chance(s, 2) === 0)) cleared(s, i);
        else Object.assign(p, { due: kind, dueFor: JUMP.grace });
      }
    });
    for (const [i, p] of s.seats.entries()) {
      if (!p?.here || !p.due) continue;
      if (clears(p, p.due)) cleared(s, i);
      else if (--p.dueFor <= 0) hit(s, i);
    }
    const all = s.seats.flatMap((p) => (p ? [p] : []));
    const left = all.filter((p) => p.here && !p.out).length;
    if (s.at >= JUMP.runTicks || (s.at > JUMP.lastStretch && left <= 1)) {
      // In order of who lasted: the lamps left settle it between those still in.
      const until = all.map((p) => (p.out ? p.lasted : p.here ? 1_000_000 + p.lamps : p.lasted));
      all.forEach((p, i) => (p.place = placeWorth(1 + until.filter((u) => u > until[i]!).length, all.length, 70)));
      Object.assign(s, { part: 2, at: 0 });
      happened(s, JUMP_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= JUMP.cheerTicks,
  won: (s) => s.part === 2,
  marks: (s) => [s.part, ...s.arms, ...s.seats.map((p) => (p ? p.cleared * 100 + p.lamps : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Cleared", points: p.came ? part(70, p.cleared, p.came) : 0, most: 70 },
      { name: "Lamps left", points: p.lamps * 20, most: 60 },
      { name: "Lasting", points: p.place, most: 70 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.angle, s.way, s.turning, ...s.arms,
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.spot, p.down, p.air, p.due, p.dueFor, p.stun, p.safe, p.lamps, p.run, p.cleared, p.came, p.out, p.lasted, p.place] : [-1])),
  ],
});

/**
 * The TV party games' shared sim kit (docs/live/party-games.md): what every game a whole room plays on one field needs and no
 * game should write again. The pad a phone holds, comings and goings, a line that has gone quiet, chance, circles that meet,
 * and points into places. Each game is a `PartySim`: a live crowd game (../../crowd/game.ts) that can also say what its score
 * is made of.
 *
 * The arcade engine's rules hold: 60 ticks a second, whole numbers only, chance seeded and carried in the state, `step` never
 * changes the state it is given. The live Worker bundles this, so nothing here draws or knows a player's look or name.
 */
import { isqrt, rngBelow } from "@/lib/arcade/engine";
import { CROWD_SEATS, type CrowdGame, type CrowdTurn } from "../../crowd/game";

/** One unit of a party field: a figure stands two tall. Places are whole 65,536ths of it, speeds the same a tick. */
export const UNIT = 65_536;
/** Units a second, as a speed a tick. */
export const perSecond = (units: number): number => Math.round((units * UNIT) / 60);
export const seconds = (s: number): number => Math.round(s * 60);

/** The stick's reach each way, as sent. */
export const PAD_REACH = 16;
export const PAD_PICKS = 63;
/**
 * The one input: the whole pad as it is now, never a change to it, so one that is lost or late leaves nothing wrong. `a`, `b`
 * the stick (b down the screen), `c` the button held, `d` a game's own pick.
 */
export const PARTY_INPUT = { k: 1, a: [-PAD_REACH, PAD_REACH], b: [-PAD_REACH, PAD_REACH], c: [0, 1], d: [0, PAD_PICKS] } as const;
/** A phone says its pad again this often even when nothing moved, so the field can tell a still thumb from a lost line, ms. */
export const PAD_AGAIN_MS = 500;
/** No word of a pad for this long and the figure looks after itself until the player is back, ticks. */
export const PAD_QUIET_TICKS = 78;
/** How late an input may be and still count on its own tick. Short, so the TV is close behind the thumb. */
export const PARTY_DELAY_TICKS = 8;
/** How far behind now the TV draws a party game, ticks: nearly everything in the picture is settled by then. */
export const PARTY_TV_TICKS = 15;

export interface PartySeat {
  /** 1 while the seat is in the match; 0 once its line has been gone for ten seconds, or the player has left. */
  here: number;
  /** The stick, the button and the pick, as last said. */
  px: number;
  py: number;
  held: number;
  pick: number;
  /** Ticks since the phone last said anything. */
  quiet: number;
}
/** Something that happened, for the picture and the sounds: [kind, tick, seat or -1, x, y, a number of its own]. */
export type PartyEvent = [kind: number, tick: number, seat: number, x: number, y: number, n: number];

export interface PartyState<P extends PartySeat = PartySeat> {
  tick: number;
  rng: number;
  /** How many the field was laid out for. */
  n: number;
  seats: (P | null)[];
  /** What happened lately, newest last. Never read by the rules. */
  events: PartyEvent[];
}
/** One part of a score, as the result lists it. */
export interface PartyPart {
  name: string;
  points: number;
  most: number;
}
export interface PartySim<S extends PartyState = PartyState> extends CrowdGame<S> {
  /** What a seat's score is made of: whole numbers whose mosts come to 200. */
  parts(state: S, seat: number): PartyPart[];
  /** True while nobody may be told how the match stands, in a game where that is a secret: every seat reads as level on nought. */
  hush?(state: S): boolean;
}
export type AnyPartySim = PartySim<PartyState>;

/** How long something that happened stays in the state: long enough for a screen that joins late or draws behind. */
const EVENT_TICKS = 120;
export const happened = (s: PartyState, kind: number, seat: number, x = 0, y = 0, n = 0): void => void s.events.push([kind, s.tick, seat, x, y, n]);

export interface PartyNews {
  /** Seats whose button went down or came up on this tick. */
  pressed: boolean[];
  released: boolean[];
  /** Seats that came in for the first time, and that came back. */
  fresh: number[];
  back: number[];
  gone: number[];
}

/**
 * The next state, ready for the game to play on: a copy, its seats copied too, the pads as just said and the comings and goings
 * done. `make` gives a new seat; the game places it.
 */
export function partyTurn<P extends PartySeat, S extends PartyState<P>>(prev: S, { inputs, enter, leave }: CrowdTurn, make: (s: S, seat: number) => P): { s: S; news: PartyNews } {
  const s: S = { ...prev, tick: prev.tick + 1, seats: prev.seats.map((p) => p && { ...p }), events: prev.events.filter(([, t]) => t > prev.tick - EVENT_TICKS) };
  const news: PartyNews = { pressed: Array<boolean>(CROWD_SEATS).fill(false), released: Array<boolean>(CROWD_SEATS).fill(false), fresh: [], back: [], gone: [] };
  if (s.tick === 1) s.n = Math.max(2, enter.length);
  for (const seat of enter) {
    const old = s.seats[seat];
    if (old) Object.assign(old, { here: 1, quiet: 0, px: 0, py: 0, held: 0 });
    else s.seats[seat] = make(s, seat);
    (old ? news.back : news.fresh).push(seat);
  }
  for (const seat of leave) {
    const p = s.seats[seat];
    if (!p) continue;
    Object.assign(p, { here: 0, px: 0, py: 0, held: 0 });
    news.gone.push(seat);
  }
  for (let seat = 0; seat < CROWD_SEATS; seat++) {
    const p = s.seats[seat];
    if (!p || !p.here) continue;
    const e = inputs[seat];
    if (!e) {
      // Its line may be down. A button left held is let go, so nothing is set off for a player who can't see it.
      if (++p.quiet === PAD_QUIET_TICKS) Object.assign(p, { px: 0, py: 0, held: 0 });
      continue;
    }
    p.quiet = 0;
    news.pressed[seat] = e.c === 1 && p.held === 0;
    news.released[seat] = e.c === 0 && p.held === 1;
    Object.assign(p, { px: e.a, py: e.b, held: e.c, pick: e.d });
  }
  return { s, news };
}
export const emptySeats = <P>(): (P | null)[] => Array.from({ length: CROWD_SEATS }, () => null);
export const newPad = (): PartySeat => ({ here: 1, px: 0, py: 0, held: 0, pick: 0, quiet: 0 });
/** Whether the figure is looking after itself. */
export const onItsOwn = (p: PartySeat): boolean => p.quiet >= PAD_QUIET_TICKS;

/** A whole number from 0 up to `bound`, from the state's own chance. */
export function chance(s: { rng: number }, bound: number): number {
  const out = rngBelow(s.rng, bound);
  s.rng = out.state;
  return out.value;
}
/** The seats there are, in an order of chance. */
export function shuffled(s: { rng: number }, list: readonly number[]): number[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = chance(s, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** a × b ÷ c, whole, toward nought. Safe while a × b stays under 2^53. */
export const part = (a: number, b: number, c: number): number => Math.trunc((a * b) / c);
export const far = (x: number, y: number): number => isqrt(x * x + y * y);
/** The stick as a speed, its full push `most`. A corner isn't faster than a side. */
export function wanted(p: PartySeat, most: number): [number, number] {
  const long = Math.max(PAD_REACH, far(p.px, p.py));
  return [part(p.px, most, long), part(p.py, most, long)];
}
/** (x, y) made no longer than `most`. */
export function within(x: number, y: number, most: number): [number, number] {
  const long = far(x, y);
  return long <= most ? [x, y] : [part(x, most, long), part(y, most, long)];
}
/** (x, y) made exactly `long`; straight down the screen when it has no way of its own. */
export function along(x: number, y: number, long: number): [number, number] {
  const now = far(x, y);
  return now ? [part(x, long, now), part(y, long, now)] : [0, long];
}

export interface Body { x: number; y: number }
/** Figures closer than `reach` edge apart, each by a `share`th of the overlap a tick. From where everybody stood, so no seat has an edge. */
export function edgeApart(bodies: readonly Body[], reach: number, share: number): void {
  const xs = bodies.map((b) => b.x);
  const ys = bodies.map((b) => b.y);
  const n = bodies.length;
  for (let k = 0; k < n; k++) {
    const p = bodies[k]!;
    for (let i = 0; i < n; i++) {
      if (i === k) continue;
      const dx = xs[k]! - xs[i]!;
      const dy = ys[k]! - ys[i]!;
      // Most are nowhere near, which needs no root.
      if (dx >= reach || dx <= -reach || dy >= reach || dy <= -reach) continue;
      const gap = far(dx, dy);
      if (gap >= reach) continue;
      const [ox, oy] = gap ? along(dx, dy, part(reach - gap, 1, share)) : [k < i ? 900 : -900, 0];
      p.x += ox;
      p.y += oy;
    }
  }
}
/** How far angle `b` is from angle `a`, the short way: -32,768 up to 32,767. */
export const turnOf = (a: number, b: number): number => ((((b - a + 32_768) % 65_536) + 65_536) % 65_536) - 32_768;

/** A running figure's speed, eased toward its stick: `grip` 1,024ths of the way a tick. */
export function steer(p: PartySeat & { vx: number; vy: number }, most: number, grip: number, [gx, gy]: readonly [number, number] = wanted(p, most)): void {
  p.vx += part(gx - p.vx, grip, 1024);
  p.vy += part(gy - p.vy, grip, 1024);
}
export const clamp = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, v));

/** 1 for the most points, shared when level; 0 for a seat nobody plays. */
export function placesOf(points: readonly number[], plays: readonly boolean[]): number[] {
  return points.map((mine, seat) => (plays[seat] ? 1 + points.filter((other, i) => plays[i] && other > mine).length : 0));
}
/** The share of `most` a place among `n` is worth: all for first, none for last. */
export const placeWorth = (place: number, n: number, most: number): number => (n <= 1 ? most : Math.max(0, Math.floor((most * (n - place)) / (n - 1))));

/** Whoever has the most points at the end: one seat, or those level. */
export const winnersOf = <S extends PartyState>(game: PartySim<S>, s: S): number[] => game.standing(s).places.flatMap((place, seat) => (place === 1 ? [seat] : []));

/** What the crowd contract asks of every party game alike: the score is the parts' sum, and the most points wins. */
export function partySim<S extends PartyState>(game: Omit<PartySim<S>, "delayTicks" | "late" | "inputRanges" | "standing">): PartySim<S> {
  const total = (s: S, seat: number): number => (s.seats[seat] ? game.parts(s, seat).reduce((sum, p) => sum + p.points, 0) : 0);
  return {
    ...game,
    delayTicks: PARTY_DELAY_TICKS,
    // Every pad is played, one a tick: a button tapped and let go inside one message is still a tap.
    late: "queue",
    inputRanges: [PARTY_INPUT],
    standing: (s) => {
      const points = s.seats.map((_, seat) => (game.hush?.(s) ? 0 : total(s, seat)));
      return { points, places: placesOf(points, s.seats.map(Boolean)) };
    },
  };
}
/** The pad's numbers for the checksum. */
export const padSums = (p: PartySeat): number[] => [p.here, p.px, p.py, p.held, p.pick, p.quiet];

/**
 * Attack, the same for every live game that has it (docs/live/attack/README.md; Trade, Joe's choice, 2 Jan 2027): playing well
 * sends something to one rival, who sees it coming and can take it off by playing well themselves.
 *
 * A game supplies three things: what counts as good play (how much each thing is worth), what is sent (what a hit does when it
 * lands), and how it is drawn arriving. The rest is here, and no game changes it alone: the warning, the answer, the caps, the
 * rest between hits, and who is hit in a room of more than two. live-attack-kit-check holds every game to it (its players are in
 * scripts/live-attack-users.ts).
 *
 * Pure and whole numbers only: it runs inside a live game's rules, on the server, on both phones and in the replay. A player's
 * own lane is changed only by their own play and by what was sent at least a warning ago, so on their own phone it is never corrected.
 */
export interface AttackRules {
  /** How long a hit is seen before it can land, ticks. At least twice the game's settling delay (`checkAttack`). */
  warn: number;
  /** Once due it waits for a moment between moves, this long at most. */
  grace: number;
  /** The most that lands at once, and the ticks before any more may. */
  most: number;
  rest: number;
  /** The most that can wait for one player; anything over is lost. */
  holds: number;
  /** Good play straight after good play is worth this much more, from the second on. */
  streak: number;
}
export const ATTACK: AttackRules = { warn: 180, grace: 120, most: 4, rest: 120, holds: 8, streak: 1 };

/** A hit on its way: how much, the tick it is due, and the seat that sent it. */
export interface Hit {
  n: number;
  at: number;
  from: number;
}
/** One player's side of it, kept in the game's state. */
export interface AttackLane {
  /** Oldest first. */
  waiting: readonly Hit[];
  /** Nothing lands before this tick. */
  rested: number;
  /** Good plays in a row. */
  streak: number;
  /** Totals: sent out, taken off, landed on this player, and aimed at them (which decides who is hit next). */
  sent: number;
  answered: number;
  landed: number;
  aimed: number;
}
export const NO_ATTACK: AttackLane = { waiting: [], rested: 0, streak: 0, sent: 0, answered: 0, landed: 0, aimed: 0 };

export const waitingIn = (lane: Pick<AttackLane, "waiting">): number => lane.waiting.reduce((n, h) => n + h.n, 0);

/** Throws for a game whose line could be felt: a hit has to be known to both phones well before it lands. */
export function checkAttack(rules: AttackRules, delayTicks: number): AttackRules {
  if (rules.warn < 2 * delayTicks) throw new Error("attack: the warning must be at least twice the settling delay, or a player's own side could be corrected");
  return rules;
}

/**
 * Good play worth `worth` (before the streak): first it takes off what is coming, oldest first; what is over is to be sent.
 * `worth` 0 still keeps a streak going.
 */
export function attackPlay(lane: AttackLane, worth: number, rules: AttackRules = ATTACK): { lane: AttackLane; send: number } {
  const streak = lane.streak + 1;
  const all = worth + (streak > 1 ? rules.streak : 0);
  let left = all;
  const waiting = lane.waiting.flatMap((h) => {
    const take = Math.min(left, h.n);
    left -= take;
    return take === h.n ? [] : take ? [{ ...h, n: h.n - take }] : [h];
  });
  return { lane: { ...lane, streak, waiting, answered: lane.answered + all - left, sent: lane.sent + left }, send: left };
}

/** A move that was no good play ends the streak. */
export const attackMiss = (lane: AttackLane): AttackLane => (lane.streak ? { ...lane, streak: 0 } : lane);

/** `n` sent by seat `from` on this tick joins the player's queue, as much as it holds. */
export function attackComes(lane: AttackLane, n: number, from: number, tick: number, rules: AttackRules = ATTACK): AttackLane {
  if (n <= 0) return lane;
  const fits = Math.min(n, rules.holds - waitingIn(lane));
  return { ...lane, aimed: lane.aimed + n, waiting: fits > 0 ? [...lane.waiting, { n: fits, at: tick + rules.warn, from }] : lane.waiting };
}

/**
 * What lands now, 0 for nothing. `between`: the player is between moves. `room`: the most this player can take without the hit
 * alone ending their run (the game's own measure); what has no room goes on waiting, and is never forced.
 */
export function attackDue(lane: AttackLane, tick: number, between: boolean, room: number, rules: AttackRules = ATTACK): number {
  const next = lane.waiting[0];
  if (!next || next.at > tick || lane.rested > tick || (!between && tick < next.at + rules.grace)) return 0;
  return Math.max(0, Math.min(next.n, rules.most, room));
}
/** `n` (from `attackDue`) has landed. */
export function attackLands(lane: AttackLane, n: number, tick: number, rules: AttackRules = ATTACK): AttackLane {
  const [next, ...others] = lane.waiting;
  if (!next || n <= 0) return lane;
  return { ...lane, rested: tick + rules.rest, landed: lane.landed + n, waiting: n === next.n ? others : [{ ...next, n: next.n - n }, ...others] };
}

/** Who seat `me`'s next hit goes to: whoever still in has had the least aimed at them, ties to the next seat round. Null when nobody is left. */
export function attackTarget(seats: readonly { lane: AttackLane; in: boolean }[], me: number): number | null {
  let best: number | null = null;
  for (let i = 1; i < seats.length; i++) {
    const j = (me + i) % seats.length;
    if (seats[j]!.in && (best === null || seats[j]!.lane.aimed < seats[best]!.lane.aimed)) best = j;
  }
  return best;
}

/** Every number of it, for a game's checksum. */
export const attackSums = (l: AttackLane): number[] => [l.rested, l.streak, l.sent, l.answered, l.landed, l.aimed, l.waiting.length, ...l.waiting.flatMap((h) => [h.n, h.at, h.from])];

/** For a screen: what is coming to a player, and how long until the next of it may land (1 just sent, 0 due). */
export function attackSeen(lane: AttackLane, time: number, rules: AttackRules = ATTACK): { n: number; share: number; seconds: number; from: number } | null {
  const next = lane.waiting[0];
  if (!next) return null;
  const left = Math.max(0, Math.max(next.at, lane.rested) - time);
  return { n: waitingIn(lane), share: Math.min(1, left / rules.warn), seconds: Math.ceil(left / 60), from: next.from };
}

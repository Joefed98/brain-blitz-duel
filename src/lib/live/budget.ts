/**
 * The live channels' message budget (stage 3 PR 1, 30 Nov 2026; docs/live/README.md, the gallery's "Messages and cost").
 * Supabase's Pro plan allows about 500 Realtime messages a second across the whole project, and its docs don't say
 * whether a broadcast to 15 listeners counts once or 15 times, so every figure here budgets for the worst case (every
 * delivery counted). A sender's rate falls as the room grows; Follow streams count in the same room budget. Pure.
 *
 * Joe's agreed rate (planning review, 30 Nov 2026): 1 send a second per player in rooms of up to 4, stepping down as rooms
 * grow so each player's traffic stays the same. A player sends 1 and receives (players − 1) packets for every one each
 * other player sends, so at 4 / players sends a second each, every player in any room accounts for 4 messages a second:
 * about 125 people at once inside Pro's ~500 a second.
 */

/** Messages a second each player accounts for (sent and received): the budget every room size is held to. */
export const PER_PLAYER_MESSAGES = 4;

/** Live packets a second each sender sends, by players in the room: 1 up to 4 players, then 4 ÷ players. */
export function liveHz(players: number): number {
  return players <= PER_PLAYER_MESSAGES ? 1 : PER_PLAYER_MESSAGES / players;
}

/** A ranked race between two (2 Jan 2027, rival/): two sends a second each, so each still accounts for the same 4 messages. */
export const RANKED_RACE_HZ = PER_PLAYER_MESSAGES / 2;

/** A followed player sends its new inputs this often while at least one finished player follows it. */
export const FOLLOW_BATCH_MS = 1_000;
export const FOLLOW_HZ = 1000 / FOLLOW_BATCH_MS;
/** The followed phone stops streaming this long after its last watcher goes. */
export const FOLLOW_LINGER_MS = 5_000;
/** A watcher plays the followed game this far behind the newest input, so it runs smoothly. */
export const FOLLOW_BUFFER_MS = 1_500;

/**
 * The worst case a room puts through Realtime each second: every live packet delivered to every other player, plus
 * one Follow stream to each finished player (each watcher follows one player, on that player's own topic).
 */
export function roomDeliveriesPerSecond(players: number, finished: number): number {
  const live = liveHz(players) * players * (players - 1);
  const follow = FOLLOW_HZ * Math.max(0, Math.min(finished, players - 1));
  return live + follow;
}

/** The slowest a sender goes after backing off (below a 16-player room's 0.25). */
export const MIN_HZ = 0.125;
/** After a quiet spell this long the rate climbs back a step. */
export const RECOVER_AFTER_MS = 30_000;
export const RECOVER_STEP = 1.25;

/**
 * A sender's rate: it halves each time Supabase answers "too many messages" (never below MIN_HZ) and climbs back by
 * RECOVER_STEP after RECOVER_AFTER_MS without one, up to the room's rate.
 */
export class RateGovernor {
  private hz: number;
  private lastLimitAt = -Infinity;
  private lastStepAt = -Infinity;
  constructor(private base: number) {
    this.hz = base;
  }
  get rate(): number {
    return this.hz;
  }
  /** The room changed size: a new base (the current rate never rises above it). */
  setBase(base: number): void {
    this.base = base;
    this.hz = Math.min(this.hz, base);
  }
  limited(nowMs: number): void {
    this.hz = Math.max(MIN_HZ, this.hz / 2);
    this.lastLimitAt = nowMs;
    this.lastStepAt = nowMs;
  }
  tick(nowMs: number): void {
    if (this.hz >= this.base) return;
    if (nowMs - this.lastLimitAt < RECOVER_AFTER_MS || nowMs - this.lastStepAt < RECOVER_AFTER_MS) return;
    this.hz = Math.min(this.base, this.hz * RECOVER_STEP);
    this.lastStepAt = nowMs;
  }
  /** Milliseconds between sends at the current rate. */
  get intervalMs(): number {
    return Math.round(1000 / this.hz);
  }
}

/** A rival not heard from for this long is drawn as a hollow ring where it was last seen. */
export const STALE_MS = 2_500;
/** This phone's own channel down this long: the strip says "Live paused". */
export const PAUSED_AFTER_MS = 3_000;
/** Waits before each try to rejoin a dropped channel (then the last one, repeated). */
export const RESUBSCRIBE_BACKOFF_MS: readonly number[] = [1_000, 2_000, 4_000, 8_000];

export function resubscribeDelay(attempt: number): number {
  return RESUBSCRIBE_BACKOFF_MS[Math.min(Math.max(0, attempt), RESUBSCRIBE_BACKOFF_MS.length - 1)]!;
}

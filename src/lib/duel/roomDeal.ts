/**
 * The deal for a room saved with settings (roomSettings.ts; 31 Oct 2026). Rooms without settings keep
 * selection.ts `pickRoundOrder` exactly; the daily and challenges never come here.
 *
 * Everything runs on the room seed, so one seed (and the host's history) always deals the same room:
 *  1. Shares: the rounds are shared between the picks as evenly as possible (counts differ by at most 1);
 *     which picks take the extra rounds is seeded. A pick never takes more rounds than it has games.
 *  2. Order: a seeded shuffle of those shares, mixed through the picks (never grouped), with no pick in two
 *     rounds running wherever the shares allow it (a seeded greedy order when no shuffle of them can).
 *  3. Games: within a pick no game repeats until every one of its games has been played in this room;
 *     the host's last three rooms' games are weighted down and the last room's skipped while a pick has
 *     enough others (selection.ts' rule).
 *  4. The Joulz final round (25 Dec 2026; roomSettings.ts `joulz`): with the switch on and any arcade pick, 1–3 deal one
 *     round fewer from the picks without their Joulz games, and the last round is a Joulz game drawn on its own stream of
 *     the room seed (3's rule for the host's recent rooms). Off: 1–3 from the picks without them. A room saved before
 *     the switch (none stored) deals 1–3 as it always did. `roomPreJoulzFinal` (dealEra.ts) deals every room that way.
 *  5. A ranked match (`ranked`; rankedRoster.ts, 1 Jan 2027) deals only Ranked's games. Its categories hold from 2 to 9 of them, so
 *     1 draws the categories by how many they hold: an even draw would deal the 2-game ones' games about four times as often.
 *     Still no category twice before every one has a round. Rooms, the Daily and tournaments never come this way.
 *  6. A room saved before Hit Me, Past Lives, Return to Sender and Flail were dealt (2 Jan 2027) deals 1–4 without them.
 */
import { drawnFrom } from "@/lib/party/kind";
import { PUZZLE_REGISTRY, isRanked } from "./catalogue";
import { dealPinned } from "./dealEra";
import { shuffled, weightedPick, withSeededRandom } from "./random";
import {
  clampRounds,
  endsOnJoulz,
  inRoomsEra,
  joulzFinalTypes,
  orderPicks,
  pickTypes,
  roomPickTypes,
  type RoomPick,
  type RoomSettings,
} from "./roomSettings";
import {
  EXCLUDE_MIN_ALTERNATIVES,
  RECENT_WEIGHTS,
  recencyWeight,
  seededRng,
  type RecentRounds,
} from "./selection";
import type { PuzzleType } from "./types";

/** Keeps each stage's random stream separate (and apart from the legacy deal's streams). */
const SHARE_SALT = 0x3c0f_fe11;
const ORDER_SALT = 0x6e4d_a1c3;
const GAME_SALT = 0x1b5e_77a9;
const JOULZ_SALT = 0x52c7_0f3d;
/** Shuffles tried before the greedy order. */
const SHUFFLE_TRIES = 4000;

export interface RoomDeal {
  /** Each round's pick, in play order ("joulz" for a Joulz final round). */
  picks: (RoomPick | "joulz")[];
  /** Each round's game. */
  types: PuzzleType[];
}

/** Rounds per pick: as even as the picks' game counts allow, extras on seeded picks. */
export function dealShares(
  picks: readonly RoomPick[],
  rounds: number,
  seed: number,
  /** How many games a pick has to give. */
  gamesOf: (pick: RoomPick) => number = (p) => pickTypes(p, picks).length,
  /** How likely a pick is to take an extra round, beside the others. Left out: all alike. */
  weightOf?: (pick: RoomPick) => number,
): Map<RoomPick, number> {
  const rng = seededRng((seed ^ SHARE_SALT) >>> 0);
  const shares = new Map<RoomPick, number>(picks.map((p) => [p, 0]));
  let left = rounds;
  while (left > 0) {
    const open = picks.filter((p) => shares.get(p)! < gamesOf(p));
    if (!open.length) break;
    const low = Math.min(...open.map((p) => shares.get(p)!));
    const lowest = open.filter((p) => shares.get(p) === low);
    if (left >= lowest.length) {
      for (const p of lowest) shares.set(p, low + 1);
      left -= lowest.length;
      continue;
    }
    const pool = [...lowest];
    for (; left > 0; left--) {
      const p = pool.splice(weightOf ? weightedIndex(pool.map(weightOf), rng()) : Math.floor(rng() * pool.length), 1)[0]!;
      shares.set(p, shares.get(p)! + 1);
    }
  }
  return shares;
}

/** The index `at` (0 to 1) falls on, each as wide as its weight. */
function weightedIndex(weights: readonly number[], at: number): number {
  let left = at * weights.reduce((a, w) => a + w, 0);
  const i = weights.findIndex((w) => (left -= w) < 0);
  return i < 0 ? weights.length - 1 : i;
}

const noRunning = (order: readonly RoomPick[]) =>
  order.every((p, i) => i === 0 || p !== order[i - 1]);

/** A seeded order of the shares with no pick twice running where that is possible. */
export function dealOrder(shares: ReadonlyMap<RoomPick, number>, seed: number): RoomPick[] {
  const rng = seededRng((seed ^ ORDER_SALT) >>> 0);
  const pool: RoomPick[] = [];
  for (const [p, n] of shares) for (let k = 0; k < n; k++) pool.push(p);
  const most = Math.max(0, ...shares.values());
  // Possible only when the largest share is at most one more than all the others together.
  const possible = most <= pool.length - most + 1;
  if (pool.length > 1 && possible)
    for (let attempt = 0; attempt < SHUFFLE_TRIES; attempt++) {
      const order = [...pool];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [order[i], order[j]] = [order[j]!, order[i]!];
      }
      if (noRunning(order)) return order;
    }
  // Greedy: the pick with the most rounds left that didn't just play (ties seeded).
  const left = new Map(shares);
  const order: RoomPick[] = [];
  while (order.length < pool.length) {
    const prev = order[order.length - 1];
    const live = [...left].filter(([, n]) => n > 0);
    const others = live.filter(([p]) => p !== prev);
    const from = others.length ? others : live;
    const top = Math.max(...from.map(([, n]) => n));
    const best = from.filter(([, n]) => n === top).map(([p]) => p);
    const p = best[Math.floor(rng() * best.length)]!;
    order.push(p);
    left.set(p, left.get(p)! - 1);
  }
  return order;
}

/** The room's rounds from its settings. */
export function dealRoomRounds(
  asked: RoomSettings,
  options: { seed: number; recent?: RecentRounds },
): RoomDeal {
  // A room saved before the four games of 2 Jan 2027 deals without them (roomSettings.ts `beforeJan2`). A Party or Mixed room always
  // has an ordinary game under each of its rounds (party/kind.ts); any other room's settings are its own.
  return inRoomsEra(asked, () => dealRounds(drawnFrom(asked), options));
}

function dealRounds(settings: RoomSettings, options: { seed: number; recent?: RecentRounds }): RoomDeal {
  const joulz = dealPinned("roomPreJoulzFinal") ? undefined : settings.joulz;
  const picks = orderPicks(settings.picks);
  if (joulz === undefined) return dealPicks(settings, undefined, clampRounds(settings.rounds, livePicks(settings, undefined)), options);
  return dealWithJoulz({ ...settings, picks, joulz }, clampRounds(settings.rounds, picks, joulz), options);
}

/** A room under the Joulz switch, at exactly `rounds` rounds (exported for joulz-finale-check's one-round room). */
export function dealWithJoulz(
  settings: RoomSettings & { joulz: boolean },
  rounds: number,
  options: { seed: number; recent?: RecentRounds },
): RoomDeal {
  if (rounds < 1 || !endsOnJoulz(settings.picks, settings.joulz)) return dealPicks(settings, settings.joulz, rounds, options);
  const before = dealPicks(settings, settings.joulz, rounds - 1, options);
  const recent = (options.recent ?? []).slice(0, RECENT_WEIGHTS.length);
  const all = joulzFinalTypes();
  const rested = all.filter((t) => !(recent[0]?.includes(t) && all.length - 1 >= EXCLUDE_MIN_ALTERNATIVES));
  const last = withSeededRandom((options.seed ^ JOULZ_SALT) >>> 0, () => weightedPick(rested.length ? rested : all, (t) => recencyWeight(t, recent)));
  return { picks: [...before.picks, "joulz"], types: [...before.types, last] };
}

/** A pick's games in this room: its pool's (rated play), under the room's Joulz switch. */
function gamesIn(settings: RoomSettings, joulz: boolean | undefined) {
  // A rated pool (roomSettings.ts `pool`) keeps a pick's games to that pool; without one, every game as before.
  const pool = settings.pool;
  const inPool = (t: PuzzleType) => !pool || (PUZZLE_REGISTRY[t].category === "arcade") === (pool === "arcade");
  // A ranked match keeps to the games Ranked deals (rankedRoster.ts, catalogue.ts isRanked).
  const typesOf = (p: RoomPick, ps: readonly RoomPick[]) =>
    roomPickTypes(p, ps, joulz).filter((t) => inPool(t) && (!settings.ranked || isRanked(t)));
  return typesOf;
}

/** The picks with a game to deal, in their stored order. */
function livePicks(settings: RoomSettings, joulz: boolean | undefined): RoomPick[] {
  const typesOf = gamesIn(settings, joulz);
  return orderPicks(settings.picks).filter((p) => typesOf(p, settings.picks).length > 0);
}

/** Steps 1–3: exactly `rounds` rounds from the picks. */
function dealPicks(
  settings: RoomSettings,
  joulz: boolean | undefined,
  rounds: number,
  options: { seed: number; recent?: RecentRounds },
): RoomDeal {
  const typesOf = gamesIn(settings, joulz);
  const picks = livePicks(settings, joulz);
  if (!picks.length) return { picks: [], types: [] };
  const recent = (options.recent ?? []).slice(0, RECENT_WEIGHTS.length);
  const listed = (p: RoomPick) => roomPickTypes(p, picks, joulz).length;
  const own = (p: RoomPick) => typesOf(p, picks).length;
  // Ranked: no category past its own games, unless the match has more rounds than there are games (a game then comes twice).
  const enough = picks.reduce((n, p) => n + own(p), 0) >= rounds;
  const shares = settings.ranked ? dealShares(picks, rounds, options.seed, enough ? own : listed, own) : dealShares(picks, rounds, options.seed, listed);
  const order = dealOrder(shares, options.seed);
  const lastRoom = recent[0] ?? [];
  const types = withSeededRandom((options.seed ^ GAME_SALT) >>> 0, () => {
    const used = new Map<RoomPick, PuzzleType[]>();
    const out: PuzzleType[] = [];
    for (const pick of order) {
      const all = typesOf(pick, picks);
      let taken = used.get(pick) ?? [];
      // Every game of the pick played: it starts over (not with its last game, when it has others).
      if (taken.length >= all.length) taken = all.length > 1 ? taken.slice(-1) : [];
      // No-repeat is per game (3 Nov 2026, alsoIn.ts): a game another pick already dealt in this room is never dealt
      // again while this pick has others. Picks share no game today (a game listed also in a pick joins it only when
      // its main pick wasn't chosen), so every deal is as before; this is the guard.
      const elsewhere = new Set(out.filter((t) => !taken.includes(t)));
      const own = shuffled(all).filter((t) => !taken.includes(t));
      const fresh = own.some((t) => !elsewhere.has(t)) ? own.filter((t) => !elsewhere.has(t)) : own;
      const skipLast = fresh.filter(
        (t) => !(lastRoom.includes(t) && fresh.length - 1 >= EXCLUDE_MIN_ALTERNATIVES),
      );
      const options = skipLast.length ? skipLast : fresh;
      const type = weightedPick(options, (t) => recencyWeight(t, recent));
      used.set(pick, [...taken, type]);
      out.push(type);
    }
    return out;
  });
  return { picks: order, types };
}

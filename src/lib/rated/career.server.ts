/**
 * The career page's rules (25 Dec 2026; docs/rated/career.md). Server only, read only.
 *
 * - `myCareer`: the caller's own stored rated matches as a history. Ratings stay hidden in placement, as everywhere.
 *   The people in it are the caller's own opponents, shown as their match showed them (plates.server.ts, `room`);
 *   anyone with a block either way is "Hidden player", with nothing to open, and is left out of Rivals.
 * - `theirCareer`: another player, by public id or player number: only what is already public (their card and its badges, their Joulz
 *   Rating and tier, their pool and category ratings), and the caller's own record against them. No history, matches,
 *   opponents, best scores or win rate. A block either way, a player hidden outside their rooms (an under-18, an adult
 *   who opted out, an account waiting for deletion; friends excepted), a guest and an unknown id all answer alike.
 *
 * Every player leaves by public id; no account id does (publicIds.server.ts).
 */
import type { NameplatePlayer } from "@/design/identity/nameplate";
import { readCareer, readUserByNumber, type StoredCareer, type StoredCareerMatch } from "@/lib/data/career.server";
import type { Db } from "@/lib/data/db.server";
import { readAreFriends } from "@/lib/data/friends.server";
import { readHiddenOutside } from "@/lib/data/plates.server";
import { RATED_CATEGORIES, type PlayerRatings } from "@/lib/data/ratings";
import { readRatedWeekChange } from "@/lib/data/ratings.server";
import { readRivalBlocked } from "@/lib/data/rivals.server";
import { isRegisteredType } from "@/lib/duel/arcadeGroups";
import { accountOf, publicIdOf, toPublic } from "@/lib/identity/publicIds.server";
import { platesFor } from "@/lib/identity/plates.server";
import { ukDay, ukMidnight } from "@/lib/pass/ukDays";
import { weekStartOf } from "@/lib/pass/weekly";

import { CAREER_MATCHES, type CareerAnswer, type CareerCategory, type CareerMatch, type CareerRival } from "./career";
import { guestEnergyName } from "./guestName.server";
import { getRatingsFor } from "./ratings.server";

const HIDDEN: NameplatePlayer = { kind: "hidden" };
const DELETED: NameplatePlayer = { kind: "hidden", deleted: true };
const UNAVAILABLE: CareerAnswer = { ok: false, reason: "unavailable" };

function must<T>(r: { data: T; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`career: ${what}: ${r.error.message}`);
  return r.data;
}

/** The category ratings a player has, highest first; none in placement. */
function categoriesOf(r: PlayerRatings): CareerCategory[] {
  return RATED_CATEGORIES.flatMap((category) => {
    const v = r.categories?.[category];
    return v?.status === "rated" ? [{ category, rating: v.rating }] : [];
  }).sort((a, b) => b.rating - a.rating);
}

const colourOf = (p: NameplatePlayer | undefined): number | null => (p?.kind === "card" ? p.card.colour : p?.kind === "plain" ? p.colour : null);

/** Games won and lost, on the match engine's own winners, else the stored scores; null where a level game can't be told. */
export function gamesScore(m: Pick<StoredCareerMatch, "games" | "winners" | "slot">, me: string): { mine: number; theirs: number } | null {
  const out = { mine: 0, theirs: 0 };
  if (m.winners && m.slot !== null) {
    const side = m.slot === 1 ? "a" : "b";
    for (const w of m.winners) if (w !== "draw") out[w === side ? "mine" : "theirs"] += 1;
    return out;
  }
  if (!m.games.length) return null;
  for (const g of m.games) {
    const mine = g[me];
    const theirs = Object.entries(g).find(([id]) => id !== me)?.[1];
    if (mine === undefined || theirs === undefined || mine === theirs) return null;
    out[mine > theirs ? "mine" : "theirs"] += 1;
  }
  return out;
}

export async function myCareer(client: Db, userId: string, nowMs: number): Promise<CareerAnswer> {
  const week = new Date(ukMidnight(weekStartOf(ukDay(nowMs)))).toISOString();
  const [stored, ratings, change] = await Promise.all([
    readCareer(client, { userId, nowMs, matches: CAREER_MATCHES }).then((r) => must(r, "history") as StoredCareer),
    getRatingsFor(client, userId, nowMs),
    readRatedWeekChange(client, userId, week),
  ]);
  if (!ratings) return UNAVAILABLE;
  const opponents = [...new Set([...stored.rivals.map((r) => r.id), ...stored.matches.flatMap((m) => (m.players === null ? m.others.map((o) => o.id) : []))])].slice(0, 99);
  const ids = [userId, ...opponents];
  const [plates, blocked, hidden, pub] = await Promise.all([
    platesFor(client, userId, ids.map((id) => ({ userId: id, name: guestEnergyName(id) })), nowMs, { audience: "room" }),
    readRivalBlocked(client, userId, opponents).then((r) => must(r, "blocks")),
    readHiddenOutside(client, opponents).then((r) => new Set(must(r, "hidden"))),
    toPublic(client, opponents),
  ]);
  const plateOf = (id: string | undefined): NameplatePlayer => (!id ? DELETED : blocked.has(id) ? HIDDEN : (plates.get(id) ?? HIDDEN));
  const placed = ratings.placement.done && ratings.joulz !== null;
  const matches = stored.matches.map((m): CareerMatch => {
    const them = m.others[0];
    const barred = !!them && blocked.has(them.id);
    return {
      id: m.id,
      atMs: m.atMs,
      result: m.result,
      them: m.players === null ? plateOf(them?.id) : null,
      players: m.players,
      place: m.place,
      recorded: them?.side === "recorded",
      score: m.players === null ? gamesScore(m, userId) : null,
      change: m.before !== null && m.after !== null ? Math.round(m.after) - Math.round(m.before) : null,
      report: m.winners !== null && !barred,
    };
  });
  const rivals = stored.rivals
    .filter((r) => !blocked.has(r.id))
    .map((r): CareerRival => {
      const them = plateOf(r.id);
      return { playerId: them.kind === "card" && !hidden.has(r.id) ? (pub.get(r.id) ?? null) : null, them, wins: r.wins, losses: r.losses, played: r.played, latest: r.latest };
    });
  return {
    ok: true,
    career: {
      kind: "mine",
      season: stored.season,
      colour: colourOf(plates.get(userId)),
      placement: ratings.placement,
      rating: ratings.joulz,
      tier: ratings.tier,
      // The Joulz Rating also moves with the 90-day standings between matches, so the peak is never under it.
      peak: placed ? Math.max(Math.round(stored.peak ?? 0), ratings.joulz!) : null,
      week: placed && !change.error && change.data && change.data.matches > 0 ? Math.round(change.data.change) : null,
      played: stored.played,
      wins: stored.wins,
      listed: stored.listed,
      points: placed ? stored.points.map(Math.round) : [],
      matches,
      categories: categoriesOf(ratings),
      best: stored.best.filter((b) => isRegisteredType(b.type)),
      rivals,
    },
  };
}

export async function theirCareer(client: Db, viewer: string, playerId: string, nowMs: number): Promise<CareerAnswer> {
  // A public id, or the public player number a leaderboard row shows.
  const target = /^\d{1,9}$/.test(playerId) ? must(await readUserByNumber(client, Number(playerId)), "player number") : await accountOf(client, playerId);
  if (!target) return UNAVAILABLE;
  if (target === viewer) return myCareer(client, viewer, nowMs);
  const [blocked, hidden, friends] = await Promise.all([
    readRivalBlocked(client, viewer, [target]).then((r) => must(r, "blocks")),
    readHiddenOutside(client, [target]).then((r) => must(r, "hidden")),
    readAreFriends(client, viewer, target).then((r) => must(r, "friends")),
  ]);
  if (blocked.has(target) || (hidden.includes(target) && !friends)) return UNAVAILABLE;
  const [plates, ratings, mine] = await Promise.all([
    platesFor(client, viewer, [target, viewer].map((id) => ({ userId: id, name: guestEnergyName(id) })), nowMs, { audience: "room" }),
    getRatingsFor(client, target, nowMs),
    readCareer(client, { userId: viewer, nowMs, matches: 0 }).then((r) => must(r, "record") as StoredCareer),
  ]);
  const them = plates.get(target);
  // An account with a card only: a guest and an account waiting for deletion have no page.
  if (!them || them.kind !== "card" || !ratings) return UNAVAILABLE;
  const pool = (k: "puzzles" | "arcade") => {
    const v = ratings.pools?.[k];
    return v?.status === "rated" ? v.rating : null;
  };
  const met = mine.rivals.find((r) => r.id === target);
  return {
    ok: true,
    career: {
      kind: "theirs",
      playerId: (await publicIdOf(client, target)) ?? playerId,
      them,
      rating: ratings.joulz,
      tier: ratings.tier,
      puzzles: pool("puzzles"),
      arcade: pool("arcade"),
      categories: categoriesOf(ratings),
      colour: colourOf(plates.get(viewer)),
      met: met ? { playerId: null, them, wins: met.wins, losses: met.losses, played: met.played, latest: met.latest } : null,
    },
  };
}

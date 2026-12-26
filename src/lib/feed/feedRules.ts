/**
 * What becomes a row of the event feed (docs/event-feed.md), from the one stored read (src/lib/data/feed.server.ts). Pure.
 * Rows still carry account ids (`pid`, `friendPid`): feed.server.ts swaps them for cards and public ids.
 *
 * Read straight from stored, dated rows: challenges, friends' ranked wins, tiers reached (each match stores the tier before
 * and after it), hill bests and kings, badges, your own bests, the Daily's winners, tournaments open for entries.
 *
 * Worked out:
 *   - "in a game": the Friends page's own status, now;
 *   - "is N ahead of you": the last rating board's two rows;
 *   - "passed you": a friend's match that took them from at or below your rating to above it. It is shown only while it
 *     can't be wrong: your rating is still the one your last match left you on, that match was before theirs, no season
 *     reset came after, and they are still above you. Otherwise it is left out (the friend's win is still a row).
 */
import type { FeedMatch, StoredFeed } from "@/lib/data/feed.server";
import type { TierId, TierView } from "@/lib/data/ratings";
import { badgeDef } from "@/lib/badges/catalogue";
import { ukDayKey, ukDayWindow } from "@/lib/duel/daily";
import { pickLabel, type RoomPick } from "@/lib/duel/roomSettings";
import { isPlayable } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { hasHill } from "@/lib/leaderboards/hills";
import { gamePlaces, gameWinner } from "@/lib/rated/matchmaking";
import { TIER_DEFS, TIER_NAME, tierRank } from "@/lib/rated/tiers";
import { entryCoins, type ScheduledEvent } from "@/lib/tournaments/rules";

import { FEED_MAX, orderFeed, type FeedRow, type FeedWho } from "./feed";

/** A row's player before their card is read. */
export type RawWho = Omit<FeedWho, "card" | "friend"> & { pid: string | null; friendPid?: string };
type WithRaw<R> = R extends { who: FeedWho } ? Omit<R, "who"> & { who: RawWho } : R;
export type RawRow = WithRaw<FeedRow>;

/** At most this many: strangers' kings, one friend's wins, tournaments, your own bests and badges. */
export const LIMITS = { kings: 3, wins: 2, events: 2, bests: 2, badges: 2 } as const;

const DIVISIONS = ["III", "II", "I"] as const;
const LEVELS: Record<string, string> = { easy: "Easy", classic: "Normal", hard: "Hard", expert: "Expert" };

/** A tier view's step on the ladder, for "went up". */
const step = (t: Pick<TierView, "tier" | "division">): number => tierRank(t.tier) * 3 + (t.division ? DIVISIONS.indexOf(t.division) : 0);

/** Whether a player still stands at least where a match left them. */
export function stillThere(after: Pick<TierView, "tier" | "division">, now: { joulz: number | null; tier: TierId | null }): boolean {
  if (now.joulz === null || !now.tier) return false;
  const [had, has] = [tierRank(after.tier), tierRank(now.tier)];
  if (has !== had) return has > had;
  if (after.tier === "top500" || !after.division) return true;
  const from = TIER_DEFS.find((d) => d.tier === after.tier)?.at[DIVISIONS.indexOf(after.division)] ?? Infinity;
  return Math.round(now.joulz) >= from;
}

/** "2–1" for the winner of a 1v1, by the match's own game rule; null where the games alone don't tell it (a forfeit, a gap). */
export function matchScore(m: Pick<FeedMatch, "forfeit" | "other">): string | null {
  const games = m.other?.games;
  if (m.forfeit || !games?.length || games.some((g) => typeof g.a !== "number" || typeof g.b !== "number")) return null;
  const won = games.map((g) => gameWinner({ a: g.a!, b: g.b!, aTimeMs: 0, bTimeMs: 0, ...gamePlaces({ placeFact: g.ap, live: g.al }, { placeFact: g.bp, live: g.bl }) }));
  const [a, b] = [won.filter((w) => w === "a").length, won.filter((w) => w === "b").length];
  return a > b ? `${a}–${b}` : null;
}

/** Whether a friend's match took them past the player, and that can still be said for certain. */
export function passedYou(m: FeedMatch, me: StoredFeed["me"], resetAt: string | null | undefined): boolean {
  if (!me || me.joulz === null || me.lastJoulz === null || !me.lastAt || !m.joulz || m.joulz.before === null || m.joulz.after === null || m.now.joulz === null) return false;
  const mine = Math.round(me.joulz);
  const at = Date.parse(m.at);
  return (
    Math.round(me.lastJoulz) === mine &&
    Date.parse(me.lastAt) < at &&
    !(resetAt && Date.parse(resetAt) >= Date.parse(me.lastAt)) &&
    Math.round(m.joulz.before) <= mine &&
    Math.round(m.joulz.after) > mine &&
    Math.round(m.now.joulz) > mine
  );
}

/** Every row for one viewer, in order, at most FEED_MAX. `events`: the schedule's events open for entries now. */
export function buildFeed(viewer: string, s: StoredFeed, events: readonly ScheduledEvent[], nowMs: number): RawRow[] {
  const out: RawRow[] = [];
  const self: RawWho = { name: "You", colour: null, me: true, pid: viewer };
  const friend = (pid: string, name: string, colour: number | null): RawWho => ({ name, colour, pid, friendPid: pid });
  const boardWho = (r: { isMe: boolean; isFriend: boolean; name: string | null; colour: number | null; pid: string | null }): RawWho | null =>
    r.isMe ? self : r.pid && r.name ? (r.isFriend ? friend(r.pid, r.name, r.colour) : { name: r.name, colour: r.colour, pid: r.pid }) : null;
  const dayStart = (day: string) => new Date(ukDayWindow(day).opensAt).toISOString();

  for (const c of s.challenges ?? []) {
    const one = c.one && !!c.game && c.score !== null;
    // A game retired since has no page to play it on.
    if (one && !isPlayable(c.game as PuzzleType)) continue;
    out.push({ id: `challenge:${c.code}`, kind: "challenge", at: c.at, timed: true, who: friend(c.from, c.name, c.colour), code: c.code, one, game: one ? c.game : null, score: one ? c.score : null, rounds: c.rounds });
  }
  for (const p of s.playing ?? []) out.push({ id: `live:${p.who}`, kind: "live", at: p.at, timed: true, who: friend(p.who, p.name, p.colour) });

  // One row a match: what matters most about it.
  const wins = new Map<string, number>();
  const tiered = new Set<string>();
  for (const m of s.matches ?? []) {
    const mine = m.who === viewer;
    const who = mine ? self : friend(m.who, m.name, m.colour);
    const base = { id: `match:${Date.parse(m.at)}:${mine ? "me" : m.who}`, at: m.at, timed: true };
    if (!mine && passedYou(m, s.me, s.resetAt) && m.now.tier) {
      out.push({ ...base, kind: "passed", who, ahead: Math.round(m.now.joulz!) - Math.round(s.me!.joulz!), rating: Math.round(m.now.joulz!), tier: m.now.tier });
      continue;
    }
    // The newest climb only, and only while they stand there.
    if (m.tierAfter && !tiered.has(m.who) && (!m.tierBefore || step(m.tierAfter) > step(m.tierBefore)) && stillThere(m.tierAfter, m.now) && !(s.resetAt && Date.parse(s.resetAt) >= Date.parse(m.at))) {
      tiered.add(m.who);
      out.push({ ...base, kind: "tier", who, label: m.tierAfter.tier === "top500" ? TIER_NAME.top500 : m.tierAfter.label, tier: m.tierAfter.tier, rating: Math.round(m.now.joulz!), placed: !m.tierBefore });
      continue;
    }
    if (mine || m.result !== "win" || (wins.get(m.who) ?? 0) >= LIMITS.wins) continue;
    wins.set(m.who, (wins.get(m.who) ?? 0) + 1);
    const players = m.format.kind === "placings" ? m.format.players : 2;
    // A recorded run's owner didn't play this match, so they aren't named as beaten.
    const live = m.other?.live === true;
    out.push({ ...base, kind: "result", who, foe: live && !m.other!.me ? (m.other!.name ?? null) : null, foeMe: live && m.other!.me, score: players > 2 ? null : matchScore(m), players });
  }
  if (s.above) {
    const who = boardWho(s.above.row);
    const tier = (s.above.row as { tier?: TierId | null }).tier ?? null;
    if (who && !who.me) out.push({ id: `near:${who.pid}`, kind: "near", at: dayStart(ukDayKey(nowMs)), timed: false, who, ahead: s.above.ahead, next: s.above.next, country: s.above.country, tier });
  }

  let strangers = 0;
  for (const k of [...(s.kings ?? [])].sort((a, b) => b.day.localeCompare(a.day) || b.score - a.score || a.game.localeCompare(b.game))) {
    const who = boardWho(k.row);
    if (!who || !hasHill(k.game)) continue;
    if (!who.me && !who.friendPid && strangers++ >= LIMITS.kings) continue;
    out.push({ id: `king:${k.game}`, kind: "king", at: k.at ?? dayStart(k.day), timed: k.at !== null, who, game: k.game, score: k.score, mine: who.me ? null : k.mine });
  }
  for (const b of s.hillBests ?? [])
    if (hasHill(b.game)) out.push({ id: `best:${b.game}:${b.who}`, kind: "best", at: b.at, timed: true, who: friend(b.who, b.name, b.colour), game: b.game, score: b.score, mine: b.mine, again: b.again });
  for (const d of s.daily ?? []) {
    const first = d.winners[0];
    const who = first ? boardWho(first) : null;
    if (who) out.push({ id: `daily:${d.kind}`, kind: "daily", at: new Date(Date.parse(d.at)).toISOString(), timed: false, who, daily: d.kind === "daily_arcade" ? "arcade" : "puzzle", total: first!.value, shared: d.winners.length });
  }

  if (s.tournaments) {
    const [closed, entered] = [new Set(s.closed ?? []), new Set(s.entered ?? [])];
    for (const e of events.filter((x) => !closed.has(x.id)).sort((a, b) => a.startsAt - b.startsAt || a.id.localeCompare(b.id)).slice(0, LIMITS.events)) {
      const coins = entryCoins(e.kind);
      out.push({
        id: `event:${e.id}`,
        kind: "event",
        at: new Date(e.entryOpensAt).toISOString(),
        timed: false,
        event: e.id,
        title: e.title,
        live: e.startsAt <= nowMs,
        entered: entered.has(e.id),
        allDay: e.kind === "score_attack",
        startsAt: e.startsAt,
        endsAt: e.endsAt,
        entry: coins > 0 ? `${coins.toLocaleString("en-GB")} coins` : "Free",
        pick: e.pick === "mixed" ? "Mixed" : pickLabel(e.pick as RoomPick),
      });
    }
  }

  for (const b of (s.badges ?? []).slice(0, LIMITS.badges)) {
    const def = badgeDef(b.slug);
    if (def) out.push({ id: `badge:${b.slug}`, kind: "badge", at: b.at, timed: true, who: self, badge: def.slug, name: def.name, rule: def.rule });
  }
  const seen = new Set<string>();
  for (const b of s.bests ?? []) {
    if (seen.size >= LIMITS.bests || seen.has(b.game) || !isPlayable(b.game as PuzzleType) || !LEVELS[b.level]) continue;
    seen.add(b.game);
    out.push({ id: `mine:${b.game}`, kind: "mine", at: b.at, timed: true, who: self, game: b.game, score: b.score, level: LEVELS[b.level]! });
  }
  return (orderFeed(out as unknown as FeedRow[]) as unknown as RawRow[]).slice(0, FEED_MAX);
}

/**
 * Home's adaptive hero (stage 10 PR 10.2, Joe 3 Dec 2026; docs/stage10-tab-pages/README.md): which one thing the hero
 * shows, in this order, the first that applies:
 *
 *   1. **room**: the device's last room is playing and this device is still in it (Rejoin);
 *   2. **challenge**: a friend's challenge waits for this account (open, not yet played; the soonest to close);
 *   3. **event**: a live tournament this account has entered (only where tournaments are open; the soonest to end);
 *   4. **rated**: ranked play, placed or in placement (the banner's two P1 states, unchanged);
 *   5. **back**: pick up where you left off: the last game played on this device (else the best-scored game on the
 *      account's progress);
 *   6. **new**: a new player's first game (Warm up's first game that isn't today's Featured game, so the hero and
 *      today's three never show the same game).
 *
 * Pure: the screen is PlayerBanner. A source is `undefined` while it isn't known yet and `null` when it has nothing.
 * The pick is `final` once every source above the one picked is known, so a later answer can only move the hero to a
 * state above it; until then the banner draws its last state (the play-cards record), so nothing flickers.
 */
import type { PuzzleType } from "@/lib/duel/types";
import { warmUpTypes } from "@/lib/duel/practiceRecent";
import type { CachedHero } from "@/lib/playCards";

export const HERO_ORDER = ["room", "challenge", "event", "rated", "back", "new"] as const;
export type HeroKind = (typeof HERO_ORDER)[number];

export interface HeroRoom {
  code: string;
  players: number;
  round: number;
  rounds: number;
}

export interface HeroChallenge {
  code: string;
  /** The friend who sent it: their name, colour and card look (as the friends overview gives it). */
  from: { username: string; colour: number; look?: unknown };
  /** UTC ms. */
  expiresAt: number;
}

export interface HeroEvent {
  id: string;
  kind: string;
  title: string;
  /** UTC ms. */
  endsAt: number;
}

/** Ranked play's banner (PlayerBanner's heroOf): placed or placement; null where ranked play isn't open. */
export type HeroRated = Extract<CachedHero, { state: "placed" } | { state: "placement" }>;

export interface HeroInputs {
  room: HeroRoom | null | undefined;
  challenge: HeroChallenge | null | undefined;
  event: HeroEvent | null | undefined;
  rated: HeroRated | null | undefined;
  back: PuzzleType | null | undefined;
  /** The new player's first game (always known: device rules only). */
  first: PuzzleType | null;
}

/** The hero to draw and whether every source above it has answered. */
export function pickHero(i: HeroInputs): { hero: CachedHero; final: boolean } {
  let final = true;
  const at = <T>(value: T | null | undefined): T | null => {
    if (value === undefined) final = false;
    return value ?? null;
  };
  const room = at(i.room);
  if (room) return { hero: { state: "room", ...room }, final };
  const challenge = at(i.challenge);
  if (challenge) return { hero: { state: "challenge", ...challenge }, final };
  const event = at(i.event);
  if (event) return { hero: { state: "event", ...event }, final };
  const rated = at(i.rated);
  if (rated) return { hero: rated, final };
  const back = at(i.back);
  if (back) return { hero: { state: "back", type: back }, final };
  return { hero: i.first ? { state: "new", type: i.first } : { state: "off" }, final };
}

/** The room source: the device's last room while it is playing (a lobby, or a room not known to be playing, is none). */
export function roomOf(room: { code: string; players: number; lobby: boolean; round?: number; rounds?: number } | null): HeroRoom | null {
  if (!room || room.lobby || !room.round || !room.rounds) return null;
  return { code: room.code, players: room.players, round: room.round, rounds: room.rounds };
}

/** The challenge source: the open friend challenge closing soonest (the overview lists only unplayed, unexpired ones). */
export function challengeOf(
  challenges: readonly { code: string; username: string; colour: number; look?: unknown; expiresAt: string }[],
  now: number,
): HeroChallenge | null {
  let best: HeroChallenge | null = null;
  for (const c of challenges) {
    const expiresAt = Date.parse(c.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= now) continue;
    if (!best || expiresAt < best.expiresAt)
      best = { code: c.code, from: { username: c.username, colour: c.colour, ...(c.look ? { look: c.look } : {}) }, expiresAt };
  }
  return best;
}

/** The event source: a live event this account has entered (and not been refunded from), the one ending soonest. */
export function eventOf(
  live: readonly { id: string; kind: string; title: string; status: string; endsAt: number; mine: { refunded: boolean } | null }[],
  now: number,
): HeroEvent | null {
  let best: HeroEvent | null = null;
  for (const e of live) {
    if (e.status !== "live" || !e.mine || e.mine.refunded || e.endsAt <= now) continue;
    if (!best || e.endsAt < best.endsAt) best = { id: e.id, kind: e.kind, title: e.title, endsAt: e.endsAt };
  }
  return best;
}

/**
 * The back source: the last game played on this device (playable, newest first), else the account's best-scored
 * game; null for a new player. `undefined` while the progress read is still out and the device has no game of its own.
 */
export function backOf(recent: readonly PuzzleType[], bests: Readonly<Record<string, number>> | null | undefined): PuzzleType | null | undefined {
  if (recent[0]) return recent[0];
  if (bests === undefined) return undefined;
  let top: [string, number] | null = null;
  for (const [type, best] of Object.entries(bests ?? {})) if (!top || best > top[1] || (best === top[1] && type < top[0])) top = [type, best];
  return (top?.[0] as PuzzleType | undefined) ?? null;
}

/** The new player's first game: Warm up's first game that isn't today's Featured game. */
export function firstGameFor(featured: PuzzleType | null): PuzzleType | null {
  const warm = warmUpTypes([]);
  return warm.find((t) => t !== featured) ?? warm[0] ?? null;
}

/** "Closes in 2 days" / "Closes in 5 hours" / "Closes in 20 min" (rounded down; at least 1 min). */
export function closesIn(expiresAt: number, now: number): string {
  const mins = Math.max(1, Math.floor((expiresAt - now) / 60_000));
  if (mins >= 2 * 24 * 60) return `Closes in ${Math.floor(mins / (24 * 60))} days`;
  if (mins >= 2 * 60) return `Closes in ${Math.floor(mins / 60)} hours`;
  if (mins >= 60) return "Closes in 1 hour";
  return `Closes in ${mins} min`;
}

/** "31 min left" / "1 h 5 min left" (rounded down; at least 1 min). */
export function leftIn(endsAt: number, now: number): string {
  const mins = Math.max(1, Math.floor((endsAt - now) / 60_000));
  if (mins < 60) return `${mins} min left`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} h ${m} min left` : `${h} h left`;
}

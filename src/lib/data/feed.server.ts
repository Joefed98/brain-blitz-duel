/**
 * The event feed's data (docs/event-feed.md; supabase/migrations/20261225120000_event_feed.sql): one service-role
 * function, one call, everything the feed may show one viewer. Server only. The rows still carry account ids: the caller
 * (src/lib/feed/feed.server.ts) reads the cards with them and never sends them on.
 */
import type { TierId, TierView } from "@/lib/data/ratings";

import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

/** leaderboards.row_json: a player as the boards show them to this viewer. */
export interface FeedBoardRow {
  isMe: boolean;
  isFriend: boolean;
  hidden: boolean;
  name: string | null;
  colour: number | null;
  pid: string | null;
  value: number;
}

export interface FeedMatch {
  id: string;
  who: string;
  name: string;
  colour: number | null;
  result: "win" | "loss" | "draw";
  at: string;
  format: { kind: "duel"; bestOf: number } | { kind: "placings"; players: number };
  joulz: { before: number | null; after: number | null } | null;
  tierBefore: TierView | null;
  tierAfter: TierView | null;
  /** Their rating and tier as they stand. */
  now: { joulz: number | null; tier: TierId | null };
  forfeit: boolean;
  other: {
    me: boolean;
    live: boolean;
    name: string | null;
    games: { a: number | null; b: number | null; ap: unknown; bp: unknown; al?: unknown; bl?: unknown }[] | null;
  } | null;
}

/** What public.event_feed answers. Parts a viewer has no right to (or no use for) are missing. */
export interface StoredFeed {
  on: boolean;
  account?: boolean;
  kings?: { game: string; score: number; row: FeedBoardRow; day: string; at: string | null; mine: number | null }[];
  daily?: { kind: "daily_puzzle" | "daily_arcade"; at: string; winners: FeedBoardRow[] }[];
  tournaments?: boolean;
  closed?: string[];
  entered?: string[];
  badges?: { slug: string; at: string }[];
  bests?: { game: string; level: string; score: number; at: string }[];
  friends?: number;
  challenges?: { from: string; name: string; colour: number | null; code: string; at: string; one: boolean; score: number | null; rounds: number; game: string | null }[];
  playing?: { who: string; name: string; colour: number | null; at: string }[];
  hillBests?: { who: string; name: string; colour: number | null; game: string; score: number; at: string; again: boolean; mine: number | null }[];
  rated?: boolean;
  me?: { joulz: number | null; tier: TierId | null; lastAt: string | null; lastJoulz: number | null };
  resetAt?: string | null;
  matches?: FeedMatch[];
  above?: { ahead: number; next: boolean; country: string | null; row: FeedBoardRow } | null;
}

export async function readEventFeed(
  client: Db,
  input: { viewer: string; now: string; since: string; day: string; week: string; events: readonly string[]; ratedForEveryone: boolean; tournamentsForEveryone: boolean },
): Promise<Result<StoredFeed | null>> {
  const { data, error } = await client.rpc("event_feed", {
    p_viewer: input.viewer,
    p_now: input.now,
    p_since: input.since,
    p_day: input.day,
    p_week: input.week,
    p_events: [...input.events],
    p_rated_all: input.ratedForEveryone,
    p_tournaments_all: input.tournamentsForEveryone,
  });
  return { data: data ? (data as unknown as StoredFeed) : null, error };
}

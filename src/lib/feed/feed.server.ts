/**
 * The event feed on the server (docs/event-feed.md): the one stored read, the rules (feedRules.ts), then one read of the
 * shown players' cards and friends' public ids. Reads only. An account id never leaves here.
 */
import { readEventFeed } from "@/lib/data/feed.server";
import type { Db } from "@/lib/data/db.server";
import { ukDayKey } from "@/lib/duel/daily";
import { FEED_READ_LIMIT, withinRateLimit } from "@/lib/duel/rateLimit.server";
import { nameplatesFor } from "@/lib/identity/nameplates.server";
import { toPublic } from "@/lib/identity/publicIds.server";
import { ukWeekKey } from "@/lib/leaderboards/hills";
import { entryOpen, scheduleBetween } from "@/lib/tournaments/rules";

import { FEED_DAYS, type FeedAnswer, type FeedRow, type FeedWho } from "./feed";
import { buildFeed, type RawWho } from "./feedRules";

const DAY = 86_400_000;

export async function eventFeed(
  client: Db,
  viewer: string,
  options: { nowMs?: number; ratedForEveryone: boolean; tournamentsForEveryone: boolean },
): Promise<FeedAnswer> {
  if (!(await withinRateLimit(client, viewer, FEED_READ_LIMIT))) return { busy: true };
  const nowMs = options.nowMs ?? Date.now();
  // Everything that can be entered now has started within two days or starts within one.
  const events = scheduleBetween(nowMs - 2 * DAY, nowMs + DAY + 1).filter((e) => entryOpen(e, nowMs));
  const { data, error } = await readEventFeed(client, {
    viewer,
    now: new Date(nowMs).toISOString(),
    since: new Date(nowMs - FEED_DAYS * DAY).toISOString(),
    day: ukDayKey(nowMs),
    week: ukWeekKey(nowMs),
    events: events.map((e) => e.id),
    ratedForEveryone: options.ratedForEveryone,
    tournamentsForEveryone: options.tournamentsForEveryone,
  });
  if (error || !data) {
    console.warn(`[event-feed] ${error?.message ?? "no answer"}`);
    return { feed: null };
  }
  if (!data.on) return { feed: null };
  const raw = buildFeed(viewer, data, events, nowMs);
  const people = raw.flatMap((r) => ("who" in r ? [r.who] : []));
  const [cards, ids] = await Promise.all([
    nameplatesFor(client, people.flatMap((p) => p.pid ?? [])).catch((e: unknown) => {
      console.warn(`[event-feed] cards: ${e instanceof Error ? e.message : String(e)}`);
      return null;
    }),
    toPublic(client, people.map((p) => p.friendPid)),
  ]);
  const who = (p: RawWho): FeedWho => {
    const card = (p.pid && cards?.get(p.pid)) || null;
    const friend = p.friendPid ? ids.get(p.friendPid) : undefined;
    return { name: p.name, colour: p.colour ?? card?.colour ?? null, card, ...(p.me ? { me: true as const } : {}), ...(friend ? { friend } : {}) };
  };
  const swap = (id: string) => [...ids].reduce((s, [account, pub]) => s.replaceAll(account, pub), id);
  // Row ids name their player by public id for a friend and by place for anyone else.
  const rows = raw.map((r) => ("who" in r ? { ...r, id: rowId(swap(r.id), r.who.pid), who: who(r.who) } : r)) as FeedRow[];
  return { feed: { rows, noFriends: data.account === true && !data.friends, ranked: data.rated === true } };
}

/** A row's id with no account id in it (a stranger's is dropped: one such row of its kind is ever drawn). */
const rowId = (id: string, pid: string | null): string => (pid ? id.replaceAll(pid, "them") : id);

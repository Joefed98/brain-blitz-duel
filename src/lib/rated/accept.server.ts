/**
 * Accept and Decline on a ranked 1v1 (signed Dec 2026; docs/rated/accept.md). Server only. A pair, or a player and a
 * recorded run, is offered before anything is made: no room, no deal and no use of the run until everyone asked is in.
 *
 * The rules are the database's (supabase/migrations/20270102120000_ranked_accept.sql), each answer under the offer's own
 * lock: whoever accepts last makes the match, once; a decline or a ring that runs out sends everyone who didn't miss it back
 * to searching where they were, and takes whoever missed it out of the queue, with a wait (abortCooldown). Nobody has to be
 * there for an offer to end: the next one of them to ask ends it.
 */
import type { Json } from "@/lib/data/db.server";
import type { Db } from "@/lib/data/db.server";
import { answerOffer, finishOffer, lookAtOffer, makeOffer, readOfferRun, type OfferLook } from "@/lib/data/rated.server";
import { orThrow } from "@/lib/duel/dbError";
import { toPublic } from "@/lib/identity/publicIds.server";

import { ratedNameOf } from "./guestName.server";
import { ACCEPT_HEAR_MS, ACCEPT_MS, isRatedChoice, isRatedFormat, RATED_GAME_MODE, recordedAgeLabel, type QueueEntry } from "./matchmaking";
import type { RatedMatchView } from "./rated.server";

/** Who a recorded offer is against, as the offer keeps it. */
export interface OfferRival {
  ownerId: string;
  ownerName: string;
  ownerGuest: boolean;
  recordedAtMs: number;
  fallback: boolean;
  looks: (Json | null)[];
}

/** An offer as the phone gets it: the match it would be (no room yet), who is in, and when it ends. */
export interface OfferAnswer {
  state: "offer";
  match: RatedMatchView;
  /** The ring's end, server time. */
  endsAtMs: number;
  iAccepted: boolean;
  theyAccepted: boolean;
}

/** Offers the match to its players. False: one of them was taken or gone meanwhile, and nobody is held. */
export async function offerMatch(
  client: Db,
  input: { matchId: string; users: QueueEntry[]; kind: "live" | "recorded"; rival?: OfferRival; run?: unknown },
): Promise<boolean> {
  const { format, choice } = input.users[0]!;
  return orThrow(
    await makeOffer(client, {
      matchId: input.matchId,
      users: input.users.map((u) => u.userId),
      kind: input.kind,
      format,
      choice,
      seconds: (ACCEPT_HEAR_MS + ACCEPT_MS) / 1000,
      ...(input.rival ? { rival: input.rival as unknown as Json } : {}),
      ...(input.run === undefined ? {} : { run: input.run as Json }),
    }),
    "rated offer",
  );
}

/** What this seat's offer says now: an offer to answer, "wait" (being made, or a page that isn't asked), or nothing of an offer. */
export async function offerNow(client: Db, userId: string, matchId: string, nowMs: number): Promise<OfferAnswer | "wait" | "over" | null> {
  const offer = orThrow(await lookAtOffer(client, userId, matchId), "rated offer");
  if (!offer || offer.state === "made") return null;
  if (offer.state === "closed") return "over";
  const mine = offer.players.find((p) => p.user_id === userId);
  if (!mine || mine.auto) return "wait";
  const match = await offerView(client, matchId, offer, nowMs);
  if (!match) return null;
  return {
    state: "offer",
    match,
    endsAtMs: nowMs + offer.left_ms,
    iAccepted: mine.accepted,
    // A recorded run's owner isn't asked: their run is ready.
    theyAccepted: offer.players.every((p) => p.user_id === userId || p.accepted),
  };
}

/** The match on offer, in the shape a made match has: no room, nothing dealt, no result of the run. */
async function offerView(client: Db, matchId: string, offer: OfferLook, nowMs: number): Promise<RatedMatchView | null> {
  if (!isRatedFormat(offer.format) || !isRatedChoice(offer.choice)) return null;
  const rival = offer.rival as unknown as OfferRival | null;
  const ids = await toPublic(client, [...offer.players.map((p) => p.user_id), rival?.ownerId ?? null]);
  const names = await Promise.all(offer.players.map((p) => ratedNameOf(client, p.user_id)));
  return {
    matchId,
    format: offer.format,
    choice: offer.choice,
    gameMode: RATED_GAME_MODE,
    kind: offer.kind,
    roomId: null,
    roomCode: null,
    status: "offer",
    players: offer.players.map((p, i) => ({
      playerId: ids.get(p.user_id) ?? "",
      slot: p.slot,
      displayName: names[i]!.name,
      guest: names[i]!.guest,
      ratingBefore: p.rating ?? 0,
      placement: p.placement ?? false,
    })),
    recorded: rival
      ? {
          label: recordedAgeLabel(rival.recordedAtMs, nowMs),
          recordedAtMs: rival.recordedAtMs,
          ownerId: ids.get(rival.ownerId) ?? "",
          ownerName: rival.ownerName,
          ownerGuest: rival.ownerGuest,
          look: rival.looks,
          fallback: rival.fallback,
          results: [],
        }
      : null,
    rematchOf: null,
    startsAtMs: null,
    ending: null,
  };
}

/**
 * The player's answer. The last accept makes the match here and now with `make` (the offer's players and, for a recorded
 * offer, the run it holds); if it can't be made, everyone is searching again and the error is the caller's to hear.
 */
export async function answerMatchOffer(client: Db, userId: string, matchId: string, accept: boolean, make: (run: Json | null) => Promise<boolean>): Promise<"waiting" | "closed" | "made"> {
  const said = orThrow(await answerOffer(client, userId, matchId, accept), "rated offer");
  if (said !== "make") return said;
  let made = false;
  try {
    made = await make(orThrow(await readOfferRun(client, matchId), "rated offer"));
  } finally {
    orThrow(await finishOffer(client, matchId, made), "rated offer");
  }
  return made ? "made" : "closed";
}

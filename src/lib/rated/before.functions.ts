/**
 * Before a ranked match's first game: Accept and Decline (docs/rated/accept.md) and the tale of the tape (docs/rated/tape.md).
 * Kept apart from rated.functions.ts, whose calls count as signs of life in a match's room: an offer has no room yet, and the
 * tape is asked for once, before the first game.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { record, uuid } from "@/lib/validate";

import type { QueuePoll } from "./rated.server";
import type { Tape } from "./tape";

/** Accept or Decline for the match on offer; answers what the player's search is now. */
export const ratedOfferAnswerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { matchId: string; accept: boolean }) => {
    const body = record(input);
    return { matchId: uuid(body["matchId"], "matchId"), accept: body["accept"] === true };
  })
  .handler(async ({ data, context }): Promise<QueuePoll> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const { answerOfferedMatch } = await import("./rated.server");
    return answerOfferedMatch(await adminDb(), context.userId, data.matchId, data.accept, Date.now());
  });

/** Both players' season figures, for one of the match's two players; null for anyone else, or when it can't be read. */
export const ratedTapeFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { matchId: string }) => ({ matchId: uuid(record(input)["matchId"], "matchId") }))
  .handler(async ({ data, context }): Promise<Tape | null> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { RATINGS_READ_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, RATINGS_READ_LIMIT))) return null;
    const { matchTape } = await import("./tape.server");
    return matchTape(client, context.userId, data.matchId, Date.now());
  });

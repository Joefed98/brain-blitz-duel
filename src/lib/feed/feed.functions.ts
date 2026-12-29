/**
 * The event feed's one read (docs/event-feed.md): the caller's own feed, no input. A failure is no feed: Home, Compete
 * and the page are the same without it.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RATED_PLAY_FOR_EVERYONE } from "@/config/ratedConfig";
import { TOURNAMENTS_FOR_EVERYONE } from "@/config/tournamentConfig";

import type { FeedAnswer } from "./feed";

export const eventFeedFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FeedAnswer> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const { eventFeed } = await import("./feed.server");
    try {
      return await eventFeed(await adminDb(), context.userId, { ratedForEveryone: RATED_PLAY_FOR_EVERYONE, tournamentsForEveryone: TOURNAMENTS_FOR_EVERYONE });
    } catch (e) {
      console.warn(`[event-feed] ${e instanceof Error ? e.message : String(e)}`);
      return { feed: null };
    }
  });

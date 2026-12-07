/**
 * The brain profile's one read (stage 10 PR 10.6): the UK medians from the hourly snapshot, only those with
 * BRAIN_MEDIAN_MIN_PLAYERS or more players behind them. Any signed-in player (guest or account); no input. The
 * player's own family scores are worked out on the phone from the practice progress it already reads.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import type { BrainMedians } from "./brainProfile";

export const brainMediansFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BrainMedians | { busy: true }> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { BRAIN_PROFILE_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, BRAIN_PROFILE_LIMIT))) return { busy: true };
    const { readBrainMedians } = await import("@/lib/data/brainProfile.server");
    const { shownMedians } = await import("./brainProfile");
    const { data, error } = await readBrainMedians(client);
    if (error) console.warn(`[brain-profile] read: ${error.message}`);
    return { medians: shownMedians(data.rows), refreshedAt: data.refreshedAt };
  });

/**
 * The Ranked roster's one server function (2 Jan 2027; docs/rated/README.md "A rating for every game"): the caller's own
 * games and nothing else. It takes nothing from the phone and reads only.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import type { RosterAnswer } from "./gameRatings";

export const myRankedRosterFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<RosterAnswer> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { RATINGS_READ_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, RATINGS_READ_LIMIT))) return { ok: false, reason: "busy" };
    const { myRankedRoster } = await import("./gameRatings.server");
    try {
      return { ok: true, roster: await myRankedRoster(client, context.userId, Date.now()) };
    } catch (error) {
      console.error("[ranked roster]", error instanceof Error ? error.message : error);
      return { ok: false, reason: "error" };
    }
  });

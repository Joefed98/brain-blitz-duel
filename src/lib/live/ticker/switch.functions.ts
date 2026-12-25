/** Whether the event ticker is on (docs/live/ticker.md): public.app_switches' `event_ticker`. A failure reads as off. */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const tickerSwitchFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ on: boolean }> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const { readSwitch } = await import("@/lib/data/switches.server");
    const { TICKER_SWITCH_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    try {
      const client = await adminDb();
      if (!(await withinRateLimit(client, context.userId, TICKER_SWITCH_LIMIT))) return { on: false };
      const { data, error } = await readSwitch(client, "event_ticker");
      if (error) console.warn(`[event-ticker] ${error.message}`);
      return { on: !error && data === true };
    } catch (e) {
      console.warn(`[event-ticker] ${e instanceof Error ? e.message : String(e)}`);
      return { on: false };
    }
  });

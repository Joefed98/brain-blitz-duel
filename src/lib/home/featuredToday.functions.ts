/**
 * Home's Featured card (stage 10 PR 10.1, docs/stage10-tab-pages/README.md): has the caller played today's game of the
 * day? The server works out the game and the UK day itself (gameOfTheDay.ts, daily.ts), so the phone sends nothing,
 * and answers only about the caller's own stored plays (`practice_plays`, counted as practice progress counts).
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import type { FeaturedToday } from "./todayThree";

/** Today's Featured game and whether the caller has a counted play of it today (null when it can't be answered). */
export const featuredTodayFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FeaturedToday | null> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { PRACTICE_PROGRESS_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, PRACTICE_PROGRESS_LIMIT))) return null;
    const { gameOfTheDay } = await import("@/lib/duel/gameOfTheDay");
    const { ukDayKey, ukDayWindow } = await import("@/lib/duel/daily");
    const day = ukDayKey(Date.now());
    const type = gameOfTheDay(day);
    if (!type) return null;
    const { readCountedPlaySince } = await import("@/lib/data/practice.server");
    const { data, error } = await readCountedPlaySince(client, context.userId, type, new Date(ukDayWindow(day).opensAt).toISOString());
    if (error) return null;
    return { day, type, played: data === true };
  });

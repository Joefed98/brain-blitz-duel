/**
 * Home's rival line's one read (stage 10 PR 10.7; the rules in ./rival.ts): any signed-in player, no input. A guest
 * gets no line. Ratings once rated play is open to everyone, else today's Daily.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RATED_PLAY_FOR_EVERYONE } from "@/config/ratedConfig";

import type { RivalAnswer } from "./rival";

export const rivalLineFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<RivalAnswer> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const { rivalLine } = await import("./rival.server");
    try {
      return await rivalLine(await adminDb(), context.userId, { ratedForEveryone: RATED_PLAY_FOR_EVERYONE });
    } catch (e) {
      console.warn(`[rival-line] ${e instanceof Error ? e.message : String(e)}`);
      return { line: null };
    }
  });

/**
 * The career page's one server function (25 Dec 2026; docs/rated/career.md): the caller's own career, or another
 * player's public one by public id or player number. Reads only; the phone sends nothing but whose page it wants.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { optional, record, text } from "@/lib/validate";

import type { CareerAnswer } from "./career";

export const careerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  // Type and size only (Security C2): an unknown or malformed id is answered "unavailable" itself.
  .inputValidator((input: { player?: string }) => ({ player: optional(record(input)["player"], (v) => text(v, 64, "player")) }))
  .handler(async ({ context, data }): Promise<CareerAnswer> => {
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { RATINGS_READ_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, RATINGS_READ_LIMIT))) return { ok: false, reason: "busy" };
    const { myCareer, theirCareer } = await import("./career.server");
    try {
      return data.player ? await theirCareer(client, context.userId, data.player, Date.now()) : await myCareer(client, context.userId, Date.now());
    } catch (error) {
      console.error("[career]", error instanceof Error ? error.message : error);
      return { ok: false, reason: "error" };
    }
  });

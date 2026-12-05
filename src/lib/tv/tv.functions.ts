/**
 * The room TV's server functions (stage 3, 4 Dec 2026; tv.ts, tv.server.ts):
 *  - tvCodeFn({ roomId }): a seated player's TV code for their room (made once, the same code after);
 *  - tvViewFn({ code, sound }): the TV's read-only view of the room, polled every TV_POLL_MS; rate limited per device and
 *    per network, so codes can't be guessed; `sound` (the TV's Sound on) is noted, so the room's phones know (tvShow.ts);
 *  - tvCardsFn({ code }): the players' cards (the look pass, 5 Dec 2026), asked for when the seats change.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isUuid } from "@/lib/duel/dbError";
import { ID_MAX } from "@/lib/duel/inputLimits";
import { bool, optional, record, text } from "@/lib/validate";
import { normaliseTvCode, TV_NO_CODE, type TvAnswer, type TvCards } from "./tv";

export const tvCodeFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => ({ roomId: text(record(input)["roomId"], ID_MAX, "roomId") }))
  .handler(async ({ data, context }): Promise<{ code: string } | null> => {
    if (!isUuid(data.roomId)) return null;
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { TV_CODE_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, TV_CODE_LIMIT))) return null;
    const { tvCodeFor } = await import("./tv.server");
    try {
      return await tvCodeFor(client, data.roomId, context.userId, Date.now());
    } catch {
      return null;
    }
  });

export const tvViewFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string; sound?: boolean }) => {
    const b = record(input);
    return { code: text(b["code"], 16, "code"), sound: optional(b["sound"], (v) => bool(v, "sound")) ?? false };
  })
  .handler(async ({ data, context }): Promise<TvAnswer> => {
    const code = normaliseTvCode(data.code);
    if (!code) return TV_NO_CODE;
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { IP_TV_VIEW_LIMIT, TV_VIEW_LIMIT, withinIpRateLimit, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, TV_VIEW_LIMIT)) || !(await withinIpRateLimit(IP_TV_VIEW_LIMIT, client)))
      return { ok: false, reason: "busy" };
    const { tvViewFor } = await import("./tv.server");
    try {
      return await tvViewFor(client, code, Date.now(), data.sound);
    } catch {
      return TV_NO_CODE;
    }
  });

export const tvCardsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => ({ code: text(record(input)["code"], 16, "code") }))
  .handler(async ({ data, context }): Promise<TvCards> => {
    const code = normaliseTvCode(data.code);
    if (!code) return {};
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { IP_TV_VIEW_LIMIT, PUBLIC_CARD_LIMIT, withinIpRateLimit, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, PUBLIC_CARD_LIMIT)) || !(await withinIpRateLimit(IP_TV_VIEW_LIMIT, client))) return {};
    const { tvCardsFor } = await import("./tv.server");
    try {
      return await tvCardsFor(client, code, Date.now());
    } catch {
      return {};
    }
  });

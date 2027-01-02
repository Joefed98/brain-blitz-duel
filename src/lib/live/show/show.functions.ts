/** The TV's and the phones' tickets to the show channel (app.server.ts). "off" while it is off, so nobody keeps asking. */
import { createServerFn } from "@tanstack/react-start";
import { SHOW_CHANNEL_ENABLED } from "@/config/liveRoomConfig";
import { TV_SHOW_ENABLED } from "@/config/tvShowConfig";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { optionalSupabaseAuth } from "@/lib/tv/optionalAuth";
import { normaliseTvCode } from "@/lib/tv/tv";
import { record, text, uuid } from "@/lib/validate";
import type { ShowTicketAnswer } from "./app.server";

const on = (): boolean => (SHOW_CHANNEL_ENABLED || TV_SHOW_ENABLED) && (process.env["LIVE_HMAC_KEY"] ?? "").length >= 32;

/** By the TV's code, with the TV view's own limits (tv.functions.ts), so codes can't be guessed here either. */
export const tvShowTicketFn = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: { code: string }) => ({ code: text(record(input)["code"], 16, "code") }))
  .handler(async ({ data, context }): Promise<ShowTicketAnswer | "off"> => {
    if (!on()) return "off";
    const code = normaliseTvCode(data.code);
    if (!code) return null;
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { IP_TV_VIEW_LIMIT, TV_CODE_VIEW_LIMIT, TV_VIEW_LIMIT, tvCodeKey, withinIpRateLimit, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (
      (context.userId && !(await withinRateLimit(client, context.userId, TV_VIEW_LIMIT))) ||
      !(await withinIpRateLimit(IP_TV_VIEW_LIMIT, client)) ||
      !(await withinRateLimit(client, await tvCodeKey(code), TV_CODE_VIEW_LIMIT))
    )
      return null;
    const { tvShowTicket } = await import("./app.server");
    const ticket = await tvShowTicket(client, code, Date.now());
    // On for the TV game show alone: no other room's TV has a line (tv/show/door.server.ts).
    return ticket && !(await (await import("@/lib/tv/show/door.server")).roomOnChannel(client, ticket.room, Date.now())) ? "off" : ticket;
  });

export const showTicketFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => ({ roomId: uuid(record(input)["roomId"], "roomId") }))
  .handler(async ({ data, context }): Promise<ShowTicketAnswer | "off"> => {
    if (!on()) return "off";
    const { adminDb } = await import("@/lib/data/db.server");
    const { phoneShowTicket } = await import("./app.server");
    const client = await adminDb();
    if (!(await (await import("@/lib/tv/show/door.server")).roomOnChannel(client, data.roomId, Date.now()))) return "off";
    const ticket = await phoneShowTicket(client, data.roomId, context.userId, Date.now());
    if (ticket) await (await import("@/lib/rated/rated.server")).noteSignOfLife(client, { roomId: data.roomId }, context.userId);
    return ticket;
  });

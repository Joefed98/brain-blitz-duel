/** The phone's way to ask for its live ticket (ticket.server.ts). Refused while live games are off, or the door is shut (match/door.server.ts). */
import { createServerFn } from "@tanstack/react-start";
import { LIVE_FIELD_ENABLED } from "@/config/liveFieldConfig";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { record, uuid, whole } from "@/lib/validate";
import type { LiveTicketAnswer } from "./ticket.server";

export const liveTicketFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; round: number }) => {
    const b = record(input);
    return { roomId: uuid(b["roomId"], "roomId"), round: whole(b["round"], 1, 99, "round") };
  })
  .handler(async ({ data, context }): Promise<LiveTicketAnswer> => {
    const secret = process.env["LIVE_HMAC_KEY"] ?? "";
    if (!LIVE_FIELD_ENABLED || secret.length < 32) return { ok: false, message: "Live games are off." };
    const { adminDb } = await import("@/lib/data/db.server");
    const { isRatedRoom, noteSignOfLife } = await import("@/lib/rated/rated.server");
    const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
    const { liveTicketFor } = await import("./ticket.server");
    const { askForSeat } = await import("../attempt/attempt.server");
    const client = await adminDb();
    if (!(await (await import("../match/door.server")).doorOpen(client))) return { ok: false, message: "Live games are off." };
    // The round's terms are fixed by whoever gets here first: the room as it opened the round, or this ask.
    if (!(await askForSeat(client, data.roomId, data.round, context.userId))) return { ok: false, message: "That round is over." };
    const [ranked, tournament] = await Promise.all([isRatedRoom(client, data.roomId), isTournamentRoom(client, data.roomId)]);
    const ticket = await liveTicketFor(client, context.userId, data.roomId, data.round, { secret, ranked, tournament, now: Date.now() });
    if (ticket.ok) await noteSignOfLife(client, { roomId: data.roomId }, context.userId);
    return ticket;
  });

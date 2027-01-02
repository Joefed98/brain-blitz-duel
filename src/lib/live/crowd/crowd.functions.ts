/** A phone's and a TV's way to ask for a ticket to the room's match (ticket.server.ts). Called by nothing yet, and refused while these games are off. */
import { createServerFn } from "@tanstack/react-start";
import { LIVE_CROWD_ENABLED } from "@/config/liveRoomConfig";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { record, uuid, whole } from "@/lib/validate";
import type { CrowdTicketAnswer } from "./ticket.server";

export const crowdTicketFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; round: number }) => {
    const b = record(input);
    return { roomId: uuid(b["roomId"], "roomId"), round: whole(b["round"], 1, 99, "round") };
  })
  .handler(async ({ data, context }): Promise<CrowdTicketAnswer> => {
    const secret = process.env["LIVE_HMAC_KEY"] ?? "";
    if (!LIVE_CROWD_ENABLED || secret.length < 32) return { ok: false, message: "Live games are off." };
    const { adminDb } = await import("@/lib/data/db.server");
    const { isMatchRoom } = await import("@/lib/tv/tv.server");
    const { crowdTicketFor } = await import("./ticket.server");
    const { askForSeat } = await import("../attempt/attempt.server");
    const client = await adminDb();
    if (!(await (await import("../match/door.server")).doorOpen(client))) return { ok: false, message: "Live games are off." };
    if (!(await askForSeat(client, data.roomId, data.round, context.userId))) return { ok: false, message: "That round is over." };
    const ticket = await crowdTicketFor(client, { userId: context.userId }, data.roomId, data.round, { secret, match: await isMatchRoom(client, data.roomId), now: Date.now() });
    if (ticket.ok) await (await import("@/lib/rated/rated.server")).noteSignOfLife(client, { roomId: data.roomId }, context.userId);
    return ticket;
  });

/** The round's match, once it is stored: what the live server told each phone at its end (record.server.ts). */
export const crowdRecordFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; round: number }) => {
    const b = record(input);
    return { roomId: uuid(b["roomId"], "roomId"), round: whole(b["round"], 1, 99, "round") };
  })
  .handler(async ({ data, context }): Promise<{ record: string | null }> => {
    if (!LIVE_CROWD_ENABLED) return { record: null };
    const { adminDb } = await import("@/lib/data/db.server");
    const { crowdRecordFor } = await import("./record.server");
    return { record: await crowdRecordFor(await adminDb(), context.userId, data.roomId, data.round) };
  });

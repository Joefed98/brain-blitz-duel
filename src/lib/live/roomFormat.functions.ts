/**
 * roomKindFn({ roomId }) (stage 3 PR 3): the room's kind for the stakes line's one rule (stakes.ts), for a caller seated in
 * the room only; null otherwise or on any failure, and then the line is not drawn. Asked once per game by the room
 * screen. Display only.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isUuid } from "@/lib/duel/dbError";
import { ID_MAX } from "@/lib/duel/inputLimits";
import { record, text } from "@/lib/validate";

import type { RoomKind } from "./stakes";

export const roomKindFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => ({ roomId: text(record(input)["roomId"], ID_MAX, "roomId") }))
  .handler(async ({ data, context }): Promise<RoomKind | null> => {
    if (!isUuid(data.roomId)) return null;
    const { adminDb } = await import("@/lib/data/db.server");
    const { roomKindFor } = await import("./roomFormat.server");
    try {
      return await roomKindFor(await adminDb(), data.roomId, context.userId);
    } catch {
      return null;
    }
  });

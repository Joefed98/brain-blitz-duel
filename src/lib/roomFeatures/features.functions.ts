import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { record, uuid } from "@/lib/validate";
import { NO_FEATURES, type RoomFeatures } from "./features";

/** What the room has, by its host; with no room, what rooms this account makes would have. Asked only by a build that has any. */
export const roomFeaturesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId?: string }) => {
    const b = record(input);
    return b["roomId"] === undefined ? {} : { roomId: uuid(b["roomId"], "roomId") };
  })
  .handler(async ({ data, context }): Promise<RoomFeatures> => {
    const [{ adminDb }, door] = await Promise.all([import("@/lib/data/db.server"), import("./door.server")]);
    try {
      const client = await adminDb();
      return "roomId" in data && data.roomId ? await door.featuresForRoom(client, data.roomId) : await door.featuresForHost(client, context.userId);
    } catch {
      return NO_FEATURES;
    }
  });

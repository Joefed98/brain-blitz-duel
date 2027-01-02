/** Watching's server functions (look.server.ts). All signed in; a build without the switch answers "off" and reads nothing. */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_PLAYERS } from "@/lib/duel/types";
import { featureBuilt } from "@/lib/roomFeatures/features";
import { record, text, uuid, whole } from "@/lib/validate";
import type { LookAnswer } from "./feed";
import type { LookRoomAnswer } from "./view";

async function doors() {
  const [{ adminDb }, limits, look] = await Promise.all([import("@/lib/data/db.server"), import("@/lib/duel/rateLimit.server"), import("./look.server")]);
  return { client: await adminDb(), limits, look };
}

const CODE = /^[A-Z0-9]{4,8}$/;

/** Keep looking at these seats. `fresh`: this phone has nothing of them yet. */
export const lookOnFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; seats: number[]; fresh: boolean }) => {
    const b = record(input);
    const seats = Array.isArray(b["seats"]) ? b["seats"].slice(0, MAX_PLAYERS).map((s) => whole(s, 1, MAX_PLAYERS, "seat")) : [];
    return { roomId: uuid(b["roomId"], "roomId"), seats, fresh: b["fresh"] === true };
  })
  .handler(async ({ data, context }): Promise<LookAnswer> => {
    if (!featureBuilt("watch")) return "off";
    const { client, limits, look } = await doors();
    if (!(await limits.withinRateLimit(client, context.userId, limits.LOOK_ASK_LIMIT))) return "busy";
    return look.askToLook(client, context.userId, data.roomId, data.seats, data.fresh);
  });

/** A friend's page: the room as it is now, with its players' cards when it has none yet. */
export const lookRoomFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string; cards?: boolean }) => ({ code: text(record(input)["code"], 8, "code").toUpperCase(), cards: record(input)["cards"] === true }))
  .handler(async ({ data, context }): Promise<LookRoomAnswer> => {
    if (!featureBuilt("watch") || !CODE.test(data.code)) return { ok: false, reason: "off" };
    const { client, limits, look } = await doors();
    if (!(await limits.withinRateLimit(client, context.userId, limits.LOOK_ASK_LIMIT))) return { ok: false, reason: "busy" };
    return look.lookRoom(client, context.userId, data.code, data.cards);
  });

/** Which of the rooms friends are playing in may be watched. */
export const watchableRoomsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { codes: string[] }) => {
    const codes = record(input)["codes"];
    return { codes: Array.isArray(codes) ? [...new Set(codes.filter((c): c is string => typeof c === "string" && CODE.test(c)))].slice(0, 12) : [] };
  })
  .handler(async ({ data, context }): Promise<string[]> => {
    if (!featureBuilt("watch") || !data.codes.length) return [];
    const { client, limits, look } = await doors();
    if (!(await limits.withinRateLimit(client, context.userId, limits.LOOK_ROOMS_LIMIT))) return [];
    return look.watchableRooms(client, context.userId, data.codes);
  });

/**
 * Connect a TV's server functions (pair.ts, pair.server.ts). The TV's two run with or without a sign-in, as the TV's own reads do; the
 * phone's three are signed in. A build without the switch answers "off" and reads nothing.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { featureBuilt } from "@/lib/roomFeatures/features";
import { record, text, uuid } from "@/lib/validate";
import { normaliseTvCode } from "../tv";
import { NO_ROOM_TV, type PairClaim, type PairOpen, type PairPoll, type RoomTvStatus } from "./pair";

async function doors() {
  const [{ adminDb }, limits, pair] = await Promise.all([import("@/lib/data/db.server"), import("@/lib/duel/rateLimit.server"), import("./pair.server")]);
  return { client: await adminDb(), limits, pair };
}

/** A TV with no room asks for a code to show. */
export const pairOpenFn = createServerFn({ method: "POST" }).handler(async (): Promise<PairOpen> => {
  if (!featureBuilt("tv")) return { ok: false, reason: "off" };
  const { client, limits, pair } = await doors();
  const { readOpenRoomFeatures } = await import("@/lib/data/roomFeatures.server");
  const { data: open } = await readOpenRoomFeatures(client);
  if (!open?.some((row) => row.feature === "tv")) return { ok: false, reason: "off" };
  if (!(await limits.withinIpRateLimit(limits.IP_TV_PAIR_OPEN_LIMIT, client))) return { ok: false, reason: "busy" };
  return pair.openPairing(client, Date.now());
});

/** The same TV asks whether a phone has given it a room. */
export const pairPollFn = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; secret: string }) => {
    const b = record(input);
    return { code: text(b["code"], 16, "code"), secret: text(b["secret"], 64, "secret") };
  })
  .handler(async ({ data }): Promise<PairPoll | { state: "busy" }> => {
    const code = normaliseTvCode(data.code);
    if (!featureBuilt("tv") || !code) return { state: "gone" };
    const { client, limits, pair } = await doors();
    if (!(await limits.withinIpRateLimit(limits.IP_TV_VIEW_LIMIT, client)) || !(await limits.withinRateLimit(client, await limits.tvCodeKey(code), limits.TV_PAIR_POLL_LIMIT))) return { state: "busy" };
    // A failed read throws, so the TV counts a dropped ask and never thinks its code is gone.
    return pair.pollPairing(client, code, data.secret, Date.now());
  });

/** A phone in the room gives it to the TV showing this code. */
export const pairClaimFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; code: string }) => {
    const b = record(input);
    return { roomId: uuid(b["roomId"], "roomId"), code: text(b["code"], 16, "code") };
  })
  .handler(async ({ data, context }): Promise<PairClaim> => {
    if (!featureBuilt("tv")) return { ok: false, reason: "off" };
    const code = normaliseTvCode(data.code);
    if (!code) return { ok: false, reason: "code" };
    const { client, limits, pair } = await doors();
    if (!(await limits.withinRateLimit(client, context.userId, limits.TV_PAIR_CLAIM_LIMIT)) || !(await limits.withinIpRateLimit(limits.IP_TV_PAIR_CLAIM_LIMIT, client))) return { ok: false, reason: "busy" };
    return pair.claimPairing(client, data.roomId, context.userId, code, Date.now());
  });

const roomInput = (input: { roomId: string }) => ({ roomId: uuid(record(input)["roomId"], "roomId") });

/** Disconnect the TV. */
export const dropRoomTvFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(roomInput)
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    if (!featureBuilt("tv")) return { ok: false };
    const { client, limits, pair } = await doors();
    if (!(await limits.withinRateLimit(client, context.userId, limits.TV_CODE_LIMIT))) return { ok: false };
    return pair.dropRoomTv(client, data.roomId, context.userId);
  });

/** Whether the room's TV is on, or has gone quiet. */
export const roomTvStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(roomInput)
  .handler(async ({ data, context }): Promise<RoomTvStatus> => {
    if (!featureBuilt("tv")) return NO_ROOM_TV;
    const { client, limits, pair } = await doors();
    if (!(await limits.withinRateLimit(client, context.userId, limits.TV_VIEW_LIMIT))) return NO_ROOM_TV;
    return pair.roomTvStatus(client, data.roomId, context.userId, Date.now());
  });

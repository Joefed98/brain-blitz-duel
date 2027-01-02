/**
 * The room TV's server functions (stage 3, 4 Dec 2026; tv.ts, tv.server.ts):
 *  - tvCodeFn({ roomId }): a seated player's TV code for their room (made once, the same code after);
 *  - tvViewFn({ code, sound }): the TV's read-only view of the room, polled every TV_POLL_MS; rate limited per network and
 *    per code (and per device when it is signed in), so codes can't be guessed; `sound` (the TV's Sound on) is noted, so the
 *    room's phones know (tvShow.ts);
 *  - tvCardsFn({ code }): the players' cards (the look pass, 5 Dec 2026), asked for when the seats change;
 *  - tvReplayFn({ code, round }): the round winner's replay for the results moment, under the results screen's rule; `slot`:
 *    another player's, for the game show's interval (show/interval.ts), which alone may ask for it;
 *  - tvWatchFn({ code, round }): the TV's ticket to watch the round's live match, where there is one it may show.
 * The reads run with or without a sign-in (optionalAuth.ts): a TV's browser may not be able to make a guest, and the
 * code is the secret. Only the signed-in TV is the room's watcher, whose live-score feed the database allows
 * (20261205110000_room_tv_live.sql), so a TV with no sign-in is sent no live topic. tvCodeFn, the phone, stays signed in.
 */
import { createServerFn } from "@tanstack/react-start";

import { LIVE_FIELD_ENABLED } from "@/config/liveFieldConfig";
import { LIVE_CROWD_ENABLED } from "@/config/liveRoomConfig";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isUuid } from "@/lib/duel/dbError";
import { ID_MAX } from "@/lib/duel/inputLimits";
import type { LiveTicketAnswer } from "@/lib/live/field/ticket.server";
import { optionalSupabaseAuth } from "./optionalAuth";
import { bool, optional, record, text, whole } from "@/lib/validate";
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
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: { code: string; sound?: boolean }) => {
    const b = record(input);
    return { code: text(b["code"], 16, "code"), sound: optional(b["sound"], (v) => bool(v, "sound")) ?? false };
  })
  .handler(async ({ data, context }): Promise<TvAnswer> => {
    const code = normaliseTvCode(data.code);
    if (!code) return TV_NO_CODE;
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { IP_TV_VIEW_LIMIT, TV_CODE_VIEW_LIMIT, TV_VIEW_LIMIT, tvCodeKey, withinIpRateLimit, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (
      (context.userId && !(await withinRateLimit(client, context.userId, TV_VIEW_LIMIT))) ||
      !(await withinIpRateLimit(IP_TV_VIEW_LIMIT, client)) ||
      !(await withinRateLimit(client, await tvCodeKey(code), TV_CODE_VIEW_LIMIT))
    )
      return { ok: false, reason: "busy" };
    const { tvViewFor } = await import("./tv.server");
    // A failed read is thrown, never answered as "no such code": the TV asks again on its next poll.
    const view = await tvViewFor(client, code, Date.now(), data.sound, context.userId);
    // No watcher without a sign-in, so no live feed to join (the TV would only retry a topic it can't read).
    return view.ok && !context.userId ? { ...view, live: null } : view;
  });

export const tvCardsFn = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: { code: string }) => ({ code: text(record(input)["code"], 16, "code") }))
  .handler(async ({ data, context }): Promise<TvCards> => {
    const code = normaliseTvCode(data.code);
    if (!code) return {};
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { IP_TV_VIEW_LIMIT, PUBLIC_CARD_LIMIT, TV_CODE_READ_LIMIT, tvCodeKey, withinIpRateLimit, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (
      (context.userId && !(await withinRateLimit(client, context.userId, PUBLIC_CARD_LIMIT))) ||
      !(await withinIpRateLimit(IP_TV_VIEW_LIMIT, client)) ||
      !(await withinRateLimit(client, await tvCodeKey(code), TV_CODE_READ_LIMIT))
    )
      return {};
    const { tvCardsFor } = await import("./tv.server");
    try {
      return await tvCardsFor(client, code, Date.now(), context.userId);
    } catch {
      return {};
    }
  });

export const tvReplayFn = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: { code: string; round: number; slot?: number }) => {
    const b = record(input);
    const slot = optional(b["slot"], (x) => whole(x, 1, 99, "slot"));
    return { code: text(b["code"], 16, "code"), round: whole(b["round"], 1, 99, "round"), ...(slot === undefined ? {} : { slot }) };
  })
  .handler(async ({ data, context }) => {
    const code = normaliseTvCode(data.code);
    if (!code) return null;
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { IP_TV_VIEW_LIMIT, PUBLIC_CARD_LIMIT, TV_CODE_READ_LIMIT, tvCodeKey, withinIpRateLimit, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (
      (context.userId && !(await withinRateLimit(client, context.userId, PUBLIC_CARD_LIMIT))) ||
      !(await withinIpRateLimit(IP_TV_VIEW_LIMIT, client)) ||
      !(await withinRateLimit(client, await tvCodeKey(code), TV_CODE_READ_LIMIT))
    )
      return null;
    const { tvReplayFor } = await import("./tv.server");
    try {
      return await tvReplayFor(client, code, data.round, Date.now(), context.userId, data.slot);
    } catch {
      return null;
    }
  });

/** The TV's ticket to watch a live match of two, or the whole room's party game; refused while live games are off, or their door is shut (live/match/door.server.ts). */
export const tvWatchFn = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: { code: string; round: number }) => {
    const b = record(input);
    return { code: text(b["code"], 16, "code"), round: whole(b["round"], 1, 99, "round") };
  })
  .handler(async ({ data, context }): Promise<LiveTicketAnswer> => {
    const secret = process.env["LIVE_HMAC_KEY"] ?? "";
    const off: LiveTicketAnswer = { ok: false, message: "Live games are off." };
    const code = normaliseTvCode(data.code);
    if (!(LIVE_FIELD_ENABLED || LIVE_CROWD_ENABLED) || secret.length < 32 || !code) return off;
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { IP_TV_VIEW_LIMIT, PUBLIC_CARD_LIMIT, TV_CODE_READ_LIMIT, tvCodeKey, withinIpRateLimit, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
    if (
      (context.userId && !(await withinRateLimit(client, context.userId, PUBLIC_CARD_LIMIT))) ||
      !(await withinIpRateLimit(IP_TV_VIEW_LIMIT, client)) ||
      !(await withinRateLimit(client, await tvCodeKey(code), TV_CODE_READ_LIMIT))
    )
      return off;
    if (!(await (await import("@/lib/live/match/door.server")).doorOpen(client))) return off;
    const { tvWatchFor } = await import("./tv.server");
    return tvWatchFor(client, code, data.round, Date.now(), secret, context.userId);
  });

import type { Db } from "@/lib/data/db.server";
import { NAME_MAX, NUMBER_MAX, SHORT_MAX } from "./inputLimits";
import { compact, maybe, numIn, record, text } from "@/lib/validate";
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { isDailyKind, shiftDayKey, ukDayKey, type DailyStatus } from "./daily";

/* -------------------------------------------------------------------------- */
/*  The daily challenge (21 Oct 2026; daily.server.ts): status, start, boards.  */
/*  The rounds themselves go through the async-room calls (asyncRoom.functions). */
/* -------------------------------------------------------------------------- */

/** The service-role client, typed on the generated schema (src/lib/data/db.server.ts). */
async function db(): Promise<Db> {
  const { adminDb } = await import("@/lib/data/db.server");
  return adminDb();
}

/**
 * Both dailies' state for this device today; `available: false` (card hidden) before the migration.
 * No session needed (the Play tab asks on every visit and must not sign a visitor in): the device id
 * is read from the call's bearer token when there is one, else both dailies read Play.
 */
export const dailyStatusFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<DailyStatus> => {
    const nowMs = Date.now();
    try {
      // L11: a no-sign-in read, counted per network (over the limit: the same "not available" answer as a failure).
      const { publicReadAllowed } = await import("./rateLimit.server");
      if (!(await publicReadAllowed())) throw new Error("public read limit");
      const client = await db();
      const { callerUserId } = await import("./betaRecord.server");
      const { dailyStatus } = await import("./daily.server");
      return await dailyStatus(client, await callerUserId(client), nowMs);
    } catch (err) {
      console.warn(`[daily] status: ${err instanceof Error ? err.message : String(err)}`);
      const day = ukDayKey(nowMs);
      const { ukDayWindow } = await import("./daily");
      return {
        available: false,
        failed: true,
        day,
        closesAt: ukDayWindow(day).closesAt,
        puzzle: { state: "play" },
        arcade: { state: "play" },
      };
    }
  },
);

/**
 * Starts (or continues) today's daily for this device: one attempt per device per daily, the
 * room dealt and stored on the day's first start. The name is shown on the boards exactly as set,
 * so an offensive one is refused with a friendly message. Rate limited.
 */
export const dailyStartFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { kind: string; displayName: string; colour?: number | null; icon?: string | null }) => {
    const b = record(input);
    return compact({ kind: text(b["kind"], SHORT_MAX, "kind"), displayName: text(b["displayName"], NAME_MAX, "displayName"), colour: maybe(b["colour"], (x) => numIn(x, -NUMBER_MAX, NUMBER_MAX, "colour")), icon: maybe(b["icon"], (x) => text(x, SHORT_MAX, "icon")) });  })
  .handler(async ({ data, context }) => {
    if (!isDailyKind(data.kind)) return { ok: false as const, message: "That daily doesn’t exist." };
    const nowMs = Date.now();
    const client = await db();
    const { attemptFor, startAttempt } = await import("./asyncRoom.server");
    const { dailyRoom, ensureDailyRoom, wholeDailyRoom } = await import("./daily.server");
    // Continuing never needs a new name, a new deal or a rate-limit hit.
    const today = await dailyRoom(client, data.kind, ukDayKey(nowMs));
    const existing = today ? await attemptFor(client, today.id, context.userId) : null;
    // (A room stored without its private half is finished first: nothing could be started or graded on it.)
    if (today && existing) {
      await wholeDailyRoom(client, data.kind, ukDayKey(nowMs), today);
      return { ok: true as const, roomId: today.id, created: false };
    }

    const { cleanDisplayName, nameRefusal } = await import("./displayName.server");
    // A signed-in player's board name is their username (playerName.server.ts); a guest's typed name is checked.
    const { accountNameOf } = await import("@/lib/names/playerName.server");
    const name = (await accountNameOf(client, context.userId)) ?? cleanDisplayName(data.displayName);
    if (!name) return { ok: false as const, message: "Enter a display name." };
    // offensiveName(name) and the reserved names, on the look-alike-folded name too (displayName.server.ts).
    const refusal = nameRefusal(name);
    if (refusal) {
      const { refusalWithSuggestions } = await import("@/lib/names/names.server");
      const { suggestions } = await refusalWithSuggestions("guest", refusal.reason);
      return { ok: false as const, message: refusal.message, nameRefused: true, suggestions };
    }
    const { DAILY_START_LIMIT, withinRateLimit } = await import("./rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, DAILY_START_LIMIT)))
      return { ok: false as const, message: "That’s a lot of tries. Give it a few minutes." };
    const { isPlayerColour, isPlayerIcon } = await import("./playerLook");
    const colour = isPlayerColour(data.colour) ? data.colour : null;
    const icon = isPlayerIcon(data.icon) ? data.icon : null;
    const room = await ensureDailyRoom(client, data.kind, nowMs, context.userId);
    const started = await startAttempt(client, room, context.userId, { name, colour, icon }, nowMs);
    if (!started.ok) return started;
    return { ok: true as const, roomId: room.id, created: started.created };
  });

/**
 * The caller's own line on a daily (today or yesterday). The old public board of everyone's names is retired
 * (13 Nov 2026, one identity everywhere): the Daily top 100 (leaderboards.functions.ts) is the one board, so this
 * answers only the caller's own row and line, never another player's name (a hidden under-18 included). The count
 * and the caller's place are unchanged; stored attempts are untouched.
 */
export const dailyBoardFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { kind: string; day: "today" | "yesterday" }) => {
    const b = record(input);
    return { kind: text(b["kind"], SHORT_MAX, "kind"), day: text(b["day"], SHORT_MAX, "day") as "today" | "yesterday" };
  })
  .handler(async ({ data, context }) => {
    if (!isDailyKind(data.kind)) throw new Error("That daily doesn’t exist.");
    const nowMs = Date.now();
    const today = ukDayKey(nowMs);
    const day = data.day === "yesterday" ? shiftDayKey(today, -1) : today;
    const { dailyBoard } = await import("./daily.server");
    const { ownDailyLine } = await import("./daily");
    return ownDailyLine(await dailyBoard(await db(), data.kind, day, context.userId, nowMs));
  });

/**
 * The phone's record of play in a match dealt with the fair-play rule (fairRule.ts, `fairRev`): the answer so far, sent
 * while the round runs, so what was played in time still counts when the last message doesn't get through. Kept, never
 * graded here, and nothing about it goes back to the phone.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminDb } from "@/lib/data/db.server";
import { bool, compact, optional, record, text, whole } from "@/lib/validate";

import { ANSWER_MAX, COUNT_MAX, ID_MAX } from "./inputLimits";

export const commitPlayFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number; seq: number; answer: string; latestOnly?: boolean }) => {
    const b = record(input);
    return compact({
      roomId: text(b["roomId"], ID_MAX, "roomId"),
      roundNumber: whole(b["roundNumber"], 0, COUNT_MAX, "roundNumber"),
      seq: whole(b["seq"], 0, COUNT_MAX, "seq"),
      answer: text(b["answer"], ANSWER_MAX, "answer"),
      latestOnly: optional(b["latestOnly"], (x) => bool(x, "latestOnly")),
    });
  })
  .handler(async ({ data, context }) => {
    const arrivedMs = Date.now();
    const { isUuid } = await import("./dbError");
    if (!isUuid(data.roomId)) return { ok: false as const };
    const client = await adminDb();
    const { PLAY_COMMIT_LIMIT, withinRateLimit } = await import("./rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, PLAY_COMMIT_LIMIT))) return { ok: false as const };
    const { keepPlay } = await import("./fairPlay.server");
    // The database checks the room, the round, the seat and the rule's stamp in the one call that stores it.
    const ok = await keepPlay(client, { duelId: data.roomId, userId: context.userId, round: data.roundNumber, seq: data.seq, answer: data.answer, latestOnly: data.latestOnly === true, arrivedMs });
    if (ok) await (await import("@/lib/rated/rated.server")).noteSignOfLife(client, { roomId: data.roomId }, context.userId);
    return { ok };
  });

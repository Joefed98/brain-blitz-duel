/**
 * Ranked story's server functions (30 Dec 2026; docs/rated/story.md). Every one but the shared link's is for a signed-in
 * player Ranked is open to (testers for now, src/config/ratedConfig.ts). A match or a moment that isn't the caller's
 * answers as one that isn't there.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Db } from "@/lib/data/db.server";
import { numIn, record, text } from "@/lib/validate";

import type { MatchStory, MomentDetail, SharedMoment, StoryAnswer } from "./story";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidOf = (v: unknown): string => (typeof v === "string" && UUID.test(v) ? v : "");

type Gate = { client: Db; refused: null } | { client: null; refused: "closed" | "busy" };
async function gate(userId: string): Promise<Gate> {
  const { adminDb } = await import("@/lib/data/db.server");
  const client = await adminDb();
  const { RATINGS_READ_LIMIT, withinRateLimit } = await import("@/lib/duel/rateLimit.server");
  if (!(await withinRateLimit(client, userId, RATINGS_READ_LIMIT))) return { client: null, refused: "busy" };
  const { storyOpen } = await import("./story.server");
  return (await storyOpen(client, userId)) ? { client, refused: null } : { client: null, refused: "closed" };
}
/** One call's work, or `otherwise` when it is refused or fails (said in the log, never to the phone). */
async function open<T>(userId: string, otherwise: T, work: (client: Db, server: typeof import("./story.server")) => Promise<T>): Promise<T> {
  try {
    const g = await gate(userId);
    return g.client ? await work(g.client, await import("./story.server")) : otherwise;
  } catch (error) {
    console.error("[story]", error instanceof Error ? error.message : error);
    return otherwise;
  }
}

/** Everything Home, the career page and its pages draw. */
export const storyFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StoryAnswer> => {
    try {
      const g = await gate(context.userId);
      if (!g.client) return { ok: false, reason: g.refused };
      const { myStory } = await import("./story.server");
      const story = await myStory(g.client, context.userId, Date.now());
      return story ? { ok: true, story } : { ok: false, reason: "error" };
    } catch (error) {
      console.error("[story]", error instanceof Error ? error.message : error);
      return { ok: false, reason: "error" };
    }
  });

/** A match of the caller's own: the rival's record, and its moment once it is over. */
export const matchStoryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { matchId: string }) => ({ matchId: uuidOf(record(input)["matchId"]) }))
  .handler(({ context, data }): Promise<MatchStory> => {
    const none: MatchStory = { rival: null, moment: null, stars: {} };
    return data.matchId ? open(context.userId, none, (client, s) => s.matchStory(client, context.userId, data.matchId, Date.now())) : Promise.resolve(none);
  });

/** One of the caller's own moments, with the round it is drawn from. */
export const momentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: uuidOf(record(input)["id"]) }))
  .handler(({ context, data }): Promise<MomentDetail | null> => (data.id ? open(context.userId, null, (client, s) => s.momentDetail(client, context.userId, data.id, Date.now())) : Promise.resolve(null)));

export const pinMomentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; pinned: boolean }) => ({ id: uuidOf(record(input)["id"]), pinned: record(input)["pinned"] === true }))
  .handler(({ context, data }): Promise<{ ok: boolean }> =>
    open(context.userId, { ok: false }, async (client, s) => ({ ok: !!data.id && (await s.pinMoment(client, context.userId, data.id, data.pinned)).data })),
  );

/** The link to one of the caller's own moments (testers only make one; anyone can open it). */
export const shareMomentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; showName: boolean; pick: number }) => {
    const b = record(input);
    return { id: uuidOf(b["id"]), showName: b["showName"] === true, pick: Math.trunc(numIn(b["pick"], 0, 9, "pick")) };
  })
  .handler(({ context, data }): Promise<{ ok: true; code: string } | { ok: false; message: string }> =>
    open(context.userId, { ok: false, message: "That didn’t work. Try again." }, async (client, s) => (data.id ? s.shareMoment(client, context.userId, data, Date.now()) : { ok: false, message: "That moment can’t be shared." })),
  );

/** Turns every link to one of the caller's own moments off. */
export const unshareMomentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: uuidOf(record(input)["id"]) }))
  .handler(({ context, data }): Promise<{ ok: boolean }> => open(context.userId, { ok: false }, async (client, s) => ({ ok: !!data.id && !(await s.unlinkMoment(client, context.userId, data.id)).error })));

/** A finished season's story was shown. */
export const seasonStorySeenFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { season: string; startMs: number }) => {
    const b = record(input);
    return { season: text(b["season"], 64, "season"), startMs: Math.trunc(numIn(b["startMs"], 0, 8_640_000_000_000_000, "startMs")) };
  })
  .handler(({ context, data }): Promise<{ ok: boolean }> => open(context.userId, { ok: false }, async (client, s) => ({ ok: (await s.markSeasonStorySeen(client, context.userId, data.season, data.startMs)).data })));

/** A shared moment, for anyone with its link: no sign-in, and nothing of either account but what the page draws. */
export const sharedMomentFn = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string }) => ({ code: text(record(input)["code"], 32, "code").toLowerCase() }))
  .handler(async ({ data }): Promise<{ found: SharedMoment | null; busy?: true }> => {
    const { publicReadAllowed } = await import("@/lib/duel/rateLimit.server");
    if (!(await publicReadAllowed())) return { found: null, busy: true };
    if (!/^[a-z0-9]{12}$/.test(data.code)) return { found: null };
    const { adminDb } = await import("@/lib/data/db.server");
    const { sharedMoment } = await import("./story.server");
    try {
      return { found: await sharedMoment(await adminDb(), data.code, Date.now()) };
    } catch (error) {
      console.error("[story]", error instanceof Error ? error.message : error);
      return { found: null, busy: true };
    }
  });

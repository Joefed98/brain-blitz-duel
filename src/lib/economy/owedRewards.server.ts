/**
 * Rewards still owed (server reliability, 24 Dec 2026; docs/history/economy-and-accounts.md). A match's or a
 * tournament's result is stored first and what it earns second; when the second write fails, `oweReward` keeps the
 * exact call that failed, and `payOwedRewards` makes it again under its own key, so it is paid once and never lost:
 *
 *   joules         pass Joules (pass.server.ts creditJoulesNow), paid before the player's pass is next read
 *   season_match   a rated match's note in the player's season (seasons.server.ts), before their seasons are next read
 *   season_tier    a tier the standings job gave, likewise
 *   badge          a tournament badge and its coins, {slug, detail} (written by the Arena duel's own settle, which also
 *                  writes its Joules here: tournament_arena_settle_owed)
 *
 * The standings job pays everyone's as well (rewards.server.ts). Server only.
 */
import type { Db } from "@/lib/data/db.server";
import { deleteOwedReward, insertOwedReward, readOwedRewards, type OwedRewardRow } from "@/lib/data/owedRewards.server";
import { isMissingRelation, orThrow } from "@/lib/duel/dbError";

export type OwedKind = "joules" | "season_match" | "season_tier" | "badge";
export const SEASON_KINDS: readonly OwedKind[] = ["season_match", "season_tier"];

/** Tries at writing the owed row: the last chance to remember it. */
const OWE_TRIES = 3;
/** The most paid in one call. */
const PAY_LIMIT = 200;

/** Keeps a reward whose write failed. Throws when that can't be stored either: the caller's own work is tried again. */
export async function oweReward(client: Db, input: { userId: string; key: string; kind: OwedKind; what: unknown }): Promise<void> {
  let answer = await insertOwedReward(client, input);
  for (let i = 1; answer.error && i < OWE_TRIES; i++) answer = await insertOwedReward(client, input);
  orThrow(answer, "owed reward");
}

async function pay(client: Db, row: OwedRewardRow): Promise<void> {
  if (row.kind === "joules") {
    const { creditJoulesNow } = await import("@/lib/pass/pass.server");
    await creditJoulesNow(client, row.what as unknown as Parameters<typeof creditJoulesNow>[1]);
    return;
  }
  if (row.kind === "badge") {
    const { awardBadge } = await import("@/lib/badges/badges.server");
    const what = row.what as unknown as { slug: string; detail: Record<string, string | number | boolean> };
    await awardBadge(client, row.user_id, what.slug, what.detail);
    return;
  }
  const seasons = await import("@/lib/seasons/seasons.server");
  if (row.kind === "season_match") await seasons.noteRatedMatchInSeason(client, row.what as unknown as Parameters<typeof seasons.noteRatedMatchInSeason>[1]);
  else await seasons.noteTierInSeason(client, row.what as unknown as Parameters<typeof seasons.noteTierInSeason>[1]);
}

/**
 * Pays what is owed (one player's, or everyone's), each under its own key, and answers how many. A row that still
 * can't be paid stays for the next time; the first failure is thrown once the rest have been tried.
 */
export async function payOwedRewards(client: Db, input: { userId?: string; kinds: readonly OwedKind[] }): Promise<number> {
  const owed = await readOwedRewards(client, { ...input, limit: PAY_LIMIT });
  // A database behind its migrations has nothing owed.
  if (owed.error && isMissingRelation(owed.error)) return 0;
  let paid = 0;
  let failed: unknown = null;
  for (const row of orThrow(owed, "owed rewards")) {
    try {
      await pay(client, row);
      orThrow(await deleteOwedReward(client, row), "owed reward paid");
      paid++;
    } catch (err) {
      failed ??= err;
    }
  }
  if (failed) throw failed;
  return paid;
}

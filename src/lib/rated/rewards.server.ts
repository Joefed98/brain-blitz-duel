/**
 * What a rated match earns beyond its ratings (wave 3, session W3a; docs/rated/ratings-interface.md). Server only.
 *
 *   finishRatedMatch(client, result)   recordRatedMatch, then the competitive badges each player's record now earns
 *                                      (through C2's badge_award, so each is awarded once). The match engine (W3b)
 *                                      calls this one.
 *   runStandingsAndBadges(client)      the standings job, then the tier badges for players whose tier rose to Storm
 *                                      or above (the Cron Trigger's task).
 *
 * Joules: each live player's amount is in the outcome and stored on their match row; finishRatedMatch credits it through
 * D2's hook (creditRatedMatchJoules, src/lib/pass/pass.server.ts) under the stored ratedJoulesKey, so it pays once
 * however often it is asked (also on a duplicate). A credit or season note that fails is kept as owed and paid later
 * under the same key (src/lib/economy/owedRewards.server.ts, 24 Dec 2026), as a settled match is never asked for again. D2's hook pays only an
 * account with the pass open (testers until PASS_FOR_EVERYONE) and applies the day's soft cap.
 *
 * Seasons (wave 4 W4d, docs/seasons/README.md): each live player's match, with the tier shown after it, is noted in the
 * season they are in (noteRatedMatchInSeason, idempotent on the match, a duplicate too), and the standings job's tier
 * changes likewise (noteTierInSeason), so a season's peak is the tier actually held.
 *
 * Kept apart from ratings.server.ts so the ratings engine itself reaches no economy module (a Legendary badge pays
 * coins): ratings-check proves it.
 */

import type { Db } from "@/lib/data/db.server";
import type { RatedMatchOutcome, RatedMatchResult, RatedPlayerChange } from "@/lib/data/ratings";
import { refreshGameStandings } from "@/lib/data/story.server";
import { oweReward, payOwedRewards, SEASON_KINDS } from "@/lib/economy/owedRewards.server";

import { rateMatchGames, rateOwedGames } from "./gameRatings.server";
import { GAME_VERSIONS } from "./gameVersions";
import { ratedJoulesKey } from "./joules";
import { RATED_BADGES, recordRatedMatch, runStandingsJob, type StandingsJobResult } from "./ratings.server";
import { tierRank } from "./tiers";

/** Checks every badge rule for one player and answers the competitive badges newly awarded (never throws). */
export async function awardRatedBadges(client: Db, userId: string, nowMs: number = Date.now()): Promise<string[]> {
  try {
    const { evaluateBadges } = await import("@/lib/badges/badges.server");
    const { awarded } = await evaluateBadges(client, userId, nowMs);
    await grantTop500Frame(client, userId);
    await grantPlacementCharacter(client, userId);
    return awarded.filter((s) => RATED_BADGES.includes(s));
  } catch {
    return [];
  }
}

/** The Top 500 frame (Joe, 13 Nov 2026; docs/cosmetics-review): kept forever, given with the Top 500 badge. */
export const TOP_500_FRAME = "frame.top-500";

/**
 * Gives the Top 500 frame to a player who holds the Top 500 badge (their shown tier became Top 500), at the moment the
 * badge is awarded and on every later check (idempotent: an owner answers owned). Dormant while the frame is withdrawn:
 * the grant answers withdrawn and gives nothing, and economy.restore_item gives it to every badge holder once Joe
 * restores the frame. Never fails the match.
 */
export async function grantTop500Frame(client: Db, userId: string): Promise<string> {
  try {
    const { readPlayerBadges } = await import("@/lib/data/badges.server");
    const badges = await readPlayerBadges(client, userId);
    if (badges.error || !badges.data.some((b) => b.badge === "top-500")) return "no_badge";
    const { grantItem } = await import("@/lib/economy/economy.server");
    return await grantItem(client, { userId, itemId: TOP_500_FRAME, how: "earned" });
  } catch {
    return "error";
  }
}

/** The character earned by finishing placement (27 Dec 2026, Joe; docs/cast/README.md). */
export const PLACEMENT_CHARACTER = "character.switch";

/**
 * Gives Switch to a player who holds the Placed badge (5 placement matches finished; the badge outlives a season's fresh
 * placement, so he is earned once and kept): as the badge is awarded, and when the player opens You, for anyone placed
 * before he existed. Idempotent: an owner answers owned. Never fails the match.
 */
export async function grantPlacementCharacter(client: Db, userId: string): Promise<string> {
  try {
    const { readPlayerBadges } = await import("@/lib/data/badges.server");
    const badges = await readPlayerBadges(client, userId);
    if (badges.error || !badges.data.some((b) => b.badge === "placed")) return "no_badge";
    const { grantItem } = await import("@/lib/economy/economy.server");
    return await grantItem(client, { userId, itemId: PLACEMENT_CHARACTER, how: "earned" });
  } catch {
    return "error";
  }
}

/**
 * Records a finished rated match, credits each live player's Joules through D2's hook, and awards the competitive
 * badges it earns (each player's `badges`). Joules are credited on a duplicate too (idempotent under the key).
 */
export async function finishRatedMatch(client: Db, result: unknown, nowMs: number = Date.now()): Promise<RatedMatchOutcome> {
  const outcome = await recordRatedMatch(client, result, nowMs);
  if (!outcome.ok) return outcome;
  // Each game's own rating (2 Jan 2027): once per match, from what was just stored; it never fails or changes the match.
  await rateMatchGames(client, outcome.matchId);
  const match = result as RatedMatchResult;
  const long = !(match.format.kind === "duel" && match.format.bestOf === 3);
  const { creditRatedMatchJoules } = await import("@/lib/pass/pass.server");
  const atMs = match.finishedAt ? Math.min(Date.parse(match.finishedAt), nowMs) : nowMs;
  for (const p of outcome.players) {
    if (p.side !== "live" || p.joules <= 0) continue;
    await creditRatedMatchJoules(client, { userId: p.playerId, matchId: outcome.matchId, won: p.result === "win", long, atMs, key: ratedJoulesKey(outcome.matchId, p.playerId) });
  }
  // A match already recorded has already been noted in the season, so only its first settlement can say.
  if (outcome.status === "recorded")
    for (const p of outcome.players) if (p.side === "live") await noteHeldBefore(client, p, new Date(atMs).toISOString());
  for (const p of outcome.players) {
    // Live players only (a recorded run's owner gets nothing from it; the live player's match counts), and never a
    // match frozen for a flagged run: it counts for nothing (Joe's rule, W3a).
    if (p.side !== "live" || p.frozen === "flagged_run") continue;
    const what = {
      userId: p.playerId,
      matchId: outcome.matchId,
      finishedAt: new Date(atMs).toISOString(),
      tier: p.tier.after?.tier ?? null,
      tierLabel: p.tier.after?.label ?? null,
      placementDone: p.placement.done,
    };
    await noteSeason(client, { kind: "season_match", what }, `${outcome.matchId}:${p.playerId}`);
  }
  if (outcome.status !== "recorded") return outcome;
  for (const p of outcome.players) {
    if (p.side !== "live") continue;
    p.badges = await awardRatedBadges(client, p.playerId, nowMs);
  }
  return outcome;
}

/**
 * What the pass really credited one player for one match (E6, 26 Dec 2026), read when the result is asked for: less than
 * the match's own amount past the day's soft cap, 0 with no pass open to them, and `owed` while a credit that failed
 * waits to be made again. Null when it can't be read: the result then says nothing about Joules.
 */
export async function creditedJoules(client: Db, userId: string, matchId: string): Promise<{ amount: number; owed: boolean } | null> {
  const key = ratedJoulesKey(matchId, userId);
  const { readJoulesOf } = await import("@/lib/data/pass.server");
  const { readOwes } = await import("@/lib/data/owedRewards.server");
  const [credited, owed] = await Promise.all([readJoulesOf(client, { userId, key }), readOwes(client, { userId, kind: "joules", key })]);
  if (credited.error || owed.error) return null;
  return { amount: credited.data ?? 0, owed: credited.data === null && owed.data };
}

/** Whether a promotion is back to a tier this season has seen (RatedPlayerChange.heldBefore). Never fails the match. */
async function noteHeldBefore(client: Db, p: RatedPlayerChange, at: string): Promise<void> {
  const { before, after } = p.tier;
  if (!before || !after || tierRank(after.tier) <= tierRank(before.tier)) return;
  try {
    const { readSeasonView } = await import("@/lib/data/seasons.server");
    const { shapeSeasonView } = await import("@/lib/seasons/seasons.server");
    const view = await readSeasonView(client, p.playerId, at);
    if (view.error) return;
    const peak = shapeSeasonView(view.data).current?.peak ?? null;
    p.heldBefore = peak !== null && tierRank(peak) >= tierRank(after.tier);
  } catch {
    /* unread: the full moment plays */
  }
}

type Seasons = typeof import("@/lib/seasons/seasons.server");
type SeasonNote =
  | { kind: "season_match"; what: Parameters<Seasons["noteRatedMatchInSeason"]>[1] }
  | { kind: "season_tier"; what: Parameters<Seasons["noteTierInSeason"]>[1] };

/**
 * The season note. One that fails is kept as owed and made again later (owedRewards.server.ts): the settled match is
 * never asked for again. Throws only when it can't be kept either, so the settlement itself is tried again.
 */
async function noteSeason(client: Db, note: SeasonNote, key: string): Promise<void> {
  try {
    const seasons = await import("@/lib/seasons/seasons.server");
    if (note.kind === "season_match") await seasons.noteRatedMatchInSeason(client, note.what);
    else await seasons.noteTierInSeason(client, note.what);
  } catch (err) {
    console.warn(`[rated] season note owed for ${key}: ${err instanceof Error ? err.message : String(err)}`);
    await oweReward(client, { userId: note.what.userId, key, kind: note.kind, what: note.what });
  }
}

/** The standings job, then the tier badges (Storm Chaser, Lightning Strikes, Top 500) for those who rose. */
export async function runStandingsAndBadges(client: Db, nowMs: number = Date.now()): Promise<StandingsJobResult> {
  const job = await runStandingsJob(client, nowMs);
  let failed: unknown = null;
  const at = new Date(nowMs).toISOString();
  for (const c of job.changed)
    await noteSeason(client, { kind: "season_tier", what: { userId: c.playerId, at, tier: c.to, tierLabel: c.label } }, `standings:${c.playerId}:${at}`).catch((err: unknown) => void (failed ??= err));
  for (const c of job.changed) if (tierRank(c.to) >= tierRank("storm")) await awardRatedBadges(client, c.playerId, nowMs);
  // Each game's places for the day (docs/rated/story.md): the first run of a UK day works them out, the rest answer at once.
  await refreshGameStandings(client, GAME_VERSIONS, nowMs).then((r) => void (r.error && (failed ??= new Error(`game standings: ${r.error.message}`))), (err: unknown) => void (failed ??= err));
  // Matches whose games a failure left uncounted (gameRatings.server.ts).
  await rateOwedGames(client).catch((err: unknown) => void (failed ??= err));
  // Whatever an earlier failure left owed to anyone. The job's own work is done, so a failure is said last.
  await payOwedRewards(client, { kinds: ["joules", "badge", ...SEASON_KINDS] }).catch((err: unknown) => void (failed ??= err));
  if (failed) throw failed;
  return job;
}

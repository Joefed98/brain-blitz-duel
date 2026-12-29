/**
 * Practice progress on the server (wave 2 train C, C1a; docs/practice-progress.md): a player's stars, bests and gems
 * from the stored progress rows, what a counted run did, and its analytics events. Server only; every database call
 * goes through src/lib/data/practiceProgress.server.ts and src/lib/data/economy.server.ts.
 */
import { readGemUnlocks } from "@/lib/data/economy.server";
import type { Db } from "@/lib/data/db.server";
import {
  countPracticePlay,
  readFreshStartAt,
  readPracticeProgress,
  readRefreshNoteDue,
  readUncountedPlays,
  type PracticeRecordOutcome,
} from "@/lib/data/practiceProgress.server";
import { isMissingRelation, orThrow } from "@/lib/duel/dbError";

import type { PracticeProgressView, PracticeRunProgress } from "./progress";
import { levelOf, starCounts, STAR_LEVELS, type PracticeLevel } from "./progressRules";

/** A run still being graded isn't left over: its own count comes within this. */
const LEFT_OVER_AFTER_MS = 10_000;
/** How far back a play that was never counted is looked for, and the most counted in one read. */
const LEFT_OVER_WITHIN_MS = 30 * 86_400_000;
const LEFT_OVER_LIMIT = 50;

/**
 * Counts the player's stored plays whose count failed when they were graded (server reliability, 24 Dec 2026): the
 * play's own row, still uncounted, is the job, and practice_record_play counts it once whoever asks. Answers how many
 * are still to be counted.
 */
async function countLeftOver(client: Db, userId: string, freshStartAt: string | null, nowMs: number): Promise<number> {
  if (!freshStartAt) return 0;
  const left = await readUncountedPlays(client, {
    userId,
    fromIso: new Date(Math.max(Date.parse(freshStartAt), nowMs - LEFT_OVER_WITHIN_MS)).toISOString(),
    toIso: new Date(nowMs - LEFT_OVER_AFTER_MS).toISOString(),
    limit: LEFT_OVER_LIMIT,
  });
  let still = 0;
  for (const playId of orThrow(left, "uncounted plays")) {
    const counted = await countPracticePlay(client, playId);
    if (counted.error || !counted.data) {
      console.warn(`[practice] play ${playId} still to be counted: ${counted.error?.message ?? "no answer"}`);
      still++;
      continue;
    }
    void recordProgressEvents(counted.data, userId);
    if (counted.data.star_earned || (counted.data.gems_unlocked?.length ?? 0) > 0)
      void import("@/lib/badges/badges.server").then((b) => b.evaluateBadges(client, userId)).catch(() => {});
  }
  return still;
}

/** A player's whole progress, read from the server's rows (any run whose count failed is counted first). */
export async function progressFor(client: Db, userId: string, nowMs: number = Date.now()): Promise<PracticeProgressView> {
  const start = await readFreshStartAt(client);
  // Unread is never shown as "nothing yet" (a database behind its migrations has none of either).
  if (start.error && !isMissingRelation(start.error)) throw new Error("Couldn’t load your practice progress.");
  const [pending] = await Promise.all([
    countLeftOver(client, userId, start.data, nowMs),
    // Imported here only: the challenges' rules are a big list, and most reads of the progress owe nothing.
    import("@/lib/challenges/challenges.server").then((c) => c.settleOwedChallenges(client, userId, nowMs)),
  ]);
  const [rows, gems, seen] = await Promise.all([
    readPracticeProgress(client, userId),
    readGemUnlocks(client, userId),
    readRefreshNoteDue(client, userId),
  ]);
  if (rows.error || (gems.error && !isMissingRelation(gems.error))) throw new Error("Couldn’t load your practice progress.");
  const games: PracticeProgressView["games"] = {};
  let stars = 0;
  for (const r of rows.data) {
    const level: PracticeLevel = levelOf(r.level);
    const star = r.star_at !== null && STAR_LEVELS.includes(level);
    // A retired game's stars stay stored but count for nothing (progressRules.ts starCounts).
    if (star && starCounts(r.game_id, level)) stars += 1;
    (games[r.game_id] ??= {})[level] = { best: r.best_score, star, starScore: star ? r.star_score : null };
  }
  return {
    games,
    stars,
    gems: gems.error ? [] : gems.data,
    // Nothing to show unless the note is due (a player from before the fresh start who hasn't seen it).
    noteSeen: seen.error ? true : !seen.data,
    freshStartAt: start.data,
    ...(pending ? { pending } : {}),
  };
}

/** What the phone is told about a run that is stored and not counted yet: nothing earned or beaten until it is. */
export const PENDING_RUN = (level: PracticeLevel): PracticeRunProgress => ({
  pending: true,
  counted: false,
  level,
  best: null,
  previousBest: null,
  improved: false,
  star: false,
  starEarned: false,
  starTotal: 0,
  gemsUnlocked: [],
});

/** What the phone is told about one counted run. */
export function runProgressOf(outcome: PracticeRecordOutcome): PracticeRunProgress {
  return {
    counted: outcome.counted === true,
    level: levelOf(outcome.level),
    best: typeof outcome.best === "number" ? outcome.best : null,
    previousBest: typeof outcome.previous_best === "number" ? outcome.previous_best : null,
    improved: outcome.improved === true,
    star: outcome.star === true,
    starEarned: outcome.star_earned === true,
    starTotal: typeof outcome.star_total === "number" ? outcome.star_total : 0,
    gemsUnlocked: Array.isArray(outcome.gems_unlocked) ? outcome.gems_unlocked.filter((g) => typeof g === "string") : [],
  };
}

/** star_earned, best_set and gem_unlocked for one counted run (fire-and-forget, never throws). */
export async function recordProgressEvents(outcome: PracticeRecordOutcome, userId: string): Promise<void> {
  if (!outcome.counted || !outcome.game) return;
  try {
    const { recordEvents } = await import("@/lib/data/events.server");
    type AnalyticsEvent = import("@/lib/data/events.server").AnalyticsEvent;
    const level = levelOf(outcome.level);
    const game = outcome.game;
    const events: AnalyticsEvent[] = [];
    // No mode: these describe the account's progress, not a round (a practice round is game_started / game_finished).
    const base = { playerId: userId, game };
    if (outcome.best_set) events.push({ event: "best_set", ...base, score: outcome.best ?? null, props: { level } });
    if (outcome.star_earned) events.push({ event: "star_earned", ...base, props: { level } });
    for (const gem of outcome.gems_unlocked ?? []) events.push({ event: "gem_unlocked", playerId: userId, props: { gem } });
    if (events.length) recordEvents(events);
  } catch {
    /* analytics never fails a practice grade */
  }
}

/**
 * The practice challenges' server side (wave 2 C1b; docs/challenges/catalogue.md). The one checker is
 * `evaluateChallenge` (src/lib/duel/practiceChallenges.ts), called here on the server's own graded result of a
 * Practice run (online, or an offline run once it is synced and graded), never on anything the phone says: the play
 * C1a's practice_record_play counted, read back from its stored breakdown and level (gradePracticeRun's onCounted,
 * docs/practice-progress.md). Rooms, the Daily and friend challenges never count.
 *
 * Each challenge's best value and its completion are kept in public.practice_challenge_progress (one row per player and
 * challenge, written only by the service-role functions). Coins (100 or 250) are paid through A1's ledger, reason
 * challenge_reward, once per challenge per account; a guest's completions are kept and paid the first time
 * `payPendingChallengeRewards` runs once that guest is an account (sign-up, the next graded run, or opening the list).
 *
 * Retries (Joe, 11 Nov 2026): a coin challenge completes, and pays, only on the player's first graded run of a deal
 * (public.practice_challenge_deals, keyed by a digest of the sealed deal); a retry of the same deal can still complete
 * challenges that pay nothing. A run with no deal key, or one whose note fails, counts as a retry (it fails closed).
 *
 * Analytics: challenge_completed (game, props.challenge, props.level, props.coins), and coins_credited for each payment.
 * Never fails a grade: every database error is logged and the run's grade returns as it was.
 */
import { recordEvents } from "@/lib/data/events.server";
import type { Db } from "@/lib/data/db.server";
import { noteChallengeDeal, payDueChallenges, readChallengeProgress, recordChallengeRun, type ChallengePaid } from "@/lib/data/practiceChallenges.server";
import { keepPlayChallenges, readChallengesOwed, type OwedChallengePlay } from "@/lib/data/practiceProgress.server";
import { isPlayable } from "@/lib/duel/catalogue";
import { challengeById, challengesFor, evaluateChallenge, withoutPhoneTime, type ChallengeLevel, type GradedRun } from "@/lib/duel/practiceChallenges";

/** A challenge a run completed, as the phone shows it (the moment and the list). */
export interface ChallengeCompletion {
  id: string;
  /** Coins this completion pays (0: none). */
  coins: number;
  /** Whether those coins were paid now (false for a guest: paid on becoming an account). */
  paid: boolean;
}

/** One challenge's state for the lists (Practice and Profile). */
export interface ChallengeProgressView {
  id: string;
  best: number;
  done: boolean;
  /** When it was completed (ISO), once done. */
  doneAt: string | null;
  coins: number;
  paid: boolean;
}

function warn(message: string): void {
  console.warn(`[challenges] ${message}`);
}

/** The run's play, for one checked from what is stored: completions it made before a failure are still its own. */
interface StoredRun {
  storedAt: string;
}

/**
 * Checks one server-graded Practice run against its game's challenges and records the result: the best value of
 * every challenge the run moved, the ones it completed, and their coins for an account. Returns the completions.
 */
export async function checkPracticeChallenges(
  client: Db,
  userId: string,
  type: string,
  graded: { score: number; isCorrect: boolean; reactionAvgMs: number | null; extra: Record<string, unknown> | null },
  dealKey: string | null,
  level: ChallengeLevel | null = null,
  classicClock?: GradedRun["classicClock"],
  /** The deal's first run, sent again before it was checked (practice.functions.ts): its deal may be noted already. */
  sameRun = false,
): Promise<ChallengeCompletion[]> {
  const run: GradedRun = { classicClock, score: graded.score, isCorrect: graded.isCorrect, reactionAvgMs: graded.reactionAvgMs, extra: graded.extra, level };
  return (await checkRun(client, userId, type, run, dealKey, sameRun, null)).completed;
}

/** `complete` is false when a write failed (each is tried twice): the run has more to be checked for. */
async function checkRun(
  client: Db,
  userId: string,
  type: string,
  run: GradedRun,
  dealKey: string | null,
  sameRun: boolean,
  stored: StoredRun | null,
  phoneTimed = false,
): Promise<{ completed: ChallengeCompletion[]; complete: boolean }> {
  const firstRun = (await isFirstRun(client, userId, dealKey)) || (sameRun && dealKey !== null);
  const done: { id: string; level: ChallengeLevel; coins: number }[] = [];
  const earlier: typeof done = [];
  let complete = true;
  for (const c of challengesFor(type)) {
    // Coins that depend on the time taken need a run the server timed (Joe, 26 Dec 2026).
    const evaluated = evaluateChallenge(c, phoneTimed && c.coins > 0 ? withoutPhoneTime(run) : run);
    const value = evaluated.value;
    // A coin challenge completes only on the player's first graded run of this deal.
    const met = evaluated.met && (c.coins === 0 || firstRun);
    // Nothing to keep: a run that moved no bar and completed nothing writes nothing.
    if (!met && value <= 0) continue;
    const input = { userId, challengeId: c.id, gameId: c.type, value, met, coins: c.coins };
    let { data, error } = await recordChallengeRun(client, input);
    let again = false;
    if (error) {
      again = true;
      ({ data, error } = await recordChallengeRun(client, input));
    }
    if (error || !data || data.status !== "ok") {
      warn(`not recorded: ${c.id}: ${error?.message ?? data?.status ?? "no answer"}`);
      complete = false;
      continue;
    }
    if (data.newly) done.push({ id: c.id, level: c.level, coins: c.coins });
    // Completed, though not by this write: by an earlier run, or by this run's own earlier try whose reply was lost.
    else if (met && (stored || again)) earlier.push({ id: c.id, level: c.level, coins: c.coins });
  }
  if (earlier.length && stored) {
    const rows = await readChallengeProgress(client, userId);
    if (rows.error) complete = false;
    const at = new Map(rows.data.map((r) => [r.challenge_id, r.completed_at]));
    done.push(...earlier.filter((e) => Date.parse(at.get(e.id) ?? "") >= Date.parse(stored.storedAt)));
  }
  if (!done.length) return { completed: [], complete };
  const paid = done.some((n) => n.coins > 0) ? await payPendingChallengeRewards(client, userId) : [];
  const paidNow = new Set(paid.map((p) => p.challenge_id));
  for (const n of done)
    recordEvents({
      event: "challenge_completed",
      playerId: userId,
      game: type,
      mode: "practice",
      props: { challenge: n.id, level: n.level, coins: paidNow.has(n.id) ? n.coins : 0 },
    });
  return { completed: done.map((n) => ({ id: n.id, coins: n.coins, paid: paidNow.has(n.id) })), complete };
}

/**
 * Checks a stored play's challenges and, only once every one of them is written, keeps the answer with the play
 * (practice_deal_plays.challenges). Until then the check is owed: the same run sent again, or the player's next look at
 * Practice or their challenges, does it from the play itself (26 Dec 2026).
 */
export async function checkPlayChallenges(client: Db, userId: string, play: Omit<OwedChallengePlay, "dealKey"> & { dealKey: string | null }): Promise<ChallengeCompletion[]> {
  const run: GradedRun = {
    classicClock: play.run.classicClock,
    score: play.score,
    isCorrect: play.isCorrect,
    reactionAvgMs: play.run.reactionAvgMs,
    extra: play.breakdown,
    // Challenges stay on Normal: only a Normal run's check is ever kept or owed.
    level: "classic",
  };
  // One play is kept per player and deal (practice_store_play), so a stored play is always its deal's first run.
  const { completed, complete } = await checkRun(client, userId, play.game, run, play.dealKey, true, { storedAt: play.storedAt }, play.run.phoneTimed === true);
  if (!complete) return completed;
  const kept = await keepPlayChallenges(client, play.playId, completed);
  if (kept.error) warn(`not kept: ${kept.error.message}`);
  return completed;
}

/** A run sent again: the challenges it completed the first time, and whether their coins are paid by now. */
export async function answerAgain(client: Db, userId: string, kept: unknown[]): Promise<ChallengeCompletion[]> {
  const first = kept as ChallengeCompletion[];
  if (!first.some((c) => c.coins > 0 && !c.paid)) return first;
  await payPendingChallengeRewards(client, userId);
  const { data } = await readChallengeProgress(client, userId);
  const paid = new Set(data.filter((r) => r.paid_at !== null).map((r) => r.challenge_id));
  return first.map((c) => ({ ...c, paid: c.paid || paid.has(c.id) }));
}

/** A run still being graded owes nothing yet; one this old is left as it is. The most settled in one look. */
const OWED_AFTER_MS = 10_000;
const OWED_WITHIN_MS = 30 * 86_400_000;
const OWED_LIMIT = 20;

/** Checks the player's stored plays whose challenges were never finished. Never throws: what fails stays owed. */
export async function settleOwedChallenges(client: Db, userId: string, nowMs: number = Date.now()): Promise<void> {
  try {
    const owed = await readChallengesOwed(client, {
      userId,
      fromIso: new Date(nowMs - OWED_WITHIN_MS).toISOString(),
      toIso: new Date(nowMs - OWED_AFTER_MS).toISOString(),
      limit: OWED_LIMIT,
    });
    if (owed.error) return warn(`owed not read: ${owed.error.message}`);
    for (const play of owed.data) await checkPlayChallenges(client, userId, play);
  } catch (err) {
    warn(`owed: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** Whether this is the player's first graded run of the deal (false for a retry, a missing key or a failed note). */
async function isFirstRun(client: Db, userId: string, dealKey: string | null): Promise<boolean> {
  if (!dealKey) return false;
  const { data, error } = await noteChallengeDeal(client, userId, dealKey);
  if (error || data === null) {
    warn(`deal not noted: ${error?.message ?? "no answer"}`);
    return false;
  }
  return data;
}

/** A practice deal's key: the SHA-256 of its sealed token (the same deal always carries the same token). */
export async function challengeDealKey(sealed: string): Promise<string | null> {
  if (!sealed) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sealed));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Pays every completed, unpaid challenge's coins on an account (a guest: nothing yet); records coins_credited. */
export async function payPendingChallengeRewards(client: Db, userId: string): Promise<ChallengePaid[]> {
  const { data, error } = await payDueChallenges(client, userId);
  if (error || !data) {
    warn(`not paid: ${error?.message ?? "no answer"}`);
    return [];
  }
  const paid = Array.isArray(data.paid) ? data.paid : [];
  for (const p of paid) recordEvents({ event: "coins_credited", playerId: userId, props: { reason: "challenge_reward", amount: p.coins } });
  return paid;
}

/** One player's challenge progress for the lists (any check still owed done, and any rewards due paid, first). */
export async function myChallengeProgress(client: Db, userId: string): Promise<ChallengeProgressView[]> {
  await settleOwedChallenges(client, userId);
  await payPendingChallengeRewards(client, userId);
  const { data, error } = await readChallengeProgress(client, userId);
  if (error) {
    warn(`not read: ${error.message}`);
    return [];
  }
  return data
    // A retired game's challenges are hidden (catalogue.ts isPlayable); their rows stay stored.
    .filter((row) => {
      const c = challengeById(row.challenge_id);
      return c !== undefined && isPlayable(c.type);
    })
    .map((row) => ({
      id: row.challenge_id,
      best: row.best,
      done: row.completed_at !== null,
      doneAt: row.completed_at,
      coins: row.coins,
      paid: row.paid_at !== null,
    }));
}

/**
 * King of the Hill on the server (Stage 7, PR 6; docs/leaderboards.md "King of the Hill"): the week's shared hill deal,
 * recording a graded run on it, and the reads the Games tab and a game's page make. The rules are hills.ts's; the data
 * calls are src/lib/data/hills.server.ts's.
 *
 * The deal: dealt once a week per game at Expert, from a secret seed (hillSeed's salt), and stored with both halves, so
 * every player gets the same deal whichever server deals it first. The phone gets the public half and the private half sealed with
 * the hill mark (practice.functions.ts), as for any Practice deal; the mark can't be made or changed outside the seal.
 */
import type { Db } from "@/lib/data/db.server";
import { readHillBoard, readHillDeal, readHillKings, recordHillRun, storeHillDeal } from "@/lib/data/hills.server";
import { withinRateLimit } from "@/lib/duel/rateLimit.server";
import { sealedKeysOf } from "@/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";

import { LEADERBOARD_READ_LIMIT, attachCards, refusal, type Answer } from "./leaderboards.server";
import type { BoardRow } from "./boards";
import {
  HILL_LEVEL,
  HILL_TOP,
  hasHill,
  hillMark,
  hillRule,
  hillSeed,
  hillWeekWindow,
  parseHillMark,
  ukWeekKey,
  type HillBoardPage,
  type HillKing,
  type HillRow,
  type HillRunOutcome,
} from "./hills";

/** What the phone is told when a game has no hill (no Expert level, retired, or not a game). */
export const NO_HILL = "That game has no hill.";

/**
 * This week's hill deal for a game: the stored one, or a fresh deal at Expert from the hill's seed, stored once (a
 * second server dealing at the same moment gets the first one's back). Answers the two halves and the mark to seal.
 */
export async function weekHillDeal(
  client: Db,
  type: PuzzleType,
  nowMs: number = Date.now(),
): Promise<{ pub: PuzzleData; priv: Record<string, unknown>; mark: string }> {
  if (!hasHill(type)) throw new Error(NO_HILL);
  const week = ukWeekKey(nowMs);
  const stored = await readHillDeal(client, type, week);
  if (stored.error) throw new Error("This week’s hill didn’t load. Try again in a moment.");
  let deal = stored.data;
  if (!deal) {
    const { dealOne } = await import("@/lib/duel/generate.server");
    const { withSeededRandom } = await import("@/lib/duel/random");
    const { splitPuzzle } = await import("@/lib/duel/secrets");
    const seed = hillSeed(type, week, crypto.randomUUID());
    const made = withSeededRandom(seed, () => dealOne(type, { bankSeed: seed, level: HILL_LEVEL }));
    const { pub, priv } = splitPuzzle(made);
    const saved = await storeHillDeal(client, type, week, { pub: pub as unknown as Record<string, unknown>, priv: priv as Record<string, unknown> });
    if (saved.error || !saved.data) throw new Error("This week’s hill didn’t load. Try again in a moment.");
    deal = saved.data;
  }
  return { pub: deal.pub as unknown as PuzzleData, priv: deal.priv, mark: hillMark(type, week) };
}

/**
 * The answer of a hill deal while its week is open (26 Dec 2026): its sealed fields, which no phone may be sent, the
 * player who has just finished it included, since the same deal is everyone's until Monday. Null once the week has closed,
 * for any other deal, and for a game with nothing to hide (arcade). A mark that can't be read stays locked.
 */
export function lockedHillAnswer(mark: unknown, puzzle: PuzzleData, nowMs: number = Date.now()): Record<string, unknown> | null {
  if (mark === undefined) return null;
  const week = parseHillMark(mark)?.week;
  if (week && nowMs >= hillWeekWindow(week).closesAt) return null;
  const full = puzzle as unknown as Record<string, unknown>;
  const secrets = sealedKeysOf(puzzle).filter((key) => full[key] !== undefined);
  return secrets.length ? Object.fromEntries(secrets.map((key) => [key, full[key]])) : null;
}

/**
 * Records a graded play on a sealed hill deal (called by practice's grading once the play is stored and counted).
 * Never fails the grade: any error answers { counted: false, reason: "error" }.
 */
export async function recordHillOutcome(
  client: Db,
  input: { playId: number; mark: unknown; game: string; nowMs?: number },
): Promise<HillRunOutcome | null> {
  const mark = parseHillMark(input.mark);
  if (!mark) return null;
  if (mark.game !== input.game || !hasHill(mark.game)) return { counted: false, reason: "not_hill" };
  try {
    const { data, error } = await recordHillRun(client, {
      playId: input.playId,
      game: mark.game,
      week: mark.week,
      rule: hillRule(mark.game),
      ...(input.nowMs !== undefined ? { now: new Date(input.nowMs).toISOString() } : {}),
    });
    if (error || !data) {
      console.warn(`[hills] not recorded: ${error?.message ?? "no answer"}`);
      return { counted: false, reason: "error" };
    }
    const outcome: HillRunOutcome = {
      counted: data.counted,
      ...(data.reason ? { reason: data.reason as NonNullable<HillRunOutcome["reason"]> } : {}),
      ...(data.would_take !== undefined ? { wouldTake: data.would_take } : {}),
      ...(data.best_set !== undefined ? { bestSet: data.best_set } : {}),
      ...(data.king !== undefined ? { king: data.king } : {}),
      ...(data.crowned !== undefined ? { crowned: data.crowned } : {}),
      ...(typeof data.rank === "number" ? { rank: data.rank } : {}),
    };
    return outcome;
  } catch (err) {
    console.warn(`[hills] not recorded: ${err instanceof Error ? err.message : String(err)}`);
    return { counted: false, reason: "error" };
  }
}

/** Rows with cards attached and the server's ids removed (leaderboards' own card read, one call a page). */
async function withCards(client: Db, rows: Record<string, unknown>[]): Promise<HillRow[]> {
  const done = await attachCards(client, rows as unknown as (BoardRow & { pid?: string | null })[]);
  return done.map((r) => ({ ...r, timeMs: typeof r.timeMs === "number" ? r.timeMs : 0 }));
}

/** A game's hill this week: the top 5, the viewer's own place, the rule and when it closes. */
export async function hillBoard(client: Db, userId: string, input: unknown, nowMs: number = Date.now()): Promise<Answer<{ page: HillBoardPage }>> {
  const game = (input as Record<string, unknown> | null)?.["game"];
  if (!hasHill(game)) return refusal("bad_board");
  if (!(await withinRateLimit(client, userId, LEADERBOARD_READ_LIMIT))) return refusal("busy");
  const week = ukWeekKey(nowMs);
  const { data, error } = await readHillBoard(client, { viewer: userId, game: game as string, week, top: HILL_TOP });
  if (error || !data) return refusal("error");
  const rows = await withCards(client, [...data.top, ...(data.me ? [data.me] : [])]);
  return {
    ok: true,
    page: {
      game: game as string,
      week,
      closesAt: hillWeekWindow(week).closesAt,
      rule: hillRule(game as string),
      top: rows.slice(0, data.top.length),
      me: data.me ? rows[data.top.length]! : null,
      total: data.total,
    },
  };
}

/** Every game's king this week, for the Games tab (games nobody has climbed are left out). */
export async function hillKings(client: Db, userId: string, nowMs: number = Date.now()): Promise<Answer<{ week: string; kings: HillKing[] }>> {
  if (!(await withinRateLimit(client, userId, LEADERBOARD_READ_LIMIT))) return refusal("busy");
  const week = ukWeekKey(nowMs);
  const { data, error } = await readHillKings(client, { viewer: userId, week });
  if (error || !data) return refusal("error");
  const live = data.filter((k) => hasHill(k.game));
  const rows = await withCards(client, live.map((k) => k.row));
  return { ok: true, week, kings: live.map((k, i) => ({ game: k.game, row: rows[i]! })) };
}

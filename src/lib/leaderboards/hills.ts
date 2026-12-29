/**
 * King of the Hill (Stage 7, PR 6, 4 Dec 2026; docs/leaderboards.md "King of the Hill"): the rules both the phone and
 * the server read. Pure: no database, no clock of its own.
 *
 * One hill per live game with an Expert level, each week (UK Monday 00:00 to the next Monday). Every player plays the
 * same sealed hill deal that week, dealt once on the server from `hill:<game>:<week>` at Expert and stored. Joe's
 * order: the highest score, then the fastest finish, then whoever got there first. Accounts only.
 *
 * What counts (HILL_RULE): arcade games, unlimited tries, your best run on the deal; puzzles and the card games, your
 * first try on the deal (a second try would replay a known board), which opening the deal uses (Joe, 27 Dec 2026). Only a run on the sealed hill deal counts; it still
 * counts as an ordinary Expert Practice run for stars and bests.
 */
import { isLiveType, isPlayable, puzzleInfo } from "@/lib/duel/catalogue";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { shiftDayKey, ukDayKey } from "@/lib/duel/daily";
import { ukTimeToUtcMs } from "@/lib/publicSchedule";
import { offersLevel } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";
import type { BoardRow } from "./boards";

/** Every hill is played at Expert. */
export const HILL_LEVEL: Level = "expert";

/** How a hill counts a player's runs on its deal. */
export type HillRule = "best" | "first";

/** The players a hill page lists under the king. */
export const HILL_TOP = 5;

/** Bests kept this many weeks (past kings stay for history). */
export const HILL_KEEP_WEEKS = 8;

/** A game's hill rule: arcade games other than the card games take the best of unlimited tries; the rest, the first. */
export function hillRule(type: string): HillRule {
  return isLiveType(type) && puzzleInfo(type).category === "arcade" && arcadeGroupOf(type) !== "cards" ? "best" : "first";
}

/** True for a game that has a hill: a playable game with an Expert level. */
export function hasHill(type: unknown): boolean {
  return typeof type === "string" && isPlayable(type) && offersLevel(type, HILL_LEVEL);
}

/** The hill week a moment falls in: its UK Monday as YYYY-MM-DD. */
export function ukWeekKey(ms: number): string {
  const day = ukDayKey(ms);
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  // 0 = Monday … 6 = Sunday.
  const fromMonday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return shiftDayKey(day, -fromMonday);
}

/** True for a well-formed week key (a Monday). */
export function isWeekKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toISOString().slice(0, 10) === value && date.getUTCDay() === 1;
}

/** A hill week's window: Monday 00:00 UK to the next Monday 00:00 UK (UTC ms). */
export function hillWeekWindow(week: string): { opensAt: number; closesAt: number } {
  return { opensAt: ukTimeToUtcMs(week, "00:00"), closesAt: ukTimeToUtcMs(shiftDayKey(week, 7), "00:00") };
}

/** The mark sealed into a hill deal: its game and week. */
export function hillMark(game: string, week: string): string {
  return `${game}@${week}`;
}

/** A sealed mark read back, or null when it isn't one. */
export function parseHillMark(mark: unknown): { game: string; week: string } | null {
  if (typeof mark !== "string") return null;
  const at = mark.lastIndexOf("@");
  if (at <= 0) return null;
  const game = mark.slice(0, at);
  const week = mark.slice(at + 1);
  return isWeekKey(week) ? { game, week } : null;
}

/**
 * The hill deal's seed: a 31-bit number from `hill:<game>:<week>` (FNV-1a). `salt` is the dealing server's own secret
 * (26 Dec 2026): without one, anyone with this code could deal the week's hill, answer and all, before it opens.
 */
export function hillSeed(game: string, week: string, salt = ""): number {
  let h = 0x811c9dc5;
  for (const ch of `hill:${game}:${week}${salt}`) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h & 0x7fff_ffff;
}

/** "3 d 4 h", "5 h 12 min", "12 min": the time until the week's hill closes. */
export function hillEndsIn(closesAt: number, nowMs: number): string {
  const mins = Math.max(0, Math.floor((closesAt - nowMs) / 60_000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  return `${Math.max(1, m)} min`;
}

/** A finish time as the boards write it: "0:48", "1:02". */
export function hillTime(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The player-facing words, in one place. */
export const HILL_TEXT = {
  title: "King of the Hill",
  deal: "This week’s hill deal",
  play: "Play this week’s hill deal",
  rule: { best: "Unlimited tries, your best run counts", first: "One try: opening it uses it" } as Record<HillRule, string>,
  ties: "Ties go to the faster finish, then to whoever got there first.",
  none: "Nobody has climbed this hill yet this week.",
  you: "You",
  guestBeats: "That beats this week’s king",
  guestBody: "Save your progress to claim the hill. Runs only count on hills for accounts.",
  crowned: "You’re King of the Hill",
  counted: "Counted for this week’s hill",
  notFirst: "Only your first try on this week’s deal counts.",
  used: "You’ve used this week’s try. Playing it again is just for practice.",
  weekOver: "That hill’s week is over. This run counts as Practice.",
  locked: "The solution stays hidden until this week’s hill closes",
} as const;

/** A hill row: a board row whose value is the score, with the finish time. */
export type HillRow = BoardRow & { timeMs: number };

/** A hill's page as the phone reads it. */
export interface HillBoardPage {
  game: string;
  week: string;
  /** When the week's hill closes (UTC ms). */
  closesAt: number;
  rule: HillRule;
  /** The viewer's one try is used (never on an arcade hill, whose tries are unlimited). */
  tried?: boolean;
  /** The top 5 in the hill's order (1st is the king). */
  top: HillRow[];
  /** The viewer's own place (null without a counted run, and always for a guest). */
  me: HillRow | null;
  total: number;
}

/** One game's king for the Games tab. */
export interface HillKing {
  game: string;
  row: HillRow;
}

/** What a graded run did on its hill (the practice grade's answer; null for a run on any other deal). */
export interface HillRunOutcome {
  counted: boolean;
  reason?: "not_found" | "not_hill" | "example" | "flagged" | "week_over" | "guest" | "not_first" | "already" | "error";
  /** A guest's run that would have taken the hill. */
  wouldTake?: boolean;
  bestSet?: boolean;
  /** The player holds the hill after this run. */
  king?: boolean;
  /** The player took the hill with this run. */
  crowned?: boolean;
  rank?: number;
}

/**
 * You's brain profile and game profile (stage 10 PR 10.6, 5 Dec 2026; docs/stage10-tab-pages/README.md): how the
 * player does in each family (a puzzle category or an arcade group, the Games page's home shelves) against the UK
 * median. Joe split it in two: the Brain profile for the six puzzle categories and the Game profile for the five
 * arcade groups, each its own radar and bars (PROFILE_SIDES), never one combined radar. Shared by the phone and the
 * server; presentation only, never imported by grading, scoring or replay code.
 *
 * - A family's score is the mean of the player's best Normal (classic) scores over the family's games they have
 *   played, shown once they have played BRAIN_MIN_GAMES of them; worked out on the phone from the practice progress
 *   it already reads (familyScores).
 * - The UK median comes from the server's hourly snapshot (supabase/migrations/20261205120000_brain_profile.sql): the
 *   median of that same score over players who played the family in the last BRAIN_ACTIVE_DAYS days, shown only when
 *   BRAIN_MEDIAN_MIN_PLAYERS or more stand behind it.
 */
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { ACTIVE_PUZZLE_TYPES, PREVIEW_PUZZLE_TYPES, isPlayable, puzzleDef } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { bestOf, type PracticeProgressView } from "@/lib/practice/progress";

/** Games played in a family before its score shows ("Play 2 to show"). The migration's HAVING count(*) >= 2. */
export const BRAIN_MIN_GAMES = 2;
/** Players behind a median before it shows. */
export const BRAIN_MEDIAN_MIN_PLAYERS = 20;
/** A player counts towards a family's median after a counted run in it within this many days. The migration's 30 days. */
export const BRAIN_ACTIVE_DAYS = 30;
/** The scale's top (every game scores 0–200). */
export const BRAIN_MAX = 200;

/** A game's family: its arcade group, else its puzzle category (gameMeta's gameTag, without the screen's names). */
export function brainFamilyOf(type: PuzzleType): string {
  return arcadeGroupOf(type) ?? puzzleDef(type).category;
}

/** Every live game's family, the map the server sends with each refresh (the migration's brain_family_games). */
export function brainFamilyMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const type of [...ACTIVE_PUZZLE_TYPES, ...PREVIEW_PUZZLE_TYPES]) if (isPlayable(type)) map[type] = brainFamilyOf(type);
  return map;
}

/** The player's score in a family: the rounded mean of their Normal bests over the games played, or null below the minimum. */
export function familyScore(progress: PracticeProgressView | null | undefined, games: readonly string[]): { score: number | null; played: number } {
  const bests = games.map((type) => bestOf(progress, type, "classic")).filter((b): b is number => typeof b === "number");
  if (bests.length < BRAIN_MIN_GAMES) return { score: null, played: bests.length };
  return { score: Math.round(bests.reduce((a, b) => a + b, 0) / bests.length), played: bests.length };
}

/** A family's median as the server answers it. */
export interface BrainMedian {
  family: string;
  median: number | null;
  players: number;
}

/** What the brain profile's read answers: the snapshot's medians that may show, and when it was taken. */
export interface BrainMedians {
  medians: Record<string, number>;
  refreshedAt: string | null;
}

/** The medians that may show (BRAIN_MEDIAN_MIN_PLAYERS or more players behind them), rounded to whole points. */
export function shownMedians(rows: readonly BrainMedian[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const row of rows)
    if (row.median !== null && row.players >= BRAIN_MEDIAN_MIN_PLAYERS) out[row.family] = Math.round(row.median);
  return out;
}

/** One family's row on the profile. */
export interface BrainRow {
  id: string;
  label: string;
  /** The player's score, or null until they have played BRAIN_MIN_GAMES of its games. */
  score: number | null;
  played: number;
  /** The UK median, or null when fewer than BRAIN_MEDIAN_MIN_PLAYERS stand behind it. */
  median: number | null;
}

/** A family as the profile lists it (a Games home shelf: its id, name and games). */
export interface BrainFamily {
  id: string;
  label: string;
  games: readonly string[];
}

/**
 * Every family's row. The radar keeps the families' own order (fixed points round the circle); the bars sort by
 * score, best first, with families still to show last in their own order (sortForBars).
 */
export function brainRows(families: readonly BrainFamily[], progress: PracticeProgressView | null | undefined, medians: Record<string, number>): BrainRow[] {
  return families.map((family) => {
    const { score, played } = familyScore(progress, family.games);
    return { id: family.id, label: family.label, score, played, median: medians[family.id] ?? null };
  });
}

/** The bars' order: scores best first (the families' order among equals), then the families still to show. */
export function sortForBars(rows: readonly BrainRow[]): BrainRow[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => (b.row.score ?? -1) - (a.row.score ?? -1) || a.index - b.index)
    .map(({ row }) => row);
}

/** The two profiles: the puzzle categories' Brain profile and the arcade groups' Game profile. */
export type ProfileSide = "puzzles" | "arcade";
export const PROFILE_SIDES: Record<ProfileSide, { title: string; switchLabel: string; families: string }> = {
  puzzles: { title: "Brain profile", switchLabel: "Puzzles", families: "puzzle categories" },
  arcade: { title: "Game profile", switchLabel: "Arcade", families: "arcade groups" },
};
export const PROFILE_SIDE_ORDER: readonly ProfileSide[] = ["puzzles", "arcade"];

/**
 * The side shown first on a phone: the one remembered on the device, else Puzzles when a puzzle category has a score,
 * else Arcade when an arcade group has one, else Puzzles.
 */
export function firstProfileSide(remembered: ProfileSide | null, bySide: Record<ProfileSide, readonly BrainRow[]>): ProfileSide {
  if (remembered) return remembered;
  if (hasBrainProfile(bySide.puzzles)) return "puzzles";
  return hasBrainProfile(bySide.arcade) ? "arcade" : "puzzles";
}

/** Whether the profile has anything to draw: one family with a score. */
export function hasBrainProfile(rows: readonly BrainRow[]): boolean {
  return rows.some((row) => row.score !== null);
}

/** The text a screen reader hears for one bar ("Logic 168, UK median 131"; "Sports, play 2 games to show"). */
export function brainRowText(row: BrainRow): string {
  if (row.score === null) return `${row.label}, play ${BRAIN_MIN_GAMES} games to show`;
  return row.median === null ? `${row.label} ${row.score}` : `${row.label} ${row.score}, UK median ${row.median}`;
}

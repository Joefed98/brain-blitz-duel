/**
 * Home's today's three (stage 10 PR 10.1, Joe 3 Dec 2026; docs/stage10-tab-pages/README.md): Daily Puzzle, Daily
 * Arcade and Featured (the game of the day, gameOfTheDay.ts), always in that order, each with a cyan tick once done
 * today, and the Daily streak's flame on the Today line. Pure: what each card says and whether the flame is lit; the
 * screen is HomeSections' DailyHero.
 *
 * The streak keeps today's rule (one Daily a day, question 2 of the stage 10 plan): the Featured game never lights the
 * flame or breaks a streak, it only ticks its own card.
 */
import { DAILY_ROUNDS, type DailyKind, type DailyState, type DailyStatus } from "@/lib/duel/daily";
import type { PuzzleType } from "@/lib/duel/types";

/** The three cards, in their fixed order. */
export const TODAY_ORDER = ["puzzle", "arcade", "featured"] as const;
export type TodayCardKind = (typeof TODAY_ORDER)[number];

/** One card as drawn: its title, its one line (rounds, progress, score or best) and whether today's tick shows. */
export interface TodayCard {
  kind: TodayCardKind;
  title: string;
  line: string;
  done: boolean;
  /** What a tap does, for its accessible name: "Play", "Continue", "Results" or "Open". */
  action: "Play" | "Continue" | "Results" | "Open";
}

const nf = new Intl.NumberFormat("en-GB");

export const DAILY_TITLES: Record<DailyKind, string> = { puzzle: "Daily Puzzle", arcade: "Daily Arcade" };

/** A Daily's card: its rounds before it starts, how far through mid-way, its score once played. */
export function dailyCard(kind: DailyKind, state: DailyState): TodayCard {
  const rounds = DAILY_ROUNDS[kind];
  const title = DAILY_TITLES[kind];
  if (state.state === "done") return { kind, title, line: nf.format(state.total), done: true, action: "Results" };
  if (state.state === "continue") return { kind, title, line: `${state.roundsDone} of ${rounds} played`, done: false, action: "Continue" };
  return { kind, title, line: `${rounds} rounds`, done: false, action: "Play" };
}

/**
 * The Featured card: the game of the day by name; its line the player's best on it ("Best 168"), "Played today" once
 * a counted play of it today is stored, or "Today’s pick" with neither (short enough for the card at 375 px, Joe
 * 4 Dec 2026).
 */
export function featuredCard(name: string, best: number | null, playedToday: boolean): TodayCard {
  const line = playedToday ? "Played today" : best !== null ? `Best ${nf.format(best)}` : "Game of the day";
  return { kind: "featured", title: name, line, done: playedToday, action: "Open" };
}

/** The three cards, in order. */
export function todayCards(status: DailyStatus, featured: { name: string; best: number | null; playedToday: boolean }): TodayCard[] {
  return [dailyCard("puzzle", status.puzzle), dailyCard("arcade", status.arcade), featuredCard(featured.name, featured.best, featured.playedToday)];
}

/**
 * The flame on the Today line: "lit" once a Daily is done today (today counts), "alive" while the streak runs but
 * today's Daily isn't played yet (an outlined flame), "none" with no streak (no flame at all).
 */
export type StreakFlame = "lit" | "alive" | "none";

export function streakFlame(streak: number, status: DailyStatus): StreakFlame {
  if (streak <= 0) return "none";
  return status.puzzle.state === "done" || status.arcade.state === "done" ? "lit" : "alive";
}

/** The flame's accessible name ("Daily streak: 4 days, today played"). */
export function streakLabel(streak: number, flame: StreakFlame): string {
  const days = `${streak} ${streak === 1 ? "day" : "days"}`;
  return flame === "lit" ? `Daily streak: ${days}, today played` : `Daily streak: ${days}, play today’s Daily to keep it`;
}

/** The answer a played-today read gives, kept only for the day and the game it was asked about. */
export interface FeaturedToday {
  day: string;
  type: PuzzleType;
  played: boolean;
}

/** True when a stored answer is about today's Featured game (a read from before midnight never ticks today's card). */
export function featuredPlayedNow(answer: FeaturedToday | null, day: string, type: PuzzleType | null): boolean {
  return !!answer && answer.played && answer.day === day && answer.type === type;
}

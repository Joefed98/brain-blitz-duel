/**
 * What a daily's Share sends (22 Oct 2026; shareResult): "I scored 612 on today's Daily Puzzle – can
 * you beat it? <link>", the link being that daily's own page (?ref=daily). Built only from the
 * player's own total, never a round, answer or anyone else's score.
 */
import { DAILY_TITLE, type DailyKind } from "@/lib/duel/daily";
import { APP_NAME } from "@/lib/brand";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleType } from "@/lib/duel/types";

import { bragLine } from "./brag";
import type { DailyCard } from "./cards";
import { dailyGridText } from "./cards/daily";
import { type DailyCategory, dailyCategoryRows, squaresText } from "./dailySquares";
import { fmt, shortLink } from "./cards/frame";

/** The query a daily link carries. */
export const DAILY_REF = "daily";

export function dailyShareLine(kind: DailyKind, total: number): string {
  return `I scored ${total} on today’s ${DAILY_TITLE[kind]} – can you beat it?`;
}

export function dailyShareLink(origin: string, kind: DailyKind): string {
  return `${origin.replace(/\/+$/, "")}/daily?kind=${kind}&ref=${DAILY_REF}`;
}

/* ------------------------------------------------------------------ the Daily card and grid text (stage 8 PR 6) */


export interface DailyShareRound {
  type: string;
  score: number | null;
  round?: number;
  missed?: boolean;
}

const CATEGORY_NAMES: Record<DailyCategory, string> = { word: "Word", number: "Number", speed: "Speed", attention: "Attention", pattern: "Pattern", logic: "Logic" };

function dayDate(day: string | null | undefined): Date {
  const d = day ? new Date(`${day}T12:00:00Z`) : new Date();
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

/** "Sunday 30 November" (the card) and "30 Nov" (the text), for the Daily's UK day. */
export function dailyDayLine(day: string | null | undefined, style: "card" | "text"): string {
  const opts: Intl.DateTimeFormatOptions =
    style === "card" ? { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" };
  return dayDate(day).toLocaleDateString("en-GB", opts);
}

function dailyBrag(kind: DailyKind, total: number, rounds: readonly DailyShareRound[], streak: number): string {
  const best = rounds.reduce<DailyShareRound | null>((a, r) => ((r.score ?? 0) > (a?.score ?? -1) ? r : a), null);
  return bragLine({
    daily: { streak, best: best && best.score !== null ? { game: gameDisplayName(best.type as PuzzleType), score: best.score } : null },
    fallback: `${total} on today’s ${DAILY_TITLE[kind]}`,
  });
}

/** The Daily's share card: the bragging line, the title and total, the day, and the grid (spoiler-free). */
export function dailyShareCard(input: { kind: DailyKind; total: number; rounds: readonly DailyShareRound[]; streak: number; day?: string | null | undefined; link: string }): DailyCard {
  return {
    ...(input.kind === "puzzle"
      ? {
          picture: {
            head: `${DAILY_TITLE.puzzle}, ${dailyDayLine(input.day, "text")}`,
            rows: dailyCategoryRows(input.rounds).map((r) => ({ category: r.category, name: CATEGORY_NAMES[r.category], score: r.score })),
            dare: `Can you beat ${fmt(input.total)}?`,
            link: shortLink(input.link),
          },
        }
      : null),
    kind: "daily",
    brag: dailyBrag(input.kind, input.total, input.rounds, input.streak),
    title: DAILY_TITLE[input.kind],
    total: input.total,
    dayLine: dailyDayLine(input.day, "card"),
    rows: input.rounds.map((r) => ({ type: r.type, score: r.score ?? 0 })),
    foot: `Can you beat ${input.total}? ${shortLink(input.link)}`,
  };
}

/**
 * The Daily Arcade's share text with the grid (shareResult adds the link on its own line):
 *
 *   Joulz Daily Arcade 30 Nov · 412
 *   Day 12 streak
 *
 *   🟨🟨🟨🟧⬛
 *   …
 *
 *   Can you beat 412?
 *
 * A square per 40 points (gold full, orange half, black none), one row a game; no names, answers or boards.
 */
export function dailyShareGrid(input: { kind: DailyKind; total: number; rounds: readonly DailyShareRound[]; streak: number; day?: string | null | undefined }): string {
  if (input.kind === "puzzle") return puzzleShareText(input);
  const head = `${APP_NAME} ${DAILY_TITLE[input.kind]} ${dailyDayLine(input.day, "text")} · ${input.total}`;
  const brag = dailyBrag(input.kind, input.total, input.rounds, input.streak);
  const grid = dailyGridText(input.rounds.map((r) => ({ score: r.score ?? 0 })));
  return `${head}\n${brag}\n\n${grid}\n\nCan you beat ${input.total}?`;
}

/**
 * The Daily Puzzle's share text (Joe's pick A, 25 Dec 2026): "Joulz Daily Puzzle 25 Dec, 836", the streak, then a row a
 * category in its own colour, a square per 40 points and a circle for the part-filled one. No game, answer or name.
 */
function puzzleShareText(input: { total: number; rounds: readonly DailyShareRound[]; streak: number; day?: string | null | undefined }): string {
  const head = `${APP_NAME} ${DAILY_TITLE.puzzle} ${dailyDayLine(input.day, "text")}, ${fmt(input.total)}`;
  const streak = input.streak >= 1 ? `\nDay ${input.streak} streak` : "";
  return `${head}${streak}\n\n${squaresText(dailyCategoryRows(input.rounds))}\n\nCan you beat ${fmt(input.total)}?`;
}

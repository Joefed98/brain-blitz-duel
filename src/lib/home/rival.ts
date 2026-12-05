/**
 * Home's rival line (stage 10 PR 10.7; Joe's rules, 5 Dec 2026): one line naming the player just above you and how much
 * you need to pass them, or before today's Daily a friend to beat. Pure: shared by the phone and the server.
 *
 * Who: friends first, then near players, read only through the leaderboards' own reads and their privacy (a row the
 * boards show the viewer by name), never a blocked player, a guest, an account waiting for deletion, an adult who opted
 * out or an under-18 who isn't the viewer's friend. Guests see no line.
 *
 * Which board: the Joulz Rating once rated play is open to everyone (RATED_PLAY_FOR_EVERYONE); until then, and for a
 * player with no rating yet, today's Daily: the friend just above you, else the player just above you on today's Daily
 * top 100 (Puzzle, then Arcade). Before you've played a Daily, a nudge names the friend placed highest on it and their
 * finished total: Joe's one exception to the Daily's rule (5 Dec 2026), a friend's own total once they've finished
 * today; strangers' scores and the board stay closed until you've played.
 */
import type { NameplateCard } from "@/design/identity/nameplate";
import type { BoardRow, DailyBoardKind } from "@/lib/leaderboards/boards";

/** The rival line's kinds: a friend above you, a near player above you, or a friend to beat before you play. */
export type RivalKind = "friend" | "near" | "nudge";

export interface RivalLine {
  kind: RivalKind;
  /** The board the line is about. */
  source: "daily" | "rating";
  /** Which Daily (source "daily"). */
  daily?: DailyBoardKind;
  /** The rival's name and card as the boards show them (the card may be missing when its read failed). */
  name: string;
  colour: number | null;
  card: NameplateCard | null;
  /** The points to pass them (the board's own gap: their value less yours, plus one); not on a nudge. */
  points?: number;
  /** A nudge's friend's finished total on that Daily (nothing else of theirs). */
  score?: number;
}

/** What the server answers: a line, or none (a guest, nobody eligible above you, first place). */
export type RivalAnswer = { line: RivalLine | null } | { busy: true };

/** A board row as the server reads it: a visible row also carries its player's id (the server's alone). */
export type RivalRow = BoardRow & { pid?: string | null };

/**
 * The nearest row above yours that the line may name: in board order, above `me` (a better rank), visible by name
 * (not hidden, not deleted, with an id), not you and not blocked. Null at the top, or when every row above is one the
 * line may not name.
 */
export function rowAbove(rows: readonly RivalRow[], me: RivalRow | null | undefined, blocked: ReadonlySet<string>): RivalRow | null {
  if (!me) return null;
  const above = rows.filter((r) => !r.isMe && r.rank < me.rank);
  for (let i = above.length - 1; i >= 0; i--) {
    const r = above[i]!;
    if (eligible(r, blocked)) return r;
  }
  return null;
}

/** A row the line may name: shown by name to this viewer, an account (an id and a name), not blocked. */
export function eligible(row: RivalRow, blocked: ReadonlySet<string>): boolean {
  return !row.isMe && !row.hidden && !row.deleted && typeof row.pid === "string" && !!row.name && !blocked.has(row.pid);
}

/** The points to pass a row above yours: their value less yours, plus one (the board's "13 to pass 8th"); at least 1. */
export function pointsToPass(above: Pick<BoardRow, "value">, me: Pick<BoardRow, "value">): number {
  return Math.max(1, above.value - me.value + 1);
}

const DAILY_NAME: Record<DailyBoardKind, string> = { puzzle: "Daily Puzzle", arcade: "Daily Arcade" };

/**
 * The line's words, as a row of two lines (the title's bold part first):
 *   friend / near on a Daily  "15 to pass" " Sam"   over "Today’s Daily Puzzle"
 *   friend / near on rating   "15 to pass" " Sam"   over "Joulz Rating"
 *   nudge                     "Sam scored " "642"   over "Beat them in today’s Daily Puzzle"
 */
export function rivalWords(line: RivalLine): { lead: string; strong: string; rest: string; sub: string } {
  const daily = DAILY_NAME[line.daily ?? "puzzle"];
  if (line.kind === "nudge")
    return { lead: `${line.name} scored `, strong: (line.score ?? 0).toLocaleString("en-GB"), rest: "", sub: `Beat them in today’s ${daily}` };
  return {
    lead: "",
    strong: `${(line.points ?? 1).toLocaleString("en-GB")} to pass`,
    rest: ` ${line.name}`,
    sub: line.source === "rating" ? "Joulz Rating" : `Today’s ${daily}`,
  };
}

/** The whole line as one sentence (the button's accessible name). */
export function rivalSentence(line: RivalLine): string {
  const w = rivalWords(line);
  if (line.kind === "nudge") return `${w.lead}${w.strong}: beat them in today’s ${DAILY_NAME[line.daily ?? "puzzle"]}`;
  return `${w.strong}${w.rest} on ${line.source === "rating" ? "the Joulz Rating" : `today’s ${DAILY_NAME[line.daily ?? "puzzle"]}`}`;
}

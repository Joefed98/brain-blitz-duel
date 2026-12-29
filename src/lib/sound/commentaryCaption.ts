/**
 * The commentator's captions (stage 9 PR 6; the gallery's screen 10): a slim panel above the footer while a line plays,
 * held at least CAPTION_HOLD_MS. It names the player a moment is about in their own colour; a moment about no one player
 * shows the line's own words. It reads only what the screen already shows (totals, places, this round's scores), and a
 * line with no recording yet still shows its caption. Rooms of 3 or more, between rounds only (Standings and Podium).
 *
 * `showCommentaryCaption` sends one to the screen's `CommentaryCaption` (components/duel/CommentaryCaption.tsx).
 */
import { ordinal } from "../duel/ordinal";
import type { CommentaryMoment } from "./commentaryLines";
import { COMMENTARY_LINES } from "./commentaryLines";

/** A caption's words: plain text, or a player's name (drawn in their colour). */
export type CaptionPart = string | { slot: number; name: string };
export interface CommentaryCaption {
  parts: CaptionPart[];
  /** How long it stays up (the line's length, at least CAPTION_HOLD_MS). */
  holdMs: number;
}

/** The gallery's hold: 2.4 s, or the line's own length when longer. */
export const CAPTION_HOLD_MS = 2_400;
export const COMMENTARY_CAPTION_EVENT = "duelz-commentary-caption";

/** A row as the screens give it: place now and before, total, this round's score and the name. */
export interface CaptionRow {
  slot: number;
  name: string;
  position: number;
  previousPosition: number | null;
  total: number;
  /** Placings rooms: the placing points, which order the room (scoringMode.ts). */
  points?: number;
  roundScore?: number;
}

const who = (r: CaptionRow): CaptionPart => ({ slot: r.slot, name: r.name });
const byPlace = (rows: readonly CaptionRow[]) => [...rows].sort((a, b) => a.position - b.position || b.total - a.total);
/** What the room is ordered by: placing points on a Placings room, else the total. */
const standing = (r: CaptionRow) => r.points ?? r.total;
const unit = (rows: readonly CaptionRow[], gap: number) => (rows.some((r) => r.points !== undefined) ? (gap === 1 ? " point" : " points") : "");
/** "A", "A and B", "A, B and C" with every name a part. */
function names(rows: readonly CaptionRow[]): CaptionPart[] {
  const out: CaptionPart[] = [];
  rows.forEach((r, i) => {
    if (i > 0) out.push(i === rows.length - 1 ? " and " : ", ");
    out.push(who(r));
  });
  return out;
}
const lineText = (moment: CommentaryMoment) => COMMENTARY_LINES.find((l) => l.moment === moment)?.text ?? "";

/** Who scored a perfect round this round, other than this player (the standings' "perfect round" moment). */
export function perfectOthers(rows: readonly CaptionRow[], mySlot: number, perfect: number): CaptionRow[] {
  return rows.filter((r) => r.slot !== mySlot && (r.roundScore ?? 0) >= perfect);
}

/**
 * A moment's caption from the rows the screen shows (and, on the podium, the rounds' scores). Null for a moment with
 * nothing to show (the two-player final's moments: the commentator's captions are for rooms of 3 or more).
 */
export function captionFor(
  moment: CommentaryMoment | "newLeader",
  rows: readonly CaptionRow[],
  options: { mySlot: number; perfect?: number; rankAfterRound2?: (slot: number) => number },
): CaptionPart[] | null {
  if (rows.length < 3) return null;
  const sorted = byPlace(rows);
  const [first, second] = sorted;
  if (!first || !second) return null;
  const gap = standing(first) - standing(second);
  const u = unit(rows, gap);
  const me = rows.find((r) => r.slot === options.mySlot);
  switch (moment) {
    case "newLeader":
      return [who(first), " takes the lead"];
    case "standingsPerfect": {
      const them = perfectOthers(rows, options.mySlot, options.perfect ?? 200);
      if (!them.length) return null;
      return [...names(them), them.length === 1 ? " scores a perfect " : " score a perfect ", String(options.perfect ?? 200)];
    }
    case "standingsTight":
      return gap === 0 ? [who(first), " and ", who(second), " are level at the top"] : [who(first), " leads ", who(second), ` by ${gap}${u}`];
    case "standingsPull":
      return gap === 0 ? [who(first), " leads on score"] : [who(first), ` is ${gap}${u} clear`];
    case "standingsFinal":
      return gap === 0 ? ["One round left: ", who(first), " and ", who(second), " are level at the top"] : ["One round left: ", who(first), " leads ", who(second), ` by ${gap}${u}`];
    case "standingsClimb":
    case "standingsSlip":
      if (!me || me.previousPosition === null) return null;
      return [who(me), moment === "standingsClimb" ? " climbs from " : " drops from ", `${ordinal(me.previousPosition)} to ${ordinal(me.position)}`];
    case "podiumComeback": {
      const from = options.rankAfterRound2?.(first.slot);
      return from ? [who(first), ` wins from ${ordinal(from)} after round 2`] : [who(first), " wins it from behind"];
    }
    case "podiumLastRound":
      return [who(first), " takes it in the last round"];
    case "podiumDominant":
      return gap === 0 ? [who(first), " wins on score"] : [who(first), ` wins by ${gap}${u}`];
    default:
      // The two-player final's moments have no caption (rooms of 3 or more only).
      return moment.startsWith("duel") ? null : [lineText(moment)];
  }
}

/** Shows a caption on the screen's caption panel, `delayMs` from now (as its voice line starts). */
export function showCommentaryCaption(parts: CaptionPart[] | null, delayMs: number, lineMs: number): void {
  if (!parts || typeof window === "undefined") return;
  const caption: CommentaryCaption = { parts, holdMs: Math.max(CAPTION_HOLD_MS, lineMs) };
  window.setTimeout(() => window.dispatchEvent(new CustomEvent(COMMENTARY_CAPTION_EVENT, { detail: caption })), Math.max(0, delayMs));
}

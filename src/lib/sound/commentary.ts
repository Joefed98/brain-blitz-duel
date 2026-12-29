/**
 * The commentator (Lane D, stage 11, 29 Nov 2026; docs/sound-cues/commentary.md): a line on a between-rounds or
 * final-screen moment, chosen from what the screen already shows (totals, places, the rounds' scores), never an answer
 * or a live score. The lines' text and moments are in commentaryLines.ts; **no line has a recording yet**, so
 * `sayCommentary` plays nothing today (it still picks, claims and announces the cue point, `commentary.<moment>`, which
 * `?dev=1` logs). When Joe's files are set on the slots (manifest `url`), the lines play through `queueVoice`, so one
 * never talks over another voice line.
 *
 * The rules:
 *  - One line a screen, and it yields to the lines already there: Standings' "new leader", Podium's draw, photo finish
 *    and clean sweep, the two-player final's photo finish and clean sweep (the callers chain it as their last `else`).
 *  - Its own Commentator switch (Settings → Sound, beside the Announcer; on by default) silences it, and so does the
 *    Announcer voice switch and the sound-effects switch (the voice bus follows the effects). Stage 9 PR 6.
 *  - Its caption (commentaryCaption.ts): every line on Standings and Podium shows one above the footer, naming the player
 *    the moment is about in their colour (rooms of 3 or more, between rounds only), even before the line is recorded.
 *  - Once per screen however often it re-renders or reloads (a claimed key, kept for the tab's session), never the line
 *    this device played last, and at most one line every COMMENTARY_GAP_MS.
 */
import { SOUND_MANIFEST } from "../fx/manifest";
import { soundCue } from "../fx/soundCues";
import { SCORE_CEILING } from "../duel/roundMax";
import { placingPointsThrough } from "../duel/scoring";
import type { RoundResultRow } from "../duel/types";
import { placingTable } from "../duel/scoringMode";
import { isCommentatorOn, queueVoice } from "../sound";
import { captionFor, showCommentaryCaption, type CaptionPart, type CaptionRow } from "./commentaryCaption";
import { COMMENTARY_LINES, type CommentaryMoment, type CommentaryVoiceId } from "./commentaryLines";

export type { CommentaryMoment } from "./commentaryLines";

/** The least time between two lines on this device. */
export const COMMENTARY_GAP_MS = 20_000;

export interface MomentRow {
  slot: number;
  position: number;
  previousPosition: number | null;
  total: number;
  /** Placings rooms: the placing points, which order the room (scoringMode.ts); absent on Total score rooms. */
  points?: number;
  /** This round's score (the standings' rows carry it): another player's perfect round. */
  roundScore?: number;
}

/**
 * How far first is ahead of second, and what counts as close or clear, in what orders the room (Joe, 25 Dec 2026: the lines
 * were picked from the total scores in Placings rooms too). On total scores the figures are as they always were. On placing
 * points: `final` is one place's worth in a round, `tight` a point, and `pull` and `clear` more than one round can give back.
 */
function leadOf(rows: readonly MomentRow[]): { gap: number; final: number; tight: number; pull: number; clear: number } {
  const byPoints = rows.some((r) => r.points !== undefined);
  const best = rows.map((r) => (byPoints ? (r.points ?? 0) : r.total)).sort((a, b) => b - a);
  const gap = best[0]! - best[1]!;
  if (!byPoints) return { gap, final: 40, tight: 8, pull: 120, clear: 150 };
  const [first = 1, second = 0] = placingTable(rows.length);
  return { gap, final: first - second, tight: 1, pull: first, clear: first + 1 };
}

/** Standings between rounds (3 or more players): the moment to comment on, or null. */
export function standingsMoment(rows: readonly MomentRow[], mySlot: number, round: number, totalRounds: number): CommentaryMoment | null {
  if (rows.length < 3 || totalRounds < 3) return null;
  // Another player's perfect round comes first (stage 9 PR 6): this player's own 200 is the announcer's moment.
  if (rows.some((r) => r.slot !== mySlot && (r.roundScore ?? 0) >= SCORE_CEILING)) return "standingsPerfect";
  const { gap, final, tight, pull } = leadOf(rows);
  if (round === totalRounds - 1 && gap <= final) return "standingsFinal";
  if (round >= 2 && round < totalRounds && gap <= tight) return "standingsTight";
  if (round >= 3 && round < totalRounds && gap >= pull) return "standingsPull";
  const me = rows.find((r) => r.slot === mySlot);
  if (me && me.previousPosition !== null) {
    if (me.previousPosition - me.position >= 2) return "standingsClimb";
    if (me.position - me.previousPosition >= 2) return "standingsSlip";
  }
  return null;
}

export interface RoundScore {
  player_slot: number;
  round_number: number;
  score: number;
}

/** A player's rank (1 = best, ties share) among `slots` by their total through `round`. */
export function rankThrough(results: readonly RoundScore[], slots: readonly number[], slot: number, round: number): number {
  const total = (s: number) => results.filter((r) => r.player_slot === s && r.round_number <= round).reduce((n, r) => n + r.score, 0);
  const mine = total(slot);
  return 1 + slots.filter((s) => s !== slot && total(s) > mine).length;
}

/** A player's place after `round` by what orders the room: placing points on a Placings room, else the total. */
export function roomRankAfter(rows: readonly MomentRow[], results: readonly RoundScore[], slot: number, round: number): number {
  if (!rows.some((r) => r.points !== undefined)) return rankThrough(results, rows.map((r) => r.slot), slot, round);
  const points = placingPointsThrough(results as readonly RoundResultRow[], rows, round);
  return 1 + rows.filter((r) => (points.get(r.slot) ?? 0) > (points.get(slot) ?? 0)).length;
}

/**
 * The room's podium (3 or more players, a sole winner): comeback, then a last-round win, then a dominant one. The
 * existing end lines (draw, photo finish, clean sweep) come first at the call site.
 */
export function podiumMoment(rows: readonly MomentRow[], results: readonly RoundScore[], totalRounds: number): CommentaryMoment | null {
  if (rows.length < 3 || totalRounds < 3) return null;
  const winners = rows.filter((r) => r.position === 1);
  if (winners.length !== 1) return null;
  const winner = winners[0]!;
  if (totalRounds >= 4 && rows.length >= 4 && roomRankAfter(rows, results, winner.slot, 2) > rows.length / 2) return "podiumComeback";
  if (roomRankAfter(rows, results, winner.slot, totalRounds - 1) > 1) return "podiumLastRound";
  const { gap, clear } = leadOf(rows);
  if (gap >= clear) return "podiumDominant";
  return null;
}

/** The two-player final: the rounds' scores (mine, theirs), in order, and the totals. */
export function duelMoment(breakdown: readonly { mine: number; theirs: number }[], myTotal: number, theirTotal: number): CommentaryMoment | null {
  if (breakdown.length < 2) return null;
  const diff = Math.abs(myTotal - theirTotal);
  const before = breakdown.slice(0, -1).reduce((n, r) => n + r.mine - r.theirs, 0);
  const after = myTotal - theirTotal;
  if (diff > 0 && Math.sign(before) !== Math.sign(after)) return "duelLastRound";
  if (diff >= 100) return "duelDominant";
  if (diff > 5 && diff <= 15) return "duelClose";
  return null;
}

/* ---------------------------------------------------------------- saying a line */

const LAST_KEY = "duelz-commentary-last:v1";
const CLAIMS_KEY = "duelz-commentary-claims:v1";
const CLAIMS_KEPT = 64;
let lastLine: string | null = null;
let lastAt = -Infinity;
const claims = new Set<string>();

function storage(kind: "local" | "session"): Storage | null {
  try {
    return typeof window === "undefined" ? null : kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}
function readLast(): string | null {
  if (lastLine !== null) return lastLine;
  try {
    lastLine = storage("local")?.getItem(LAST_KEY) ?? null;
  } catch {
    /* none */
  }
  return lastLine;
}
function claimed(key: string): boolean {
  if (claims.has(key)) return true;
  try {
    const kept = JSON.parse(storage("session")?.getItem(CLAIMS_KEY) ?? "[]") as string[];
    if (Array.isArray(kept) && kept.includes(key)) {
      claims.add(key);
      return true;
    }
  } catch {
    /* none kept */
  }
  return false;
}
function claim(key: string): void {
  claims.add(key);
  try {
    const s = storage("session");
    const kept = (JSON.parse(s?.getItem(CLAIMS_KEY) ?? "[]") as string[]).filter((k) => k !== key);
    kept.push(key);
    s?.setItem(CLAIMS_KEY, JSON.stringify(kept.slice(-CLAIMS_KEPT)));
  } catch {
    /* memory only */
  }
}
const now = () => (typeof performance === "undefined" ? Date.now() : performance.now());

/** The lines of a moment. */
export function linesOf(moment: CommentaryMoment): readonly CommentaryVoiceId[] {
  return COMMENTARY_LINES.filter((l) => l.moment === moment).map((l) => l.id);
}

/**
 * Says the moment's line, if it may be said: not null, the Commentator on, the screen's `key` not already claimed
 * (give a key that names the screen: moment, round and what it shows), at least COMMENTARY_GAP_MS since the last line.
 * Returns the line chosen (announced as the cue `commentary.<moment>` and claimed) or null. It plays only when the line
 * has a file, so today it is silent; the next line waits out the current voice line (queueVoice). `caption` (a
 * moment's captionFor) shows on the screen's caption panel as the line starts, recorded or not.
 */
export function sayCommentary(
  moment: CommentaryMoment | null,
  key: string,
  delayMs = 600,
  random: () => number = Math.random,
  caption: CaptionPart[] | ((moment: CommentaryMoment) => CaptionPart[] | null) | null = null,
): CommentaryVoiceId | null {
  if (!moment || typeof window === "undefined" || !isCommentatorOn()) return null;
  const k = `${moment}|${key}`;
  if (claimed(k) || now() - lastAt < COMMENTARY_GAP_MS) return null;
  const lines = linesOf(moment);
  const last = readLast();
  const choices = lines.length > 1 ? lines.filter((l) => l !== last) : lines;
  const line = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))]!;
  claim(k);
  lastAt = now();
  lastLine = line;
  try {
    storage("local")?.setItem(LAST_KEY, line);
  } catch {
    /* memory only */
  }
  soundCue(`commentary.${moment}`);
  if (SOUND_MANIFEST[line].url) queueVoice(line, delayMs);
  showCommentaryCaption(typeof caption === "function" ? caption(moment) : caption, delayMs, SOUND_MANIFEST[line].ms);
  return line;
}

/** Checks only: forget the claimed screens, the last line and the gap. */
export function resetCommentaryMemory(): void {
  claims.clear();
  lastLine = null;
  lastAt = -Infinity;
  try {
    storage("session")?.removeItem(CLAIMS_KEY);
    storage("local")?.removeItem(LAST_KEY);
  } catch {
    /* none */
  }
}

/**
 * The caption on the existing "new leader" voice line (stage 9 PR 6): it stays the announcer's line, and the commentator
 * captions it, under the Commentator switch, as the line starts. Rooms of 3 or more (Standings only).
 */
export function captionNewLeader(rows: readonly CaptionRow[], mySlot: number, delayMs = 600): void {
  if (typeof window === "undefined" || !isCommentatorOn()) return;
  showCommentaryCaption(captionFor("newLeader", rows, { mySlot }), delayMs, SOUND_MANIFEST["voice.newLeader"].ms);
}

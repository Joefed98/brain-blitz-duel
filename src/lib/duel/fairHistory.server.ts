/**
 * What an answer's own account of itself is worth, on a round dealt with the fair-play rule (fairRule.ts; docs/rated/
 * fair-play.md; the audit's finding 4). A phone dates its own moves, and those dates earn points (a clean board, how early
 * each part came). The server holds that account to the play it saw arrive while the round ran:
 *
 *  - a step can't be dated more than SEEN_WITHIN_MS before the server first saw it;
 *  - a step the server saw stays in the history, whatever the last one says. The same rule gives a phone that lost its own
 *    record in a reload its history back;
 *  - a finished board nobody saw being filled has no history: no credit for a clean one, as when none is sent;
 *  - the finish is never claimed before the moves in it could be made, nor before the network allowance.
 *
 * Every hold is a slide, not a cliff: a few ms more of delay cost a few ms. Server only (ranked-fairness-check).
 */
import { gradedAttempts } from "./attempts.server";
import { pairPreviewMs } from "./attentionRedesign";
import { puzzleTimeLimitMs } from "./catalogue";
import { CODEBREAKER_LOG_PREFIX } from "./codebreaker";
import type { Commit } from "./fairRule";
import { LATE_PLAY_MS } from "./fairRule";
import type { SubmitExtra } from "./grade";
import { decodePairFlips } from "./pairmatch";
import { decodePushLog } from "./push";
import type { RoomReceipt } from "./roomGrade.server";
import { ROUND_TRIP_LOG_PREFIX } from "./roundTrip";
import { decodeSlideMoves } from "./slide";
import { TIMELINE_MARK, TIMELINE_MAX_ENTRIES, decodeTimeline, encodeTimeline, splitTimeline, type TimedDraft } from "./standard/timeline";
import { decodeTowerMoves } from "./tower";
import { decodeTubeLog } from "./tubes";
import type { PuzzleData, PuzzleType } from "./types";
import { decodeMoves } from "./unblock";
import { THIEF_LOG_PREFIX } from "./wordThief";

/** A dropout this long (the 20 s a rated player may be away, and one gap between sends) costs a player's history nothing. */
export const SEEN_WITHIN_MS = 22_500;
/** Ten actions a second, without a pause to think: no hand keeps it up, so no honest finish is ever held by it. */
const ACTION_MS = 100;
/** A whole board filled in, square by square or stroke by stroke. */
const BOARD_MS = 3_000;
const BOARDS: ReadonlySet<PuzzleType> = new Set(["tents", "lightup", "shikaku", "trail", "bridges", "kakuro", "fillomino", "nonogram", "flow", "blockparty", "sudoku"]);

/** The least time a finish with this answer takes, on the round's clock; 0 for a game with no such floor. */
export function leastPlayMs(puzzle: PuzzleData, body: string): number {
  if (BOARDS.has(puzzle.type)) return BOARD_MS;
  switch (puzzle.type) {
    case "tower": return ACTION_MS * decodeTowerMoves(body).length;
    case "unblock": return ACTION_MS * decodeMoves(body).length;
    case "push": return ACTION_MS * decodePushLog(body, puzzle.patternTimingRev).length;
    case "iceslide": return ACTION_MS * decodeSlideMoves(body, puzzle.patternTimingRev).length;
    case "tubes": return ACTION_MS * decodeTubeLog(body, puzzle.tubes.length).length;
    // No card turns while the board is shown.
    case "pairmatch": return pairPreviewMs(puzzle) + ACTION_MS * decodePairFlips(body, puzzle.cards.length).length;
    default: return 0;
  }
}

interface Seen {
  atMs: number;
  body: string;
  drafts: TimedDraft[];
}

const byOrder = (commits: readonly Commit[]) => [...commits].sort((a, b) => a.seq - b.seq);

/** The phone's history held to what the server saw; null when it sent none that reads. */
function heldDrafts(sent: string, commits: readonly Commit[], arrivedMs: number, limitMs: number): { drafts: TimedDraft[]; grew: boolean } | null {
  const { body, timeline } = splitTimeline(sent);
  let drafts = decodeTimeline(timeline, body, limitMs);
  if (!drafts) return null;
  const seen: Seen[] = byOrder(commits).map((c) => {
    const own = splitTimeline(c.answer);
    return { atMs: c.atMs, body: own.body, drafts: decodeTimeline(own.timeline, own.body, limitMs) ?? [{ t: Math.min(c.atMs, limitMs), draft: own.body }] };
  });
  // Past its last entry a full record folds every change into one: what it no longer lists isn't missing.
  const full = drafts.length >= TIMELINE_MAX_ENTRIES;
  for (let i = seen.length - 1; i >= 0 && !full; i--) {
    const s = seen[i]!;
    const list: TimedDraft[] = drafts;
    if (list.some((d) => d.draft === s.body)) continue;
    const from = s.drafts.at(-1)!.t;
    const after = list.filter((d) => d.t >= from);
    drafts = [...s.drafts, ...(after.length ? after : [{ t: from, draft: body }])];
  }
  const final = drafts;
  const sightings = [...seen.map((s) => ({ atMs: s.atMs, index: final.map((d) => d.draft).lastIndexOf(s.body) })), { atMs: arrivedMs, index: final.length - 1 }];
  const held = final.map((d, i) => {
    const first = Math.min(...sightings.filter((s) => s.index >= i).map((s) => s.atMs));
    return { t: Math.min(limitMs, Math.max(d.t, Math.round(first - SEEN_WITHIN_MS))), draft: d.draft };
  });
  return { drafts: held, grew: seen.some((s) => s.body !== body) };
}

/** The logs that date each move themselves ("<move>@<ms>", comma-separated after a prefix): the same hold, move by move. */
const DATED_LOGS: Partial<Record<PuzzleType, string>> = { roundtrip: ROUND_TRIP_LOG_PREFIX, codebreaker: CODEBREAKER_LOG_PREFIX, wordthief: THIEF_LOG_PREFIX };

function heldLog(sent: string, prefix: string, commits: readonly Commit[], arrivedMs: number, limitMs: number): string {
  const items = (log: string) => (log.startsWith(prefix) && log.length > prefix.length ? log.slice(prefix.length).split(",") : []);
  const moves = items(sent);
  const seen = commits.map((c) => ({ atMs: c.atMs, items: items(c.answer) }));
  let previous = 0;
  return moves.length === 0
    ? sent
    : prefix +
        moves
          .map((move, i) => {
            const cut = move.lastIndexOf("@");
            const t = Number(move.slice(cut + 1));
            if (cut < 0 || !Number.isInteger(t)) return move;
            const first = Math.min(arrivedMs, ...seen.filter((s) => s.items[i] === move).map((s) => s.atMs));
            previous = Math.max(t, Math.min(limitMs, Math.max(previous, Math.round(first - SEEN_WITHIN_MS))));
            return `${move.slice(0, cut)}@${previous}`;
          })
          .join(",");
}

export interface SeenAnswer {
  answer: string;
  msRemaining: number;
  extra?: SubmitExtra | undefined;
  receipt: RoomReceipt;
  /** Ms from the round's start to the answer's arrival. */
  arrivedMs: number;
}

/**
 * What to grade for an answer once its history and its finish are held to the play the server saw (`commits`) and the
 * attempts it was told about (`asked`). `unseenFinish`: the board
 * alone, to grade in its place when it finishes with nobody having seen it grow.
 */
export function heldToSeen(puzzle: PuzzleData, given: SeenAnswer, commits: readonly Commit[], asked: readonly Commit[] = []): { answer: string; msRemaining: number; unseenFinish: string | null } {
  const limitMs = puzzleTimeLimitMs(puzzle);
  const plain = splitTimeline(given.answer).body;
  const graded = gradedAttempts(puzzle, plain, byOrder(asked).map((c) => c.answer));
  // An answer that leaves out an attempt it was told about is graded on the attempts kept, and brings no history of its own.
  const sent = graded === plain ? given : { ...given, answer: graded };
  const body = splitTimeline(sent.answer).body;
  const claim = Number.isFinite(sent.msRemaining) ? sent.msRemaining : 0;
  const msRemaining = Math.max(0, Math.min(claim, Math.max(0, limitMs - sent.arrivedMs) + LATE_PLAY_MS, limitMs - leastPlayMs(puzzle, body)));
  const held = (answer: string, unseenFinish: string | null = null) => ({ answer, msRemaining, unseenFinish });
  const prefix = DATED_LOGS[puzzle.type];
  if (prefix) return held(heldLog(sent.answer, prefix, [...commits, ...asked.map((c) => ({ ...c, answer: prefix + c.answer.replace(/,$/, "") }))], sent.arrivedMs, limitMs));
  if (!sent.answer.includes(TIMELINE_MARK)) return held(sent.answer);
  const history = heldDrafts(sent.answer, commits, sent.arrivedMs, limitMs);
  if (!history) return held(sent.answer);
  return held(body + encodeTimeline(history.drafts), BOARDS.has(puzzle.type) && !history.grew ? body : null);
}

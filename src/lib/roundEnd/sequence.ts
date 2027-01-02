/**
 * The round end's order, worked out from facts alone (no React, no DOM, no clock of its own), so one function decides it in
 * every mode and the check can walk it (scripts/round-end-check.ts). It reads the outcome and the stored verdict; it
 * writes nothing.
 */
import type { ArcadeRunEnd, RoundEnded } from "./run";
import {
  ROOM_BOX_MIN_MS,
  ROOM_BOX_MS,
  ROOM_BOX_WAIT_MS,
  ROOM_LAST_CALL_MS,
  ROOM_REVEAL_MIN_MS,
  ROUND_END_FINISH_MIN_MS,
  ROUND_END_STILL_MS,
} from "./timing";
import { finishLength, verdictOutcome, type RoundEndDefinition, type RoundOutcome } from "./types";
import type { PuzzleData } from "@/lib/duel/types";

export type RoundEndPhase = "play" | "wait" | "finish" | "marquee" | "box" | "done";

export interface RoundEndState {
  phase: RoundEndPhase;
  outcome: RoundOutcome | null;
  /** When this phase began. */
  from: number;
  /** When the score was first there to count, once the box is up. */
  landedAt: number | null;
  /** The finish was shown (false: the round ended as it always has). */
  shown: boolean;
}

export interface RoundEndFactsNow {
  /** performance.now() ms, the arcade hold's clock. */
  now: number;
  definition: RoundEndDefinition;
  puzzle: PuzzleData;
  still: boolean;
  /** The compare tool's asked-for picture (dev builds only; run.ts pictureOutcome). */
  picture?: RoundOutcome | null;
  run: ArcadeRunEnd | null;
  ended: RoundEnded | null;
  /** The server's stored verdict, null until it is here. */
  correct: boolean | null;
  /** The server's stored score, null until it is here. */
  score: number | null;
  /** Something to count is here: the stored score, or offline's own wording. */
  landed: boolean;
  /** The run was queued with no connection: no verdict is coming. */
  offline: boolean;
  /** A room: when its reveal phase closes, or null while the round is still being played. Undefined: not a room. */
  closesAt: number | null | undefined;
  /** Practice, the Daily and challenges show nothing until the grade is back, so the button waits for it there. */
  needsResult: boolean;
  tapped: boolean;
  /** The last pieces are settling without a verdict. Never delays an available signed outcome. */
  boardUntil?: number;
}

export const ROUND_END_START: RoundEndState = {
  phase: "play",
  outcome: null,
  from: 0,
  landedAt: null,
  shown: false,
};

function outcomeOf(f: RoundEndFactsNow): RoundOutcome | null {
  if (f.definition.kind !== "puzzle" || !f.ended) return null;
  const end = {
    puzzle: f.puzzle,
    answer: f.ended.answer,
    by: f.ended.by,
    correct: f.correct,
    score: f.score,
  };
  return f.picture ?? f.definition.outcome?.(end) ?? verdictOutcome(end);
}

/** When a box leaves by itself: never in Practice, the Daily or a challenge (its button does it). */
function boxLeavesAt(s: RoundEndState, f: RoundEndFactsNow): number {
  if (f.closesAt === undefined) return Infinity;
  const least = s.from + ROOM_BOX_MIN_MS;
  // The round still open: only once the score is in (and read). Without it the box is all there is to see, and leaving it
  // uncovered the finished board under "Nobody's finished yet" (the whole-app audit's finding 4, 26 Dec 2026).
  if (f.closesAt === null)
    return s.landedAt === null ? Infinity : Math.max(s.from + ROOM_BOX_WAIT_MS, s.landedAt + ROOM_BOX_MS);
  const read = s.landedAt === null ? Infinity : s.landedAt + ROOM_BOX_MS;
  return Math.max(least, Math.min(read, f.closesAt - ROOM_REVEAL_MIN_MS));
}

/** Keep the finished arena visible through the last landing, without extending a room's reveal.
 * The sim has already submitted. Only the transition into the box waits here. */
function cardAt(s: RoundEndState, f: RoundEndFactsNow): number {
  const end = s.from + (s.phase === "marquee" ? (f.run?.marqueeMs ?? 0) : finishMsOf(s, f));
  if (!f.run?.clearMs || (s.phase === "finish" && f.run.marqueeMs)) return end;
  const latest = typeof f.closesAt === "number" ? f.closesAt - ROOM_REVEAL_MIN_MS - ROOM_BOX_MS : Infinity;
  return Math.max(end, Math.min(end + f.run.clearMs, latest));
}

function once(s: RoundEndState, f: RoundEndFactsNow): RoundEndState {
  const to = (
    phase: RoundEndPhase,
    from = f.now,
    more: Partial<RoundEndState> = {},
  ): RoundEndState => ({
    ...s,
    phase,
    from,
    ...more,
  });
  if (s.phase === "done") return s;
  // A room's reveal is never swallowed, whatever was still to play.
  if (typeof f.closesAt === "number" && f.now >= f.closesAt - ROOM_LAST_CALL_MS) return to("done");
  switch (s.phase) {
    case "play":
      if (f.run) return to("finish", f.run.at, { outcome: f.run.outcome, shown: true });
      // Answered on another phone, or before a reload: there is no end here to draw.
      if (f.landed && !f.ended) return to("done");
      return f.ended || typeof f.closesAt === "number" ? to("wait") : s;
    case "wait": {
      if (f.run) return to("finish", f.run.at, { outcome: f.run.outcome, shown: true });
      // An arcade run cut off before its sim ended has no outcome to draw: today's end.
      if (f.definition.kind === "arcade" && f.ended) return to("done");
      const outcome = outcomeOf(f);
      if (outcome) return to("finish", f.now, { outcome, shown: true });
      if (f.offline) return f.now < (f.boardUntil ?? 0) ? s : to("done");
      const need = ROUND_END_FINISH_MIN_MS + ROOM_BOX_MIN_MS + ROOM_REVEAL_MIN_MS;
      return typeof f.closesAt === "number" && f.closesAt - f.now < need ? to("done") : s;
    }
    case "finish": {
      const end = cardAt(s, f);
      if (f.now < end) return s;
      return f.run && f.run.marqueeMs > 0 ? to("marquee", end) : to("box");
    }
    case "marquee":
      return f.now >= cardAt(s, f) ? to("box") : s;
    case "box": {
      if (f.landed && s.landedAt === null) return { ...s, landedAt: f.now };
      const open = f.closesAt === null;
      // The clock ended it for everyone, so the reveal is next: a tap goes straight there, never by way of the old board
      // (no longer than the box waits by itself).
      const revealNext = open && f.ended?.by === "clock";
      if (f.tapped && !revealNext && (f.landed || !(f.needsResult || open))) return to("done");
      return f.now >= boxLeavesAt(s, f) ? to("done") : s;
    }
  }
}

function finishMsOf(s: RoundEndState, f: RoundEndFactsNow): number {
  if (f.run) return f.run.finishMs;
  return f.still ? ROUND_END_STILL_MS : finishLength(f.definition.finishMs, s.outcome!);
}

/** The state these facts lead to (the same object when nothing changes). */
export function stepRoundEnd(state: RoundEndState, facts: RoundEndFactsNow): RoundEndState {
  let s = state;
  for (let i = 0; i < 8; i++) {
    const next = once(s, facts);
    if (next === s) return s;
    s = next;
  }
  return s;
}

/** When to look again if no fact changes first (performance.now() ms), or null. */
export function nextRoundEndAt(s: RoundEndState, f: RoundEndFactsNow): number | null {
  if (s.phase === "done") return null;
  const last = typeof f.closesAt === "number" ? f.closesAt - ROOM_LAST_CALL_MS : Infinity;
  let at = Infinity;
  if (s.phase === "wait" && typeof f.closesAt === "number")
    at = f.closesAt - (ROUND_END_FINISH_MIN_MS + ROOM_BOX_MIN_MS + ROOM_REVEAL_MIN_MS) + 1;
  if (s.phase === "wait" && f.boardUntil && f.boardUntil > f.now) at = Math.min(at, f.boardUntil);
  if (s.phase === "finish" || s.phase === "marquee") at = cardAt(s, f);
  if (s.phase === "box") at = boxLeavesAt(s, f);
  const next = Math.min(at, last);
  return Number.isFinite(next) ? next : null;
}

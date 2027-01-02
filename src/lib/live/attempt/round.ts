/**
 * A live round's attempt (docs/live/audit-fixes-dec26.md, findings 1 and 9): what is fixed once, when the round's play opens,
 * and the deadlines everybody keeps: the phones, the live server and the room. Pure; it imports no game.
 */
import type { FieldSetup } from "../field/game";
import { liveFieldOf } from "../field/round";
import type { CrowdSetup } from "../crowd/game";
import { crowdFieldOf } from "../crowd/round";
import { puzzleDurationMs } from "@/lib/duel/catalogue";
import type { PuzzleData } from "@/lib/duel/types";

interface Terms {
  game: string;
  rev: number;
  seed: number;
  /** The room's player slots: a pair's in the order of their seats, a room's whole roster. */
  slots: number[];
  /** A rated match: a no-show then loses. */
  ranked: boolean;
  /** Nobody may look on. */
  dark: boolean;
  /** The round's own start, server ms. */
  t0: number;
}
export type LiveManifest = (Terms & { kind: "field"; setup: FieldSetup }) | (Terms & { kind: "crowd"; setup: CrowdSetup; /** A rated match; `ranked` here is a tournament's too. */ rated?: boolean }) | { kind: "none"; why: string };
export type FieldManifest = Extract<LiveManifest, { kind: "field" }>;
export type CrowdManifest = Extract<LiveManifest, { kind: "crowd" }>;

/** Whether this round is played live. False for every round dealt while the live switches are off. */
export const isLiveRound = (puzzle: PuzzleData | null | undefined): boolean => liveFieldOf(puzzle) !== null || crowdFieldOf(puzzle) !== null;

/** The first player to reach the live server does so within this of the round's start; the fifteen seconds they then wait for the others are the match's own. */
export const LIVE_JOIN_MS = 15_000;
/** After the last moment a match can still be on, how long the live server has to say how it ended: one failed call and another. */
export const LIVE_ANSWER_MS = 45_000;
/** With no ticket asked for by the join deadline, how much longer the room waits. */
const NOBODY_MS = 2_000;

/** The attempt's two deadlines, server ms. The round's own clock holds a wait from its start; the first to come may be `LIVE_JOIN_MS` into it. */
export function attemptDeadlines(puzzle: PuzzleData, start: number): { joinBy: number; playBy: number } {
  return { joinBy: start + LIVE_JOIN_MS, playBy: start + puzzleDurationMs(puzzle) + LIVE_JOIN_MS };
}

/** Why an open attempt has to end now without a result, or null: the room waits for the match. */
export function attemptOverdue({ manifest, asked, held, join_by, play_by }: { manifest: LiveManifest; asked: readonly number[]; held: string | null; join_by: string; play_by: string }, now: number): string | null {
  if (manifest.kind === "none") return manifest.why;
  if (held !== null) return "the result could not be stored";
  if (!asked.length && now >= Date.parse(join_by) + NOBODY_MS) return "nobody came";
  return now >= Date.parse(play_by) + LIVE_ANSWER_MS ? "the live server never answered" : null;
}

/** How long after "nobody came" could be said the phones go on asking for it. */
const NOBODY_ASK_MS = 8_000;
/**
 * Whether a phone should ask the server to move a live round on. The match's own end moves it (settle), so there is nothing
 * to ask while it plays: only when this phone's line has nothing more to say, everybody has a result, nobody may have
 * come, or the live server should have answered by now. The server decides (`attemptOverdue`).
 */
export function liveRoundDue(puzzle: PuzzleData, elapsed: number, { over, everyoneIn }: { over: boolean; everyoneIn: boolean }): boolean {
  if (over || everyoneIn) return true;
  const nobody = LIVE_JOIN_MS + NOBODY_MS;
  if (elapsed >= nobody && elapsed < nobody + NOBODY_ASK_MS) return true;
  return elapsed >= puzzleDurationMs(puzzle) + LIVE_JOIN_MS + LIVE_ANSWER_MS;
}

/** What a stored result of a pair's match says of who wasn't there: `missed`, who never came to it (a ranked one's: the other then wins at once), and `rivalLeft`, a rival who came and went. */
export function liveAbsence(extra: unknown): { missed: "me" | "them" | null; rivalLeft: boolean } {
  const live = (extra as { live?: { endTick?: unknown; left?: unknown; seat?: unknown } } | null | undefined)?.live;
  const left = Array.isArray(live?.left) ? live.left : [];
  const never = live?.endTick === 0 && left.length === 1;
  return { missed: never ? (left[0] === live?.seat ? "me" : "them") : null, rivalLeft: !never && left.length === 1 && left[0] !== live?.seat };
}

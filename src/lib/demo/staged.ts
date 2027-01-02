/**
 * Staged intro demos (24 Dec 2026; the plan: docs/build-dec-2026/intro-guide/). One demo is a short list of clips, one
 * mechanic each, every clip a part of a real run on the game's fixed intro example, recorded on the live play screen
 * (scripts/staged-demos-record.ts) and played back on that same screen (src/components/duel/StagedDemo.tsx):
 *
 *  - an arcade game's clip is a stretch of sim ticks of a recorded run: the player steps the run's own sim to the clip's
 *    first tick, then the real stage carries on from there with the run's own inputs (src/lib/arcade/demoFeed.ts);
 *  - a puzzle's clip starts from the stage's own kept inputs (stageState.ts, what a reload restores) and plays the
 *    recorded touches on it.
 *
 * Each clip has a caption under the demo and the thumb's touches, drawn over the demo only, never in play. Positions are
 * fractions of the play region (`w` × `h` CSS px, [data-game-region]); times are ms from the clip's start. Display only:
 * nothing here is read by a sim, a grader or a live round.
 */
import { dealtSignature, stampSignature } from "@/lib/duel/dealSignature";
import type { DemoVerdict, PuzzleDemoLog } from "@/lib/duel/puzzleDemo";
import { levelOfPuzzle } from "@/lib/levels/levels";

/** A touch: 0 down, 1 move, 2 up, then ms from the clip's start and x, y as fractions of the region. */
export type StagedTouch = [kind: 0 | 1 | 2, t: number, x: number, y: number];

/** Something lit over the demo, never in play: a ring, a soft pulse, a glow over a box, or everything else dimmed. */
export interface StagedLight {
  kind: "ring" | "pulse" | "glow" | "dim" | "lean";
  t: number;
  ms: number;
  /** Boxes as fractions of the region: [x, y, w, h]. `lean`: one box, the phone; `turn` its degrees at the end. */
  at: [number, number, number, number][];
  round?: boolean;
  turn?: number;
}

export interface StagedClip {
  /** What the player learns, under the demo: at most STAGED_CAPTION_MAX characters. */
  caption: string;
  ms: number;
  touches: StagedTouch[];
  /** Arcade: the other thumb's, for a game held with both (Hover). Only drawn: an arcade clip's inputs are its run's. */
  second?: StagedTouch[];
  lights?: StagedLight[];
  /** Arcade: which of `runs`, and the sim tick the clip starts from (its state after that tick). */
  run?: number;
  from?: number;
  /** Puzzle: this clip goes straight on from the one before, on the same board (no cut, no fresh mount). */
  on?: 1;
  /** Puzzle: the round's clock at the clip's start, and the stage's kept inputs then (stageState.ts, encoded). */
  at?: number;
  state?: string;
  /** Puzzle: for a stage that keeps no inputs, every touch of the round before the clip ([kind, x, y]), played at once. */
  pre?: [kind: 0 | 1 | 2, x: number, y: number][];
  /** Puzzle: the server's replies the clip's plays asked for, in order. */
  verdicts?: DemoVerdict[];
  /** Its replies to the whole-list checks (checkMoves), each as JSON. */
  moves?: string[];
}

export interface StagedDemoLog {
  staged: 1;
  w: number;
  h: number;
  clips: StagedClip[];
  /** Arcade: the recorded runs, each a full run string of the game. */
  runs?: string[];
  /** Puzzle: the recorded round's start on the recorder's clock; times kept in a clip's state move with it. */
  epoch?: number;
  /**
   * The play screen it was recorded on: its size, where the region stood on it, the column's padding (top, right, bottom,
   * left) and the height of what stands above the region. The demo lays the same screen out, so the stage's own margins
   * and edges fall where they did.
   */
  shell: { w: number; h: number; x: number; y: number; pad: [number, number, number, number]; head: number };
  /** The part of the region its content fills, in region px: the demo's frame hugs it. Absent: the whole region. */
  crop?: { x: number; y: number; w: number; h: number };
  /** The play shell's attributes round the region when it was recorded (PuzzleDemoLog.frame). */
  frame?: PuzzleDemoLog["frame"];
}

export const STAGED_CAPTION_MAX = 34;
export const STAGED_MIN_MS = 14_000;
export const STAGED_MAX_MS = 24_000;
/** Between a demo's last clip and its first again. */
export const STAGED_LOOP_GAP_MS = 500;

export function isStagedDemo(value: unknown): value is StagedDemoLog {
  const v = value as StagedDemoLog | null;
  return Boolean(v && v.staged === 1 && v.w > 0 && v.h > 0 && v.shell?.w > 0 && Array.isArray(v.clips) && v.clips.length > 0 && v.clips.every((c) => typeof c.caption === "string" && c.ms > 0 && Array.isArray(c.touches)));
}

const playStamps = (signature: string) => signature.split(" ").filter((s) => !s.startsWith("paceRev=")).join(" ");

/**
 * A staged demo plays while its puzzle carries exactly the stamps this game deals today, on Normal: one rule for every
 * game. A new stamp stops it (the intro shows its still) until it is recorded again. The level pace (`paceRev`, 2 Jan 2027)
 * is the one stamp left out: it moves a level's clock and full-speed time, never how the game is played.
 */
export function stagedDemoPlays(type: string, puzzle: unknown): boolean {
  const p = puzzle as { type?: unknown } | null;
  return Boolean(p && p.type === type && levelOfPuzzle(p as never) === null && playStamps(stampSignature(p as never)) === playStamps(dealtSignature(type)));
}

export const stagedMs = (log: StagedDemoLog): number => log.clips.reduce((sum, c) => sum + c.ms, 0);

/** Whether a stage's kept inputs are filed under the round's start (Trio's claims, Word Thief's words): that start may not move after they are put back. */
export const keyedByStart = (state: string | undefined): boolean => /"[^"]*\d{13}[^"]*"/.test(state ?? "");

/** Moves every clock time kept in a stage's inputs by `by` ms (a time on the round's own clock: after 2020 in ms). */
export function shiftClock(value: unknown, by: number): unknown {
  if (typeof value === "number") return value > 1_577_836_800_000 && value < 10_000_000_000_000 ? value + by : value;
  // A key that opens with the round's start ("1798890847484:24:12").
  if (typeof value === "string") return value.replace(/^\d{13}(?=:)/, (ms) => String(shiftClock(Number(ms), by)));
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => shiftClock(v, by));
  if (value instanceof Set) return new Set([...value].map((v) => shiftClock(v, by)));
  if (value instanceof Map) return new Map([...value].map(([k, v]) => [k, shiftClock(v, by)]));
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shiftClock(v, by)]));
}

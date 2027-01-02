/**
 * The event ticker's lines (docs/live/ticker.md; Joe's signed table, docs/design/mockups-dec-2026/competitive/ on
 * claude/competitive-mockups-dec25): what a game's line says and what already on the wire proves it. Name, verb, thing.
 *
 * Only what phones send today is read here: the live score, progress along the course and the position (packet.ts), plus
 * how a run ended (`o`). A line shows only when what arrived can mean nothing else; anything else says nothing. No game's sim
 * is imported. Pure.
 */
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";

export const WORDS = { lead: "took the lead", done: "finished", out: "is out" } as const;

/** What one seat's readings say between two of its packets. */
export interface Reading {
  /** The last score heard, and the one before it (null: none). */
  sc: number | null;
  prevSc: number | null;
  /** Milliseconds between those two readings on the sender's clock. */
  gapMs: number;
  /** Progress along the course, 0 to 1000. */
  pr: number | null;
  /** Distance along the course in the sim's own units. */
  gx: number | null;
}

export interface GameLine {
  words: string;
  /** Read from where a player is on the course: rooms only, never a ranked match (the signed table). */
  place?: true;
  /** The stamp from which the rule holds (older rounds say nothing). */
  from?: readonly [field: string, rev: number];
  /** `mark`: the course's own point, where the rule needs one (`courseMark`). */
  is(r: Reading, mark: number | null): boolean;
}

const past = (at: number) => (r: Reading) => r.pr !== null && r.pr >= at;

/** A stage publishes its score once a second (ArcadeCanvasStage), so two readings `gapMs` apart can differ by this much play. */
const windowMs = (gapMs: number) => (Math.floor(gapMs / 1000) + 1) * 1000;

/**
 * Whether a rise of `jump` must hold a `want`, when each scoring is one of `values` and two are at least `apartMs` apart: every
 * way of making it from as many as fit the window has one. A rise that could be made without it proves nothing.
 */
export function mustHold(jump: number, want: number, values: readonly number[], gapMs: number, apartMs: number): boolean {
  const most = Math.ceil(windowMs(gapMs) / apartMs);
  const others = values.filter((v) => v !== want);
  const make = (left: number, n: number, from: readonly number[]): boolean => left === 0 || (left > 0 && n > 0 && from.some((v) => make(left - v, n - 1, from)));
  return jump >= want && make(jump, most, values) && !make(jump, most, others);
}
const jumpOf = (r: Reading) => (r.sc !== null && r.prevSc !== null ? r.sc - r.prevSc : 0);

/** Swish (swish10.ts SW11_POINTS; a throw is 72 ticks down to the rim and 40 shown, then a new flick). */
// retired 31 Dec 2026, kept for its return: const SWISH = { double: 25, all: [10, 15, 20, 25], apartMs: 2150 } as const;
/** Ringer (ringer3.ts rev 4 values; the quickest proved run rolls a ball every 131 ticks). */
// retired 31 Dec 2026, kept for its return: const RINGER = { gold: 24, all: [2, 4, 6, 8, 10, 12, 20, 24], apartMs: 2150 } as const;

/** Top Bins from freekickRev 9: 16 a goal, 10 more for each of the first four into a top corner, so the total names both. */
export function topCorners(sc: number): number | null {
  for (let c = 0; c <= 4; c++) if (sc - 10 * c >= 16 * c && (sc - 10 * c) % 16 === 0 && (sc - 10 * c) / 16 <= 10) return c;
  return null;
}

/** Gold Rush: a trip of more than 50, with room for a quick second one inside the same gap. */
const haul = (r: Reading) => r.prevSc !== null && jumpOf(r) > (windowMs(r.gapMs) <= 2000 ? 56 : 70);

export const GAME_LINES: Readonly<Partial<Record<PuzzleType, readonly GameLine[]>>> = {
  hover: [{ words: "reached the final sprint", place: true, from: ["hoverRev", 16], is: (r, mark) => mark !== null && r.gx !== null && r.gx >= mark }],
  racing: [{ words: "started the last lap", place: true, is: (r, mark) => mark !== null && r.gx !== null && r.gx >= mark }],
  swing: [{ words: "is near the finish", place: true, is: past(900) }],
  ricochet: [{ words: "is near the summit", place: true, is: past(900) }],
  vertigo: [{ words: "is near the finish", place: true, is: past(900) }],
  /** Planet 35 of 40, the last checkpoint. */
  orbit: [{ words: "reached the last checkpoint", place: true, is: past(875) }],
  goldrush: [{ words: "banked a big haul", from: ["goldrushRev", 2], is: haul }],
  // retired 31 Dec 2026, kept for its return: bintoss: [{ words: "made a double", from: ["binRev", 11], is: (r) => mustHold(jumpOf(r), SWISH.double, SWISH.all, r.gapMs, SWISH.apartMs) }],
  // retired 31 Dec 2026, kept for its return: freekick: [{ words: "hit the top corner", from: ["freekickRev", 9], is: (r) => r.sc !== null && (topCorners(r.sc) ?? 0) > 0 }],
  // retired 31 Dec 2026, kept for its return: alleyroll: [{ words: "hit the gold cup", from: ["alleyRollRev", 4], is: (r) => mustHold(jumpOf(r), RINGER.gold, RINGER.all, r.gapMs, RINGER.apartMs) }],
  /** skylineRev 16: 29 floors and every level floor's point is 185 at most, on any level, so 186 is 30 floors or more. */
  skyline: [{ words: "built 30 floors", from: ["skylineRev", 16], is: (r) => r.sc !== null && r.sc >= 186 }],
  /** Twenty points a card in a set or run: six of the seven. */
  // retired 31 Dec 2026, kept for its return: rummy: [{ words: "needs one card", from: ["rummyRev", 2], is: (r) => r.sc !== null && r.sc >= 120 && r.sc < 140 }],
};

/** The game's lines for this round's own stamp; a ranked match leaves out the ones read from the course. */
export function linesFor(puzzle: Pick<PuzzleData, "type">, ranked: boolean): readonly GameLine[] {
  const stamps = puzzle as unknown as Record<string, unknown>;
  return (GAME_LINES[puzzle.type] ?? []).filter((l) => !(ranked && l.place) && (!l.from || Number(stamps[l.from[0]] ?? 0) >= l.from[1]));
}

/**
 * How a run that ended early reads in place of "finished": the last life lost ("is out"), or the game's own words. Every game
 * here ends that way and no other (its stored reveal says `crash`, or Outpost's hearts or health are gone). A game that isn't here only
 * ever finishes.
 */
export const OUT_WORDS: Readonly<Partial<Record<PuzzleType, string>>> = {
  breaker: WORDS.out,
  rally: WORDS.out,
  wavefront: WORDS.out,
  burst: WORDS.out,
  snake: WORDS.out,
  cross: WORDS.out,
  pinball: WORDS.out,
  skyline: WORDS.out,
  // retired 31 Dec 2026, kept for its return: stampede: "fell short at a wall",
  outpost: WORDS.out,
  bastion: "lost the base",
  storm: "was struck down",
  // retired 31 Dec 2026, kept for its return: reactor: "had a meltdown",
  landing: "crashed two planes",
  fragile: "broke four globes",
  tightfit: "hit one wall too many",
};

/** A run cut short by the clock can read as a crash in a few games' reveals, so one this close to the end only finishes. */
export const OUT_MIN_LEFT_MS = 3_000;

/** Whether this phone's own stored result says the run ended that way. */
export function endedOut(type: PuzzleType, extra: Record<string, unknown> | null | undefined, msLeft: number): boolean {
  if (!OUT_WORDS[type] || !extra || !(msLeft >= OUT_MIN_LEFT_MS)) return false;
  if (type === "outpost") return extra["hearts"] === 0 || extra["health"] === 0;
  return (extra["reveal"] as { outcome?: unknown } | undefined)?.outcome === "crash";
}

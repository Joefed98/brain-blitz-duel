/**
 * The Word gameplay build's grades (22 Dec 2026, stamps.ts), server only: gradeAnswer sends every puzzle on the build's
 * stamps here, end to end. No older stamp ever reaches it. Each game's module replays the answer and scores it on
 * score.ts's shape.
 */
import type { Graded } from "../resultShape";
import { latestTapMs } from "../grade";
import { puzzleTimeLimitMs } from "../catalogue";
import { decodeTimeline, type TimedDraft } from "../standard/timeline";
import type { PuzzleData } from "../types";
import { gradeLookoutPlay } from "./lookout.server";
import { gradeNucleusPlay } from "./nucleus.server";
import { gradeRoundaboutPlay } from "./roundabout.server";
import { gradeSliderPlay } from "./slider.server";
import { gradeForagePlay } from "./forage.server";
import { gradeInterlockPlay } from "./interlock.server";
import { gradeSwapwordPlay } from "./swapword.server";
import { gradeStrikeoutPlay } from "./strikeout.server";

export interface PlayInput {
  answer: string;
  /** Time left at the finish (the trusted figure) and the round's clock. */
  msLeft: number;
  limitMs: number;
  /** The drafts sent with the answer and when (null without them). */
  drafts: TimedDraft[] | null;
}

export function gradeWordPlay(args: { puzzle: PuzzleData; body: string; timeline: string | null; msRemaining: number; receivedMsRemaining?: number | undefined }): Graded {
  const { puzzle, body } = args;
  const limitMs = puzzleTimeLimitMs(puzzle);
  const msLeft = Math.max(0, Math.min(limitMs, Number.isFinite(args.msRemaining) ? args.msRemaining : 0));
  const input: PlayInput = { answer: body, msLeft, limitMs, drafts: decodeTimeline(args.timeline, body, latestTapMs(limitMs, args.receivedMsRemaining)) };
  switch (puzzle.type) {
    case "wordslide": return gradeSliderPlay(puzzle, input);
    case "letterwheel": return gradeRoundaboutPlay(puzzle, input);
    case "wordsearch": return gradeLookoutPlay(puzzle, input);
    case "strikeout": return gradeStrikeoutPlay(puzzle, input);
    case "swapword": return gradeSwapwordPlay(puzzle, input);
    case "tilegrid": return gradeInterlockPlay(puzzle, input);
    case "wordhunt": return gradeForagePlay(puzzle, input);
    case "wordsmith": return gradeNucleusPlay(puzzle, input);
    default: throw new Error(`No Word gameplay grade for ${puzzle.type}`);
  }
}

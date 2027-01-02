/** What a live round says before it starts and in its help, by `<id>@<rev>`: the game against a person, not Practice's. */
import type { PuzzleData } from "@/lib/duel/types";
import { crowdFieldOf } from "../crowd/round";
import { liveFieldOf } from "../field/round";

export interface LiveWords {
  goal: string;
  how: { action: string; detail: string; helpOnly?: boolean; normalOnly?: boolean }[];
  score: string;
  /** The match's own length, seconds: the round's stored limit also holds the wait and the counts. */
  seconds: number;
}
const LIVE_WORDS: Readonly<Record<string, LiveWords>> = {
  "rallylive@1": {
    goal: "First to five points.",
    how: [
      { action: "Drag your paddle", detail: "to return the ball. Get it past theirs for a point." },
      { action: "Aim with the paddle:", detail: "where the ball meets it sets the angle, the edges the widest.", helpOnly: true },
      { action: "Swipe as you hit", detail: "to spin the return: it sets off the way you swiped, then curves back.", helpOnly: true },
      { action: "Every return", detail: "is faster than the last. Each point starts again at the first speed.", helpOnly: true },
      { action: "After 60 seconds", detail: "whoever is ahead wins. Level is a draw, except in a last round that has to settle the room: then the next point wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "40 for each point. Whoever wins the match takes the higher score.",
    seconds: 60,
  },
  "blockzonelive@2": {
    goal: "Clear rows together to send rows to your rival.",
    how: [
      { action: "Clear 2, 3 or 4", detail: "rows at once to send 1, 2 or 4. Clear again with the next piece for one more." },
      { action: "Your walls light", detail: "when rows are coming. Clear two or more to cancel them." },
      { action: "You have three seconds", detail: "before they land, and they land only after a piece has locked. Four at most at once.", helpOnly: true },
      { action: "Drag and tap", detail: "as in Blockzone: drag to move, tap to turn, flick down to drop, tap the violet box to hold.", helpOnly: true },
      { action: "A full well loses", detail: "at once, but what your rival sends never fills your well by itself.", helpOnly: true },
      { action: "After 90 seconds", detail: "more points wins, then the lower stack. In a last round that has to settle the room, a level match plays on and the next row wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "Blockzone’s own points, up to 200. Whoever wins the match takes the higher score.",
    seconds: 90,
  },
};

/** `<id>@<rev>` of a round dealt live, or null. */
export function liveKeyOf(puzzle: PuzzleData | null | undefined): string | null {
  const stamp = liveFieldOf(puzzle) ?? crowdFieldOf(puzzle);
  return stamp && `${stamp.id}@${stamp.rev}`;
}
export const liveWordsOf = (puzzle: PuzzleData | null | undefined): LiveWords | null => LIVE_WORDS[liveKeyOf(puzzle) ?? ""] ?? null;

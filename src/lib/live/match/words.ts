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
  "dividelive@1": {
    goal: "Claim 55% of the field, or the most in 60 seconds.",
    how: [
      { action: "Swipe", detail: "to lay a wire, and get back to your land to claim all it closes off." },
      { action: "Run over their wire", detail: "to set it alight. Don’t let them catch yours." },
      { action: "Their land", detail: "is yours too, if your loop shuts it off from their base.", helpOnly: true },
      { action: "A wire on fire:", detail: "the flame chases along it. Get home first and the land is still yours.", helpOnly: true },
      { action: "Caught,", detail: "you lose the wire and start again from your base a second later.", helpOnly: true },
      { action: "Red sparks", detail: "light any wire they touch. Claim the ground they’re on to put them out.", helpOnly: true },
      { action: "Hold a beacon’s four squares", detail: "for 20 squares more.", helpOnly: true },
      { action: "Level at the end", detail: "is a draw, except in a last round that has to settle the room: then the next claim wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "55% of the field is 200 points. Whoever wins the match takes the higher score.",
    seconds: 60,
  },
  "circuitlive@1": {
    goal: "First to 12 points, or the most in 75 seconds.",
    how: [
      { action: "Tap a tile", detail: "to turn it, in front of your spark or theirs. Gold terminals are a point." },
      { action: "Close a loop", detail: "by running back into your own live wire: a point for each tile inside." },
      { action: "Inside a loop,", detail: "their live wire counts double, a terminal is 3, and their spark is 2 more.", helpOnly: true },
      { action: "You burn out", detail: "off the board, on a tile that doesn’t meet you, or into their live wire. You’re back a second and a half later.", helpOnly: true },
      { action: "Can’t be turned:", detail: "live wire, terminals, and the next tile of the other spark.", helpOnly: true },
      { action: "The tiles you have joined up ahead", detail: "make your spark run faster.", helpOnly: true },
    ],
    score: "12 points is 200. Fewer are a share of it.",
    seconds: 75,
  },
};

/** `<id>@<rev>` of a round dealt live, or null. */
export function liveKeyOf(puzzle: PuzzleData | null | undefined): string | null {
  const stamp = liveFieldOf(puzzle) ?? crowdFieldOf(puzzle);
  return stamp && `${stamp.id}@${stamp.rev}`;
}
export const liveWordsOf = (puzzle: PuzzleData | null | undefined): LiveWords | null => LIVE_WORDS[liveKeyOf(puzzle) ?? ""] ?? null;

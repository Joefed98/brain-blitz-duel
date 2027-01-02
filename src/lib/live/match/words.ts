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
  "stormlive@1": {
    goal: "Outlast the same three storms, and send lightning to the other player.",
    how: [
      { action: "Drag anywhere", detail: "to move your spark. Dodge the storm and take the gold." },
      { action: "Take gold", detail: "before lightning hits it and the strike goes to them. In a row, it sends more." },
      { action: "Orange walls", detail: "mean theirs is coming. The same gold takes it off." },
      { action: "You have three seconds", detail: "before it comes down. Orange columns then show where, just before it strikes.", helpOnly: true },
      { action: "Two hits", detail: "put you out of a storm. Everyone is back for the next one.", helpOnly: true },
      { action: "Their lightning", detail: "never takes your last hit. It only ends your row of gold.", helpOnly: true },
      { action: "Level on points", detail: "and whoever lasted longer in the storms wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "The Storm’s own points, up to 200. Lightning you send adds none. Whoever wins the match takes the higher score.",
    seconds: 90,
  },
};

/** `<id>@<rev>` of a round dealt live, or null. */
export function liveKeyOf(puzzle: PuzzleData | null | undefined): string | null {
  const stamp = liveFieldOf(puzzle) ?? crowdFieldOf(puzzle);
  return stamp && `${stamp.id}@${stamp.rev}`;
}
export const liveWordsOf = (puzzle: PuzzleData | null | undefined): LiveWords | null => LIVE_WORDS[liveKeyOf(puzzle) ?? ""] ?? null;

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
/** A race (games/race/): everybody at once on one course, and what that means is the same in all of them. */
const race = (goal: string, action: string, detail: string, seconds: number): LiveWords => ({
  goal,
  how: [
    { action, detail },
    { action: "Everybody races at once", detail: "on the same course. You can see each other, and nobody can touch you." },
    { action: "Your place", detail: "is at the top, with who is next ahead and behind and how many seconds away they are.", helpOnly: true },
    { action: "Gone for ten seconds", detail: "and your run goes on with its hands off. Come back and it’s yours again.", helpOnly: true },
  ],
  score: "Scored as the game always is, up to 200. Nobody scores more than a player who finished ahead of them.",
  seconds,
});
export const LIVE_WORDS: Readonly<Record<string, LiveWords>> = {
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
  "hoverlive@1": race("First over the line.", "Hold a side", "for its engine, both to climb. Skip off the glowing ledges and roll for speed.", 93),
  "downhilllive@1": race("First down the mountain.", "Drag to lean,", "flick down to push, hold down to tuck. Every gate missed costs two seconds.", 90),
  "vertigolive@1": race("First to the end of the road.", "Slide to steer,", "tap to hop, swipe in the air to spin.", 90),
  "swervelive@1": race("First through the course.", "Left thumb points the nose.", "Hold your right for the engine, lift it to drift.", 90),
  "slipstreamlive@1": race("First over the line after three laps.", "Hold low to sprint,", "swipe to change lane. Tuck in behind the computer’s riders to rest.", 75),
  "apexlive@1": race("First home after two laps.", "Go when the lights go out.", "Push up to drive, drag to steer.", 96),
  "moonlive@1": race("First to the summit.", "Tap to leap.", "Tap mid-air to flip higher.", 60),
  "orbitlive@1": race("First to the last planet.", "Hold to charge,", "let go to fly to the next planet.", 90),
};

/** `<id>@<rev>` of a round dealt live, or null. */
export function liveKeyOf(puzzle: PuzzleData | null | undefined): string | null {
  const stamp = liveFieldOf(puzzle) ?? crowdFieldOf(puzzle);
  return stamp && `${stamp.id}@${stamp.rev}`;
}
export const liveWordsOf = (puzzle: PuzzleData | null | undefined): LiveWords | null => LIVE_WORDS[liveKeyOf(puzzle) ?? ""] ?? null;

/** What each party game says before it starts (live/match/words.ts): a player has never seen it, and the TV is about to show them. */
import type { LiveWords } from "@/lib/live/match/words";
import { PARTY_GAMES, PARTY_TYPES, partyKey, type PartyType } from "./catalogue";

const HOW: Readonly<Record<PartyType, Pick<LiveWords, "how" | "score">>> = {
  offbalance: {
    how: [
      { action: "Run uphill.", detail: "The plate tips to wherever people stand." },
      { action: "Stomp", detail: "and you weigh three times as much for a moment." },
      { action: "Fall off", detail: "and you ride a one tonne block. Drop it where it hurts." },
      { action: "Two goes.", detail: "Mind the steel balls: they roll to the low side.", helpOnly: true },
    ],
    score: "A point a second, more for lasting longer than the others, and 10 for everyone you tip off.",
  },
  ringout: {
    how: [
      { action: "Hold, then let go", detail: "to shove. Hold longer and it’s harder." },
      { action: "You’re slow while you hold,", detail: "and everyone can see it coming." },
      { action: "Keep off the red.", detail: "Those plates fall next." },
      { action: "Off you go?", detail: "You’re back in four seconds, until only the middle is left. Then off is off.", helpOnly: true },
    ],
    score: "6 for everyone you push off, double for whoever wears the gold ring, more for staying on, and most for lasting longest at the end.",
  },
  storm: {
    how: [
      { action: "Get off the red.", detail: "The bolt lands where it glows." },
      { action: "Struck?", detail: "You go up on a cloud. Aim, and tap to strike." },
      { action: "Hit somebody", detail: "and the two of you swap places." },
      { action: "It ends with one last strike.", detail: "Get to the white circle.", helpOnly: true },
    ],
    score: "Up to 100 for time on the roof, 7 for everyone you hit, 3 for every amber stone, and 22 for surviving the last strike.",
  },
  jumpstart: {
    how: [
      { action: "Tap to jump", detail: "the red arm." },
      { action: "Hold to duck", detail: "under the amber one." },
      { action: "Three lamps each.", detail: "A hit costs one." },
      { action: "Out of lamps?", detail: "Clear six in a row and you are back in, until the last stretch.", helpOnly: true },
    ],
    score: "Up to 70 for the arms you clear, 20 for each lamp left, and up to 70 for lasting longest.",
  },
};
export const PARTY_WORDS: Readonly<Record<string, LiveWords>> = Object.fromEntries(
  PARTY_TYPES.map((type) => [partyKey(type), { goal: PARTY_GAMES[type].line, ...HOW[type], how: [{ action: "Look at the TV.", detail: "Your phone is the controller." }, ...HOW[type].how], seconds: PARTY_GAMES[type].seconds }]),
);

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
};
export const PARTY_WORDS: Readonly<Record<string, LiveWords>> = Object.fromEntries(
  PARTY_TYPES.map((type) => [partyKey(type), { goal: PARTY_GAMES[type].line, ...HOW[type], how: [{ action: "Look at the TV.", detail: "Your phone is the controller." }, ...HOW[type].how], seconds: PARTY_GAMES[type].seconds }]),
);

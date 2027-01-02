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
  joinstorm: {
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
  lastfloor: {
    how: [
      { action: "Keep moving.", detail: "Every stone sinks behind you." },
      { action: "Jump the gaps", detail: "and keep to the high ground." },
      { action: "Fell in?", detail: "You are the tide. Pull a stone from under somebody." },
      { action: "A red stone", detail: "drops next.", helpOnly: true },
    ],
    score: "Up to 80 for staying dry, up to 30 a go for your place, and 10 for everyone you pull in.",
  },
  hotpotato: {
    how: [
      { action: "You have it?", detail: "Aim, and throw it at somebody in the circle." },
      { action: "It glows white", detail: "when it may go at any moment." },
      { action: "Three lamps each.", detail: "If it goes off in the hands you threw it to, their lamp is yours." },
      { action: "Out of lamps?", detail: "You are back with one, until the last stretch.", helpOnly: true },
    ],
    score: "20 for each lamp left, up to 50 for lasting longest, 15 for every lamp you take, and 3 a throw.",
  },
  brink: {
    how: [
      { action: "Pull back", detail: "and let go. Everybody slides at once." },
      { action: "Tap once", detail: "to dig your heels in." },
      { action: "Closest to the edge", detail: "wins the slide. Over it counts for nothing." },
      { action: "Knocking somebody over", detail: "is allowed. The last slide is worth four.", helpOnly: true },
    ],
    score: "Up to 100 for your best slide, up to 80 for your places, and 5 for everyone you knock over the edge.",
  },
  goldgrab: {
    how: [
      { action: "Grab the gold.", detail: "A tall stack is slow." },
      { action: "Get out", detail: "before the doors shut, or lose the lot." },
      { action: "Barge somebody", detail: "and their stack is anybody’s." },
      { action: "Three raids.", detail: "In the last, every bar counts double.", helpOnly: true },
    ],
    score: "3 for every bar you carry out, 6 in the last raid, up to 20 a raid for your place, and 3 a barge.",
  },
  deadstill: {
    how: [
      { action: "Hold to run", detail: "for the diamond." },
      { action: "Let go to freeze.", detail: "If the light sees you move, back you go." },
      { action: "Reach it", detail: "and the searchlight is yours." },
      { action: "Behind?", detail: "You start nearer. In the last run the leader has the light, and the diamond is double.", helpOnly: true },
    ],
    score: "20 for the diamond, 40 in the last run, 6 for everyone you catch, 5 for stopping just in time, and up to 32 for the ground you cover.",
  },
  deflect: {
    how: [
      { action: "Slide your shield", detail: "and send the ball back." },
      { action: "Catch it in the middle", detail: "and it goes back burning." },
      { action: "Three lamps each.", detail: "Beat somebody with a burning ball and theirs is yours." },
      { action: "Sealed?", detail: "Two saves running and you are back, until the last stretch.", helpOnly: true },
    ],
    score: "20 for each lamp left, up to 50 for lasting longest, 2 a save, and 10 for each one you put past somebody.",
  },
  blastmaze: {
    how: [
      { action: "Walk, drop a bomb,", detail: "get round the corner." },
      { action: "Crates hide things:", detail: "a longer reach, a second bomb, a kick." },
      { action: "Five lamps each.", detail: "A blast costs one." },
      { action: "Out?", detail: "Toss bombs in from the wall. Catch somebody and you are back, until the walls come in.", helpOnly: true },
    ],
    score: "Up to 60 for lasting longest, 8 for each lamp left, 10 a hit, and 2 a crate.",
  },
  spitfire: {
    how: [
      { action: "Slide your thumb", detail: "to steer." },
      { action: "Get a rival in your beam", detail: "from behind." },
      { action: "Lift your thumb", detail: "to fire. Shot down, you are back in three seconds." },
      { action: "Nine or more?", detail: "Two to a plane: one flies, one fires, and you swap halfway.", helpOnly: true },
    ],
    score: "10 a hit, 20 if it is the leader. Up to 44 for keeping somebody in your beam, and up to 36 for staying up.",
  },
  goingup: {
    how: [
      { action: "Pick a lift.", detail: "Nobody sees which." },
      { action: "The emptiest", detail: "climbs highest." },
      { action: "The fullest", detail: "goes nowhere." },
      { action: "Express lifts", detail: "start at the fifth go: every climb is one floor more.", helpOnly: true },
    ],
    score: "10 a floor, up to 80 for your place, and 10 for each time your lift was the emptiest.",
  },
  bluff: {
    how: [
      { action: "Your dice", detail: "are on your phone. Nobody else sees them." },
      { action: "Say how many", detail: "of a number there are under every cup. A bolt counts as any number." },
      { action: "Raise it, or call the lie.", detail: "Whoever is right takes three chips." },
      { action: "Not in the call?", detail: "Back a side for a chip. The last hands pay double.", helpOnly: true },
    ],
    score: "10 a chip, up to 120, and up to 80 for your place.",
  },
  decoys: {
    how: [
      { action: "Which one is you?", detail: "Move your stick and see who turns." },
      { action: "Touch all five lamps", detail: "without being noticed. A lit one is no use until it goes dark." },
      { action: "Expose", detail: "whoever you’re facing if they walk like a person. Get it wrong and it’s you who is shown." },
      { action: "Found out?", detail: "You’re somebody else in the crowd, and you keep your lamps. Two races, the second for double.", helpOnly: true },
    ],
    score: "8 a lamp, 16 in the second race. 10 for everyone you find, up to 40. 10 for being first to all five, and 30 the second time.",
  },
};
export const PARTY_WORDS: Readonly<Record<string, LiveWords>> = Object.fromEntries(
  PARTY_TYPES.map((type) => [partyKey(type), { goal: PARTY_GAMES[type].line, ...HOW[type], how: [{ action: "Look at the TV.", detail: "Your phone is the controller." }, ...HOW[type].how], seconds: PARTY_GAMES[type].seconds }]),
);

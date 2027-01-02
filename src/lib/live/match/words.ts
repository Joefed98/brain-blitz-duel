/** What a live round says before it starts and in its help, by `<id>@<rev>`: the game against a person, not Practice's. */
import { PARTY_WORDS } from "@/lib/party/words";
import type { PuzzleData } from "@/lib/duel/types";
import { crowdFieldOf } from "../crowd/round";
import { liveFieldOf } from "../field/round";

export interface LiveWords {
  goal: string;
  /** `ranked`: the line as a ranked match has it, where that differs. */
  how: { action: string; detail: string; helpOnly?: boolean; normalOnly?: boolean; ranked?: string }[];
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
      { action: "After 60 seconds", detail: "whoever is ahead wins. Level is a draw, except in a last round that has to settle the room: then the next point wins.", ranked: "whoever is ahead wins. Level, and the next point wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "40 for each point. Whoever wins the match takes the higher score.",
    seconds: 60,
  },
  "puckrushlive@1": {
    goal: "First to five goals.",
    how: [
      { action: "Slide your stick", detail: "with your thumb and strike the puck into their goal. Guard your own." },
      { action: "A faster stick", detail: "sends a faster shot. Bounce it off the rails to get past them.", helpOnly: true },
      { action: "Your half is yours:", detail: "neither stick can cross the middle.", helpOnly: true },
      { action: "Keep the puck seven seconds", detail: "and it goes to the other player.", helpOnly: true },
      { action: "After 60 seconds", detail: "whoever is ahead wins. Level is a draw, except in a last round that has to settle the room: then the next goal wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "40 for each goal. Whoever wins the match takes the higher score.",
    seconds: 60,
  },
  "cueball@1": {
    goal: "Pot any four of yours, then the black.",
    how: [
      { action: "Strike first:", detail: "you both send a white up the table and back. Nearest the foot breaks." },
      { action: "Line up, pull back", detail: "and push through the white. Pot one of yours and you go again." },
      { action: "Twelve seconds", detail: "a shot, or the turn passes. The clock waits while the balls roll.", helpOnly: true },
      { action: "A foul", detail: "(their ball, the wrong ball first or none at all) gives the other player the white to put anywhere. So does potting the white.", helpOnly: true },
      { action: "The black", detail: "wins the match once four of yours are down. Too soon, or with a foul, and it loses.", helpOnly: true },
      { action: "After three minutes", detail: "whoever has more points wins. Level is a draw, except in a last round that has to settle the room: then the next lead wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "35 a ball, 30 for the black, and up to 30 for leaving yourself the next pot. A foul costs 10. Whoever wins the match takes the higher score.",
    seconds: 180,
  },
  "curlchamp@2": {
    goal: "Have the stones nearest the middle.",
    how: [
      { action: "Drag to aim", detail: "the ring where your stone should stop, then push the stone up to its mark and let go." },
      { action: "Hold the ice to sweep:", detail: "frost slows a stone, sweeping carries it on. The frost is the same for both of you." },
      { action: "First, one stone each:", detail: "the nearer one picks who throws first. Throwing last is the better end.", helpOnly: true },
      { action: "Two ends, three stones each,", detail: "thrown in turn. In the second end the order swaps.", helpOnly: true },
      { action: "Ten seconds a stone,", detail: "or it is lost.", helpOnly: true },
      { action: "After each end", detail: "you get a point for every stone nearer the middle than their best one.", helpOnly: true },
      { action: "Level after two ends:", detail: "one more stone each, and the nearer wins. Level twice is a draw, except in a last round that has to settle the room.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "40 for each point. Whoever wins the match takes the higher score.",
    seconds: 180,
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
  "hoverlive@1": race("First over the line.", "Hold a side", "for its engine, both to climb. Skip off the glowing ledges and roll for speed.", 93),
  "downhilllive@1": race("First down the mountain.", "Drag to lean,", "flick down to push, hold down to tuck. Every gate missed costs two seconds.", 90),
  "vertigolive@1": race("First to the end of the road.", "Slide to steer,", "tap to hop, swipe in the air to spin.", 90),
  "swervelive@2": race("First through the course.", "Left thumb points the nose.", "Hold your right for the engine, lift it to drift.", 90),
  "slipstreamlive@1": race("First over the line after three laps.", "Hold low to sprint,", "swipe to change lane. Tuck in behind the computer’s riders to rest.", 75),
  "apexlive@1": race("First home after two laps.", "Go when the lights go out.", "Push up to drive, drag to steer.", 96),
  "moonlive@1": race("First to the summit.", "Tap to leap.", "Tap mid-air to flip higher.", 60),
  "orbitlive@1": race("First to the last planet.", "Hold to charge,", "let go to fly to the next planet.", 90),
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
  "commonlive@1": {
    goal: "First to 20 points, or the most in 60 seconds.",
    how: [
      { action: "Each small card", detail: "shares one picture with the big one. Tap it there and the card is yours: a point." },
      { action: "The gold card", detail: "ends every ground and is worth 2." },
      { action: "A wrong tap", detail: "costs a point and locks you out for a second." },
      { action: "Just too late", detail: "costs nothing: they had the card before you.", helpOnly: true },
      { action: "Both at the same moment", detail: "is a dead heat, and counts for both of you.", helpOnly: true },
      { action: "Level at the end", detail: "is a draw, except in a last round that has to settle the room: then the next card wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "20 points is 200. Fewer are a share of it.",
    seconds: 60,
  },
  "triolive@1": {
    goal: "First to 10 points, or the most in 90 seconds.",
    how: [
      { action: "Tap three tiles", detail: "that are all the same or all different in each way. First to claim them has them." },
      { action: "All different in every way", detail: "is worth 2. Any other trio is a point." },
      { action: "A wrong claim", detail: "costs a point and locks you out for a second and a half." },
      { action: "There are always two trios", detail: "or more on the table.", helpOnly: true },
      { action: "Just too late", detail: "costs nothing: they had the tiles before you.", helpOnly: true },
      { action: "Level at the end", detail: "is a draw, except in a last round that has to settle the room: then the next trio wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "10 points is 200. Fewer are a share of it.",
    seconds: 90,
  },
  "thieflive@1": {
    goal: "First to 24 points, or the most in 90 seconds.",
    how: [
      { action: "Tap letters, then Enter,", detail: "to make a word of three or more. It is yours, and so are its points." },
      { action: "Tap any word to steal it:", detail: "use all its letters and one more, mixed up. CAT and R make CART, CART and E make TRACE." },
      { action: "Your own words", detail: "can be made longer the same way, and so can be taken from you." },
      { action: "Longer is worth more:", detail: "3 letters 1, 4 letters 2, 5 letters 4, 6 letters 6, 7 letters 9. A word of seven is safe." },
      { action: "On Hard and Expert", detail: "a word has four letters or more.", helpOnly: true },
      { action: "A word that doesn’t count", detail: "locks Enter for a second and a half. No word can be made twice.", helpOnly: true },
      { action: "Level at the end", detail: "is a draw, except in a last round that has to settle the room: then the first to be ahead wins.", helpOnly: true },
      { action: "Gone for ten seconds", detail: "and the match goes to the other player.", helpOnly: true },
    ],
    score: "24 points is 200. Fewer are a share of it.",
    seconds: 90,
  },
  "commonparty@1": {
    goal: "The whole room at one table. Be quick, and have the most points after eight deals.",
    how: [
      { action: "Each small card", detail: "shares one picture with the big one. Tap it there and the card is yours." },
      { action: "One card each", detail: "in every deal. There are never enough for everybody." },
      { action: "First is 3, second 2,", detail: "everybody after them 1. The last three deals count double, double and triple." },
      { action: "A wrong tap", detail: "costs 2 points and three seconds. A second one, and that deal is over for you." },
      { action: "Just too late", detail: "costs nothing: somebody had the card before you.", helpOnly: true },
      { action: "Two at the same moment", detail: "is a dead heat, and counts for both.", helpOnly: true },
      { action: "If your line drops", detail: "you keep your points, and you’re in again when it is back.", helpOnly: true },
    ],
    score: "Half for your points, 20 or more being all of it, and half for how much of the room you beat.",
    seconds: 100,
  },
  "trioparty@1": {
    goal: "The whole room at one table. Be quick, and have the most points after five tables.",
    how: [
      { action: "Tap three tiles", detail: "that are all the same or all different in each way." },
      { action: "One trio each", detail: "on every table, and no trio twice. The tiles stay." },
      { action: "First is 3, second 2,", detail: "everybody after them 1. The last two tables count double and triple." },
      { action: "A wrong claim", detail: "costs a point and three seconds. A second one, and that table is over for you." },
      { action: "Somebody had it already:", detail: "that costs nothing. Faces on the tiles show which trios have gone.", helpOnly: true },
      { action: "Two at the same moment", detail: "is a dead heat, and counts for both.", helpOnly: true },
      { action: "If your line drops", detail: "you keep your points, and you’re in again when it is back.", helpOnly: true },
    ],
    score: "Half for your points, 12 or more being all of it, and half for how much of the room you beat.",
    seconds: 110,
  },
  ...PARTY_WORDS,
};

/** `<id>@<rev>` of a round dealt live, or null. */
export function liveKeyOf(puzzle: PuzzleData | null | undefined): string | null {
  const stamp = liveFieldOf(puzzle) ?? crowdFieldOf(puzzle);
  return stamp && `${stamp.id}@${stamp.rev}`;
}
export function liveWordsOf(puzzle: PuzzleData | null | undefined, ranked = false): LiveWords | null {
  const words = LIVE_WORDS[liveKeyOf(puzzle) ?? ""] ?? null;
  return words && ranked ? { ...words, how: words.how.map((line) => (line.ranked ? { ...line, detail: line.ranked } : line)) } : words;
}

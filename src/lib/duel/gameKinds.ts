/**
 * Game kinds (26 Dec 2026; docs/roster-moves-dec26.md has the table for Joe to correct): what a game asks of the player,
 * finer than its category and across categories. One rule reads it: new rounds never deal two games of the same kind back
 * to back. Every dealt game has exactly one kind (roster-moves-check). Nothing here touches a game's rules, stamps or score.
 */
import { dealPinned } from "./dealEra";
import type { PuzzleType } from "./types";

export const GAME_KINDS = {
  findWords: { label: "Find words in a grid", games: ["wordhunt", "wordsearch"] },
  makeWords: { label: "Make words from loose letters", games: ["letterwheel", "wordsmith", "wordthief"] },
  crossword: { label: "Fit words into a crossword", games: ["swapword", "tilegrid"] },
  guessWords: { label: "Guess hidden words", games: ["strikeout"] },
  makeTotal: { label: "Make an exact total", games: ["balance", "target", "tendrop"] },
  numberGrid: { label: "Fill a number grid", games: ["kakuro", "numpyramid", "sudoku"] },
  estimate: { label: "Estimate", games: ["numline"] },
  tapInOrder: { label: "Tap things in order", games: ["chain", "numhunt"] },
  quickTap: { label: "Tap only the right one, fast", games: ["snap", "whack"] },
  spot: { label: "Spot the match or difference", games: ["commonground", "spotdiff", "trio"] },
  pairs: { label: "Clear matching pairs", games: ["mahjong", "pairmatch"] },
  follow: { label: "Follow with your eyes", games: ["cups"] },
  juggle: { label: "Keep several things going", games: ["landing", "reactor"] },
  instructions: { label: "Work out the order of steps", games: ["bomb"] },
  guideBall: { label: "Guide a ball through a course", games: ["maze", "tilt", "vertigo"] },
  crackCode: { label: "Crack a code", games: ["codebreaker", "safe"] },
  placeByRule: { label: "Place pieces by rule", games: ["lightup", "queens", "tents"] },
  markSquares: { label: "Mark squares from number clues", games: ["minesweeper", "nonogram"] },
  divideGrid: { label: "Divide a grid into areas", games: ["fillomino", "shikaku"] },
  drawLines: { label: "Draw lines on a grid", games: ["bridges", "fences", "flow", "roundtrip", "trail"] },
  spreadColour: { label: "Spread a colour", games: ["flood"] },
  sort: { label: "Sort by pouring", games: ["tubes"] },
  setAndRun: { label: "Set it up, then let it run", games: ["balltrack", "inkbridge", "laser"] },
  slide: { label: "Slide things in few moves", games: ["gravity", "iceslide", "push", "unblock"] },
  turn: { label: "Turn pieces into line", games: ["circuit", "pipes", "rings"] },
  build: { label: "Fit or build a shape", games: ["blockparty", "blueprint"] },
  untangle: { label: "Untangle lines", games: ["untangle"] },
  patience: { label: "Patience", games: ["freecell", "tripeaks"] },
  cardHands: { label: "Build card hands", games: ["fivehands", "rummy"] },
  aim: {
    label: "Aim and shoot",
    games: ["bastion", "bintoss", "bubble", "bullseye", "checkout", "clayshoot", "freekick", "puckrush"],
  },
  lineUp: { label: "Line up a shot and judge its power", games: ["curling", "minigolf", "pool"] },
  race: { label: "Race to the line", games: ["downhill", "racing", "slipstream", "sprint"] },
  timing: { label: "Time the tap or swing", games: ["beat", "chargebank", "homerun", "skyline"] },
  batAndBall: { label: "Keep a ball in play", games: ["breaker", "pinball", "rally"] },
  moveAndShoot: { label: "Move and shoot", games: ["burst", "swerve", "wavefront"] },
  dodge: { label: "Pick a safe way past danger", games: ["cross", "nightshift", "storm"] },
  leap: { label: "Fly or leap through a course", games: ["flip", "hover", "orbit", "ricochet", "swing"] },
  land: { label: "Pilot a gentle landing", games: ["touchdown"] },
  loop: { label: "Loop round with your trail", games: ["divide", "snake"] },
  dig: { label: "Dig and carry home", games: ["goldrush"] },
  clearBlocks: { label: "Clear blocks in lines", games: ["blockfall", "matchup"] },
  defend: { label: "Build defences", games: ["outpost"] },
} as const satisfies Record<string, { label: string; games: readonly PuzzleType[] }>;

export type GameKind = keyof typeof GAME_KINDS;

const KIND_OF = new Map<PuzzleType, GameKind>(
  (Object.keys(GAME_KINDS) as GameKind[]).flatMap((kind) =>
    GAME_KINDS[kind].games.map((type): [PuzzleType, GameKind] => [type, kind]),
  ),
);

/** A game's kind; null for a game that isn't dealt. */
export function gameKindOf(type: PuzzleType): GameKind | null {
  return KIND_OF.get(type) ?? null;
}

/** True when these two games are of the same kind (a game with no kind matches nothing). */
export function sameKind(a: PuzzleType | undefined, b: PuzzleType | undefined): boolean {
  const kind = a === undefined ? null : gameKindOf(a);
  return kind !== null && b !== undefined && kind === gameKindOf(b);
}

/** How many times a round is the same kind of game as the one before it. */
export function kindRepeats(order: readonly PuzzleType[]): number {
  return order.filter((type, i) => sameKind(order[i - 1], type)).length;
}

/**
 * `options` without the games of the last round's kind. When that leaves none, `wider` (the games the last room played
 * too) without them: the kind rule comes before not repeating the last room. When that leaves none either, `options`.
 */
export function apartFrom(
  last: PuzzleType | undefined,
  options: readonly PuzzleType[],
  wider: readonly PuzzleType[],
): readonly PuzzleType[] {
  const apart = options.filter((type) => !sameKind(last, type));
  if (apart.length) return apart;
  const more = wider.filter((type) => !sameKind(last, type));
  return more.length ? more : options;
}

/** Draws tried before settling for the one with the fewest repeats (only when the games can't be kept apart). */
const APART_TRIES = 400;

/**
 * The kind rule over any seeded draw. The draw on the room's own seed stands when no two neighbours share a kind. Otherwise it is drawn again on seeds made from the room's, now steering clear of the last
 * game's kind (`apart`), until one is clean. The same seed always gives the same answer. In the era before the rule, the
 * first draw always stands.
 */
export function dealApart(seed: number, draw: (seed: number, apart: boolean) => PuzzleType[]): PuzzleType[] {
  let best = draw(seed, false);
  let repeats = dealPinned("preRosterMoves") ? 0 : kindRepeats(best);
  for (let k = 1; repeats > 0 && k <= APART_TRIES; k++) {
    const order = draw((seed ^ Math.imul(k, 0x9e37_79b1)) >>> 0, true);
    const n = kindRepeats(order);
    // Never a shorter deal: a room keeps its rounds.
    if (order.length >= best.length && n < repeats) [best, repeats] = [order, n];
  }
  return best;
}

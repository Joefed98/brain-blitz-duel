/**
 * The perfect moments' names (stage 12, PR 1; docs/stage12-game-identity/games.md): one a game, the words a player sees
 * when they play a game perfectly. An existing label is kept as the name (`kept: true`, written here as the game already
 * shows it, in sentence case); a game with none takes the approved draft. Every player-facing moment word lives here;
 * the family PRs (F1–F6) read it, never type a name of their own.
 */

export interface MomentWord {
  /** The name, in sentence case (a game may draw it in capitals). */
  name: string;
  /** True when the game already shows this label today. */
  kept: boolean;
}

export const PERFECT_MOMENTS = {
  wordsmith: { name: "Every tile", kept: false },
  tilegrid: { name: "Locked in", kept: false },
  wordslide: { name: "On par", kept: false },
  wordhunt: { name: "Long trace", kept: false },
  wordsearch: { name: "Sharp eye", kept: false },
  letterwheel: { name: "Full wheel", kept: false },
  strikeout: { name: "Clean strike", kept: false },
  swapword: { name: "Fewest swaps", kept: false },
  wordthief: { name: "Longest word", kept: false },
  balance: { name: "Dead level", kept: false },
  target: { name: "Exact", kept: false },
  numpyramid: { name: "Capstone", kept: false },
  checkout: { name: "Exact change", kept: false },
  numline: { name: "On the nose", kept: false },
  kakuro: { name: "No pencil", kept: false },
  reaction: { name: "Lightning", kept: false },
  snap: { name: "Every snap", kept: false },
  trio: { name: "Full house", kept: false },
  numhunt: { name: "Clean climb", kept: false },
  chain: { name: "Unbroken", kept: false },
  truecolours: { name: "Twenty in a row", kept: false },
  whack: { name: "Diamond", kept: true },
  tendrop: { name: "Clean ten", kept: false },
  clayshoot: { name: "Double", kept: false },
  sprint: { name: "Photo finish", kept: true },
  spotdiff: { name: "Spotted", kept: false },
  maze: { name: "On par", kept: false },
  bomb: { name: "Clean cut", kept: false },
  pairmatch: { name: "Gold pair", kept: true },
  cups: { name: "Never lost it", kept: false },
  landing: { name: "Clear skies", kept: false },
  unblock: { name: "On par", kept: false },
  blockparty: { name: "Perfect fit", kept: false },
  pipes: { name: "Full flow", kept: false },
  flow: { name: "Every cell", kept: false },
  iceslide: { name: "On par", kept: false },
  push: { name: "On par", kept: false },
  laser: { name: "Every target", kept: false },
  gravity: { name: "Home clean", kept: false },
  rings: { name: "Lined up", kept: true },
  sudoku: { name: "No pencil", kept: false },
  tower: { name: "Fewest moves", kept: false },
  tubes: { name: "Pure", kept: false },
  safe: { name: "First try", kept: false },
  nonogram: { name: "Clean picture", kept: false },
  flood: { name: "Under par", kept: false },
  minesweeper: { name: "No mines hit", kept: false },
  tents: { name: "Clean camp", kept: false },
  shikaku: { name: "Clean cut", kept: false },
  lightup: { name: "All lit", kept: false },
  trail: { name: "No undo", kept: false },
  fences: { name: "Closed loop", kept: false },
  balltrack: { name: "All home", kept: false },
  fillomino: { name: "Every region", kept: false },
  bridges: { name: "All linked", kept: false },
  queens: { name: "Crowned", kept: false },
  commonground: { name: "Twin sight", kept: false },
  roundtrip: { name: "Shortest loop", kept: false },
  hover: { name: "Dead centre", kept: true },
  breaker: { name: "Fireball", kept: true },
  pinball: { name: "J-O-U-L-Z", kept: true },
  blockfall: { name: "Four lines", kept: false },
  storm: { name: "Untouched", kept: true },
  chargebank: { name: "Clutch", kept: true },
  circuit: { name: "Still live", kept: false },
  rally: { name: "Spin return", kept: false },
  beat: { name: "Perfect", kept: true },
  snake: { name: "Warp", kept: false },
  cross: { name: "No-stop crossing", kept: false },
  wavefront: { name: "Sector clear", kept: true },
  burst: { name: "Chain reaction", kept: false },
  skyline: { name: "Perfect in the wind", kept: true },
  ricochet: { name: "Flow", kept: true },
  bastion: { name: "Wall held", kept: true },
  flip: { name: "Perfect", kept: true },
  orbit: { name: "Perfect orbit", kept: true },
  nightshift: { name: "Clean sweep", kept: false },
  swing: { name: "Over the lava", kept: true },
  matchup: { name: "Par smashed", kept: true },
  bubble: { name: "Reef cleared", kept: true },
  inkbridge: { name: "Trick shot", kept: true },
  tilt: { name: "Clean maze", kept: false },
  mahjong: { name: "Cleared", kept: true },
  freecell: { name: "All home", kept: true },
  tripeaks: { name: "Long run", kept: false },
  fivehands: { name: "Straight flush", kept: true },
  rummy: { name: "Rummy!", kept: false },
  freekick: { name: "Top bins", kept: true },
  homerun: { name: "Grand slam", kept: true },
  racing: { name: "Clean lap", kept: false },
  minigolf: { name: "Hole in one", kept: false },
  pool: { name: "Clearance", kept: false },
  curling: { name: "On the button", kept: false },
  downhill: { name: "Perfect push", kept: false },
  slipstream: { name: "Perfect swoop", kept: false },
  puckrush: { name: "Beat the read", kept: false },
} as const satisfies Record<string, MomentWord>;

export type MomentGame = keyof typeof PERFECT_MOMENTS;

/** A game's perfect-moment name, or null for a game with none (retired games). */
export function perfectMomentName(type: string): string | null {
  return (PERFECT_MOMENTS as Record<string, MomentWord | undefined>)[type]?.name ?? null;
}

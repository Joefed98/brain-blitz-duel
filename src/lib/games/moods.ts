import type { PuzzleType } from "@/lib/duel/types";

/**
 * The Games page's mood shelves (stage 10 PR 10.3, Joe 4 Dec 2026; docs/stage10-tab-pages/README.md): every active
 * game grouped by how you feel like playing, in place of one shelf per family. Each active game is in exactly one
 * mood and no retired game is in any (games-moods-check), so **a new game needs a line here**, in the mood its family
 * belongs to. The first games of each mood lead its shelf (the plan's picks); the rest follow in the catalogue's order.
 * Presentation only: rooms, the Daily, rated play and scoring never read it.
 */
export interface Mood {
  id: string;
  /** The shelf's title. */
  title: string;
  /** One line under the title: what is in it. */
  line: string;
  games: readonly PuzzleType[];
}

export const MOODS: readonly Mood[] = [
  {
    id: "warmup",
    title: "Two-minute warm-up",
    line: "Quick and sharp: Speed and Attention",
    games: ["numhunt", "whack", "tendrop", "spotdiff", "chain", "clayshoot", "maze", "bomb", "pairmatch", "commonground", "cups", "snap", "sprint", "truecolours", "landing", "fragile"],
  },
  {
    id: "think",
    title: "Think it through",
    line: "Logic at your own pace",
    games: ["sudoku", "nonogram", "tents", "lightup", "tower", "tubes", "safe", "flood", "minesweeper", "shikaku", "trail", "fences", "fillomino", "bridges", "queens", "balltrack", "roundtrip", "codebreaker", "onematch"],
  },
  {
    id: "numbers",
    title: "Numbers on your mind",
    line: "Number puzzles",
    games: ["kakuro", "target", "balance", "numpyramid", "checkout", "numline", "blowfirst"],
  },
  {
    id: "shapes",
    title: "Shapes and spaces",
    line: "Pattern puzzles",
    games: ["unblock", "laser", "flow", "blockparty", "pipes", "iceslide", "push", "gravity", "trio", "rings", "blueprint", "untangle", "tightfit"],
  },
  {
    id: "words",
    title: "Wordplay",
    line: "Every word game",
    games: ["wordsmith", "tilegrid", "wordhunt", "wordsearch", "letterwheel", "strikeout", "swapword", "wordthief"],
  },
  {
    id: "reflex",
    title: "Pure reflex",
    line: "Retro, Action and Joulz",
    games: [
      "breaker",
      "skyline",
      "snake",
      "orbit",
      "swing",
      "beat",
      "wavefront",
      "flip",
      "hover",
      "rally",
      "burst",
      "cross",
      "pinball",
      "blockfall",
      // "touchdown", retired 31 Dec 2026
      "pastlives",
      "sender",
      // "swallow", retired 31 Dec 2026
      "flail",
      "ricochet",
      "bastion",
      "nightshift",
      "storm",
      "chargebank",
      "vertigo",
      "goldrush",
      "divide",
      // "reactor", retired 31 Dec 2026
      "swerve",
      // "stampede", retired 31 Dec 2026
      // "onebolt", retired 31 Dec 2026
    ],
  },
  {
    id: "steady",
    title: "Slow and steady",
    line: "Cards, tiles, Strategy and Joulz",
    games: ["freecell", "matchup", "mahjong", "tilt", "tripeaks", "fivehands", "hitme", "bubble", "inkbridge", "circuit", "outpost"], // retired 31 Dec 2026: rummy (after fivehands), bringdown
  },
  {
    id: "gamenight",
    title: "Game night",
    line: "Sports",
    games: ["pool", "racing", "minigolf", "curling", "downhill", "slipstream", "puckrush", "bullseye"], // retired 31 Dec 2026: freekick, homerun (after slipstream), bintoss, alleyroll
  },
];

/** The mood a game is in, or null (a game in no mood: none of the active ones). */
export function moodOf(type: PuzzleType): Mood | null {
  return MOODS.find((mood) => mood.games.includes(type)) ?? null;
}

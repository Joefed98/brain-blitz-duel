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
    games: ["reaction", "numhunt", "symscan", "whack", "tendrop", "spotdiff", "chain", "clayshoot", "countup", "maze", "bomb", "pairmatch"],
  },
  {
    id: "think",
    title: "Think it through",
    line: "Logic at your own pace",
    games: ["sudoku", "nonogram", "tents", "lightup", "tower", "tubes", "safe", "flood", "minesweeper", "shikaku", "trail", "fences", "fillomino", "bridges"],
  },
  {
    id: "numbers",
    title: "Numbers on your mind",
    line: "Number puzzles",
    games: ["kakuro", "target", "balance", "equation", "numpyramid", "measure", "checkout", "numline"],
  },
  {
    id: "shapes",
    title: "Shapes and spaces",
    line: "Pattern puzzles",
    games: ["unblock", "laser", "flow", "blockparty", "pipes", "iceslide", "push", "gravity"],
  },
  {
    id: "words",
    title: "Wordplay",
    line: "Every word game",
    games: ["wordsmith", "codeword", "tilegrid", "wordslide", "wordhunt", "wordsearch", "letterwheel", "strikeout", "swapword"],
  },
  {
    id: "reflex",
    title: "Pure reflex",
    line: "Retro and Action",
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
      "ricochet",
      "bastion",
    ],
  },
  {
    id: "steady",
    title: "Slow and steady",
    line: "Cards, tiles and Strategy",
    games: ["freecell", "matchup", "mahjong", "tilt", "tripeaks", "fivehands", "pyramid", "bubble", "inkbridge", "balltrack"],
  },
  {
    id: "gamenight",
    title: "Game night",
    line: "Sports",
    games: ["pool", "racing", "homerun", "minigolf", "curling", "freekick"],
  },
];

/** The mood a game is in, or null (a game in no mood: none of the active ones). */
export function moodOf(type: PuzzleType): Mood | null {
  return MOODS.find((mood) => mood.games.includes(type)) ?? null;
}

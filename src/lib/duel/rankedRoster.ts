/**
 * The Ranked roster (Joe, 1 Jan 2027; docs/rated/roster-jan1.md): the games Ranked deals, and the only list of them.
 *
 * To add a game: put its id on its category's line (ids and names: gameNames.ts). Everything follows from here: the deal, the
 * recorded runs offered as opponents, "The ranked game" on the Games page, and the Proven and Master stars. A game must also be
 * dealt (not in RETIRED_TYPES or PRACTICE_ONLY_TYPES); RANKED_OUT_TYPES (catalogue.ts) still takes one out without touching this list.
 * Ask `isRanked` (catalogue.ts), never this list: a match already dealt keeps its games whatever changes here.
 */
import type { PuzzleType } from "./types";

export const RANKED_ROSTER: readonly PuzzleType[] = [
  // Puzzles: 24. The 25th place is held for Word Thief ("wordthief", Word), which joins once it is rebuilt.
  ...(["letterwheel", "strikeout", "swapword"] as const), // Word: Roundabout, Strikeout, Swapword
  ...(["target", "balance", "numline"] as const), // Number: Exact, Counterweight, Ballpark
  ...(["numhunt", "whack"] as const), // Speed: Ascend, Bonk
  ...(["maze", "pairmatch", "commonground"] as const), // Attention: Labyrinth, Matchmaker, Common Ground
  ...(["pipes", "blockparty", "trio", "unblock"] as const), // Pattern: Pipeline, Tessellate, Trio, Gridlock
  // Logic: Crowns, One Match, Shikaku, Colour Flood, Safe Cracker, Box Six, Mosaic, Minefield, Regions
  ...(["queens", "onematch", "shikaku", "flood", "safe", "sudoku", "nonogram", "minesweeper", "fillomino"] as const),
  // Arcade: 25
  ...(["hover", "breaker", "rally", "blockfall", "pinball", "snake", "wavefront"] as const), // Retro: Hover, Breaker, Rally, Blockzone, Pinball, Meteor, Wavefront
  ...(["pool", "curling", "downhill", "slipstream", "puckrush", "racing"] as const), // Sports: Cue Ball, Curl Champ, Downhill, Slipstream, Puck Rush, Apex
  ...(["freecell", "tripeaks"] as const), // Cards & Board: Free Cell, Summit
  ...(["swing", "ricochet", "orbit", "vertigo", "swerve", "storm", "divide"] as const), // Action and Joulz: Grappler, Moon Climb, Orbit, Vertigo, Swerve, The Storm, The Divide
  ...(["matchup", "bubble", "circuit"] as const), // Strategy: Gemstone, Coral Pop, Circuit Duel
];

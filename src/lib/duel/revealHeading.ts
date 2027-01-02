/**
 * The answer reveal's heading above a puzzle's board (15 Nov 2026, Joe: it said "The solution" even over the player's
 * own answer). The heading now says what the board actually draws: "Your answer", "The solution", or both when one board
 * carries both, "Answer and solution" (the solution with the player's misses marked, or the player's board with the shortest route beside it).
 * Each game's Reveal is unchanged; this is the one place that knows what each draws (audited 15 Nov 2026, game by game).
 * Display only: no answer, score or solution is read beyond what the reveal already shows.
 */
import { isJumbledGradient } from "./jumbled";
import type { PuzzleData } from "./types";

export const HEADING_YOURS = "Your answer";
export const HEADING_SOLUTION = "The solution";
// Short enough to stay whole beside the score on a 375 px phone ("Your answer and the solution" was cut off).
export const HEADING_BOTH = "Answer and solution";

export type RevealShows = "yours" | "solution" | "both";

/** The Solution / Yours switch's state, when the reveal has one (SolutionSwitch). */
export interface SwitchState {
  /** The switch found both columns and is showing one of them. */
  found: boolean;
  view: "solution" | "yours";
}

/** Games whose board is only ever the player's own (their run, their board, their stops). */
const YOURS = new Set([
  "chain",
  "clayshoot",
  "flood",
  "minesweeper",
  "sudoku",
  "numhunt",
  "reaction",
  "tubes",
  "stopwatch",
  "sprint",
  "tendrop",
  "snap",
  "blowfirst",
  "trio",
  "tower",
  "whack",
  "stroop",
  // Landing Lights (Dec 2026): the run's own traffic map.
  "landing",
  // Fragile (27 Dec 2026): the run's own count.
  "fragile",
  // One Match and Tight Fit (Dec 2026): the run's own boards, and its own walls.
  "onematch",
  "tightfit",
  "swerve",
  "dual",
  "steady",
  "rooftop",
  "hotfloor",
  // Common Ground (Dec 2026): the last pair the player reached, with their run's count above it.
  "commonground",
  // Three Cups (Dec 2026): the player's own picks, round by round.
  "cups",
  // Joulz (18 Dec 2026): the reveal is the player's own run.
  "storm",
  // Joulz (18 Dec 2026): the reveal is the player's own run.
  "chargebank",
  // Joulz (18 Dec 2026): the reveal is the player's own run.
  "circuit",
  // Joulz (19 Dec 2026): the reveal is the player's own run.
  "divide",
  // One Bolt and Hit Me (27 Dec 2026): the reveal is the player's own run.
  "onebolt",
  "hitme",
  // All-Rounder (2 Jan 2027): the reveal is the player's own meeting.
  "allrounder",
]);

/** Games whose board is only ever the solution (whatever the player did). */
const SOLUTION = new Set(["iceslide", "lightsout", "pairmatch"]);

/** Games that draw both on one board (or one above the other): the player's answer with the solution marked in. */
const BOTH = new Set([
  "balance",
  "checkout",
  "codeword",
  "dig",
  "gravity",
  "kakuro",
  // Codebreaker (Dec 2026): the player's own rows over the code.
  "codebreaker",
  // Blueprint (Dec 2026): the par stack under the player's shadows.
  "blueprint",
  // Untangle (Dec 2026): the par drags over the player's own beads.
  "untangle",
  "letterwheel",
  "maze",
  "measure",
  "numline",
  "safe",
  "spotdiff",
  "strikeout",
  "swapword",
  "wordthief",
  "wordhunt",
  "wordsearch",
  "wordslide",
  "wordsmith",
  "equation",
  "target",
  "countup",
  "symscan",
  // The Attention overhaul's step track: the right action beside the player's on every row.
  "bomb",
  // The Number overhaul (15 Nov 2026): Integer Pyramid's reveal draws its own Yours / Solution switch (RevealParts.tsx).
  "numpyramid",
]);

/** What the reveal's board draws for this round. */
export function revealShows(puzzle: PuzzleData, correct: boolean | null, switchState: SwitchState | null): RevealShows {
  const type = puzzle.type;
  // A switch that found its two columns shows exactly one of them.
  if (switchState?.found) return switchState.view === "yours" ? "yours" : "solution";
  if (YOURS.has(type)) return "yours";
  if (SOLUTION.has(type)) return "solution";
  if (BOTH.has(type)) return "both";
  switch (type) {
    // Heave: the player's own board when solved, else the minimum solution playing back.
    case "push":
      return correct ? "yours" : "solution";
    // Gridlock without its switch: unsolved plays the shortest solution back; solved with no solution, their board.
    case "unblock":
      return correct ? "yours" : "solution";
    // Turntable (retired): solved, the player's rings; unsolved, the solution with their result beside it.
    case "rings":
      return correct ? "yours" : "both";
    // Gradient: the player's own board; the classic sliding tiles drew the solved frame.
    case "tiles":
      return isJumbledGradient(puzzle) ? "yours" : "solution";
    // Interlock without its switch (no stored solution): only the player's grid.
    case "tilegrid":
      return "yours";
    // The Logic overhaul's seven (logic2Reveal.tsx): solved, the player's own board; otherwise it opens on the
    // player's answer marked against the solution (wrong ones ringed, missed ones ghosted), with its own switch.
    case "tents":
    case "shikaku":
    case "lightup":
    case "trail":
    case "fences":
    case "fillomino":
    case "bridges":
    // Crowns (Dec 2026): solved, the player's board; otherwise their crowns marked against the solution.
    case "queens":
      return correct ? "yours" : "both";
    // Round Trip (Dec 2026): the player's loop drawn over the best loop on one map.
    case "roundtrip":
    // True Colours (Dec 2026): each card with your grab and the right grab beside it.
    case "truecolours":
      return "both";
    default:
      // A switch game whose columns weren't found yet, or a game not audited: say both rather than claim one side.
      return "both";
  }
}

/**
 * A game's own Solution / Yours views on the template's control (useRevealViews, G4) as the switch's state, so the
 * heading follows the view shown (A2, 27 Nov 2026); any other view (a tray, a board, a picture) leaves it to the game.
 */
export function gameViewsHeading(view: string | null | undefined): SwitchState | null {
  return view === "solution" || view === "yours" ? { found: true, view } : null;
}

export function revealHeading(puzzle: PuzzleData, correct: boolean | null, switchState: SwitchState | null): string {
  const shows = revealShows(puzzle, correct, switchState);
  return shows === "yours" ? HEADING_YOURS : shows === "solution" ? HEADING_SOLUTION : HEADING_BOTH;
}

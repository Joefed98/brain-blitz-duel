/**
 * Word Thief's screens (asked for by Joe, 25 Dec 2026) for theme-check and no-wrap-check: the game's page with a level
 * picked, and its answer reveal in a room after a played round, at every size. The reveal reads the server's stored
 * extra (the bank, the grow, the words the letters also held), so the run is played by the dealer's own proof and
 * graded by the server's grader here. Drawn after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { encodeThiefLog, type WordThiefPuzzleData } from "../../src/lib/duel/wordThief";
import { thiefOracle } from "../../src/lib/duel/wordThief.server";
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

/** The room fixture's own deal (theme-screens.ts deals `puzzleType` on this seed), played and graded. */
function playedRoom() {
  const puzzle = withSeededRandom(41, () => generatePuzzle("wordthief", { bankSeed: 41 })) as WordThiefPuzzleData;
  const graded = gradeAnswer(puzzle, encodeThiefLog(thiefOracle(puzzle)), 1_000);
  if (!graded.isCorrect || !graded.extra) throw new Error("word-thief screens: the fixture's run no longer reaches the goal");
  const base = room("in_progress", "reveal", { puzzleType: "wordthief", answer: graded.answer })();
  return {
    ...base,
    results: base.results.map((r) =>
      r.player_slot === 1 ? { ...r, is_correct: graded.isCorrect, score: graded.score, ms_remaining: graded.storedMs, extra: graded.extra } : r,
    ),
  } as ReturnType<ReturnType<typeof room>>;
}

const pickExpert = async (page: Page) => {
  await page.locator('[data-level-option="expert"]').first().click();
  await page.locator("[data-game-page-level-about]").first().waitFor({ timeout: 15_000 });
};

export default function wordThiefScreens(): ThemeScreen[] {
  return [
    { name: "word thief: game page, Expert", mode: "practice", plain: true, search: { page: "wordthief" }, sizes: ALL_SIZES, waitMs: 900, go: pickExpert },
    { name: "word thief: answer reveal, played round", mode: "room", plain: true, room: playedRoom, sizes: ALL_SIZES },
  ];
}

import { Suspense } from "react";

import { NoClockReveal } from "@/components/practice/practiceRound";
import { FitText } from "@/components/app/FitText";
import { LoadingLine } from "@/design/components";
import type { NoClockResult } from "@/lib/duel/noClock";
import { NoClockAnswerContext } from "@/lib/duel/noClockAnswer";
import { revealPaletteStyle } from "@/lib/duel/revealPalette";
import type { PuzzleData } from "@/lib/duel/types";

/** The two games that draw the answer on their own board (killerSudoku.tsx, UnblockPuzzle.tsx): today's deals of both do. */
export function answersOnBoard(puzzle: PuzzleData): boolean {
  return (puzzle.type === "sudoku" && Array.isArray(puzzle.cages)) || puzzle.type === "unblock";
}

/** What the foot says under the answer, as signed for the three drawn; the others say "The answer". */
export function answerLine(puzzle: PuzzleData): string {
  if (puzzle.type === "sudoku") return "The answer, in grey";
  if (puzzle.type === "unblock") {
    const cars = puzzle.gates?.length ?? 1;
    return cars === 2 ? "The answer: both cars at their gates" : cars > 2 ? `The answer: all ${cars} cars at their gates` : "The answer: the gold car out";
  }
  if (puzzle.type === "wordsmith") return `The answer: every word that uses ${puzzle.letters[4] ?? ""}`;
  return "The answer";
}

/** The answer over the play area: Nucleus's words as signed, any other game's own answer board. */
export function NoClockAnswer({ result }: { result: NoClockResult }) {
  const { puzzle } = result;
  if (puzzle.type === "wordsmith") {
    const words = puzzle.words ?? [];
    return (
      <div data-no-clock-answer="words" data-scrollable="" className="nc-words">
        <h2 className="nc-words-title">
          {words.length} {words.length === 1 ? "word" : "words"}
        </h2>
        <ul className="nc-words-list">
          {words.map(({ word }) => (
            <li key={word}>
              <FitText>{word}</FitText>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div data-no-clock-answer="board" data-reveal-screen="" data-scrollable="" className="nc-answer" style={revealPaletteStyle(puzzle.type)}>
      <Suspense fallback={<LoadingLine label="Getting the answer" size={24} />}>
        <NoClockAnswerContext.Provider value={puzzle}>
          <NoClockReveal puzzle={puzzle} myAnswer={result.answer} myCorrect={result.solved} myExtra={result.extraJson ? (JSON.parse(result.extraJson) as Record<string, unknown>) : null} />
        </NoClockAnswerContext.Provider>
      </Suspense>
    </div>
  );
}

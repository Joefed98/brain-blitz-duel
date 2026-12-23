import { useGoalProgress, useGoalText } from "@/components/duel/GameFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import "@/polish-logic/counters.css";

/**
 * A live count ("Filled 3/36") in the mockup's form, "3 / 36 filled"; each " | " part on its own terms ("Par 14" stays).
 * Exported for the check that reads it.
 */
export function counterProgress(text: string): string {
  return text
    .split(" | ")
    .map((part) => {
      const m = /^(.+?) (\d+)\/(\d+)$/.exec(part.trim());
      return m ? `${m[2]} / ${m[3]} ${m[1]!.toLowerCase()}` : part.trim();
    })
    .join(" · ");
}

/** A finish word ("Roads open", "Time · Loop still open") rather than a live count: it stands where the goal stood. */
const isFinishWord = (text: string) => !/\d/.test(text) || text.includes("·");

/**
 * Hybrid A's goal line (Dec 2026, the signed header mockup): the game's goal stays on the left and the live count stands on
 * the right as the line's progress ("3 / 36 filled"), which the puzzle frame's slot carries where the board leaves it room.
 * A finish word replaces the goal, as before. Bare demos keep their local summaries.
 */
export function useLogicCounter(text: string): boolean {
  const finish = isFinishWord(text);
  useGoalText(finish ? text : null);
  useGoalProgress(finish ? null : { done: 0, total: 0, text: counterProgress(text) });
  return useInFrame();
}

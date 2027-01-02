/**
 * The point on this round's own course a place line needs (rules.ts): Hover's last slalom barrier (hoverRev 17: its run in), Apex's second lap. Each
 * game's sim is loaded only for its own round, which the phone is playing anyway. Read only.
 */
import type { PuzzleData } from "@/lib/duel/types";

export async function courseMark(puzzle: PuzzleData): Promise<number | null> {
  if (puzzle.type === "racing") {
    const { RACING_LAP, RACING_LAPS } = await import("@/lib/arcade/racing");
    return RACING_LAP * (RACING_LAPS - 1);
  }
  if (puzzle.type === "hover" && (puzzle.hoverRev ?? 0) >= 17) {
    // The run in, the course's last section.
    const { hoverSkimCourseOf } = await import("@/lib/arcade/hoverSkim");
    const last = hoverSkimCourseOf(puzzle.seed, puzzle.level ?? "normal", puzzle.hoverRev).parts.at(-1);
    return last ? last.x0 * 256 : null;
  }
  if (puzzle.type === "hover" && (puzzle.hoverRev ?? 0) >= 16) {
    const { hoverRaceCourse, HR_SHIP_X, HR_SPRINT_GATES } = await import("@/lib/arcade/hoverRace");
    const { items } = hoverRaceCourse(puzzle.seed, (puzzle.level ?? "normal") as Parameters<typeof hoverRaceCourse>[1]);
    const last = items[items.length - HR_SPRINT_GATES - 1];
    return last ? last.x + last.w - HR_SHIP_X : null;
  }
  return null;
}

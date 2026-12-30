/**
 * The point on this round's own course a place line needs (rules.ts): Hover's last slalom barrier, Apex's second lap. Each
 * game's sim is loaded only for its own round, which the phone is playing anyway. Read only.
 */
import type { PuzzleData } from "@/lib/duel/types";

export async function courseMark(puzzle: PuzzleData): Promise<number | null> {
  if (puzzle.type === "racing") {
    const { RACING_LAP, RACING_LAPS } = await import("@/lib/arcade/racing");
    return RACING_LAP * (RACING_LAPS - 1);
  }
  if (puzzle.type === "hover" && (puzzle.hoverRev ?? 0) >= 16) {
    const { hoverRaceCourse, HR_SHIP_X, HR_SPRINT_GATES } = await import("@/lib/arcade/hoverRace");
    const course = puzzle.hoverRev === 17 ? (await import("@/lib/arcade/hoverPitch")).hoverPitchCourse : hoverRaceCourse;
    const { items } = course(puzzle.seed, (puzzle.level ?? "normal") as Parameters<typeof hoverRaceCourse>[1]);
    const last = items[items.length - HR_SPRINT_GATES - 1];
    return last ? last.x + last.w - HR_SHIP_X : null;
  }
  return null;
}

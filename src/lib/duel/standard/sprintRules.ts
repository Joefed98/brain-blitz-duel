/**
 * Hundred Metres' scoring numbers (Dec 2026, sprintRev 1, on the puzzle scoring standard: 150 + speed + bonus, at most
 * 200). Every figure a starting point: each number is one named constant here (the speed line's two times are the
 * level's, stored in the race), read by the server's grade (sprint.server.ts), the help text and the checks. Pure, shared.
 */
import { scoreList } from "../scoreList";
import { SPRINT_STRIDE_LEVELS } from "../sprintLevels";

/** Speed points on a finish, from the race time (the stored race's `speedFullMs` → all, `speedZeroMs` → none). */
export const SPRINT_SPEED_MAX = 30;
/** Clean hurdles: up to this many points, an equal share for each hurdle cleared. */
export const SPRINT_HURDLES_MAX = 10;
/** No stumbles: this many points, less SPRINT_CLEAN_PER_SLIP for each stumble or mistimed dip (sprintRev 1: mistimed jump). */
export const SPRINT_CLEAN_MAX = 10;
export const SPRINT_CLEAN_PER_SLIP = 3;
/** Short of the line: up to this many points by the distance run (sprintRev 1: run in rhythm). */
export const SPRINT_UNFINISHED_MAX = 130;

/** The speed points for a race time in ms. */
export function sprintSpeedPoints(raceMs: number, fullMs: number, zeroMs: number): number {
  if (!Number.isFinite(raceMs) || !(zeroMs > fullMs)) return 0;
  const share = (zeroMs - raceMs) / (zeroMs - fullMs);
  return SPRINT_SPEED_MAX * Math.max(0, Math.min(1, share));
}

/** Revision 3. Spend the first ten points over 1.5 s, then spread the
 * remaining twenty to the level's zero. The two lines join exactly. */
export function strideSpeedPoints(raceMs: number, fullMs: number, zeroMs: number): number {
  if (!Number.isFinite(raceMs) || !(zeroMs > fullMs + 1500)) return 0;
  const late = raceMs - fullMs;
  if (late <= 0) return SPRINT_SPEED_MAX;
  if (late <= 1500) return SPRINT_SPEED_MAX - late / 150;
  return Math.max(0, ((SPRINT_SPEED_MAX - 10) * (zeroMs - raceMs)) / (zeroMs - fullMs - 1500));
}

/** The bonus on a finish: the hurdles cleared share, plus the clean-run points. */
export function sprintBonusPoints(cleared: number, hurdles: number, slips: number): number {
  const hurdlePoints =
    hurdles > 0
      ? (SPRINT_HURDLES_MAX * Math.max(0, Math.min(hurdles, cleared))) / hurdles
      : SPRINT_HURDLES_MAX;
  return hurdlePoints + Math.max(0, SPRINT_CLEAN_MAX - SPRINT_CLEAN_PER_SLIP * Math.max(0, slips));
}

/** The unfinished credit (before rounding) for the distance run (sprintRev 1: replaySprint's rhythmMm), mm of 100 m. */
export function sprintUnfinishedCredit(mm: number): number {
  return Math.max(0, Math.min(SPRINT_UNFINISHED_MAX, (SPRINT_UNFINISHED_MAX * mm) / 100_000));
}

/** The help's SCORE lines, in plain words from the numbers above. */
export function sprintScoreLines(speedFullMs = SPRINT_STRIDE_LEVELS.normal.speedFullMs): string[] {
  return [
    "Finish: cross the line for 150.",
    `Speed: up to ${SPRINT_SPEED_MAX}, full for a time of ${speedFullMs / 1000} s or quicker.`,
    `Clean hurdles: up to ${SPRINT_HURDLES_MAX}, a share for each hurdle cleared.`,
    `No stumbles: ${SPRINT_CLEAN_MAX}, ${SPRINT_CLEAN_PER_SLIP} off for each stumble or mistimed dip.`,
    `Short of the line: up to ${SPRINT_UNFINISHED_MAX} for the distance you ran.`,
  ];
}

/**
 * The "?" help's SCORE list (scoreList: one line a part, then "Total 200."). The speed line names Normal's times unless
 * a level's are given; the level lines say each level's own.
 */
export function sprintHelp(
  speedFullMs = SPRINT_STRIDE_LEVELS.normal.speedFullMs,
  speedZeroMs = SPRINT_STRIDE_LEVELS.normal.speedZeroMs,
): string {
  return scoreList(
    [
      { label: "Finish", how: "cross the line", fixed: 150 },
      {
        label: "Speed",
        how: `on Normal, full by ${speedFullMs / 1000} s, then 10 off over 1.5 s and the rest by ${speedZeroMs / 1000} s`,
        max: SPRINT_SPEED_MAX,
      },
      { label: "Clean hurdles", how: "a share for each hurdle cleared", max: SPRINT_HURDLES_MAX },
      {
        label: "No stumbles",
        how: `${SPRINT_CLEAN_PER_SLIP} less for each stumble or mistimed dip`,
        max: SPRINT_CLEAN_MAX,
      },
      { label: "Not finished", how: "the distance you ran", max: SPRINT_UNFINISHED_MAX },
    ],
    { total: 200 },
  );
}

/** The round intro's SCORE line (at most 90 characters, no scoring terms). */
export const SPRINT_INTRO =
  "Cross the line for 150. Add speed, clean jumps and a steady beat for up to 200.";

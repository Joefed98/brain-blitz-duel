/**
 * Hundred Metres' scoring numbers (Dec 2026, sprintRev 1, on the puzzle scoring standard: 150 + speed + bonus, at most
 * 200). Every figure a starting point: each number is one named constant here (the speed line's two times are the
 * level's, stored in the race), read by the server's grade (sprint.server.ts), the help text and the checks. Pure, shared.
 */

/** Speed points on a finish, from the race time (the stored race's `speedFullMs` → all, `speedZeroMs` → none). */
export const SPRINT_SPEED_MAX = 30;
/** Clean hurdles: up to this many points, an equal share for each hurdle cleared. */
export const SPRINT_HURDLES_MAX = 10;
/** No stumbles: this many points, less SPRINT_CLEAN_PER_SLIP for each stumble or mistimed jump. */
export const SPRINT_CLEAN_MAX = 10;
export const SPRINT_CLEAN_PER_SLIP = 3;
/** Short of the line: up to this many points by the distance run in rhythm. */
export const SPRINT_UNFINISHED_MAX = 130;

/** The speed points for a race time in ms. */
export function sprintSpeedPoints(raceMs: number, fullMs: number, zeroMs: number): number {
  if (!Number.isFinite(raceMs) || !(zeroMs > fullMs)) return 0;
  const share = (zeroMs - raceMs) / (zeroMs - fullMs);
  return SPRINT_SPEED_MAX * Math.max(0, Math.min(1, share));
}

/** The bonus on a finish: the hurdles cleared share, plus the clean-run points. */
export function sprintBonusPoints(cleared: number, hurdles: number, slips: number): number {
  const hurdlePoints = hurdles > 0 ? (SPRINT_HURDLES_MAX * Math.max(0, Math.min(hurdles, cleared))) / hurdles : SPRINT_HURDLES_MAX;
  return hurdlePoints + Math.max(0, SPRINT_CLEAN_MAX - SPRINT_CLEAN_PER_SLIP * Math.max(0, slips));
}

/** The unfinished credit (before rounding) for the distance covered in rhythm (replaySprint's rhythmMm), mm of 100 m. */
export function sprintUnfinishedCredit(rhythmMm: number): number {
  return Math.max(0, Math.min(SPRINT_UNFINISHED_MAX, (SPRINT_UNFINISHED_MAX * rhythmMm) / 100_000));
}

/** The help's SCORE lines, in plain words from the numbers above. */
export function sprintScoreLines(speedFullMs = 11_500): string[] {
  return [
    "Finish: cross the line for 150.",
    `Speed: up to ${SPRINT_SPEED_MAX}, full for a time of ${(speedFullMs / 1000).toFixed(1)} s or quicker.`,
    `Clean hurdles: up to ${SPRINT_HURDLES_MAX}, a share for each hurdle cleared.`,
    `No stumbles: ${SPRINT_CLEAN_MAX}, ${SPRINT_CLEAN_PER_SLIP} off for each stumble or mistimed jump.`,
    `Short of the line: up to ${SPRINT_UNFINISHED_MAX} for the distance you ran in rhythm.`,
  ];
}

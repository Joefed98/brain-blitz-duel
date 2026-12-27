/**
 * Who Blows First's scoring numbers (blowRev 1, on the puzzle scoring standard: 150 for the finish + one bonus, at most 200).
 * The bonus is Nerve: how late each bomb was cut, less something for every wrong tap and blast. There are no speed points:
 * every run lasts about as long, and waiting is the skill. Trial values, one named constant each, read by the server's grade,
 * the help and the checks. Pure, shared.
 */
import { BLOW_NERVE_TOP, BLOW_SHIELDS } from "../blowFirst";
import { scoreList } from "../scoreList";
import { fullOnlyWhenEarned } from "../speedGameplay";

export const BLOW_NERVE_MAX = 50;
/** What each wrong tap or blast takes off Nerve. */
export const BLOW_SLIP = 5;
export const BLOW_UNFINISHED_MAX = 130;

/** Nerve: a straight line on what the cuts paid, all of it only when every bomb went on its last beat, less every slip. */
export function blowNervePoints(nerve: number, bombs: number, slips: number): number {
  if (bombs <= 0) return 0;
  return Math.max(0, fullOnlyWhenEarned((BLOW_NERVE_MAX * nerve) / (bombs * BLOW_NERVE_TOP), BLOW_NERVE_MAX) - BLOW_SLIP * slips);
}

/** Short of a finish: the bombs made safe, less one for each wrong tap. */
export function blowUnfinishedCredit(safe: number, wrong: number, bombs: number): number {
  return bombs > 0 ? (BLOW_UNFINISHED_MAX * Math.max(0, safe - wrong)) / bombs : 0;
}

export function blowScoreHelp(total: number): string {
  return scoreList(
    [
      { label: "Finish", how: `clear the rack with a lamp still lit; each wrong cut or blast puts out one of the ${BLOW_SHIELDS}`, fixed: 150 },
      { label: "Nerve", how: `the later you cut, the more it pays, all of it with every bomb cut on its last beat; ${BLOW_SLIP} less for each lamp out`, max: BLOW_NERVE_MAX },
      { label: "Not finished", how: "the bombs you made safe, less one for each wrong tap", max: BLOW_UNFINISHED_MAX },
    ],
    { total },
  );
}

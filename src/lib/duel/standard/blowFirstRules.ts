/**
 * Who Blows First's scoring numbers (blowRev 1, on the puzzle scoring standard: 150 for the finish + one bonus, at most 200).
 * The bonus is Nerve: how late each bomb was cut (30 of it) and the calls named right (20), less something for every lamp out. There are no speed points:
 * every run lasts about as long, and waiting is the skill. Trial values, one named constant each, read by the server's grade,
 * the help and the checks. Pure, shared.
 */
import { BLOW_NERVE_TOP, BLOW_SHIELDS } from "../blowFirst";
import { scoreList } from "../scoreList";
import { fullOnlyWhenEarned } from "../speedGameplay";

export const BLOW_NERVE_MAX = 50;
/** Of Nerve: the calls. The rest is for late cuts. */
export const BLOW_CALLS_MAX = 20;
export const BLOW_CUTS_MAX = BLOW_NERVE_MAX - BLOW_CALLS_MAX;
/** What each lamp out (a wrong tap, a blast, a call missed or named wrong) takes off Nerve. */
export const BLOW_SLIP = 5;
export const BLOW_UNFINISHED_MAX = 130;

/** Nerve: straight lines on what the cuts paid and on the calls named right, each full only when every one was, less every slip. */
export function blowNervePoints(nerve: number, bombs: number, called: number, calls: number, slips: number): number {
  if (bombs <= 0) return 0;
  const cuts = fullOnlyWhenEarned((BLOW_CUTS_MAX * nerve) / (bombs * BLOW_NERVE_TOP), BLOW_CUTS_MAX);
  const named = fullOnlyWhenEarned(calls > 0 ? (BLOW_CALLS_MAX * called) / calls : BLOW_CALLS_MAX, BLOW_CALLS_MAX);
  return Math.max(0, cuts + named - BLOW_SLIP * slips);
}

/** Short of a finish: the bombs made safe, less two for each wrong tap and each call missed or named wrong (so mashing earns little). */
export function blowUnfinishedCredit(safe: number, wrong: number, bombs: number): number {
  return bombs > 0 ? (BLOW_UNFINISHED_MAX * Math.max(0, safe - 2 * wrong)) / bombs : 0;
}

export function blowScoreHelp(total: number): string {
  return scoreList(
    [
      { label: "Finish", how: `clear the rack with a lamp still lit; a wrong cut, a blast or a lost call puts out one of the ${BLOW_SHIELDS}`, fixed: 150 },
      { label: "Nerve", how: `${BLOW_CUTS_MAX} for late cuts, all of it with every bomb cut on its last beat, and ${BLOW_CALLS_MAX} for calls you name right; ${BLOW_SLIP} less for each lamp out`, max: BLOW_NERVE_MAX },
      { label: "Not finished", how: "the bombs you made safe, less two for each wrong tap or lost call", max: BLOW_UNFINISHED_MAX },
    ],
    { total },
  );
}

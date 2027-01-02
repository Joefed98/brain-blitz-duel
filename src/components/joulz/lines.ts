/**
 * The five Joulz boxes' signed result lines, said only from what the server stored (src/lib/roundEnd/storedRun.ts). Null
 * keeps the reveal's own line: that is where the stored result does not hold the signed line's fact (what struck you in
 * The Storm; whether Circuit Duel's last spark went to the break or off the board).
 */
import { DIVIDE_BEACONS, DIVIDE_LIVES, DIVIDE_REV_CAGE } from "@/lib/arcade/divide";
import { puzzleLevel } from "@/lib/levels/levels";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { WIN_SCORE } from "@/lib/roundEnd/types";

const figure = (run: StoredRun, key: string): number => (typeof run.extra[key] === "number" ? (run.extra[key] as number) : NaN);

export const stormBoxLine = (run: StoredRun): string | null =>
  run.extra["outlasted"] === true && figure(run, "hits") === 0 ? `${figure(run, "endedSeconds")} seconds without a hit.` : null;

export function chargebankBoxLine(run: StoredRun): string | null {
  const banked = figure(run, "banked");
  if (!Number.isFinite(banked)) return null;
  const said = banked.toLocaleString("en-GB");
  // bankRev 4 (1 Jan 2027): the catch is what makes a run; a late bank is only a bank.
  if (figure(run, "bankRev") >= 4 && run.score >= WIN_SCORE) return figure(run, "catches") > 0 ? `The catch took you to ${said}.` : `${said} banked at the buzzer.`;
  if (run.score >= WIN_SCORE) return figure(run, "clutches") > 0 ? `Clutch took you to ${said}.` : `${said} banked at the buzzer.`;
  return figure(run, "wipes") > 0 || figure(run, "lostEnd") > 0 ? `Surge hit. ${said} stayed safe.` : `${said} banked at the buzzer.`;
}

/** circuitRev 1 and 2 dealt four sparks on Easy and three elsewhere, circuitRev 3 three on every level (circuitLevels.ts). */
export function circuitBoxLine(run: StoredRun): string | null {
  if (run.extra["dead"] !== false) return null;
  const loops = figure(run, "loops");
  if (figure(run, "circuitRev") >= 3) {
    if (loops > 0) return `${loops} ${loops === 1 ? "loop" : "loops"} closed. Best loop ${figure(run, "bestLoop")}.`;
    return figure(run, "burns") === 0 ? "All three sparks intact." : `${figure(run, "fresh")} fresh tiles at the buzzer.`;
  }
  return figure(run, "burns") === 0 ? `All ${puzzleLevel(run.puzzle) === "easy" ? "four" : "three"} sparks intact.` : `${figure(run, "fresh")} fresh tiles at the buzzer.`;
}

export function divideBoxLine(run: StoredRun): string | null {
  const pct = figure(run, "pct");
  if (!Number.isFinite(pct)) return null;
  // divideRev 3 ends the moment three quarters is yours: that is its win.
  if (figure(run, "divideRev") >= DIVIDE_REV_CAGE) {
    const cages = figure(run, "cages");
    if (run.extra["won"] === true) return cages > 0 ? `${pct}% claimed. ${cages} spark${cages === 1 ? "" : "s"} caged.` : `${pct}% claimed.`;
    return figure(run, "cuts") >= DIVIDE_LIVES ? `Out of lives. You held ${pct}%.` : `${pct}% held at the buzzer.`;
  }
  if (run.score >= WIN_SCORE) return figure(run, "beacons") >= DIVIDE_BEACONS ? `${pct}% claimed. All beacons held.` : `${pct}% claimed.`;
  return figure(run, "cuts") >= DIVIDE_LIVES ? `Wire cut. You kept ${pct}%.` : `${pct}% held at the buzzer.`;
}

export function reactorBoxLine(run: StoredRun): string | null {
  // Heat at the top is the reactor's only meltdown.
  if (run.extra["meltdown"] === true) return "Heat hit 100%. Core shut down.";
  if (run.extra["finished"] !== true) return null;
  const power = run.parts.find((p) => p.name === "Electricity generated");
  return power && power.value === power.max ? "Full output through peak demand." : "Full minute. Output fell short.";
}

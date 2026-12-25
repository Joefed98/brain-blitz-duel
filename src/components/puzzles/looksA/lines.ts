/**
 * The six Logic A boxes' signed result lines ("3 home in 1 change", "7 moves, right on par"), built only from what the server
 * stored (src/lib/roundEnd/storedRun.ts). Where the stored facts do not say what the signed line says, null: the reveal's own
 * line stands ("7 of 9 islands done").
 */
import type { StoredRun } from "@/lib/roundEnd/storedRun";

const num = (run: StoredRun, key: string): number | null => {
  const v = run.extra[key];
  return typeof v === "number" ? v : null;
};
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Only one item of the solution is missing and none is wrong: the one "short" the stored facts can say without a sum shown. */
const oneShort = (run: StoredRun): boolean => {
  const right = num(run, "right");
  return right !== null && right + 1 === num(run, "total") && num(run, "wrong") === 0;
};

export function ballTrackLine(run: StoredRun): string | null {
  const home = num(run, "home");
  const changes = num(run, "changes");
  if (num(run, "btl") !== 1 || home === null || changes === null || !num(run, "goes")) return null;
  if (run.correct) return changes ? `${home} home in ${count(changes, "change", "changes")}` : `${home} home, no change`;
  return `${home} home, ${changes ? count(changes, "change", "changes") : "no change"}`;
}

export const bridgesLine = (run: StoredRun): string | null => (run.correct ? "All islands linked" : oneShort(run) ? "One bridge short" : null);

export function codebreakerLine(run: StoredRun): string | null {
  const tries = num(run, "tries");
  if (!run.correct) return tries === null ? null : tries ? `Code still locked after ${count(tries, "try", "tries")}` : "Code still locked";
  const on = num(run, "crackedOn");
  const target = num(run, "par");
  if (on === null || target === null) return null;
  return `${count(on, "try", "tries")}, ${on === target ? "right on target" : `target ${target}`}`;
}

export function fencesLine(run: StoredRun): string | null {
  const total = num(run, "total");
  if (run.correct) return total === null ? null : `${total} edges in one loop`;
  return oneShort(run) ? "One edge still open" : null;
}

export const fillominoLine = (run: StoredRun): string | null => (run.correct ? "Every region complete" : oneShort(run) ? "One square left blank" : null);

export function floodLine(run: StoredRun): string | null {
  const moves = num(run, "moves");
  const par = num(run, "par");
  if (!run.correct || moves === null || par === null) return null;
  return `${count(moves, "move", "moves")}, ${moves === par ? "right on par" : `par ${par}`}`;
}

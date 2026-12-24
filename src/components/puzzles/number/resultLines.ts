/**
 * The Number games' own result lines for their performance boxes, in the signed pictures' words. Each is written from what the
 * server stored and nothing else (src/lib/roundEnd/storedRun.ts checks every figure); null keeps the answer reveal's line,
 * and so does every older deal, which stored other facts.
 */
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import type { TargetNumberPuzzleData } from "@/lib/duel/types";
import { targetRoundsOf } from "@/lib/duel/targetRounds";

type Line = (run: StoredRun) => string | null;

const whole = (value: unknown): number | null => (typeof value === "number" && Number.isInteger(value) ? value : null);

/** "Both beams level in 5 hangs"; "Beam B still tips" when one beam of the pair in play is left. */
export const balanceLine: Line = ({ correct, extra }) => {
  const level = extra["scales"];
  if (!Array.isArray(level)) return null;
  if (correct) {
    const hangs = whole(extra["hangsUsed"]);
    if (hangs === null) return null;
    return `${level.length === 2 ? "Both beams" : `All ${level.length} beams`} level in ${hangs} hangs`;
  }
  const groups = whole(extra["groups"]);
  const secured = whole(extra["groupsSecured"]);
  if (!groups || secured === null) return null;
  const size = level.length / groups;
  const pair = level.slice(secured * size, (secured + 1) * size);
  const open = pair.flatMap((ok, i) => (ok ? [] : [i]));
  return open.length === 1 ? `Beam ${"ABCD"[open[0]!]} still tips` : null;
};

/** "5 targets in 7 darts". What was left on the board is not stored, so a loss keeps the reveal's "4 of 5 checkouts". */
export const checkoutLine: Line = ({ correct, extra }) => {
  const targets = whole(extra["targets"]);
  const darts = whole(extra["darts"]);
  return correct && targets !== null && darts !== null ? `${targets} targets in ${darts} darts` : null;
};

/** The runs are not counted in what is stored, so the signed "All 14 runs complete" goes without its figure. */
export const kakuroLine: Line = ({ correct }) => (correct ? "All runs complete" : null);

/** Every number placed: how many were inside the full-credit band. An unfinished ruler keeps "Placed 14 of 15 numbers". */
export const ballparkLine: Line = ({ correct, extra }) => {
  const placed = whole(extra["placed"]);
  const inside = whole(extra["withinFull"]);
  if (!correct || !placed || inside === null) return null;
  return inside === placed ? `All ${placed} inside the band` : `${inside} of ${placed} inside the band`;
};

/** "175 in 2 steps"; "150 was 25 short" when the number showing is the closest one made. */
export const exactLine: Line = ({ correct, extra, puzzle }) => {
  const rounds = targetRoundsOf(puzzle as TargetNumberPuzzleData);
  const value = whole(extra["value"]);
  if (value === null) return null;
  if (correct) {
    const steps = Array.isArray(extra["steps"]) ? whole(extra["steps"][0]) : null;
    return rounds.length === 1 && steps !== null ? `${value} in ${steps} step${steps === 1 ? "" : "s"}` : null;
  }
  const away = whole(extra["bestDistance"]);
  const target = rounds[Math.min(whole(extra["targetsDone"]) ?? 0, rounds.length - 1)]?.target;
  if (!away || target === undefined || Math.abs(value - target) !== away) return null;
  return `${value} was ${away} ${value < target ? "short" : "over"}`;
};

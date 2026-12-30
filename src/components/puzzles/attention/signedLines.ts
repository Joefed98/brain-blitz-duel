/**
 * The Attention games' result lines in the performance box, in the signed pictures' words (Dec 2026). Each is built only
 * from what the server stored (`StoredRun`): a line whose fact is not stored returns null and the reveal's own line stands.
 */
import { CUPS_REV_HEATS } from "@/lib/duel/attentionPlay/cupsHeats";
import { pairsOf } from "@/lib/duel/attentionLevels";
import type { StoredRun } from "@/lib/roundEnd/storedRun";

const count = (run: StoredRun, key: string): number | null => {
  const value = run.extra[key];
  return typeof value === "number" ? value : null;
};
const some = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Double Take: "All 8 differences found", "7 of 8 differences found". All found with too many misses keeps the reveal's line. */
export function spotLine(run: StoredRun): string | null {
  const found = count(run, "found");
  const all = count(run, "differences");
  if (found === null || all === null) return null;
  if (run.correct) return `All ${all} differences found`;
  return found < all ? `${found} of ${all} differences found` : null;
}

/** Matchmaker: "All 8 pairs matched", "7 of 8 pairs matched". */
export function pairLine(run: StoredRun): string | null {
  const pairs = count(run, "pairs");
  if (pairs === null || run.puzzle.type !== "pairmatch") return null;
  return run.correct ? `All ${pairs} pairs matched` : `${pairs} of ${pairsOf(run.puzzle)} pairs matched`;
}

/** Common Ground: "24 pairs found", "23 pairs, 1 wrong tap". */
export function groundLine(run: StoredRun): string | null {
  const pairs = count(run, "pairs");
  const wrong = count(run, "wrong");
  if (pairs === null || wrong === null) return null;
  return run.correct || wrong === 0 ? `${some(pairs, "pair")} found` : `${some(pairs, "pair")}, ${some(wrong, "wrong tap")}`;
}

/** Three Cups: "7 of 8 heats right" ("11 of 12 shuffles right" on the older stamps). */
export function cupsLine(run: StoredRun): string | null {
  const correct = count(run, "correct");
  const rounds = count(run, "rounds");
  return correct === null || rounds === null ? null : `${correct} of ${rounds} ${(count(run, "cupsRev") ?? 0) >= CUPS_REV_HEATS ? "heats" : "shuffles"} right`;
}

/**
 * Landing Lights: the field's own count, stored as `pts` (a low-fuel landing counts 2 there, so the line says so): "18
 * aircraft landed", "34 landed, low fuel counts 2". "All" when every arrival came down. Planes still up are not stored.
 */
export function landingLine(run: StoredRun): string | null {
  const pts = count(run, "pts");
  const landed = count(run, "landed");
  if (pts === null || landed === null || run.puzzle.type !== "landing") return null;
  if (pts !== landed) return `${pts} landed, low fuel counts ${run.puzzle.fuelUnits ?? 2}`;
  return `${run.correct && landed === run.puzzle.arrivals.length ? "All " : ""}${pts} aircraft landed`;
}

/** Labyrinth: "Flag reached in 58 steps". How far a lost run stood from the flag is not stored. */
export function mazeLine(run: StoredRun): string | null {
  const steps = count(run, "steps");
  return run.correct && steps !== null ? `Flag reached in ${some(steps, "step")}` : null;
}

/** Bomb Defusal: "Defused with 14.3 seconds left", to the tenth as stored. The wire a lost run missed is not stored. */
export function bombLine(run: StoredRun): string | null {
  return run.correct && run.msRemaining > 0 ? `Defused with ${(run.msRemaining / 1000).toFixed(1)} seconds left` : null;
}

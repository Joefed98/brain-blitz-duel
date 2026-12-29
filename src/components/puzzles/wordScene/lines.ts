/**
 * The signed result lines of the performance boxes, from the server's stored figures only (roundEnd/storedRun.ts). Null, so
 * the reveal's own line stands, wherever the signed words need a figure that is not stored: Strikeout's "9 strikes left"
 * (the strikes spent are stored), Swapword's "7 of 10 letters restored" and Slider's "3 slides short".
 */
import type { StoredRun } from "@/lib/roundEnd/storedRun";

const stored = (run: StoredRun, key: string): number | null => {
  const value = run.extra[key];
  return typeof value === "number" ? value : null;
};
const of = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** "5 words in 8 moves · On par". */
export function sliderLine(run: StoredRun): string | null {
  const [rows, moves, par] = [stored(run, "rows"), stored(run, "moves"), stored(run, "par")];
  if (!run.correct || rows === null || moves === null || par === null) return null;
  const against = moves === par ? "On par" : moves < par ? "Under par" : `Par ${par}`;
  return `${of(rows, "word")} in ${of(moves, "move")} · ${against}`;
}

/** "6 words in 8 swaps". */
export function swapwordLine(run: StoredRun): string | null {
  const [words, swaps] = [stored(run, "words"), stored(run, "swaps")];
  return run.correct && words !== null && swaps !== null ? `${of(words, "word")} in ${of(swaps, "swap")}` : null;
}

/** "15 tiles · Both crosses", and on a loss "10 tiles · 1 of 2 crosses". */
export function interlockLine(run: StoredRun): string | null {
  const [placed, held, all] = [stored(run, "placed"), stored(run, "crossings"), stored(run, "crossingsOf")];
  if (placed === null || held === null || !all) return null;
  const crossings = held === all && all === 2 ? "Both crosses" : `${held} of ${all} ${all === 1 ? "cross" : "crosses"}`;
  return `${of(placed, "tile")} · ${crossings}`;
}

/** "27 of 36 tiles lit", on a loss too: the signed loss line counts the banked words, which the server stores as a list only. */
export function forageLine(run: StoredRun): string | null {
  const [lit, tiles] = [stored(run, "lit"), stored(run, "tiles")];
  return lit === null || tiles === null ? null : `${lit} of ${of(tiles, "tile")} lit`;
}

/**
 * The Speed boxes' parts in the signed pictures' words (Tenfall, Snap, Hundred Metres, True Colours; December 2026). A part
 * keeps its stored figure; only its name is the picture's. While the score climbs the parts fill one after another, each up
 * to its stored figure, as the pictures show; until its turn a part is blank. Display only: nothing is worked out here.
 */
import type { BoxPart, PerformanceBox } from "@/components/roundEnd/performanceBox";
import type { RoundOutcome } from "@/lib/roundEnd/types";

/**
 * What a game says of its own run in the box: the picture's result line, and counts that are no part of the score (false
 * taps). Read from the run's replay by the game's `outcome`, which hands it over on the outcome itself.
 */
export interface RunSays {
  line: string;
  counts?: readonly { name: string; text: string }[];
  /** Another name for a stored part, where an older stamp pays it for something else. */
  names?: Readonly<Record<string, string>>;
}
export type SpeedOutcome = RoundOutcome & { says?: RunSays };

/** The run's own words, only when the stored score agrees on how it ended (`finishPart` is stored on a finish alone). */
export function runSays(box: PerformanceBox, finishPart = "Finish"): RunSays | null {
  if (box.score.pending || !box.parts.some((p) => p.value !== null)) return null;
  const finished = box.parts.some((p) => p.name === finishPart && p.value !== null && p.value >= 150);
  return finished === (box.outcome.result === "win") ? ((box.outcome as SpeedOutcome).says ?? null) : null;
}

export interface BoxRow {
  key: string;
  /** Empty until the part's turn. */
  name: string;
  text: string;
  /** A stored fact in words, not a figure. */
  fact: boolean;
}

/** What a game says of a part: its stored name, and the picture's name for it. */
export type PartWords = readonly (readonly [stored: string, shown: string])[];

/**
 * The rows to draw. `words` picks and orders the stored parts; when none of them is there (an older round, a score still on
 * its way) the parts show as stored. The run's own counts follow, once the score is in.
 */
export function boxRows(box: PerformanceBox, words: PartWords, says: RunSays | null): BoxRow[] {
  const extra = says?.counts ?? [];
  const named = words.flatMap(([stored, word]) => {
    const shown = says?.names?.[stored] ?? word;
    const part = box.parts.find((p) => p.name === stored);
    return part && (part.value !== null || box.score.pending) ? [{ part, shown }] : [];
  });
  const settled = box.stage === "ready" || box.still;
  if (!named.length) return box.parts.map((part) => rowOf(part, part.name));
  const counted = settled || (box.score.value !== null && box.score.shown === box.score.value);
  let left = box.score.shown ?? 0;
  const rows = named.map(({ part, shown }): BoxRow => {
    if (settled) return rowOf(part, shown);
    const value = Math.max(0, Math.min(part.value ?? 0, left));
    left -= part.value ?? 0;
    return { key: part.name, name: value > 0 ? shown : "", text: value > 0 ? String(value) : "", fact: false };
  });
  return [...rows, ...extra.map((e) => ({ key: e.name, name: counted ? e.name : "", text: counted ? e.text : "", fact: false }))];
}

function rowOf(part: BoxPart, name: string): BoxRow {
  return { key: part.name, name, text: part.text, fact: part.max === null && part.value === null && part.text !== "" };
}

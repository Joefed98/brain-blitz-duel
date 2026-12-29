/**
 * The Speed boxes' parts in the signed pictures' words (Tenfall, Snap, Hundred Metres, True Colours; December 2026). A part
 * keeps its stored figure; only its name is the picture's. While the score climbs the parts fill one after another, each up
 * to its stored figure, as the pictures show; until its turn a part is blank. Display only: nothing is worked out here, and
 * the result lines come from the stored result (`line` on each game's roundEnd).
 */
import type { BoxPart, PerformanceBox } from "@/components/roundEnd/performanceBox";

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
 * The rows to draw: the stored parts in the picture's order and words, then the stored facts that came with them, once the
 * score is in. When none of the named parts is there (an older round) every part shows as stored. `lossCount` is the stored
 * count a loss's picture has in place of those facts (Snap's false taps).
 */
export function boxRows(box: PerformanceBox, words: PartWords, lossCount?: PartWords[number]): BoxRow[] {
  const settled = box.stage === "ready" || box.still;
  const named = words.flatMap(([stored, shown]) => {
    const part = box.parts.find((p) => p.name === stored);
    return part && (part.value !== null || box.score.pending) ? [{ part, shown }] : [];
  });
  if (!named.length) return box.parts.map((part) => rowOf(part, part.name));
  const counted = settled || (box.score.value !== null && box.score.shown === box.score.value);
  let left = box.score.shown ?? 0;
  const figures = named.map(({ part, shown }): BoxRow => {
    if (settled) return rowOf(part, shown);
    const value = Math.max(0, Math.min(part.value ?? 0, left));
    left -= part.value ?? 0;
    return { key: part.name, name: value > 0 ? shown : "", text: value > 0 ? String(value) : "", fact: false };
  });
  const count = lossCount && box.outcome.result === "loss" ? box.stored[lossCount[0]] : undefined;
  if (lossCount && typeof count === "number")
    return [...figures, { key: lossCount[0], name: counted ? lossCount[1] : "", text: counted ? String(count) : "", fact: false }];
  const facts = box.parts
    .filter((part) => part.value === null && !named.some((n) => n.part === part))
    .map((part) => (counted ? rowOf(part, part.name) : { key: part.name, name: "", text: "", fact: true }));
  return [...figures, ...facts];
}

function rowOf(part: BoxPart, name: string): BoxRow {
  return { key: part.name, name, text: part.text, fact: part.max === null && part.value === null && part.text !== "" };
}

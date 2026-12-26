/**
 * The moments' own words, from totals the room has already seen. The final's gap and who can still win count what one
 * round can pay: 200 in a points room, the places' own points in a Placings room.
 */
import { placingTable, type ScoringMode } from "@/lib/duel/scoringMode";

import { inWords } from "./pieces";

export interface FinalSide {
  slot: number;
  name: string;
  points: number;
}
export interface FinalWords {
  /** Whose cards stand left and right (slots). */
  slots: readonly [number, number];
  line: string;
  under: string | null;
}
const ROUND_MAX = 200;

/** `sides` best first, as the room's standings rank them, for players still in. `best`: a best-of match's games won. */
export function finalWords(sides: readonly FinalSide[], mode: ScoringMode, best = false): FinalWords | null {
  const [a, b, c] = sides;
  if (!a || !b) return null;
  const table = placingTable(sides.length);
  const reach = mode === "placings" ? table[0]! - (table[sides.length - 1] ?? 0) : ROUND_MAX;
  const gap = a.points - b.points;
  if (best && sides.length === 2) {
    if (gap === 0) return { slots: bySeat(a, b), line: a.points === 1 ? "One game each" : `${inWords(a.points)} games each`, under: "This decides it" };
    return { slots: [a.slot, b.slot], line: `${a.name} leads by ${gap === 1 ? "a game" : `${inWords(gap).toLowerCase()} games`}`, under: gap <= reach ? "Anyone’s" : null };
  }
  if (gap > reach) return c ? { slots: [b.slot, c.slot], line: `${a.name} can’t be caught`, under: "Second is open" } : { slots: [a.slot, b.slot], line: `${a.name} can’t be caught`, under: null };
  const alive = sides.filter((s) => a.points - s.points <= reach).length;
  const under = sides.length === 2 ? "Anyone’s" : alive === sides.length ? `All ${alive} can still win` : `${inWords(alive)} can still win`;
  return { slots: gap === 0 ? bySeat(a, b) : [a.slot, b.slot], line: gap === 0 ? "Level" : gap === 1 ? "1 point in it" : `${gap} points in it`, under };
}
const bySeat = (a: FinalSide, b: FinalSide): readonly [number, number] => (a.slot < b.slot ? [a.slot, b.slot] : [b.slot, a.slot]);

/** By how much, under the headline; nothing where no points are between them (level, or ahead on the tie-break). */
export const marginWords = (gap: number): string | null => (gap < 1 ? null : gap === 1 ? "1 point ahead" : `${gap} points ahead`);

/** "Kit takes the lead", or both names when they are level. */
export const leadWords = (now: string, was: string, level: boolean) => (level ? `${was} and ${now} share the lead` : `${now} takes the lead`);

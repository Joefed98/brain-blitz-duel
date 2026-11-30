/**
 * The final round's stakes line (stage 3 PR 3, 30 Nov 2026; Joe's plan, gallery "Final round: the stakes line"): one line from
 * the stored totals before the final round, telling this player what the round is worth against the player nearest above
 * (or, when leading, the player nearest behind). Shown on the final round's title and during its intro's 3-2-1, gone when
 * play starts. Nothing live: it reads only the standings the room already holds (scoring.ts `standings`, through the round
 * before the final one), in the room's own scoring mode.
 *
 *   leading            "You lead Sam by 12"            (Placings: "You lead Sam by 3 points")
 *   level              "You’re level with Sam"
 *   chasing, in reach  "You need 12 to catch Sam"      (Placings: "You’re 3 points behind Sam")
 *   chasing, too far   "Sam leads you by 230"          (more than the final round's maximum: no false promise)
 *
 * Pure: no React. Ordinary rooms only (the room route asks for it outside rated rooms, which are decided by games won).
 */
import type { ScoringMode } from "@/lib/duel/scoringMode";

export interface StakesRow {
  slot: number;
  name: string;
  total: number;
  /** Placings rooms: the placing points. */
  points?: number;
}

export type StakesKind = "lead" | "level" | "chase" | "behind";

export interface Stakes {
  kind: StakesKind;
  /** The other player the line is about. */
  name: string;
  /** The gap, in the room's unit (score, or placing points). */
  gap: number;
  unit: "score" | "points";
}

/** One piece of the line: plain words, or a number drawn in gold. */
export type StakesPart = { text: string; gold?: true };

/** The stakes for `mySlot`, or null (no rivals, or not seated). `roundMax` is the final round's game's maximum score. */
export function stakesFor(rows: readonly StakesRow[], mySlot: number, mode: ScoringMode, roundMax: number): Stakes | null {
  const me = rows.find((r) => r.slot === mySlot);
  const others = rows.filter((r) => r.slot !== mySlot);
  if (!me || others.length === 0) return null;
  const points = mode === "placings";
  const value = (r: StakesRow) => (points ? (r.points ?? 0) : r.total);
  const unit = points ? "points" : "score";
  const mine = value(me);
  // Others in a fixed order (by value, then slot), so every phone picks the same rival.
  const byValue = [...others].sort((a, b) => value(a) - value(b) || a.slot - b.slot);
  const above = byValue.filter((r) => value(r) > mine);
  if (above.length) {
    const next = above[0]!;
    const gap = value(next) - mine;
    if (points) return { kind: "chase", name: next.name, gap, unit };
    return { kind: gap <= roundMax ? "chase" : "behind", name: next.name, gap, unit };
  }
  const level = byValue.find((r) => value(r) === mine);
  if (level) return { kind: "level", name: level.name, gap: 0, unit };
  const below = byValue.filter((r) => value(r) < mine);
  const nearest = below[below.length - 1]!;
  return { kind: "lead", name: nearest.name, gap: mine - value(nearest), unit };
}

const NBSP = " ";

/** The line as words and gold numbers (curly apostrophes; numbers kept with their unit). */
export function stakesParts(s: Stakes): StakesPart[] {
  const n = (gap: number): StakesPart => ({ text: s.unit === "points" ? `${gap}${NBSP}${gap === 1 ? "point" : "points"}` : String(gap), gold: true });
  switch (s.kind) {
    case "lead":
      return [{ text: `You lead ${s.name} by ` }, n(s.gap)];
    case "level":
      return [{ text: `You’re level with ${s.name}` }];
    case "chase":
      return s.unit === "points" ? [{ text: "You’re " }, n(s.gap), { text: ` behind ${s.name}` }] : [{ text: "You need " }, n(s.gap), { text: ` to catch ${s.name}` }];
    case "behind":
      return [{ text: `${s.name} leads you by ` }, n(s.gap)];
  }
}

/** The line as one string (screen readers, checks). */
export function stakesText(s: Stakes): string {
  return stakesParts(s)
    .map((p) => p.text)
    .join("");
}

/**
 * The Pattern games' agreed gameplay (22 Dec 2026; docs/gameplay/games/<type id>.md): each game moves to the next number
 * of its own stamp, with its own rules, deal and scoring beside the old ones. Older stamps deal, replay and grade exactly
 * as before; `pinPrePatternDec22(true)` deals them (each game's check and pattern-dec22-legacy-lib.ts prove it).
 *
 * This file holds only the switch and the stamps. Each game's trial numbers live in one place of its own.
 */
import { dealPinned, setDealPin } from "./dealEra";

/** The stamp each game's agreed gameplay is dealt on. A game joins the table with its own change. */
export const PATTERN_DEC22_STAMPS = {
  trio: { key: "trioRev", rev: 2 },
  blueprint: { key: "blueprintRev", rev: 2 },
  rings: { key: "ringsRev", rev: 6 },
  flow: { key: "flowRev", rev: 5 },
  laser: { key: "laserRev", rev: 5 },
  gravity: { key: "gravityRev", rev: 10 },
  push: { key: "pushRev", rev: 5 },
  pipes: { key: "pipesRev", rev: 6 },
  blockparty: { key: "blockRev", rev: 5 },
  iceslide: { key: "slideRev", rev: 6 },
  unblock: { key: "unblockRev", rev: 6 },
  untangle: { key: "untangleRev", rev: 2 },
} as const;

export type PatternDec22Type = keyof typeof PATTERN_DEC22_STAMPS;

/** Checks written for the stamps before this build deal them; returns the previous setting. */
export function pinPrePatternDec22(on: boolean): boolean {
  return setDealPin("prePatternDec22", on);
}

/** True while a check deals the stamps before this build (the help and intro texts follow it). */
export function prePatternDec22Pinned(): boolean {
  return dealPinned("prePatternDec22");
}

/** True for a stored puzzle of `type` on its 22 Dec 2026 stamp (or later). */
export function usesPatternDec22(puzzle: unknown, type: PatternDec22Type): boolean {
  const p = puzzle as Record<string, unknown> | null | undefined;
  const st = PATTERN_DEC22_STAMPS[type];
  const v = p?.[st.key];
  return !!p && p["type"] === type && typeof v === "number" && v >= st.rev;
}

/**
 * The winner reveal's length for a finished room (stage 8 PR 3; Joe's plan v5): the server and every phone work it out
 * the same way, from the room's stored players and results, so the reveal and its end are shared. Room flow only: no
 * score, grade, ranking or stored row changes.
 *
 * - Players: the standings' rows (players still in the room; `standings()` leaves out those who left), 2 to 16.
 * - A close finish: the photo-finish rule (roomVoices.ts, as the voice line) on the figure the room ranks by (placing
 *   points on a Placings room, else the total). It reads the figures alone, so the length never depends on `order`.
 */
import { photoFinishRows } from "@/lib/fx/roomVoices";
import { scenePlan, winnerRevealMs, type ScenePlan } from "@/lib/fx/showTimings";

import { standings, type Standing, type TieRounds } from "./scoring";
import type { ScoringMode } from "./scoringMode";
import type { DuelPlayerRow, RoundResultRow } from "./types";

export { FINAL_SCORES_IN_MS } from "./roomFlow";

export interface WinnerScene {
  rows: Standing[];
  plan: ScenePlan;
  close: boolean;
  /** The reveal's length, ms (scenePlan's end). */
  ms: number;
}

export function winnerScene(
  players: DuelPlayerRow[],
  results: RoundResultRow[],
  roundCount: number,
  mode: ScoringMode = "total",
  /**
   * The podium's own tie-break clocks and knockout stages, so the scene names the podium's order. Only rooms dealt with
   * the placing rule pass them (placeRule.ts roomUsesPlaceRev): an older room's scene reads as it did.
   */
  order: { tie?: TieRounds; knockout?: ReadonlyMap<number, number> | undefined } = {},
): WinnerScene {
  const rows = standings(players, results, roundCount, undefined, order.tie, mode, order.knockout);
  const close = photoFinishRows(rows);
  const n = Math.max(2, rows.length);
  return { rows, plan: scenePlan(n, close), close, ms: winnerRevealMs(n, close) };
}

/** The reveal's length alone (the server's wait and the phone's due check). */
export function winnerRevealMsFor(
  players: DuelPlayerRow[],
  results: RoundResultRow[],
  roundCount: number,
  mode: ScoringMode = "total",
  /** The room's roomTieRounds: a `placeRev: 2` room's points read it (placeRule.ts); older rooms' lengths don't. */
  tie?: TieRounds,
): number {
  return winnerScene(players, results, roundCount, mode, { tie }).ms;
}

/**
 * The scene's haptics (Joe, 30 Nov 2026): every phone a light tick as 3rd lands (rooms of three or more) and as each
 * name drops; the winner's phone `celebrate` alone as their own name drops (no tick with it). Nothing for the bottom
 * rows. In time order.
 */
export function sceneHapticPlan(plan: ScenePlan, winner: boolean): { at: number; pattern: "tick" | "celebrate" }[] {
  const out: { at: number; pattern: "tick" | "celebrate" }[] = [];
  if (!plan.two) out.push({ at: plan.third + 340, pattern: "tick" });
  out.push({ at: plan.winnerName, pattern: winner ? "celebrate" : "tick" });
  out.push({ at: plan.secondName, pattern: "tick" });
  return out;
}

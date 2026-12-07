/**
 * The winner reveal's length for a finished room (stage 8 PR 3; Joe's plan v5): the server and every phone work it out
 * the same way, from the room's stored players and results, so the reveal and its end are shared. Room flow only: no
 * score, grade, ranking or stored row changes.
 *
 * - Players: the standings' rows (players still in the room; `standings()` leaves out those who left), 2 to 16.
 * - A close finish: the top two within the photo-finish margin (roomVoices.ts, the same rule as the voice line), on
 *   the figure the room ranks by (placing points on a Placings room, else the total).
 */
import { closeFinish, scenePlan, winnerRevealMs, type ScenePlan } from "@/lib/fx/showTimings";

import { standings, type Standing } from "./scoring";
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
): WinnerScene {
  const rows = standings(players, results, roundCount, undefined, undefined, mode);
  const close = closeFinish(rows.map((r) => r.points ?? r.total));
  const n = Math.max(2, rows.length);
  return { rows, plan: scenePlan(n, close), close, ms: winnerRevealMs(n, close) };
}

/** The reveal's length alone (the server's wait and the phone's due check). */
export function winnerRevealMsFor(
  players: DuelPlayerRow[],
  results: RoundResultRow[],
  roundCount: number,
  mode: ScoringMode = "total",
): number {
  return winnerScene(players, results, roundCount, mode).ms;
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

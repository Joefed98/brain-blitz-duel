/** Puts a board state into a round's stage bucket before the stage mounts (scripts/shots/looks-logic-c-page.tsx only). */
import { STAGE_STATE_PREFIX, encodeStageValue, persistStageState } from "@/lib/duel/stageState";

export function seedStageStateForShots(stateKey: string, values: Record<string, unknown>): void {
  const encoded: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(values)) encoded[name] = JSON.parse(encodeStageValue(value) ?? "null");
  localStorage.setItem(STAGE_STATE_PREFIX + stateKey, JSON.stringify({ at: Date.now(), values: encoded }));
  persistStageState(stateKey);
}

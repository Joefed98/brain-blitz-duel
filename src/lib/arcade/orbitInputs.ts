/**
 * Orbit's inputs from the player's gestures (lane F, desktop size PR 3c, 29 Nov 2026; the landscape board,
 * lib/gameFrame/landscape.ts): the one place the stage turns a pointer press, a key or the held SET CHECKPOINT button into
 * the input it sends, so landscape-check runs the stage's own arithmetic. Orbit's inputs carry no direction: any press on the
 * board releases the rocket (a tap) and a checkpoint is a button (held 450 ms) or the C key, so a turned board changes none
 * of them (the pointer's world point is not read at all). Pure: no sim import beyond the two input kinds.
 */
import { ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP } from "./orbit";

export interface OrbitPayload {
  k?: number;
  a: number;
  b: number;
  c: number;
}

/** A pointer event's payload: a press releases the rocket; nothing else sends. */
export function orbitPointerPayload(kind: "down" | "move" | "up"): OrbitPayload | null {
  return kind === "down" ? { a: 0, b: 0, c: 0 } : null;
}

/** The checkpoint input (the held button, or C). */
export const orbitCheckpointPayload = (): OrbitPayload => ({ k: ORBIT_INPUT_CHECKPOINT, a: 0, b: 0, c: 0 });

/** What a key does: Space releases (a tap), C sets a checkpoint only while it can be set; `handled` says the key is Orbit's. */
export function orbitKeyAction(key: string, canCheckpoint: boolean, down: boolean, repeat: boolean): { handled: boolean; send: OrbitPayload | null } {
  if (key === " ") return { handled: true, send: down && !repeat ? { a: 0, b: 0, c: 0 } : null };
  if (key === "c") return { handled: true, send: down && !repeat && canCheckpoint ? orbitCheckpointPayload() : null };
  return { handled: false, send: null };
}

export { ORBIT_INPUT_TAP };

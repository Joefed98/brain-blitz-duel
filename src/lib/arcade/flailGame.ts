/**
 * Flail's two rule books behind one door (docs/arcade-standard/flail.md): flailRev 1 and 2 swing (flail.ts), flailRev 3 throws
 * (flailThrow.ts). Everything that plays, replays, scores or draws a stored round picks the book by its stamp here.
 */
import type { StdPart } from "./arcadeStandard";
import type { ArcadeGame, ArcadeInputEvent } from "./engine";
import { FLAIL_REV, flailChecksum, flailGameFor, flailStdParts, type FlailCheckpoint, type FlailState } from "./flail";
import { FLAIL_REV_THROW, flailThrowChecksum, flailThrowGameFor, flailThrowParts, type FlailThrowState } from "./flailThrow";
import type { Level } from "@/lib/levels/levels";

export type FlailAnyState = FlailState | FlailThrowState;
export const isFlailThrow = (s: FlailAnyState): s is FlailThrowState => s.rev === FLAIL_REV_THROW;

export function flailAnyGameFor(level?: Level | null, rev: number = FLAIL_REV): ArcadeGame<FlailAnyState, ArcadeInputEvent | null> {
  return (rev === FLAIL_REV_THROW ? flailThrowGameFor(level) : flailGameFor(level, rev)) as unknown as ArcadeGame<FlailAnyState, ArcadeInputEvent | null>;
}
/** A state's score by part, on its own stamp's spec; null for a state with no stamp. */
export const flailAnyParts = (s: FlailAnyState): StdPart[] | null => (s && isFlailThrow(s) ? flailThrowParts(s) : flailStdParts(s as FlailState));
export const flailAnyCheckpoint = (s: FlailAnyState): FlailCheckpoint => ({ tick: s.tick, killed: s.killed, ended: s.ended, checksum: isFlailThrow(s) ? flailThrowChecksum(s) : flailChecksum(s) });

/** A phone's run cut into the pieces it sends the room's TV (protocol.ts ShowPiece). Pure. */
import { encodeInputEvents, type ArcadeInputEvent } from "@/lib/arcade/engine";
import type { FollowLog } from "../follow/log";
import { SHOW_PIECE_CHARS, type ShowPiece } from "./protocol";

/** What is sent at a time, so a long run that is asked for from its beginning doesn't come all at once. */
export const PIECES_AT_ONCE = 4;
/** An input is at most about this long, written out. */
const INPUT_CHARS = 48;
const PER_PIECE = Math.floor(SHOW_PIECE_CHARS / INPUT_CHARS);

/**
 * The next pieces from input `from` on, and where the one after them starts. Always one at least, so that how far the player
 * is travels when they have done nothing. `at`: their furthest place along the course now, which every piece says: one sent
 * late was made nearer the start, so it is only ever held back longer.
 */
export function nextPieces(log: FollowLog, from: number, at: number | null): { pieces: ShowPiece[]; next: number } {
  const taps = log.taps;
  const items: readonly (number | ArcadeInputEvent)[] = taps ?? log.events ?? [];
  const pieces: ShowPiece[] = [];
  let n = Math.min(from, items.length);
  do {
    const some = items.slice(n, n + PER_PIECE);
    const end = n + some.length;
    const last = some.at(-1);
    const tk = end >= items.length || last === undefined ? Math.max(0, Math.round(log.tick)) : typeof last === "number" ? last : last.t;
    pieces.push({ n, tk, ...(at === null ? {} : { at }), ...(taps ? { p: some.join(",") } : { e: encodeInputEvents(some as ArcadeInputEvent[]) }) });
    n = end;
  } while (n < items.length && pieces.length < PIECES_AT_ONCE);
  return { pieces, next: n };
}

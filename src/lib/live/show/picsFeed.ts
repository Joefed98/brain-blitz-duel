/**
 * The runs a TV has been let have (host.ts `pictures`), for its live pictures to be rebuilt from: kept beside the feed
 * (tvFeed.ts) and read by the pictures' own frame loop, since a piece comes for everybody every second and nothing on the
 * screen is laid out again for it.
 */
import type { ShowPiece } from "./protocol";

type Piece = Omit<ShowPiece, "at">;
export interface RunSoFar {
  pieces: readonly Piece[];
  /** The furthest tick let go, and when it came. */
  tk: number;
  heardAt: number;
}

let round = 0;
const runs = new Map<number, { pieces: Piece[]; tk: number; heardAt: number }>();

export function takePics(r: number, s: readonly [number, Piece][], now: number): void {
  if (r !== round) clearPics(r);
  for (const [slot, piece] of s) {
    const run = runs.get(slot) ?? { pieces: [], tk: 0, heardAt: now };
    run.pieces.push(piece);
    run.tk = Math.max(run.tk, piece.tk);
    run.heardAt = now;
    runs.set(slot, run);
  }
}
export function clearPics(r = 0): void {
  round = r;
  runs.clear();
}
export const readPics = (r: number): ReadonlyMap<number, RunSoFar> => (r === round ? runs : NONE);
const NONE: ReadonlyMap<number, RunSoFar> = new Map();

/**
 * How far through a puzzle this phone is, 0 to 1 (the goal line's own progress, GameFrame.tsx), said by the game frame.
 * phoneShow.ts listens while it has a line to the room's TV. On its own, with no imports, because the frame is part of every
 * game: it must not lead to the TV's, the shop's or the server's code (economy-neutral-check, plus-check).
 */
let said: ((share: number) => void) | null = null;
let last: number | null = null;

export const onFar = (fn: ((share: number) => void) | null): void => {
  said = fn;
};
export const showFar = (share: number): void => {
  last = share;
  said?.(share);
};
/** The last said in this round, for whoever is watching this player (look/stream.ts), which forgets it as the round ends. */
export const readFar = (): number | null => last;
export const forgetFar = (): void => {
  last = null;
};

/**
 * A short phone (375 x 667): the answer reveal fits its board to the height left, so a tall board would lose width there.
 * Nothing may make an answer board smaller than it was (answer-board-size-check).
 */
export const shortScreen = (): boolean => typeof window !== "undefined" && window.innerHeight < 750;

/** The width of the answer reveal's column on a phone (28 px either side), at most 340. */
export const revealWidth = (): number => (typeof window === "undefined" ? 334 : Math.min(340, window.innerWidth - 56));

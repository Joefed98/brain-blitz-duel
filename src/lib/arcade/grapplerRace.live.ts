/** Where the player's thumb is on Grappler's stage (stage px of the game's world), so the picture can show how far it has pulled. Display only. */
export interface GrThumb {
  /** Where the press began, and how much of a full pull it has made (-1 to 1). */
  x: number;
  y: number;
  pull: number;
}
let thumb: GrThumb | null = null;
export const setGrThumb = (t: GrThumb | null): void => {
  thumb = t;
};
export const grThumb = (): GrThumb | null => thumb;

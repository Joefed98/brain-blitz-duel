/** Colour Flood's six paints, in the order the deal stores them (signed December 2026). Game art: the signed pictures' own. */
export interface FloodPaint {
  name: string;
  /** A patch from its lit head, through the paint itself, to its foot. */
  top: string;
  mid: string;
  low: string;
}

export const FLOOD_PAINTS: readonly FloodPaint[] = [
  { name: "Magenta", top: "#ff90bd", mid: "#ff4b89", low: "#d52d68" }, // design-lint-ignore: game art (a paint)
  { name: "Blue", top: "#7a99fc", mid: "#446dfb", low: "#3957d4" }, // design-lint-ignore: game art (a paint)
  { name: "Mint", top: "#5ed7bc", mid: "#1dc7a0", low: "#1ba585" }, // design-lint-ignore: game art (a paint)
  { name: "Yellow", top: "#ffe48a", mid: "#ffcb31", low: "#dcae2a" }, // design-lint-ignore: game art (a paint)
  { name: "Orange", top: "#ffb475", mid: "#ff8a27", low: "#e96f12" }, // design-lint-ignore: game art (a paint)
  { name: "Violet", top: "#c18fff", mid: "#a55fff", low: "#8b4edb" }, // design-lint-ignore: game art (a paint)
];

export const paintOf = (colour: number): FloodPaint => FLOOD_PAINTS[colour % FLOOD_PAINTS.length]!;

/** The colour the board ended in, left by the stage for the performance box (a pool of the round's last colour). */
export const lastPaint: { current: number | null } = { current: null };

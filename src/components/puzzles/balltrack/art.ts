/**
 * Ball Tracker's board colours (game art, DESIGN.md section 9; never page chrome): the signed December 2026 look
 * (docs/build-dec-2026): a red-brown walnut board in a bright brass frame, navy enamel paddles with a cream arrow, flat
 * marbles in vivid colours and glass cups.
 */
export const BT_ART = {
  walnut: "#7E3003", // design-lint-ignore: game art (the walnut board)
  walnutDeep: "#481400", // design-lint-ignore: game art (the board's shaded edge)
  grainDark: "#3A0F00", // design-lint-ignore: game art (grain)
  grainLight: "#A04306", // design-lint-ignore: game art (grain)
  seam: "#1C0600", // design-lint-ignore: game art (plank seams and peg holes)
  brass: "#FFBE0C", // design-lint-ignore: game art (rails, bezels, hubs)
  brassLight: "#FFF465", // design-lint-ignore: game art (brass highlight)
  brassDark: "#CE7700", // design-lint-ignore: game art (frame)
  sleeper: "#D88A10", // design-lint-ignore: game art (the rails' sleepers)
  frameEdge: "#EFBD64", // design-lint-ignore: game art (the frame's lit outer edge)
  bed: "#1F0100", // design-lint-ignore: game art (the rails' dark channel)
  navy: "#0A2D86", // design-lint-ignore: game art (the enamel paddles)
  navyLight: "#1E4FC4", // design-lint-ignore: game art (the paddles' sheen)
  navyDeep: "#04184C", // design-lint-ignore: game art (the paddles' shaded side)
  plate: "#000A29", // design-lint-ignore: game art (the paddles' plates)
  arrow: "#FFF7DC", // design-lint-ignore: game art (the lit arrow)
  arrowGlow: "#FFB400", // design-lint-ignore: game art (the arrow's and outlets' warm glow)
  shelf: "#933500", // design-lint-ignore: game art (the walnut shelf)
  teal: "#00FFD5", // design-lint-ignore: game art (a changed paddle's ring, the signed teal)
  white: "#FFFFFF", // design-lint-ignore: game art (glass highlights)
  spark: "#FFFBE2", // design-lint-ignore: game art (the finish's cream light)
  badge: "#1B1310", // design-lint-ignore: game art (the queue numbers' discs)
  stray: "#FF6B5E", // design-lint-ignore: game art (the first wrong cup after a miss: coral, misplaced)
} as const;

/** The marbles' and cups' colours, in cup order: red, blue, green, gold (the signed look's). */
export const BT_CUP_COLOURS = [
  "#FF304E", // design-lint-ignore: game art (red)
  "#0A9FFF", // design-lint-ignore: game art (blue)
  "#00FF63", // design-lint-ignore: game art (green)
  "#FFE300", // design-lint-ignore: game art (gold)
] as const;

/** The cups' glass, in cup order: its tint (also its light at the finish), how strongly it stands over the walnut, and lit. */
export const BT_CUP_GLASS = [
  { tint: "#FF1E1E", alpha: 0.44, lit: "#FF304E" }, // design-lint-ignore: game art (red glass)
  { tint: "#2A60FF", alpha: 0.36, lit: "#2478FF" }, // design-lint-ignore: game art (blue glass)
  { tint: "#00F030", alpha: 0.29, lit: "#00FF63" }, // design-lint-ignore: game art (green glass)
  { tint: "#FFC000", alpha: 0.34, lit: "#FFE300" }, // design-lint-ignore: game art (gold glass)
] as const;

/** Linked pairs' lines and nodes, in link order: cyan, then violet. */
export const BT_LINK_COLOURS = [
  "#66FBFF", // design-lint-ignore: game art (the first linked pair)
  "#F09CFF", // design-lint-ignore: game art (the second linked pair)
] as const;

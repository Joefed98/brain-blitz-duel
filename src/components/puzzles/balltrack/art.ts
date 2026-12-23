/**
 * Ball Tracker's board colours (game art, DESIGN.md section 9; never page chrome): the signed-off gallery's walnut,
 * brass, navy enamel paddles, cream arrows, glass marbles and cups (docs/mockups/retired-return-dec-2026/balltrack).
 */
export const BT_ART = {
  walnut: "#5C331B", // design-lint-ignore: game art (the walnut board)
  walnutDeep: "#3A1E0E", // design-lint-ignore: game art (the board's shaded edge)
  grainDark: "#2A1206", // design-lint-ignore: game art (grain)
  grainLight: "#80492A", // design-lint-ignore: game art (grain)
  seam: "#0F0502", // design-lint-ignore: game art (plank seams and peg holes)
  brass: "#DCAB50", // design-lint-ignore: game art (rails, bezels, hubs)
  brassLight: "#F6D88E", // design-lint-ignore: game art (brass highlight)
  brassDark: "#9C7029", // design-lint-ignore: game art (sleepers, frame)
  bed: "#1A0B05", // design-lint-ignore: game art (the rails' dark channel)
  navy: "#16254A", // design-lint-ignore: game art (the enamel paddles)
  navyLight: "#2F4A86", // design-lint-ignore: game art (the paddles' sheen)
  plate: "#0B1020", // design-lint-ignore: game art (the paddles' plates)
  arrow: "#FFF3D2", // design-lint-ignore: game art (the lit arrow)
  arrowGlow: "#FFC84A", // design-lint-ignore: game art (the arrow's and outlets' warm glow)
  shelf: "#6A3A1E", // design-lint-ignore: game art (the walnut shelf)
  teal: "#2ED3B7", // design-lint-ignore: game art (changed and flipped paddles: the gallery's teal)
  white: "#FFFFFF", // design-lint-ignore: game art (glass highlights)
} as const;

/** The marbles' and cups' colours, in cup order: red, blue, green, gold (the gallery's CUP_COLOURS). */
export const BT_CUP_COLOURS = [
  "#FF4A5A", // design-lint-ignore: game art (red)
  "#3D8BFF", // design-lint-ignore: game art (blue)
  "#2FD27A", // design-lint-ignore: game art (green)
  "#FFC93A", // design-lint-ignore: game art (gold)
] as const;

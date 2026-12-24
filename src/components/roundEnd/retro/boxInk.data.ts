/** The colours of the Retro performance boxes: each game's own signed scene colours (game art, not the app's palette). */
export const BEAT_BOX_INK = {
  CYAN: "#4DF3FF", PINK: "#FF4F9E", GOLD: "#FFC857", GREEN: "#5DFF8F", INK: "#100D26", EDGE: "#4C6286", OFF: "#2F2545", WHITE: "#FFFFFF",
  SCREEN: "#05040E", RIM: "#A06A9E", NIGHT: "#0B0A1C", LAMP: "#0B0918", PLATE_EDGE: "#5B7396", PLATE_RIM: "#2C3A5C", HUB: "#0C0A1E",
  GROOVE: "#6B4A8C", GROOVE_DIM: "#43265F", SHADOW: "rgba(4,3,16,0.6)",
} as const;
export const BURST_BOX_INK = {
  LINE: "#52F0AE", SHELL: "#062B29", CORE: "#146B52", CORE_EDGE: "#083A32", ELECTRON: "#2B2A52", ELECTRON_DEEP: "#120F2E", OFF: "#464468",
  GOLD: "#FFC84E", GOLD_DEEP: "#D8984A", PLATE: "#130F2C", WHITE: "#FFFFFF", NIGHT: "#14101E", SHADOW: "rgba(2,10,14,0.6)",
} as const;

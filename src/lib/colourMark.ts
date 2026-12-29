/**
 * The shapes a colour carries for eyes that can't tell it from its neighbour: Chroma Lines' dots have drawn them since
 * 22 Nov 2026, and every other game draws them only with Increase contrast (Settings, Appearance, or the phone's own; `prefersMoreContrast`, 24 Dec 2026,
 * docs/audit-dec24/accessibility.md). Paths on a 20 x 20 box, white over a dark edge. In an <svg> use `ColourMark`.
 */
export const COLOUR_MARK_PATH = {
  RED: "M10 3 L17.5 16 H2.5 Z",
  BLUE: "M4 4 H16 V16 H4 Z",
  GREEN: "M8 3 H12 V8 H17 V12 H12 V17 H8 V12 H3 V8 H8 Z",
  PURPLE: "M10 2.5 L17.5 10 L10 17.5 L2.5 10 Z",
  PINK: "M10 2.5 L12.2 7.4 L17.5 7.9 L13.5 11.4 L14.7 16.6 L10 13.9 L5.3 16.6 L6.5 11.4 L2.5 7.9 L7.8 7.4 Z",
  ORANGE: "M3.5 4 H16.5 L10 10 L16.5 16 H3.5 L10 10 Z",
  BROWN: "M3 7.5 H17 V12.5 H3 Z",
  YELLOW: "M10 3.5 A6.5 6.5 0 1 1 9.99 3.5 Z",
  TEAL: "M3 5 L10 12 L17 5 L17 9.5 L10 16.5 L3 9.5 Z",
  WHITE: "M5 3 L10 8 L15 3 L17 5 L12 10 L17 15 L15 17 L10 12 L5 17 L3 15 L8 10 L3 5 Z",
  LIME: "M3 4 H17 L10 16.5 Z",
  SILVER: "M10 3 A7 7 0 1 1 9.99 3 Z M10 6.6 A3.4 3.4 0 1 0 10.01 6.6 Z",
  // Levels (16 Nov 2026): Expert's two extra colours, a hexagon and two bars.
  CYAN: "M6.2 3.4 H13.8 L17.6 10 L13.8 16.6 H6.2 L2.4 10 Z",
  TAN: "M4.5 3.5 H8.5 V16.5 H4.5 Z M11.5 3.5 H15.5 V16.5 H11.5 Z",
} as const;

/** One mark on a canvas, `size` across, its middle on x, y. */
export function drawColourMark(ctx: CanvasRenderingContext2D, path: string, x: number, y: number, size: number): void {
  const shape = new Path2D(path);
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 20, size / 20);
  ctx.shadowColor = "transparent";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = "#0b0e1e"; // design-lint-ignore: game art
  ctx.stroke(shape);
  ctx.fillStyle = "#ffffff"; // design-lint-ignore: game art
  ctx.fill(shape, "evenodd");
  ctx.restore();
}

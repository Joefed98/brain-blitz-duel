/**
 * The logo mark (Prompt R, 23 Oct 2026; the slim bolt, Shape 3, signed by Joe with app icon C3, Dec 2026): a two-part
 * lightning bolt with two faint speed lines, in a 26 × 34 box. ONE outline for every bolt the app draws: LogoMark (SVG),
 * the share cards (canvas, src/lib/share/cards/frame.ts), the drawn brand images (scripts/brand-icons.ts, og-image.ts),
 * the opening and the loading mark (BoltDial.tsx, LoadingMark.tsx), Charge and the countdown (CHARGE_BOLT) and GO's burst.
 * Traced from the signed icon (docs/design/app-icon/C3/master-1024.png), scaled to the height the mark always had.
 */
export const LOGO_BOX = { w: 26, h: 34 } as const;

/** The bolt's upper and lower halves as polygons (the SVG paths below, point by point). */
export const LOGO_UPPER: readonly (readonly [number, number])[] = [
  [19.8, 0.5],
  [7.2, 18.1],
  [13.3, 18.1],
  [15.2, 15.1],
];
export const LOGO_LOWER: readonly (readonly [number, number])[] = [
  [13.3, 18.1],
  [8.4, 33.5],
  [20.8, 15.1],
  [15.2, 15.1],
];
/** The speed lines: from where they are strongest to where they fade out. */
export const LOGO_TRAIL = { y: 7, from: 16.1, to: 1.5 } as const;
/**
 * The speed lines' thickness on screen, px: hairlines at every size (follow-up to #133). They are drawn
 * with a non-scaling stroke of min(LOGO_HAIRLINE_PX, px per box unit), so a header-sized mark (22 px tall,
 * 0.65 px per unit) keeps its 1-unit lines exactly and a large one never grows them into bands.
 */
export const LOGO_HAIRLINE_PX = 1.5;
export const LOGO_LEAD = { y: 27, from: 11.8, to: 24.5 } as const;

export const LOGO_PATHS = {
  upper: "M19.8 .5 7.2 18.1h6.1L15.2 15.1z",
  lower: "M13.3 18.1 8.4 33.5 20.8 15.1h-5.6z",
  trail: "M16.1 7H1.5",
  lead: "M11.8 27H24.5",
  /** The whole bolt as one outline: filled once, so it has no seam, and stroked with no line across its middle. */
  bolt: "M19.8 .5 7.2 18.1h6.1L8.4 33.5 20.8 15.1h-5.6z",
} as const;
/** The same outline centred in the 24 × 34 box Charge, the countdown and GO's burst draw in (2 units to the left). */
export const CHARGE_BOLT = "M17.8 .5 5.2 18.1h6.1L6.4 33.5 18.8 15.1h-5.6z";

/**
 * The brand's colours (design foundation F4, 6 Nov 2026), the values of the tokens in src/design/tokens.css:
 * canvases and the asset scripts can't read a CSS custom property, so they read these, and
 * brand-assets-check fails if the two ever differ.
 */
/** --jz-gold: the bolt's one colour. */
export const BRAND_GOLD = "#E2C07A"; // design-lint-ignore: mirrors --jz-gold (brand-assets-check)
/** --jz-bg (and --jz-on-gold): the navy-black behind the gold bolt, and the bolt on the ring-gold metal. */
export const BRAND_INK = "#04060C"; // design-lint-ignore: mirrors --jz-bg (brand-assets-check)
/** --jz-text-3: the link preview's line. */
export const BRAND_TEXT_3 = "#8F9BBF"; // design-lint-ignore: mirrors --jz-text-3 (brand-assets-check)
/** --jz-gold-metal: the ring-gold metal, a CSS linear-gradient at `angle` degrees with these stops. */
export const RING_GOLD = {
  angle: 165,
  stops: [
    [0, "#FBEDC4"], // design-lint-ignore: mirrors --jz-gold-metal (brand-assets-check)
    [0.34, "#E6C67E"], // design-lint-ignore
    [0.68, "#D2AC5E"], // design-lint-ignore
    [1, "#EED79C"], // design-lint-ignore
  ] as readonly (readonly [number, string])[],
} as const;

/**
 * The ends of a CSS linear-gradient's line at `angle` degrees over a w × h box (CSS Images 3: through
 * the centre, long enough that the corners land on the first and last stops), so an SVG or canvas
 * gradient draws exactly what the CSS one does.
 */
export function cssGradientLine(angle: number, w: number, h: number): { x1: number; y1: number; x2: number; y2: number } {
  const a = (angle * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  return { x1: w / 2 - dx * half, y1: h / 2 - dy * half, x2: w / 2 + dx * half, y2: h / 2 + dy * half };
}

/**
 * The two colourings: the gold bolt on dark (the wordmark, Prepare to Duel, the share card, the link
 * preview), one flat --jz-gold since F4; and the black bolt on the ring-gold metal (Prepare to Duel's variant; the app
 * icons were this until C3, Dec 2026).
 */
export const LOGO_COLOURS = {
  gold: { upper: [BRAND_GOLD], lower: [BRAND_GOLD], line: BRAND_GOLD, lineOpacity: 0.3 },
  inverted: { upper: [BRAND_INK], lower: [BRAND_INK], line: BRAND_INK, lineOpacity: 0.35 },
} as const;

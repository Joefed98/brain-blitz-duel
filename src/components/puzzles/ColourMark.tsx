import { COLOUR_MARK_PATH } from "@/lib/colourMark";

/**
 * A colour's own mark for a player who asked their phone for more contrast (24 Dec 2026, docs/audit-dec24/accessibility.md):
 * the shapes Chroma Lines' dots have carried since 22 Nov 2026, drawn white over a dark edge. Each caller draws it only while
 * `useMoreContrast()` is true, so nothing changes with that setting off.
 */
const SHAPES = [COLOUR_MARK_PATH.RED, COLOUR_MARK_PATH.BLUE, COLOUR_MARK_PATH.GREEN, COLOUR_MARK_PATH.YELLOW, COLOUR_MARK_PATH.PURPLE, COLOUR_MARK_PATH.BROWN, COLOUR_MARK_PATH.PINK, COLOUR_MARK_PATH.SILVER] as const;

/** `of`: the colour's index (its mark never changes), or a path of its own. Inside an <svg>; `size` across, centred on x, y. */
export function ColourMark({ of, x = 0, y = 0, size }: { of: number | string; x?: number; y?: number; size: number }) {
  const k = size / 20;
  return (
    <path
      data-colour-mark=""
      d={typeof of === "string" ? of : SHAPES[of % SHAPES.length]!}
      fillRule="evenodd"
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${k})`}
      fill="#ffffff" // design-lint-ignore: game art
      stroke="#0b0e1e" // design-lint-ignore: game art
      strokeWidth="2.6"
      strokeLinejoin="round"
      style={{ paintOrder: "stroke", pointerEvents: "none" }}
    />
  );
}

/**
 * Each frame's inner window (stage 6), [top, right, bottom, left] in card units of the 300 × 112 card: `art`, the inside
 * edge of its bars, which the card art is clipped to; `content`, clear of its centred plates and tabs too, which the
 * card's avatar, text and pins keep inside. Measured from today's drawings by bun scripts/card-frame-windows.ts
 * (do not edit by hand; card-art-fit-check measures again).
 */
export const FRAME_WINDOWS: Record<string, { art: readonly [number, number, number, number]; content: readonly [number, number, number, number] }> = {
  "frame.plain": { art: [8.5, 9, 10, 9.5], content: [8.5, 9, 10, 9.5] },
  "frame.bronze": { art: [10.5, 11, 10.5, 11], content: [13.5, 11.5, 11.5, 11] },
  "frame.silver": { art: [10.5, 12.5, 10.5, 11], content: [19.5, 12.5, 12.5, 11] },
  "frame.gold": { art: [10.5, 11, 10.5, 10.5], content: [21.5, 11, 12.5, 10.5] },
  "frame.obsidian": { art: [12.5, 10.5, 10.5, 10.5], content: [14.5, 11, 11, 11.5] },
  "frame.diamond": { art: [12, 11, 11, 11], content: [23.5, 11, 11, 11] },
  "frame.founding": { art: [12, 12, 14, 14], content: [26, 12, 16.5, 14] },
  "frame.top-500": { art: [15, 15, 15, 16], content: [27.5, 15, 15.5, 16] },
  "frame.neon-circuit": { art: [10.5, 10.5, 10.5, 10.5], content: [15, 11, 10.5, 11] },
  "frame.s1-spark": { art: [10.5, 11, 12.5, 12], content: [23.5, 11, 13, 12] },
  "frame.s1-charge": { art: [11, 11, 12.5, 12.5], content: [23.5, 11, 12.5, 12.5] },
  "frame.s1-volt": { art: [11, 11, 13, 12.5], content: [23.5, 11, 13, 12.5] },
  "frame.s1-surge": { art: [10.5, 14.5, 10.5, 14.5], content: [22, 14.5, 12, 14.5] },
  "frame.s1-storm": { art: [15, 15, 15.5, 15.5], content: [23.5, 15, 15.5, 15.5] },
  "frame.s1-lightning": { art: [15, 15, 15.5, 15.5], content: [23.5, 15, 15.5, 15.5] },
  "frame.s1-top-500": { art: [15, 15, 15.5, 15.5], content: [24.5, 15, 15.5, 15.5] },
  "frame.championship": { art: [10.5, 10.5, 10.5, 10.5], content: [27.5, 10.5, 14, 10.5] },
  "frame.firebird": { art: [9, 15.5, 9, 14.5], content: [28.5, 15.5, 9.5, 14.5] },
};

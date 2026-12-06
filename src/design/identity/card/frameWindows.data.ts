/**
 * Each frame's inner window (stage 6), [top, right, bottom, left] in card units of the 300 × 112 card: `art`, the inside
 * edge of its bars, which the card art is clipped to; `content`, clear of its centred plates and tabs too, which the
 * card's avatar, text and pins keep inside. Measured from today's drawings by bun scripts/card-frame-windows.ts
 * (do not edit by hand; card-art-fit-check measures again).
 */
export const FRAME_WINDOWS: Record<string, { art: readonly [number, number, number, number]; content: readonly [number, number, number, number] }> = {
  "frame.plain": { art: [8.5, 9, 10, 9.5], content: [8.5, 9, 10, 9.5] },
  "frame.bronze": { art: [10.5, 10.5, 9.5, 10.5], content: [10.5, 10.5, 10, 10.5] },
  "frame.silver": { art: [11, 11.5, 10, 11], content: [11, 11.5, 10, 11] },
  "frame.gold": { art: [10.5, 10.5, 12.5, 12], content: [10.5, 10.5, 12.5, 12] },
  "frame.obsidian": { art: [12, 12, 12, 12], content: [12, 12, 12, 12] },
  "frame.diamond": { art: [11, 10.5, 13, 12.5], content: [11, 10.5, 13, 12.5] },
  "frame.founding": { art: [8.5, 9.5, 8.5, 9.5], content: [10.5, 10.5, 8.5, 10.5] },
  "frame.top-500": { art: [11.5, 11.5, 11.5, 11.5], content: [23, 11.5, 15, 11.5] },
  "frame.neon-circuit": { art: [11.5, 12, 13.5, 12.5], content: [11.5, 12, 13.5, 12.5] },
  "frame.s1-spark": { art: [8.5, 8.5, 8.5, 8.5], content: [8.5, 8.5, 15, 8.5] },
  "frame.s1-charge": { art: [8.5, 8.5, 8.5, 8.5], content: [8.5, 8.5, 15, 8.5] },
  "frame.s1-volt": { art: [8.5, 8.5, 8.5, 8.5], content: [8.5, 8.5, 15, 8.5] },
  "frame.s1-surge": { art: [8.5, 8.5, 8.5, 8.5], content: [8.5, 8.5, 15, 8.5] },
  "frame.s1-storm": { art: [8.5, 8.5, 8.5, 8.5], content: [8.5, 8.5, 15, 8.5] },
  "frame.s1-lightning": { art: [8.5, 8.5, 8.5, 8.5], content: [8.5, 8.5, 15, 8.5] },
  "frame.s1-top-500": { art: [8.5, 8.5, 8.5, 8.5], content: [8.5, 8.5, 15, 8.5] },
};

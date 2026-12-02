/**
 * Each card art's focus point (stage 6), as a share of its 300 × 112 box: the part of the art a crop keeps in view.
 * Starting points measured from each art's detail centre (the busiest columns and rows, in Chromium); PR 3 checks each by
 * hand as the arts are redrawn. cropFor() in rules.ts reads them.
 *
 * `deep`: a bright art the mini card's light fade can't hold text over at 4.5:1 (card-art-fit-check), so it takes the
 * deeper fade behind the text column. PR 3's redraws revisit each.
 */
export const CARD_ART_FOCUS: Record<string, { x: number; y: number; deep?: boolean }> = {
  "card-art.joulz-navy": { x: 0.52, y: 0.52 },
  "card-art.bolt-stripes": { x: 0.53, y: 0.5 },
  "card-art.grid": { x: 0.5, y: 0.48 },
  "card-art.waves": { x: 0.5, y: 0.52 },
  "card-art.hexes": { x: 0.5, y: 0.49 },
  "card-art.circuit": { x: 0.64, y: 0.55 },
  "card-art.dots": { x: 0.51, y: 0.5 },
  "card-art.sunburst": { x: 0.5, y: 0.58 },
  "card-art.tier.spark": { x: 0.61, y: 0.5 },
  "card-art.tier.charge": { x: 0.61, y: 0.5 },
  "card-art.tier.volt": { x: 0.58, y: 0.51 },
  "card-art.tier.surge": { x: 0.57, y: 0.5 },
  "card-art.tier.storm": { x: 0.56, y: 0.5 },
  "card-art.tier.lightning": { x: 0.55, y: 0.51 },
  "card-art.tier.top-500": { x: 0.54, y: 0.51, deep: true },
  "card-art.crimson": { x: 0.51, y: 0.52 },
  "card-art.royal": { x: 0.5, y: 0.49 },
  "card-art.emerald": { x: 0.53, y: 0.47, deep: true },
  "card-art.sunset": { x: 0.53, y: 0.73, deep: true },
  "card-art.galaxy": { x: 0.47, y: 0.49 },
  "card-art.lava": { x: 0.49, y: 0.61 },
  "card-art.neon-city": { x: 0.49, y: 0.66 },
  "card-art.gold-circuit": { x: 0.48, y: 0.36 },
  "card-art.aurora": { x: 0.49, y: 0.46, deep: true },
  "card-art.diamond-plate": { x: 0.62, y: 0.48, deep: true },
  "card-art.frost": { x: 0.66, y: 0.49 },
  "card-art.neon-wave": { x: 0.5, y: 0.52 },
  "card-art.static": { x: 0.5, y: 0.49 },
  "card-art.grid-runner": { x: 0.54, y: 0.62 },
  "card-art.neon-pulse": { x: 0.69, y: 0.53, deep: true },
  "card-art.neon-skyline": { x: 0.53, y: 0.48, deep: true },
  "card-art.neon-circuit": { x: 0.52, y: 0.51, deep: true },
};

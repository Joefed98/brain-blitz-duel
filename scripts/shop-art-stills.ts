/**
 * Where an item's shop and Customise pictures are cut from (scripts/shop-previews.ts, scripts/look-previews.ts): the
 * still of its rebuilt art when it has one (docs/design/shop-art-dec24/stills/<id>.webp, the shop art build, 24 Dec
 * 2026: a skin photographed in its game by scripts/shots/skin-stills.ts, anything else drawn by the app's own code by
 * scripts/shots/shop-stills.ts), otherwise its approved wave-2 still, which stays as it was signed.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

export const STILLS_DIR = "docs/design/shop-art-dec24/stills";

export function stillOf(item: { id: string; png: string }): string {
  const own = join(STILLS_DIR, `${item.id}.webp`);
  return existsSync(own) ? own : join("docs/art/wave-2", item.png);
}

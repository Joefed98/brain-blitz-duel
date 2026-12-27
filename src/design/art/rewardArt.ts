/**
 * The badge and emblem renders (S5 step 2, PR B): Blender renders of the approved art in public/identity/, each URL
 * carrying its file's content hash. A piece without a render answers null, and its caller draws the approved SVG.
 */
import { BADGE_ART, EMBLEM_ART } from "./rewardArt.data";

export const BADGE_ART_DIR = "/identity/badges";
export const EMBLEM_ART_DIR = "/identity/emblems";

/**
 * The emblem render's box in the shield's units (EMBLEM_BOX is -10 -14 140 164): room round the shield for the
 * glow, rays and wings, drawn with overflow visible so the layout box stays the shield's.
 */
export const EMBLEM_ART_BOX = { x: -40, y: -40, w: 200, h: 230 } as const;

/** A badge's render, or null. */
export function badgeRender(slug: string): string | null {
  const hash = BADGE_ART[slug];
  return hash ? `${BADGE_ART_DIR}/${slug}.webp?v=${hash}` : null;
}

/** A tier emblem's render ("spark" … "lightning", or "top500"), or null. */
export function emblemRender(tier: string): string | null {
  const hash = EMBLEM_ART[tier];
  return hash ? `${EMBLEM_ART_DIR}/${tier}.webp?v=${hash}` : null;
}

/** The Top 500 emblem: its render, else the approved 28 px SVG. */
export function top500EmblemUrl(): string {
  return emblemRender("top500") ?? "/art/emblems/top-500.svg";
}

/** Keep the legendary colours visible even in a bronze frame, on screen and in shares. */
export function cardPinTint(slug: string, frameTint: string): string {
  return slug === "lightning-strikes" || slug === "top-500" ? "none" : frameTint;
}

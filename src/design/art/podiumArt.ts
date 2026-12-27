import { prizeUrl, type PodiumFamily } from "./prizes";
/**
 * The podium blocks (S5 lane E, PR C; Joe's option (b), 29 Nov 2026): one Blender render per place, gold, silver and
 * bronze, with a recessed panel for the player's name and total and the bolt engraved at the right end. A place without
 * a render answers null, and `PodiumBlock` draws today's flat step in its place.
 */
import { PODIUM_ART, PODIUM_ART_SIZE } from "./trophyArt.data";

export const PODIUM_ART_DIR = "/identity/podium";

/** The block for a place (1 to 3): its URL with the file's hash and its pixel size, or null. */
export function podiumRender(place: number, family: PodiumFamily = "regalia"): { href: string; width: number; height: number } | null {
  const hash = PODIUM_ART[String(place)];
  const size = PODIUM_ART_SIZE[String(place)];
  const href = family === "regalia" ? `${PODIUM_ART_DIR}/${place}.webp?v=${hash}` : prizeUrl(`podium-${family}-${place}`);
  return hash && size && href ? { href, width: size[0], height: size[1] } : null;
}

import { prizeUrl, type CupFamily, type MedalFamily } from "./prizes";
/**
 * The trophy, medal, podium, award and Captain Joulz renders (S5 lane E, PR C): Blender renders of the approved art in
 * public/identity/, each URL carrying its file's content hash. A piece without a render answers null, and its caller
 * draws the approved flat art (the SVG markup, the public/art SVG), which stays in place. The podium blocks are in
 * podiumArt.ts.
 */
import { AWARD_ART, CAPTAIN_RENDER_ART, MEDAL_ART, TROPHY_ART } from "./trophyArt.data";

export const TROPHY_ART_DIR = "/identity/trophies";
export const MEDAL_ART_DIR = "/identity/medals";
export const AWARD_ART_DIR = "/identity/awards";
export const CAPTAIN_RENDER_DIR = "/identity/captain";

const url = (dir: string, table: Readonly<Record<string, string>>, name: string): string | null => {
  const hash = table[name];
  return hash ? `${dir}/${name}.webp?v=${hash}` : null;
};

/** A trophy's render ("bronze" | "silver" | "gold" | "championship"), drawn in the approved TROPHY_BOX, or null. */
export const trophyRender = (kind: string, family: CupFamily = "flight") =>
  family === "flight" ? url(TROPHY_ART_DIR, TROPHY_ART, kind) : prizeUrl(`cup-${family}-${kind}`);

/** A medal's render ("gold" | "silver" | "bronze"), drawn in the approved MEDAL_BOX, or null. */
export const medalRender = (metal: string, family: MedalFamily = "velocity") =>
  family === "velocity" ? url(MEDAL_ART_DIR, MEDAL_ART, metal) : prizeUrl(`medal-${family}-${metal}`);

/** A podium award's medallion ("fastest" | "perfect" | "comeback" | "close"), or null. */
export const awardRender = (id: string) => url(AWARD_ART_DIR, AWARD_ART, id);

/** Captain Joulz's render ("ready" | "win"), in the approved art's own box, or null. */
export const captainRender = (pose: string) => url(CAPTAIN_RENDER_DIR, CAPTAIN_RENDER_ART, pose);

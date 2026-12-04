/**
 * Other players' ghosts on a course game's world (stage 3 PR 4, 4 Dec 2026; display only). The live stage hands the renderer
 * the ghosts to draw through `setCourseGhostSource` (the room's live channel and a rated match's recorded run, through
 * src/lib/live/ghosts.ts); each renderer asks `courseGhostsNow()` once a frame and draws each at its own world position. A
 * ghost is a translucent disc in its player's colour with a name tag above ("Ghost" for a recorded run): nothing collides with
 * it, and it never covers the player's own figure (drawn under it).
 *
 * Absent by default: with no source set (practice, a replay, a reveal, a tile, an intro demo, any test) the list is empty and
 * a renderer draws exactly what it drew before (skins-default-check).
 */
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface CourseGhostView {
  key: string;
  name: string;
  colour: string;
  gx: number;
  gy: number;
  recorded: boolean;
}

let source: (() => readonly CourseGhostView[]) | null = null;

/** The live stage sets (and on unmount clears) where its ghosts come from. */
export function setCourseGhostSource(fn: (() => readonly CourseGhostView[]) | null): void {
  source = fn;
}

const NONE: readonly CourseGhostView[] = [];

/** The ghosts to draw this frame; empty without a source. */
export function courseGhostsNow(): readonly CourseGhostView[] {
  if (!source) return NONE;
  try {
    return source();
  } catch {
    return NONE;
  }
}

/** At most this many ghosts are drawn (the nearest to the player), as Apex draws its three nearest. */
export const COURSE_GHOSTS_SHOWN = 3;

/** The `COURSE_GHOSTS_SHOWN` ghosts nearest (x, y), in the order given. */
export function nearestCourseGhosts<T extends { gx: number; gy: number }>(list: readonly T[], x: number, y: number): T[] {
  if (list.length <= COURSE_GHOSTS_SHOWN) return [...list];
  const d = (g: T) => (g.gx - x) ** 2 + (g.gy - y) ** 2;
  const keep = new Set([...list].sort((a, b) => d(a) - d(b)).slice(0, COURSE_GHOSTS_SHOWN));
  return list.filter((g) => keep.has(g));
}

/** How a ghost is drawn: its body at this alpha, its outline and name tag clearer. */
export const GHOST_ALPHA = 0.42;
const TAG_FONT_PX = 12;
/** A recorded run's ghost has no player colour: a quiet silver. */
export const RECORDED_GHOST_COLOUR = "#C9CCD6";
const OUTLINE = "rgba(238,242,255,0.75)";
const TAG_BACK = "rgba(9,13,26,0.72)";
const TAG_TEXT = "#EEF2FF";

/**
 * One ghost at screen point (x, y) in the renderer's current transform, as a disc of radius `r` (the player's own body size),
 * its name above it. `scale` is the transform's px per world unit when the renderer draws in world units, so the tag stays
 * 12 px tall on screen. The tag is kept between 0 and `worldW`, so a ghost at the world's edge keeps its whole name.
 */
export function drawCourseGhost(ctx: Ctx, x: number, y: number, r: number, ghost: CourseGhostView, worldW = Infinity, scale = 1): void {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !(r > 0)) return;
  const colour = ghost.recorded ? RECORDED_GHOST_COLOUR : ghost.colour;
  ctx.save();
  ctx.globalAlpha = GHOST_ALPHA;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 1.5 / scale;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  const name = ghost.name.trim().slice(0, 16);
  if (name) {
    const px = TAG_FONT_PX / scale;
    ctx.font = `700 ${px}px Archivo, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(name).width + 10 / scale;
    const h = px + 6 / scale;
    const ty = y - r - h / 2 - 4 / scale;
    const tx = Number.isFinite(worldW) ? Math.min(worldW - w / 2, Math.max(w / 2, x)) : x;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = TAG_BACK;
    ctx.beginPath();
    ctx.roundRect(tx - w / 2, ty - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = TAG_TEXT;
    ctx.fillText(name, tx, ty + 0.5 / scale);
  }
  ctx.restore();
}

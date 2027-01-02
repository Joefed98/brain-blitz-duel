/**
 * Other players' ghosts on a course game's world (stage 3 PR 4, 4 Dec 2026; display only). The live stage hands the renderer
 * the ghosts to draw through `setCourseGhostSource` (the room's live channel and a rated match's recorded run, through
 * src/lib/live/ghosts.ts); each renderer asks `courseGhostsNow()` once a frame and draws each at its own world position. A
 * ghost is the game's own figure (the player's rig and pose) tinted in its player's colour at 40 % opacity, with a name tag above
 * ("Ghost", in silver, for a recorded run): nothing collides with it, and it never covers the player's own figure (drawn under it).
 *
 * Absent by default: with no source set (practice, a replay, a reveal, a tile, an intro demo, any test) the list is empty and
 * a renderer draws exactly what it drew before (skins-default-check).
 */
import { characterOf, withCharacter } from "./cast/cast";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface CourseGhostView {
  key: string;
  name: string;
  colour: string;
  /** Who the player plays as in the Captain's place (a catalogue item id; absent: him). */
  character?: string | null;
  gx: number;
  gy: number;
  recorded: boolean;
  /** In a live race (live/games/race/): the whole of their run, drawn pose and all. The source has chosen who is drawn already. */
  run?: object;
  /** And where they have just been, oldest first: runs again, a few ticks apart. */
  past?: readonly object[];
  /** Its name goes under it: the rival just behind, so that two side by side never write over each other. */
  under?: boolean;
}

let source: (() => readonly CourseGhostView[]) | null = null;
let atMost = 0;

/** The live stage sets (and on unmount clears) where its ghosts come from. `most`: in a live race, how many there will ever be at once. */
export function setCourseGhostSource(fn: (() => readonly CourseGhostView[]) | null, most = 0): void {
  source = fn;
  atMost = fn ? most : 0;
}
/** How many rivals a live race will draw at most (0: this is no live race), for a world that builds them before it starts. */
export const courseGhostsMost = (): number => atMost;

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
export function nearestCourseGhosts<T extends { gx: number; gy: number; run?: object }>(list: readonly T[], x: number, y: number): T[] {
  if (list.length <= COURSE_GHOSTS_SHOWN || list[0]?.run) return [...list];
  const d = (g: T) => (g.gx - x) ** 2 + (g.gy - y) ** 2;
  const keep = new Set([...list].sort((a, b) => d(a) - d(b)).slice(0, COURSE_GHOSTS_SHOWN));
  return list.filter((g) => keep.has(g));
}

/** How a ghost is drawn: the game's own figure, tinted in its player's colour, at this opacity, under the player's own figure. */
export const GHOST_ALPHA = 0.4;
/** In a live race the rivals are the game, so they are drawn stronger. */
export const RACE_GHOST_ALPHA = 0.62;
export const ghostAlpha = (ghost: CourseGhostView): number => (ghost.run ? RACE_GHOST_ALPHA : GHOST_ALPHA);
/** How strongly the player's colour washes over the figure's own colours (its shading stays readable). */
export const GHOST_TINT = 0.6;
/** The name tag's height in screen pixels (Joe, 4 Dec 2026: 10 px or more). */
export const GHOST_TAG_PX = 11;
/** A recorded run's ghost has no player colour: a quiet silver. */
export const RECORDED_GHOST_COLOUR = "#C9CCD6";
const TAG_BACK = "rgba(9,13,26,0.72)";
const TAG_TEXT = "#EEF2FF";

/** The box the figure is drawn in (the renderer's current units), used to size the tint layer and place the tag. */
export interface GhostBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

let layer: { canvas: HTMLCanvasElement | OffscreenCanvas; ctx: Ctx } | null = null;

function tintLayer(w: number, h: number): { canvas: HTMLCanvasElement | OffscreenCanvas; ctx: Ctx } | null {
  if (!layer) {
    let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;
    if (typeof OffscreenCanvas !== "undefined") canvas = new OffscreenCanvas(w, h);
    else if (typeof document !== "undefined") canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const c = canvas?.getContext("2d") as Ctx | null | undefined;
    if (!canvas || !c) return null;
    layer = { canvas, ctx: c };
  }
  if (layer.canvas.width < w) layer.canvas.width = w;
  if (layer.canvas.height < h) layer.canvas.height = h;
  return layer;
}

/**
 * One ghost: `paint` draws the game's own figure (the same rig the player is drawn with) in the renderer's current
 * transform, inside `box`. It is drawn on a small layer, washed in the ghost's colour (silver for a recorded run) and laid
 * on the frame at GHOST_ALPHA; its name goes above `box`, kept between 0 and `worldW`. `scale` is the transform's screen
 * pixels per unit where the renderer draws in other units, so the tag stays GHOST_TAG_PX tall on screen. Where there is no
 * offscreen canvas (a Node check without one) the figure is drawn faded with no tint.
 */
export function drawGhostFigure(ctx: Ctx, ghost: CourseGhostView, box: GhostBox, paint: (c: CanvasRenderingContext2D) => void, worldW = Infinity, scale = 1): void {
  // Theirs, never the player's own character, whose frame this is.
  const figure = (c: CanvasRenderingContext2D): void => withCharacter(characterOf(ghost.character), () => paint(c));
  if (![box.x, box.y, box.w, box.h].every(Number.isFinite)) return;
  const colour = ghost.recorded ? RECORDED_GHOST_COLOUR : ghost.colour;
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const pad = 3;
  if (m) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [px, py] of [[box.x - pad, box.y - pad], [box.x + box.w + pad, box.y - pad], [box.x - pad, box.y + box.h + pad], [box.x + box.w + pad, box.y + box.h + pad]] as const) {
      xs.push(m.a * px + m.c * py + m.e);
      ys.push(m.b * px + m.d * py + m.f);
    }
    const cw = ctx.canvas?.width ?? Infinity;
    const ch = ctx.canvas?.height ?? Infinity;
    const rx = Math.max(0, Math.floor(Math.min(...xs)));
    const ry = Math.max(0, Math.floor(Math.min(...ys)));
    const w = Math.min(cw, Math.ceil(Math.max(...xs))) - rx;
    const h = Math.min(ch, Math.ceil(Math.max(...ys))) - ry;
    if (w <= 0 || h <= 0) return;
    const l = tintLayer(w, h);
    if (l) {
      const c = l.ctx;
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      c.setTransform(m.a, m.b, m.c, m.d, m.e - rx, m.f - ry);
      figure(c as CanvasRenderingContext2D);
      c.restore();
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-atop";
      c.globalAlpha = GHOST_TINT;
      c.fillStyle = colour;
      c.fillRect(0, 0, w, h);
      c.restore();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = ghostAlpha(ghost);
      ctx.drawImage(l.canvas as CanvasImageSource, 0, 0, w, h, rx, ry, w, h);
      ctx.restore();
      drawGhostTag(ctx, ghost, box, worldW, scale);
      return;
    }
  }
  ctx.save();
  ctx.globalAlpha = ghostAlpha(ghost);
  figure(ctx as CanvasRenderingContext2D);
  ctx.restore();
  drawGhostTag(ctx, ghost, box, worldW, scale);
}

/** The ghost's name above its box (under it for `under`), on a dark pill, GHOST_TAG_PX tall on screen. */
export function drawGhostTag(ctx: Ctx, ghost: CourseGhostView, box: GhostBox, worldW = Infinity, scale = 1): void {
  const name = ghost.name.trim().slice(0, 16);
  if (!name) return;
  ctx.save();
  const px = GHOST_TAG_PX / scale;
  ctx.font = `700 ${px}px Archivo, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(name).width + 10 / scale;
  const h = px + 6 / scale;
  const x = box.x + box.w / 2;
  const ty = ghost.under && box.h ? box.y + box.h + h / 2 + 3 / scale : box.y - h / 2 - 3 / scale;
  const tx = Number.isFinite(worldW) ? Math.min(worldW - w / 2, Math.max(w / 2, x)) : x;
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = TAG_BACK;
  ctx.beginPath();
  ctx.roundRect(tx - w / 2, ty - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = TAG_TEXT;
  ctx.fillText(name, tx, ty + 0.5 / scale);
  ctx.restore();
}

/** The line a rival has just taken, in the renderer's current transform: brightest at their heels, gone by its end. */
export function drawGhostPath(ctx: Ctx, ghost: CourseGhostView, points: readonly { x: number; y: number }[], width: number): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = ghost.colour;
  const PIECES = 5;
  for (let i = 0; i < PIECES; i++) {
    const [a, b] = [Math.floor(((points.length - 1) * i) / PIECES), Math.floor(((points.length - 1) * (i + 1)) / PIECES)];
    if (b <= a) continue;
    ctx.globalAlpha = 0.1 + (0.38 * (i + 1)) / PIECES;
    ctx.lineWidth = width * (0.45 + (0.55 * (i + 1)) / PIECES);
    ctx.beginPath();
    ctx.moveTo(points[a]!.x, points[a]!.y);
    for (let k = a + 1; k <= b; k++) ctx.lineTo(points[k]!.x, points[k]!.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** A named rival who is off the screen: an arrowhead in their colour at its edge, pointing to them, and their name beside it. `at` is on the edge; (dx, dy) points out. */
export function drawGhostEdge(ctx: Ctx, ghost: CourseGhostView, at: { x: number; y: number }, dx: number, dy: number, scale = 1): void {
  const name = ghost.name.trim().slice(0, 16);
  if (!name) return;
  const u = 1 / scale;
  ctx.save();
  ctx.font = `700 ${GHOST_TAG_PX * u}px Archivo, system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  const w = ctx.measureText(name).width + 12 * u;
  const h = (GHOST_TAG_PX + 7) * u;
  // The name sits inside the arrowhead: beside it at a side, under or over it at the top and the foot.
  const side = Math.abs(dx) > Math.abs(dy);
  const cx = at.x - Math.sign(dx) * (side ? 13 * u + w / 2 : 0);
  const cy = at.y - (side ? 0 : Math.sign(dy) * (13 * u + h / 2));
  ctx.fillStyle = ghost.colour;
  ctx.beginPath();
  if (side) {
    const s = Math.sign(dx);
    ctx.moveTo(at.x - s * 2 * u, at.y);
    ctx.lineTo(at.x - s * 11 * u, at.y - 7 * u);
    ctx.lineTo(at.x - s * 11 * u, at.y + 7 * u);
  } else {
    const s = Math.sign(dy);
    ctx.moveTo(at.x, at.y - s * 2 * u);
    ctx.lineTo(at.x - 7 * u, at.y - s * 11 * u);
    ctx.lineTo(at.x + 7 * u, at.y - s * 11 * u);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = TAG_BACK;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = TAG_TEXT;
  ctx.fillText(name, cx, cy + 0.5 * u);
  ctx.restore();
}

/** A live rival in a flat picture with no figure of its own to lend them: a bead in their colour, and their name over it. */
export function drawGhostBead(ctx: Ctx, ghost: CourseGhostView, x: number, y: number, r: number): void {
  if (!(r > 0.4) || !Number.isFinite(x + y)) return;
  ctx.save();
  ctx.globalAlpha = RACE_GHOST_ALPHA;
  ctx.fillStyle = ghost.colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = TAG_TEXT;
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.stroke();
  ctx.restore();
  drawGhostTag(ctx, ghost, { x: x - r, y: y - r, w: r * 2, h: r * 2 });
}
/** The rivals of a live race, in a picture that draws no other ghosts. */
export const liveRivalsNow = <R extends object>(): (CourseGhostView & { run: R })[] => courseGhostsNow().filter((g): g is CourseGhostView & { run: R } => !!g.run);

const headings = new Map<string, { gx: number; gy: number; a: number }>();

/** A ghost's heading (radians) from how it last moved, for figures that point along their flight (Orbit's rocket). */
export function ghostHeading(ghost: CourseGhostView, still = -Math.PI / 2): number {
  const last = headings.get(ghost.key);
  let a = last?.a ?? still;
  if (last) {
    const dx = ghost.gx - last.gx;
    const dy = ghost.gy - last.gy;
    if (dx * dx + dy * dy > 4) a = Math.atan2(dy, dx);
    else return a;
  }
  if (headings.size > 32) headings.clear();
  headings.set(ghost.key, { gx: ghost.gx, gy: ghost.gy, a });
  return a;
}

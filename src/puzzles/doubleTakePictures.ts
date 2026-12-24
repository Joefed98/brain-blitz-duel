/**
 * Double Take's scenes as pictures (docs/build-dec-2026/assets-needed/attention.md): a painted scene is one 1200 × 1290
 * base and a small patch a change, laid over it at a fixed place; until a scene's files are all there it is drawn in code
 * (doubleTakeScenes.ts), as it always was. Everything here is in world units (doubleTakePainted.ts). Display only.
 */
import { paintedSet, type PaintedKind, type PaintedSet } from "@/components/puzzles/attention/paintedSet";
import { PAINT_CELL, PAINT_COLS, PAINT_SCENE_IDS, PAINT_SCENES, PAINT_W, PAINT_Y0, PAINT_Y1, paintCellsOf, paintDiff, type PaintDiff, type PaintSceneId } from "@/lib/duel/doubleTakePainted";
import { SCENE_PAINTERS } from "./doubleTakeScenes";

type Ctx = CanvasRenderingContext2D;
export interface Point {
  x: number;
  y: number;
}

const url = (scene: PaintSceneId, name: string) => `/attention/spotdiff/${scene}/${name}.webp`;
const images = new Map<string, HTMLImageElement>();

export const SCENE_SETS: Readonly<Record<PaintSceneId, PaintedSet>> = Object.fromEntries(
  PAINT_SCENE_IDS.map((id) => [id, paintedSet([url(id, "base"), ...PAINT_SCENES[id].diffs.map((d) => url(id, d.id))], images)]),
) as Record<PaintSceneId, PaintedSet>;

/** Where a change's patch lies: round the tap squares it covers, so nothing changes where a tap would not count. */
export function patchRect(scene: PaintSceneId, d: PaintDiff): { x: number; y: number; w: number; h: number } {
  // The market's moon sits on the top edge of the tap grid: its patch reaches above it, over plain sky.
  if (scene === "market" && d.id === "moon") return { x: 320, y: -20, w: 60, h: 60 };
  const cells = paintCellsOf(d);
  const cols = cells.map((c) => c % PAINT_COLS);
  const rows = cells.map((c) => Math.floor(c / PAINT_COLS));
  const x = Math.min(...cols) * PAINT_CELL;
  const y = Math.min(...rows) * PAINT_CELL;
  return { x, y, w: (Math.max(...cols) + 1) * PAINT_CELL - x, h: (Math.max(...rows) + 1) * PAINT_CELL - y };
}

/** The lights the finishes throw: the lamp that looks for what was missed, and the one that rises over a win. */
export const SCENE_LIGHTS: Readonly<Record<PaintSceneId, { lamp: Point; sun: Point; horizon: number }>> = {
  harbour: { lamp: { x: 52, y: 52 }, sun: { x: 288, y: 121 }, horizon: 149 },
  market: { lamp: { x: 214, y: 92 }, sun: { x: 214, y: 92 }, horizon: 150 },
  camp: { lamp: { x: 232, y: 184 }, sun: { x: 232, y: 184 }, horizon: 150 },
};

/** A wedge of light from a point: brightest at the point, gone at its end. */
export function wedge(g: Ctx, from: Point, angle: number, spread: number, length: number, rgb: string, alpha: number, start = 2): void {
  if (alpha <= 0) return;
  g.save();
  g.translate(from.x, from.y);
  g.rotate(angle);
  const fill = g.createLinearGradient(0, 0, length, 0);
  fill.addColorStop(0, `rgba(${rgb},${alpha})`);
  fill.addColorStop(0.55, `rgba(${rgb},${alpha * 0.55})`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(0, -start);
  g.lineTo(length, -length * Math.tan(spread));
  g.lineTo(length, length * Math.tan(spread));
  g.lineTo(0, start);
  g.closePath();
  g.fill();
  g.restore();
}

/** The same wedge with a soft edge: a narrow heart and wider, fainter ones round it. `falls`: its strength at 0, a third, two thirds and the end. */
export function softWedge(g: Ctx, from: Point, angle: number, spread: number, length: number, rgb: string, alpha: number, falls: readonly [number, number, number, number], start = 2): void {
  if (alpha <= 0) return;
  g.save();
  g.translate(from.x, from.y);
  g.rotate(angle);
  const layers = 6;
  const fill = g.createLinearGradient(0, 0, length, 0);
  falls.forEach((f, i) => fill.addColorStop(i / 3, `rgba(${rgb},${1 - Math.pow(1 - Math.min(0.98, f * alpha), 1 / layers)})`));
  g.fillStyle = fill;
  for (let i = 0; i < layers; i++) {
    const end = length * Math.tan(spread * (0.62 + (0.6 * i) / (layers - 1)));
    g.beginPath();
    g.moveTo(0, -start);
    g.lineTo(length, -end);
    g.lineTo(length, end);
    g.lineTo(0, start);
    g.closePath();
    g.fill();
  }
  g.restore();
}

export function glow(g: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  if (alpha <= 0) return;
  const fill = g.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, `rgba(${rgb},${alpha})`);
  fill.addColorStop(0.35, `rgba(${rgb},${alpha * 0.45})`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A scene with these changes, in world units. */
export function drawScene(g: Ctx, scene: PaintSceneId, changes: readonly string[], kind: PaintedKind): void {
  const base = kind === "painted" ? images.get(url(scene, "base")) : undefined;
  if (!base) {
    SCENE_PAINTERS[scene].paint(g, new Set(changes));
    return;
  }
  g.imageSmoothingQuality = "high";
  g.drawImage(base, 0, PAINT_Y0, PAINT_W, PAINT_Y1 - PAINT_Y0);
  for (const id of changes) {
    const d = paintDiff(scene, id);
    const patch = images.get(url(scene, id));
    if (!d || !patch) continue;
    const r = patchRect(scene, d);
    g.drawImage(patch, r.x, r.y, r.w, r.h);
  }
  // The painted lighthouse is lit but throws no beam of its own: the game's soft one, at rest.
  if (scene === "harbour") {
    const { lamp } = SCENE_LIGHTS.harbour;
    glow(g, lamp.x, lamp.y, 30, "255,226,170", 0.42);
    softWedge(g, lamp, -0.17, 0.082, 300, "255,232,204", 0.62, [1, 0.62, 0.3, 0]);
    softWedge(g, lamp, Math.PI + 0.1, 0.07, 100, "255,232,204", 0.34, [1, 0.7, 0.4, 0]);
  }
}

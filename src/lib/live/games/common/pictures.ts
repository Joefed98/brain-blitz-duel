/** Common Ground's painted pictures on a canvas: each asked for once, and the drawn one in its place until it is there. Display only. */
import { commonGroundGlyph, commonGroundGlyphs, type GlyphColour } from "@/lib/duel/commonGroundSymbols";
import { groundPictureUrl } from "@/puzzles/commonGroundPictures";

const painted = new Map<number, HTMLImageElement | null>();
function file(id: number): HTMLImageElement | null {
  const had = painted.get(id);
  if (had !== undefined) return had?.complete && had.naturalWidth > 0 ? had : null;
  if (typeof Image === "undefined") return null;
  const img = new Image();
  img.onerror = () => painted.set(id, null);
  img.src = groundPictureUrl(id);
  painted.set(id, img);
  return null;
}
/** Every picture there is, so a match's own are there before its first ground. */
export const loadGroundPictures = (): void => commonGroundGlyphs().forEach((_, id) => void file(id));

const colours = new Map<string, string>();
function css(c: GlyphColour, main: GlyphColour): string {
  if (c === "dark" || c === "light") return `color-mix(in srgb, ${css(main, main)} ${c === "dark" ? "42%, black" : "35%, white"})`;
  if (typeof c === "string") return c;
  const name = `--jz-player-${c}`;
  let value = colours.get(name);
  if (!value) colours.set(name, (value = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#8899aa"));
  return value;
}
const INK = "#3B2030";

/** One picture centred on 0, 0, `size` across. */
export function paintPicture(c: CanvasRenderingContext2D, id: number, size: number): void {
  const img = file(id);
  if (img) return c.drawImage(img, -size / 2, -size / 2, size, size);
  const g = commonGroundGlyph(id);
  c.save();
  c.scale(size / 100, size / 100);
  c.translate(-50, -50);
  c.lineJoin = c.lineCap = "round";
  c.strokeStyle = INK;
  c.lineWidth = 5;
  const parts = g.parts.map((p) => ({ path: new Path2D(p.d), fill: css(p.c, g.colour) }));
  for (const p of parts) c.stroke(p.path);
  for (const p of parts) {
    c.fillStyle = p.fill;
    c.fill(p.path);
  }
  for (const d of g.details) {
    const path = new Path2D(d.d);
    if (d.f !== undefined) {
      c.fillStyle = css(d.f, g.colour);
      c.fill(path);
    }
    if (d.s !== undefined) {
      c.strokeStyle = css(d.s, g.colour);
      c.lineWidth = d.w ?? 0;
      c.stroke(path);
    }
  }
  c.restore();
}

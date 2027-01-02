/**
 * A game's sheet of pictures cut from its own 3D figures (scripts/shots/flat-cuts.ts), for its flat view. Asked for the
 * first time it is wanted; null until it has arrived, when the renderer draws its own code figures (and always null where
 * there is no `Image`: a check in Bun, a worker). Handed out decoded, on a canvas. Display only.
 */
export type FlatCut = readonly number[];

/** Told as each sheet arrives: a picture drawn once (a replay's still) draws again with it. */
const waiting = new Set<() => void>();
export function onFlatSheet(tell: () => void): () => void {
  waiting.add(tell);
  return () => void waiting.delete(tell);
}

const sheets = new Map<string, HTMLImageElement | HTMLCanvasElement | null>();
export function flatSheet(url: string): HTMLCanvasElement | null {
  let img = sheets.get(url);
  if (img === undefined) {
    if (typeof Image === "undefined") return null;
    img = new Image();
    img.decoding = "async";
    img.onload = () => {
      for (const tell of waiting) tell();
    };
    img.onerror = () => sheets.set(url, null);
    img.src = url;
    sheets.set(url, img);
  }
  if (img === null || img instanceof HTMLCanvasElement) return img;
  if (!img.complete || !img.naturalWidth) return null;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext("2d")?.drawImage(img, 0, 0);
  sheets.set(url, c);
  return c;
}

/** Draws a cut with its anchor at (x, y), `ppm` px to a metre there; `turn` radians and `flip` left for right about it. */
export function drawCut(ctx: CanvasRenderingContext2D, img: CanvasImageSource, c: FlatCut, x: number, y: number, ppm: number, turn = 0, flip = false): void {
  const [sx, sy, w, h, ax, ay, m] = c as readonly [number, number, number, number, number, number, number];
  const k = ppm / m;
  if (!turn && !flip) {
    ctx.drawImage(img, sx, sy, w, h, x - ax * k, y - ay * k, w * k, h * k);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate(turn);
  ctx.scale(flip ? -k : k, k);
  ctx.drawImage(img, sx, sy, w, h, -ax, -ay, w, h);
  ctx.restore();
}

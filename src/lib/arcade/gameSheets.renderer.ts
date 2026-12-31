/**
 * The rendered pictures of One Match and Tight Fit (public/onematch, public/tightfit) and the light both draw with. Display
 * only: a picture is used once it has decoded; until then (and wherever there is no `Image`, as in the checks' node canvas)
 * the game's own painter draws a plain shape in its place, so nothing waits on a download.
 */
export type SheetImage = HTMLImageElement;

const sheets = new Map<string, SheetImage | null>();

/** The picture at `/<name>.webp` once it has decoded, else null (its load is started). */
export function gameSheet(name: string): SheetImage | null {
  let image = sheets.get(name);
  if (image === undefined) {
    if (typeof Image === "undefined") return null;
    image = new Image();
    image.decoding = "async";
    image.src = `/${name}.webp`;
    sheets.set(name, image);
  }
  return image && image.complete && image.naturalWidth > 0 ? image : null;
}

/** Begin decoding during this game's intro. The canvas can still draw its fallback
 * while a picture loads or if the browser cannot decode it. */
export function preloadGameSheets(names: readonly string[]): void {
  for (const name of names) {
    gameSheet(name);
    void sheets.get(name)?.decode?.().catch(() => undefined);
  }
}

/** How many of these have decoded: a cached layer keyed on it paints again as they arrive. */
export const sheetsReady = (names: readonly string[]): number => names.reduce((n, name) => n + (gameSheet(name) ? 1 : 0), 0);

/** Scripts only: hands a picture in (an @napi-rs/canvas image). The app never calls this. */
export function setGameSheetForShots(name: string, img: { width: number; height: number }): void {
  const el = img as unknown as HTMLImageElement;
  if (el.naturalWidth === undefined) Object.defineProperty(el, "naturalWidth", { value: img.width });
  if (el.complete === undefined) Object.defineProperty(el, "complete", { value: true });
  sheets.set(name, el);
}

const glows = new Map<string, HTMLCanvasElement>();
const GLOW = 64;
function paintGlow(c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.25, `rgba(${rgb},0.5)`);
  g.addColorStop(0.55, `rgba(${rgb},0.14)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
/** A soft round of light (`rgb` as "255,138,43"), added to what is under it. */
export function softGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number): void {
  if (!(alpha > 0.004) || !(r > 0)) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= Math.min(1, alpha);
  if (typeof document === "undefined") paintGlow(ctx, x, y, r, rgb);
  else {
    let sprite = glows.get(rgb);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = GLOW * 2;
      const c = sprite.getContext("2d");
      if (c) paintGlow(c, GLOW, GLOW, GLOW, rgb);
      glows.set(rgb, sprite);
    }
    ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** 0 to 1 from two whole numbers: the fixed scatter of sparks and cracks. */
export function scatter(a: number, b: number): number {
  let h = (Math.imul(a + 17, 0x9e3779b1) ^ Math.imul(b + 101, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 0 to 1 from `from` for `over`, eased in and out. */
export function easeStep(v: number, from: number, over: number): number {
  const t = clamp01((v - from) / over);
  return t * t * (3 - 2 * t);
}

/** Streaks thrown out from a point: `t` 0 to 1 through their flight. */
export function throwSparks(ctx: CanvasRenderingContext2D, x: number, y: number, o: { n: number; r: number; t: number; seed: number; colours: readonly string[]; width?: number; fall?: number; from?: number; spread?: number }): void {
  if (o.t <= 0 || o.t >= 1) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const out = 1 - (1 - o.t) ** 3;
  for (let i = 0; i < o.n; i++) {
    const a = (o.from ?? 0) + (scatter(o.seed, i * 3) - 0.5) * (o.spread ?? Math.PI * 2);
    const reach = o.r * (0.25 + 0.75 * scatter(o.seed, i * 3 + 1));
    const d = reach * out;
    const l = reach * 0.22 * (1 - o.t) + 1;
    const dy = (o.fall ?? 0) * o.t * o.t;
    ctx.globalAlpha = clamp01((1 - o.t) * 1.6);
    ctx.strokeStyle = o.colours[i % o.colours.length]!;
    ctx.lineWidth = (o.width ?? 1.6) * (0.5 + 0.8 * scatter(o.seed, i * 3 + 2)) * (1 - 0.5 * o.t);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * Math.max(0, d - l), y + Math.sin(a) * Math.max(0, d - l) + dy);
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d + dy);
    ctx.stroke();
  }
  ctx.restore();
}

/** The foot of the play area sinks into the dark the page's own strip under it is painted in, so nothing is cut off there. */
export function sinkFoot(ctx: CanvasRenderingContext2D, left: number, right: number, bottom: number, tall = 54, rgb = "3,5,15"): void {
  const g = ctx.createLinearGradient(0, bottom - tall, 0, bottom);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgb(${rgb})`);
  ctx.fillStyle = g;
  ctx.fillRect(left - 8, bottom - tall, right - left + 16, tall + 8);
}
/** The strip under the play area (the scene painted behind it): that same dark. */
export function darkFoot(ctx: CanvasRenderingContext2D, left: number, right: number, bottom: number, tall = 40, rgb = "3,5,15"): void {
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.fillRect(left, bottom - tall, right - left, tall);
}
/** The finish goes down as the box comes up over it, over its last 0.4 s. */
export function dimForBox(ctx: CanvasRenderingContext2D, v: { left: number; right: number; top: number; bottom: number }, seconds: number, fullMs: number, rgb = "3,5,15"): void {
  const k = clamp01((seconds - fullMs / 1000 + 0.4) / 0.4);
  if (k <= 0) return;
  ctx.fillStyle = `rgba(${rgb},${0.62 * k})`;
  ctx.fillRect(v.left - 8, v.top - 8, v.right - v.left + 16, v.bottom - v.top + 16);
  // What stands under the box (a dock, a match) goes nearly out.
  const from = v.top + (v.bottom - v.top) * 0.72;
  const foot = ctx.createLinearGradient(0, from, 0, v.top + (v.bottom - v.top) * 0.82);
  foot.addColorStop(0, `rgba(${rgb},0)`);
  foot.addColorStop(1, `rgba(${rgb},${0.8 * k})`);
  ctx.fillStyle = foot;
  ctx.fillRect(v.left - 8, from, v.right - v.left + 16, v.bottom - from + 8);
}

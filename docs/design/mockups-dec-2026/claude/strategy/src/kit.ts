/** Small canvas helpers the Strategy mockups share: art, light, shapes and the app's one font. */
const ART = import.meta.glob("./art/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const cache = new Map<string, Promise<HTMLImageElement>>();

export function art(name: string): Promise<HTMLImageElement> {
  let p = cache.get(name);
  if (!p) {
    p = new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => no(new Error(`no art ${name}`));
      const url = ART[`./art/${name}.webp`];
      if (!url) no(new Error(`no art ${name}`));
      else i.src = url;
    });
    cache.set(name, p);
  }
  return p;
}
/** Loads a set of pictures by name. */
export async function arts<T extends string>(
  names: readonly T[],
): Promise<Record<T, HTMLImageElement>> {
  const got = await Promise.all(names.map(art));
  return Object.fromEntries(names.map((n, i) => [n, got[i]!])) as Record<T, HTMLImageElement>;
}

export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};

/** A seeded stream of 0..1 (every picture is the same picture each time). */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

export function vgrad(c: Ctx, y0: number, y1: number, ...stops: string[]): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}

/** A soft round light added to what is under it. */
export function glow(
  c: Ctx,
  x: number,
  y: number,
  r: number,
  hex: string,
  a = 1,
  mode: GlobalCompositeOperation = "lighter",
): void {
  c.save();
  c.globalCompositeOperation = mode;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [t, k] of [
    [0, 1],
    [0.18, 0.72],
    [0.4, 0.34],
    [0.7, 0.08],
    [1, 0],
  ] as const)
    g.addColorStop(t, rgba(hex, a * k));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

/** A beam of light from one point to another: a soft body and a white-hot core. */
export function beam(
  c: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  w: number,
  hex: string,
  a = 1,
): void {
  c.save();
  c.globalCompositeOperation = "lighter";
  c.lineCap = "round";
  for (const [k, al, col] of [
    [3.4, 0.1, hex],
    [2.2, 0.18, hex],
    [1.2, 0.42, hex],
    [0.42, 0.95, "#FFFFFF"],
  ] as const) {
    c.strokeStyle = rgba(col, al * a);
    c.lineWidth = w * k;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
  c.restore();
}

/** A four-point glint. */
export function glint(c: Ctx, x: number, y: number, r: number, a = 1, hex = "#FFFFFF"): void {
  c.save();
  c.globalCompositeOperation = "lighter";
  glow(c, x, y, r * 0.75, hex, 0.5 * a);
  c.fillStyle = rgba("#FFFFFF", a);
  c.beginPath();
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4,
      q = k % 2 ? r * 0.09 : r;
    c.lineTo(x + Math.cos(ang) * q, y + Math.sin(ang) * q);
  }
  c.closePath();
  c.fill();
  c.restore();
}

export function img(
  c: Ctx,
  i: CanvasImageSource & { width: number; height: number },
  cx: number,
  cy: number,
  w: number,
  h = (w * i.height) / i.width,
  turn = 0,
  alpha = 1,
): void {
  c.save();
  c.globalAlpha *= alpha;
  c.translate(cx, cy);
  if (turn) c.rotate(turn);
  c.drawImage(i, -w / 2, -h / 2, w, h);
  c.restore();
}

/** The app's one font. */
export function text(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  fill = "#EEF2FF",
  align: CanvasTextAlign = "center",
  weight = 800,
): void {
  c.save();
  c.font = `${weight} ${size}px Archivo`;
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  c.fillStyle = fill;
  c.fillText(s, x, y);
  c.restore();
}

export function shadow(c: Ctx, hex: string, blur: number, dy: number, draw: () => void): void {
  c.save();
  const k = c.getTransform().a;
  c.shadowColor = hex;
  c.shadowBlur = blur * k;
  c.shadowOffsetY = dy * k;
  draw();
  c.restore();
}

export function offscreen(w: number, h: number, ratio: number): [HTMLCanvasElement, Ctx] {
  const e = document.createElement("canvas");
  e.width = Math.round(w * ratio);
  e.height = Math.round(h * ratio);
  const c = e.getContext("2d")!;
  c.scale(ratio, ratio);
  c.imageSmoothingQuality = "high";
  return [e, c];
}

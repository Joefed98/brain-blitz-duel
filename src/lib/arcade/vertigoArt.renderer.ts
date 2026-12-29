/**
 * Vertigo's signed look, the pictures (the December 2026 looks build; docs/design/signed-dec-2026/vertigo): the sky, the
 * mountains, the valley, the paving, the islands, the gate and the steel ball, each photographed from the mockup's own
 * models and light (docs/design/game-art/action/vertigo). vertigoStone.renderer.ts lays them in the world.
 *
 * Display only. A picture is asked for the first time it is wanted; until it arrives, and where there is no `Image` (a
 * check in Bun), the callers paint plain shapes.
 */
import { ACTION_ART } from "./actionArt.data";

type Ctx = CanvasRenderingContext2D;
export type VgSheet = "sky" | "range" | "valley" | "paving" | "gate" | "grille" | "isles" | "kit";
const SHEETS: readonly VgSheet[] = ["sky", "range", "valley", "paving", "gate", "grille", "isles", "kit"];

export type VgPicture = HTMLCanvasElement | HTMLImageElement;
const images = new Map<VgSheet, VgPicture | null>();
const waiting = new Set<() => void>();
let version = 0;
const arrived = () => {
  version++;
  for (const tell of waiting) tell();
};
/** Rises as pictures arrive: a picture drawn once is drawn again with them. */
export const vertigoArtVersion = (): number => version;
/** Called as each picture arrives. Returns its undo. */
export function onVertigoArt(tell: () => void): () => void {
  waiting.add(tell);
  return () => waiting.delete(tell);
}
/**
 * A loaded sheet kept as a canvas: a browser scales a picture file's piece afresh for every new size it is drawn at, and
 * here every piece is a new size on every frame.
 */
function kept(img: HTMLImageElement): VgPicture {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d");
  g?.drawImage(img, 0, 0);
  return g ? c : img;
}
/** A sheet once it has loaded, else null (its load is started). */
export function vgImage(name: VgSheet): VgPicture | null {
  if (!images.has(name)) {
    if (typeof Image === "undefined") return null;
    images.set(name, null);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      images.set(name, kept(img));
      arrived();
    };
    img.onerror = arrived;
    img.src = `/action/vertigo/${name}.webp?v=${ACTION_ART[`vertigo/${name}`]}`;
  }
  return images.get(name) ?? null;
}
export function preloadVertigoArt(): void {
  for (const n of SHEETS) vgImage(n);
}
/** Resolves once every picture has loaded or failed (at most four seconds). */
export function vertigoArtReady(): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  let left = SHEETS.filter((n) => !vgImage(n)).length;
  if (!left) return Promise.resolve();
  return new Promise((done) => {
    const undo = onVertigoArt(() => {
      if (--left <= 0) finish();
    });
    const timer = setTimeout(() => finish(), 4000);
    const finish = () => {
      undo();
      clearTimeout(timer);
      done();
    };
  });
}

/* ================================ The kit's pieces ================================ */

/** Where each piece stands in kit.webp (px), as docs/design/game-art/action/vertigo/pack.py lays them. */
export const KIT = {
  slab: [0, 0, 200, 200],
  weak0: [202, 0, 200, 200],
  weak1: [404, 0, 200, 200],
  plat: [606, 0, 200, 200],
  ball: [808, 0, 216, 216],
  lawn: [0, 218, 256, 256],
  pine0: [258, 218, 140, 140],
  pine1: [400, 218, 140, 140],
  oak0: [542, 218, 140, 140],
  oak1: [684, 218, 140, 140],
  bush0: [826, 218, 100, 100],
  bush1: [926, 218, 98, 98],
  tuft: [826, 320, 96, 96],
  kerb: [258, 360, 420, 40],
  front: [258, 402, 512, 72],
} as const satisfies Record<string, readonly [number, number, number, number]>;
export type VgKitPiece = keyof typeof KIT;
/** An island's picture: which of the four, seen from low (0) or from above (1). */
export const isleCell = (i: number, high: number) => [i * 256, high * 300, 256, 300] as const;

function canvasOf(w: number, h: number): { c: HTMLCanvasElement; g: Ctx } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return g ? { c, g } : null;
}

/** A ground picture as patterns, each half the size of the last, so the far road doesn't shimmer. */
export interface VgGround {
  /** Its size at level 0 (px), and the ground it covers (course units). */
  w: number;
  h: number;
  unitsW: number;
  unitsH: number;
  levels: CanvasPattern[];
}
const grounds = new Map<string, VgGround | null>();
export function vgGround(name: "paving" | "valley" | "lawn"): VgGround | null {
  const had = grounds.get(name);
  if (had !== undefined) return had;
  const img = vgImage(name === "lawn" ? "kit" : name);
  if (!img) return null;
  const [sx, sy, sw, sh] = name === "lawn" ? KIT.lawn : [0, 0, img.width, img.height];
  // The valley is one stretch, mirrored each way so it runs on without a seam.
  const m = name === "valley" ? 2 : 1;
  const w = sw * m;
  const h = sh * m;
  const levels: CanvasPattern[] = [];
  let last: HTMLCanvasElement | null = null;
  for (let k = 0; k < (name === "valley" ? 4 : 6); k++) {
    const on = canvasOf(Math.max(1, w >> k), Math.max(1, h >> k));
    if (!on) return null;
    on.g.imageSmoothingQuality = "high";
    if (last) on.g.drawImage(last, 0, 0, on.c.width, on.c.height);
    else
      for (let y = 0; y < m; y++)
        for (let x = 0; x < m; x++) {
          on.g.setTransform(x ? -1 : 1, 0, 0, y ? -1 : 1, x ? w : 0, y ? h : 0);
          on.g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        }
    const pat = on.g.createPattern(on.c, "repeat");
    if (!pat) return null;
    levels.push(pat);
    last = on.c;
  }
  const units = name === "paving" ? [2, 4] : name === "valley" ? [800, 800] : [1.1, 1.1];
  const made: VgGround = { w, h, unitsW: units[0]!, unitsH: units[1]!, levels };
  grounds.set(name, made);
  return made;
}

/** A soft round light in one colour ("r,g,b"), drawn at any size. */
const glows = new Map<string, HTMLCanvasElement | null>();
export function vgGlow(ctx: Ctx, rgb: string, x: number, y: number, r: number, a: number, ry = r): void {
  if (!(a > 0.004) || !(r > 0)) return;
  let img = glows.get(rgb);
  if (img === undefined) {
    const on = canvasOf(96, 96);
    if (on) {
      const g = on.g.createRadialGradient(48, 48, 0, 48, 48, 48);
      for (const [t, k] of [[0, 1], [0.18, 0.66], [0.4, 0.28], [0.68, 0.07], [1, 0]] as const) g.addColorStop(t, `rgba(${rgb},${k})`);
      on.g.fillStyle = g;
      on.g.fillRect(0, 0, 96, 96);
    }
    glows.set(rgb, (img = on?.c ?? null));
  }
  if (!img) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, a);
  ctx.drawImage(img, x - r, y - ry, r * 2, ry * 2);
  ctx.globalAlpha = was;
}

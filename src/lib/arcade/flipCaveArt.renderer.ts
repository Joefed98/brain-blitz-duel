/**
 * Roofbound's signed look, the pictures (the December 2026 looks build; docs/design/signed-dec-2026/flip): the cave's rock, the
 * four surfaces, the open melt, the obsidian spikes, the crystals, Captain Joulz's poses, and the day and the stone at the
 * cave's mouth, each photographed from the mockup's own models and light (docs/design/game-art/action/flip).
 * flipCave.renderer.ts lays them in the cave.
 *
 * Display only. A picture is asked for the first time it is wanted; until it arrives, and where there is no `Image` (a check
 * in Bun), the callers paint plain shapes.
 */
type Ctx = CanvasRenderingContext2D;
export type CvSheet = "rock" | "rockfar" | "pads" | "kit" | "captain" | "day" | "door";
const SHEETS: readonly CvSheet[] = ["rock", "rockfar", "pads", "kit", "captain", "day", "door"];

export type CvPicture = HTMLCanvasElement | HTMLImageElement;
const images = new Map<CvSheet, CvPicture | null>();
const waiting = new Set<() => void>();
let version = 0;
const arrived = () => {
  version++;
  for (const tell of waiting) tell();
};
/** Rises as pictures arrive: a picture drawn once is drawn again with them. */
export const flipCaveArtVersion = (): number => version;
/** Called as each picture arrives. Returns its undo. */
export function onFlipCaveArt(tell: () => void): () => void {
  waiting.add(tell);
  return () => waiting.delete(tell);
}

export function canvasOf(w: number, h: number): { c: HTMLCanvasElement; g: Ctx } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext("2d");
  return g ? { c, g } : null;
}
/** A sheet kept as a canvas: a browser scales a picture file's piece afresh for every size it is drawn at, and here every piece is a new size on every frame. */
function kept(img: HTMLImageElement): CvPicture {
  const on = canvasOf(img.naturalWidth, img.naturalHeight);
  on?.g.drawImage(img, 0, 0);
  return on?.c ?? img;
}
/** A sheet once it has loaded, else null (its load is started). */
export function cvImage(name: CvSheet): CvPicture | null {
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
    img.src = `/action/flip/${name}.webp`;
  }
  return images.get(name) ?? null;
}
export function preloadFlipCaveArt(): void {
  for (const n of SHEETS) cvImage(n);
}
/** Resolves once every picture has loaded or failed (at most four seconds). */
export function flipCaveArtReady(): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  let left = SHEETS.filter((n) => !cvImage(n)).length;
  if (!left) return Promise.resolve();
  return new Promise((done) => {
    const undo = onFlipCaveArt(() => {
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

/** Where each piece stands in its sheet (px), as docs/design/game-art/action/flip/pack.py lays them. */
export const ROWS = 6;
export const rowCell = (i: number) => [0, (i % ROWS) * 257, 900, 257] as const;
export const SILL = [0, 1542, 900, 80] as const;
export const clusterCell = (i: number) => [i * 270, 1622, 260, 260] as const;
export const POSES = ["KEY", "RUN0", "RUN1", "RUN2", "RUN3", "RUN4", "RUN5", "RUN6", "RUN7", "PUSH", "TUCK", "LANDED", "READY", "TUMBLE", "SKID", "SPENT"] as const;
export type CvPose = (typeof POSES)[number];
export const poseCell = (p: CvPose) => {
  const i = POSES.indexOf(p);
  return [(i % 4) * 400, (i >> 2) * 400, 400, 400] as const;
};

/* ================================ The rock and the surfaces, by how far off ================================ */

/** The cave's air: everything but what burns fades to it. */
export const AIR = "56,32,46";
/** How much of it stands between the eye and a place `d` units off. */
export const haze = (d: number) => Math.min(1, Math.max(0, (d - 13) / 53));
/** One texture at one distance: its canvas, its scale (px a unit, across and along) and the length it repeats over (units; 0 = it doesn't). */
export interface CvBand {
  img: HTMLCanvasElement;
  across: number;
  along: number;
  repeat: number;
  /** What it covers across (units). */
  wide: number;
  long: number;
}
/** The distances a texture is kept at: each band runs from its place here to the next. */
const NEAREST = 7;
const STEP = 1.2;
const BANDS = 12;
export const bandOf = (d: number) => Math.max(0, Math.min(BANDS - 1, Math.floor(Math.log(d / NEAREST) / Math.log(STEP))));
/** The slices of a band may run past the end of the repeat by this much (units). */
export const SPILL = 7;

export type CvGround = "floor" | "wall" | "wallM" | "roof" | "crystal" | "rough" | "crumble" | "gold" | "goldWon" | "melt";
interface Source {
  sheet: CvSheet;
  at: readonly [number, number, number, number];
  far?: readonly [number, number, number, number];
  wide: number;
  long: number;
  repeat: boolean;
  mirror?: boolean;
  /** Its own light: less of the air covers it. */
  glow: number;
}
const pad = (i: number, glow: number): Source => ({ sheet: "pads", at: [i * 416, 0, 416, 880], wide: 5.2, long: 11, repeat: false, glow });
const SOURCES: Record<CvGround, Source> = {
  floor: { sheet: "rock", at: [0, 0, 768, 1100], wide: 5.6, long: 22, repeat: true, glow: 0 },
  wall: { sheet: "rock", at: [768, 0, 768, 1100], far: [0, 0, 448, 640], wide: 5.6, long: 22, repeat: true, glow: 0 },
  wallM: { sheet: "rock", at: [768, 0, 768, 1100], far: [0, 0, 448, 640], wide: 5.6, long: 22, repeat: true, mirror: true, glow: 0 },
  roof: { sheet: "rock", at: [1536, 0, 768, 1100], far: [448, 0, 448, 640], wide: 5.6, long: 22, repeat: true, glow: 0 },
  crystal: pad(0, 0.35),
  rough: pad(1, 0),
  crumble: pad(2, 0),
  gold: pad(3, 0.35),
  goldWon: pad(3, 0),
  melt: { sheet: "pads", at: [1664, 0, 256, 256], wide: 3.6, long: 3.6, repeat: true, glow: 1 },
};
/** Where the crystals' cold light takes the rock over (units off): none of it nearer, all of it past the second. */
const COLD = [7.5, 13] as const;
const made = new Map<string, CvBand | null>();
let madeFor = 0;

/** A texture as it is seen `band` steps off, `px` being the canvas px a unit spans one unit away; null until its sheet has loaded. */
export function ground(name: CvGround, band: number, px: number): CvBand | null {
  // One size of screen at a time: the bands are cut to it.
  const size = Math.round(px / 60);
  if (size !== madeFor) {
    made.clear();
    madeFor = size;
  }
  const key = `${name}${band}`;
  const had = made.get(key);
  if (had) return had;
  const src = SOURCES[name];
  const img = cvImage(src.sheet);
  const cold = src.far ? cvImage("rockfar") : null;
  if (!img || (src.far && !cold)) return null;
  const [sx, sy, sw, sh] = src.at;
  const near = NEAREST * STEP ** band;
  const own = sw / src.wide;
  const across = Math.min(own, Math.max(6, (size * 60) / near));
  // Along the cave it is seen at a slant, so half the detail is enough.
  const along = Math.min(sh / src.long, across * 0.62);
  const melt = name === "melt";
  const w = Math.max(2, Math.round((melt ? 7.2 : src.wide) * across));
  const spill = src.repeat ? SPILL : 0;
  const on = canvasOf(w, (src.long + spill) * along);
  if (!on) return null;
  const { c, g } = on;
  g.imageSmoothingQuality = "high";
  const lay = (from: CvPicture, [x, y, a, b]: readonly [number, number, number, number]) => {
    const h = src.long * along;
    // The foot of the picture is the near end; past the repeat it starts again.
    for (const top of src.repeat ? [spill * along, spill * along - h] : [0]) {
      if (melt) for (let k = 0; k < 2; k++) g.drawImage(from, x, y, a, b, k * 3.6 * across, top, 3.6 * across, h);
      else g.drawImage(from, x, y, a, b, 0, top, w, h);
    }
  };
  if (src.mirror) g.setTransform(-1, 0, 0, 1, w, 0);
  lay(img, src.at);
  const mid = near * Math.sqrt(STEP);
  if (cold && src.far) {
    g.globalAlpha = Math.min(1, Math.max(0, (mid - COLD[0]) / (COLD[1] - COLD[0])));
    if (g.globalAlpha > 0) lay(cold, src.far);
    g.globalAlpha = 1;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (name === "goldWon") {
    g.fillStyle = "rgba(58,34,14,.55)";
    g.fillRect(0, 0, c.width, c.height);
  }
  const air = haze(mid) * (1 - src.glow);
  if (air > 0) {
    g.fillStyle = `rgba(${AIR},${air})`;
    g.fillRect(0, 0, c.width, c.height);
  }
  const band_: CvBand = { img: c, across: c.width / (melt ? 7.2 : src.wide), along, repeat: src.repeat ? src.long : 0, wide: melt ? 7.2 : src.wide, long: src.long };
  made.set(key, band_);
  return band_;
}

/* ================================ Light ================================ */

/** A soft round light in one colour ("r,g,b"), drawn at any size. */
/** A row of spikes, level or lying on its side, at the size nearest above the one asked for. */
export interface CvRow {
  img: HTMLCanvasElement;
  /** The row's own place on it. */
  x: number;
  y: number;
  w: number;
  h: number;
}
const LEVELS = 4;
const rows: (HTMLCanvasElement | null)[] = [];
/**
 * Row `i` for a width of `px`; `side`: turned a quarter clockwise, for a face that stands on its side. Cut at four sizes and
 * both ways round, because a canvas lays an unturned picture several times faster than a turned one.
 */
export function rowOf(i: number, px: number, side: boolean): CvRow | null {
  const kit = cvImage("kit");
  if (!kit) return null;
  const [, , cw, ch] = rowCell(0);
  let level = 0;
  while (level < LEVELS - 1 && cw / 2 ** (level + 1) >= px * 0.92) level++;
  const at = level * 2 + (side ? 1 : 0);
  const w = Math.round(cw / 2 ** level);
  const h = Math.round(ch / 2 ** level);
  if (rows[at] === undefined) {
    const on = side ? canvasOf(h * ROWS, w) : canvasOf(w, h * ROWS);
    if (on) {
      on.g.imageSmoothingQuality = "high";
      for (let r = 0; r < ROWS; r++) {
        const cell = rowCell(r);
        if (side) on.g.setTransform(0, 1, -1, 0, (r + 1) * h, 0);
        else on.g.setTransform(1, 0, 0, 1, 0, r * h);
        on.g.drawImage(kit, ...cell, 0, 0, w, h);
      }
    }
    rows[at] = on?.c ?? null;
  }
  const img = rows[at];
  return img ? (side ? { img, x: i * h, y: 0, w: h, h: w } : { img, x: 0, y: i * h, w, h }) : null;
}

const glows = new Map<string, HTMLCanvasElement | null>();
export function cvGlow(ctx: Ctx, rgb: string, x: number, y: number, r: number, a: number, ry = r): void {
  if (!(a > 0.004) || !(r > 0)) return;
  let img = glows.get(rgb);
  if (img === undefined) {
    const on = canvasOf(96, 96);
    if (on) {
      const g = on.g.createRadialGradient(48, 48, 0, 48, 48, 48);
      for (const [t, k] of [[0, 1], [0.25, 0.55], [0.6, 0.14], [1, 0]] as const) g.addColorStop(t, `rgba(${rgb},${k})`);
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

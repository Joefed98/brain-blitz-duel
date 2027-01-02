/**
 * What Flail's two pictures share (Retro, Dec 2026; display only): the scorched floor, the rimmed sprite kit, the chain, the burning
 * ribbon, the fires and the signed win and loss finishes. flail.renderer.ts draws flailRev 1 and 2 with it, flailThrow.renderer.ts
 * flailRev 3. Reads what it is given; writes nothing back.
 */
import type { ArenaSceneView } from "./arenaScene.renderer";
import { BOSS, FLAIL_H, FLAIL_W, type FlailKind } from "./flail";
import { FLAIL_CELLS, FLAIL_SPRITE_SCALE } from "./flailArt.data";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { additive, clamp, clamp01, easeOut, glow, hash, lerp, linear, radial, rgba, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { keptLayer, neonRing, paintDust, spaceImage, sparks } from "./spaceArt.renderer";

export const FLAIL_BG = "#120507";
export const FLAIL_FINISH_MS = { win: 3400, loss: 2800 } as const;

export const CYAN: Rgb = [34, 214, 255];
export const FIRE: Rgb = [255, 122, 40];
export const RED: Rgb = [255, 52, 40];
/** A ball gone cold, and the smoke off it. */
export const ASH: Rgb = [196, 200, 210];
export const AMBER: Rgb = [255, 190, 92];
const BLACK: Rgb = [6, 1, 2];
export const LIGHT: Readonly<Record<FlailKind, Rgb>> = { 1: RED, 2: [255, 122, 36], 3: [255, 170, 40], 4: RED, 5: [255, 40, 46], 6: [255, 214, 150], 7: [255, 150, 190] };
export const SPRITE: Readonly<Record<FlailKind, string>> = { 1: "drone", 2: "armour", 3: "charger", 4: "mine", 5: "boss", 6: "guard", 7: "twin" };
export const plain = (rgb: Rgb) => `rgb(${rgb.join(",")})`;

/** The play area as the picture is laid out: the 390 × 730 arena at its largest even scale, in the middle. */
export function flailFit(width: number, height: number): { k: number; ox: number; oy: number } {
  const k = Math.min(width / FLAIL_W, height / FLAIL_H);
  return { k, ox: (width - FLAIL_W * k) / 2, oy: (height - FLAIL_H * k) / 2 };
}

/* ============================== The arena floor ============================== */

/** The scorched floor over a box in px of a 390 wide play area, from its top left corner. The same picture in it and round it. */
export function paintFloor(c: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  c.fillStyle = FLAIL_BG;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const floor = spaceImage("flail", "sky");
  // Tall enough for any phone's play area and foot, laid from a little above the arena.
  const top = -26;
  if (floor) {
    c.imageSmoothingEnabled = true;
    // Mirrored past its sides and foot, so a computer's wide screen has no seam.
    for (let i = Math.floor(x0 / FLAIL_W); i * FLAIL_W < x1; i++) {
      for (let j = Math.floor((y0 - top) / 844); j * 844 + top < y1; j++) {
        c.save();
        c.translate(i * FLAIL_W + (i & 1 ? FLAIL_W : 0), top + j * 844 + (j & 1 ? 844 : 0));
        c.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1);
        c.drawImage(floor, 0, 0, FLAIL_W + 0.5, 844.5);
        c.restore();
      }
    }
  }
  // Banked down: the cracks go from the brightest thing on the screen to a low, cool ember, the plates to charcoal.
  const shade = c.globalCompositeOperation;
  c.globalCompositeOperation = "multiply";
  c.fillStyle = "rgb(200,142,140)";
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.globalCompositeOperation = shade;
  c.fillStyle = "rgba(20,9,13,0.2)";
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  // Darker still where the fight is; the heat is left to the arena's rim.
  if (x1 > 0 && x0 < FLAIL_W) {
    c.save();
    c.translate(FLAIL_W / 2, 372);
    c.scale(1, 1.9);
    c.fillStyle = radial(c, 0, 0, 0, 222, [[0, "rgba(15,10,15,0.6)"], [0.55, "rgba(15,10,15,0.5)"], [0.82, "rgba(15,10,15,0.2)"], [1, "rgba(15,10,15,0)"]]);
    c.beginPath();
    c.rect(x0 - FLAIL_W / 2, (y0 - 372) / 1.9, x1 - x0, (y1 - y0) / 1.9);
    c.fill();
    c.restore();
  }
  additive(c, true);
  for (let i = Math.floor(x0 / FLAIL_W); i * FLAIL_W < x1; i++) {
    c.save();
    c.translate(i * FLAIL_W, top);
    paintDust(c, FLAIL_W, 900, 70, 87 + i, [255, 120, 60]);
    c.restore();
  }
  additive(c, false);
}
export const floorLayer = keptLayer();

/** Embers lifting off the floor. */
export function drawEmbers(c: Ctx, t: number): void {
  additive(c, true);
  for (let i = 0; i < 26; i++) {
    const life = (t * (0.05 + 0.07 * hash(61, i)) + hash(62, i)) % 1;
    const x = hash(63, i) * FLAIL_W + Math.sin(t * 0.7 + i * 2.1) * 9;
    const y = FLAIL_H * (1.02 - life * 1.08);
    const d = 1 + 1.5 * hash(64, i);
    c.fillStyle = rgba(i % 3 ? [255, 96, 40] : [255, 186, 90], 0.6 * Math.sin(life * Math.PI));
    c.fillRect(x, y, d, d);
  }
  additive(c, false);
}
/** A body's shadow on the floor, down and to the right of it: the light comes from above the screen's left shoulder. */
export function shadow(c: Ctx, x: number, y: number, r: number, a = 0.8): void {
  glow(c, x + r * 0.34, y + r * 0.5, r * 1.95, BLACK, a);
}

/* ============================== Sprites ============================== */

/** The rim each body wears, by its rows in the kit. */
const RIMS: Readonly<Record<string, string>> = { ship: "#F4FDFF", ball: "#D9D3DA", hot: "#FFE7B0", drone: "#FFDCD2", charger: "#FFEDBE", guard: "#FFF8EC", twin: "#FFEAF1", armour: "#FFC890", mine: "#FFD9CC" };
/** Dark iron, given some light: how much of the sprite is added to itself. */
const LIFT: Readonly<Record<string, number>> = { ball: 0.5, armour: 0.55, mine: 0.4 };
let kit: ArtCanvas | null = null;
/**
 * The kit with a pale rim round every body, made once when the picture has come: the shapes laid out 1.3 px each way (the sprites
 * are drawn to their radius in the sim, and 2 px over is the most a body may be), coloured by row, and the bodies over them.
 */
function rimmedKit(image: HTMLImageElement): ArtCanvas | HTMLImageElement {
  if (kit) return kit;
  const made = artCanvas(image.naturalWidth, image.naturalHeight);
  const c = made && (artContext(made) as Ctx | null);
  if (!made || !c) return image;
  for (let i = 0; i < 8; i++) c.drawImage(image, Math.cos((i / 8) * TAU) * 4, Math.sin((i / 8) * TAU) * 4);
  for (const [name, colour] of Object.entries(RIMS)) {
    const cell = FLAIL_CELLS[name]!;
    const tall = Math.ceil(cell.frames / cell.per) * cell.size;
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = colour;
    c.fillRect(0, cell.y, image.naturalWidth, tall);
    c.globalCompositeOperation = "source-over";
    c.drawImage(image, 0, cell.y, image.naturalWidth, tall, 0, cell.y, image.naturalWidth, tall);
    if (LIFT[name]) {
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = LIFT[name];
      c.drawImage(image, 0, cell.y, image.naturalWidth, tall, 0, cell.y, image.naturalWidth, tall);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
  }
  kit = made;
  return kit;
}

/** A body's sprite at a heading (radians, 0 to the right, clockwise on the screen). */
export function drawSpriteAt(c: Ctx, name: string, x: number, y: number, heading: number, r: number, colour: string, scale = 1): void {
  const image = spaceImage("flail", name === "boss" || name === "bossplate" ? "boss" : "kit");
  const cell = FLAIL_CELLS[name]!;
  if (!image) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, y, r * scale, 0, TAU);
    c.fill();
    return;
  }
  const covers = name === "armour" ? TAU / 6 : TAU;
  const turn = (((heading + Math.PI / 2) % covers) + covers) % covers;
  const f = cell.frames === 1 ? 0 : Math.round((turn / covers) * cell.frames) % cell.frames;
  const d = (cell.size / FLAIL_SPRITE_SCALE) * scale;
  c.drawImage((name === "boss" || name === "bossplate" ? image : rimmedKit(image)) as CanvasImageSource, cell.x + (f % cell.per) * cell.size, cell.y + Math.floor(f / cell.per) * cell.size, cell.size, cell.size, x - d / 2, y - d / 2, d, d);
}

/** A tapering streak of light behind something that flies. */
export function streak(c: Ctx, x: number, y: number, dx: number, dy: number, long: number, wide: number, rgb: Rgb, a: number): void {
  const v = Math.hypot(dx, dy);
  if (v < 0.2) return;
  const ux = dx / v;
  const uy = dy / v;
  c.fillStyle = linear(c, x, y, x - ux * long, y - uy * long, [[0, rgba(rgb, a)], [1, rgba(rgb, 0)]]);
  c.beginPath();
  c.moveTo(x - uy * wide, y + ux * wide);
  c.lineTo(x + uy * wide, y - ux * wide);
  c.lineTo(x - ux * long, y - uy * long);
  c.closePath();
  c.fill();
}

/** A fireball: one of three baked bursts, turned and grown by its age (`k` 0 to 1). */
export function boom(c: Ctx, x: number, y: number, r: number, k: number, seed: number): void {
  if (k <= 0 || k >= 1) return;
  const image = spaceImage("flail", "fire");
  const grow = r * (0.55 + 0.75 * easeOut(k * 1.6));
  const a = clamp01((1 - k) * 2.2);
  additive(c, true);
  glow(c, x, y, r * 2.6, FIRE, 0.7 * a);
  additive(c, false);
  if (image) {
    const was = c.globalAlpha;
    c.save();
    c.translate(x, y);
    c.rotate(hash(seed, 1) * TAU + k * 0.5);
    c.globalAlpha = was * a;
    c.drawImage(image, 300 * (seed % 3), 0, 300, 300, -grow, -grow, grow * 2, grow * 2);
    c.restore();
  }
}

/* ============================== The ship, its chain and ball ============================== */

/** What the ship's heading is read from, and the ball's last places [x, y, speed]. */
export interface FlailShip { tick: number; sx: number; sy: number; svx: number; svy: number; bx: number; by: number }
export type FlailTrail = readonly (readonly [number, number, number])[];

const headings = new WeakMap<object, { tick: number; a: number }>();
/** Which way the ship points: where it flies, eased from frame to frame; at rest, away from its ball. */
export function shipHeading(c: Ctx, s: FlailShip): number {
  const v = Math.hypot(s.svx, s.svy);
  const want = v > 200 ? Math.atan2(s.svy, s.svx) : Math.atan2(s.sy - s.by, s.sx - s.bx);
  const seen = headings.get(c);
  if (!seen || s.tick < seen.tick || s.tick - seen.tick > 12) {
    headings.set(c, { tick: s.tick, a: want });
    return want;
  }
  const off = ((want - seen.a + Math.PI * 3) % TAU) - Math.PI;
  const a = seen.a + off * (1 - 0.8 ** (s.tick - seen.tick));
  headings.set(c, { tick: s.tick, a });
  return a;
}

/** `n` links along a curve (0 to 1), iron-pale or lit. */
export function links(c: Ctx, at: (p: number) => { x: number; y: number }, n: number, hot: number): void {
  for (let pass = 0; pass < 2; pass++) {
    c.strokeStyle = pass ? (hot > 0.5 ? "#FFE2B0" : "#D8CFCB") : "#120809";
    c.lineWidth = pass ? 1.3 : 3;
    for (let i = 0; i < n; i++) {
      const a = at((i + 0.1) / n);
      const b = at((i + 1.05) / n);
      c.beginPath();
      if (typeof c.ellipse === "function") c.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(1.4, Math.hypot(b.x - a.x, b.y - a.y) * 0.56), i % 2 ? 0.7 : 2.1, Math.atan2(b.y - a.y, b.x - a.x), 0, TAU);
      c.stroke();
    }
  }
}
/** Links from the ship's tail to the ball, hanging in a curve while the chain is slack. */
export function drawChain(c: Ctx, sx: number, sy: number, bx: number, by: number, hot: number): void {
  const d = Math.hypot(bx - sx, by - sy);
  const slack = Math.max(0, 96 - d);
  const mx = (sx + bx) / 2 - ((by - sy) / Math.max(1, d)) * slack * 0.42;
  const my = (sy + by) / 2 + ((bx - sx) / Math.max(1, d)) * slack * 0.42;
  const at = (p: number) => ({ x: (1 - p) ** 2 * sx + 2 * p * (1 - p) * mx + p * p * bx, y: (1 - p) ** 2 * sy + 2 * p * (1 - p) * my + p * p * by });
  links(c, at, 15, hot);
}

export const mix = (a: Rgb, b: Rgb, p: number): Rgb => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];

/** The fire's colours, 0 a dark ember to 1 white. */
const FIRES: readonly Rgb[] = [[0, 0, 0], [92, 10, 20], [232, 52, 16], [255, 148, 34], [255, 226, 130], [255, 252, 232]];
function heat(v: number): Rgb {
  const at = clamp01(v) * (FIRES.length - 1);
  const i = Math.min(FIRES.length - 2, Math.floor(at));
  return mix(FIRES[i]!, FIRES[i + 1]!, at - i);
}
/**
 * The ball's last places, each corner eased toward its neighbours (both ends stay put, so the ribbon still starts on the
 * ball), with two more laid between each pair on a curve: a quick swing is an arc and not corners.
 */
function smooth(trail: FlailTrail): [number, number, number][] {
  let pts = trail;
  for (let n = 0; n < 4; n++) {
    const was = pts;
    pts = was.map((q, i) => (i === 0 || i === was.length - 1 ? q : [(was[i - 1]![0] + 2 * q[0] + was[i + 1]![0]) / 4, (was[i - 1]![1] + 2 * q[1] + was[i + 1]![1]) / 4, q[2]]));
  }
  const out: [number, number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, d, e] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
    for (let n = 0; n < 3; n++) {
      const t = n / 3;
      const on = (k: 0 | 1) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
      out.push([on(0), on(1), lerp(b[2], d[2], t)]);
    }
  }
  out.push([...pts[pts.length - 1]!]);
  return out;
}

/** The ribbon the ball has just flown: burning over `hotAt` (Infinity: never), a pale breath of smoke under it, full at `quickAt`. */
export function drawRibbon(c: Ctx, s: { trail: FlailTrail; tick: number; speed: number }, hotAt: number, quickAt: number, low: boolean): void {
  const pts = s.trail;
  if (pts.length < 3) return;
  additive(c, true);
  c.lineCap = "round";
  // Nested sheets from a wide ember to a white core. Each is laid with "lighten" and not added, so the round ends of its
  // pieces don't show as beads.
  c.globalCompositeOperation = "lighten";
  const sheets = low ? 5 : hotAt === Infinity ? 6 : 10;
  const way = smooth(pts);
  for (let n = 0; n < sheets; n++) {
    const p = n / (sheets - 1);
    const wide = lerp(60, 10, Math.pow(p, 0.75));
    const cold = mix([44, 34, 34], [226, 216, 212], p);
    for (let i = 1; i < way.length; i++) {
      const from = way[i - 1]!;
      const q = way[i]!;
      const f = i / (way.length - 1);
      const burn = hotAt === Infinity ? 0 : span(q[2], hotAt * 0.86, hotAt);
      const quick = span(q[2], 700, quickAt);
      if (quick <= 0.02) continue;
      // It cools as it falls behind: white by the ball, orange, then a dark ember, never grey.
      const hot = heat(p * lerp(0.3, 1, f) + 0.06 * f);
      const dim = lerp(0.4 * quick, 1, burn) * Math.min(1, f * 1.6);
      c.strokeStyle = `rgb(${mix(cold, hot, burn).map((v) => Math.round(v * dim)).join(",")})`;
      c.lineWidth = Math.max(0.6, wide * f * lerp(0.5, 1, burn));
      c.beginPath();
      c.moveTo(from[0] / 256, from[1] / 256);
      c.lineTo(q[0] / 256, q[1] / 256);
      c.stroke();
    }
  }
  additive(c, true);
  if (!low && s.speed >= hotAt) {
    // Sparks thrown off it.
    for (let i = 2; i < pts.length; i++) {
      const q = pts[i]!;
      const p = pts[i - 1]!;
      const id = s.tick - (pts.length - i);
      if (q[2] < hotAt || hash(id, 1) > 0.7) continue;
      const side = hash(id, 2) - 0.5;
      const out = (pts.length - i) * 2.2;
      const v = Math.max(1, Math.hypot(q[0] - p[0], q[1] - p[1]));
      const ux = (q[0] - p[0]) / v;
      const uy = (q[1] - p[1]) / v;
      const x = q[0] / 256 - uy * side * out;
      const y = q[1] / 256 + ux * side * out;
      c.strokeStyle = `rgba(255,192,96,${(0.75 * (i / pts.length)).toFixed(2)})`;
      c.lineWidth = 0.8 + hash(id, 3);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - uy * side * 22 + ux * 8, y + ux * side * 22 + uy * 8);
      c.stroke();
    }
  }
  additive(c, false);
}

export function shield(c: Ctx, x: number, y: number, on: boolean): void {
  c.beginPath();
  c.moveTo(x, y - 7.5);
  c.quadraticCurveTo(x + 4, y - 5.5, x + 6.5, y - 5.5);
  c.quadraticCurveTo(x + 7, y + 3.5, x, y + 8);
  c.quadraticCurveTo(x - 7, y + 3.5, x - 6.5, y - 5.5);
  c.quadraticCurveTo(x - 4, y - 5.5, x, y - 7.5);
  c.fillStyle = on ? "#22D6FF" : "rgba(90,52,52,0.4)";
  c.fill();
  c.strokeStyle = on ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.28)";
  c.lineWidth = 1;
  c.stroke();
}

/* ============================== The finishes ============================== */

/** The boss goes up: a white-hot shock ring over the scorched floor, three fires where it hung, sparks across the screen. */
export function drawWin(c: Ctx, s: { events: readonly { k: string; n: number; x: number; y: number }[] }, end: number, low: boolean): void {
  const last = [...s.events].reverse().find((e) => e.k === "kill" && e.n === BOSS) ?? [...s.events].reverse().find((e) => e.k === "kill");
  const x = clamp((last?.x ?? FLAIL_W * 128) / 256, 110, FLAIL_W - 110);
  const y = clamp((last?.y ?? FLAIL_H * 100) / 256, 170, FLAIL_H - 200);
  const ring = easeOut(span(end, 0.06, 0.5));
  additive(c, true);
  glow(c, x, y, 340, [255, 60, 24], 0.75 * (1 - span(end, 0.6, 1) * 0.5));
  glow(c, x, y, 260, [255, 240, 220], span(end, 0, 0.05) * (1 - span(end, 0.05, 0.25)));
  neonRing(c, x, y, 150 * ring, 3, AMBER, 1);
  neonRing(c, x, y, 330 * easeOut(span(end, 0.2, 0.9)), 1.8, RED, 0.7 * (1 - span(end, 0.5, 0.9)));
  additive(c, false);
  // The fires hold at their height, so the last frame is the explosion and not its smoke.
  boom(c, x, y, 84, Math.min(0.5, 0.02 + end * 1.5), 9);
  if (end > 0.1) boom(c, x - 70, y - 45, 44, Math.min(0.5, (end - 0.1) * 1.4), 4);
  if (end > 0.18) boom(c, x + 70, y + 50, 46, Math.min(0.5, (end - 0.18) * 1.4), 11);
  additive(c, true);
  sparks(c, x, y, low ? 40 : 100, 300, clamp(end * 0.9, 0.01, 0.6), 21, ["#FFD0A0", "#FFFFFF", "#FF9A4A"], 1.9);
  additive(c, false);
}

/** The last shield is gone and the ship with it: a cyan ring, the fire, the light flying out. */
export function drawLost(c: Ctx, x: number, y: number, end: number, low: boolean): void {
  additive(c, true);
  glow(c, x, y, 210, [255, 106, 58], 0.55 * span(end, 0, 0.05));
  neonRing(c, x, y, 92 * easeOut(span(end, 0.03, 0.4)), 2.2, CYAN, 0.95);
  additive(c, false);
  boom(c, x, y, 50, Math.min(0.5, 0.02 + end * 1.4), 5);
  additive(c, true);
  sparks(c, x, y, low ? 34 : 80, 190, clamp(end * 0.9, 0.01, 0.6), 17, ["#BFF2FF", "#FFFFFF", "#FFB07A"], 1.8);
  additive(c, false);
}

/* ============================== Round the play area ============================== */

/** The same floor on past the play area: the phone's foot and a computer's sides, with no seam. */
export function flailScene(c: CanvasRenderingContext2D, view: ArenaSceneView): void {
  paintFloor(c, view.left, view.top, view.right, view.bottom);
}
/** The scene repaints when the floor's picture arrives. */
export const flailSceneKey = (): number => (spaceImage("flail", "sky") ? 1 : 0);

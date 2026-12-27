/**
 * Captain Joulz drawn in 2D: the one Captain of every flat game that shows him (Night Shift, Moon Climb, Grappler, Rainbow
 * Bridge; the signed master sheet, docs/build-dec-2026/README.md "Captain Joulz"). Each pose is a file of outlines in
 * `captain2d/` (scripts/three-art/captain/picture2d.py), so a game's chunk holds only the poses it imports:
 *
 *   import { run } from "./captain2d/run.data";                 // the phone's drawing, up to about 130 px tall
 *   import { victorLarge } from "./captain2d/victorLarge.data"; // the large picture's
 *   drawCaptain2D(g, run, x, groundY, { height: 62 });
 *   drawCaptain2D(g, climb, vineX, handY, { height: 62, hold: "handL" });
 *
 * A pose is drawn once at the size it is seen and kept as a picture, so a frame costs one drawImage. Display only. Where the
 * scene draws a player who chose one of the cast (cast/cast.ts `withCharacter`), the kept picture is him in that suit.
 */
import { dress, suitFor } from "./cast/castSuit.renderer";
import { CAPTAIN_FINISH } from "./captainFinish.data";

export type CaptainPlace = "handL" | "handR" | "soleL" | "soleR" | "head" | "chest" | "hip";
/** A colour and its outlines (half pixels); with a glow, the glow's colour and reach. */
export type CaptainLayer = readonly [string, string] | readonly [string, string, string, number];
export interface CaptainDrawing {
  name: string;
  /** What he covers, in the drawing's own pixels: he stands 400 tall with the ground at 0. */
  box: readonly number[];
  /** Where a scene can hold him. The poses from above have `chest` and, with his haul, `sack` (x, y, size). */
  at: Partial<Record<CaptainPlace | "sack", readonly number[]>>;
  layers: readonly (readonly (string | number)[])[];
}

/** His standing height in the drawing's own pixels. */
export const CAPTAIN_2D_TALL = 400;
/** Room round him for the glow of the visor and the bolt. */
const MARGIN = 40;

function fill(g: CanvasRenderingContext2D, d: CaptainDrawing, scale: number): void {
  for (const [colour, path, glow, reach] of d.layers as readonly CaptainLayer[]) {
    const p = new Path2D(path);
    g.save();
    g.scale(0.5, 0.5);
    g.fillStyle = CAPTAIN_FINISH[colour] ?? colour;
    if (glow && reach) {
      g.shadowColor = glow;
      g.shadowBlur = reach * scale;
      g.fill(p, "evenodd");
    }
    g.fill(p, "evenodd");
    g.restore();
  }
}

const kept = new WeakMap<CaptainDrawing, Map<number | string, HTMLCanvasElement>>();
/** His picture at `scale` device pixels to one of the drawing's, in steps, so a gently moving camera reuses it. */
function picture(d: CaptainDrawing, scale: number): { image: HTMLCanvasElement; scale: number } | null {
  if (typeof document === "undefined") return null;
  const step = 2 ** (Math.ceil(Math.log2(Math.max(0.02, Math.min(4, scale))) * 4) / 4);
  let sizes = kept.get(d);
  if (!sizes) kept.set(d, (sizes = new Map()));
  const suit = suitFor(d.name);
  const key = suit ? `${suit.who}:${step}` : step;
  let image = sizes.get(key);
  if (!image) {
    const [x0, y0, x1, y1] = d.box as readonly [number, number, number, number];
    image = document.createElement("canvas");
    image.width = Math.ceil((x1 - x0 + MARGIN * 2) * step);
    image.height = Math.ceil((y1 - y0 + MARGIN * 2) * step);
    const g = image.getContext("2d");
    if (!g) return null;
    g.scale(step, step);
    g.translate(MARGIN - x0, MARGIN - y0);
    fill(g, d, step);
    if (suit) dress(g, suit, step, MARGIN - x0, MARGIN - y0);
    if (sizes.size >= 3) sizes.delete(sizes.keys().next().value!);
    sizes.set(key, image);
  }
  return { image, scale: step };
}

export interface Captain2DOptions {
  /** How tall he stands, in the scene's units (a pose is drawn at the same size of man, however tall the pose is). */
  height: number;
  /** The part of him that lands on (x, y): the ground under his hips unless named. */
  hold?: CaptainPlace;
  /** He faces right; true turns him to face left. */
  flip?: boolean;
  /** Radians, about the held place. */
  turn?: number;
}

/** Draws him with the held place at (x, y). */
export function drawCaptain2D(g: CanvasRenderingContext2D, d: CaptainDrawing, x: number, y: number, o: Captain2DOptions): void {
  const k = o.height / CAPTAIN_2D_TALL;
  const at = (o.hold ? d.at[o.hold] : null) ?? (d.at.hip ? [d.at.hip[0]!, 0] : (d.at.chest ?? [0, 0]));
  g.save();
  g.translate(x, y);
  if (o.turn) g.rotate(o.turn);
  g.scale(o.flip ? -k : k, k);
  g.translate(-at[0]!, -at[1]!);
  const t = g.getTransform();
  const scale = Math.hypot(t.a, t.b);
  const pic = picture(d, scale);
  if (pic) g.drawImage(pic.image, d.box[0]! - MARGIN, d.box[1]! - MARGIN, pic.image.width / pic.scale, pic.image.height / pic.scale);
  else fill(g, d, scale);
  g.restore();
}

/** Where a place of his lands in the scene, for the same x, y and options (a rope to his hand, dust at his boot). */
export function captainPlace(d: CaptainDrawing, place: CaptainPlace, x: number, y: number, o: Captain2DOptions): [number, number] {
  const k = o.height / CAPTAIN_2D_TALL;
  const at = (o.hold ? d.at[o.hold] : null) ?? (d.at.hip ? [d.at.hip[0]!, 0] : (d.at.chest ?? [0, 0]));
  const p = d.at[place] ?? at;
  const [u, v] = [(p[0]! - at[0]!) * k * (o.flip ? -1 : 1), (p[1]! - at[1]!) * k];
  const [c, s] = [Math.cos(o.turn ?? 0), Math.sin(o.turn ?? 0)];
  return [x + u * c - v * s, y + u * s + v * c];
}

/**
 * From straight above (Night Shift): he looks up the screen, turned by `turn`, his shoulders `across` wide. `aboveSack1` to
 * `aboveSack3` carry their sack of gold. `aboveSack3` and `aboveSpent` are lit for a man facing down the screen (a turn near pi).
 */
export function drawCaptainAbove(
  g: CanvasRenderingContext2D,
  d: CaptainDrawing,
  x: number,
  y: number,
  o: { across: number; turn?: number },
): void {
  const turn = o.turn ?? 0;
  drawCaptain2D(g, d, x, y, { height: (o.across / ABOVE_SHOULDERS) * CAPTAIN_2D_TALL, hold: "chest", turn });
  const [at, sack] = [d.at.chest, d.at.sack];
  const haul = Number(/Sack(\d)/.exec(d.name)?.[1] ?? 0);
  if (!at || !sack || !haul) return;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  // From here on, the master's own units: his shoulders are 40 across.
  g.scale(o.across / 40, o.across / 40);
  drawSack(g, (sack[0]! - at[0]!) * 0.33, (sack[1]! - at[1]!) * 0.33, [9, 12.5, 16.5][haul - 1] ?? 9, turn, haul > 1);
  g.restore();
}
/** His shoulders from above, in the drawing's own pixels. */
const ABOVE_SHOULDERS = 40 / 0.33;

const INK = "#06070C"; // design-lint-ignore: game art
const SACK = { base: "#C08A4C", shade: "#8A5A2A", light: "#E9BE80", seam: "#7A4C20", rope: "#5C3614", mouth: "#3A2210", glint: "#E2B05C" }; // design-lint-ignore: game art
const BAR = { base: "#F0A91E", light: "#FFE68C" }; // design-lint-ignore: game art

/** A closed curve through points. */
function curve(p: readonly (readonly [number, number])[]): Path2D {
  const path = new Path2D();
  const n = p.length;
  path.moveTo(p[0]![0], p[0]![1]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p[(i - 1 + n) % n]!, p[i]!, p[(i + 1) % n]!, p[(i + 2) % n]!];
    path.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  path.closePath();
  return path;
}

/** A sack of gold, `r` its size; a full one shows the bars at its mouth. The light stays at the screen's upper left. */
function drawSack(g: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number, bars: boolean): void {
  const lamp = Math.atan2(-0.83, -0.55) - turn;
  const [lx, ly] = [Math.cos(lamp), Math.sin(lamp)];
  g.save();
  g.translate(x, y);
  g.lineJoin = g.lineCap = "round";
  const body = curve([[-r * 0.98, r * 0.1], [-r * 0.72, -r * 0.68], [0, -r * 0.92], [r * 0.74, -r * 0.66], [r, r * 0.14], [r * 0.66, r * 0.82], [0, r], [-r * 0.68, r * 0.8]]);
  g.lineWidth = 3.6;
  g.strokeStyle = INK;
  g.stroke(body);
  g.fillStyle = SACK.base;
  g.fill(body);
  for (const [k, colour] of [[r * 0.34, SACK.shade], [-r * 0.14, SACK.light]] as const) {
    g.save();
    g.clip(body);
    g.translate(lx * k, ly * k);
    const rest = new Path2D();
    rest.rect(-r * 4, -r * 4, r * 8, r * 8);
    rest.addPath(body);
    g.fillStyle = colour;
    g.fill(rest, "evenodd");
    g.restore();
  }
  const line = (x0: number, y0: number, x1: number, y1: number, w: number, colour: string): void => {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.lineWidth = w;
    g.strokeStyle = colour;
    g.stroke();
  };
  for (const a of [0.3, 1.2, 2.1, 3, 4.2, 5.2]) line(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, Math.cos(a + 0.12) * r * 0.8, Math.sin(a + 0.12) * r * 0.8, 1.1, SACK.seam);
  const mouth = curve([[-r * 0.42, 0], [0, -r * 0.4], [r * 0.42, 0], [0, r * 0.4]]);
  g.lineWidth = 2.6;
  g.strokeStyle = SACK.rope;
  g.stroke(mouth);
  g.fillStyle = SACK.mouth;
  g.fill(mouth);
  if (!bars) line(-r * 0.4, -r * 0.05, r * 0.4, r * 0.05, 2, SACK.glint);
  else
    for (const [u, v, t] of [[-0.26, 0.12, -0.5], [0.24, 0.1, 0.45], [0, -0.16, 0.1]] as const) {
      const [w, h] = [r * 0.52, r * 0.27];
      g.save();
      g.translate(u * r, v * r);
      g.rotate(t);
      g.fillStyle = INK;
      g.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
      g.fillStyle = BAR.base;
      g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = BAR.light;
      g.fillRect(-w / 2, -h / 2, w, h * 0.42);
      g.restore();
    }
  g.restore();
}

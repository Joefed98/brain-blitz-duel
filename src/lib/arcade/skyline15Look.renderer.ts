/**
 * High Rise's signed look (skylineRev 15, the December 2026 looks build; display only): a silver tower of lit rooms going
 * up over a night city, under a crane whose lamp follows the hanging floor. Its pictures are baked from models built in
 * code (docs/design/looks-dec-2026/action-2d/bake_skyline.py); everything that moves is drawn here.
 *
 * What is the sim's: every floor's left edge and width, every steel support and the hanging floor, at one world px a screen
 * px across the 390 px track, on the floors' front faces. Heights, the camera, the crane, the pieces that fall and the city
 * are the picture's own. The roof decks lean in, never out, so nothing stands past an edge a floor can land on. The three
 * lives are the crane's three warning lamps. Nothing here is read by the sim, a grader or the server; the memory below holds
 * only what was last drawn.
 */
import { cutSince } from "./demoFeed";
import { kept } from "./actionFlat.renderer";
import { actionArtVersion, actionCanvas, actionGlow, actionHash, actionImage, clamp01, mix, ramp, type ActionArtName } from "./actionArt";
import { actionFoot, sceneBottom } from "./actionFoot.renderer";
import { reducedMotion } from "./art.renderer";
import type { CanvasSize } from "./engine";
import { SKY15, skylineFlagAt, skylineGustAt, skylinePlanAt, SKYLINE_PLAN_FLOOR, SKYLINE_PLAN_NARROW_L, SKYLINE_PLAN_NARROW_R, type SkylineState } from "./skyline";

type Ctx = CanvasRenderingContext2D;
const P = 256;
export const SK15_W = 390;
/** A floor's height (px of the view; the sim has none). */
export const SK15_FLOOR = 36;
/** Ticks a dropped floor takes to reach the roof, the next one to come down from the jib, and the steel to open. */
export const SK15_FALL = 9;
const LOWER = 16;
const UNFOLD = 14;
const SILVER = "#cfd6ea";
const STEEL_RAIL = "#ffa23f";

/* ---- the view ---- */

export interface Sk15Frame {
  /** Screen px a design px. */
  k: number;
  /** The view in design px: its left edge, width and height. */
  left: number;
  W: number;
  H: number;
  /** 0 on a short phone to 1 on a tall one. */
  tall: number;
}
export function sk15Frame(size: CanvasSize): Sk15Frame {
  const k = Math.min(size.width / SK15_W, size.height / 560);
  const W = size.width / k;
  const H = size.height / k;
  return { k, left: (SK15_W - W) / 2, W, H, tall: clamp01((H - 640) / 152) };
}

export interface Sk15Cam {
  /** Screen px (design) a metre of tower is drawn at: 1 in play, less when the finish stands back. */
  z: number;
  /** Where the pavement is. */
  ground: number;
  /** The top floor's top edge. */
  roof: number;
  jib: number;
  /** The hanging floor's foot over the roof. */
  hang: number;
  /** The eye level the decks are seen from. */
  eye: number;
  /** 0 in play to 1 fully stood back. */
  back: number;
}
/** The play camera with `up` floors on the tower (a part of one while it climbs). */
export function sk15Cam(f: Sk15Frame, up: number): Sk15Cam {
  const rest = Math.min(mix(392, 410, f.tall), f.H * 0.68);
  const start = f.H - 122;
  const roof = Math.max(rest, start - SK15_FLOOR * up);
  const q = start > rest ? clamp01((start - roof) / (start - rest)) : 1;
  return { z: 1, ground: roof + (up + 1) * SK15_FLOOR, roof, jib: mix(84, mix(66, 84, f.tall), q), hang: mix(150, 95, q), eye: rest - 160, back: 0 };
}
const sx = (cam: Sk15Cam, x: number) => SK15_W / 2 + (x - SK15_W / 2) * cam.z;

/** Where the tower's edges are drawn, in screen px, for a run that is standing still (the checks read it). */
export function sk15View(s: SkylineState, size: CanvasSize) {
  const f = sk15Frame(size);
  const cam = sk15Cam(f, s.placed);
  const k = f.k / P;
  const origin = -f.left * f.k;
  const project = (x: number) => origin + x * k;
  const on = s.blocks[s.placed]!;
  return { project, k, fh: SK15_FLOOR * f.k, top: Math.round(cam.roof * f.k), centre: project(on.x + on.w / 2) };
}

/* ---- the city behind ---- */

const SKY = [[0, 9, 14, 44], [0.34, 27, 26, 84], [0.6, 70, 42, 120], [0.8, 148, 66, 132], [0.93, 222, 104, 118], [1, 246, 142, 112]] as const;
/** The three sheets of city: their picture, its width (430 px of page at full size) and how far behind they fall as it climbs. */
const CITY = [["skyline/city2", 48], ["skyline/city1", 0], ["skyline/city0", 50]] as const;

export interface Sk15Back {
  ground: number;
  back: number;
  z: number;
  up: number;
}
const sheets = new Map<string, HTMLCanvasElement>();
/** A sheet of city `w` design px wide at (x, y): in play, where its size stays put, from a copy at the canvas's own size. */
function layCity(g: Ctx, name: string, img: HTMLImageElement, x: number, y: number, w: number, still: boolean): void {
  const h = (w * img.height) / img.width;
  const m = g.getTransform();
  const wide = Math.round(w * m.a);
  if (!still || wide < 1) return void g.drawImage(img, x, y, w, h);
  const key = `${name}:${wide}`;
  let c = sheets.get(key);
  if (!c) {
    const made = actionCanvas(wide, h * m.a);
    if (!made) return void g.drawImage(img, x, y, w, h);
    made.ctx.imageSmoothingQuality = g.imageSmoothingQuality;
    made.ctx.drawImage(img, 0, 0, made.canvas.width, made.canvas.height);
    if (sheets.size >= 6) sheets.delete(sheets.keys().next().value!);
    sheets.set(key, (c = made.canvas));
  }
  g.drawImage(c, (Math.round(x * m.a + m.e) - m.e) / m.a, (Math.round(y * m.a + m.f) - m.f) / m.a, c.width / m.a, c.height / m.a);
}
function paintBack(g: Ctx, f: Sk15Frame, o: Sk15Back): void {
  const high = clamp01((o.ground / 10 - 60) / 120);
  const lift = mix(-18, 0, f.tall) * (o.back > 0 ? 0 : 1);
  const hor = mix(mix(620, 860, high), o.ground - 118 * o.z, o.back) + lift;
  const sky = g.createLinearGradient(0, 0, 0, hor);
  for (const [t, r, gg, b] of SKY) sky.addColorStop(t, `rgb(${r},${gg},${b})`);
  g.fillStyle = sky;
  g.fillRect(f.left, 0, f.W, f.H);
  g.fillStyle = "#e8e8ff";
  for (let i = 0; i < 120; i++) {
    const y = Math.pow(actionHash(i, 2), 1.5) * hor * 0.62;
    g.globalAlpha = clamp01((0.2 + actionHash(i, 3) * 0.6) * (1 - y / (hor * 0.7)));
    const r = 0.35 + Math.pow(actionHash(i, 4), 5) * 0.9;
    g.fillRect(f.left + actionHash(i, 1) * f.W - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
  const m = sk15Moon(o);
  actionGlow(g, m.x, m.y + lift, m.r * 5.2, "#ffd9c4", 0.3, 1.5);
  const moon = actionImage("skyline/moon");
  if (moon) g.drawImage(moon, m.x - m.r, m.y + lift - m.r, m.r * 2, m.r * 2);
  else {
    g.fillStyle = "#f0e2c8";
    g.beginPath();
    g.arc(m.x, m.y + lift, m.r, 0, Math.PI * 2);
    g.fill();
  }
  const base = mix(mix(760, 960, high) + lift, o.ground + 4, o.back);
  const size = mix(1, o.z * 2.47, o.back) * Math.max(1, f.W / 430);
  CITY.forEach(([name, down], i) => {
    const img = actionImage(name as ActionArtName);
    const y = base + down * size;
    if (img) {
      const w = 430 * size;
      const h = (w * img.height) / img.width;
      layCity(g, name, img, SK15_W / 2 - w / 2, y - h, w, o.back === 0);
      if (y < f.H) {
        g.fillStyle = ["#9c5580", "#7c4678", "#552f70"][i]!;
        g.fillRect(f.left, y - 0.5, f.W, f.H - y + 1);
      }
    } else {
      g.fillStyle = ["#4c3172", "#38235f", "#22194c"][i]!;
      for (let n = -1; n < 7; n++) {
        const w = (70 + actionHash(n + 9, i) * 40) * size;
        const h = (300 + actionHash(n + 9, i + 5) * 260 - i * 60) * size;
        g.fillRect(SK15_W / 2 + (n * 66 - 215) * size, y - h, w, f.H - y + h);
      }
    }
    if (i === 0) actionGlow(g, 200, base - 60 * size, 420 * size, "#ff9a86", 0.18, 1.5);
  });
}
/** The moon goes over as the tower climbs, as in the signed pictures: right of the hook to 17 floors, left of it from 26. */
export function sk15Moon(o: Sk15Back): { x: number; y: number; r: number } {
  const over = ramp(17, 26, o.up);
  const x = mix(318 + o.up * 0.5, 62 + o.up * 0.75, over);
  const r = mix(30 + Math.min(4, o.up * 0.25), 32 + Math.max(0, o.up - 26) * 0.57, over);
  return { x: mix(x, over < 0.5 ? 344 : 60, o.back), y: mix(196 + 2.55 * o.up, 142, o.back), r: mix(r, over < 0.5 ? 26 : 32, o.back) };
}

interface Layer {
  canvas: HTMLCanvasElement;
  ctx: Ctx;
  key: string;
  /** Its px to a design px. */
  px: number;
}
const layers = new WeakMap<Ctx, Layer>();
/** The night behind, painted once and laid down again until the camera moves or a picture arrives. */
export function sk15Backdrop(ctx: Ctx, f: Sk15Frame, o: Sk15Back, light = 0, home: Ctx = ctx): void {
  const px = Math.min(2, Math.max(1, ctx.getTransform().a || 1));
  const w = Math.ceil(f.W * px);
  const h = Math.ceil(f.H * px);
  let layer = layers.get(home);
  // At its own size, one of its px to one of the canvas's: several times quicker than stretched by a hair.
  const lay = (q: Layer) => ctx.drawImage(q.canvas, f.left, 0, q.canvas.width / q.px, q.canvas.height / q.px);
  if (home !== ctx) {
    if (layer) lay(layer);
    return;
  }
  if (!layer || layer.canvas.width !== w || layer.canvas.height !== h || layer.px !== px) {
    const made = actionCanvas(w, h);
    if (!made || made.canvas.width !== w) {
      paintBack(ctx, f, o);
      return;
    }
    layers.set(ctx, (layer = { ...made, key: "", px }));
  }
  const key = `${o.ground.toFixed(1)}:${o.back.toFixed(3)}:${o.up.toFixed(2)}:${actionArtVersion()}`;
  if (layer.key !== key) {
    layer.key = key;
    layer.ctx.setTransform(px, 0, 0, px, -f.left * px, 0);
    paintBack(layer.ctx, f, o);
  }
  lay(layer);
  if (light > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, light);
    lay(layer);
    if (light > 1) {
      ctx.globalAlpha = light - 1;
      lay(layer);
    }
    ctx.restore();
  }
}

/* ---- the floors ---- */

const ROOM_W = 75;
const ROOM_H = 108;
const floors = new Map<string, HTMLCanvasElement>();
let floorsAt = -1;

/** One floor's front, `w` px wide at `scale`: a room behind each window, the same rooms for the same floor every time. */
function paintFloor(g: Ctx, index: number, w: number, lit: boolean): void {
  const rooms = actionImage("skyline/rooms");
  const n = Math.max(1, Math.round(w / 25));
  const b = w / n;
  for (let i = 0; i < n; i++) {
    const j = actionHash(index * 31 + 7, i) > 0.14 ? Math.floor(actionHash(index * 31 + 7, i + 50) * 14) : 6;
    if (rooms) {
      const flip = actionHash(index, i + 90) < 0.5;
      g.save();
      g.translate(i * b + (flip ? b : 0), 0);
      if (flip) g.scale(-1, 1);
      g.drawImage(rooms, j * ROOM_W, lit ? 0 : ROOM_H, ROOM_W, ROOM_H, 0, 0, b + 0.3, SK15_FLOOR);
      g.restore();
      continue;
    }
    g.fillStyle = SILVER;
    g.fillRect(i * b, 0, b + 0.3, SK15_FLOOR);
    g.fillStyle = lit ? (j % 3 ? "#ffd95a" : "#2f58bd") : "#1a1a30";
    g.fillRect(i * b + 1.4, 2.6, Math.max(0.5, b - 2.8), SK15_FLOOR - 7.6);
  }
}
function floorPicture(index: number, w: number, lit: boolean, scale: number): HTMLCanvasElement | null {
  if (floorsAt !== actionArtVersion()) {
    floors.clear();
    floorsAt = actionArtVersion();
  }
  const key = `${index}:${w.toFixed(2)}:${lit ? 1 : 0}:${scale}`;
  let made = floors.get(key);
  if (!made) {
    const c = actionCanvas(w * scale, SK15_FLOOR * scale);
    if (!c || c.canvas.width < 2) return null;
    c.ctx.setTransform(c.canvas.width / w, 0, 0, c.canvas.height / SK15_FLOOR, 0, 0);
    paintFloor(c.ctx, index, w, lit);
    if (floors.size > 110) floors.delete(floors.keys().next().value!);
    floors.set(key, (made = c.canvas));
  }
  return made;
}
const scaleOf = (ctx: Ctx, z: number) => Math.max(1, Math.min(3, Math.ceil((ctx.getTransform().a / z || 1) * 2) / 2));

/** A floor with its left edge at `x` and its top at `y`; `on` is how far its rooms are lit (0 to 1). */
export function sk15Floor(ctx: Ctx, index: number, x: number, y: number, w: number, on = 1): void {
  if (w <= 0.2) return;
  const scale = scaleOf(ctx, 1);
  const lay = (lit: boolean, a: number) => {
    const pic = floorPicture(index, w, lit, scale);
    ctx.save();
    ctx.globalAlpha *= a;
    if (pic) ctx.drawImage(pic, x, y, w, SK15_FLOOR);
    else {
      ctx.translate(x, y);
      paintFloor(ctx, index, w, lit);
    }
    ctx.restore();
  };
  if (on < 1) lay(false, 1);
  if (on > 0.01) lay(true, on);
}

/** The deck on a floor's top edge, seen from the eye level: it leans in from both edges. */
export function sk15Deck(ctx: Ctx, x: number, y: number, w: number, eye: number, colour: string, rim: string): void {
  const rise = Math.max(0, (y - eye) * 0.0683);
  if (rise < 0.6 || w < 2) return;
  const lean = Math.min(w * 0.034 + 1, 12);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + 0.4);
  ctx.lineTo(x + lean, y - rise);
  ctx.lineTo(x + w - lean, y - rise);
  ctx.lineTo(x + w, y + 0.4);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 0.7, y);
  ctx.lineTo(x + lean, y - rise);
  ctx.moveTo(x + w - 0.7, y);
  ctx.lineTo(x + w - lean, y - rise);
  ctx.stroke();
}

/** The roof of a floor in the air, seen from above: its ridge and the seams to it from the four corners. */
function sk15Tiles(ctx: Ctx, x: number, y: number, w: number, eye: number): void {
  const rise = (y - eye) * 0.0683;
  if (rise < 3 || w < 40) return;
  const lean = Math.min(w * 0.034 + 1, 12);
  const l = x + w * 0.2;
  const r = x + w * 0.8;
  const m = y - rise * 0.52;
  ctx.fillStyle = "rgba(40,42,72,.34)";
  ctx.beginPath();
  ctx.moveTo(l, m);
  ctx.lineTo(x + lean, y - rise);
  ctx.lineTo(x + w - lean, y - rise);
  ctx.lineTo(r, m);
  ctx.fill();
  ctx.strokeStyle = "rgba(34,34,60,.62)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [e, c, d] of [[l, x, 1], [r, x + w, -1]] as const) {
    ctx.moveTo(c + d, y - 0.6);
    ctx.lineTo(e, m);
    ctx.lineTo(c + d * lean, y - rise);
  }
  ctx.moveTo(l, m);
  ctx.lineTo(r, m);
  ctx.stroke();
}

/** Steel supports over a box: crossed orange struts with a bright rail along the top, edge to edge. */
export function sk15Steel(ctx: Ctx, x: number, y: number, w: number): void {
  if (w < 0.5) return;
  const img = actionImage("skyline/brace");
  const n = Math.max(1, Math.round(w / 26));
  const b = w / n;
  for (let i = 0; i < n; i++) {
    if (img) ctx.drawImage(img, x + i * b, y, b, SK15_FLOOR);
    else {
      ctx.strokeStyle = "#f06a12";
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x + i * b + 1.3, y + 1.3, Math.max(0, b - 2.6), SK15_FLOOR - 2.6);
      ctx.beginPath();
      ctx.moveTo(x + i * b + 2, y + 2);
      ctx.lineTo(x + (i + 1) * b - 2, y + SK15_FLOOR - 2);
      ctx.moveTo(x + (i + 1) * b - 2, y + 2);
      ctx.lineTo(x + i * b + 2, y + SK15_FLOOR - 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = STEEL_RAIL;
  ctx.fillRect(x, y, w, 1.6);
}

/** A narrow floor's supports folded flat against its own end, inside its edge. */
export function sk15Folded(ctx: Ctx, kind: number, x: number, y: number, w: number): void {
  if (kind !== SKYLINE_PLAN_NARROW_L && kind !== SKYLINE_PLAN_NARROW_R) return;
  const img = actionImage("skyline/fold");
  const fw = Math.min(15, w / 3);
  const left = kind === SKYLINE_PLAN_NARROW_L;
  ctx.fillStyle = "#3a1636";
  ctx.fillRect(left ? x : x + w - fw, y, fw, SK15_FLOOR);
  if (!img) return sk15Steel(ctx, left ? x : x + w - fw, y, fw);
  ctx.save();
  ctx.translate(left ? x : x + w, y);
  if (!left) ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, fw, SK15_FLOOR);
  // Highlight the outer flange and recess the seam against the cladding.
  ctx.fillStyle = "rgba(255,233,186,.68)";
  ctx.fillRect(0, 0, 1, SK15_FLOOR);
  ctx.fillStyle = "rgba(37,12,39,.66)";
  ctx.fillRect(fw - 1.5, 0, 1.5, SK15_FLOOR);
  ctx.restore();
}

/* ---- the crane ---- */

const JIB_TILE = 115;
/** The jib across the view with its three warning lamps; `lit` lamps still burn (a part is one going out). */
export function sk15Jib(ctx: Ctx, f: Sk15Frame, y: number, lit: number): void {
  const jib = actionImage("skyline/jib");
  if (jib) for (let x = f.left - ((f.left % JIB_TILE) + JIB_TILE) % JIB_TILE; x < f.left + f.W; x += JIB_TILE) ctx.drawImage(jib, x, y - 12, JIB_TILE + 0.3, 24);
  else {
    ctx.strokeStyle = "#e79a18";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const d of [-8.5, 8.5]) {
      ctx.moveTo(f.left, y + d);
      ctx.lineTo(f.left + f.W, y + d);
    }
    for (let x = f.left; x < f.left + f.W; x += 38) {
      ctx.moveTo(x, y + 8.5);
      ctx.lineTo(x + 19, y - 8.5);
      ctx.lineTo(x + 38, y + 8.5);
    }
    ctx.stroke();
  }
  const cx = SK15_LAMPS_X;
  const off = actionImage("skyline/lamps0");
  const on = actionImage("skyline/lamps3");
  if (off) ctx.drawImage(off, cx - 35, y - 11.5, 70, 23);
  else {
    ctx.fillStyle = "#20131f";
    ctx.fillRect(cx - 32, y - 10, 64, 20);
  }
  for (let i = 0; i < SKY15.lives; i++) {
    const a = clamp01(lit - i);
    const x = cx + (i - 1) * 20.2;
    if (!off) {
      ctx.fillStyle = "#3a1a20";
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (a <= 0) continue;
    const from = i === 0 ? 0 : 24.9 + (i - 1) * 20.2;
    const to = i === 2 ? 70 : 24.9 + i * 20.2;
    ctx.save();
    ctx.globalAlpha *= a;
    if (on) ctx.drawImage(on, (from / 70) * on.width, 0, ((to - from) / 70) * on.width, on.height, cx - 35 + from, y - 11.5, to - from, 23);
    else {
      ctx.fillStyle = "#ff2a20";
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    actionGlow(ctx, x, y, 17, "#ff1c10", 0.55 * a);
    actionGlow(ctx, x, y, 4.5, "#ff8a70", 0.5 * a, 1.5);
  }
}
/** The lamps' middle along the jib. */
export const SK15_LAMPS_X = 339;

/** The windsock on the jib: `blow` from hanging (0.22) to full (0.95), signed by the way it points. */
export function sk15Sock(ctx: Ctx, x: number, y: number, blow: number, t: number): void {
  const dir = blow < 0 ? -1 : 1;
  const b = Math.max(0.2, Math.min(0.98, Math.abs(blow)));
  ctx.strokeStyle = "#8f97ad";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 30);
  ctx.stroke();
  const at = (i: number) => ({ x: x + dir * (1 + i * 8.2 * b), y: y - 27.5 + Math.pow(i / 5, 1.6) * 16 * (1.15 - b) - Math.sin(i * 1.7 - t * 9) * 0.9 * b * (i / 3) });
  for (let i = 0; i < 5; i++) {
    const p = at(i);
    const q = at(i + 1);
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = -(q.y - p.y) / l;
    const ny = (q.x - p.x) / l;
    const r0 = 6 - i * 0.7;
    const r1 = r0 - 0.7;
    ctx.fillStyle = i % 2 ? "#dcd8e4" : "#f4511c";
    ctx.beginPath();
    ctx.moveTo(p.x + nx * r0, p.y + ny * r0);
    ctx.lineTo(q.x + nx * r1, q.y + ny * r1);
    ctx.lineTo(q.x - nx * r1, q.y - ny * r1);
    ctx.lineTo(p.x - nx * r0, p.y - ny * r0);
    ctx.fill();
    // The underside in shade.
    ctx.fillStyle = "rgba(40,10,50,.34)";
    ctx.beginPath();
    const s = ny * dir >= 0 ? 1 : -1;
    ctx.moveTo(p.x + nx * r0 * s * dir, p.y + ny * r0 * s * dir);
    ctx.lineTo(q.x + nx * r1 * s * dir, q.y + ny * r1 * s * dir);
    ctx.lineTo(q.x + nx * r1 * 0.2 * s * dir, q.y + ny * r1 * 0.2 * s * dir);
    ctx.lineTo(p.x + nx * r0 * 0.2 * s * dir, p.y + ny * r0 * 0.2 * s * dir);
    ctx.fill();
  }
}

let cone: HTMLCanvasElement | null | undefined;
/** The work light's cone from the trolley's lamp down over the drop (additive). */
export function sk15Cone(ctx: Ctx, x: number, y: number, len: number, a: number): void {
  if (a <= 0.01 || len < 20) return;
  if (cone === undefined) {
    const made = actionCanvas(96, 128);
    if (made && made.canvas.width === 96) {
      const img = made.ctx.createImageData(96, 128);
      for (let v = 0; v < 128; v++) {
        const t = (v + 0.5) / 128;
        const half = 0.03 + t * 0.9;
        const down = t < 0.35 ? mix(0.6, 0.24, t / 0.35) : mix(0.24, 0, (t - 0.35) / 0.65);
        for (let u = 0; u < 96; u++) {
          const d = Math.abs((u - 47.5) / 48);
          const i = (v * 96 + u) * 4;
          img.data[i] = 255;
          img.data[i + 1] = 232;
          img.data[i + 2] = 204;
          img.data[i + 3] = 255 * down * (1 - ramp(half - 0.05, half + 0.05, d));
        }
      }
      made.ctx.putImageData(img, 0, 0);
      cone = made.canvas;
    } else cone = null;
  }
  if (!cone) return;
  const half = len * 0.46;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(cone, x - half, y, half * 2, len);
  if (a > 1) {
    ctx.globalAlpha = Math.min(1, a - 1);
    ctx.drawImage(cone, x - half, y, half * 2, len);
  }
  ctx.restore();
}

export function sk15Trolley(ctx: Ctx, x: number, jib: number, light: number): void {
  const img = actionImage("skyline/trolley");
  if (img) ctx.drawImage(img, x - 17, jib + 6.5, 34, 17);
  else {
    ctx.fillStyle = "#59627c";
    ctx.fillRect(x - 15, jib + 10, 30, 6);
  }
  actionGlow(ctx, x, jib + 23, 48, "#fff0cf", light, 2);
  actionGlow(ctx, x, jib + 23, 17, "#ffffff", light, 1.5);
  actionGlow(ctx, x, jib + 23, 12, "#ffffff", light, 1.5);
}

/** The two falls of cable, the hook block and the yellow spreader, its middle at (x, y). */
export function sk15Spreader(ctx: Ctx, tx: number, jib: number, x: number, y: number, bar: number, tilt = 0): void {
  ctx.strokeStyle = "rgba(196,190,222,.8)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const s of [-3.5, 3.5]) {
    ctx.moveTo(tx + s, jib + 22);
    ctx.lineTo(x + s, y - 11);
  }
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  if (tilt) ctx.rotate(tilt);
  ctx.fillStyle = "#ffb545";
  ctx.beginPath();
  ctx.roundRect(-7.5, -12, 15, 8, 2);
  ctx.fill();
  ctx.fillStyle = "#ffc765";
  ctx.fillRect(-6.5, -11.4, 13, 2.4);
  ctx.fillStyle = "#f0a02c";
  ctx.fillRect(-bar / 2, -2, bar, 4);
  ctx.fillStyle = "#ffc765";
  ctx.fillRect(-bar / 2, -2, bar, 1.5);
  ctx.restore();
}

/** A floor on its slings under the spreader: its foot at `foot`, its edges the sim's. */
export function sk15Hanging(ctx: Ctx, s: SkylineState, index: number, kind: number, x: number, w: number, foot: number, tx: number, jib: number, eye: number, light: number): void {
  const top = foot - SK15_FLOOR;
  const mid = x + w / 2;
  const hook = top - 37;
  const bar = Math.min(w * 0.62, 110);
  sk15Spreader(ctx, tx, jib, mid, hook, bar);
  ctx.strokeStyle = "rgba(222,218,240,.85)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(mid + d * (bar / 2 - 2), hook + 2);
    ctx.lineTo(mid + d * Math.max(1, w / 2 - 4), top);
  }
  ctx.stroke();
  sk15Deck(ctx, x, top, w, eye, "#82849a", "#dfe4f4");
  sk15Tiles(ctx, x, top, w, eye);
  sk15Floor(ctx, index, x, top, w, light);
  sk15Folded(ctx, kind, x, top, w);
}

/* ---- the street ---- */

const lobbyOf = (w: number): ActionArtName => (w > 220 ? "skyline/lobby240" : w > 180 ? "skyline/lobby200" : w > 150 ? "skyline/lobby160" : "skyline/lobby140") as ActionArtName;
export function sk15Street(ctx: Ctx, f: Sk15Frame, cam: Sk15Cam, wide: number, front = false): void {
  if (cam.ground - 290 * cam.z > f.H) return;
  const near = actionImage(front ? "skyline/streetfront" : "skyline/street");
  const far = actionImage(front ? "skyline/widefront" : "skyline/wide");
  const spread = f.W > SK15_W + 2 ? 1 : wide;
  const street = (img: HTMLImageElement, up: number) => {
    const h = (SK15_W * img.height) / img.width;
    const put = (g: Ctx, x: number, y: number, z: number) => g.drawImage(img, x, y, SK15_W * z, h * z);
    if (cam.z === 1) kept(ctx, `sk:street:${front}`, 0, cam.ground - up, [0, 0, SK15_W, h], (g) => put(g, 0, 0, 1));
    else put(ctx, sx(cam, 0), cam.ground - up * cam.z, cam.z);
  };
  if (front) {
    // The site fence, the street lamps, the trees and the cars, over the tower's foot.
    if (near && spread < 1) street(near, 86);
    if (far && spread > 0) {
      const k = cam.z / 0.66;
      ctx.save();
      ctx.globalAlpha *= spread;
      ctx.drawImage(far, SK15_W / 2 - 350 * k, cam.ground - 52.6 * k, 700 * k, (700 * k * far.height) / far.width);
      ctx.restore();
    }
    return;
  }
  if (spread < 1) {
    if (near) street(near, 286);
    else {
      ctx.fillStyle = "#1c1a30";
      ctx.fillRect(f.left, cam.ground + 14, f.W, f.H);
      ctx.fillStyle = "#6d6a7c";
      ctx.fillRect(f.left, cam.ground, f.W, 14);
    }
  }
  if (spread > 0 && far) {
    // The stood-back street: its picture is at 0.66 of the play camera's size.
    const k = cam.z / 0.66;
    ctx.save();
    ctx.globalAlpha *= spread;
    const w = 700 * k;
    const h = (w * far.height) / far.width;
    ctx.drawImage(far, SK15_W / 2 - w / 2, cam.ground - 252.6 * k, w, h);
    const foot = cam.ground - 252.6 * k + h;
    if (foot < f.H) {
      ctx.fillStyle = "#17121f";
      ctx.fillRect(f.left, foot - 1, f.W, f.H - foot + 2);
    }
    ctx.restore();
  }
}

/* ---- the tower ---- */

export interface Sk15Tower {
  /** The top floor's own height off its place while it falls, and how far its steel is open. */
  fall?: number;
  open?: number;
  /** The tower's lean at its roof (px) and its squash. */
  sway?: number;
  /** How bright each floor is lit past its rooms' own light (the win's run of light). */
  bright?: (i: number) => number;
  /** First visible design row when painting only the strip below play. */
  clipTop?: number;
  /** Leave the top floor out (the caller draws it). */
  without?: number;
}
export function sk15Tower(ctx: Ctx, s: SkylineState, f: Sk15Frame, cam: Sk15Cam, o: Sk15Tower = {}): void {
  const last = o.without ?? s.placed;
  const steel = s.pairs!.steel;
  const h = cam.ground - cam.roof || 1;
  const lowest = Math.max(0, Math.floor((cam.ground - f.H) / (SK15_FLOOR * cam.z)) - 1);
  ctx.save();
  ctx.translate(sx(cam, 0), cam.ground);
  ctx.scale(cam.z, cam.z);
  // A damped shear from the pavement, under 2 px at the roof.
  if (o.sway) ctx.transform(1, 0, -o.sway / h, 1, 0, 0);
  const eye = (cam.eye - cam.ground) / cam.z;
  // The floor's bottom casts a 2.4 px shadow. Leave a whole extra floor for its trim.
  const highest = o.clipTop ? Math.min(last, Math.ceil((cam.ground - o.clipTop) / (SK15_FLOOR * cam.z)) + 1) : last;
  for (let i = lowest; i <= highest; i++) {
    const b = s.blocks[i]!;
    const top = -(i + 1) * SK15_FLOOR - (i === last ? (o.fall ?? 0) : 0);
    const x = b.x / P;
    const w = b.w / P;
    if (i === 0) {
      const img = actionImage(lobbyOf(w));
      sk15Deck(ctx, x, top, w, eye, "#3c3a63", "#aeb4d6");
      if (img) ctx.drawImage(img, x - 10, -40, w + 20, 42);
      else {
        ctx.fillStyle = SILVER;
        ctx.fillRect(x, top, w, SK15_FLOOR);
        ctx.fillStyle = "#f2ad62";
        ctx.fillRect(x + 4, top + 6, w - 8, SK15_FLOOR - 9);
      }
      if (last === 0) sk15Deck(ctx, x, top, w, eye, "#3c3a63", "#aeb4d6");
      continue;
    }
    // The floor's shade on the one under it.
    ctx.fillStyle = "rgba(20,8,48,.2)";
    const under = s.blocks[i - 1]!;
    const l = Math.max(b.x, under.x) / P;
    const r = Math.min(b.x + b.w, under.x + under.w) / P;
    if (r > l && !(i === last && o.fall)) ctx.fillRect(l, top + SK15_FLOOR, r - l, 2.4);
    sk15Deck(ctx, x, top, w, eye, i === last ? "#34386a" : "#2b2a56", "#c9cfe8");
    sk15Floor(ctx, i, x, top, w);
    for (let n = 0; n < steel.length; n += 3) {
      if (steel[n] !== i) continue;
      const bw = (steel[n + 2]! / P) * (i === s.placed ? (o.open ?? 1) : 1);
      const bx = steel[n + 1]! < b.x ? x - bw : x + w;
      sk15Deck(ctx, bx, top, bw, eye, "#2e1248", "#c0561c");
      sk15Steel(ctx, bx, top, bw);
    }
    const lit = o.bright?.(i) ?? 0;
    if (lit > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, lit);
      sk15Floor(ctx, i, x, top, w);
      // The lamp's own faint light is for the rooms: the steel keeps the colour a player aims by.
      if (lit > 0.15) for (let n = 0; n < steel.length; n += 3) if (steel[n] === i) sk15Steel(ctx, steel[n + 1]! / P, top, steel[n + 2]! / P);
      ctx.restore();
    }
  }
  ctx.restore();
}

/* ---- dust and sparks ---- */

export function sk15Dust(ctx: Ctx, x: number, y: number, size: number, a: number, seed: number, colour = "#d8a496"): void {
  if (a <= 0.01) return;
  for (let i = 0; i < 5; i++) {
    const r = size * (0.34 + actionHash(seed, i) * 0.3);
    puff(ctx, x + (actionHash(seed, i + 10) - 0.5) * size * 0.9, y + (actionHash(seed, i + 20) - 0.6) * size * 0.5, r, a * (0.5 + actionHash(seed, i + 30) * 0.5), colour);
  }
}
const puffs = new Map<string, HTMLCanvasElement | null>();
function puff(ctx: Ctx, x: number, y: number, r: number, a: number, colour: string): void {
  let img = puffs.get(colour);
  if (img === undefined) {
    const made = actionCanvas(64, 64);
    if (made) {
      const n = parseInt(colour.slice(1), 16);
      const rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
      const g = made.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${rgb},.8)`);
      g.addColorStop(0.5, `rgba(${rgb},.42)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      made.ctx.fillStyle = g;
      made.ctx.fillRect(0, 0, 64, 64);
    }
    puffs.set(colour, (img = made?.canvas ?? null));
  }
  if (!img) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, a);
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = was;
}
/** Sparks thrown from (x, y), `t` seconds ago. */
export function sk15Sparks(ctx: Ctx, x: number, y: number, t: number, seed: number, n: number, speed: number, colour = "#ffd98a", up = 0.6): void {
  const life = 0.55;
  if (t < 0 || t > life) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = actionHash(seed, i) * Math.PI * 2;
    const v = speed * (0.4 + actionHash(seed, i + 40) * 0.8);
    const vx = Math.cos(a) * v;
    const vy = Math.sin(a) * v - speed * up;
    if (t > life * (0.5 + actionHash(seed, i + 80) * 0.5)) continue;
    const at = (q: number) => [x + vx * q, y + vy * q + 420 * q * q] as const;
    const [ax, ay] = at(t);
    const [bx, by] = at(Math.max(0, t - 0.035));
    ctx.moveTo(bx, by);
    ctx.lineTo(ax, ay);
  }
  ctx.globalAlpha = 1 - (t / life) ** 2;
  ctx.stroke();
  ctx.restore();
}

/* ---- play ---- */

export interface Sk15Piece {
  x: number;
  w: number;
  index: number;
  dir: number;
  /** The tick it broke off at, and what it is: a cut end, or a whole floor that missed. */
  at: number;
  lost: boolean;
  kind: number;
  y: number;
}
export interface Sk15Memory {
  tick: number;
  placed: number;
  lost: number;
  x: number;
  w: number;
  landAt: number;
  lostAt: number;
  hangAt: number;
  from: number;
  trolley: number;
  up: number;
  sock: number;
  perfect: boolean;
  pieces: Sk15Piece[];
}
const memories = new WeakMap<Ctx, Sk15Memory>();
/** The camera's own floor count and what is falling, as last drawn (the finish starts from them). */
export const sk15Memory = (ctx: Ctx): Sk15Memory | undefined => memories.get(ctx);

function remember(ctx: Ctx, s: SkylineState, cam: Sk15Cam): Sk15Memory {
  let m = memories.get(ctx);
  const lost = s.livesLost ?? 0;
  const mid = (s.x + s.w / 2) / P;
  if (!m || cutSince(m) || s.tick < m.tick || s.placed < m.placed || lost < m.lost) {
    memories.set(ctx, (m = { tick: s.tick, placed: s.placed, lost, x: s.x, w: s.w, landAt: -999, lostAt: -999, hangAt: -999, from: mid, trolley: mid, up: s.placed, sock: 0.22, perfect: false, pieces: [] }));
  }
  const gone = s.tick - m.tick;
  if (s.placed > m.placed) {
    const b = s.blocks[s.placed]!;
    m.landAt = s.tick;
    m.perfect = s.perfectTick === s.tick || s.tick - s.perfectTick < 6;
    m.hangAt = s.tick;
    m.from = m.trolley;
    if (m.x < b.x && m.x + m.w > b.x && b.x - m.x > 512) m.pieces.push({ x: m.x / P, w: (b.x - m.x) / P, index: s.placed + 70, dir: -1, at: s.tick + SK15_FALL, lost: false, kind: 0, y: 0 });
    const end = m.x + m.w - b.x - b.w;
    if (end > 512 && m.x < b.x + b.w) m.pieces.push({ x: (b.x + b.w) / P, w: end / P, index: s.placed + 71, dir: 1, at: s.tick + SK15_FALL, lost: false, kind: 0, y: 0 });
  }
  if (lost > m.lost) {
    const x = (s.lostX ?? m.x) / P;
    const w = (s.lostW ?? m.w) / P;
    const on = s.blocks[s.placed]!;
    m.lostAt = s.tick;
    m.hangAt = s.tick;
    m.from = m.trolley;
    m.pieces.push({ x, w, index: s.placed + 1, dir: x + w / 2 > (on.x + on.w / 2) / P ? 1 : -1, at: s.tick, lost: true, kind: skylinePlanAt(s, s.placed), y: -cam.hang });
  }
  m.pieces = m.pieces.filter((p) => s.tick - p.at < 110);
  const still = reducedMotion();
  // The camera climbs once a floor is down.
  const to = still || s.tick - m.landAt >= SK15_FALL ? s.placed : s.placed - 1;
  m.up = still || gone > 30 ? s.placed : m.up + (to - m.up) * (1 - Math.pow(0.88, Math.max(0, gone)));
  if (Math.abs(to - m.up) < 0.004) m.up = to;
  const near = ramp(0, LOWER, s.tick - m.hangAt);
  m.trolley = still ? mid : mix(m.from, mid, near);
  const wind = skylineGustAt(s, s.tick);
  const flag = skylineFlagAt(s, s.tick);
  const blow = wind ? wind * 0.95 : flag ? flag * 0.55 : 0.22 * (m.sock < 0 ? -1 : 1);
  m.sock = still || gone > 30 ? blow : m.sock + (blow - m.sock) * (1 - Math.pow(0.9, Math.max(0, gone)));
  Object.assign(m, { tick: s.tick, placed: s.placed, lost, x: s.x, w: s.w });
  return m;
}

/** A piece on its way down: `t` seconds after it broke off, from beside the roof. */
export function sk15Piece(ctx: Ctx, p: Sk15Piece, roof: number, t: number, z = 1): void {
  const drop = p.lost ? Math.max(0, t - 0.16) : t;
  const y = roof + p.y + SK15_FLOOR / 2 + 60 * t + 640 * t * t;
  const x = p.x + p.w / 2 + p.dir * (10 + 60 * drop) * Math.min(1, drop * 8);
  ctx.save();
  ctx.translate(sx({ z } as Sk15Cam, x), y);
  ctx.scale(z, z);
  ctx.rotate(p.dir * (drop * 1.9 + drop * drop * 1.2));
  sk15Deck(ctx, -p.w / 2, -SK15_FLOOR / 2, p.w, -SK15_FLOOR / 2 - 130, "#4b5282", "#c9d1ea");
  sk15Floor(ctx, p.index, -p.w / 2, -SK15_FLOOR / 2, p.w, clamp01(1 - drop * 2.4));
  sk15Folded(ctx, p.kind, -p.w / 2, -SK15_FLOOR / 2, p.w);
  ctx.restore();
}

/** The next two floors, small, on their own cables under the jib's left end. */
export function sk15Next(ctx: Ctx, s: SkylineState, jib: number, shift: number): void {
  const p = s.pairs!;
  const left = 14;
  const on = s.blocks[s.placed]!.w;
  let roof = Math.max(on, p.bw > 0 ? p.roof : 0);
  const kindNow = skylinePlanAt(s, s.placed);
  if (kindNow === SKYLINE_PLAN_FLOOR) roof = on;
  let x = left;
  for (let n = 1; n <= 2; n++) {
    const i = s.placed + n;
    if (i >= SKY15.floors) return;
    const kind = skylinePlanAt(s, i);
    const w = ((kind === SKYLINE_PLAN_NARROW_L || kind === SKYLINE_PLAN_NARROW_R ? (roof * SKY15.narrowQuarters) / 4 : roof) / P) * 0.31;
    // A new pair moves along from the right, and the second comes down from the jib.
    const at = x + (n === 1 ? shift * (w + 8) : 0);
    const down = n === 2 ? mix(1, 0.25, shift) : 1;
    ctx.save();
    ctx.globalAlpha *= n === 2 ? 1 - shift : 1;
    ctx.strokeStyle = "rgba(190,184,216,.5)";
    ctx.lineWidth = 0.8;
    const foot = jib + 9 + 57 * down;
    ctx.beginPath();
    for (const d of [-0.4, 0.4]) {
      ctx.moveTo(at + w * (0.5 + d), jib + 9);
      ctx.lineTo(at + w * (0.5 + d), foot - 11);
    }
    ctx.stroke();
    ctx.translate(at, foot - SK15_FLOOR * 0.31);
    ctx.scale(0.31, 0.31);
    sk15Floor(ctx, i + 1, 0, 0, w / 0.31);
    sk15Folded(ctx, kind, 0, 0, w / 0.31);
    ctx.restore();
    x += w + 8;
  }
}

const sinks = (t: number) => Math.exp(-5.5 * t) * Math.sin(t * 17);

/** The scene over the canvas and the scenery that runs on under it, both from one camera. */
export function sk15Stage(ctx: Ctx, size: CanvasSize, paint: (c: Ctx, f: Sk15Frame) => void): void {
  const f = sk15Frame({ width: size.width, height: sceneBottom(ctx, size.width, size.height) });
  const at = (c: Ctx) => {
    c.save();
    c.scale(f.k, f.k);
    c.translate(-f.left, 0);
    paint(c, f);
    c.restore();
  };
  at(ctx);
  actionFoot(ctx, size.width, size.height, at);
}

/** Play. */
export function drawSkyline15Play(ctx: Ctx, s: SkylineState, size: CanvasSize): void {
  const still = reducedMotion();
  let m: Sk15Memory | null = null;
  sk15Stage(ctx, size, (c, f) => {
    m ??= remember(ctx, s, sk15Cam(f, s.placed));
    sk15Scene(c, s, f, sk15Cam(f, m.up), m, still, ctx, c === ctx ? 0 : size.height / f.k);
  });
}

/** The crane's lamp lights the rooms under it too: the top two floors, a little. */
const underLamp = (placed: number) => (i: number): number => (i === placed ? 0.12 : i === placed - 1 ? 0.07 : 0);
function sk15Scene(ctx: Ctx, s: SkylineState, f: Sk15Frame, cam: Sk15Cam, m: Sk15Memory, still: boolean, home: Ctx, clipTop: number): void {
  const t = still ? 0 : s.tick / 60;
  sk15Backdrop(ctx, f, sk15BackOf(s, cam, m.up), 0, home);
  const x = s.x / P;
  const w = s.w / P;
  const since = s.tick - m.landAt;
  const falling = !still && since < SK15_FALL;
  // Where the roof really is while the camera catches up.
  const roof = cam.ground - (s.placed + 1) * SK15_FLOOR;
  if (clipTop <= cam.roof + 46) sk15Cone(ctx, m.trolley, cam.jib + 22, cam.roof - cam.jib + 22, 1);
  sk15Street(ctx, f, cam, 0);
  const age = (since - SK15_FALL) / 60;
  const sway = !still && age >= 0 && age < 1 ? 1.7 * sinks(age) : 0;
  const drop = falling ? cam.hang * (1 - (since / SK15_FALL) ** 2) : 0;
  sk15Tower(ctx, s, f, cam, { clipTop, fall: drop, open: still ? 1 : falling ? 0 : ramp(0, UNFOLD, since - SK15_FALL + 3), sway, bright: underLamp(s.placed) });
  sk15Street(ctx, f, cam, 0, true);
  const top = s.blocks[s.placed]!;
  if (s.placed > 0 && age >= 0 && age < 0.6 && !still) {
    const l = top.x / P;
    const r = (top.x + top.w) / P;
    const y = roof + SK15_FLOOR;
    if (m.perfect) {
      // A true landing: a line of light along the join, and a few sparks from its ends.
      const a = 1 - age / 0.45;
      if (a > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = a;
        ctx.fillStyle = "#ffe39a";
        ctx.fillRect(l, y - 1.2, r - l, 2.4);
        // The weld runs out from the centre to the two real cut edges.
        const half = (r - l) / 2, reach = half * (1 - a * a);
        const width = Math.min(half - reach, 7);
        ctx.fillStyle = "#fffbe4";
        ctx.fillRect(l + half - reach - width, y - 2.4, width, 4.8);
        ctx.fillRect(l + half + reach, y - 2.4, width, 4.8);
        ctx.restore();
        actionGlow(ctx, l, y, 26, "#ffd070", 0.6 * a);
        actionGlow(ctx, r, y, 26, "#ffd070", 0.6 * a);
      }
      sk15Sparks(ctx, l, y, age, s.placed, 7, 120);
      sk15Sparks(ctx, r, y, age, s.placed + 500, 7, 120);
    }
    for (const [d, e] of [[-1, l], [1, r]] as const) sk15Dust(ctx, e + d * (3 + age * 24), y - 2, 16 + age * 34, 0.34 * (1 - age / 0.6), s.placed * 2 + d);
  }
  for (const p of m.pieces) {
    const at = (s.tick - p.at) / 60;
    if (still) continue;
    if (at < 0) {
      // Still part of the floor coming down.
      sk15Floor(ctx, p.index, p.x, roof - drop, p.w);
    } else sk15Piece(ctx, p, roof, at);
    if (!p.lost && at >= 0) {
      const edge = p.dir > 0 ? p.x : p.x + p.w;
      sk15Dust(ctx, edge + p.dir * at * 30, roof + SK15_FLOOR * 0.7 + at * 60, 20 + at * 46, 0.5 * (1 - at / 0.7), p.index);
      sk15Sparks(ctx, edge, roof + SK15_FLOOR * 0.6, at, p.index, 8, 110, "#ffcf9a", 0.3);
    }
  }
  // The crane and all three hanging loads are above the roof. Falling pieces can reach the street.
  if (clipTop > cam.roof) return sk15Haze(ctx, f, cam);
  // The floor on the hook: it comes down from the jib, always at the sim's own place across.
  const lower = still ? 1 : ramp(0, LOWER, s.tick - m.hangAt);
  const foot = mix(cam.jib + 78, cam.roof - cam.hang, lower);
  sk15Hanging(ctx, s, s.placed + 1, skylinePlanAt(s, s.placed), x, w, foot, m.trolley, cam.jib, cam.eye, 1);
  sk15Next(ctx, s, cam.jib, still ? 0 : 1 - ramp(0, LOWER, s.tick - m.landAt));
  sk15Trolley(ctx, m.trolley, cam.jib, 1);
  sk15Sock(ctx, SK15_SOCK_X, cam.jib - 8, m.sock, t);
  sk15Jib(ctx, f, cam.jib, sk15Lamps(s, m.lostAt, still));
  sk15Haze(ctx, f, cam);
}
export const SK15_SOCK_X = 266;

/** How many lamps burn: the one just lost flickers out. */
export function sk15Lamps(s: SkylineState, lostAt: number, still: boolean): number {
  const left = s.lives ?? 0;
  const age = s.tick - lostAt;
  if (still || age >= 34) return left;
  return left + ([1, 0.2, 1, 0.9, 0.1, 0.7, 0.3, 0.05][Math.floor(age / 4.3)] ?? 0);
}
export function sk15BackOf(_s: SkylineState, cam: Sk15Cam, up: number): Sk15Back {
  return { ground: cam.ground, back: cam.back, z: cam.z, up };
}
/** The evening's weight at the foot of the picture, where the tower goes down out of sight. */
export function sk15Haze(ctx: Ctx, f: Sk15Frame, cam: Sk15Cam): void {
  const a = ramp(f.H + 40, f.H + 300, cam.ground) * (1 - cam.back);
  if (a <= 0.01) return;
  const g = ctx.createLinearGradient(0, f.H - 210, 0, f.H);
  g.addColorStop(0, "rgba(26,20,64,0)");
  g.addColorStop(1, `rgba(26,20,64,${0.46 * a})`);
  ctx.fillStyle = g;
  ctx.fillRect(f.left, f.H - 210, f.W, 210);
}

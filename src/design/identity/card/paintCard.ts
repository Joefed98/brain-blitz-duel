/**
 * The player card painted on a canvas (stage 6 PR 9, the stage 8 hand-off): the share image at 1080 draws the same card
 * the screens show, from the same layers, crop and windows (rules.ts). `paintCard(ctx, player, box)` fits the card to
 * the box as `CardInBox` does (`cardForBox`, unbounded: a share canvas may hold a card larger than any screen's), lays it
 * out at the size the DOM card would have (`refSize`: the full card 240–343 px wide, the mini card 40–150 px tall, so
 * every floor and fit matches the DOM card exactly), then scales that layout to the box. Images (the card art, the
 * frame, the avatar, the emblem and pins) are drawn at the box's own pixel size, so nothing is blurred by the scale.
 *
 * Browser only (it reads the card's tokens from the page and loads images). It resolves with the boxes it painted, in
 * the canvas's own pixels, so checks can lay them beside the DOM card's (card-art-fit-check).
 *
 * The name is fitted as FitName fits it: its stylesheet size if it fits on one line, else smaller down to its floor, else
 * two lines (never more, never cut). A name colour draws its own gradient where it has one; its other effects (an image
 * fill, motion) are the DOM card's alone.
 */
import { SHOP_KIT_ART } from "@/components/shop/shopKitArt.data";
import { badgeRender, cardPinTint, emblemRender, top500EmblemUrl } from "@/design/art/rewardArt";

import { avatarMarkup, DEFAULT_AVATAR } from "../avatars";
import { CARD_ARTS, FRAMES, NAME_COLOURS } from "../liveArt";
import { DEFAULT_CARD_ART, DEFAULT_FRAME, fill, knownLook, playerNumberLabel } from "../PlayerCard";
import { playerInitial } from "@/lib/duel/playerLook";
import type { CardPlayer } from "./PlayerCards";
import {
  ART_H,
  ART_W,
  cardForBox,
  cropFor,
  deepFade,
  frameContent,
  frameWindow,
  FULL_H,
  FULL_MAX_PX,
  FULL_MIN_PX,
  FULL_W,
  FULL_WINDOW_INSET,
  MINI_H,
  MINI_MAX_PX,
  MINI_MIN_PX,
  MINI_W,
  miniLayers,
  tierLabel,
  toneOf,
  type Crop,
} from "./rules";

export interface PaintBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What `paintCard` drew, in the canvas's pixels (each box absent when that piece is not on the card). */
export interface PaintedCard {
  size: "full" | "mini" | "none";
  /** The card's own box (centred in the box asked for). */
  card: PaintBox;
  /** The size the DOM card would be drawn at for the same layout (full: its width; mini: its height). */
  ref: number;
  /** canvas px per DOM px. */
  scale: number;
  window?: PaintBox;
  crop?: Crop;
  avatar?: PaintBox;
  name?: PaintBox & { font: number; lines: 1 | 2; text: string[] };
  emblem?: PaintBox;
  pins: PaintBox[];
  pill?: PaintBox;
}

export interface PaintOptions {
  /** Stage 8's blank card (no name, avatar or player colour). */
  blank?: boolean;
  /** Force a size; by default the box decides (cardForBox). */
  size?: "full" | "mini";
  /** The full card laid out at this DOM width, whatever the box (a live card drawn at 240 and scaled to its place). */
  ref?: number;
  /** Under the room moments' stage light (stage.css `.mstage-lit`): the player's room colour, which a plain card takes. */
  lit?: string;
}

/* ---------------------------------------------------------------- the stage's light on a card */

/** The curve that lifts a card's art (the dark parts most), then its colour: the SVG filter on a live card, the same sums here. */
export const LIFT = { amplitude: 1.16, exponent: 0.54, saturate: 1.35 };
const LIFTED = new Uint8ClampedArray(256).map((_, i) => 255 * LIFT.amplitude * (i / 255) ** LIFT.exponent);

/** A picture's pixels lifted, at w x h px. */
function lifted(img: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, c.width, c.height);
  const px = g.getImageData(0, 0, c.width, c.height), d = px.data, s = LIFT.saturate;
  for (let i = 0; i < d.length; i += 4) {
    const r = LIFTED[d[i]!]!, gr = LIFTED[d[i + 1]!]!, b = LIFTED[d[i + 2]!]!, grey = (0.213 * r + 0.715 * gr + 0.072 * b) * (1 - s);
    d[i] = grey + s * r;
    d[i + 1] = grey + s * gr;
    d[i + 2] = grey + s * b;
  }
  g.putImageData(px, 0, 0);
  return c;
}
interface LitInk {
  ink: string;
  name: string;
  strip: string;
  base: string;
  baseLow: string;
  scrim: string;
  lamp: string;
}
function litInk(): LitInk {
  const cs = getComputedStyle(document.documentElement), v = (name: string) => cs.getPropertyValue(name).trim();
  return { ink: v("--jz-lit-ink"), name: v("--jz-lit-name"), strip: v("--jz-lit-strip"), base: v("--jz-lit-base"), baseLow: v("--jz-lit-base-low"), scrim: v("--jz-lit-scrim"), lamp: v("--jz-lit-lamp") };
}
/** The lamp above a card's window. */
function lampOn(ctx: CanvasRenderingContext2D, b: PaintBox, lit: LitInk) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.translate(b.x + b.w / 2, b.y - b.h * 0.08);
  ctx.scale(b.w * 1.2, b.h * 0.7);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, lit.lamp);
  g.addColorStop(0.7, fade(lit.lamp, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 3);
  ctx.restore();
}
/** `share` of colour a in colour b (hexes), as color-mix(in srgb) does. */
const mixHex = (a: string, b: string, share: number) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share))).join(", ")})`;
/** A card with no art takes its player's room colour. */
function litBase(ctx: CanvasRenderingContext2D, b: PaintBox, c: string, lit: LitInk) {
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  g.addColorStop(0, mixHex(c, lit.base, 0.62));
  g.addColorStop(0.62, mixHex(c, lit.baseLow, 0.22));
  ctx.fillStyle = g;
  ctx.fillRect(b.x, b.y, b.w, b.h);
}

/* ---------------------------------------------------------------- tokens */

interface Ink {
  base: string;
  ink: string;
  ink2: string;
  ink3: string;
  edge: string;
  socket: string;
  pill: string;
  pillEdge: string;
  scrim: string;
  shadow: string;
  starOff: string;
  onGold: string;
  acc: string;
  accSoft: string;
  pinTint: string;
  font: string;
}

/** The card's colours as the stylesheet resolves them for a tone (a probe card in the page, read once a tone). */
const INKS = new Map<string, Ink>();
function inkFor(tone: string): Ink {
  const hit = INKS.get(tone);
  if (hit) return hit;
  const probe = document.createElement("div");
  probe.className = "jzcard";
  probe.setAttribute("data-tone", tone);
  probe.style.cssText = "position:absolute;left:-9999px;top:0;width:1px;height:1px;visibility:hidden";
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const v = (name: string) => cs.getPropertyValue(name).trim();
  const ink: Ink = {
    base: v("--jz-card-base"),
    ink: v("--jz-card-ink"),
    ink2: v("--jz-card-ink-2"),
    ink3: v("--jz-card-ink-3"),
    edge: v("--jz-card-edge"),
    socket: v("--jz-card-socket"),
    pill: v("--jz-card-pill"),
    pillEdge: v("--jz-card-pill-edge"),
    scrim: v("--jz-card-scrim"),
    shadow: v("--jz-card-shadow"),
    starOff: v("--jz-card-star-off"),
    onGold: v("--jz-on-gold"),
    acc: v("--jzcard-acc"),
    accSoft: v("--jzcard-acc-soft"),
    pinTint: v("--jzcard-pin-tint") || "none",
    font: v("--jz-font") || "Archivo, system-ui, sans-serif",
  };
  probe.remove();
  // Only cache what resolved (the page's card styles may not have loaded yet).
  if (ink.base) INKS.set(tone, ink);
  return ink;
}

/** A colour with its alpha scaled (the stylesheet's color-mix(in srgb, X n%, transparent)). */
function fade(colour: string, share: number): string {
  const m = colour.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b, a = "1"] = m[1]!.split(",").map((s) => s.trim());
    return `rgba(${r}, ${g}, ${b}, ${(Number(a) * share).toFixed(4)})`;
  }
  const hex = colour.replace("#", "");
  if (hex.length === 6) return `rgba(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}, ${share})`;
  return colour;
}

/* ---------------------------------------------------------------- images */

const IMAGES = new Map<string, Promise<HTMLImageElement | null>>();
function loadImage(src: string): Promise<HTMLImageElement | null> {
  let p = IMAGES.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    IMAGES.set(src, p);
  }
  return p;
}

const DATA_URLS = new Map<string, Promise<string>>();
function dataUrl(url: string): Promise<string> {
  let p = DATA_URLS.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => resolve(url);
        reader.readAsDataURL(blob);
      }))
      .catch(() => url);
    DATA_URLS.set(url, p);
  }
  return p;
}

/** An SVG drawn as an image can't load outside files or read the page's variables: inline both first. */
async function selfContained(svg: string): Promise<string> {
  let out = svg;
  if (out.includes("var(")) {
    const root = getComputedStyle(document.documentElement);
    out = out.replace(/var\((--[\w-]+)(?:,\s*([^)]+))?\)/g, (_, name: string, fallback?: string) => root.getPropertyValue(name).trim() || fallback?.trim() || "transparent");
  }
  const urls = [...new Set([...out.matchAll(/href="([^"#][^"]*)"/g)].map((m) => m[1]!).filter((u) => !u.startsWith("data:")))];
  for (const url of urls) {
    const data = await dataUrl(url);
    out = out.split(`href="${url}"`).join(`href="${data}"`);
  }
  return out;
}

let svgSerial = 0;
/** Inner SVG markup in a viewBox, rasterised at w × h px. */
async function svgImage(inner: string, viewBox: string, w: number, h: number): Promise<HTMLImageElement | null> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${viewBox}" width="${Math.max(1, Math.round(w))}" height="${Math.max(1, Math.round(h))}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
  const url = URL.createObjectURL(new Blob([await selfContained(svg)], { type: "image/svg+xml" }));
  const img = await new Promise<HTMLImageElement | null>((resolve) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = url;
  });
  // The image keeps its decoded pixels once loaded.
  setTimeout(() => URL.revokeObjectURL(url), 0);
  svgSerial++;
  return img;
}

/** A whole <svg> (the avatar's markup) rasterised at w × h px. */
async function wholeSvgImage(svg: string, w: number, h: number): Promise<HTMLImageElement | null> {
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 100 100";
  const inner = svg.replace(/^\s*<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return svgImage(inner, viewBox, w, h);
}

/* ---------------------------------------------------------------- drawing helpers */

function roundRect(ctx: CanvasRenderingContext2D, b: PaintBox, r: number) {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, Math.max(0, Math.min(r, b.w / 2, b.h / 2)));
}

/** An inset ring (box-shadow: inset 0 0 0 w colour) inside a rounded box. */
function insetRing(ctx: CanvasRenderingContext2D, b: PaintBox, r: number, width: number, colour: string) {
  if (width <= 0) return;
  ctx.save();
  roundRect(ctx, b, r);
  ctx.clip();
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, r);
  ctx.roundRect(b.x + width, b.y + width, b.w - 2 * width, b.h - 2 * width, Math.max(0, r - width));
  ctx.fillStyle = colour;
  ctx.fill("evenodd");
  ctx.restore();
}

function circle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, colour: string) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
}

/** A name colour's look on a canvas, from its style (its fill, font, filter, shadows and stroke). */
interface NameLook {
  family: string;
  weight: number;
  kind: "ink" | "solid" | "gradient" | "image";
  colour: string;
  stops: [number, string][];
  /** The gradient's CSS angle (180: top to bottom) and how many times the box's width it spans (background-size). */
  angle: number;
  sizeX: number;
  image: HTMLImageElement | null;
  /** The CSS filter (its drop-shadows), lengths in px of the DOM card. */
  filter: string;
  shadows: { x: number; y: number; blur: number; colour: string }[];
  stroke: { width: number; colour: string } | null;
}

/** "calc(1.5 * var(--pc-u))" → "1.6px" (the card's unit, px). */
const pcUnits = (css: string, u: number) => css.replace(/calc\(\s*(-?[\d.]+)\s*\*\s*var\(--pc-u\)\s*\)/g, (_, n: string) => `${(Number(n) * u).toFixed(3)}px`);
const splitTop = (css: string) => css.split(/,(?![^(]*\))/).map((t) => t.trim()).filter(Boolean);

async function nameLookOf(colourId: string | null, u: number, ink: Ink): Promise<NameLook> {
  const look: NameLook = { family: ink.font, weight: 800, kind: "ink", colour: ink.ink, stops: [], angle: 180, sizeX: 1, image: null, filter: "none", shadows: [], stroke: null };
  const style = colourId ? (NAME_COLOURS[colourId]?.style as Record<string, string> | undefined) : undefined;
  if (!style) return look;
  if (style["fontWeight"]) look.weight = Number(style["fontWeight"]) || 800;
  if (style["fontFamily"]) look.family = style["fontFamily"];
  const bg = style["background"] ?? "";
  const bgImage = style["backgroundImage"] ?? "";
  const grad = `${bg} ${bgImage}`.match(/linear-gradient\((.*)\)/);
  const url = bgImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
  if (url) {
    look.image = await loadImage(url);
    look.kind = look.image ? "image" : "ink";
  } else if (grad) {
    const parts = splitTop(grad[1]!);
    const deg = parts[0]!.match(/^(-?[\d.]+)deg$/);
    if (deg) look.angle = Number(deg[1]);
    else if (parts[0] === "to right") look.angle = 90;
    if (/deg|^to /.test(parts[0]!)) parts.shift();
    const size = style["backgroundSize"]?.match(/^([\d.]+)%/);
    if (size) look.sizeX = Number(size[1]) / 100;
    look.stops = parts.map((p, i) => {
      const m = p.match(/^(.*?)(?:\s+(-?[\d.]+)%)?$/)!;
      return [m[2] ? Number(m[2]) / 100 : parts.length > 1 ? i / (parts.length - 1) : 0, m[1]!.trim()] as [number, string];
    });
    look.kind = "gradient";
  } else if (style["color"] && style["color"] !== "transparent") {
    look.kind = "solid";
    look.colour = style["color"];
  }
  if (style["filter"]) look.filter = pcUnits(style["filter"], u);
  if (style["textShadow"])
    look.shadows = splitTop(pcUnits(style["textShadow"], u)).map((t) => {
      const colour = t.match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)/i)?.[0] ?? ink.shadow;
      const [x = 0, y = 0, blur = 0] = (t.replace(colour, "").match(/-?[\d.]+(?=px)|(?<![\w.])0(?![\w.])/g) ?? []).map(Number);
      return { x, y, blur, colour };
    });
  const stroke = style["WebkitTextStroke"];
  if (stroke) {
    const px = Number(pcUnits(stroke, u).match(/([\d.]+)px/)?.[1] ?? 0);
    const colour = stroke.match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)/i)?.[0];
    if (px > 0 && colour) look.stroke = { width: px, colour };
  }
  return look;
}

/**
 * The name, as the DOM card draws it: `lines` from `top`, each `lineH` tall, at `x` (left, or the centre where
 * `centre`); the fill spread over the name's own box (`boxW` wide, as the element is), then its filter and shadows.
 * Plain ink takes the card's soft dark halo.
 */
function drawName(ctx: CanvasRenderingContext2D, lines: string[], x: number, top: number, lineH: number, font: number, centre: boolean, boxW: number, look: NameLook, ink: Ink): number {
  ctx.font = `${look.weight} ${font}px ${look.family}`;
  const widths = lines.map((l) => ctx.measureText(l).width);
  const textW = Math.max(...widths);
  const h = lineH * lines.length;
  if (look.kind === "ink") {
    ctx.save();
    ctx.textAlign = centre ? "center" : "left";
    ctx.textBaseline = "middle";
    lines.forEach((l, i) => haloText(ctx, l, x, top + lineH * i + lineH / 2, ink.ink, ink.shadow, [11, 6, 2]));
    ctx.restore();
    return textW;
  }
  // The fill is laid over the element box: from its left (centred names: the text's own width) for boxW, top to bottom.
  const boxLeft = centre ? x - textW / 2 : x;
  const fillW = centre ? textW : Math.max(boxW, textW);
  const pad = Math.ceil(font);
  const t = ctx.getTransform();
  const dev = Math.max(1, Math.hypot(t.a, t.b));
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.ceil((fillW + 2 * pad) * dev));
  off.height = Math.max(1, Math.ceil((h + 2 * pad) * dev));
  const o = off.getContext("2d")!;
  o.scale(dev, dev);
  o.translate(pad - boxLeft, pad - top);
  o.font = ctx.font;
  o.textAlign = centre ? "center" : "left";
  o.textBaseline = "middle";
  if (look.kind === "solid") o.fillStyle = look.colour;
  else o.fillStyle = "#000";
  lines.forEach((l, i) => o.fillText(l, x, top + lineH * i + lineH / 2));
  if (look.kind === "gradient" || look.kind === "image") {
    o.globalCompositeOperation = "source-in";
    if (look.kind === "image" && look.image) o.drawImage(look.image, boxLeft, top, fillW, h);
    else {
      // The CSS gradient line through the box at its angle (background-size widens the box it spans, from the left).
      const bw = fillW * look.sizeX;
      const a = (look.angle * Math.PI) / 180;
      const len = Math.abs(bw * Math.sin(a)) + Math.abs(h * Math.cos(a));
      const cx = boxLeft + bw / 2;
      const cy = top + h / 2;
      const dx = (Math.sin(a) * len) / 2;
      const dy = (-Math.cos(a) * len) / 2;
      const g = o.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      for (const [at, c] of look.stops) {
        try {
          g.addColorStop(Math.max(0, Math.min(1, at)), c);
        } catch {
          /* a stop the canvas can't read: skipped */
        }
      }
      o.fillStyle = g;
      o.fillRect(boxLeft, top, fillW, h);
    }
    o.globalCompositeOperation = "source-over";
  }
  if (look.stroke) {
    o.strokeStyle = look.stroke.colour;
    o.lineWidth = look.stroke.width;
    lines.forEach((l, i) => o.strokeText(l, x, top + lineH * i + lineH / 2));
  }
  const dx = boxLeft - pad;
  const dy = top - pad;
  const dw = fillW + 2 * pad;
  const dh = h + 2 * pad;
  ctx.save();
  for (const sh of look.shadows) {
    ctx.shadowColor = sh.colour;
    ctx.shadowBlur = sh.blur * dev;
    ctx.shadowOffsetX = sh.x * dev;
    ctx.shadowOffsetY = sh.y * dev;
    ctx.drawImage(off, dx, dy, dw, dh);
  }
  ctx.shadowColor = "transparent";
  ctx.filter = look.filter;
  ctx.drawImage(off, dx, dy, dw, dh);
  ctx.restore();
  return textW;
}

/** Text with the stylesheet's soft dark halo (text-shadow 0 0 2px, 0 0 5–6px, 0 0 9–11px). */
function haloText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fillStyle: string | CanvasGradient, shadow: string, radii: number[]) {
  ctx.save();
  ctx.fillStyle = fillStyle;
  for (const r of radii) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = r;
    ctx.fillText(text, x, y);
  }
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* ---------------------------------------------------------------- the name, as FitName fits it */

interface Fit {
  font: number;
  lines: string[];
}

function fitName(ctx: CanvasRenderingContext2D, text: string, weight: number, family: string, base: number, room: number, o: { min: number; twoLines: boolean; twoLineMin: number; maxHeight?: number }): Fit {
  const width = (px: number) => {
    ctx.font = `${weight} ${px}px ${family}`;
    return ctx.measureText(text).width;
  };
  const r = room - 1;
  if (r <= 0 || width(base) <= r) return { font: base, lines: [text] };
  let size = Math.floor(((base * r) / width(base)) * 4) / 4;
  if (size >= o.min) {
    while (width(size) > r && size > o.min) size -= 0.25;
    if (width(size) <= r) return { font: size, lines: [text] };
  }
  if (!o.twoLines) return { font: o.min, lines: [text] };
  const floor = Array.from(text).length > 16 ? Math.min(o.twoLineMin, 10) : o.twoLineMin;
  size = Math.min(base, Math.floor(((base * r * 2 * 0.92) / width(base)) * 4) / 4);
  if (o.maxHeight) size = Math.min(size, Math.floor((o.maxHeight / 2) * 4) / 4);
  size = Math.max(floor, size);
  for (;;) {
    const lines = wrapTwo(ctx, text, weight, size, family, r);
    if (lines.length <= 2 || size <= floor) return { font: size, lines: lines.length <= 2 ? lines : [lines[0]!, lines.slice(1).join("")] };
    size = Math.max(floor, size - 0.5);
  }
}

/** Lines as CSS breaks them (white-space: normal; overflow-wrap: anywhere): at spaces, and inside a word that won't fit. */
function wrapTwo(ctx: CanvasRenderingContext2D, text: string, weight: number, px: number, family: string, room: number): string[] {
  ctx.font = `${weight} ${px}px ${family}`;
  const fits = (s: string) => ctx.measureText(s).width <= room;
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/(\s+)/)) {
    if (!word) continue;
    const next = line + word;
    if (fits(next.trimEnd())) {
      line = next;
      continue;
    }
    if (line.trim()) lines.push(line.trimEnd());
    line = "";
    for (const ch of Array.from(word.trimStart())) {
      if (line && !fits(line + ch)) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

/* ---------------------------------------------------------------- the card */

/** The star and crown shapes (made on first use: Path2D exists only in a browser). */
let SHAPES: { star: Path2D; crown: Path2D } | null = null;
const shapes = () => (SHAPES ??= { star: new Path2D("M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z"), crown: new Path2D("M3 19 L1.5 6.5 L8.5 12 L14.5 3 L20.5 12 L27.5 6.5 L26 19 Z M3 20 H26 V22.4 H3 Z") });

/** The size of DOM card the layout follows: the full card's width or the mini card's height, inside the screens' range. */
export function refSize(size: "full" | "mini", px: number): number {
  return size === "full" ? Math.max(FULL_MIN_PX, Math.min(FULL_MAX_PX, px)) : Math.max(MINI_MIN_PX, Math.min(MINI_MAX_PX, px));
}

/**
 * Paints `player`'s card into `box` (canvas pixels, after any transform the caller set). Resolves once every image has
 * loaded and been drawn, with the boxes it painted.
 */
export async function paintCard(ctx: CanvasRenderingContext2D, player: CardPlayer, box: PaintBox, opts: PaintOptions = {}): Promise<PaintedCard> {
  const fit = cardForBox(box.w, box.h, { unbounded: true, size: opts.size });
  if (fit.size === "none") return { size: "none", card: { ...box, w: 0, h: 0 }, ref: 0, scale: 1, pins: [] };
  const card: PaintBox = { x: box.x + (box.w - fit.width) / 2, y: box.y + (box.h - fit.height) / 2, w: fit.width, h: fit.height };
  // Make sure the fonts the card uses are ready before measuring.
  try {
    await document.fonts.ready;
  } catch {
    /* no font loading API */
  }
  return fit.size === "full" ? paintFull(ctx, player, card, !!opts.blank, opts.ref, opts.lit) : paintMini(ctx, player, card, !!opts.blank);
}

function lookOf(player: CardPlayer) {
  const known = knownLook(player.look ?? { cardArt: DEFAULT_CARD_ART, frame: DEFAULT_FRAME, nameColour: null, avatar: null });
  const card = player.kind === "card";
  return { known, card, tone: card ? toneOf(known.frame) : "neutral", founder: playerNumberLabel(player.playerNumber ?? 0) };
}

/** The avatar (or a guest's initial, or the hidden disc) in a circle of diameter d at (x, y), ringed for a card. */
async function paintAvatar(ctx: CanvasRenderingContext2D, player: CardPlayer, x: number, y: number, d: number, ringPx: number, ink: Ink, k: number) {
  if (player.kind === "hidden") return circle(ctx, x + d / 2, y + d / 2, d / 2, ink.socket);
  if (player.kind === "guest") {
    const colour = getComputedStyle(document.documentElement).getPropertyValue(`--jz-player-${Math.max(0, Math.min(31, player.guestColour ?? 0))}`).trim() || ink.acc;
    circle(ctx, x + d / 2, y + d / 2, d / 2, colour);
    ctx.save();
    ctx.fillStyle = ink.onGold;
    ctx.font = `800 ${d * 0.46}px ${ink.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(playerInitial(player.name), x + d / 2, y + d / 2 + d * 0.02);
    ctx.restore();
    return;
  }
  circle(ctx, x + d / 2, y + d / 2, d / 2, ink.acc);
  const inner = d - 2 * ringPx;
  circle(ctx, x + d / 2, y + d / 2, inner / 2, ink.base);
  const img = await wholeSvgImage(avatarMarkup(player.look?.avatar ?? DEFAULT_AVATAR, `pcv${svgSerial}-`, "inside"), inner * k, inner * k);
  if (!img) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + d / 2, y + d / 2, inner / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(img, x + ringPx, y + ringPx, inner, inner);
  ctx.restore();
}

async function paintArt(ctx: CanvasRenderingContext2D, artId: string, founder: string, win: PaintBox, unitsW: number, unitsH: number, radius: number, k: number, lift = false): Promise<Crop> {
  const crop = cropFor(artId, unitsW, unitsH);
  const markup = fill(CARD_ARTS[artId] ?? CARD_ARTS[DEFAULT_CARD_ART]!, `pca${svgSerial}-`, founder);
  const img = await svgImage(markup, `${crop.x.toFixed(3)} ${crop.y.toFixed(3)} ${crop.w.toFixed(3)} ${crop.h.toFixed(3)}`, win.w * k, win.h * k);
  ctx.save();
  roundRect(ctx, win, radius);
  ctx.clip();
  if (img) ctx.drawImage(lift ? lifted(img, win.w * k, win.h * k) : img, win.x, win.y, win.w, win.h);
  ctx.restore();
  return crop;
}

async function paintImage(ctx: CanvasRenderingContext2D, src: string | null | undefined, b: PaintBox, filter = "none") {
  if (!src) return false;
  const img = await loadImage(src);
  if (!img) return false;
  // object-fit: contain
  const s = Math.min(b.w / img.naturalWidth, b.h / img.naturalHeight);
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  ctx.save();
  ctx.filter = filter;
  ctx.drawImage(img, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h);
  ctx.restore();
  return true;
}

const emblemSrc = (tier: string) => (tier === "top500" ? top500EmblemUrl() : emblemRender(tier));
const pinSrc = (slug: string) => badgeRender(slug) ?? `/art/badges/${slug}.svg`;

/** Lays out in DOM px at `ref`, drawn scaled by k into `card`. */
function scaled(ctx: CanvasRenderingContext2D, card: PaintBox, k: number) {
  ctx.save();
  ctx.translate(card.x, card.y);
  ctx.scale(k, k);
}
const toCanvas = (card: PaintBox, k: number, b: PaintBox): PaintBox => ({ x: card.x + b.x * k, y: card.y + b.y * k, w: b.w * k, h: b.h * k });

/* ---------------------------------------------------------------- the full card */

async function paintFull(ctx: CanvasRenderingContext2D, player: CardPlayer, card: PaintBox, blank: boolean, ref?: number, litBy?: string): Promise<PaintedCard> {
  const W = ref ?? refSize("full", card.w);
  const k = card.w / W;
  const u = W / FULL_W;
  const H = FULL_H * u;
  const { known, card: isCard, tone, founder } = lookOf(player);
  const ink = inkFor(blank ? "neutral" : tone);
  const lit = litBy ? litInk() : null;
  /** The quiet lines' colours: one lighter ink under the light. */
  const quiet = lit?.ink ?? ink.ink2, quieter = lit?.ink ?? ink.ink3;
  const out: PaintedCard = { size: "full", card, ref: W, scale: k, pins: [] };
  const local: PaintBox = { x: 0, y: 0, w: W, h: H };
  scaled(ctx, card, k);
  roundRect(ctx, local, 12 * u);
  ctx.clip();
  ctx.fillStyle = ink.base;
  ctx.fillRect(0, 0, W, H);
  if (lit && litBy && !isCard) litBase(ctx, local, litBy, lit);
  const line = (top: number, l = 26, r = 26): PaintBox => ({ x: l * u, y: top * u, w: W - (l + r) * u, h: 0 });
  if (blank || !isCard) {
    insetRing(ctx, local, 12 * u, Math.max(1, 2 * u), ink.edge);
  }
  if (blank) {
    const d = 112 * u;
    const ax = (W - d) / 2;
    circle(ctx, W / 2, 96 * u + d / 2, d / 2, ink.base);
    insetRingCircle(ctx, W / 2, 96 * u + d / 2, d / 2, 1, ink.pillEdge);
    ctx.fillStyle = ink.socket;
    const bar = (top: number, share: number, alpha: number) => {
      const w = (W - 52 * u) * share;
      ctx.globalAlpha = alpha;
      roundRect(ctx, { x: (W - w) / 2, y: top * u, w, h: 9 * u }, 999);
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    bar(264, 0.7, 1);
    bar(292, 0.42, 0.7);
    out.avatar = toCanvas(card, k, { x: ax, y: 96 * u, w: d, h: d });
    ctx.restore();
    return out;
  }
  if (isCard) {
    const I = FULL_WINDOW_INSET;
    const win: PaintBox = { x: I * u, y: I * u, w: (FULL_W - 2 * I) * u, h: (FULL_H - 2 * I) * u };
    out.crop = await paintArt(ctx, known.cardArt, founder, win, FULL_W - 2 * I, FULL_H - 2 * I, 4 * u, k, !!lit);
    out.window = toCanvas(card, k, win);
    // The fade: from 46 % of the window down.
    ctx.save();
    roundRect(ctx, win, 4 * u);
    ctx.clip();
    const top = win.y + win.h * (lit ? 0.47 : 0.46);
    const g = ctx.createLinearGradient(0, top, 0, win.y + win.h);
    const stops: [number, string][] = lit
      ? [[0, fade(lit.scrim, 0)], [0.2, fade(lit.scrim, 0.66)], [0.6, fade(lit.scrim, 0.76)], [1, fade(lit.scrim, 0.72)]]
      : [[0, fade(ink.scrim, 0)], [0.15, fade(ink.scrim, 0.9 / 0.95)], [0.25, ink.scrim], [1, ink.scrim]];
    for (const [at, c] of stops) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(win.x, top, win.w, win.y + win.h - top);
    if (lit) lampOn(ctx, win, lit);
    ctx.restore();
    // The frame's stand-in rule in its metal (as card.css draws it until the portrait renders).
    insetRing(ctx, local, 12 * u, 8 * u, ink.accSoft);
    insetRing(ctx, local, 12 * u, 7 * u, ink.base);
    insetRing(ctx, local, 12 * u, 2.5 * u, ink.acc);
    if (player.playerNumber) {
      const fs = Math.max(11, 10 * u);
      ctx.font = `800 ${fs}px ${ink.font}`;
      const label = playerNumberLabel(player.playerNumber);
      const w = ctx.measureText(label).width + 14 * u;
      const h = fs * 1.6;
      ctx.fillStyle = ink.pill;
      roundRect(ctx, { x: W - 20 * u - w, y: 20 * u, w, h }, h / 2);
      ctx.fill();
      ctx.fillStyle = quiet;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(label, W - 20 * u - w + 7 * u, 20 * u + h / 2);
    }
  }
  // The avatar.
  const d = (isCard ? 118 : 112) * u;
  const av: PaintBox = { x: (W - d) / 2, y: 96 * u, w: d, h: d };
  await paintAvatar(ctx, player, av.x, av.y, d, Math.max(1.5, 3 * u), ink, k);
  out.avatar = toCanvas(card, k, av);
  // The name: one line, shrunk to 12 px at the least.
  const nameLine = line(258, 14, 14);
  const shown = player.kind === "hidden" ? "Hidden player" : player.name;
  const look = await nameLookOf(isCard ? known.nameColour : null, u, ink);
  const f = fitName(ctx, shown, look.weight, look.family, 25 * u, nameLine.w, { min: 12, twoLines: false, twoLineMin: 12 });
  const nameH = f.font * 1.15;
  const nameW = drawName(ctx, f.lines, W / 2, nameLine.y, nameH, f.font, true, nameLine.w, look, ink);
  out.name = { ...toCanvas(card, k, { x: (W - nameW) / 2, y: nameLine.y, w: nameW, h: nameH }), font: f.font * k, lines: 1, text: f.lines };
  const small = Math.max(12, 13 * u);
  const textAt = (text: string, top: number, colour: string, weightN: number, size = small) => {
    ctx.font = `${weightN} ${size}px ${ink.font}`;
    ctx.fillStyle = colour;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, W / 2, top * u + size * 0.6);
  };
  if (player.kind === "hidden") {
    textAt("This player’s card is private", 292, quiet, 600);
    ctx.restore();
    return out;
  }
  if (player.kind === "guest") {
    textAt("Guest", 292, quiet, 600);
    textAt("Save your progress to make a card", 314, quieter, 600);
    ctx.restore();
    return out;
  }
  if (player.title) textAt(player.title, 292, quiet, 600);
  // The signature line, between two hairlines.
  {
    const sig = player.signature ?? "No mastery yet";
    ctx.font = `${player.signature ? 700 : 600} ${small}px ${ink.font}`;
    const tw = ctx.measureText(sig).width;
    const y = 314 * u + small * 0.6;
    textAt(sig, 314, lit?.ink ?? (player.signature ? ink.acc : ink.ink3), player.signature ? 700 : 600);
    const l = line(314);
    const gap = 8 * u;
    ctx.fillStyle = ink.accSoft;
    const side = (l.w - tw) / 2 - gap;
    if (side > 0) {
      ctx.fillRect(l.x, y, side, 1);
      ctx.fillRect(l.x + l.w - side, y, side, 1);
    }
  }
  // The plate: the emblem and the pill.
  {
    const fs = small;
    const label = player.rank ? tierLabel(player.rank.tier) : null;
    const parts: [string, string][] = player.rank && label
      ? [[label, ink.acc], ...(player.rank.rating != null ? ([[Math.round(player.rank.rating).toLocaleString("en-GB"), ink.ink]] as [string, string][]) : [])]
      : [[player.playerNumber ? playerNumberLabel(player.playerNumber) : "Unranked", ink.ink]];
    ctx.font = `800 ${fs}px ${ink.font}`;
    const gap7 = 7 * u;
    const textW = parts.reduce((s, [t]) => s + ctx.measureText(t).width, 0) + gap7 * (parts.length - 1);
    const pillW = textW + 20 * u + 2;
    // The full card's pill takes the font's own line height (line-height: normal).
    const m = ctx.measureText("Tier 0");
    const pillH = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent + 6 * u + 2;
    const emW = player.rank ? 36 * u : 0;
    const emH = 44 * u;
    const rowH = Math.max(pillH, player.rank ? emH : 0);
    const total = emW + (emW ? 10 * u : 0) + pillW;
    let x = (W - total) / 2;
    const top = 338 * u;
    if (player.rank) {
      const em: PaintBox = { x, y: top + (rowH - emH) / 2, w: emW, h: emH };
      await paintImage(ctx, emblemSrc(player.rank.tier), em);
      out.emblem = toCanvas(card, k, em);
      x += emW + 10 * u;
    }
    const pill: PaintBox = { x, y: top + (rowH - pillH) / 2, w: pillW, h: pillH };
    drawPill(ctx, pill, parts, fs, gap7, 10 * u, ink);
    out.pill = toCanvas(card, k, pill);
  }
  // The rule, the pins, the constellation.
  {
    const l = line(390);
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = ink.accSoft;
    ctx.fillRect(l.x, l.y, l.w, 1);
    ctx.globalAlpha = 1;
    const s = 40 * u;
    const gap = 18 * u;
    const pins = player.pins ?? [];
    let x = (W - (3 * s + 2 * gap)) / 2;
    for (let i = 0; i < 3; i++) {
      const b: PaintBox = { x, y: 400 * u, w: s, h: s };
      if (pins[i]) {
        await paintImage(ctx, pinSrc(pins[i]!), b, cardPinTint(pins[i]!, ink.pinTint));
        out.pins.push(toCanvas(card, k, b));
      } else {
        circle(ctx, x + s / 2, b.y + s / 2, s / 2, ink.pill);
        insetRingCircle(ctx, x + s / 2, b.y + s / 2, s / 2, 1, ink.pillEdge);
      }
      x += s + gap;
    }
    const fs = Math.max(11, 11 * u);
    const cy = 448 * u + fs * 0.6;
    if (player.constellation) {
      ctx.font = `700 ${fs}px ${ink.font}`;
      const game = player.constellation.game;
      const gw = ctx.measureText(game).width;
      const em = fs;
      const marksW = 3 * 1.15 * em + 1.4 * em + 3 * 0.2 * em;
      let mx = (W - (gw + 8 * u + marksW)) / 2;
      ctx.fillStyle = quiet;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(game, mx, cy);
      mx += gw + 8 * u;
      const star = await loadImage(SHOP_KIT_ART.star.urls[2]);
      player.constellation.marks.forEach((on, i) => {
        const crown = i === 3;
        const w = (crown ? 1.4 : 1.15) * em;
        const h = 1.15 * em;
        if (on && !crown && star) {
          ctx.drawImage(star, mx, cy - h / 2, w, h);
          mx += w + 0.2 * em;
          return;
        }
        ctx.save();
        ctx.translate(mx, cy - h / 2);
        ctx.scale(w / (crown ? 29 : 24), h / 24);
        ctx.lineWidth = 1.4;
        ctx.lineJoin = "round";
        ctx.strokeStyle = on ? ink.acc : ink.starOff;
        if (on) {
          ctx.fillStyle = ink.acc;
          ctx.fill(crown ? shapes().crown : shapes().star);
        }
        ctx.stroke(crown ? shapes().crown : shapes().star);
        ctx.restore();
        mx += w + 0.2 * em;
      });
    } else {
      textAt("Earn stars in Practice", 448, quieter, 600, fs);
    }
  }
  ctx.restore();
  return out;
}

function insetRingCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, w: number, colour: string) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx, cy, Math.max(0, r - w), 0, Math.PI * 2, true);
  ctx.fillStyle = colour;
  ctx.fill();
}

function drawPill(ctx: CanvasRenderingContext2D, b: PaintBox, parts: [string, string][], fs: number, gap: number, padX: number, ink: Ink) {
  ctx.fillStyle = ink.pill;
  roundRect(ctx, b, b.h / 2);
  ctx.fill();
  ctx.strokeStyle = ink.accSoft;
  ctx.lineWidth = 1;
  roundRect(ctx, { x: b.x + 0.5, y: b.y + 0.5, w: b.w - 1, h: b.h - 1 }, (b.h - 1) / 2);
  ctx.stroke();
  ctx.font = `800 ${fs}px ${ink.font}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let x = b.x + 1 + padX;
  for (const [t, colour] of parts) {
    ctx.fillStyle = colour;
    ctx.fillText(t, x, b.y + b.h / 2);
    x += ctx.measureText(t).width + gap;
  }
}

/* ---------------------------------------------------------------- the mini card */

async function paintMini(ctx: CanvasRenderingContext2D, player: CardPlayer, card: PaintBox, blank: boolean): Promise<PaintedCard> {
  const H = refSize("mini", card.h);
  const k = card.h / H;
  const u = H / MINI_H;
  const W = MINI_W * u;
  const { known, card: isCard, tone, founder } = lookOf(player);
  const ink = inkFor(blank ? "neutral" : tone);
  const out: PaintedCard = { size: "mini", card, ref: H, scale: k, pins: [] };
  const local: PaintBox = { x: 0, y: 0, w: W, h: H };
  scaled(ctx, card, k);
  roundRect(ctx, local, 10 * u);
  ctx.clip();
  ctx.fillStyle = ink.base;
  ctx.fillRect(0, 0, W, H);
  const frame = isCard && !blank ? known.frame : "frame.plain";
  if (!isCard || blank) insetRing(ctx, local, 10 * u, Math.max(1, 2 * u), ink.edge);
  if (isCard && !blank) {
    const [t, r, b, l] = frameWindow(known.frame);
    const win: PaintBox = { x: l * u, y: t * u, w: (MINI_W - l - r) * u, h: (MINI_H - t - b) * u };
    out.crop = await paintArt(ctx, known.cardArt, founder, win, MINI_W - l - r, MINI_H - t - b, 4 * u, k);
    out.window = toCanvas(card, k, win);
    ctx.save();
    roundRect(ctx, win, 4 * u);
    ctx.clip();
    const g = ctx.createLinearGradient(win.x, 0, win.x + win.w, 0);
    const stops: [number, number][] = H < 72
      ? [[0, 0.95], [0.8, 0.93], [1, 0.82]]
      : deepFade(known.cardArt)
        ? [[0, 0.95], [0.62, 0.93], [0.76, 0.7], [0.88, 0.2], [0.96, 0]]
        : [[0, 0.9], [0.3, 0.86], [0.52, 0.76], [0.66, 0.5], [0.8, 0.15], [0.9, 0]];
    for (const [at, share] of stops) g.addColorStop(at, fade(ink.scrim, share));
    ctx.fillStyle = g;
    ctx.fillRect(win.x, win.y, win.w, win.h);
    ctx.restore();
    const def = FRAMES[known.frame]!;
    const frameImg = await svgImage(fill(def.markup, `pcf${svgSerial}-`, founder), `0 0 ${ART_W} ${ART_H}`, W * k, H * k);
    const glow = (def.style as Record<string, string> | undefined)?.["filter"];
    if (frameImg) {
      ctx.save();
      if (glow) ctx.filter = glow.replace(/(\d+(?:\.\d+)?)px/g, (_, n: string) => `${Number(n) * u}px`);
      ctx.drawImage(frameImg, 0, 0, W, H);
      ctx.restore();
    }
  }
  // The row: inside the frame's content box.
  const [ct, cr, cb, cl] = isCard && !blank ? frameContent(frame) : [2, 18, 2, 18];
  const row: PaintBox = { x: cl * u, y: ct * u, w: W - (cl + cr) * u, h: H - (ct + cb) * u };
  const gap = 12 * u;
  const d = 64 * u;
  if (blank) {
    circle(ctx, row.x + d / 2, row.y + row.h / 2, d / 2, ink.base);
    insetRingCircle(ctx, row.x + d / 2, row.y + row.h / 2, d / 2, 1, ink.pillEdge);
    const tw = row.w - d - gap;
    const bh = 9 * u;
    const stackH = 2 * (bh + 6 * u);
    let y = row.y + (row.h - stackH) / 2 + 3 * u;
    ctx.fillStyle = ink.socket;
    roundRect(ctx, { x: row.x + d + gap, y, w: tw * 0.7, h: bh }, 999);
    ctx.fill();
    y += bh + 6 * u;
    ctx.globalAlpha = 0.7;
    roundRect(ctx, { x: row.x + d + gap, y, w: tw * 0.42, h: bh }, 999);
    ctx.fill();
    ctx.globalAlpha = 1;
    out.avatar = toCanvas(card, k, { x: row.x, y: row.y + (row.h - d) / 2, w: d, h: d });
    ctx.restore();
    return out;
  }
  // The side column: the emblem over the pins.
  const shownName = player.kind === "hidden" ? "Hidden player" : player.name;
  const look = await nameLookOf(isCard ? known.nameColour : null, u, ink);
  const weight = look.weight;
  const family = look.family;
  const nameBase = Math.max(13, 19 * u);
  const rowRoom = Math.floor(H - (ct + cb) * u);
  const layout = (nameLines: 1 | 2) => miniLayers(H, isCard ? known.frame : "frame.plain", nameLines);
  let layers = layout(1);
  const sideOf = (l: typeof layers) => {
    if (!isCard) return null;
    const emblem = !!player.rank && l.emblem;
    const pins = (player.pins ?? []).slice(0, l.pins);
    if (!emblem && !pins.length) return null;
    const pinW = pins.length ? pins.length * 20 * u + (pins.length - 1) * 4 * u : 0;
    const w = Math.max(emblem ? 36 * u : 0, pinW);
    const h = (emblem ? 44 * u : 0) + (pins.length ? 20 * u : 0) + (emblem && pins.length ? 4 * u : 0);
    return { emblem, pins, w, h };
  };
  let side = sideOf(layers);
  const textWidth = (avatar: boolean, s: typeof side) => row.w - (avatar ? d + gap : 0) - (s ? s.w + gap : 0);
  let avatarShown = true;
  let f = fitName(ctx, shownName, weight, family, nameBase, textWidth(true, side), { min: 13, twoLines: true, twoLineMin: 12, maxHeight: rowRoom });
  if (f.lines.length === 2) {
    layers = layout(2);
    side = sideOf(layers);
    f = fitName(ctx, shownName, weight, family, nameBase, textWidth(true, side), { min: 13, twoLines: true, twoLineMin: 12, maxHeight: rowRoom });
  }
  if (!fitsTwo(ctx, f, weight, family, textWidth(true, side))) {
    avatarShown = false;
    f = fitName(ctx, shownName, weight, family, nameBase, textWidth(false, side), { min: 13, twoLines: true, twoLineMin: 12, maxHeight: rowRoom });
  }
  const tw = textWidth(avatarShown, side);
  const tx = row.x + (avatarShown ? d + gap : 0);
  // The text stack, centred in the row.
  const lineSmall = Math.max(12, 11.5 * u);
  const pillFs = Math.max(12, 11 * u);
  const nameLineH = f.lines.length === 2 ? f.font : f.font * 1.1;
  const pieces: { h: number; draw: (y: number) => void }[] = [];
  const nameBox = { x: tx, y: 0, w: 0, h: nameLineH * f.lines.length };
  pieces.push({
    h: nameLineH * f.lines.length,
    draw: (y) => {
      nameBox.y = y;
      nameBox.w = drawName(ctx, f.lines, tx, y, nameLineH, f.font, false, tw, look, ink);
    },
  });
  const smallLine = (text: string, colour: string, w: number, crown = false) =>
    pieces.push({
      h: lineSmall * 1.2,
      draw: (y) => {
        ctx.font = `${w} ${lineSmall}px ${ink.font}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        let x = tx;
        const cy = y + (lineSmall * 1.2) / 2;
        if (crown) {
          const cw = 1.4 * lineSmall;
          const chh = 1.15 * lineSmall;
          ctx.save();
          ctx.translate(x, cy - chh / 2);
          ctx.scale(cw / 29, chh / 24);
          ctx.fillStyle = ink.acc;
          ctx.fill(shapes().crown);
          ctx.restore();
          x += cw + 4 * u;
        }
        haloText(ctx, text, x, cy, colour, ink.shadow, [9, 5, 2]);
      },
    });
  if (player.kind === "guest" && layers.signature) smallLine("Guest", ink.ink2, 600);
  if (isCard && layers.title && player.title) smallLine(player.title, ink.ink2, 600);
  if (isCard && layers.signature && player.signature) smallLine(player.signature, ink.acc, 700, layers.crown);
  if (isCard && layers.pill) {
    const label = player.rank ? tierLabel(player.rank.tier) : null;
    const parts: [string, string][] = player.rank && label
      ? [[label, ink.acc], ...(player.rank.rating != null ? ([[Math.round(player.rank.rating).toLocaleString("en-GB"), ink.ink]] as [string, string][]) : [])]
      : [[player.playerNumber ? playerNumberLabel(player.playerNumber) : "Unranked", ink.ink]];
    const pillH = pillFs * 1.2 + 4 * u + 2;
    pieces.push({
      h: pillH + 2 * u,
      draw: (y) => {
        ctx.font = `800 ${pillFs}px ${ink.font}`;
        const textW = parts.reduce((s, [t]) => s + ctx.measureText(t).width, 0) + 7 * u * (parts.length - 1);
        const b: PaintBox = { x: tx, y: y + 2 * u, w: textW + 16 * u + 2, h: pillH };
        drawPill(ctx, b, parts, pillFs, 7 * u, 8 * u, ink);
        out.pill = toCanvas(card, k, b);
      },
    });
  }
  const stackH = pieces.reduce((s, p) => s + p.h, 0);
  let y = row.y + (row.h - stackH) / 2;
  for (const p of pieces) {
    p.draw(y);
    y += p.h;
  }
  out.name = { ...toCanvas(card, k, nameBox), font: f.font * k, lines: f.lines.length as 1 | 2, text: f.lines };
  if (avatarShown) {
    const av: PaintBox = { x: row.x, y: row.y + (row.h - d) / 2, w: d, h: d };
    await paintAvatar(ctx, player, av.x, av.y, d, Math.max(1.5, 3 * u), ink, k);
    out.avatar = toCanvas(card, k, av);
  }
  if (side) {
    const sx = tx + tw + gap;
    let sy = row.y + (row.h - side.h) / 2;
    if (side.emblem && player.rank) {
      const em: PaintBox = { x: sx + (side.w - 36 * u) / 2, y: sy, w: 36 * u, h: 44 * u };
      await paintImage(ctx, emblemSrc(player.rank.tier), em);
      out.emblem = toCanvas(card, k, em);
      sy += 44 * u + 4 * u;
    }
    const pinW = side.pins.length * 20 * u + (side.pins.length - 1) * 4 * u;
    let px = sx + (side.w - pinW) / 2;
    for (const slug of side.pins) {
      const b: PaintBox = { x: px, y: sy, w: 20 * u, h: 20 * u };
      await paintImage(ctx, pinSrc(slug), b, cardPinTint(slug, ink.pinTint));
      out.pins.push(toCanvas(card, k, b));
      px += 24 * u;
    }
  }
  ctx.restore();
  return out;
}

function fitsTwo(ctx: CanvasRenderingContext2D, f: Fit, weight: number, family: string, room: number): boolean {
  if (f.lines.length > 2) return false;
  ctx.font = `${weight} ${f.font}px ${family}`;
  return f.lines.every((l) => ctx.measureText(l).width <= room - 1 + 0.5);
}

/* ---------------------------------------------------------------- the step card */

/**
 * The step card (PlayerCards' StepCard, `w` × `h` DOM px, edged in `edge`) on a canvas already scaled to its pixels
 * (`k` a DOM px): the room moments' line-up of up to 16, each a picture (24 Dec 2026), always as the
 * stage lights it (`lit` above). card.css's own sizes.
 */
export async function paintStep(ctx: CanvasRenderingContext2D, player: CardPlayer, w: number, h: number, edge: string, k: number): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    /* no font loading API */
  }
  const { known, card, founder, tone } = lookOf(player);
  const ink = { ...inkFor(tone), acc: edge }, lit = litInk();
  const name = player.kind === "hidden" ? "Hidden player" : player.name;
  const fit = fitName(ctx, name, 700, ink.font, 14, w - 10, { min: 10, twoLines: true, twoLineMin: 10, maxHeight: 26 });
  const lineH = fit.font * (fit.lines.length > 1 ? 1.05 : 1.15);
  const nameH = Math.max(21, lineH * fit.lines.length + 3), winH = h - 3 - nameH;
  ctx.save();
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, [8, 8, 4, 4]);
  ctx.clip();
  ctx.fillStyle = ink.base;
  ctx.fillRect(0, 0, w, h);
  if (card) {
    // `slice`: the crop fills the window, whatever its shape.
    const crop = cropFor(known.cardArt, 120, 84), s = Math.max(w / crop.w, winH / crop.h), vw = w / s, vh = winH / s;
    const markup = fill(CARD_ARTS[known.cardArt] ?? CARD_ARTS[DEFAULT_CARD_ART]!, `pca${svgSerial}-`, founder);
    const img = await svgImage(markup, `${(crop.x + (crop.w - vw) / 2).toFixed(3)} ${(crop.y + (crop.h - vh) / 2).toFixed(3)} ${vw.toFixed(3)} ${vh.toFixed(3)}`, w * k, winH * k);
    if (img) ctx.drawImage(lifted(img, w * k, winH * k), 0, 3, w, winH);
  } else {
    const win: PaintBox = { x: 0, y: 3, w, h: winH };
    litBase(ctx, win, edge, lit);
    lampOn(ctx, win, lit);
  }
  ctx.fillStyle = lit.strip;
  ctx.fillRect(0, 3 + winH, w, h - 3 - winH);
  const d = Math.min(h - 34, 56);
  await paintAvatar(ctx, player, (w - d) / 2, 3 + (winH - d) / 2, d, 2, ink, k);
  ctx.fillStyle = edge;
  ctx.beginPath();
  // The border's own shape: 3 px along the top, thinning round the corners.
  ctx.roundRect(0, 0, w, h, [8, 8, 4, 4]);
  ctx.roundRect(0, 3, w, h - 3, [{ x: 8, y: 5 }, { x: 8, y: 5 }, 4, 4]);
  ctx.fill("evenodd");
  ctx.fillStyle = lit.name;
  ctx.font = `700 ${fit.font}px ${ink.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const top = 3 + winH + 1 + (nameH - 3 - lineH * fit.lines.length) / 2;
  fit.lines.forEach((l, i) => ctx.fillText(l, w / 2, top + lineH * i + lineH / 2));
  ctx.restore();
}

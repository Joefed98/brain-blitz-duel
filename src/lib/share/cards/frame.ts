/**
 * The share cards' shared frame (stage 8 PR 6; Joe's plan v5): every card is 1080 × 1350 (4:5, the shape feeds and
 * chats show whole), navy-black with a hairline frame, the one wordmark (wordmark.ts) top left, the bragging line in
 * gold with the bolt, the player card, the result as the one big thing, then the challenge line and the link at the
 * foot. Gold and navy; metal only where it's art (the medals, podium blocks, trophy and emblem). Presentation only:
 * each card draws only the data it is given, never an answer or a puzzle.
 *
 * The colours are the tokens (DESIGN.md section 2; logoGeometry.ts mirrors gold and black for canvases, brand-assets-check
 * proves them): background --jz-bg, gold --jz-gold, text on gold --jz-on-gold, gold fills the ring-gold metal.
 */
import { APP_NAME } from "@/lib/brand";
import { DAILY_DEFAULT_KIND } from "@/lib/duel/daily";
import {
  BRAND_GOLD,
  BRAND_INK,
  BRAND_TEXT_3,
  cssGradientLine,
  LOGO_BOX,
  LOGO_COLOURS,
  LOGO_HAIRLINE_PX,
  LOGO_LEAD,
  LOGO_LOWER,
  LOGO_TRAIL,
  LOGO_UPPER,
  RING_GOLD,
} from "@/components/brand/logoGeometry";
import {
  loadWordmarkFace,
  WORDMARK_GAP_EM,
  WORDMARK_LETTER_SPACING_EM,
  WORDMARK_MARK_EM,
  WORDMARK_TEXT,
  wordmarkCanvasFont,
} from "@/components/brand/wordmark";
import { arcadeGroupInfo, arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { puzzleDef } from "@/lib/duel/catalogue";

export const CARD_W = 1080;
export const CARD_H = 1350;
/** The story video's end card (PR 9 draws it; listed here so every size lives in one place). */
export const STORY_W = 1080;
export const STORY_H = 1920;

export const INK = BRAND_INK;
export const ON_GOLD = BRAND_INK;
export const GOLD = BRAND_GOLD;
/** --jz-text, --jz-text-2, --jz-text-3, --jz-line, --jz-surface (dark), and the card object's base and edge. */
export const TEXT = "#EEF2FF";
export const TEXT_2 = "#B5C6DD";
export const TEXT_3 = BRAND_TEXT_3;
export const LINE = "#223058";
export const SURFACE = "#101A33";
const CARD_BASE = "#0A1022";
const CARD_EDGE = "#2A3966";
/** The podium's metals where the art hasn't loaded: silver and bronze faces (gold is the ring-gold metal). */
export const PODIUM_METAL: Record<number, [string, string]> = { 2: ["#E4E8EE", "#8E96A3"], 3: ["#EBA866", "#9A5B22"] };

/** Category colours (tokens --category-*) and the arcade groups' (--group-*), for tiles and grid diamonds. */
const CATEGORY: Record<string, string> = {
  word: "#4D8CFF",
  number: "#3DDC84",
  speed: "#FF8A3D",
  attention: "#FF6BD6",
  pattern: "#B26BFF",
  logic: "#2ED3B7",
  arcade: "#FF4D4D",
};

export const FONT = `"Archivo", system-ui, sans-serif`;
/** The left edge every line starts on, and the width it may take. */
export const LEFT = 80;
export const WIDTH = CARD_W - 2 * LEFT;

export type Ctx = CanvasRenderingContext2D;
export type Img = CanvasImageSource | null | undefined;

/** The images a card may draw (each loaded on the phone; a check draws without them and gets the fallbacks). */
export interface CardAssets {
  /** Game tiles by game id (GameIcon's picture). */
  icons?: ReadonlyMap<string, Img>;
  /** Medal art for places 1–3. */
  medals?: ReadonlyMap<number, Img>;
  /** Podium block renders for places 1–3. */
  podium?: ReadonlyMap<number, Img>;
  /** The gold trophy (the series card). */
  trophy?: Img;
  /** The rating tier's emblem (the weekly card). */
  emblem?: Img;
}

/** The sharer as the player card shows them: null for a hidden player (under-18s, opted out), who shares no card. */
export interface SharePlayer {
  name: string;
  /** The player's colour (#rrggbb), or null for the neutral disc. */
  colour: string | null;
  /** The line under the name (a title, "Guest", a tier). */
  sub?: string | null;
}

/** The name a hidden player shares under (the challenge link's rule). */
export const HIDDEN_SHARER = `A ${APP_NAME} player`;

/** Archivo 900 at 122 % width for a canvas, which can't set a width axis (the Daily Puzzle's total and its JOULZ). */
const WIDE_FAMILY = "Joulz Wide";
let wide: Promise<void> | null = null;
function loadWideFace(): Promise<void> {
  if (typeof document === "undefined" || typeof FontFace === "undefined" || !document.fonts) return Promise.resolve();
  wide ??= new FontFace(WIDE_FAMILY, `url(/fonts/archivo-var-latin.woff2) format("woff2")`, { weight: "900", stretch: "122%" }).load().then(
    (face) => void document.fonts.add(face),
    () => void (wide = null),
  );
  return wide;
}
export const wideFont = (px: number): string => `900 ${px}px "${WIDE_FAMILY}", "Archivo", system-ui, sans-serif`;

/** The card's fonts, loaded before drawing (self-hosted, so this is quick once the app has shown them). */
export async function loadCardFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts?.load) return;
  await Promise.all(
    [`800 100px "Archivo"`, `700 100px "Archivo"`, `700 40px "Archivo"`, `600 40px "Archivo"`].map((f) => document.fonts.load(f).catch(() => [])),
  );
  await Promise.all([loadWordmarkFace(), loadWideFace()]);
}

export function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Cuts text to fit `max` px with an ellipsis. */
export function fitText(c: Ctx, text: string, max: number): string {
  if (c.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && c.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** Sets the largest font from `px` down to `min` at which `text` fits `max` px (then cut with an ellipsis). */
export function fitFont(c: Ctx, text: string, max: number, weight: number, px: number, min = Math.round(px * 0.6)): string {
  let size = px;
  c.font = `${weight} ${size}px ${FONT}`;
  while (size > min && c.measureText(text).width > max) {
    size -= 2;
    c.font = `${weight} ${size}px ${FONT}`;
  }
  return fitText(c, text, max);
}

/** The ring-gold metal (--jz-gold-metal) over the box (x, y, w, h), as the CSS gradient draws it there. */
export function goldFill(c: Ctx, x: number, y: number, w: number, h: number): CanvasGradient {
  const line = cssGradientLine(RING_GOLD.angle, w, h);
  const g = c.createLinearGradient(x + line.x1, y + line.y1, x + line.x2, y + line.y2);
  for (const [offset, colour] of RING_GOLD.stops) g.addColorStop(offset, colour);
  return g;
}

export const categoryColour = (category: string): string => CATEGORY[category] ?? GOLD;

/** The colour of a game's tile border and grid diamond: its arcade group's, else its category's. */
export function gameColour(type: string): string {
  const group = arcadeGroupOf(type);
  if (group) return arcadeGroupInfo(group).colour;
  try {
    return CATEGORY[puzzleDef(type as never).category] ?? GOLD;
  } catch {
    return GOLD;
  }
}

/**
 * The bolt of the one wordmark (wordmark.ts): the logo mark in flat --jz-gold (LOGO_COLOURS.gold), `h` px tall with its
 * top-left at (x, y), its speed lines hairlines as LogoMark's.
 */
export function goldBolt(c: Ctx, x: number, y: number, h: number): void {
  const look = LOGO_COLOURS.gold;
  const k = h / LOGO_BOX.h;
  c.save();
  c.shadowBlur = 0;
  c.fillStyle = look.upper[0];
  // Both halves in one path, filled once, so their shared edge leaves no seam.
  c.beginPath();
  for (const points of [LOGO_UPPER, LOGO_LOWER]) {
    points.forEach(([px, py], i) => (i ? c.lineTo(x + px * k, y + py * k) : c.moveTo(x + px * k, y + py * k)));
    c.closePath();
  }
  c.fill();
  c.lineWidth = Math.max(LOGO_HAIRLINE_PX * 2, k * 0.6);
  c.lineCap = "round";
  for (const line of [LOGO_TRAIL, LOGO_LEAD]) {
    const fade = c.createLinearGradient(x + line.from * k, 0, x + line.to * k, 0);
    fade.addColorStop(0, look.line);
    fade.addColorStop(1, "transparent");
    c.strokeStyle = fade;
    c.globalAlpha = look.lineOpacity;
    c.beginPath();
    c.moveTo(x + line.from * k, y + line.y * k);
    c.lineTo(x + line.to * k, y + line.y * k);
    c.stroke();
  }
  c.restore();
}

/** The one wordmark (wordmark.ts): APP_NAME in Archivo 900 at 118 %, white, then the gold bolt; its top-left at (x, top). */
export function drawWordmark(c: Ctx, x: number, top: number, px: number): void {
  c.save();
  c.font = wordmarkCanvasFont(px);
  c.letterSpacing = `${(px * WORDMARK_LETTER_SPACING_EM).toFixed(2)}px`;
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  const m = c.measureText(WORDMARK_TEXT);
  const capH = m.actualBoundingBoxAscent || px * 0.72;
  const baseline = top + capH;
  c.fillStyle = TEXT;
  c.fillText(WORDMARK_TEXT, x, baseline);
  c.letterSpacing = "0px";
  const boltH = px * WORDMARK_MARK_EM;
  goldBolt(c, x + m.width + px * WORDMARK_GAP_EM, baseline - capH / 2 - boltH / 2, boltH);
  c.restore();
}

/** The frame: the background, a hairline inset 40 px, the wordmark top left, and the foot's challenge line and link. */
export function drawFrame(c: Ctx, foot: string): void {
  c.fillStyle = INK;
  c.fillRect(0, 0, CARD_W, CARD_H);
  c.strokeStyle = LINE;
  c.lineWidth = 2;
  c.strokeRect(41, 41, CARD_W - 82, CARD_H - 82);
  drawWordmark(c, LEFT, 80, 64);
  c.save();
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  c.fillStyle = TEXT_2;
  const fitted = fitFont(c, foot, WIDTH, 700, 32, 24);
  c.fillText(fitted, LEFT, CARD_H - 88);
  c.restore();
}

/** The bragging line: gold, with the bolt, at `top`. */
export function drawBrag(c: Ctx, text: string, top: number): void {
  if (!text) return;
  c.save();
  goldBolt(c, LEFT, top, 36);
  c.fillStyle = GOLD;
  c.textAlign = "left";
  c.textBaseline = "middle";
  const boltW = (36 * LOGO_BOX.w) / LOGO_BOX.h;
  c.fillText(fitFont(c, text, WIDTH - boltW - 14, 800, 36, 26), LEFT + boltW + 14, top + 19);
  c.restore();
}

/** The big lines: white, then (optionally) a gold second line, each fitted to the card's width. Returns the bottom. */
export function drawHeadline(c: Ctx, top: number, first: string, second: string | null, px: number): number {
  c.save();
  c.textAlign = "left";
  c.textBaseline = "top";
  c.fillStyle = TEXT;
  c.fillText(fitFont(c, first, WIDTH, 800, px), LEFT, top);
  let bottom = top + px * 1.05;
  if (second) {
    c.fillStyle = GOLD;
    c.fillText(fitFont(c, second, WIDTH, 800, px), LEFT, bottom);
    bottom += px * 1.05;
  }
  c.restore();
  return bottom;
}

/** A quiet line under the headline. */
export function drawSub(c: Ctx, text: string, top: number): void {
  c.save();
  c.textAlign = "left";
  c.textBaseline = "top";
  c.fillStyle = TEXT_2;
  c.fillText(fitFont(c, text, WIDTH, 700, 34, 26), LEFT, top);
  c.restore();
}

/** The player card (stage 6's mini card at 920 × 150: its base, edge, the avatar disc in the player's colour, the name and line). */
export function drawPlayerCard(c: Ctx, player: SharePlayer | null, top: number, x = LEFT, w = WIDTH, h = 150): void {
  if (!player) return;
  c.save();
  roundRect(c, x, top, w, h, h * 0.09);
  c.fillStyle = CARD_BASE;
  c.fill();
  c.strokeStyle = CARD_EDGE;
  c.lineWidth = 3;
  c.stroke();
  const r = h * 0.3;
  const cx = x + h * 0.5;
  const cy = top + h / 2;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fillStyle = player.colour ?? SURFACE;
  c.fill();
  c.fillStyle = player.colour ? INK : TEXT_2;
  c.font = `800 ${Math.round(r * 1.05)}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText((player.name.trim()[0] ?? "?").toUpperCase(), cx, cy + r * 0.05);
  const tx = x + h;
  c.textAlign = "left";
  c.fillStyle = TEXT;
  const sub = player.sub?.trim();
  c.textBaseline = sub ? "alphabetic" : "middle";
  c.fillText(fitFont(c, player.name, w - h - 40, 800, 44, 30), tx, sub ? cy + 2 : cy);
  if (sub) {
    c.fillStyle = TEXT_2;
    c.textBaseline = "top";
    c.fillText(fitFont(c, sub, w - h - 40, 700, 28, 22), tx, cy + 12);
  }
  c.restore();
}

/** A game's tile (GameIcon's picture on black, its border in its category's or group's colour; else the bolt). */
export function drawTile(c: Ctx, x: number, y: number, s: number, type: string, art: Img): void {
  const colour = gameColour(type);
  const border = Math.max(2, Math.round(s * 0.027));
  c.save();
  roundRect(c, x, y, s, s, s * 0.13);
  c.clip();
  c.fillStyle = INK;
  c.fillRect(x, y, s, s);
  if (art) c.drawImage(art, x, y, s, s);
  else goldBolt(c, x + s * 0.3, y + s * 0.18, s * 0.64);
  c.restore();
  c.save();
  roundRect(c, x + border / 2, y + border / 2, s - border, s - border, s * 0.13 - border / 2);
  c.strokeStyle = colour;
  c.lineWidth = border;
  c.stroke();
  c.restore();
}

/** A row of the round games' tiles across the card at `top`. */
export function drawTileRow(c: Ctx, games: readonly string[], top: number, icons: CardAssets["icons"], size = 110): void {
  const shown = games.slice(0, 8);
  if (!shown.length) return;
  const gap = 18;
  const s = Math.min(size, Math.floor((WIDTH - gap * (shown.length - 1)) / shown.length));
  const w = shown.length * s + (shown.length - 1) * gap;
  shown.forEach((type, i) => drawTile(c, CARD_W / 2 - w / 2 + i * (s + gap), top, s, type, icons?.get(type)));
}

/** A big number (the score), its top at `top`, left at `x` (or centred on `x` with `align`). */
export function drawBigNumber(c: Ctx, text: string, x: number, top: number, px: number, colour = TEXT, align: CanvasTextAlign = "left"): void {
  c.save();
  c.font = `800 ${px}px ${FONT}`;
  c.fillStyle = colour;
  c.textAlign = align;
  c.textBaseline = "top";
  c.fillText(text, x, top);
  c.restore();
}

/** An image (art) drawn to fit `w` wide, its top-left at (x, y); nothing when the image hasn't loaded. */
export function drawArt(c: Ctx, img: Img, x: number, y: number, w: number): number {
  if (!img) return 0;
  const iw = (img as { width?: number }).width ?? w;
  const ih = (img as { height?: number }).height ?? w;
  const h = iw ? (w * ih) / iw : w;
  c.drawImage(img, x, y, w, h);
  return h;
}

/**
 * "joulz.uk/duel/KQ7D": the link as the foot shows it, to be typed in: host and path, and of the query only what leads
 * somewhere else ("joulz.uk/daily?kind=arcade"; a bare /daily opens the Puzzle: the whole-app audit's finding 7, 26 Dec 2026).
 */
export function shortLink(link: string): string {
  try {
    const url = new URL(link);
    const kind = url.searchParams.get("kind");
    return `${url.host}${url.pathname === "/" ? "" : url.pathname}${kind && kind !== DAILY_DEFAULT_KIND ? `?kind=${kind}` : ""}`;
  } catch {
    return link;
  }
}

export const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

/** A #rrggbb colour's relative luminance (WCAG). */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

/** The contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** A #rrggbb colour mixed toward the card's ink: `t` 1 keeps it, 0 is the ink. */
export function towardInk(hex: string, t: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(INK.slice(1), 16);
  const mix = (sh: number) => Math.round(((b >> sh) & 255) + (((a >> sh) & 255) - ((b >> sh) & 255)) * t);
  return `#${[16, 8, 0].map((sh) => mix(sh).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** The Daily grid's part-filled square: a darker shade of the row's colour, the darkest that still keeps 3:1 against the card. */
export function halfShade(hex: string): string {
  for (let t = 0.6; t < 1; t += 0.02) {
    const shade = towardInk(hex, t);
    if (contrast(shade, INK) >= 3) return shade;
  }
  return hex;
}

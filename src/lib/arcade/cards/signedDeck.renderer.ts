/**
 * The signed Cards & Board deck and table (24 Dec 2026, the looks batch; display only, never imported by a sim or the
 * server). One deck for Free Cell, Summit, Five Hands and Rummy Rush, one baize for those and Mahjong Solitaire, drawn
 * in code to Joe's signed pictures: warm white cards with a condensed rank over a small suit in two corners, the classic
 * pip layout over the whole face, framed double-ended courts, a navy lattice back with the bolt seal; a green baize that
 * runs edge to edge under the header, brown wooden buttons, and every count bold white on the baize (no box behind it).
 *
 * Only the stamps dealt today draw with it; older rounds keep realArt.renderer.ts and table.renderer.ts, unchanged.
 *
 * The table is laid out `SIGNED_W` (390) units wide and as tall as its canvas's shape makes it, so a phone's play area
 * is filled at any height. Faces, backs and the baize are painted once per size into cached canvases.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { CanvasSize } from "../engine";
import { cardBackOf, feltOf, paintSkinBack } from "../skins/cards.skins";
import { reducedMotion } from "../art.renderer";
import { finishPlaqueAge } from "../finishPlaque.renderer";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { RANK_LABELS, rankOf, suitOf } from "./cards";
import { CARD_FONT, cardsLookNow, drawFelt, roundRect, suitPath } from "./cards.renderer";
import type { RealCardLook } from "./realArt.renderer";

/** The signed table's width in units, and its height at the 390 × 844 phone (844 less the 52 px header). */
export const SIGNED_W = 390;
export const SIGNED_H = 792;
/** The felt runs to the screen's bottom edge; nothing a player taps is drawn in its last 16 CSS px (Joe, 24 Dec 2026). */
export const TAP_FOOT = 16;
export const SIGNED_BG = "#08231c";
/** Width over height of the signed card. */
export const SIGNED_ASPECT = 0.71;

export const SIGNED_RED = "#B51C34";
export const SIGNED_INK = "#14202E";
export const SIGNED_GOLD = "#FFCF68";
export const SIGNED_MINT = "#8CF0C0";

/** The signed table's height in a world `w` wide (the replays and pictures that keep a game's own world width). */
export const signedHeightFor = (w: number): number => Math.round((w * SIGNED_H) / SIGNED_W);

/** A canvas as the signed table sees it: units to pixels, its height in units, and `u`, units a CSS px on a narrow phone. */
export interface SignedView {
  k: number;
  h: number;
  /** Units to one CSS px, 1 to 1.25: what keeps a button 44 px tall on a phone narrower than 390. */
  u: number;
}
export function signedView(size: CanvasSize): SignedView {
  const k = size.width / SIGNED_W;
  return { k, h: Math.round((size.height / k) * 4) / 4, u: Math.max(1, Math.min(1.25, 1 / k)) };
}

/* ================================ Caches ================================ */

type Surface = HTMLCanvasElement | OffscreenCanvas;
const PAD = 8;
const cache = new Map<string, Surface>();

export function signedSurface(w: number, h: number): Surface {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function scaleOf(ctx: CanvasRenderingContext2D): number {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const s = t ? Math.hypot(t.a, t.b) : 1;
  return Math.max(0.5, Math.round(s * 8) / 8);
}

/** Whether the card font has loaded; faces painted before it are painted again once it has. */
let fontReady = false;
if (typeof document !== "undefined" && document.fonts) {
  void document.fonts
    .load(`800 20px Archivo`)
    .then(() => {
      fontReady = true;
      cache.clear();
    })
    .catch(() => undefined);
}

/** A picture painted once at the context's own scale and blitted (`pad` units of room round it for shadows). */
export function signedCached(
  ctx: CanvasRenderingContext2D,
  key: string,
  x: number,
  y: number,
  w: number,
  h: number,
  pad: number,
  paint: (c: CanvasRenderingContext2D) => void,
): void {
  const scale = scaleOf(ctx);
  const full = `${key}:${w}x${h}@${scale}`;
  let canvas = cache.get(full);
  if (!canvas) {
    if (cache.size > 420) cache.clear();
    canvas = signedSurface(
      Math.max(1, Math.ceil((w + pad * 2) * scale)),
      Math.max(1, Math.ceil((h + pad * 2) * scale)),
    );
    const c = canvas.getContext("2d") as CanvasRenderingContext2D | null;
    if (c) {
      c.scale(scale, scale);
      c.translate(pad, pad);
      paint(c);
    }
    cache.set(full, canvas);
  }
  // Laid on whole device pixels while it stands square, so its lines stay as crisp as they were painted.
  let dx = x - pad;
  let dy = y - pad;
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  if (m && m.b === 0 && m.c === 0 && Math.abs(m.a - scale) < 1e-6 && m.d === m.a) {
    dx = (Math.round(m.a * dx + m.e) - m.e) / m.a;
    dy = (Math.round(m.d * dy + m.f) - m.f) / m.d;
  }
  ctx.drawImage(canvas as CanvasImageSource, dx, dy, canvas.width / scale, canvas.height / scale);
}

/* ================================ Card faces ================================ */

/** The signed suits, `s` tall, centred on (0, 0): a broad heart, the deck's own diamond, a solid club and flared black stems. */
export function signedSuit(ctx: CanvasRenderingContext2D, suit: number, s: number): void {
  if (suit === 2) {
    suitPath(ctx, suit, 0, 0, s);
    ctx.fill();
    return;
  }
  const h = s / 2;
  ctx.beginPath();
  if (suit === 1) {
    // Broad and round-shouldered, as wide as it is tall.
    ctx.moveTo(0, h * 0.95);
    for (const m of [-1, 1] as const) {
      const up = m < 0;
      const a = [m * 0.32, 0.55, m * 1.02, 0.18, m * 1.02, -0.36] as const;
      const b = [m * 1.02, -0.72, m * 0.8, -0.95, m * 0.53, -0.95] as const;
      const c = [m * 0.29, -0.95, m * 0.08, -0.82, 0, -0.56] as const;
      if (up) {
        ctx.bezierCurveTo(a[0] * h, a[1] * h, a[2] * h, a[3] * h, a[4] * h, a[5] * h);
        ctx.bezierCurveTo(b[0] * h, b[1] * h, b[2] * h, b[3] * h, b[4] * h, b[5] * h);
        ctx.bezierCurveTo(c[0] * h, c[1] * h, c[2] * h, c[3] * h, c[4] * h, c[5] * h);
      } else {
        ctx.bezierCurveTo(c[2] * h, c[3] * h, c[0] * h, c[1] * h, b[4] * h, b[5] * h);
        ctx.bezierCurveTo(b[2] * h, b[3] * h, b[0] * h, b[1] * h, a[4] * h, a[5] * h);
        ctx.bezierCurveTo(a[2] * h, a[3] * h, a[0] * h, a[1] * h, 0, h * 0.95);
      }
    }
    ctx.fill();
    return;
  }
  if (suit === 0) {
    ctx.moveTo(0, -h);
    ctx.bezierCurveTo(h * 0.18, -h * 0.62, h * 0.94, -h * 0.24, h * 0.92, h * 0.26);
    ctx.bezierCurveTo(h * 0.9, h * 0.76, h * 0.36, h * 0.8, h * 0.1, h * 0.46);
    ctx.quadraticCurveTo(h * 0.14, h * 0.82, h * 0.42, h);
    ctx.lineTo(-h * 0.42, h);
    ctx.quadraticCurveTo(-h * 0.14, h * 0.82, -h * 0.1, h * 0.46);
    ctx.bezierCurveTo(-h * 0.36, h * 0.8, -h * 0.9, h * 0.76, -h * 0.92, h * 0.26);
    ctx.bezierCurveTo(-h * 0.94, -h * 0.24, -h * 0.18, -h * 0.62, 0, -h);
    ctx.fill();
    return;
  }
  const r = h * 0.44;
  for (const [x, y] of [
    [0, -h * 0.55],
    [-h * 0.5, h * 0.17],
    [h * 0.5, h * 0.17],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -h * 0.05, h * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-h * 0.1, 0);
  ctx.lineTo(h * 0.1, 0);
  ctx.quadraticCurveTo(h * 0.12, h * 0.75, h * 0.42, h);
  ctx.lineTo(-h * 0.42, h);
  ctx.quadraticCurveTo(-h * 0.12, h * 0.75, -h * 0.1, 0);
  ctx.fill();
}

const suitInk = (suit: number): string => (suit === 1 || suit === 2 ? SIGNED_RED : SIGNED_INK);

function pip(
  ctx: CanvasRenderingContext2D,
  suit: number,
  x: number,
  y: number,
  s: number,
  flipped = false,
  colour = suitInk(suit),
): void {
  ctx.save();
  ctx.translate(x, y);
  if (flipped) ctx.rotate(Math.PI);
  ctx.fillStyle = colour;
  signedSuit(ctx, suit, s);
  ctx.restore();
}

/** The ace's own pip, a share of the width. */
const ACE_PIP = [0.45, 0.38, 0.4, 0.42] as const;

/** Hearts and the black suits stand a hair larger than diamonds on the signed faces. */
const PIP_FIT = [0.99, 1.02, 1, 1.01] as const;

/** Pip places: [across −1/0/1, down] as shares of the height from the middle. */
const T = 0.349;
const PIPS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  2: [
    [0, -T],
    [0, T],
  ],
  3: [
    [0, -T],
    [0, 0],
    [0, T],
  ],
  4: [
    [-1, -T],
    [1, -T],
    [-1, T],
    [1, T],
  ],
  5: [
    [-1, -T],
    [1, -T],
    [0, 0],
    [-1, T],
    [1, T],
  ],
  6: [
    [-1, -T],
    [1, -T],
    [-1, 0],
    [1, 0],
    [-1, T],
    [1, T],
  ],
  7: [
    [-1, -T],
    [1, -T],
    [0, -0.173],
    [-1, 0],
    [1, 0],
    [-1, T],
    [1, T],
  ],
  8: [
    [-1, -T],
    [1, -T],
    [0, -0.173],
    [-1, 0],
    [1, 0],
    [0, 0.173],
    [-1, T],
    [1, T],
  ],
  9: [
    [-1, -T],
    [1, -T],
    [-1, -0.115],
    [1, -0.115],
    [0, 0],
    [-1, 0.115],
    [1, 0.115],
    [-1, T],
    [1, T],
  ],
  10: [
    [-1, -T],
    [1, -T],
    [0, -0.23],
    [-1, -0.115],
    [1, -0.115],
    [-1, 0.115],
    [1, 0.115],
    [0, 0.23],
    [-1, T],
    [1, T],
  ],
};

/** The corner index: the rank condensed, its suit under it. `cap` is the rank's height in units. */
function cornerIndex(
  ctx: CanvasRenderingContext2D,
  card: number,
  w: number,
  cap: number,
  big: boolean,
): void {
  const label = RANK_LABELS[rankOf(card)]!;
  const suit = suitOf(card);
  const left = w * (big ? 0.05 : 0.063);
  const top = w * (big ? 0.087 : 0.066);
  ctx.save();
  ctx.fillStyle = suitInk(suit);
  // Archivo's capitals stand 0.686 em tall.
  ctx.font = `800 ${cap / 0.686}px ${CARD_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const natural = Math.max(1, ctx.measureText(label).width);
  const widest = label.length > 1 ? cap * (big ? 0.88 : 0.95) : cap * (big ? 0.735 : 0.86);
  const squeeze = Math.min(label.length > 1 ? 1 : big ? 0.84 : 0.96, widest / natural);
  // Every rank is centred over its suit, on the width of a plain digit; the big index's suit sits a hair to its left.
  const cx = big ? w * 0.14 : left + cap * 0.4;
  const at = Math.max(cx, left * (big ? 0.15 : 0.6) + (natural * squeeze) / 2);
  ctx.translate(at, top + cap);
  ctx.scale(squeeze, 1);
  ctx.fillText(label, 0, 0);
  ctx.restore();
  const s = cap * (big ? 0.65 : 0.76);
  pip(ctx, suit, big ? w * 0.124 : cx, top + cap * (big ? 1.105 : 1.2) + s / 2, s);
}

/** The corner's radius as a share of the width. */
const CARD_R = 0.085;
/** How far the card's own thickness shows under its face, in units: the face is `h` less this. */
const LIP = 1;

/** The card stock: warm white, lit from the top left, a crisp white rim all round and the card's thickness under its foot. */
function stock(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const r = w * CARD_R;
  roundRect(ctx, 0, LIP, w, h - LIP, r);
  ctx.fillStyle = "#F3E4C2";
  ctx.fill();
  roundRect(ctx, 0, 0, w, h - LIP, r);
  const face = ctx.createLinearGradient(0, 0, w * 0.55, h);
  face.addColorStop(0, "#FFFEF9");
  face.addColorStop(0.5, "#FEFAF0");
  face.addColorStop(1, "#F3E9D4");
  ctx.fillStyle = face;
  ctx.fill();
  roundRect(ctx, 0.5, 0.5, w - 1, h - LIP - 1, r - 0.5);
  ctx.save();
  // Paper catches the light on the top and left. A warm hairline separates overlapping hands.
  const rim = ctx.createLinearGradient(0, 0, w * 0.72, h);
  rim.addColorStop(0, "white");
  rim.addColorStop(0.48, "white");
  rim.addColorStop(1, "peru");
  ctx.strokeStyle = rim;
  ctx.globalAlpha *= 0.68;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** One card face at (0, 0). `index`: the corner rank's height as a share of the width (each game's own, off its picture). */
export function paintSignedFace(
  ctx: CanvasRenderingContext2D,
  card: number,
  w: number,
  h: number,
  index = 0.18,
): void {
  stock(ctx, w, h);
  const rank = rankOf(card);
  const suit = suitOf(card);
  const big = index > 0.205;
  const cap = w * index;
  // The face stops above the card's own thickness, and everything on it is centred on the face.
  const fh = h - LIP;
  if (rank === 1) pip(ctx, suit, w / 2, fh / 2, w * ACE_PIP[suit]!);
  else if (rank >= 11) signedCourt(ctx, rank, suit, w * 0.25, fh * 0.083, w * 0.5, fh * 0.832);
  else {
    const dx = w * (big ? (rank === 10 ? 0.136 : 0.14) : 0.124);
    const s = w * (rank === 10 ? 0.126 : rank === 9 ? 0.135 : 0.148) * PIP_FIT[suit]!;
    for (const [ux, uy] of PIPS[rank]!) pip(ctx, suit, w / 2 + ux * dx, fh * (0.5 + uy), s, uy > 0);
  }
  cornerIndex(ctx, card, w, cap, big);
  ctx.save();
  ctx.translate(w, fh);
  ctx.rotate(Math.PI);
  cornerIndex(ctx, card, w, cap, big);
  ctx.restore();
}

/**
 * A tall card standing in a well, only its upper part ever seen (Rummy's performance box): a big corner index, and the
 * marks small and close beside it, their three rows `row` apart. The courts keep their full face.
 */
export function paintSignedStanding(
  ctx: CanvasRenderingContext2D,
  card: number,
  w: number,
  h: number,
  row: number,
): void {
  const rank = rankOf(card);
  const suit = suitOf(card);
  if (rank >= 11) return paintSignedFace(ctx, card, w, h, 0.28);
  stock(ctx, w, h);
  if (rank === 1) pip(ctx, suit, w * 0.47, row * 2.6, w * 0.21);
  else
    for (const [ux, uy] of PIPS[rank]!)
      pip(ctx, suit, w * (0.485 + ux * 0.118), row * (1.9 + uy / T), w * 0.128);
  const label = RANK_LABELS[rank]!;
  ctx.fillStyle = suitInk(suit);
  ctx.font = `800 ${(row * 0.74) / 0.686}px ${CARD_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const squeeze = Math.min(1, (w * 0.32) / Math.max(1, ctx.measureText(label).width));
  ctx.save();
  ctx.translate(w * 0.2, row * 1.06);
  ctx.scale(squeeze, 1);
  ctx.fillText(label, 0, 0);
  ctx.restore();
  pip(ctx, suit, w * 0.175, row * 1.62, w * 0.22);
}

/* ---------------- The courts: profile figures, double-ended, in a thin frame ---------------- */

const COURT = {
  line: "#1B2436",
  gold: "#D99B2B",
  goldLo: "#A86F16",
  paper: "#FAF0DA",
  skin: "#FBE6CF",
  hair: "#26282B",
  strand: "#A58D58",
  cream: "#F6E2AE",
  leaf: "#2F7D62",
  steel: "#B9C6D2",
} as const;

/** The frame is drawn on a 100 × 236 grid whose middle is (50, 118). */
const CW = 100;
const CH = 236;

function poly(ctx: CanvasRenderingContext2D, pts: readonly number[], close = true): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    if (i) ctx.lineTo(pts[i]!, pts[i + 1]!);
    else ctx.moveTo(pts[0]!, pts[1]!);
  }
  if (close) ctx.closePath();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function inked(ctx: CanvasRenderingContext2D, fill: string, lw = 1.3): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = COURT.line;
  ctx.lineWidth = lw;
  ctx.stroke();
}

/** The half above the sash: keepsake, hair, profile and headwear. */
function courtTop(ctx: CanvasRenderingContext2D, rank: number, robe: string, robeLo: string): void {
  // The keepsake at the right.
  if (rank === 12) {
    ctx.strokeStyle = COURT.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(82, 32);
    ctx.quadraticCurveTo(86, 58, 84, 90);
    ctx.stroke();
    for (const [x, y, s] of [
      [83, 56, -1],
      [85, 68, 1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 3 * s, y - 7, x + 9 * s, y - 7);
      ctx.quadraticCurveTo(x + 8 * s, y - 1, x, y);
      ctx.fillStyle = COURT.leaf;
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      dot(ctx, 82 + Math.cos(a) * 5, 26 + Math.sin(a) * 5, 4.6);
      inked(ctx, robe, 1);
    }
    dot(ctx, 82, 26, 3.4);
    ctx.fillStyle = COURT.gold;
    ctx.fill();
  } else if (rank === 13) {
    poly(ctx, [79, 74, 79, 14, 83, 7, 87, 14, 87, 74]);
    inked(ctx, COURT.steel, 1.2);
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(82, 14);
    ctx.lineTo(82, 72);
    ctx.stroke();
    roundRect(ctx, 72, 72, 22, 5, 2);
    inked(ctx, COURT.gold, 1);
    roundRect(ctx, 80, 77, 6, 13, 2);
    inked(ctx, robeLo, 1);
  } else {
    ctx.fillStyle = COURT.gold;
    ctx.fillRect(81, 40, 4, 52);
    poly(ctx, [83, 25, 89, 40, 83, 43, 77, 40]);
    inked(ctx, COURT.steel, 1.1);
  }
  // Hair behind the head.
  ctx.beginPath();
  if (rank === 12) {
    ctx.moveTo(52, 36);
    ctx.bezierCurveTo(70, 34, 76, 48, 75, 66);
    ctx.bezierCurveTo(75, 78, 78, 86, 72, 94);
    ctx.lineTo(56, 90);
    ctx.bezierCurveTo(62, 74, 56, 60, 52, 36);
  } else if (rank === 13) {
    ctx.moveTo(56, 38);
    ctx.bezierCurveTo(72, 36, 72, 56, 70, 72);
    ctx.bezierCurveTo(72, 80, 78, 78, 74, 84);
    ctx.lineTo(60, 80);
    ctx.lineTo(56, 38);
  } else {
    ctx.moveTo(56, 40);
    ctx.lineTo(70, 40);
    ctx.bezierCurveTo(72, 54, 71, 64, 66, 74);
    ctx.lineTo(58, 70);
  }
  ctx.closePath();
  inked(ctx, COURT.hair, 1.2);
  ctx.strokeStyle = COURT.strand;
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(58.5 + i * 3.2, 41 + i);
    ctx.quadraticCurveTo(63.5 + i * 3.2, 60, 61 + i * 3.2, rank === 11 ? 67 - i * 2 : 86);
    ctx.stroke();
  }
  // The head: a profile looking left.
  ctx.beginPath();
  ctx.moveTo(57, 36);
  ctx.lineTo(37, 36);
  ctx.quadraticCurveTo(35, 45, 34, 50);
  ctx.lineTo(29, 58);
  ctx.quadraticCurveTo(30, 60.5, 33.5, 60);
  ctx.lineTo(32.5, 65);
  ctx.lineTo(34, 69);
  ctx.quadraticCurveTo(34, 77, 42, 78);
  ctx.quadraticCurveTo(50, 79, 53, 74);
  ctx.lineTo(53, 86);
  ctx.lineTo(60, 86);
  ctx.lineTo(60, 48);
  ctx.closePath();
  inked(ctx, COURT.skin, 1.2);
  // Brow, eye, lips.
  ctx.strokeStyle = COURT.line;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(35, 47);
  ctx.quadraticCurveTo(39, 44.5, 44, 47);
  ctx.stroke();
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(36, 51.5);
  ctx.quadraticCurveTo(39.5, 49, 43, 51.5);
  ctx.stroke();
  dot(ctx, 39, 51.6, 1.3);
  ctx.fillStyle = COURT.line;
  ctx.fill();
  ctx.strokeStyle = rank === 11 ? SIGNED_RED : "#A7544B";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(33.5, 66.5);
  ctx.lineTo(38, 66.5);
  ctx.stroke();
  if (rank === 12) {
    dot(ctx, 55, 70, 2.2);
    ctx.fillStyle = COURT.gold;
    ctx.fill();
  }
  if (rank === 11) {
    // A fringe under the cap.
    ctx.beginPath();
    ctx.moveTo(36, 36);
    ctx.lineTo(60, 36);
    ctx.lineTo(59, 45);
    ctx.lineTo(54, 41);
    ctx.lineTo(51, 53);
    ctx.lineTo(47, 41);
    ctx.lineTo(41, 44);
    ctx.closePath();
    ctx.fillStyle = "#6E6140";
    ctx.fill();
  }
  if (rank === 11) {
    // The cap, its gold band and a white feather.
    ctx.beginPath();
    ctx.moveTo(30, 33);
    ctx.bezierCurveTo(28, 16, 40, 13, 50, 13);
    ctx.bezierCurveTo(64, 13, 68, 22, 67, 33);
    ctx.closePath();
    inked(ctx, robe, 1.3);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(36, 25);
    ctx.quadraticCurveTo(39, 18, 47, 17.5);
    ctx.stroke();
    roundRect(ctx, 27, 31, 43, 6, 2.4);
    inked(ctx, COURT.gold, 1.1);
    ctx.beginPath();
    ctx.moveTo(60, 31);
    ctx.quadraticCurveTo(66, 12, 85, 7);
    ctx.quadraticCurveTo(84, 22, 66, 30);
    ctx.closePath();
    inked(ctx, "#FFFDF6", 1.1);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(61, 30);
    ctx.lineTo(82, 10);
    ctx.stroke();
    return;
  }
  // The crown: points with pearls over a jewelled band (five for the King, three for the Queen).
  const gold = ctx.createLinearGradient(30, 0, 70, 0);
  gold.addColorStop(0, "#F3C65B");
  gold.addColorStop(1, COURT.gold);
  if (rank === 13)
    poly(
      ctx,
      [34, 31, 28, 12, 37, 21, 41, 9, 48, 20, 53, 8, 58, 20, 65, 9, 67, 21, 75, 12, 69, 31],
    );
  else poly(ctx, [35, 33, 31, 16, 41, 26, 50, 10, 59, 26, 69, 16, 66, 33]);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.strokeStyle = COURT.line;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  for (const [x, y] of rank === 13
    ? ([
        [28, 11],
        [41, 8],
        [53, 7],
        [65, 8],
        [75, 11],
      ] as const)
    : ([
        [31, 15],
        [69, 15],
      ] as const)) {
    dot(ctx, x, y, 2.1);
    inked(ctx, "#F3C65B", 0.9);
  }
  if (rank === 12) {
    dot(ctx, 50, 8.5, 2.8);
    inked(ctx, robe, 0.9);
  }
  ctx.beginPath();
  ctx.rect(rank === 13 ? 34 : 35, 31, rank === 13 ? 35 : 31, 7);
  inked(ctx, robe, 1.1);
  ctx.fillStyle = COURT.cream;
  for (let i = 0; i < 5; i++) {
    dot(ctx, (rank === 13 ? 38.5 : 39) + i * (rank === 13 ? 6.5 : 5.8), 34.5, 1.3);
    ctx.fill();
  }
}

/** The King's beard, over his collar. */
function courtBeard(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(33, 62);
  ctx.quadraticCurveTo(39, 60, 43, 66);
  ctx.quadraticCurveTo(49, 60, 54, 50);
  ctx.lineTo(59, 52);
  ctx.quadraticCurveTo(60, 78, 48, 98);
  ctx.quadraticCurveTo(34, 88, 34, 70);
  ctx.closePath();
  inked(ctx, COURT.hair, 1.1);
  ctx.strokeStyle = COURT.strand;
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(41 + i * 5, 68);
    ctx.quadraticCurveTo(42 + i * 4, 80, 45 + i * 2, 90);
    ctx.stroke();
  }
}

/** The robes: a dark shoulder with the suit colour over it, gold braces and the gem at the neck. */
function courtRobe(
  ctx: CanvasRenderingContext2D,
  robe: string,
  robeLo: string,
  rank: number,
): void {
  ctx.beginPath();
  ctx.ellipse(50, 118, 46, 39, 0, Math.PI, 0);
  inked(ctx, robe, 2.4);
  // The shoulder's shadow and its stitching.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = robeLo;
  ctx.beginPath();
  ctx.ellipse(50, 128, 40, 45, 0, Math.PI, 0);
  ctx.ellipse(50, 118, 46.5, 39.5, 0, 0, Math.PI, true);
  ctx.fill("evenodd");
  ctx.fillStyle = robeLo;
  ctx.fillRect(38, 76, 24, 20);
  ctx.strokeStyle = COURT.gold;
  ctx.lineWidth = 1.2;
  for (const [x, y, tall] of [
    [71, 93, 13],
    [76, 91, 19],
    [81, 95, 17],
    [86, 101, 13],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 3, y + tall * 0.35, x - 2, y + tall * 0.6, x + 2.5, y + tall);
    ctx.stroke();
  }
  ctx.restore();
  if (rank === 11) {
    poly(ctx, [38, 84, 62, 84, 50, 102]);
    inked(ctx, "#FFFDF6", 1.2);
  }
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(50, 104);
    ctx.rotate(s * 0.62);
    ctx.beginPath();
    ctx.rect(-3.6, -24, 7.2, 24);
    inked(ctx, COURT.gold, 1);
    ctx.restore();
  }
  if (rank !== 11) {
    dot(ctx, 50, 90, 3.2);
    inked(ctx, robe, 1);
    dot(ctx, 50, 90, 1.5);
    ctx.fillStyle = "#DCE9EC";
    ctx.fill();
  }
}

/** A King, Queen or Jack in its frame at (x, y), w × h. */
export function signedCourt(
  ctx: CanvasRenderingContext2D,
  rank: number,
  suit: number,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const red = suit === 1 || suit === 2;
  const robe = red ? "#BE2335" : "#1C5F78";
  const robeLo = red ? "#7E1524" : "#152238";
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / CW, h / CH);
  roundRect(ctx, 0, 0, CW, CH, 2);
  ctx.fillStyle = COURT.paper;
  ctx.fill();
  ctx.save();
  roundRect(ctx, 4, 4, CW - 8, CH - 8, 1);
  ctx.clip();
  for (const half of [0, 1]) {
    ctx.save();
    if (half) {
      ctx.translate(CW, CH);
      ctx.rotate(Math.PI);
    }
    courtTop(ctx, rank, robe, robeLo);
    courtRobe(ctx, robe, robeLo, rank);
    if (rank === 13) courtBeard(ctx);
    ctx.restore();
  }
  // Where the two halves meet, closed.
  ctx.fillStyle = robe;
  ctx.fillRect(9, 117.2, 82, 1.6);
  // The sash across both, and the suit's seal over the middle.
  ctx.save();
  ctx.translate(50, 118);
  ctx.rotate(0.5);
  ctx.beginPath();
  ctx.rect(-70, -9.5, 140, 19);
  inked(ctx, robe, 1.4);
  ctx.strokeStyle = COURT.cream;
  ctx.lineWidth = 1.8;
  for (const dy of [-5, 5]) {
    ctx.beginPath();
    ctx.moveTo(-70, dy);
    ctx.lineTo(70, dy);
    ctx.stroke();
  }
  ctx.restore();
  dot(ctx, 50, 118, 16.5);
  inked(ctx, COURT.cream, 1.4);
  dot(ctx, 50, 118, 13.5);
  ctx.fillStyle = "#FFFBEF";
  ctx.fill();
  ctx.strokeStyle = COURT.gold;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  pip(ctx, suit, 50, 118.5, 16);
  ctx.restore();
  roundRect(ctx, 4.4, 4.4, CW - 8.8, CH - 8.8, 1);
  ctx.strokeStyle = "#DDA84B";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  roundRect(ctx, 0, 0, CW, CH, 2.5);
  ctx.strokeStyle = COURT.line;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

/* ---------------- The back ---------------- */

/** The bolt seal's mark, `s` tall, centred on (0, 0). */
export function signedBolt(ctx: CanvasRenderingContext2D, s: number, colour: string): void {
  ctx.fillStyle = colour;
  poly(
    ctx,
    [0.18, -0.505, -0.21, 0.05, -0.018, 0.05, -0.175, 0.505, 0.253, -0.112, 0.035, -0.112].map(
      (v) => v * s,
    ),
  );
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(0.5, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(-0.4 * s, -0.315 * s);
  ctx.lineTo(0.03 * s, -0.315 * s);
  ctx.moveTo(-0.02 * s, 0.32 * s);
  ctx.lineTo(0.38 * s, 0.32 * s);
  ctx.stroke();
}

/** How much flatter the back's seal is than it is wide, off the signed picture. */
const SEAL = 0.945;

export function paintSignedBack(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  stock(ctx, w, h);
  const m = w * 0.037;
  const line = "#A6CFC9";
  const ink = "#112E49";
  const cy = h / 2 - w * 0.001;
  const field = ctx.createLinearGradient(0, 0, w, h);
  field.addColorStop(0, "#14344F");
  field.addColorStop(1, "#0F2A43");
  ctx.save();
  roundRect(ctx, m, m, w - 2 * m, h - 2 * m - w * 0.004, w * 0.045);
  ctx.fillStyle = field;
  ctx.fill();
  ctx.clip();
  // The panel's own rim, a shade greener.
  ctx.strokeStyle = "rgba(38,84,102,0.7)";
  ctx.lineWidth = w * 0.026;
  ctx.stroke();
  // A diamond lattice, a small chevron inside every diamond.
  const step = w * 0.0917;
  const rise = w * 0.1225;
  ctx.save();
  roundRect(ctx, w * 0.058, w * 0.058, w * 0.884, h - w * 0.116, w * 0.032);
  ctx.clip();
  ctx.translate(w / 2, cy);
  const cols = Math.ceil(w / step / 2) + 1;
  const rows = Math.ceil(h / rise / 2) + 1;
  const reach = rows * 2 + cols;
  ctx.beginPath();
  for (let d = -reach; d <= reach; d++) {
    const x = (d + 0.5) * step;
    const run = rows * step;
    ctx.moveTo(x - run, -rows * rise);
    ctx.lineTo(x + run, rows * rise);
    ctx.moveTo(x + run, -rows * rise);
    ctx.lineTo(x - run, rows * rise);
  }
  ctx.strokeStyle = "rgba(116,172,182,0.84)";
  ctx.lineWidth = Math.max(0.35, w / 165);
  ctx.stroke();
  ctx.beginPath();
  for (let r = -rows * 2; r <= rows * 2; r++) {
    for (let c = -cols; c <= cols; c++) {
      const x = (c + (r & 1 ? 0.5 : 0)) * step;
      const y = (r * rise) / 2;
      ctx.moveTo(x - step * 0.23, y + rise * 0.06);
      ctx.lineTo(x, y - rise * 0.17);
      ctx.lineTo(x + step * 0.23, y + rise * 0.06);
    }
  }
  ctx.strokeStyle = "rgba(116,172,182,0.68)";
  ctx.lineWidth = Math.max(0.3, w / 190);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = line;
  ctx.lineWidth = Math.max(0.5, w / 118);
  for (const inset of [0.058, 0.085]) {
    roundRect(ctx, w * inset, w * inset, w * (1 - 2 * inset), h - w * 2 * inset, w * 0.032);
    ctx.stroke();
  }
  // The seal: two chevrons over and under it on clear ground, a ticked ring and the bolt.
  ctx.translate(w / 2, cy);
  ctx.fillStyle = ink;
  for (const s of [-1, 1]) {
    poly(ctx, [0, s * w * 0.506, w * 0.255, s * w * 0.25, -w * 0.255, s * w * 0.25]);
    ctx.fill();
  }
  ctx.save();
  ctx.scale(1, SEAL);
  dot(ctx, 0, 0, w * 0.324);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = Math.max(0.5, w / 118);
  for (const [apex, half] of [
    [0.475, 0.212],
    [0.421, 0.147],
  ] as const) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-w * half, s * w * (apex - half));
      ctx.lineTo(0, s * w * apex);
      ctx.lineTo(w * half, s * w * (apex - half));
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.scale(1, SEAL);
  dot(ctx, 0, 0, w * 0.315);
  ctx.stroke();
  dot(ctx, 0, 0, w * 0.242);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    ctx.moveTo(Math.cos(a) * w * 0.262, Math.sin(a) * w * 0.262);
    ctx.lineTo(Math.cos(a) * w * 0.296, Math.sin(a) * w * 0.296);
  }
  ctx.stroke();
  ctx.restore();
  for (const s of [-1, 1]) {
    dot(ctx, 0, s * w * 0.35, w * 0.0185);
    ctx.fillStyle = "#C6E8DF";
    ctx.fill();
  }
  signedBolt(ctx, w * 0.31, "#FFF3D6");
}

/* ================================ One card on the table ================================ */

export interface SignedCardLook extends RealCardLook {
  /** The corner rank's height as a share of the width. */
  index?: number;
  /** The loss's mint light on what was achieved, 0–1. */
  mint?: number;
  /** Covered (Summit): the khaki shade, 0–1. */
  shade?: number;
  /** Turned on the table, radians about its middle. */
  turn?: number;
  /** The lit edge's width in units (else a share of the card's). */
  rim?: number;
  /** The dimming falls blue, not green. */
  cold?: boolean;
  /** The light of the card over it, falling on its right side: "gold" or "mint", 0–1. */
  spill?: readonly ["gold" | "mint", number];
  /** One of a fan: no shadow of its own, or thirty would add up to a black edge. */
  flat?: boolean;
}

function lightCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  a: number,
  rgb: string,
  wash: string | null,
  rim?: number,
): void {
  const r = w * CARD_R;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  if (wash) {
    // Multiplied, so the ink stays as dark as it was.
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha *= a;
    ctx.fillStyle = `rgb(${wash})`;
    ctx.fill();
    ctx.globalAlpha /= a;
    ctx.globalCompositeOperation = "source-over";
  }
  // One line on the card's edge; its light falls both ways, on to the cloth and in over the card's rim.
  const lw = rim ?? Math.max(1.6, w * 0.037);
  ctx.shadowColor = `rgba(${rgb},${0.8 * a})`;
  ctx.shadowBlur = 8 * scaleOf(ctx);
  ctx.strokeStyle = `rgba(${rgb},${a})`;
  ctx.lineWidth = lw;
  roundRect(ctx, x + lw / 2 - 0.4, y + lw / 2 - 0.4, w - lw + 0.8, h - lw + 0.8, r);
  ctx.stroke();
  ctx.restore();
}

/** Draws one signed card at (x, y), w × h units (card −1 or `down` draws the back; a worn card back draws its own). */
export function drawSignedCard(
  ctx: CanvasRenderingContext2D,
  card: number,
  x: number,
  y: number,
  w: number,
  h: number,
  look: SignedCardLook = {},
): void {
  const down = look.down || card < 0;
  const fw = look.flipW ?? 1;
  const lift = look.lift ?? 0;
  const turn = look.turn ?? 0;
  ctx.save();
  if (turn || fw < 1) {
    ctx.translate(x + w / 2, y + h / 2);
    if (turn) ctx.rotate(turn);
    if (fw < 1) ctx.scale(Math.max(0.02, fw), 1);
    ctx.translate(-x - w / 2, -y - h / 2);
  }
  const skin = down ? cardBackOf(cardsLookNow()) : null;
  const index = look.index ?? 0.18;
  if (lift > 0)
    signedCached(ctx, "lift", x, y + 5 * lift, w, h, 16, (c) => {
      c.shadowColor = "rgba(0,0,0,0.5)";
      c.shadowBlur = 9 * scaleOf(c);
      c.fillStyle = "rgba(0,0,0,0.55)";
      roundRect(c, 2, 2, w - 4, h - 4, w * CARD_R);
      c.fill();
    });
  const key = down
    ? (skin ? `skin-${skin}` : "back") + (look.flat ? "-flat" : "")
    : `f${card}-${index}${fontReady ? "" : "s"}${look.flat ? "-flat" : ""}`;
  signedCached(ctx, key, x, y, w, h, PAD, (c) => {
    c.save();
    // Lit from the top left: the shadow falls right and down, dark where the card meets the cloth.
    c.shadowColor = "rgba(0,8,6,0.84)";
    c.shadowBlur = 5 * scaleOf(c);
    c.shadowOffsetX = 1.3 * scaleOf(c);
    c.shadowOffsetY = 1.8 * scaleOf(c);
    roundRect(c, 0.5, 0.5, w - 1, h - 1, w * CARD_R);
    c.fillStyle = "#000";
    if (!look.flat) c.fill();
    c.restore();
    if (skin) paintSkinBack(c, skin, w, h);
    else if (down) paintSignedBack(c, w, h);
    else paintSignedFace(c, card, w, h, index);
  });
  // Light travels across a turning face with the existing flip. No extra clock or cached frames.
  if (fw < 1 && fw > 0) {
    ctx.save();
    const centre = x + w * fw;
    const light = ctx.createLinearGradient(centre - w * 0.42, y, centre + w * 0.42, y + h * 0.15);
    light.addColorStop(0, "transparent");
    light.addColorStop(0.5, "white");
    light.addColorStop(1, "transparent");
    ctx.globalAlpha *= (1 - fw) * 0.46;
    ctx.fillStyle = light;
    roundRect(ctx, x, y, w, h - LIP, w * CARD_R);
    ctx.fill();
    ctx.restore();
  }
  if (look.shade && arcadeReducedEffects()) {
    // Covered cards stay visibly shaded without two full-card gradient passes each.
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha *= look.shade;
    roundRect(ctx, x, y, w, h, w * CARD_R);
    ctx.fillStyle = "rgb(144,146,120)"; // design-lint-ignore: game art (the shaded card)
    ctx.fill();
    ctx.restore();
  } else if (look.shade) {
    // Multiplied, so the ink and the courts' colours stay readable under the khaki.
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha *= look.shade;
    roundRect(ctx, x, y, w, h, w * CARD_R);
    // Two falls of light: a slow one down the card, darkest at its foot, and one off to its right.
    const down = ctx.createLinearGradient(0, y, 0, y + h);
    down.addColorStop(0, "rgb(190,190,164)");
    down.addColorStop(0.27, "rgb(180,179,152)");
    down.addColorStop(0.55, "rgb(162,160,132)");
    down.addColorStop(0.82, "rgb(101,106,85)");
    down.addColorStop(1, "rgb(54,65,50)");
    ctx.fillStyle = down;
    ctx.fill();
    const side = ctx.createLinearGradient(x, 0, x + w, 0);
    side.addColorStop(0, "rgb(255,255,255)");
    side.addColorStop(0.26, "rgb(249,250,250)");
    side.addColorStop(0.49, "rgb(224,223,218)");
    side.addColorStop(0.74, "rgb(184,184,176)");
    side.addColorStop(1, "rgb(118,126,120)");
    ctx.fillStyle = side;
    ctx.fill();
    ctx.restore();
  }
  if (look.dim) {
    ctx.fillStyle = `rgba(${look.cold ? "4,21,34" : "3,22,17"},${Math.min(0.75, look.dim)})`;
    roundRect(ctx, x, y, w, h, w * CARD_R);
    ctx.fill();
  }
  if (look.spill && look.spill[1] > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha *= Math.min(1, look.spill[1]);
    const side = ctx.createLinearGradient(x + w * 0.2, 0, x + w * 0.78, 0);
    side.addColorStop(0, "#FFFFFF");
    side.addColorStop(1, look.spill[0] === "gold" ? "#FBE8C6" : "#D9EFDF");
    ctx.fillStyle = side;
    roundRect(ctx, x, y, w, h, w * CARD_R);
    ctx.fill();
    ctx.restore();
  }
  if (look.glow && look.glow > 0)
    lightCard(
      ctx,
      x,
      y,
      w,
      h,
      Math.min(1, look.glow),
      look.rim ? "248,201,92" : "255,207,104",
      null,
      look.rim,
    );
  if (look.mint && look.mint > 0)
    lightCard(
      ctx,
      x,
      y,
      w,
      h,
      Math.min(1, look.mint),
      look.rim ? "118,228,186" : "140,240,192",
      look.rim ? null : "236,253,243",
      look.rim,
    );
  ctx.restore();
}

/* ================================ The table ================================ */

/** The baize's light, measured off the signed pictures: [how far out, colour] from the glow a little over the middle. */
const BAIZE: readonly (readonly [number, string])[] = [
  [0, "#26664A"],
  [0.16, "#226143"],
  [0.31, "#1D533A"],
  [0.48, "#133F2E"],
  [0.63, "#0C2F24"],
  [0.78, "#08241D"],
  [1, "#051814"],
];

/** The cloth's grain, a unit a texel: a fine twill (a thread every three units, up to the right) under soft fixed noise (a hash of each texel's place, the same on every phone). */
const GRAIN = 192;
let grain: Surface | null = null;
function grainTile(): Surface {
  if (grain) return grain;
  const n = GRAIN;
  grain = signedSurface(n, n);
  const c = grain.getContext("2d") as CanvasRenderingContext2D | null;
  if (!c || typeof c.createImageData !== "function") return grain;
  const img = c.createImageData(n, n);
  let seed = 0x2f6b;
  const next = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return ((seed >> 16) & 255) / 255;
  };
  for (let i = 0; i < n * n; i++) {
    const thread = ((i % n) + Math.floor(i / n)) % 3 === 0 ? -1 : 0.5;
    const v = (next() + next() + next() - 1.5) * 0.8 + thread * 0.26;
    const light = v > 0;
    img.data[i * 4] = light ? 150 : 0;
    img.data[i * 4 + 1] = light ? 230 : 8;
    img.data[i * 4 + 2] = light ? 180 : 5;
    img.data[i * 4 + 3] = Math.round(Math.min(1, Math.abs(v)) * (light ? 9 : 26));
  }
  c.putImageData(img, 0, 0);
  return grain;
}

/** The signed green baize over (0, 0) – (w, h): full bleed, brightest a little above the middle. A felt skin draws itself. */
export function drawBaize(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  if (feltOf(cardsLookNow())) {
    drawFelt(ctx, w, h);
    return;
  }
  const scale = scaleOf(ctx);
  signedCached(ctx, "baize", 0, 0, w, h, 0, (c) => {
    c.save();
    // The light is an ellipse a little taller than the table's own shape.
    const cy = h * 0.47;
    const ry = Math.hypot(w / 2, (h - cy) / 1.78) * 1.0;
    c.translate(w / 2, cy);
    c.scale(1, 1.78 * (h / SIGNED_H) * (SIGNED_W / w));
    const g = c.createRadialGradient(0, 0, 0, 0, 0, ry);
    for (const [at, colour] of BAIZE) g.addColorStop(at, colour);
    c.fillStyle = g;
    c.fillRect(-w, -h * 2, w * 2, h * 4);
    c.restore();
    const top = c.createLinearGradient(0, 0, 0, 22);
    top.addColorStop(0, "rgba(2,8,8,0.62)");
    top.addColorStop(1, "rgba(2,8,8,0)");
    c.fillStyle = top;
    c.fillRect(0, 0, w, 22);
    const weave = c.createPattern(grainTile() as CanvasImageSource, "repeat");
    if (weave) {
      c.save();
      // A whole number of pixels a thread, so the twill never beats against the screen.
      const px = Math.max(1, Math.round(scale));
      c.setTransform(px, 0, 0, px, 0, 0);
      c.fillStyle = weave;
      c.fillRect(0, 0, Math.ceil((w * scale) / px), Math.ceil((h * scale) / px));
      c.restore();
    }
  });
}

/** An empty place on the table: a dark well with a fine light edge, its suit faint inside; lit gold while it can take a card (`fine`: a thin gold line). */
export function signedSlot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { suit?: number; lit?: number; warn?: boolean; fine?: boolean; foot?: number } = {},
): void {
  const r = Math.max(4, w * 0.08);
  const lit = opts.lit ?? 0;
  const tone = opts.warn ? "255,124,104" : "255,207,104";
  ctx.save();
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
  // Sunk into the cloth: darkest under its top edge, where the light can't reach.
  const well = ctx.createLinearGradient(0, y, 0, y + h);
  well.addColorStop(0, "rgba(0,14,11,0.6)");
  well.addColorStop(1, `rgba(2,24,18,${opts.foot ?? 0.34})`);
  ctx.fillStyle = well;
  ctx.fill();
  ctx.strokeStyle = "rgba(140,190,165,0.36)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (lit > 0 && opts.fine) {
    ctx.shadowColor = `rgba(${tone},${0.5 * lit})`;
    ctx.shadowBlur = 5 * scaleOf(ctx);
    ctx.strokeStyle = `rgba(${tone},${lit})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (lit > 0) {
    roundRect(ctx, x + 1.2, y + 1.2, w - 2.4, h - 2.4, r);
    ctx.shadowColor = `rgba(${tone},${0.9 * lit})`;
    ctx.shadowBlur = 9 * scaleOf(ctx);
    ctx.strokeStyle = `rgba(${tone},${lit})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (opts.suit !== undefined && opts.suit >= 0)
    pip(ctx, opts.suit, x + w / 2, y + h / 2, w * 0.45, false, "rgba(118,160,138,0.55)");
  ctx.restore();
}

/** Light behind a pile or a row of cards, drawn before them: gold for a win, mint for what a lost run achieved. */
export function signedHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  a: number,
  mint = false,
): void {
  if (a <= 0) return;
  const rgb = mint ? "140,240,192" : "255,207,104";
  ctx.save();
  ctx.shadowColor = `rgba(${rgb},${0.9 * a})`;
  ctx.shadowBlur = 26 * scaleOf(ctx);
  ctx.fillStyle = `rgba(${rgb},${0.85 * a})`;
  roundRect(ctx, x - 1.5, y - 1.5, w + 3, h + 3, 6);
  ctx.fill();
  ctx.shadowBlur = 9 * scaleOf(ctx);
  ctx.fill();
  ctx.restore();
}

/* ================================ Buttons and counts ================================ */

export interface SignedBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A brown wooden button with a bronze edge; one or two lines; `live` false rests it, `held` presses it in. */
export function signedButton(
  ctx: CanvasRenderingContext2D,
  b: SignedBox,
  label: string | readonly string[],
  opts: { live?: boolean; held?: boolean; size?: number; glow?: number } = {},
): void {
  const live = opts.live ?? true;
  const held = Boolean(opts.held) && live;
  const y = b.y + (held ? 1.5 : 0);
  ctx.save();
  if (!live) ctx.globalAlpha *= 0.45;
  const r = 7;
  if (!held) {
    roundRect(ctx, b.x + 1, b.y + 3, b.w - 2, b.h, r);
    ctx.fillStyle = "rgba(0,10,7,0.45)";
    ctx.fill();
  }
  roundRect(ctx, b.x, y, b.w, b.h, r);
  if (opts.glow) {
    ctx.save();
    ctx.shadowColor = `rgba(255,207,104,${opts.glow})`;
    ctx.shadowBlur = 14 * scaleOf(ctx);
    ctx.fillStyle = "#5C3420";
    ctx.fill();
    ctx.restore();
  }
  const wood = ctx.createLinearGradient(0, y, 0, y + b.h);
  wood.addColorStop(0, held ? "#5A3219" : "#7D4827");
  wood.addColorStop(0.45, held ? "#4A2814" : "#5C3420");
  wood.addColorStop(1, held ? "#3C2012" : "#361C11");
  ctx.fillStyle = wood;
  ctx.fill();
  roundRect(ctx, b.x + 0.6, y + 0.6, b.w - 1.2, b.h - 1.2, r);
  const edge = ctx.createLinearGradient(0, y, 0, y + b.h);
  edge.addColorStop(0, held || opts.glow ? "#FFCF68" : "#A8703F");
  edge.addColorStop(1, held ? "#D99B2B" : "#7A4B29");
  ctx.strokeStyle = edge;
  ctx.lineWidth = held ? 1.8 : 1.2;
  ctx.stroke();
  const lines = typeof label === "string" ? [label] : label;
  let size = opts.size ?? 16;
  for (; size > 10; size -= 0.5) {
    ctx.font = `700 ${size}px ${CARD_FONT}`;
    if (lines.every((l) => ctx.measureText(l).width <= b.w - 12)) break;
  }
  ctx.fillStyle = "#FFFAF0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) =>
    ctx.fillText(l, b.x + b.w / 2, y + b.h / 2 + (i - (lines.length - 1) / 2) * size * 1.06 + 1.3),
  );
  ctx.restore();
}

/** A count: bold white straight on the baize, never on a box (Joe, December 2026). Shrinks to `maxW`, never cut. */
export function signedCount(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size = 17,
  maxW = 200,
  align: CanvasTextAlign = "center",
): void {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  let s = size;
  for (; s > 10; s -= 0.5) {
    ctx.font = `800 ${s}px ${CARD_FONT}`;
    if (ctx.measureText(text).width <= maxW) break;
  }
  ctx.shadowColor = "rgba(0,14,9,0.75)";
  ctx.shadowBlur = 3 * scaleOf(ctx);
  ctx.shadowOffsetY = 1 * scaleOf(ctx);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

/** Reset's question over the resting table: the same words, boxes and answers as cardButtons' (confirmBoxes), in the signed wood. */
export function signedConfirm(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  boxes: { panel: SignedBox; cancel: SignedBox; ok: SignedBox },
  line: string,
  held: "ok" | "cancel" | null,
): void {
  ctx.save();
  ctx.fillStyle = "rgba(1,14,10,0.62)";
  ctx.fillRect(0, 0, w, h);
  const p = boxes.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fillStyle = "#08261E";
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,207,104,0.7)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = "#FFF6E2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 19px ${CARD_FONT}`;
  ctx.fillText("Reset to the deal?", p.x + p.w / 2, p.y + 30);
  ctx.fillStyle = "rgba(255,246,226,0.78)";
  let s = 13;
  for (; s > 10; s -= 0.5) {
    ctx.font = `600 ${s}px ${CARD_FONT}`;
    if (ctx.measureText(line).width <= p.w - 24) break;
  }
  ctx.fillText(line, p.x + p.w / 2, p.y + 56);
  ctx.restore();
  signedButton(ctx, boxes.cancel, "Cancel", { held: held === "cancel" });
  signedButton(ctx, boxes.ok, "Reset", { held: held === "ok" });
}

/* ================================ The round's end ================================ */

/** A signed finish as a renderer draws it: what happened and the ms it has run (the whole length when it stands still). */
export interface SignedEnd {
  win: boolean;
  ms: number;
}

/**
 * The finish to draw, or null while the round is played. The shared sequence's moment (src/lib/roundEnd/moment.ts) says
 * when; until it runs one, the stage's own end hold does, on the clock the old plaque used. Reads the ended state only.
 */
export function signedEnd(
  ctx: CanvasRenderingContext2D,
  type: string,
  ended: boolean,
  win: boolean,
  lengths: { win: number; loss: number },
  tick: number,
): SignedEnd | null {
  const end = roundEndNow(type);
  if (end) {
    const won = end.outcome.result === "win";
    const k = end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
    return { win: won, ms: k * (won ? lengths.win : lengths.loss) };
  }
  if (!ended) return null;
  const length = win ? lengths.win : lengths.loss;
  return {
    win,
    ms: reducedMotion() ? length : Math.min(length, Math.max(0, finishPlaqueAge(ctx, tick, type))),
  };
}

/** Eased 0–1 of a finish's beat that starts at `from` ms and takes `ms`. */
export function beat(now: number, from: number, ms: number): number {
  const k = Math.max(0, Math.min(1, (now - from) / ms));
  return 1 - (1 - k) ** 3;
}

/** A four-pointed star with thin arms and its own light (the finishes' glints). */
export function signedStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  a: number,
): void {
  if (a <= 0 || r <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(255,252,232,${a})`;
  ctx.shadowColor = `rgba(255,236,170,${a})`;
  ctx.shadowBlur = 7 * scaleOf(ctx);
  ctx.beginPath();
  ctx.moveTo(r, 0);
  for (let i = 1; i <= 4; i++) {
    const th = (i * Math.PI) / 2;
    const mid = th - Math.PI / 4;
    ctx.quadraticCurveTo(
      Math.cos(mid) * r * 0.12,
      Math.sin(mid) * r * 0.12,
      Math.cos(th) * r,
      Math.sin(th) * r,
    );
  }
  ctx.fill();
  ctx.restore();
}

/**
 * Mahjong Solitaire as Joe signed it (24 Dec 2026, the looks batch; display only, the sim is mahjong.ts): the tall stack
 * on the shared baize, ivory tiles on jade, the open ones bright and the blocked ones in shade, a gold cap on each
 * keystone and a gold bar for the bridge it lifts, Undo and Reset at the foot. mahjongRev 6 and 7: every older stamp keeps
 * mahjong.renderer.ts's table.
 *
 * mahjongRev 7 (26 Dec 2026) draws its smaller stack with bigger tiles, shows every keystone's cap as far as the tile
 * shows, and answers a tap under a bridge with what that bridge needs (`path`).
 *
 * No words and no figures on the table. What the old line of figures said shows on the tiles: a held partner lights what
 * the pair frees, and the marks on a keystone and its bridge match (a diamond; with more bridges a dot, a square, a cross).
 */
import type { CanvasSize } from "../engine";
import { TICKS_PER_SECOND } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { reducedMotion } from "../art.renderer";
import { deviceLayer } from "../cache.renderer";
import { noteHud } from "../hudPlacement";
import {
  mahjongBridgeDown,
  mahjongBridgesLeft,
  mahjongCleared,
  mahjongFree,
  mahjongLayoutFor,
  MAHJONG_BUTTON_HINT,
  MAHJONG_BUTTON_RESET,
  MAHJONG_BUTTON_UNDO,
  MAHJONG_LV_EASY,
  MAHJONG_REV_TWO,
  type MahjongLayout,
  type MahjongState,
} from "../mahjong";
import {
  mahjongHintShown,
  mahjongMovesShown,
  mahjongPreview,
  mahjongShowsFinish,
  mahjongStroke,
  noticeMahjong,
  type MahjongPath,
  type MahjongView,
} from "../mahjong.renderer";
import { confirmBoxes } from "./cardButtons.renderer";
import { roundRect } from "./cards.renderer";
import { drawSparks, easeInOut, shakeX } from "./cardsFx.renderer";
import {
  beat,
  drawBaize,
  signedButton,
  signedCached,
  signedConfirm,
  signedEnd,
  signedStar,
  signedView,
  SIGNED_BG,
  SIGNED_W,
  TAP_FOOT,
  type SignedBox,
  type SignedEnd,
} from "./signedDeck.renderer";

/** The finishes' lengths, ms (src/puzzles/mahjong.tsx registers them). */
export const MAHJONG_FINISH_MS = { win: 3000, loss: 3000 } as const;

/* ================================ The table ================================ */

const LEFT = 8;
const TOP = 12.6;
/** A tile's width and half its pitch across, for six columns and for mahjongRev 7's five; the tallest a half row gets. */
const SIX = { tileW: 57.5, halfX: 31, halfY: 46 } as const;
const FIVE = { tileW: 69.6, halfX: 37.2, halfY: 53 } as const;
const BTN_H = 44;
/** A tile's jade underside below its face, and the space a row of tiles takes past its last top edge. */
const BODY = 6.2;

export interface MahjongTable {
  h: number;
  u: number;
  /** Half a tile's pitch down, the face's height, and how far each layer stands up. */
  halfY: number;
  tileH: number;
  liftY: number;
  /** Half a tile's pitch across, a tile's width and the stack's top edge. */
  halfX: number;
  tileW: number;
  top: number;
}

/** The stack fills the table between the header and the buttons; the tiles get shorter on a shorter phone, never their faces. */
export function mahjongSignedTable(h: number, u: number, lay?: MahjongLayout): MahjongTable {
  const room = h - (TAP_FOOT + BTN_H + 18) * u - TOP;
  const own = lay?.cols === 5 ? FIVE : SIX;
  // The last row starts two half rows a row down; its tile is 1.744 half rows tall.
  const span = lay?.rows ? 2 * (lay.rows - 1) + 1.744 : 15.744;
  // mahjongRev 7 has tiles standing on its back row, which is that much lower; its stack stands in the middle of the cloth.
  const halfY = Math.min(own.halfY, lay?.rows ? (room - 9) / (span + 0.04) : (room - 6) / span);
  const top = lay?.rows ? TOP + 3 + 0.04 * halfY + Math.max(0, (room - 9 - (span + 0.04) * halfY) / 2) : TOP;
  return { h, u, halfY, tileH: halfY * 1.744, liftY: 3 + 0.04 * halfY, halfX: own.halfX, tileW: own.tileW, top };
}

/** A place's face on the table. */
export function mahjongSignedRect(slot: number, lay: MahjongLayout, t: MahjongTable): SignedBox {
  const s = lay.slots[slot]!;
  return {
    x: LEFT + s.x2 * t.halfX - s.z * 1.5,
    y: t.top + s.y2 * t.halfY - s.z * t.liftY,
    w: t.tileW,
    h: t.tileH,
  };
}

const ORDERS = new WeakMap<readonly unknown[], readonly number[]>();
/** Every place from the bottom layer up, each layer back row first. */
function orderOf(lay: MahjongLayout): readonly number[] {
  let o = ORDERS.get(lay.slots);
  if (!o) {
    o = lay.slots
      .map((_, i) => i)
      .sort((a, b) => {
        const p = lay.slots[a]!;
        const q = lay.slots[b]!;
        return p.z - q.z || p.y2 - q.y2 || p.x2 - q.x2;
      });
    ORDERS.set(lay.slots, o);
  }
  return o;
}

/** The tile seen on top at a point (its jade side counts), −1 for none. */
export function mahjongSignedHit(s: MahjongState, x: number, y: number, t: MahjongTable): number {
  const lay = mahjongLayoutFor(s);
  const order = orderOf(lay);
  for (let i = order.length - 1; i >= 0; i--) {
    const slot = order[i]!;
    if (s.face[slot]! < 0) continue;
    const r = mahjongSignedRect(slot, lay, t);
    if (x >= r.x && x < r.x + r.w + 2.5 && y >= r.y && y < r.y + r.h + BODY) return slot;
  }
  return -1;
}

/** Undo and Reset; Easy's Hint stands between them. */
export function mahjongSignedButtons(
  s: Pick<MahjongState, "lv">,
  h: number,
  u: number,
): { button: number; box: SignedBox; label: string }[] {
  const y = h - (TAP_FOOT + BTN_H) * u;
  const box = (x: number, w = 112): SignedBox => ({ x, y, w, h: BTN_H * u });
  if (s.lv === MAHJONG_LV_EASY)
    return [
      { button: MAHJONG_BUTTON_UNDO, box: box(15), label: "Undo" },
      { button: MAHJONG_BUTTON_HINT, box: box(139), label: "Hint" },
      { button: MAHJONG_BUTTON_RESET, box: box(263), label: "Reset" },
    ];
  return [
    { button: MAHJONG_BUTTON_UNDO, box: box(43), label: "Undo" },
    { button: MAHJONG_BUTTON_RESET, box: box(235), label: "Reset" },
  ];
}

/** The button under a point, −1 for none. */
export function mahjongSignedButtonHit(
  s: Pick<MahjongState, "lv">,
  x: number,
  y: number,
  t: MahjongTable,
): number {
  for (const b of mahjongSignedButtons(s, t.h, t.u))
    if (
      x >= b.box.x - 5 &&
      x <= b.box.x + b.box.w + 5 &&
      y >= b.box.y - 6 &&
      y <= b.box.y + b.box.h + TAP_FOOT
    )
      return b.button;
  return -1;
}

/* ================================ Tiles ================================ */

const RED = "#C3242B";
const GREEN = "#0E7443";
const BLUE = "#1B4D9E";
const INK = "#121C2C";
const RINGS = [BLUE, GREEN, RED] as const;

/** Where each count's dots and sticks sit, as shares of the face. */
const SPOTS: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [[0.5, 0.5]],
  [
    [0.5, 0.29],
    [0.5, 0.71],
  ],
  [
    [0.29, 0.26],
    [0.48, 0.5],
    [0.67, 0.74],
  ],
  [
    [0.32, 0.29],
    [0.68, 0.29],
    [0.32, 0.71],
    [0.68, 0.71],
  ],
  [
    [0.31, 0.255],
    [0.68, 0.255],
    [0.495, 0.5],
    [0.31, 0.745],
    [0.68, 0.745],
  ],
  [
    [0.32, 0.23],
    [0.68, 0.23],
    [0.32, 0.5],
    [0.68, 0.5],
    [0.32, 0.77],
    [0.68, 0.77],
  ],
  [
    [0.27, 0.14],
    [0.5, 0.24],
    [0.73, 0.34],
    [0.34, 0.575],
    [0.67, 0.575],
    [0.34, 0.81],
    [0.67, 0.81],
  ],
  [
    [0.34, 0.19],
    [0.66, 0.19],
    [0.34, 0.395],
    [0.66, 0.395],
    [0.34, 0.605],
    [0.66, 0.605],
    [0.34, 0.81],
    [0.66, 0.81],
  ],
  [
    [0.25, 0.22],
    [0.5, 0.22],
    [0.75, 0.22],
    [0.25, 0.5],
    [0.5, 0.5],
    [0.75, 0.5],
    [0.25, 0.78],
    [0.5, 0.78],
    [0.75, 0.78],
  ],
];

function disc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colour: string,
): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ring(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colour: string,
): void {
  disc(ctx, x, y, r, colour);
  disc(ctx, x, y, r * 0.72, "#FFFDF4");
  disc(ctx, x, y, r * 0.45, colour);
}

function stick(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
): void {
  ctx.fillStyle = colour;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, w / 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(x - w * 0.09, y - h * 0.42, w * 0.18, h * 0.84);
  ctx.fillStyle = "rgba(255,253,244,0.9)";
  ctx.fillRect(x - w / 2, y - 0.6, w, 1.2);
}

/** A face on a 58 × 77 tile, drawn at that shape whatever the tile's own is (Joe: never squashed). */
function paintFace(ctx: CanvasRenderingContext2D, face: number): void {
  const w = 58;
  const h = 77;
  if (face < 18) {
    const n = (face % 9) + 1;
    const spots = SPOTS[n]!;
    if (face === 0) {
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(29, 38.5, 20, 0, Math.PI * 2);
      ctx.stroke();
      disc(ctx, 29, 38.5, 16.6, RED);
      for (let i = 0; i < 12; i++)
        disc(
          ctx,
          29 + Math.cos((i * Math.PI) / 6) * 14,
          38.5 + Math.sin((i * Math.PI) / 6) * 14,
          0.8,
          "#FFF3E0",
        );
      disc(ctx, 29, 38.5, 11, "#FFFDF4");
      disc(ctx, 29, 38.5, 6.8, RED);
      return;
    }
    if (face === 9) {
      // The one of bamboo: a shoot with a red leaf.
      stick(ctx, 29, 45, 11.4, 37, GREEN);
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.moveTo(30.5, 26);
      ctx.quadraticCurveTo(28.5, 13, 15.5, 13);
      ctx.quadraticCurveTo(16.5, 24, 30.5, 26);
      ctx.fill();
      return;
    }
    const r = n <= 2 ? 8.6 : n <= 4 ? 8 : n <= 6 ? 7 : 6;
    const tall =
      n === 3
        ? 25
        : n === 2
          ? 20
          : n === 4
            ? 21
            : n === 5
              ? 19
              : n <= 6
                ? 16.5
                : n === 9
                  ? 15.5
                  : 14.4;
    spots.forEach(([fx, fy], i) => {
      if (face < 9) {
        ring(ctx, fx * w, fy * h, r, RINGS[(i + n) % 3]!);
        return;
      }
      const red = (n === 5 && i === 2) || (n === 7 && i === 0) || (n === 9 && i % 3 === 1);
      stick(ctx, fx * w, fy * h, 8.2, tall, red ? RED : n === 8 && i % 2 ? BLUE : GREEN);
    });
    return;
  }
  if (face < 27) {
    mahjongStroke(ctx, String(face - 17), 10.4, 8, 37.2, 26, INK, 3.4);
    mahjongStroke(ctx, "wan", 10.4, 38.4, 37.2, 32.6, RED, 2.8);
  } else if (face < 31) {
    mahjongStroke(ctx, ["east", "south", "west", "north"][face - 27]!, 10.5, 14, 37, 50, INK, 3.4);
  } else if (face === 31) mahjongStroke(ctx, "chung", 11.5, 15, 35, 48, RED, 4.4);
  else if (face === 32) mahjongStroke(ctx, "fa", 9.5, 12.5, 39, 52, GREEN, 3.2);
  else {
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 2;
    roundRect(ctx, 8, 8, 42, 60, 3);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    roundRect(ctx, 11.6, 11.6, 34.8, 52.8, 2);
    ctx.stroke();
  }
}

/** The mark that ties a keystone to its bridge: the first is a diamond. */
function mark(
  ctx: CanvasRenderingContext2D,
  kind: number,
  x: number,
  y: number,
  r: number,
  colour = "#7A4F12",
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  if (kind === 1) ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  else if (kind === 2) ctx.rect(-r * 0.76, -r * 0.76, r * 1.52, r * 1.52);
  else if (kind === 3) {
    const a = r * 0.36;
    ctx.moveTo(-a, -r);
    for (const [px, py] of [
      [a, -r],
      [a, -a],
      [r, -a],
      [r, a],
      [a, a],
      [a, r],
      [-a, r],
      [-a, a],
      [-r, a],
      [-r, -a],
      [-a, -a],
    ] as const)
      ctx.lineTo(px, py);
    ctx.closePath();
  } else {
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
  }
  ctx.strokeStyle = "rgba(255,240,196,0.9)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

interface TileLook {
  /** 0 bright (open), 1 in shade: between them as a tile opens. */
  shade: number;
  /** The table's light comes from the left: a blocked tile on that side catches it, one on the other side is flat. */
  lit?: boolean;
  /** The marks on its gold cap. */
  caps?: readonly number[];
  gold?: number;
  glow?: number;
  back?: boolean;
  /** Three layers up or more: its shadow falls past its neighbours on to the tiles below. */
  high?: boolean;
}

function tileFace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  face: number,
  shade: 0 | 1 | 2,
  caps: readonly number[],
): void {
  // Shadow on whatever lies below, then the jade back, the ivory edge and the face.
  ctx.save();
  ctx.shadowColor = "rgba(0,14,9,0.85)";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = "#167250";
  roundRect(ctx, 2.4, BODY, w, h, 6);
  ctx.fill();
  ctx.restore();
  // The exposed jade rail catches the table light at its rounded corners.
  const rail = ctx.createLinearGradient(2.4, 0, w + 2.4, 0);
  rail.addColorStop(0, SIGNED_BG);
  rail.addColorStop(0.09, "seagreen");
  rail.addColorStop(0.23, "#207859");
  rail.addColorStop(0.85, SIGNED_BG);
  rail.addColorStop(0.94, "seagreen");
  rail.addColorStop(1, SIGNED_BG);
  ctx.fillStyle = rail;
  roundRect(ctx, 2.4, 4, w, h + BODY - 4, 6);
  ctx.fill();
  ctx.fillStyle = "#DDCBA0";
  roundRect(ctx, 1.4, 1.8, w, h + 1.8, 6);
  ctx.fill();
  const r = 5;
  const ivory = ctx.createLinearGradient(0, 0, w * 0.75, h);
  ivory.addColorStop(0, "#FFFEF9");
  ivory.addColorStop(0.48, "#FFF9EA");
  ivory.addColorStop(1, "#E9D9B7");
  ctx.fillStyle = ivory;
  roundRect(ctx, 0, 0, w, h, r);
  ctx.fill();
  const cap = caps.length ? Math.round(h * 0.205) : 0;
  const room = h - cap;
  // Under a cap the face gives up its margins first.
  const k = Math.min(w / 58, room / (cap ? 74 : 77));
  ctx.save();
  ctx.translate((w - 58 * k) / 2, cap + (room - 77 * k) / 2);
  ctx.scale(k, k);
  paintFace(ctx, face);
  ctx.restore();
  if (shade) {
    ctx.save();
    roundRect(ctx, 0, 0, w, h, r);
    ctx.clip();
    ctx.globalCompositeOperation = "multiply";
    const down = ctx.createLinearGradient(0, 0, 0, h);
    const top = shade === 1 ? "#CAD8CC" : "#C5D3C9";
    down.addColorStop(0, top);
    down.addColorStop(0.45, shade === 1 ? "#C7D2BC" : "#BEC9B4");
    down.addColorStop(0.7, shade === 1 ? "#B0BEA9" : "#AAB7A8");
    down.addColorStop(0.88, shade === 1 ? "#7E7E68" : "#76796A");
    down.addColorStop(1, shade === 1 ? "#464D42" : "#3A443D");
    ctx.fillStyle = down;
    ctx.fillRect(0, 0, w, h);
    const side = ctx.createLinearGradient(0, 0, w, 0);
    if (shade === 1) {
      side.addColorStop(0, "#FFFFFF");
      side.addColorStop(0.4, "#F0EDE4");
      side.addColorStop(0.72, "#C9C4B4");
      side.addColorStop(1, "#8A8A74");
    } else {
      side.addColorStop(0, "#ABA99C");
      side.addColorStop(0.12, "#DAD6CA");
      side.addColorStop(0.36, "#FFFFFF");
      side.addColorStop(0.64, "#FFFFFF");
      side.addColorStop(0.86, "#E0DCCE");
      side.addColorStop(1, "#D6D2C4");
    }
    ctx.fillStyle = side;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  // The lit rim along the foot and the right side.
  ctx.save();
  roundRect(ctx, 0.5, 0.5, w - 1, h - 1, r);
  const rim = ctx.createLinearGradient(0, 0, w * 0.6, h);
  rim.addColorStop(0, "rgba(255,255,255,0.25)");
  rim.addColorStop(1, shade ? "rgba(255,250,232,0.75)" : "rgba(255,255,255,0.95)");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  if (cap) {
    ctx.save();
    roundRect(ctx, 0, 0, w, h, r);
    ctx.clip();
    const gold = ctx.createLinearGradient(0, 0, w, cap);
    gold.addColorStop(0, "#E9BC5C");
    gold.addColorStop(0.35, "#F1CB70");
    gold.addColorStop(0.75, "#C08A2C");
    gold.addColorStop(1, "#D9A546");
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, w, cap);
    ctx.fillStyle = "rgba(255,244,205,0.75)";
    ctx.fillRect(0, 0, w, 1.4);
    ctx.fillStyle = "rgba(94,58,12,0.55)";
    ctx.fillRect(0, cap - 0.6, w, 0.9);
    if (shade) {
      ctx.fillStyle = "rgba(40,34,14,0.3)";
      ctx.fillRect(0, 0, w, cap);
    }
    ctx.restore();
    caps.forEach((c, i) =>
      mark(
        ctx,
        c,
        w / 2 + (i - (caps.length - 1) / 2) * 13,
        cap / 2 - 0.4,
        Math.min(4.2, cap * 0.27),
      ),
    );
  }
}

function tileBack(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  ctx.shadowColor = "rgba(0,14,9,0.8)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 1.5;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#0A3A2A";
  roundRect(ctx, 2.4, 3.4, w, h + BODY - 3.4, 6);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#D9C89E";
  roundRect(ctx, 1.4, 2, w, h + 1.4, 6);
  ctx.fill();
  const jade = ctx.createLinearGradient(0, 0, w * 0.6, h);
  jade.addColorStop(0, "#1F7D59");
  jade.addColorStop(0.5, "#136046");
  jade.addColorStop(1, "#0C4633");
  ctx.fillStyle = jade;
  roundRect(ctx, 0, 0, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(98,190,150,0.35)";
  ctx.lineWidth = 0.9;
  roundRect(ctx, 3, 3, w - 6, h - 6, 3.4);
  ctx.stroke();
  ctx.save();
  ctx.translate(w / 2, h / 2);
  const b = Math.min(31, h * 0.4);
  ctx.fillStyle = "rgba(140,184,166,0.72)";
  ctx.beginPath();
  for (const [px, py] of [
    [0.14, -0.5],
    [-0.32, 0.08],
    [-0.03, 0.06],
    [-0.12, 0.5],
    [0.32, -0.12],
    [0.04, -0.1],
  ] as const)
    ctx.lineTo(px * b, py * b);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** One tile at (x, y): painted once per look and size, then blitted. */
export function drawSignedTile(
  ctx: CanvasRenderingContext2D,
  face: number,
  x: number,
  y: number,
  w: number,
  h: number,
  look: TileLook,
): void {
  const pad = 12;
  if (look.glow) {
    ctx.save();
    ctx.shadowColor = `rgba(255,207,104,${0.95 * look.glow})`;
    ctx.shadowBlur = 24;
    ctx.fillStyle = `rgba(255,207,104,${0.8 * look.glow})`;
    roundRect(ctx, x - 1, y - 1, w + 3, h + 5, 7);
    ctx.fill();
    ctx.restore();
  }
  if (look.high)
    signedCached(ctx, "mjHigh", x, y, w, h, 30, (c) => {
      c.shadowColor = "rgba(0,12,8,0.9)";
      c.shadowBlur = 16 * (c.getTransform().a || 1);
      c.shadowOffsetY = 14 * (c.getTransform().a || 1);
      c.fillStyle = "#04140E";
      roundRect(c, 1, 2, w - 2, h - 2, 6);
      c.fill();
    });
  if (look.back) {
    signedCached(ctx, "mjBack", x, y, w, h, pad, (c) => tileBack(c, w, h));
    return;
  }
  const caps = look.caps ?? [];
  const put = (shade: 0 | 1 | 2) =>
    signedCached(ctx, `mj:${face}:${shade}:${caps.join("")}`, x, y, w, h, pad, (c) =>
      tileFace(c, w, h, face, shade, caps),
    );
  const dark = look.lit ? 1 : 2;
  if (look.shade >= 1) put(dark);
  else {
    if (look.shade > 0) put(dark);
    ctx.save();
    ctx.globalAlpha *= 1 - look.shade;
    put(0);
    ctx.restore();
  }
  if (look.gold) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, look.gold);
    ctx.strokeStyle = "#FFCB62";
    ctx.lineWidth = 2;
    roundRect(ctx, x + 0.4, y + 0.4, w, h + 0.6, 5.4);
    ctx.stroke();
    ctx.restore();
  }
}

/** A bridge's bar across the top of its tiles, its two clasps carrying its keystone's mark. */
function drawBar(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  kind: number,
  alpha = 1,
  light = 0,
): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.shadowColor = light ? `rgba(255,207,104,${light})` : "rgba(0,10,6,0.8)";
  ctx.shadowBlur = light ? 12 : 8;
  ctx.shadowOffsetY = light ? 0 : 3;
  const bar = ctx.createLinearGradient(0, y - 3.6, 0, y + 3.6);
  bar.addColorStop(0, "#8A5A1C");
  bar.addColorStop(0.25, "#FFEDB4");
  bar.addColorStop(0.55, "#D9A03C");
  bar.addColorStop(1, "#7A4B14");
  ctx.fillStyle = bar;
  roundRect(ctx, x0, y - 3.6, x1 - x0, 7.2, 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  for (const x of [x0, x1]) drawClasp(ctx, x, y, kind);
  ctx.restore();
}

/** A bridge's clasp, its keystones' mark on it. */
function drawClasp(ctx: CanvasRenderingContext2D, x: number, y: number, kind: number): void {
  const clasp = ctx.createLinearGradient(x - 6, y - 6, x + 6, y + 6);
  clasp.addColorStop(0, "#FFF8DC");
  clasp.addColorStop(0.5, "#F6DFA4");
  clasp.addColorStop(1, "#C08F3C");
  ctx.fillStyle = clasp;
  roundRect(ctx, x - 6, y - 6, 12, 12, 2);
  ctx.fill();
  ctx.strokeStyle = "#7A4B14";
  ctx.lineWidth = 0.9;
  ctx.stroke();
  mark(ctx, kind, x, y, 2.9, "#4A2E0A");
}

function barOf(
  s: MahjongState,
  b: number,
  lay: MahjongLayout,
  t: MahjongTable,
): { x0: number; x1: number; y: number } {
  const slots = s.bridges![b]!.slots;
  const from = mahjongSignedRect(slots[0]!, lay, t);
  const to = mahjongSignedRect(slots[slots.length - 1]!, lay, t);
  return { x0: from.x + 4, x1: to.x + to.w - 4, y: from.y - 1 };
}

/**
 * The bridges a place's pair lifts, as marks. On mahjongRev 6 a buried keystone keeps its secret until nothing lies on it;
 * on 7 its cap is there from the start, as far as the tile shows, so what each bridge needs can be read off the board.
 */
function capsOf(s: MahjongState, slot: number, lay: MahjongLayout): number[] {
  const key = s.keys!.findIndex((k) => k.includes(slot));
  if (key < 0 || (s.rev !== MAHJONG_REV_TWO && lay.coverers[slot]!.some((c) => s.face[c]! >= 0))) return [];
  return s.bridges!.flatMap((b, i) => (b.key === key ? [i] : []));
}

/* ================================ The game ================================ */

/** The table being drawn, for where the shared effects land. */
let table: MahjongTable = mahjongSignedTable(792, 1);

/** A small shine where a pair goes. No words and no points over the table. */
export const MAHJONG_SIGNED_FX: ArcadeFxSpec<MahjongState> = {
  game: "mahjong",
  world: "cards",
  width: SIGNED_W,
  height: 792,
  shake: false,
  events: [
    {
      kind: "pop",
      count: (s) => (mahjongCleared(s) ? 0 : s.pairs),
      at: (s) => {
        if (s.lastA < 0) return null;
        const lay = mahjongLayoutFor(s);
        const a = mahjongSignedRect(s.lastA, lay, table);
        const b = mahjongSignedRect(s.lastB, lay, table);
        return { x: (a.x + b.x + a.w) / 2, y: (a.y + b.y + a.h) / 2 };
      },
      label: () => null,
    },
  ],
};

export function drawMahjongSigned(
  ctx: CanvasRenderingContext2D,
  s: MahjongState,
  size: CanvasSize,
  view?: MahjongView,
): void {
  const { h, u } = signedView(size);
  table = mahjongSignedTable(h, u, mahjongLayoutFor(s));
  arcadeFx(ctx, MAHJONG_SIGNED_FX, s, () => draw(ctx, s, size, view), {
    width: size.width,
    height: (size.width * 792) / SIGNED_W,
  });
}

function draw(
  ctx: CanvasRenderingContext2D,
  s: MahjongState,
  size: CanvasSize,
  view?: MahjongView,
): void {
  const { k, h, u } = signedView(size);
  const t = table;
  const lay = mahjongLayoutFor(s);
  const at = (slot: number) => mahjongSignedRect(slot, lay, t);
  if (view) {
    view.table = t;
    noticeSigned(s, view, lay);
    noticeMahjong(s, view);
  }
  const won = mahjongCleared(s);
  // A still of a cleared board (the answer's picture, a replay's last frame) holds the finish's last frame, not a bare table.
  const end: SignedEnd | null = view
    ? signedEnd(ctx, "mahjong", won || mahjongShowsFinish(s), won, MAHJONG_FINISH_MS, s.tick)
    : won
      ? { win: true, ms: MAHJONG_FINISH_MS.win }
      : null;
  noteHud({ label: "PAIRS", value: `${s.pairs}/${s.face.length / 2}` });
  noteHud({ label: "FREE PAIRS", value: String(mahjongMovesShown(s.face, s.rev, lay)) });
  noteHud({ label: "BRIDGES", value: String(mahjongBridgesLeft(s)) });

  ctx.save();
  ctx.scale(k, k);
  const fx = view?.fx ?? null;
  const free = (slot: number) => mahjongFree(s.face, slot, lay);
  const wrong = fx?.at<number[]>("wrong") ?? null;
  const opened = fx?.at<number[]>("opened") ?? null;
  const back = fx?.at<number[]>("back") ?? null;
  const freed = mahjongPreview(s, view);
  const hint = mahjongHintShown(s, view);
  const pulse = reducedMotion()
    ? 0.8
    : 0.72 + 0.28 * Math.sin((s.tick / TICKS_PER_SECOND) * Math.PI * 2.2);
  /** A tile at rest on the cached board; a moving one is drawn in its own place in the stack every frame. */
  const look = (slot: number): TileLook => ({
    shade: free(slot) ? 0 : 1,
    lit: lay.slots[slot]!.x2 < (lay.cols ?? 6),
    caps: capsOf(s, slot, lay),
    high: lay.slots[slot]!.z >= (s.rev === MAHJONG_REV_TWO ? 2 : 3),
  });
  const moving = Boolean(
    wrong || opened || back || (s.sel >= 0 && view) || freed || (end && !end.win),
  );
  let first = Infinity, last = -Infinity, left = 0;
  if (end && !end.win) {
    for (let i = 0; i < lay.slots.length; i++) {
      if (!(s.face[i]! >= 0)) continue;
      const y = lay.slots[i]!.y2;
      first = Math.min(first, y);
      last = Math.max(last, y);
      left++;
    }
  }
  const rowsLeft = left ? ([first, last - first] as const) : ([0, 0] as const);
  const stack = (c: CanvasRenderingContext2D, live: boolean) => {
    for (const slot of orderOf(lay)) {
      const face = s.face[slot]!;
      if (face < 0) continue;
      const r = at(slot);
      const l = look(slot);
      if (!live) {
        drawSignedTile(c, face, r.x, r.y, r.w, r.h, l);
        continue;
      }
      let x = r.x;
      const y = r.y;
      if (wrong?.data.includes(slot)) x += shakeX(wrong.k, 4);
      if (opened?.data.includes(slot)) l.shade = Math.max(l.shade, 1 - easeInOut(opened.k));
      if (slot === s.sel) {
        l.gold = 1;
        l.glow = pulse;
      }
      if (freed) {
        if (slot === view!.hold!.b) {
          l.gold = 1;
          l.glow = 0.4;
        }
        if (freed.tiles.includes(slot)) {
          l.shade = 0;
          l.gold = 1;
        }
      }
      if (end && !end.win) {
        turnDown(c, end, slot, face, x, y, r, l, lay, rowsLeft);
        continue;
      }
      if (back?.data.includes(slot)) {
        // Put back by Undo or Reset: the tile drops the last few units and settles.
        const e = 1 - (1 - back.k) ** 3;
        c.save();
        c.globalAlpha *= Math.min(1, back.k * 2.4);
        drawSignedTile(c, face, x, y - 16 * (1 - e), r.w, r.h, l);
        c.restore();
        continue;
      }
      drawSignedTile(c, face, x, y, r.w, r.h, l);
    }
    s.bridges!.forEach((_, b) => {
      if (!mahjongBridgeDown(s.face, lay, b)) return;
      const bar = barOf(s, b, lay, t);
      drawBar(
        c,
        bar.x0,
        bar.x1,
        bar.y,
        b,
        end && !end.win ? 1 - (left === 2 ? 0.25 : 0.5) * beat(end.ms, 200, 800) : 1,
        0,
      );
    });
  };
  if (moving || end) {
    drawBaize(ctx, SIGNED_W, h);
    if (end && !end.win) drawLossLight(ctx, end.ms, h);
    if (!end?.win) stack(ctx, true);
  } else {
    deviceLayer(ctx, `mahjongSigned|${s.seed}|${h}|${s.face.join(",")}`, (c) => {
      drawBaize(c, SIGNED_W, h);
      stack(c, false);
    });
  }

  if (hint)
    for (const slot of hint.pair) {
      const r = at(slot);
      ctx.save();
      ctx.shadowColor = `rgba(255,207,104,${hint.glow})`;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = `rgba(255,207,104,${hint.glow})`;
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 3, 6.5);
      ctx.stroke();
      ctx.restore();
    }
  if (!end) drawMoves(ctx, s, view, at, lay, t);
  if (end?.win) drawWin(ctx, s, end, at, h);

  for (const b of mahjongSignedButtons(s, h, u)) {
    const live = !end && !won && (b.button === MAHJONG_BUTTON_HINT || (s.history?.length ?? 0) > 0);
    signedButton(ctx, b.box, b.label, {
      live,
      held: view?.button === b.button,
      size: 16 * Math.min(u, 1.05),
    });
  }
  if (view?.confirm && !end)
    signedConfirm(
      ctx,
      SIGNED_W,
      h,
      confirmBoxes(SIGNED_W, h),
      "The clock keeps running.",
      view.confirmHeld ?? null,
    );
  ctx.restore();
}

/** What the signed table adds to the old one's effects: tiles that open brighten, a lifted bridge rises, tiles put back land. */
function noticeSigned(s: MahjongState, view: MahjongView, lay: MahjongLayout): void {
  const before = view.face;
  if (!before || before === s.face || before.length !== s.face.length) return;
  const returned = s.face.flatMap((f, i) => (f >= 0 && before[i]! < 0 ? [i] : []));
  if (returned.length) {
    view.fx.start("back", returned.length > 4 ? 360 : 240, returned);
    return;
  }
  const opened = s.face.flatMap((f, i) =>
    f >= 0 && mahjongFree(s.face, i, lay) && !mahjongFree(before, i, lay) ? [i] : [],
  );
  if (opened.length) view.fx.start("opened", 320, opened);
  const lifted = s.bridges!.flatMap((_, b) =>
    mahjongBridgeDown(before, lay, b) && !mahjongBridgeDown(s.face, lay, b) ? [b] : [],
  );
  if (lifted.length) view.fx.start("lift", 620, lifted);
}

/** The pair flying off, the tiles that block a tap, and a bridge lifting away. */
function drawMoves(
  ctx: CanvasRenderingContext2D,
  s: MahjongState,
  view: MahjongView | undefined,
  at: (slot: number) => SignedBox,
  lay: MahjongLayout,
  t: MahjongTable,
): void {
  const fx = view?.fx;
  if (!fx) return;
  const lift = fx.at<number[]>("lift");
  if (lift)
    for (const b of lift.data) {
      const bar = barOf(s, b, lay, t);
      const up = easeInOut(lift.k) * 46;
      drawBar(ctx, bar.x0, bar.x1, bar.y - up, b, 1 - lift.k ** 2, 0.9);
      drawSparks(ctx, (bar.x0 + bar.x1) / 2, bar.y - up, lift.k, 60, 14);
    }
  const pair = fx.at<{ a: number; b: number; fa: number; fb: number }>("pair");
  if (pair) {
    const ra = at(pair.data.a);
    const rb = at(pair.data.b);
    // The one on the left comes from the left, so they never cross.
    const flip = ra.x > rb.x ? -1 : 1;
    const mx = Math.max(70, Math.min(SIGNED_W - 70, (ra.x + rb.x + ra.w) / 2));
    const my = (ra.y + rb.y) / 2;
    const meet = easeInOut(Math.min(1, pair.k / 0.42));
    const fly = Math.max(0, (pair.k - 0.52) / 0.48);
    ctx.save();
    ctx.globalAlpha *= 1 - fly * fly;
    const arc = Math.sin(Math.PI * meet);
    const rise = fly * fly * 150;
    for (const [r, face, side] of [
      [ra, pair.data.fa, -flip],
      [rb, pair.data.fb, flip],
    ] as const) {
      const x = r.x + (mx + (side < 0 ? -r.w - 1 : 1) - r.x) * meet;
      const y = r.y + (my - r.y) * meet - arc * (side < 0 ? 13 : 9) - rise;
      drawSignedTile(ctx, face, x, y, r.w, r.h, { shade: 0, gold: meet, glow: meet * (0.62 - fly * 0.4) });
    }
    ctx.restore();
    if (pair.k > 0.38 && pair.k < 0.76)
      drawSparks(ctx, mx, my + ra.h / 2, (pair.k - 0.38) / 0.38, 52, 12);
  }
  const path = fx.at<MahjongPath>("path");
  if (path && mahjongBridgeDown(s.face, lay, path.data.bridge)) drawPath(ctx, s, path.data, path.k, at, lay, t);
  const blockers = fx.at<number[]>("blockers");
  if (blockers) {
    const a = Math.abs(Math.sin(Math.PI * 2 * blockers.k)) * (1 - blockers.k * 0.5);
    outline(ctx, blockers.data.map(at), a);
    const tap = s.lastBlocked >= 0 && s.face[s.lastBlocked]! >= 0 ? at(s.lastBlocked) : null;
    if (tap) outline(ctx, [tap], (1 - blockers.k) * 0.8);
  }
}

/** mahjongRev 7: what a bridge needs. Its bar lit, its keystones ringed in gold through whatever lies on them, that in red. */
function drawPath(
  ctx: CanvasRenderingContext2D,
  s: MahjongState,
  path: MahjongPath,
  k: number,
  at: (slot: number) => SignedBox,
  lay: MahjongLayout,
  t: MahjongTable,
): void {
  const a = Math.min(1, k * 8, (1 - k) * 5);
  const bar = barOf(s, path.bridge, lay, t);
  outline(ctx, path.on.map(at), 0.85 * a);
  drawBar(ctx, bar.x0, bar.x1, bar.y, path.bridge, a, 0.95);
  ctx.save();
  ctx.globalAlpha *= a;
  for (const slot of path.keys) {
    const r = at(slot);
    ctx.save();
    ctx.shadowColor = "rgba(255,207,104,0.95)";
    ctx.shadowBlur = 14;
    ctx.strokeStyle = "#FFCB62";
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 5.5);
    ctx.stroke();
    ctx.restore();
    // Under another tile its cap may be out of sight, so the mark stands on its edge.
    if (lay.coverers[slot]!.some((c) => s.face[c]! >= 0)) drawClasp(ctx, r.x + r.w / 2, r.y, path.bridge);
  }
  ctx.restore();
}

function outline(ctx: CanvasRenderingContext2D, boxes: readonly SignedBox[], alpha: number): void {
  ctx.save();
  ctx.strokeStyle = `rgba(255,124,104,${alpha})`;
  ctx.shadowColor = `rgba(255,124,104,${alpha})`;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 2.4;
  for (const r of boxes) {
    roundRect(ctx, r.x, r.y, r.w, r.h, 5.5);
    ctx.stroke();
  }
  ctx.restore();
}

/* ================================ The finishes ================================ */

/** Mint light behind the stack as a lost round ends. */
function drawLossLight(ctx: CanvasRenderingContext2D, ms: number, h: number): void {
  const a = beat(ms, 200, 900);
  const y = h * 0.45;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const g = ctx.createRadialGradient(SIGNED_W / 2, y, 0, SIGNED_W / 2, y, h * 0.46);
  g.addColorStop(0, `rgba(60,150,112,${0.3 * a})`);
  g.addColorStop(0.55, `rgba(34,104,76,${0.07 * a})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIGNED_W, h);
  ctx.restore();
}

/** A tile still on the table when the clock ran out turns to its back: the blocked ones first, the open ones last. */
function turnDown(
  ctx: CanvasRenderingContext2D,
  end: SignedEnd,
  slot: number,
  face: number,
  x: number,
  y: number,
  r: SignedBox,
  look: TileLook,
  lay: MahjongLayout,
  rowsLeft: readonly [top: number, rows: number],
): void {
  const place = lay.slots[slot]!;
  // Row by row from the top one left; a tall stack's rows follow closer, so it is all down in the same time.
  const [top, rows] = rowsLeft;
  const from =
    (look.shade >= 1 ? 270 : 1080) +
    (place.y2 - top) * Math.min(100, 700 / Math.max(1, rows)) +
    place.x2 * 16;
  const k = Math.max(0, Math.min(1, (end.ms - from) / 300));
  if (k <= 0) {
    drawSignedTile(ctx, face, x, y, r.w, r.h, look);
    return;
  }
  // A tile already lying face down needs no per-frame transform.
  if (k === 1) {
    drawSignedTile(ctx, face, x, y, r.w, r.h, { shade: 0, back: true });
    return;
  }
  const turn = Math.max(0.05, Math.abs(Math.cos(Math.PI * k)));
  ctx.save();
  ctx.translate(x + r.w / 2, y - Math.sin(Math.PI * k) * 7);
  ctx.scale(turn, 1);
  drawSignedTile(ctx, face, -r.w / 2, 0, r.w, r.h, k >= 0.5 ? { shade: 0, back: true } : look);
  ctx.restore();
}

/** The last pair leans back, slams together in the middle and holds in a fan of gold light. */
function drawWin(
  ctx: CanvasRenderingContext2D,
  s: MahjongState,
  end: SignedEnd,
  at: (slot: number) => SignedBox,
  h: number,
): void {
  const ms = end.ms;
  const before = s.history?.[s.history.length - 1];
  const face = before && s.lastA >= 0 ? before[s.lastA]! : 29;
  const ra = s.lastA >= 0 ? at(s.lastA) : { x: 60, y: h * 0.4, w: table.tileW, h: table.tileH };
  const rb = s.lastB >= 0 ? at(s.lastB) : { ...ra, x: 270 };
  const SLAM = 800;
  const w = 83;
  const tall = 111;
  const rise = easeInOut(Math.max(0, Math.min(1, (ms - 1480) / 850)));
  const cx = SIGNED_W / 2;
  const cy = h * 0.439 + (h * 0.357 - h * 0.439) * rise;
  // The cloth sinks a little so the light reads.
  ctx.fillStyle = `rgba(0,10,6,${0.16 * beat(ms, 0, 500)})`;
  ctx.fillRect(0, 0, SIGNED_W, h);
  // The rays open as the tiles meet, flare, then settle.
  const open = Math.max(0, Math.min(1, (ms - 150) / 850)) ** 1.3;
  if (open > 0) {
    const flare = 0.5 + 0.5 * (1 - beat(ms, SLAM + 250, 900));
    const reach = Math.min(247, h * 0.32) * (0.86 + 0.14 * open + 0.2 * Math.sin(Math.PI * open));
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, reach);
    g.addColorStop(0, `rgba(244,208,116,${0.95 * open * flare})`);
    g.addColorStop(0.55, `rgba(214,188,102,${0.52 * open * flare})`);
    g.addColorStop(1, "rgba(190,186,104,0)");
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(reducedMotion() ? 0.06 : 0.06 + ms * 0.00003);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, reach, a, a + Math.PI / 14.6);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }
  const k = Math.min(1, ms / SLAM);
  // In with a swing, growing and tilting as they come, and one small knock as they meet.
  const go = 0.5 - 0.5 * Math.cos(Math.PI * k);
  const knock = ms > SLAM ? Math.exp(-(ms - SLAM) / 90) * Math.cos((ms - SLAM) / 38) * 3 : 0;
  const left = ra.x <= rb.x ? ra : rb;
  const right = left === ra ? rb : ra;
  const grown = Math.max(0, Math.min(1, go));
  for (const [r, side] of [
    [left, -1],
    [right, 1],
  ] as const) {
    const x0 = r.x + r.w / 2;
    const y0 = r.y + r.h / 2;
    const x = Math.max(
      38,
      Math.min(
        SIGNED_W - 38,
        x0 + (cx + side * (w / 2 + 0.5) - x0) * go + side * Math.max(0, knock),
      ),
    );
    const y = y0 + (cy - y0) * go;
    const tw = r.w + (w - r.w) * grown;
    const th = r.h + (tall - r.h) * grown;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(side * 0.2 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (k < 1 ? 1 : 0));
    ctx.scale(tw / w, th / tall);
    drawSignedTile(ctx, face, -w / 2, -tall / 2, w, tall, {
      shade: 0,
      gold: beat(ms, 250, 300),
      glow: 0.5 * beat(ms, SLAM - 60, 300),
    });
    // The tiles take the light they stand in.
    const warm = beat(ms, 150, 700);
    if (warm > 0) {
      roundRect(ctx, -w / 2, -tall / 2, w, tall, 5);
      ctx.fillStyle = `rgba(236,224,190,${0.3 * warm})`;
      ctx.fill();
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgba(243,229,194,${warm})`;
      ctx.fill();
    }
    ctx.restore();
  }
  const flash =
    ms < SLAM
      ? 0
      : Math.min(1, (ms - SLAM) / 120) * (1 - Math.max(0, Math.min(1, (ms - SLAM - 520) / 420)));
  signedStar(ctx, cx, cy - tall / 2, 26, flash);
}

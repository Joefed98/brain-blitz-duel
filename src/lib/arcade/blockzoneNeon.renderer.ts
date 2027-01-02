/**
 * Blockzone's look for blockfallRev 6 (the signed December 2026 pictures; display only, the sim is blockfall.ts): a neon
 * well as large as the phone allows, bevelled gem blocks lit from inside, a column of light over the falling piece, a
 * cleared row burning white hot from its middle while the loose groups drop into the gap, and the reserve and the next
 * three as small lit pieces. Earlier stamps keep blockfall.renderer.ts.
 *
 * `blockzoneLayout` is the one place the well stands: the arena's pointer reads it too, so a drag moves the piece a
 * column for every column drawn. Finishes read the shared round-end clock (retroEnd.renderer.ts).
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import {
  BF6_CLEAR_TICKS,
  BF6_FALL_TICKS,
  BF6_START_SQUARE,
  BF_H,
  BF_HIDDEN,
  BF_ROWS,
  BF_W,
  bfCells,
  bfFits,
  bfGhostY,
  bfGravityFor,
  bfLevelFor,
  bfPreviewsOf,
  type BfState,
} from "./blockfall";
import { banked, endClock, type EndClock } from "./retroEnd.renderer";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import { retroFx } from "./retroFx.renderer";
import {
  bakeBloom, clamp, css, easeIn, easeOut, glow, hash, lerp, mix, neon, paintStars, pixelsPerUnit, sheet, smooth, starburst, type Ctx,
} from "./retroGlow.renderer";
import { bfNearTop } from "./retroMoments";

export const BLOCKZONE_FINISH_MS = 2_700;

const CYAN = "#36E2F5";
const ICE = "#7FF3FF";
const VIOLET = "#A57CFF";
const PINK = "#FF5C9E";
const GOLD = "#FFD84A";
const WHITE = "#FFFFFF";
/** Rim and core of each shape's block (blockfall.renderer.ts BF_COLOURS, the white one cooler), then the level's own steel. */
const TONES: readonly (readonly [string, string])[] = [
  ["#FF4FD8", "#4A0B40"],
  ["#A6FF3A", "#2A4A08"],
  ["#FFB02E", "#4E3006"],
  ["#36E2F5", "#08343D"],
  ["#FF5A5A", "#4E0E0E"],
  ["#A57CFF", "#25135A"],
  ["#C9D6FF", "#2C3970"],
  ["#8793B8", "#1C2238"],
];
const STEEL = 7;
const AMBER = 2;
const toneOf = (square: number) => (square === BF6_START_SQUARE ? STEEL : Math.min(6, square - 1));

/* ================================ Where it all stands ================================ */

export interface BlockzoneLayout {
  W: number;
  H: number;
  /** The look's own scale (1 on a 390 px screen). */
  u: number;
  /** A square, and the well's left edge and top. */
  s: number;
  x: number;
  y: number;
  /** The reserve and the next three over the well, or in a column at its right. */
  top: boolean;
  hold: { x: number; y: number; w: number; h: number };
  back: { x: number; y: number };
}
/** `H` is the whole picture's height, its foot included. */
export function blockzoneLayout(W: number, H: number): BlockzoneLayout {
  const u = Math.min(W / 390, H / 600);
  const over = Math.min((W - 20 * u) / BF_W, (H - 52 * u) / BF_H);
  const beside = Math.min((W - 75 * u) / BF_W, (H - 15 * u) / BF_H);
  const top = over >= beside;
  const s = Math.floor((top ? over : beside) * 2) / 2;
  const w = s * BF_W;
  const h = s * BF_H;
  if (top) {
    const x = Math.round((W - w) / 2);
    const y = Math.round(H - h - 5 * u);
    const mid = (y - 4 * u) / 2 + u;
    return { W, H, u, s, x, y, top, hold: { x, y: mid - 18 * u, w: 60 * u, h: 36 * u }, back: { x: x + 92 * u, y: mid } };
  }
  const x = Math.round((W - w - 65 * u) / 2);
  const y = Math.round((H - h) / 2);
  const mid = x + w + 35.5 * u;
  return { W, H, u, s, x, y, top, hold: { x: mid - 28 * u, y: y + h - 60 * u, w: 56 * u, h: 56 * u }, back: { x: mid, y: y + h - 92 * u } };
}
/** What a press at a drawn point starts on: the reserve, the turn-back mark (each 44 px or more), or neither. */
export function blockzonePadAt(L: BlockzoneLayout, x: number, y: number): "hold" | "back" | null {
  const near = (cx: number, cy: number, w: number, h: number) => Math.abs(x - cx) <= Math.max(22, w / 2) && Math.abs(y - cy) <= Math.max(22, h / 2);
  if (near(L.hold.x + L.hold.w / 2, L.hold.y + L.hold.h / 2, L.hold.w + 6, L.hold.h + 8)) return "hold";
  return near(L.back.x, L.back.y, 44, 44) ? "back" : null;
}

/* ================================ The well ================================ */

function frame(c: Ctx, L: BlockzoneLayout, col: string): void {
  const w = L.s * BF_W;
  const h = L.s * BF_H;
  neon(c, (p) => {
    p.moveTo(L.x - 2, L.y - 1);
    p.lineTo(L.x - 2, L.y + h + 1);
    p.lineTo(L.x + w + 2, L.y + h + 1);
    p.lineTo(L.x + w + 2, L.y - 1);
  }, col, 4 * L.u);
}
function paintWell(c: Ctx, L: BlockzoneLayout): void {
  const { W, H, s, x, y, u } = L;
  const w = s * BF_W;
  const h = s * BF_H;
  const room = c.createLinearGradient(0, 0, 0, H);
  room.addColorStop(0, "#070A24");
  room.addColorStop(0.55, "#0C0B34");
  room.addColorStop(1, "#1A0B3C");
  c.fillStyle = room;
  c.fillRect(0, 0, W, H);
  paintStars(c, W, H, 80, 5, { a: 0.7, big: 0.02, q: 1.5 * u });
  const wall = c.createLinearGradient(0, y, 0, y + h);
  wall.addColorStop(0, "#050B1E");
  wall.addColorStop(0.6, "#080A2C");
  wall.addColorStop(1, "#160A3C");
  c.fillStyle = wall;
  c.fillRect(x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  paintStars(c, W, H, 80, 31, { a: 0.6, big: 0.02, q: 1.5 * u });
  glow(c, x + w * 0.2, y + h * 0.28, w * 0.7, "#1F6CE0", 0.24);
  glow(c, x + w * 0.9, y + h * 0.5, w * 0.7, "#9A2AD8", 0.22);
  glow(c, x + w / 2, y + h, w * 0.95, "#8A2AE0", 0.5, 0.6);
  c.strokeStyle = "rgba(130,190,255,0.1)";
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 1; i < BF_W; i++) {
    c.moveTo(x + i * s, y);
    c.lineTo(x + i * s, y + h);
  }
  for (let j = 1; j < BF_H; j++) {
    c.moveTo(x, y + j * s);
    c.lineTo(x + w, y + j * s);
  }
  c.stroke();
  c.restore();
  frame(c, L, CYAN);
  bakeBloom(c, 0.35);
}

/* ================================ Blocks ================================ */

/** A gem block `s` across: `lit` 0 (as it stands) to 1 (washed with light). */
function paintBlock(c: Ctx, s: number, tone: number, lit: number): void {
  const [rim, core] = TONES[tone]!;
  const p = s * 0.05;
  const q = s - 2 * p;
  const b = s * 0.17;
  const z = s - p;
  c.fillStyle = css(mix(core, "#04020C", 0.55));
  c.fillRect(p * 0.3, p * 0.3, s - p * 0.6, s - p * 0.6);
  const f = c.createLinearGradient(0, p, 0, z);
  f.addColorStop(0, css(mix(rim, WHITE, 0.26 + lit * 0.6)));
  f.addColorStop(0.42, css(mix(rim, WHITE, lit * 0.75)));
  f.addColorStop(0.82, css(mix(rim, core, 0.32 * (1 - lit))));
  f.addColorStop(1, css(mix(mix(rim, core, 0.42 * (1 - lit)), WHITE, lit * 0.5)));
  c.fillStyle = f;
  c.fillRect(p, p, q, q);
  const quad = (pts: readonly (readonly [number, number])[], col: string) => {
    c.fillStyle = col;
    c.beginPath();
    pts.forEach(([i, j], k) => (k ? c.lineTo(i, j) : c.moveTo(i, j)));
    c.fill();
  };
  quad([[p, p], [z, p], [z - b, p + b], [p + b, p + b]], "rgba(255,255,255,0.62)");
  quad([[p, p], [p + b, p + b], [p + b, z - b], [p, z]], "rgba(255,255,255,0.3)");
  quad([[z, p], [z, z], [z - b, z - b], [z - b, p + b]], css(core, 0.5 * (1 - lit)));
  quad([[p, z], [z, z], [z - b, z - b], [p + b, z - b]], css(core, 0.74 * (1 - lit)));
  const m = s * 0.29;
  const n = s - 2 * m;
  const g = c.createRadialGradient(s * 0.42, s * 0.4, 0, s / 2, s / 2, n * 0.8);
  g.addColorStop(0, css(mix(rim, WHITE, 0.95)));
  g.addColorStop(0.35, css(mix(rim, WHITE, 0.62 + lit * 0.36)));
  g.addColorStop(1, css(mix(mix(rim, core, 0.12), WHITE, lit * 0.6)));
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(m, m, n, n, s * 0.05);
  c.fill();
  c.strokeStyle = css(core, 0.42 * (1 - lit * 0.8));
  c.lineWidth = Math.max(0.8, s * 0.028);
  c.stroke();
  c.fillStyle = "rgba(255,255,255,0.95)";
  c.fillRect(p + s * 0.05, p + s * 0.05, s * 0.26, s * 0.055);
  c.fillRect(p + s * 0.05, p + s * 0.05, s * 0.055, s * 0.17);
}
/** `squash` 1 is whole, 0 a line through the block's middle. */
function block(ctx: Ctx, x: number, y: number, s: number, tone: number, lit = 0, squash = 1): void {
  const l = Math.round(clamp(lit) * 5) / 5;
  const art = sheet(`bz:${tone}:${l}:${s}`, s, s, pixelsPerUnit(ctx), (c) => paintBlock(c, s, tone, l));
  if (!art) return;
  if (squash >= 0.995) ctx.drawImage(art, x, y, s, s);
  else ctx.drawImage(art, x, y + (s * (1 - squash)) / 2, s, Math.max(1.4, s * squash));
}
const light = (ctx: Ctx, x: number, y: number, s: number, tone: number, a: number) => glow(ctx, x + s / 2, y + s / 2, s * 1.25, TONES[tone]![0], a);

function mini(ctx: Ctx, shape: number, cx: number, cy: number, s: number, a = 1): void {
  const cells = bfCells(shape, 0);
  const xs = cells.map((q) => q[0]);
  const ys = cells.map((q) => q[1]);
  const x0 = cx - ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * s;
  const y0 = cy - ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * s;
  glow(ctx, cx, cy, s * 2.8, TONES[shape]![0], 0.42 * a);
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  for (const [i, j] of cells) block(ctx, x0 + i * s, y0 + j * s, s, shape);
  ctx.globalAlpha = was;
}
/** The reserve, framed (dim once it has been used on this piece), the next pieces, the first largest, and the turn-back mark. */
function trays(ctx: Ctx, s: BfState, L: BlockzoneLayout): void {
  const { u, hold } = L;
  const empty = s.hold < 0;
  const box = sheet(`bz-hold:${hold.w}x${hold.h}:${empty}`, hold.w + 24 * u, hold.h + 24 * u, pixelsPerUnit(ctx), (c) => {
    const r = (p: Ctx) => p.roundRect(12 * u, 12 * u, hold.w, hold.h, 9 * u);
    c.fillStyle = "rgba(10,14,52,0.85)";
    c.beginPath();
    r(c);
    c.fill();
    neon(c, r, VIOLET, 1.7 * u, { core: null });
    if (empty) {
      // A piece going into the reserve. Keep the empty icon in the frame
      // texture, never under a stored piece or in the per-frame paint loop.
      c.save();
      c.translate(12 * u + hold.w / 2, 12 * u + hold.h / 2);
      c.scale(u, u);
      c.fillStyle = "#C3AEFF";
      for (const [x, y] of [[-9, -11], [-3, -11], [3, -11], [-3, -5]] as const) {
        c.beginPath();
        c.roundRect(x, y, 5.3, 5.3, 1);
        c.fill();
      }
      c.strokeStyle = "#E5DBFF";
      c.lineWidth = 2.1;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(-4, 3);
      c.lineTo(0, 6);
      c.lineTo(4, 3);
      c.moveTo(-12, 5);
      c.lineTo(-12, 10);
      c.lineTo(12, 10);
      c.lineTo(12, 5);
      c.stroke();
      c.restore();
    }
  });
  if (box) ctx.drawImage(box, hold.x - 12 * u, hold.y - 12 * u, hold.w + 24 * u, hold.h + 24 * u);
  if (s.hold >= 0) mini(ctx, s.hold, hold.x + hold.w / 2, hold.y + hold.h / 2, (L.top ? 12 : 12.5) * u, s.held ? 0.4 : 1);

  const n = bfPreviewsOf(s);
  const tight = n > 3 ? 3.4 / n : 1;
  let at = 34 * u;
  for (let i = 0; i < n; i++) {
    const shape = s.queue[i];
    const size = (L.top ? [14, 11.5, 10] : [14.5, 12.5, 11])[Math.min(i, 2)]! * u * tight;
    const a = [1, 1, 0.8][Math.min(i, 2)]!;
    if (shape !== undefined) {
      if (L.top) mini(ctx, shape, L.x + BF_W * L.s - at, hold.y + hold.h / 2, size, a);
      else mini(ctx, shape, hold.x + hold.w / 2, L.y + at, size, a);
    }
    at += (L.top ? [64, 52, 46] : [62, 54, 50])[Math.min(i, 2)]! * u * tight;
  }
  // The turn-back control: no picture shows it, so it is only a small quiet arrow.
  const { x, y } = L.back;
  ctx.save();
  ctx.strokeStyle = css(mix(VIOLET, WHITE, 0.35), 0.75);
  ctx.lineWidth = 2 * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.arc(x, y, 7.5 * u, Math.PI * 1.12, Math.PI * 0.62);
  ctx.moveTo(x - 12 * u, y - 6.5 * u);
  ctx.lineTo(x - 7.4 * u, y - 1.6 * u);
  ctx.lineTo(x - 2.4 * u, y - 6 * u);
  ctx.stroke();
  ctx.restore();
}

/* ================================ Play ================================ */

/** A column of light standing on something falling: `h` tall, ending at `y`. */
// One ramp per piece colour. Its height and fade change independently.
const ramps = new WeakMap<Ctx, Map<string, CanvasGradient>>();
function trail(ctx: Ctx, x: number, y: number, s: number, h: number, col: string, a: number): void {
  if (h <= 0 || a <= 0) return;
  let colors = ramps.get(ctx);
  if (!colors) ramps.set(ctx, (colors = new Map()));
  let g = colors.get(col);
  if (!g) {
    g = ctx.createLinearGradient(0, 0, 0, 1);
    g.addColorStop(0, css(col, 0));
    g.addColorStop(1, css(col, 1));
    colors.set(col, g);
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= a;
  ctx.fillStyle = g;
  ctx.translate(x + s * 0.08, y - h);
  ctx.scale(s * 0.84, h);
  ctx.fillRect(0, 0, 1, 1);
  ctx.restore();
}

// bfCells returns a stable, read-only array for each piece and turn.
const tops = new WeakMap<ReturnType<typeof bfCells>, Map<number, number>>();
/** A falling piece at `row` (a visible row, part rows allowed), its light over it. */
function falling(ctx: Ctx, L: BlockzoneLayout, shape: number, turn: number, col: number, row: number, lit = 0.1, fade = 1): void {
  const { s, x, y } = L;
  const cells = bfCells(shape, turn);
  let columns = tops.get(cells);
  if (!columns) {
    columns = new Map();
    for (const [i, j] of cells) columns.set(i, Math.min(columns.get(i) ?? j, j));
    tops.set(cells, columns);
  }
  for (const [c, top] of columns) {
    trail(ctx, x + (col + c) * s, y + (row + top) * s, s, s * 5, TONES[shape]![0], 0.34 * fade);
  }
  for (const [i, j] of cells) if (row + j > -0.99) light(ctx, x + (col + i) * s, y + (row + j) * s, s, shape, 0.5 * fade);
  for (const [i, j] of cells) if (row + j > -0.99) block(ctx, x + (col + i) * s, y + (row + j) * s, s, shape, lit);
}
function landing(ctx: Ctx, L: BlockzoneLayout, shape: number, turn: number, col: number, row: number): void {
  const { s, x, y } = L;
  const rim = TONES[shape]![0];
  ctx.fillStyle = css(rim, 0.2);
  ctx.strokeStyle = css(mix(rim, WHITE, 0.3), 0.95);
  ctx.lineWidth = Math.max(1.5, s * 0.054);
  for (const [i, j] of bfCells(shape, turn)) {
    if (row + j < 0) continue;
    const px = x + (col + i) * s;
    const py = y + (row + j) * s;
    ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
    ctx.strokeRect(px + s * 0.068, py + s * 0.068, s * 0.864, s * 0.864);
  }
}
/** A cleared row: white hot, burning out from its middle. `k` 0 to 1 opens it, `a` fades it. */
function beam(ctx: Ctx, L: BlockzoneLayout, row: number, k: number, a: number, soft: number): void {
  const { s, x, y, u } = L;
  const w = s * BF_W;
  const m = x + w / 2;
  const at = y + (row + 0.5) * s;
  const half = (w / 2) * k;
  if (half < 1 || a <= 0.01) return;
  glow(ctx, m, at, half * 1.44, CYAN, 0.95 * a * soft, 0.34);
  glow(ctx, m, at, half * 1.2, WHITE, 0.85 * a * soft, 0.16);
  const g = ctx.createLinearGradient(m - half, 0, m + half, 0);
  for (const [p, q] of [[0, 0.35], [0.2, 0.9], [0.5, 1], [0.8, 0.9], [1, 0.35]] as const) g.addColorStop(p, css(WHITE, q * a));
  const t = lerp(0.06, 0.22, a);
  ctx.fillStyle = g;
  ctx.fillRect(m - half, at - s * t, half * 2, s * t * 2);
  neon(ctx, (p) => {
    p.moveTo(m - half, at);
    p.lineTo(m + half, at);
  }, ICE, s * 0.3 * lerp(0.4, 1, a), { a });
  for (const e of [m - half, m + half]) glow(ctx, e, at, 80 * u * lerp(0.5, 1, k), ICE, a * soft);
}

function play(ctx: Ctx, s: BfState, L: BlockzoneLayout, from: number): void {
  const { s: q, x, y } = L;
  const still = reducedMotion();
  const plain = arcadeReducedEffects();
  const chain = s.chain;
  const since = s.tick - s.clearTick;
  // The loose groups fall a row every BF6_FALL_TICKS: drawn on their way there, not in steps.
  const moved = chain?.phase === 2 && since >= BF6_CLEAR_TICKS + BF6_FALL_TICKS;
  const lift = moved && !still ? 1 - (chain.wait + 1) / BF6_FALL_TICKS : 0;
  const going = chain?.phase === 1 ? new Set(chain.rows) : null;
  const burn = clamp((since + 1) / 6);
  const sill = going ? Math.max(...going) : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, q * BF_W, q * BF_H);
  ctx.clip();
  const each = (draw: (tone: number, px: number, py: number, row: number, col: number, loose: boolean) => void) => {
    for (let r = Math.max(BF_HIDDEN, from + BF_HIDDEN); r < BF_ROWS; r++) {
      for (let c = 0; c < BF_W; c++) {
        const v = s.board[r * BF_W + c];
        if (!v) continue;
        if (going?.has(r) && Math.abs(c + 0.5 - BF_W / 2) < burn * (BF_W / 2)) continue;
        const loose = moved && chain.groups[r * BF_W + c]! > 0;
        draw(toneOf(v), x + c * q, y + (r - BF_HIDDEN - (loose ? lift : 0)) * q, r, c, loose);
      }
    }
  };
  if (!plain) {
    each((tone, px, py, r, c, loose) => {
      // What stands over a row that is going trails light up its column, as signed, and goes on doing so as it falls.
      const over = going ? r < sill : loose;
      if (over && !s.board[(r - 1) * BF_W + c]) trail(ctx, px, py, q, q * 1.8, TONES[tone]![0], 0.38);
      light(ctx, px, py, q, tone, 0.16);
    });
  }
  each((tone, px, py, _r, _c, loose) => block(ctx, px, py, q, tone, loose ? 0.2 : 0));
  if (s.ended === 0 && !chain) {
    const p = s.piece;
    const to = bfGhostY(s.board, p);
    if (to !== p.y) landing(ctx, L, p.shape, p.turn, p.x, to - BF_HIDDEN);
    falling(ctx, L, p.shape, p.turn, p.x, p.y - BF_HIDDEN);
  }
  moments(ctx, s, L, still);
  ctx.restore();
  if (s.cleared.length && since >= 0 && since < BF6_CLEAR_TICKS + 12) {
    const a = clamp(1 - (since - BF6_CLEAR_TICKS) / 12);
    const soft = 1 / s.cleared.length;
    for (const r of s.cleared) if (r >= BF_HIDDEN) beam(ctx, L, r - BF_HIDDEN, still ? 1 : easeOut(burn), a, soft);
  }
  if (bfNearTop(s)) {
    const beat = still ? 0.5 : Math.max(0, Math.sin(((s.tick % 50) / 50) * Math.PI * 2)) ** 2;
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.6 * beat;
    frame(ctx, L, PINK);
    ctx.restore();
  }
}
/** What the player just did: a turn, a refused move, a drop's streaks and a landing's flash. */
function moments(ctx: Ctx, s: BfState, L: BlockzoneLayout, still: boolean): void {
  const { s: q, x, y } = L;
  const fx = retroFx(ctx, "blockfall", s.tick);
  const p = s.piece;
  const last = { pieces: fx.get("pieces", s.pieces), x: fx.get("x", p.x), y: fx.get("y", p.y), shape: fx.get("shape", p.shape), turn: fx.get("turn", p.turn), ghost: fx.get("ghost", p.y) };
  if (s.pieces > last.pieces) {
    fx.log("lock", { x: last.x, y: last.ghost, n: last.shape, x2: last.turn });
    if (last.ghost - last.y >= 3) fx.log("drop", { x: last.x, y: last.y, n: last.shape, x2: last.turn, y2: last.ghost });
  } else if (s.ended === 0 && p.turn !== last.turn) fx.log("turn", { x: 0, y: 0, n: 0 });
  fx.set("pieces", s.pieces);
  fx.set("x", p.x);
  fx.set("y", p.y);
  fx.set("shape", p.shape);
  fx.set("turn", p.turn);
  fx.set("ghost", s.ended === 0 ? bfGhostY(s.board, p) : p.y);
  fx.rise("reject", s.rejects, () => ({ x: 0, y: 0, n: 0 }));
  const wash = (shape: number, turn: number, col: number, row: number, tint: string, a: number) => {
    ctx.fillStyle = css(tint, a);
    for (const [i, j] of bfCells(shape, turn)) if (row + j >= BF_HIDDEN) ctx.fillRect(x + (col + i) * q + 1, y + (row + j - BF_HIDDEN) * q + 1, q - 2, q - 2);
  };
  if (s.ended === 0 && !s.chain) {
    const turn = fx.latest("turn", 6);
    if (turn) wash(p.shape, p.turn, p.x, p.y, WHITE, 0.45 * (1 - turn.age));
    const reject = fx.latest("reject", 8);
    if (reject) wash(p.shape, p.turn, p.x, p.y, "#FF3B5C", 0.6 * (1 - reject.age));
  }
  if (!still) {
    fx.each("drop", 10, (e, age) => {
      const a = Math.max(0, e.y - BF_HIDDEN);
      const b = Math.max(0, (e.y2 ?? e.y) - BF_HIDDEN);
      // A streak contracts towards its landing. Draw each column only once.
      let drawn = 0;
      for (const [i] of bfCells(e.n, e.x2 ?? 0)) {
        const bit = 1 << i;
        if (drawn & bit) continue;
        drawn |= bit;
        trail(ctx, x + (e.x + i) * q, y + b * q, q, (b - a) * q * (1 - age), TONES[e.n]![0], 0.75 * (1 - age));
      }
    });
  }
  fx.each("lock", 8, (e, age) => wash(e.n, e.x2 ?? 0, e.x, e.y, WHITE, 0.72 * (1 - age) ** 2));
}

/* ================================ Finishes ================================ */

const topRow = (s: BfState) => {
  for (let r = BF_HIDDEN; r < BF_ROWS; r++) for (let c = 0; c < BF_W; c++) if (s.board[r * BF_W + c]) return r - BF_HIDDEN;
  return BF_H;
};
interface Look {
  tone?: number;
  lit?: number;
  squash?: number;
}
function stack(ctx: Ctx, s: BfState, L: BlockzoneLayout, from: number, shift: number, look: (row: number, col: number) => Look): void {
  const { s: q, x, y } = L;
  const soft = !arcadeReducedEffects();
  for (const pass of soft ? [0, 1] : [1]) {
    for (let r = Math.max(0, from - 1); r < BF_H; r++) {
      for (let c = 0; c < BF_W; c++) {
        const v = s.board[(r + BF_HIDDEN) * BF_W + c];
        if (!v) continue;
        const k = look(r, c);
        const tone = k.tone ?? toneOf(v);
        const py = y + r * q + shift;
        if (pass) block(ctx, x + c * q, py, q, tone, k.lit, k.squash);
        else light(ctx, x + c * q, py, q, tone, 0.16 + 0.3 * (k.lit ?? 0));
      }
    }
  }
}
/** The neon walls turned from cyan to `col` between `a` and `b` (well-heights from its top), a star running at their end. */
function walls(ctx: Ctx, L: BlockzoneLayout, y0: number, y1: number, star: number): void {
  if (y1 - y0 < 2) return;
  const { u } = L;
  for (const x of [L.x - 2, L.x + L.s * BF_W + 2]) {
    neon(ctx, (p) => {
      p.moveTo(x, y0);
      p.lineTo(x, y1);
    }, PINK, 4 * u);
    if (star > 0) starburst(ctx, x, y1, 27 * u, star, PINK);
  }
}
function seal(ctx: Ctx, x0: number, x1: number, y: number, u: number, a = 1): void {
  if (x1 - x0 < 2) return;
  neon(ctx, (p) => {
    p.moveTo(x0, y);
    p.lineTo(x1, y);
  }, PINK, 3.4 * u, { a });
}
/** A row flattened to a line of light as a wave passes it: `d` seconds from the wave's middle. */
const pressed = (d: number): Look => {
  const k = smooth(0, 1, 1 - Math.abs(d) / 0.46);
  return { squash: 1 - 0.95 * k, lit: 0.75 * k };
};

/** A win on a tall stack (150 in, then the clock or a blocked entry): the light runs across it, with room left to rise. */
const WIN_ROW_MIN = 7;

function winFinish(ctx: Ctx, s: BfState, L: BlockzoneLayout, clock: EndClock, from: number): void {
  const { s: q, x, y, u } = L;
  const T = clock.t + Math.min(1.2, clock.rest);
  const w = q * BF_W;
  const row = s.cleared.length ? clamp(s.cleared[0]! - BF_HIDDEN, 1, BF_H - 1) : clamp(topRow(s), WIN_ROW_MIN, BF_H - 1);
  const over = y + row * q;
  const under = over + q;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, q * BF_H);
  ctx.clip();
  stack(ctx, s, L, from, 0, (r, c) => {
    const far = r >= row ? r - row : 0;
    const gold = T > 1.62 + far * 0.13 + c * 0.028;
    const flash = r >= row + 1 ? 0 : smooth(0.5, 0.75, T - c * 0.03) * (1 - smooth(1.75, 2.75, T));
    const turned = gold ? 1 - smooth(0, 0.4, T - (1.62 + far * 0.13 + c * 0.028)) : 0;
    return { ...(gold ? { tone: AMBER } : {}), lit: Math.max(flash, turned * 0.8, 0.35 * (r === row + 1 ? smooth(0.6, 0.9, T) * (1 - smooth(1.8, 2.4, T)) : 0)) };
  });
  // On a completed clear, the upper beam starts as an afterimage of the
  // cleared cells. Skip entries and stale clears from an earlier placement.
  if (s.ended === 1 && s.clearTick >= s.endTick && s.cleared.length && row >= from && T < 1.65 && !arcadeReducedEffects()) {
    const iceTone = 3;
    ctx.save();
    for (let c = 0; c < BF_W; c++) {
      const age = T - c * 0.034;
      ctx.globalAlpha = smooth(0, 0.18, age) * (1 - smooth(0.75, 1.3, age));
      block(ctx, x + c * q, over, q, iceTone, 0.8);
    }
    ctx.restore();
  }
  const wave = (start: number, base: number, col: string) => {
    for (let c = 0; c < BF_W; c++) {
      const t = T - start - c * 0.034;
      if (t <= 0) continue;
      const v = (285 + 75 * hash(c, 3, 9)) * u;
      const low = base - v * t;
      const px = x + c * q;
      const open = smooth(0, 0.35, t);
      const out = 1 - smooth(1.05, 1.45, t);
      if (out > 0) {
        const g = ctx.createLinearGradient(0, Math.max(y, low - q * 2), 0, base);
        g.addColorStop(0, css(col, 0));
        g.addColorStop(0.25, css(col, 0.34 * out * open));
        g.addColorStop(1, css(col, 0.8 * out * open));
        ctx.fillStyle = g;
        ctx.beginPath();
        const top = Math.max(y, low - q * 2);
        ctx.moveTo(px + q * 0.18, top);
        ctx.lineTo(px + q * 0.82, top);
        ctx.lineTo(px + q * 0.94, base);
        ctx.lineTo(px + q * 0.06, base);
        ctx.fill();
      }
      ctx.lineWidth = 1.6 * u;
      const step = q * lerp(1, 1.28, clamp(t / 1.2)) * lerp(0.98, 1.04, hash(c, 5, 2));
      for (let i = 0; i < 4; i++) {
        const at = low - q - i * step;
        if (at + q < y || at > base - q * 0.6) continue;
        ctx.strokeStyle = css(mix(col, WHITE, 0.45), 0.72 * open * smooth(y - q, y + q * 4, at));
        ctx.strokeRect(px + q * 0.1, at + q * 0.1, q * 0.8, q * 0.8);
      }
    }
  };
  const live = clock.rest < 1.3;
  if (live) {
    wave(0.3, over + q * 0.5, "#4CC8FF");
    wave(1.55, under + q * 0.4, "#FFC04A");
  }
  ctx.restore();
  // The cleared row's two edges stay lit: ice above, gold below.
  const run = easeOut((T - 0.25) / 0.45);
  const hot = smooth(0.45, 0.85, T) * (1 - smooth(1.75, 2.3, T));
  const warm = smooth(1.65, 2, T) * (1 - smooth(2.5, 3.1, T));
  const mid = x + w / 2;
  glow(ctx, mid, over + q * 0.4, w * 0.62, "#5AD8FF", 0.9 * hot, 0.16);
  glow(ctx, mid, over + q * 0.4, w * 0.55, WHITE, 0.6 * hot, 0.08);
  glow(ctx, mid, under + q * 0.1, w * 0.62, "#FFB52E", 1.1 * warm, 0.2);
  glow(ctx, mid, under, w * 0.55, "#FFF0B0", 0.8 * warm, 0.1);
  if (run > 0) {
    neon(ctx, (p) => {
      p.moveTo(x, over);
      p.lineTo(x + w * run, over);
    }, CYAN, 2.6 * u);
    glow(ctx, x + w * run, over, 60 * u, "#FFE9A0", 0.9 * (1 - smooth(0.5, 0.75, T)), 0.3);
  }
  const under1 = easeOut((T - 1.05) / 0.5);
  if (under1 > 0) {
    neon(ctx, (p) => {
      p.moveTo(x, under);
      p.lineTo(x + w * under1, under);
    }, "#FFC04A", 2.6 * u);
  }
  const stars = (at: number, a: number, r: number, start: number) => {
    if (a <= 0.01) return;
    seamLine(ctx, x - 6 * u, x + w + 6 * u, at, u, a);
    for (let c = 0; c < BF_W; c++) starburst(ctx, x + (c + 0.5) * q, at, r * u * lerp(0.75, 1.25, hash(c, 1, 4)), a * clamp((T - start - c * 0.034) / 0.2), "#BFF4FF");
  };
  stars(over + q * 0.5, hot, 38, 0.4);
  stars(under + q * 0.5, warm, 34, 1.6);
}
function seamLine(ctx: Ctx, x0: number, x1: number, y: number, u: number, a: number): void {
  ctx.fillStyle = css(WHITE, 0.9 * a);
  ctx.fillRect(x0, y - 0.9 * u, x1 - x0, 1.8 * u);
}

function entryFinish(ctx: Ctx, s: BfState, L: BlockzoneLayout, clock: EndClock, from: number): void {
  const { s: q, x, y, u } = L;
  const t = clock.t;
  const p = s.piece;
  const cells = bfCells(p.shape, p.turn).map(([i, j]) => [p.x + i, p.y + j - BF_HIDDEN] as const);
  // The piece that could not come in stands over the well's mouth, so the well slides down until it shows.
  const above = clamp(-Math.min(0, ...cells.map((c) => c[1])), 0, 2);
  const shift = above * q * easeOut(t / 0.35);
  const mouth = y + shift;
  const own = new Set(cells.filter((c) => c[1] >= 0).map((c) => c[1] * BF_W + c[0]));
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, q * BF_W, q * BF_H);
  ctx.clip();
  glow(ctx, x + q * 5, y + q * lerp(21, 3, clamp((t - 0.4) / 1.8)), q * 7, "#9A5AF0", 0.6 * smooth(0.4, 0.7, t) * (1 - smooth(2.2, 2.6, t)), 0.7);
  stack(ctx, s, L, from, shift, (r, c) => (own.has(r * BF_W + c) ? { lit: 0 } : pressed(t - (0.62 + ((BF_H - r) / BF_H) * 1.5 + c * 0.014))));
  ctx.restore();
  const cx = x + (cells.reduce((n, c) => n + c[0] + 0.5, 0) / cells.length) * q;
  const open = easeOut((t - 0.3) / 0.95);
  const down = smooth(1.15, 2.6, t);
  walls(ctx, L, mouth, lerp(mouth, y + BF_H * q, down), down > 0 && down < 1 ? 1 : 0);
  if (down >= 1) seal(ctx, x, x + q * BF_W, y + BF_H * q + 1, u, 0.8);
  const x0 = Math.max(x, lerp(cx, x, open));
  const x1 = Math.min(x + q * BF_W, lerp(cx, x + q * BF_W, open));
  // The piece itself burns gold, then stands pale over the closed mouth.
  const fire = smooth(1.05, 1.35, t) * (1 - 0.1 * smooth(2.15, 2.7, t));
  for (const [i, j] of cells) glow(ctx, x + (i + 0.5) * q, mouth + (j + 0.5) * q, q * 1.9, "#FFE23A", fire);
  for (const [i, j] of cells) block(ctx, x + i * q, mouth + j * q, q, p.shape, Math.max(0.9 * fire, 0.25 * smooth(0.2, 0.6, t)));
  seal(ctx, x0, x1, mouth, u);
  if (open > 0 && open < 0.995) for (const e of [x0, x1]) starburst(ctx, e, mouth, 27 * u, 1, PINK);
  const blaze = smooth(1.15, 1.4, t) * (1 - smooth(2.2, 2.6, t));
  if (blaze > 0.01) for (const [i, j] of cells) starburst(ctx, x + (i + 0.5) * q, mouth + (j + 0.5) * q, q * 1.05, blaze, "#FFE23A");
}

function timeFinish(ctx: Ctx, s: BfState, L: BlockzoneLayout, clock: EndClock, from: number): void {
  const { s: q, x, y, u } = L;
  const t = clock.t;
  const top = topRow(s);
  const line = Math.min(BF_H, top + 2);
  const at = y + line * q;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, q * BF_W, q * BF_H);
  ctx.clip();
  glow(ctx, x + q * 5, y + q * lerp(top, BF_H, clamp((t - 0.4) / 1.6)), q * 7, "#9A5AF0", 0.6 * smooth(0.4, 0.7, t) * (1 - smooth(2, 2.4, t)), 0.6);
  stack(ctx, s, L, from, 0, (r, c) => pressed(t - (0.72 + ((r - top) / Math.max(6, BF_H - top)) * 1.05 + c * 0.014)));
  // Its last piece sinks out of play to where it would have landed.
  const p = s.piece;
  if (bfFits(s.board, p.shape, p.turn, p.x, p.y)) {
    const to = bfGhostY(s.board, p);
    falling(ctx, L, p.shape, p.turn, p.x, lerp(p.y, to, easeIn(clamp(t / 1.75))) - BF_HIDDEN, 0.1, 1 - 0.4 * smooth(1.75, 2.4, t));
  }
  ctx.restore();
  const down = smooth(0.2, 1.2, t);
  walls(ctx, L, y - 1, lerp(y, at, down), down < 1 ? 1 : 0);
  const close = easeOut((t - 1.15) / 0.75);
  if (close <= 0) return;
  const mid = x + q * (BF_W / 2);
  glow(ctx, mid, at, q * 4, "#FF3B8E", 0.35 * close, 0.4);
  for (const e of [-1, 1]) {
    const edge = mid + e * q * (BF_W / 2);
    const to = lerp(edge, mid, close);
    seal(ctx, Math.min(edge, to), Math.max(edge, to), at, u);
    if (close < 0.995) starburst(ctx, to, at, 27 * u, 1, PINK);
  }
}

/* ================================ The whole picture ================================ */

export function drawBlockzoneNeon(ctx: Ctx, state: BfState, size: FootSize): void {
  const W = size.width;
  const H = size.height + (size.foot ?? 0);
  const L = blockzoneLayout(W, H);
  const from = size.strip ? BF_H - 3 : 0;
  const well = sheet(`bz-well:${Math.round(W)}x${Math.round(H * 2) / 2}`, W, H, pixelsPerUnit(ctx), (c) => paintWell(c, L));
  if (well) ctx.drawImage(well, 0, 0, W, H);
  else paintWell(ctx, L);
  const clock = endClock("blockfall", !!state.ended, BLOCKZONE_FINISH_MS / 1000);
  if (!size.strip || !L.top) trays(ctx, state, L);
  sidePanel(size, () => [["ROWS", state.lines, "main"], ["Speed", `${bfLevelFor(state.tick, state.rev) + 1}/${bfGravityFor(state.rev).length}`]]);
  if (!clock) play(ctx, state, L, from);
  else if (clock.won) winFinish(ctx, state, L, clock, from);
  else if (clock.cause === "entry") entryFinish(ctx, state, L, clock, from);
  else timeFinish(ctx, state, L, clock, from);
  if (clock) banked(ctx, W, H, clock, clock.won ? L.y + 71 * L.u : L.y + L.s * BF_H - 40 * L.u);
}

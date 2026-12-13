/**
 * Circuit Duel's art (display only; never imported by the sim or the server replay). Everything is drawn from the state
 * and the tick: the wire tiles, the used wire's gold glow fading towards its replacement, the gold outline on the tile
 * the pulse heads into and a faint preview of the two tiles after it (red where the wire runs out), the pulse along its
 * wire, the source's countdown, a burn-out's red flash, the HUD and the OVERDRIVE bar. Cosmetic flicker comes from a hash
 * of the tick, never Math.random, so a still is the same every time.
 *
 * World: CT_WORLD_W × CT_WORLD_H; the board's tiles are CT_CELL square, so every wire sits inside its own tile (the
 * bounds rule: what is drawn is the tile that is turned and run through).
 */
import type { Level } from "@/lib/levels/levels";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  CT_BURN_DEAD_END, CT_BURN_EDGE, CT_BURN_SOURCE, CT_COLS, CT_CROSS, CT_DX, CT_DY, CT_E, CT_N, CT_OPP, CT_P_ONE, CT_ROWS, CT_RUN_TICKS, CT_S, CT_W,
  circuitGameFor, ctAccepts, ctAhead, ctExitFor, ctIndex, ctOnBoard, ctSpeedMilli, type CtState,
} from "./circuit";
import { worldContinuedScene } from "./worldContinued.renderer";

export const CT_WORLD_W = 384;
export const CT_WORLD_H = 640;
export const CT_CELL = 60;
export const CT_BOARD_X = 12;
export const CT_BOARD_Y = 60;
export const CT_BOARD_W = CT_COLS * CT_CELL;
export const CT_BOARD_H = CT_ROWS * CT_CELL;
/** The OVERDRIVE bar under the board (world units). */
export const CT_OD_BOX = { x: 12, y: CT_BOARD_Y + CT_BOARD_H + 16, w: CT_BOARD_W, h: 68 } as const;

export const CT_BG = "#07070A";
const GOLD = "#F2C75C";
const GOLD_DEEP = "#C99A2E";
const GOLD_DIM = "#7A5A1C";
const CYAN = "#4FE3FF";
const RED = "#FF4D5E";
const TEXT = "#F5F5F7";
const DIM = "#9A9AAB";
const TILE = "#15151D";
const GROOVE = "#2A2A35";
const WIRE = "#6C6C80";
const FONT = "'Archivo', system-ui, sans-serif";

/** The stage's display-only extras: the desktop key cursor. */
export interface CtView {
  cursor: { x: number; y: number } | null;
}

export function ctNewView(): CtView {
  return { cursor: null };
}

/** The tile under a world point, or null (taps outside the board). */
export function ctCellAt(x: number, y: number): { x: number; y: number } | null {
  const cx = Math.floor((x - CT_BOARD_X) / CT_CELL);
  const cy = Math.floor((y - CT_BOARD_Y) / CT_CELL);
  return ctOnBoard(cx, cy) ? { x: cx, y: cy } : null;
}

/** Whether a world point is on the OVERDRIVE bar. */
export function ctOnOverdrive(x: number, y: number): boolean {
  const b = CT_OD_BOX;
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function tickHash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

/** The point a side's wire meets the tile's edge, from the tile's centre. */
function sidePoint(side: number, h: number): [number, number] {
  return [CT_DX[side]! * h, CT_DY[side]! * h];
}

/** One wire (mask m) centred on the origin, `cell` wide. */
function strokeWire(ctx: CanvasRenderingContext2D, m: number, cell: number, colour: string, width: number): void {
  const h = cell / 2;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  if (m === CT_CROSS) {
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(0, h);
    ctx.stroke();
    // The crossing wire jumps the other with a small gap, so a cross reads as two separate wires.
    ctx.beginPath();
    ctx.moveTo(-h, 0);
    ctx.lineTo(-width * 1.1, 0);
    ctx.moveTo(width * 1.1, 0);
    ctx.lineTo(h, 0);
    ctx.stroke();
    return;
  }
  const sides = [CT_N, CT_E, CT_S, CT_W].filter((s) => (m & s) !== 0);
  if (sides.length !== 2) return;
  const [a, b] = sides as [number, number];
  const pa = sidePoint(a, h);
  const pb = sidePoint(b, h);
  if (CT_OPP[a] === b) {
    ctx.beginPath();
    ctx.moveTo(pa[0], pa[1]);
    ctx.lineTo(pb[0], pb[1]);
    ctx.stroke();
    return;
  }
  // A corner: a quarter arc round the corner the two sides share.
  const kx = pa[0] + pb[0];
  const ky = pa[1] + pb[1];
  const a0 = Math.atan2(pa[1] - ky, pa[0] - kx);
  const a1 = Math.atan2(pb[1] - ky, pb[0] - kx);
  let da = a1 - a0;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  ctx.beginPath();
  ctx.arc(kx, ky, h, a0, a0 + da, da < 0);
  ctx.stroke();
}

/** Where along its wire the pulse is drawn (world units), from its side in, side out and way through. */
export function ctPulsePoint(m: number, x: number, y: number, from: number, to: number, p: number): [number, number] {
  const h = CT_CELL / 2;
  const cx = CT_BOARD_X + (x + 0.5) * CT_CELL;
  const cy = CT_BOARD_Y + (y + 0.5) * CT_CELL;
  const f = Math.min(1, Math.max(0, p / CT_P_ONE));
  const a = sidePoint(from, h);
  const b = sidePoint(to, h);
  if (m === CT_CROSS || CT_OPP[from] === to) return [cx + a[0] + (b[0] - a[0]) * f, cy + a[1] + (b[1] - a[1]) * f];
  const kx = a[0] + b[0];
  const ky = a[1] + b[1];
  const a0 = Math.atan2(a[1] - ky, a[0] - kx);
  const a1 = Math.atan2(b[1] - ky, b[0] - kx);
  let da = a1 - a0;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  const an = a0 + da * f;
  return [cx + kx + Math.cos(an) * h, cy + ky + Math.sin(an) * h];
}

/**
 * The route the pulse would take as the board is now: the tile it heads into, then up to `more` tiles after it, and
 * where it would end (`end`: "edge" off the board, "dead" into a tile it can't enter) if that comes first.
 */
export function ctRoute(s: CtState, more: number): { cells: { x: number; y: number; from: number; to: number }[]; end: null | { x: number; y: number; kind: "edge" | "dead" } } {
  const cells: { x: number; y: number; from: number; to: number }[] = [];
  const ahead = ctAhead(s);
  if (!ahead) return { cells, end: s.pulse ? { x: s.pulse.x, y: s.pulse.y, kind: "edge" } : null };
  let x = ahead.x;
  let y = ahead.y;
  let from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
  for (let i = 0; i <= more; i++) {
    const m = s.grid[ctIndex(x, y)]!;
    if (!ctAccepts(m, from)) return { cells, end: { x, y, kind: "dead" } };
    const to = ctExitFor(m, from);
    cells.push({ x, y, from, to });
    const nx = x + CT_DX[to]!;
    const ny = y + CT_DY[to]!;
    if (!ctOnBoard(nx, ny)) return { cells, end: i < more ? { x, y, kind: "edge" } : null };
    x = nx;
    y = ny;
    from = CT_OPP[to]!;
  }
  return { cells, end: null };
}

function paintBackdrop(c: CanvasRenderingContext2D): void {
  c.fillStyle = CT_BG;
  c.fillRect(0, 0, CT_WORLD_W, CT_WORLD_H);
  // Faint circuit-board traces, fixed (a hash of the trace's index): the board sits on a PCB.
  c.save();
  c.strokeStyle = "rgba(242,199,92,0.05)";
  c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const r = tickHash(i * 7 + 3);
    const r2 = tickHash(i * 11 + 5);
    const x = Math.round(r * CT_WORLD_W);
    const y = Math.round(r2 * CT_WORLD_H);
    const len = 30 + Math.round(tickHash(i * 13 + 1) * 70);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len, y);
    c.lineTo(x + len + 14, y + 14);
    c.lineTo(x + len + 14, y + 14 + len / 2);
    c.stroke();
    c.fillStyle = "rgba(242,199,92,0.07)";
    c.beginPath();
    c.arc(x, y, 3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** The play screen's scenery round the world (the PCB carried on past the board; static). */
export const circuitScene = worldContinuedScene(`circuit-pcb:${CT_WORLD_W}x${CT_WORLD_H}`, paintBackdrop);

function drawHud(ctx: CanvasRenderingContext2D, s: CtState): void {
  // Sparks (lives) at the left.
  const total = s.lv.sparks;
  for (let i = 0; i < total; i++) {
    const on = i < s.sparks;
    const x = 24 + i * 20;
    ctx.save();
    if (on) {
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = on ? GOLD : "#2A2A33";
    ctx.beginPath();
    // A small bolt-shaped spark.
    ctx.moveTo(x + 2, 12);
    ctx.lineTo(x - 5, 25);
    ctx.lineTo(x, 25);
    ctx.lineTo(x - 2, 36);
    ctx.lineTo(x + 6, 21);
    ctx.lineTo(x + 1, 21);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  text(ctx, "SPARKS", 14, 47, 9, DIM, "left", 800);
  // Fresh tiles in the middle, the streak at the right.
  text(ctx, String(s.fresh), CT_WORLD_W / 2, 22, 24, GOLD, "center", 900);
  text(ctx, "FRESH TILES", CT_WORLD_W / 2, 47, 9, DIM, "center", 800);
  text(ctx, `×${s.streak}`, CT_WORLD_W - 14, 22, 20, s.streak >= 8 ? CYAN : TEXT, "right", 900);
  text(ctx, "STREAK", CT_WORLD_W - 14, 47, 9, DIM, "right", 800);
}

function drawOverdrive(ctx: CanvasRenderingContext2D, s: CtState): void {
  const b = CT_OD_BOX;
  if (s.ended) {
    // The run is over: the bar shows what overdrive earned, dimmed (no "hold" on a finished board).
    ctx.save();
    rrect(ctx, b.x, b.y, b.w, b.h, 16);
    ctx.fillStyle = "#15130C";
    ctx.fill();
    ctx.strokeStyle = "rgba(242,199,92,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    text(ctx, "RUN OVER", b.x + b.w / 2, b.y + b.h / 2 - 9, 18, GOLD, "center", 900);
    text(ctx, `${s.odFresh} fresh tile${s.odFresh === 1 ? "" : "s"} in overdrive`, b.x + b.w / 2, b.y + b.h / 2 + 14, 11, DIM, "center", 800);
    return;
  }
  const on = s.od === 1;
  ctx.save();
  rrect(ctx, b.x, b.y, b.w, b.h, 16);
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  g.addColorStop(0, on ? "#FFF0C4" : "#2A220F");
  g.addColorStop(1, on ? GOLD : "#1A160B");
  ctx.fillStyle = g;
  ctx.fill();
  if (on) {
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 22;
  }
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  const speed = ctSpeedMilli(s.lv, s.tick) * (on ? 19 : 10);
  text(ctx, on ? "OVERDRIVE" : "HOLD FOR OVERDRIVE", b.x + b.w / 2, b.y + b.h / 2 - 9, 18, on ? "#1A1405" : GOLD, "center", 900);
  text(ctx, `${(speed / 10_000).toFixed(1)} tiles a second${on ? " · 1.9×" : ""}`, b.x + b.w / 2, b.y + b.h / 2 + 14, 11, on ? "#3A2C08" : DIM, "center", 800);
}

/** Draws the whole world at its own size (the stage scales the canvas). */
export function drawCircuit(ctx: CanvasRenderingContext2D, s: CtState, _size: CanvasSize, view?: CtView): void {
  const cell = CT_CELL;
  ctx.save();
  paintBackdrop(ctx);
  // The board's frame (gold while overdrive is held).
  rrect(ctx, CT_BOARD_X - 6, CT_BOARD_Y - 6, CT_BOARD_W + 12, CT_BOARD_H + 12, 12);
  ctx.fillStyle = "#0E0E14";
  ctx.fill();
  ctx.strokeStyle = s.od ? "rgba(242,199,92,0.65)" : "#22222B";
  ctx.lineWidth = 2;
  ctx.stroke();

  const route = ctRoute(s, 2);
  const ahead = route.cells[0] ?? null;
  const burnAge = s.burnTick >= 0 ? s.tick - s.burnTick : 9999;

  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      const i = ctIndex(x, y);
      const m = s.grid[i]!;
      const px = CT_BOARD_X + x * cell;
      const py = CT_BOARD_Y + y * cell;
      const inPulse = s.pulse && s.pulse.x === x && s.pulse.y === y;
      const isAhead = (ahead && ahead.x === x && ahead.y === y) || (!ahead && !s.pulse && s.src.x === x && s.src.y === y);
      rrect(ctx, px + 2, py + 2, cell - 4, cell - 4, 8);
      ctx.fillStyle = isAhead ? "rgba(242,199,92,0.10)" : TILE;
      ctx.fill();
      if (isAhead) {
        ctx.strokeStyle = "rgba(242,199,92,0.85)";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (inPulse) {
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (burnAge < 40 && s.burnX === x && s.burnY === y) {
        rrect(ctx, px + 2, py + 2, cell - 4, cell - 4, 8);
        ctx.fillStyle = `rgba(255,77,94,${0.55 * (1 - burnAge / 40)})`;
        ctx.fill();
      }
      ctx.save();
      ctx.translate(px + cell / 2, py + cell / 2);
      const turnedAge = s.turned[i]! >= 0 ? s.tick - s.turned[i]! : 99;
      // A turn eases in over 6 ticks (display only; the sim turned it at once).
      if (turnedAge < 6) ctx.rotate((-Math.PI / 2) * (1 - turnedAge / 6) ** 2);
      strokeWire(ctx, m, cell, GROOVE, cell * 0.2);
      const spentAt = s.spent[i]!;
      if (spentAt >= 0) {
        const age = (s.tick - spentAt) / s.lv.fadeTicks;
        const late = age > 0.7 && Math.floor(s.tick / 6) % 2 === 1;
        ctx.globalAlpha = Math.max(0.2, 1 - age * 0.8);
        ctx.shadowColor = GOLD;
        ctx.shadowBlur = Math.max(0, 10 * (1 - age * 2));
        strokeWire(ctx, m, cell, late ? GOLD_DIM : GOLD_DEEP, cell * 0.12);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      } else {
        const laidAge = s.laid[i]! >= 0 ? s.tick - s.laid[i]! : 99;
        strokeWire(ctx, m, cell, laidAge < 24 ? `rgba(245,240,230,${0.55 + 0.45 * (1 - laidAge / 24)})` : WIRE, cell * 0.1);
      }
      ctx.restore();
    }

  // The route preview: the two tiles after the one the pulse heads into, faint, and a red mark where it would end.
  ctx.save();
  ctx.setLineDash([5, 6]);
  for (let k = 1; k < route.cells.length; k++) {
    const c = route.cells[k]!;
    ctx.save();
    ctx.translate(CT_BOARD_X + (c.x + 0.5) * cell, CT_BOARD_Y + (c.y + 0.5) * cell);
    ctx.globalAlpha = k === 1 ? 0.55 : 0.3;
    strokeWire(ctx, c.from | c.to, cell, GOLD, 2);
    ctx.restore();
  }
  ctx.restore();
  if (route.end && (s.pulse || s.wait > 0)) {
    const e = route.end;
    const pulseT = (s.tick % 30) / 30;
    rrect(ctx, CT_BOARD_X + e.x * cell + 4, CT_BOARD_Y + e.y * cell + 4, cell - 8, cell - 8, 7);
    ctx.strokeStyle = `rgba(255,77,94,${0.45 + 0.4 * (pulseT < 0.5 ? pulseT * 2 : 2 - pulseT * 2)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // The waiting source: a gold orb on the edge and its countdown.
  if (!s.pulse && !s.ended) {
    const sx = CT_BOARD_X + (s.src.x + 0.5) * cell + CT_DX[s.src.side]! * (cell / 2 + 2);
    const sy = CT_BOARD_Y + (s.src.y + 0.5) * cell + CT_DY[s.src.side]! * (cell / 2 + 2);
    const k = 0.6 + 0.4 * Math.sin(s.tick / 4);
    ctx.save();
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 18;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(sx, sy, 5 + k * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const lx = sx + (CT_DX[s.src.side] === 0 ? (s.src.x >= CT_COLS - 1 ? -20 : 20) : 0);
    const ly = sy + (CT_DX[s.src.side] === 0 ? 0 : s.src.y === 0 ? 16 : -16);
    text(ctx, (s.wait / 60).toFixed(1), lx, ly, 12, GOLD, "center", 900);
  }

  // The pulse.
  if (s.pulse) {
    const m = s.grid[ctIndex(s.pulse.x, s.pulse.y)]!;
    const [qx, qy] = ctPulsePoint(m, s.pulse.x, s.pulse.y, s.pulse.from, s.pulse.to, s.pulse.p);
    ctx.save();
    ctx.shadowColor = s.od ? "#FFFFFF" : GOLD;
    ctx.shadowBlur = s.od ? 30 : 20;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(qx, qy, cell * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(qx, qy, cell * 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Overdrive sparks round the pulse (a hash of the tick: the same every time this state is drawn).
    if (s.od) {
      ctx.fillStyle = "#FFE08A";
      for (let j = 0; j < 4; j++) {
        const a = tickHash(s.tick * 4 + j) * Math.PI * 2;
        const d = 8 + tickHash(s.tick * 4 + j + 97) * 9;
        ctx.fillRect(qx + Math.cos(a) * d - 1.5, qy + Math.sin(a) * d - 1.5, 3, 3);
      }
    }
    ctx.restore();
  }

  // The desktop key cursor.
  if (view?.cursor) {
    const c = view.cursor;
    ctx.save();
    ctx.setLineDash([4, 4]);
    rrect(ctx, CT_BOARD_X + c.x * cell + 1, CT_BOARD_Y + c.y * cell + 1, cell - 2, cell - 2, 9);
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // A streak's milestone (every 8 fresh tiles) and a burn-out's banner.
  const sinceFresh = s.freshTick >= 0 ? s.tick - s.freshTick : 9999;
  if (s.streak > 0 && s.streak % 8 === 0 && sinceFresh < 50) {
    ctx.globalAlpha = 1 - sinceFresh / 50;
    text(ctx, `STREAK ${s.streak}`, CT_WORLD_W / 2, CT_BOARD_Y + cell * 1.2, 20, CYAN, "center", 900);
    ctx.globalAlpha = 1;
  }
  if (burnAge < 70) {
    const why = s.burnCause === CT_BURN_EDGE ? "OFF THE BOARD" : s.burnCause === CT_BURN_DEAD_END ? "DEAD END" : s.burnCause === CT_BURN_SOURCE ? "DEAD END AT THE SOURCE" : "";
    ctx.globalAlpha = Math.min(1, (70 - burnAge) / 20);
    const y = CT_BOARD_Y + CT_BOARD_H * 0.45;
    rrect(ctx, CT_WORLD_W / 2 - 150, y - 34, 300, 64, 14);
    ctx.fillStyle = "rgba(7,7,10,0.88)";
    ctx.fill();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, s.sparks > 0 ? `BURNT OUT · ${s.sparks} LEFT` : "CIRCUIT DEAD", CT_WORLD_W / 2, y - 10, 20, RED, "center", 900);
    text(ctx, why, CT_WORLD_W / 2, y + 14, 11, DIM, "center", 800);
    ctx.globalAlpha = 1;
  }
  if (s.ended === 1) {
    const y = CT_BOARD_Y + CT_BOARD_H * 0.45;
    rrect(ctx, CT_WORLD_W / 2 - 130, y - 28, 260, 56, 14);
    ctx.fillStyle = "rgba(7,7,10,0.88)";
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, "STILL LIVE AT THE BUZZER", CT_WORLD_W / 2, y, 15, GOLD, "center", 900);
  }
  // The red edge flash of a burn-out.
  if (burnAge < 24) {
    ctx.strokeStyle = `rgba(255,77,94,${0.6 * (1 - burnAge / 24)})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, CT_WORLD_W - 8, CT_WORLD_H - 8);
  }
  // The round's progress along the top.
  ctx.fillStyle = "#1B1B23";
  ctx.fillRect(0, 0, CT_WORLD_W, 3);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, (CT_WORLD_W * Math.min(s.tick, CT_RUN_TICKS)) / CT_RUN_TICKS, 3);
  drawHud(ctx, s);
  drawOverdrive(ctx, s);
  ctx.restore();
}

/** The game at a level with its art (the stage, stills and the reveal's picture draw through it). */
export function circuitArtGame(view?: CtView, level?: Level | null): ArcadeGame<CtState, ArcadeInputEvent | null> {
  return { ...circuitGameFor(level), draw: (ctx, state, size) => drawCircuit(ctx, state, size, view) };
}

/* ============================== The reveal's run picture ============================== */

/** The run picture's world: the board and its frame, cropped from the play world (round 2, Dec 2026). */
export const CT_RUN_PAD = 12;
export const CT_RUN_W = CT_BOARD_W + CT_RUN_PAD * 2;
export const CT_RUN_H = CT_BOARD_H + CT_RUN_PAD * 2;

/** What the run picture draws (circuitTrace.ts builds it from the stored run). */
export interface CtRunPicture {
  /** The final board. */
  state: CtState;
  steps: readonly { x: number; y: number; from: number; to: number; fresh: boolean; od: boolean }[];
  burns: readonly { x: number; y: number; cause: number; side?: number }[];
  sources: readonly { x: number; y: number; side: number }[];
}

const OD_GOLD = "#FFE7A0";

/**
 * The reveal's picture of a run: the final board as the stage draws it, dimmed, with every tile the pulse ran lit along
 * the wire it took (loops over used wire in cyan, fresh tiles in gold, overdrive stretches in a brighter, hotter gold),
 * each source a gold orb on the edge, and each burn-out a red mark at its cell. Drawn in run-picture units
 * (CT_RUN_W × CT_RUN_H); the caller scales.
 */
export function paintCircuitRun(ctx: CanvasRenderingContext2D, run: CtRunPicture): void {
  const cell = CT_CELL;
  const ox = CT_RUN_PAD - CT_BOARD_X;
  const oy = CT_RUN_PAD - CT_BOARD_Y;
  const s = run.state;
  ctx.save();
  ctx.fillStyle = CT_BG;
  ctx.fillRect(0, 0, CT_RUN_W, CT_RUN_H);
  ctx.translate(ox, oy);
  rrect(ctx, CT_BOARD_X - 6, CT_BOARD_Y - 6, CT_BOARD_W + 12, CT_BOARD_H + 12, 12);
  ctx.fillStyle = "#0E0E14";
  ctx.fill();
  ctx.strokeStyle = "rgba(242,199,92,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const centre = (x: number, y: number): [number, number] => [CT_BOARD_X + (x + 0.5) * cell, CT_BOARD_Y + (y + 0.5) * cell];
  // The final board, quiet: tiles and their grooves, the wire faint.
  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      const px = CT_BOARD_X + x * cell;
      const py = CT_BOARD_Y + y * cell;
      rrect(ctx, px + 2, py + 2, cell - 4, cell - 4, 8);
      ctx.fillStyle = TILE;
      ctx.fill();
      const [cx, cy] = centre(x, y);
      ctx.save();
      ctx.translate(cx, cy);
      strokeWire(ctx, s.grid[ctIndex(x, y)]!, cell, GROOVE, cell * 0.2);
      ctx.globalAlpha = 0.45;
      strokeWire(ctx, s.grid[ctIndex(x, y)]!, cell, WIRE, cell * 0.08);
      ctx.restore();
    }
  // The tiles the pulse ran: loops first, then fresh wire, then overdrive on top.
  const layers: { pick: (st: CtRunPicture["steps"][number]) => boolean; colour: string; width: number; glow: number; glowColour: string; alpha: number }[] = [
    { pick: (st) => !st.fresh, colour: CYAN, width: cell * 0.07, glow: 4, glowColour: CYAN, alpha: 0.75 },
    { pick: (st) => st.fresh && !st.od, colour: GOLD_DEEP, width: cell * 0.11, glow: 3, glowColour: GOLD, alpha: 1 },
    { pick: (st) => st.fresh && st.od, colour: OD_GOLD, width: cell * 0.15, glow: 16, glowColour: GOLD, alpha: 1 },
  ];
  for (const layer of layers) {
    for (const st of run.steps) {
      if (!layer.pick(st)) continue;
      const [cx, cy] = centre(st.x, st.y);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = layer.alpha;
      ctx.shadowColor = layer.glowColour;
      ctx.shadowBlur = layer.glow;
      strokeWire(ctx, st.from | st.to, cell, layer.colour, layer.width);
      ctx.restore();
    }
  }
  // Overdrive's hot white core along its stretches.
  for (const st of run.steps) {
    if (!st.fresh || !st.od) continue;
    const [cx, cy] = centre(st.x, st.y);
    ctx.save();
    ctx.translate(cx, cy);
    strokeWire(ctx, st.from | st.to, cell, "#FFFFFF", cell * 0.05);
    ctx.restore();
  }
  // Each source the pulse was released from: a gold orb on the board's edge.
  for (const src of run.sources) {
    const [cx, cy] = centre(src.x, src.y);
    const sx = cx + CT_DX[src.side]! * (cell / 2 + 2);
    const sy = cy + CT_DY[src.side]! * (cell / 2 + 2);
    ctx.save();
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 12;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Each burn-out: a red ring and cross at its cell.
  for (const b of run.burns) {
    const px = CT_BOARD_X + b.x * cell;
    const py = CT_BOARD_Y + b.y * cell;
    const [cx, cy] = centre(b.x, b.y);
    ctx.save();
    rrect(ctx, px + 3, py + 3, cell - 6, cell - 6, 8);
    ctx.fillStyle = "rgba(255,77,94,0.18)";
    ctx.fill();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 3;
    ctx.shadowColor = RED;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = RED;
    ctx.fill();
    ctx.strokeStyle = TEXT;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 6);
    ctx.lineTo(cx + 6, cy + 6);
    ctx.moveTo(cx + 6, cy - 6);
    ctx.lineTo(cx - 6, cy + 6);
    ctx.stroke();
    // Off the board: an arrow out of the edge it left by.
    if (b.cause === CT_BURN_EDGE) {
      const side = b.side || ([CT_N, CT_E, CT_S, CT_W].find((sd) => !ctOnBoard(b.x + CT_DX[sd]!, b.y + CT_DY[sd]!)) ?? CT_N);
      const ex = cx + CT_DX[side]! * (cell / 2 + 4);
      const ey = cy + CT_DY[side]! * (cell / 2 + 4);
      ctx.strokeStyle = RED;
      ctx.beginPath();
      ctx.moveTo(cx + CT_DX[side]! * 16, cy + CT_DY[side]! * 16);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

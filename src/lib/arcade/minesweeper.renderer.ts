/**
 * Minesweeper's art (display only; never imported by the sim or the server). A slate board in a dark metal frame with
 * corner screws over a faint hexagon background; covered squares bevelled (light on top, shadow below), revealed ones
 * recessed; numbers in their own colours with a soft glow; red pennant flags; a gold ripple on the last square
 * revealed (a wide one when the board is cleared). The board is painted into a device layer keyed on the squares'
 * states, so a frame is one blit plus the moving effects.
 */
import { drawHudPillRow } from "./hudPill.renderer";
import { deviceLayer } from "./cache.renderer";
import { arcadeFx } from "./arcadeFx.renderer";
import { MINESWEEPER_FX } from "./arcadeFxGames.renderer";
import { reducedMotion } from "./art.renderer";
import { TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent, type CanvasSize } from "./engine";
import {
  minesCleared,
  minesweeperGameFor,
  MINES_BOOM,
  MINES_CELL,
  minesCountFor,
  minesProgress,
  MINES_FLAG,
  MINES_FRAME,
  MINES_HIDDEN,
  MINES_OPEN,
  minesCellX,
  minesCellY,
  minesGeoFor,
  type MinesGeo,
  type MinesState,
} from "./minesweeper";
import { logicSpritesReady } from "./logicArt.renderer";
import { hudInWorld } from "./hudPlacement";
import {
  MINES_BANNER_AT,
  MINES_JUDGE_AT,
  minesFinishPlan,
  minesViewCellRect,
  minesViewGeo,
  type MinesFinishKind,
  type MinesViewGeo,
} from "./minesweeperView";

/**
 * Spotlight (the polish plan's art rule 4 and its row E2.2, A2, 21 Nov 2026; display only): the world's blacks lifted
 * to the Logic category's deep teal, light raised squares (the re-rendered mine-raised sprite), opened squares in the
 * navy surface (--jz-surface-2) with a 1 px lighter top edge, numbers in the Logic palette (1 cyan, 2 green, 3 orange,
 * 4 pink) and a mine a red disc with a black cross. Every piece inside its own cell, as before.
 */
export const MINES_ART = {
  bg: "#0C2826",
  hex: "rgba(46, 211, 183, 0.08)",
  frameHi: "#3F7A72",
  frame: "#1C4440",
  frameLo: "#0F2A27",
  screw: "#9FC9C1",
  slate: "#16302E",
  // The redesign's lit cream tiles (Joe's round 3, 14 Dec 2026): a warm white top, cream body, a darker foot and ledge.
  cover: "#EEE9DD",
  coverHi: "#FFFDF6",
  coverLo: "#DCD5C5",
  coverLedge: "#A9A291",
  // Dug squares: deep navy, darker at the top where the shadow falls.
  open: "#222B48",
  openTop: "#18203A",
  openHi: "#33406A",
  openLo: "#161D33",
  mine: "#E8414A",
  mineCross: "#0B0D11",
  flag: "#FF3B3B",
  pole: "#D9DDE2",
  boom: "#8E2424",
  gold: "#F2C75C",
  goldDeep: "#B8892E",
  chip: "rgba(20, 24, 30, 0.92)",
  chipEdge: "rgba(255, 255, 255, 0.12)",
  text: "#F3F1EC",
  muted: "#AEB6C0",
};

/** Number colours 1–8, each distinct: the Logic palette (1 cyan, 2 green, 3 orange, 4 pink), then violet, gold, white, grey. */
export const MINES_NUMBER_COLOURS = ["", "#45D6F0", "#5CE08A", "#FF9A3D", "#FF6FB5", "#B79BFF", "#F2C75C", "#F5F5F5", "#B7C0CA"];

const FONT = "800 22px Archivo, 'Duelz Mono', system-ui, sans-serif";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The faint hexagon background over the whole world. */
export function paintMinesHexes(ctx: CanvasRenderingContext2D, w: number, h: number, colour = MINES_ART.hex): void {
  const r = 14;
  const dx = r * Math.sqrt(3);
  const dy = r * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let row = -1; row * dy < h + r; row++) {
    for (let col = -1; col * dx < w + dx; col++) {
      const cx = col * dx + (row % 2 ? dx / 2 : 0);
      const cy = row * dy;
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
  }
  ctx.stroke();
}

function screw(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const g = ctx.createRadialGradient(x - 1.5, y - 1.5, 0.5, x, y, 5);
  g.addColorStop(0, "#C9CED5");
  g.addColorStop(1, "#4A5059");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 2.6, y + 1.6);
  ctx.lineTo(x + 2.6, y - 1.6);
  ctx.stroke();
}

/** The dark metal frame with its corner screws, round the board. */
export function paintMinesFrame(ctx: CanvasRenderingContext2D, g: MinesGeo = minesGeoFor(1)): void {
  const x = g.boardX - MINES_FRAME;
  const y = g.boardY - MINES_FRAME;
  const w = g.boardW + 2 * MINES_FRAME;
  const h = g.boardH + 2 * MINES_FRAME;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, MINES_ART.frameHi);
  grad.addColorStop(0.08, MINES_ART.frame);
  grad.addColorStop(1, MINES_ART.frameLo);
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 8);
  ctx.stroke();
  ctx.fillStyle = MINES_ART.slate;
  ctx.fillRect(g.boardX - 2, g.boardY - 2, g.boardW + 4, g.boardH + 4);
  const s = MINES_FRAME / 2;
  screw(ctx, x + s, y + s);
  screw(ctx, x + w - s, y + s);
  screw(ctx, x + s, y + h - s);
  screw(ctx, x + w - s, y + h - s);
}

export { MINES_DEFUSE_TICKS } from "./minesweeperFx";
import { MINES_DEFUSE_TICKS } from "./minesweeperFx";

/** A tapped number whose flags don't add up yet gives a tiny shake (Logic overhaul 1; display only, set by the stage). */
let nudge: { cell: number; at: number } = { cell: -1, at: 0 };
const NUDGE_TICKS = 18;
export function setMinesNudge(cell: number, tick: number): void {
  nudge = { cell, at: tick };
}

/** The Logic overhaul's rendered pieces (Minefield A: raised silver stone, recessed slate, an iron mine, a cloth flag). */
export const MINES_SPRITES = ["mine-raised", "mine-open", "mine-mine", "mine-flag"] as const;

/**
 * A covered square (the Logic redesign, Joe's round 3, 14 Dec 2026: today's cream tiles, upgraded): raised, lit from
 * above, a darker ledge under it, a bright top edge and a soft gloss. `h` defaults to the width (the live board's
 * squares may be up to 1.25× taller). Drawn in code, inside its own square.
 */
export function paintMinesCover(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, h = size): void {
  const w = size;
  const r = Math.max(2, w * 0.11);
  ctx.save();
  ctx.fillStyle = MINES_ART.coverLedge;
  roundRect(ctx, x + 1, y + 1.5, w - 2, h - 2, r);
  ctx.fill();
  const g = ctx.createLinearGradient(0, y + 1, 0, y + h - 3.5);
  g.addColorStop(0, MINES_ART.coverHi);
  g.addColorStop(0.55, MINES_ART.cover);
  g.addColorStop(1, MINES_ART.coverLo);
  ctx.fillStyle = g;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 3.5, r);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, x + 2.5, y + 2, w - 5, 1.4, 0.7);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  roundRect(ctx, x + 3, y + 3, w - 6, h * 0.36, Math.max(1.5, r - 1));
  ctx.fill();
  ctx.restore();
}

/** A revealed square: dug into the slate, a shadow along its top and a faint lighter foot. */
export function paintMinesOpen(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, h = size): void {
  const w = size;
  ctx.save();
  const g = ctx.createLinearGradient(0, y + 1, 0, y + h - 1);
  g.addColorStop(0, MINES_ART.openTop);
  g.addColorStop(1, MINES_ART.open);
  ctx.fillStyle = g;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(1.5, w * 0.08));
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  roundRect(ctx, x + 1, y + 1, w - 2, Math.max(2, w * 0.08), 1.5);
  ctx.fill();
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = MINES_ART.openHi;
  ctx.fillRect(x + 2, y + h - 2.5, w - 4, 1);
  ctx.restore();
}

/** A number in its colour, heavy, with a dark drop under it so it reads on the slate. */
export function paintMinesNumber(ctx: CanvasRenderingContext2D, n: number, cx: number, cy: number, size = MINES_CELL): void {
  if (n <= 0 || n > 8) return;
  const fs = Math.max(12, Math.round(size * 0.66));
  ctx.save();
  ctx.font = FONT.replace("800 22px", `900 ${fs}px`);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillText(String(n), cx, cy + size * 0.03 + Math.max(1, size / 36));
  ctx.fillStyle = MINES_NUMBER_COLOURS[n]!;
  ctx.fillText(String(n), cx, cy + size * 0.03);
  ctx.restore();
}

/**
 * A pennant on a pale pole with its foot and a soft shadow (red; `gold` on the win). Drawn round the square's centre,
 * inside it, `dy` lifting it (the flag dropping in), `alpha` fading it.
 */
export function paintMinesFlag(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, alpha = 1, h = size, gold = false, dy = 0): void {
  if (alpha <= 0) return;
  const u = size / 36;
  const cx = x + size / 2;
  const cy = y + h / 2 - 1 + dy;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = "rgba(60,40,20,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx - u, y + h / 2 + 10 * u, 8 * u, 2 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gold ? MINES_ART.goldDeep : "#C9CED6";
  roundRect(ctx, cx - 6 * u, cy + 8 * u, 11 * u, 2.6 * u, 1);
  ctx.fill();
  const pole = ctx.createLinearGradient(cx - 2 * u, 0, cx + 0.4 * u, 0);
  pole.addColorStop(0, gold ? "#E7C46A" : "#F3F5F8");
  pole.addColorStop(1, gold ? MINES_ART.goldDeep : "#A9B0BB");
  ctx.fillStyle = pole;
  roundRect(ctx, cx - 2 * u, cy - 11 * u, 2.4 * u, 20 * u, 1);
  ctx.fill();
  const cloth = ctx.createLinearGradient(cx, cy - 11 * u, cx + 11 * u, cy - 0.5 * u);
  cloth.addColorStop(0, gold ? "#FFF1C2" : "#FF6A6A");
  cloth.addColorStop(1, gold ? "#D9AB4F" : "#D81F2A");
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(cx + 0.4 * u, cy - 11 * u);
  ctx.lineTo(cx + 11 * u, cy - 6 * u);
  ctx.lineTo(cx + 0.4 * u, cy - 0.5 * u);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha *= 0.35;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(cx + 0.4 * u, cy - 11 * u);
  ctx.lineTo(cx + 7 * u, cy - 7.8 * u);
  ctx.lineTo(cx + 0.4 * u, cy - 7 * u);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A mine: today's red disc with its black cross, given a lit dome and a glint. */
export function paintMinesMine(ctx: CanvasRenderingContext2D, cx: number, cy: number, size = MINES_CELL): void {
  const r = size * 0.29;
  const k = r * 0.55;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.arc(cx, cy + size * 0.03, r, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, "#FF8A8F");
  g.addColorStop(0.5, MINES_ART.mine);
  g.addColorStop(1, "#8E1C24");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = MINES_ART.mineCross;
  ctx.lineWidth = Math.max(2, size * 0.085);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - k, cy - k);
  ctx.lineTo(cx + k, cy + k);
  ctx.moveTo(cx + k, cy - k);
  ctx.lineTo(cx - k, cy + k);
  ctx.stroke();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.38, cy - r * 0.45, r * 0.32, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * A mine that was hit (it cost 5 and play went on): the square blown open, a scorched bowl with a jagged rim and the
 * spent mine in it, its last ember. Seeded by the square, so it never flickers. Inside its own square.
 */
export function paintMinesCrater(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, h = size, seed = 0): void {
  const w = size;
  const cx = x + w / 2;
  const cy = y + h / 2;
  let rs = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => {
    rs = (Math.imul(rs ^ (rs >>> 15), 2246822519) + 0x6d2b79f5) >>> 0;
    return (rs % 10000) / 10000;
  };
  ctx.save();
  const scorch = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7);
  scorch.addColorStop(0, "#7A2A14");
  scorch.addColorStop(0.6, "#4A1810");
  scorch.addColorStop(1, "#2A1012");
  ctx.fillStyle = scorch;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 3);
  ctx.fill();
  ctx.strokeStyle = "#1A0A0A";
  ctx.lineWidth = 1.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = rnd() * Math.PI * 2;
    ctx.moveTo(cx + Math.cos(a) * w * 0.4, cy + Math.sin(a) * w * 0.4);
    ctx.lineTo(cx + Math.cos(a + 0.2) * w * 0.49, cy + Math.sin(a + 0.2) * w * 0.49);
  }
  ctx.stroke();
  const bowl = ctx.createRadialGradient(cx, cy + w * 0.05, 0, cx, cy, w * 0.44);
  bowl.addColorStop(0, "#0A0507");
  bowl.addColorStop(0.7, "#231012");
  bowl.addColorStop(1, "#5A2A22");
  ctx.fillStyle = bowl;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = w * (i % 2 ? 0.34 : 0.43) * (0.92 + rnd() * 0.12);
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#FF8A3D";
  ctx.lineWidth = 1.6;
  ctx.lineJoin = "round";
  ctx.stroke();
  const k = w * 0.08;
  const my = cy + w * 0.04;
  ctx.fillStyle = "#1B1D22";
  ctx.strokeStyle = "#3A3F48";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, my, w * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = MINES_ART.mine;
  ctx.lineWidth = Math.max(1.6, w * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx - k, my - k);
  ctx.lineTo(cx + k, my + k);
  ctx.moveTo(cx + k, my - k);
  ctx.lineTo(cx - k, my + k);
  ctx.stroke();
  ctx.restore();
}

/** At the buzzer, a flag judged: ringed gold on a mine, struck through on a safe square. */
function paintFlagJudged(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, onMine: boolean, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = "round";
  if (onMine) {
    ctx.strokeStyle = MINES_ART.gold;
    ctx.lineWidth = Math.max(2, w / 13);
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2 - 1, w * 0.41, Math.min(h, w * 1.1) * 0.41, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#C8243C";
    ctx.lineWidth = Math.max(2.5, w / 11);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y + h * 0.18);
    ctx.lineTo(x + w * 0.82, y + h * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function paintBoard(ctx: CanvasRenderingContext2D, s: MinesState, over: boolean): void {
  const g = minesGeoFor(s.rev);
  ctx.fillStyle = MINES_ART.bg;
  ctx.fillRect(0, 0, g.worldW, g.worldH);
  paintMinesHexes(ctx, g.worldW, g.worldH);
  paintMinesFrame(ctx, g);
  for (let cell = 0; cell < g.cells; cell++) {
    const x = minesCellX(cell, g);
    const y = minesCellY(cell, g);
    const v = s.open[cell];
    if (v === MINES_OPEN) {
      paintMinesOpen(ctx, x, y);
      paintMinesNumber(ctx, s.nums[cell]!, x + MINES_CELL / 2, y + MINES_CELL / 2);
    } else if (v === MINES_BOOM) {
      paintMinesCrater(ctx, x, y, MINES_CELL, MINES_CELL, cell);
    } else {
      paintMinesCover(ctx, x, y);
      if (v === MINES_FLAG) paintMinesFlag(ctx, x, y);
      // At the end (the reveal's summary of the run, Logic overhaul 1): a flag on a mine is ringed gold, a flag on a
      // safe square struck through in red.
      if (over && v === MINES_FLAG) paintFlagJudged(ctx, x, y, MINES_CELL, MINES_CELL, Boolean(s.mines[cell]));
      // At the buzzer the mines still hidden are shown (the board is never played on again).
      if (over && v === MINES_HIDDEN && s.mines[cell]) {
        ctx.save();
        ctx.globalAlpha = 0.92;
        paintMinesMine(ctx, x + MINES_CELL / 2, y + MINES_CELL / 2);
        ctx.restore();
      }
    }
  }
}

/**
 * The HUD's figures (Logic review, 15 Nov 2026; display only): the safe squares beyond the free opening, as the reveal
 * counts them ("33 of 87"), and the mines less the flags placed (a mine hit no longer counts as one found).
 */
export function minesHudFigures(s: Pick<MinesState, "open" | "revealed" | "opening" | "rev">): { safe: string; cleared: boolean; minesLeft: number } {
  let flags = 0;
  const cells = minesGeoFor(s.rev).cells;
  for (let i = 0; i < cells; i++) if (s.open[i] === MINES_FLAG) flags += 1;
  const { got, of } = minesProgress(s);
  return { safe: `${got}/${of}`, cleared: got >= of, minesLeft: minesCountFor(s.rev) - flags };
}

/** The HUD chips across the top: safe squares (beyond the opening), mines less flags placed, and mines hit. */
function paintHud(ctx: CanvasRenderingContext2D, s: MinesState): void {
  const f = minesHudFigures(s);
  // Pill chips (3 Nov 2026), the main count (safe squares) top left.
  drawHudPillRow(ctx, 10, 8, [
    { label: "Safe", value: f.safe, opts: { gold: f.cleared } },
    { label: "Mines", value: String(f.minesLeft) },
    { label: "Hits", value: String(s.hits), opts: { alert: s.hits > 0 } },
  ]);
}

/** The board, the HUD and the moving effects, under the shared success layer (MINESWEEPER_FX). */
export function drawMinesweeper(ctx: CanvasRenderingContext2D, s: MinesState, size: CanvasSize): void {
  arcadeFx(ctx, MINESWEEPER_FX, s, () => drawMinesWorld(ctx, s), size);
}

function drawMinesWorld(ctx: CanvasRenderingContext2D, s: MinesState): void {
  const g = minesGeoFor(s.rev);
  const over = minesCleared(s) || s.tick >= g.runTicks;
  const key = `mines|${s.seed}|${over ? 1 : 0}|${logicSpritesReady(MINES_SPRITES) ? 1 : 0}|${s.open.join("")}`;
  deviceLayer(ctx, key, (c) => paintBoard(c, s, over));
  paintHud(ctx, s);
  const still = reducedMotion();
  // A gold ripple on the last square revealed (a wide one on the square that clears the board).
  if (s.lastOpen >= 0) {
    const cleared = minesCleared(s) && s.clearedTick === s.lastOpenTick;
    const life = cleared ? TICKS_PER_SECOND * 1.4 : TICKS_PER_SECOND * 0.55;
    const age = s.tick - s.lastOpenTick;
    if (age >= 0 && age < life) {
      const k = age / life;
      const cx = minesCellX(s.lastOpen, g) + MINES_CELL / 2;
      const cy = minesCellY(s.lastOpen, g) + MINES_CELL / 2;
      ctx.save();
      ctx.strokeStyle = MINES_ART.gold;
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.lineWidth = cleared ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, still ? MINES_CELL * 0.45 : MINES_CELL * (0.35 + k * (cleared ? 6 : 0.9)), 0, Math.PI * 2);
      ctx.stroke();
      if (cleared && !still) {
        ctx.globalAlpha = (1 - k) * 0.5;
        ctx.beginPath();
        ctx.arc(cx, cy, MINES_CELL * (0.2 + k * 3.5), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // A number tapped too early shakes (its square redrawn, the number swaying a couple of pixels and settling).
  if (nudge.cell >= 0 && s.open[nudge.cell] === MINES_OPEN) {
    const age = s.tick - nudge.at;
    if (age >= 0 && age < NUDGE_TICKS) {
      const x = minesCellX(nudge.cell, g), y = minesCellY(nudge.cell, g);
      const dx = still ? 0 : Math.sin(age * 1.4) * 2.2 * (1 - age / NUDGE_TICKS);
      paintMinesOpen(ctx, x, y);
      paintMinesNumber(ctx, s.nums[nudge.cell]!, x + MINES_CELL / 2 + dx, y + MINES_CELL / 2);
    }
  }
  // The clear (Logic overhaul 1): the mines still hidden are defused one by one, out from the last square opened, each
  // shown under a fading gold ring (display only; the run is already decided).
  if (minesCleared(s) && s.clearedTick > 0) {
    const age = s.tick - s.clearedTick;
    const at = s.lastOpen >= 0 ? s.lastOpen : 0;
    const ax = minesCellX(at, g), ay = minesCellY(at, g);
    const hidden: number[] = [];
    for (let cell = 0; cell < g.cells; cell++) if (s.mines[cell] && s.open[cell] !== MINES_BOOM) hidden.push(cell);
    hidden.sort((p, q) => Math.hypot(minesCellX(p, g) - ax, minesCellY(p, g) - ay) - Math.hypot(minesCellX(q, g) - ax, minesCellY(q, g) - ay));
    const shown = still ? hidden.length : Math.min(hidden.length, Math.floor(age / MINES_DEFUSE_TICKS) + 1);
    for (let i = 0; i < shown; i++) {
      const cell = hidden[i]!;
      const cx = minesCellX(cell, g) + MINES_CELL / 2;
      const cy = minesCellY(cell, g) + MINES_CELL / 2;
      const since = still ? 99 : age - i * MINES_DEFUSE_TICKS;
      ctx.save();
      ctx.globalAlpha = 0.85;
      paintMinesMine(ctx, cx, cy, MINES_CELL * 0.8);
      if (since < 24) {
        ctx.globalAlpha = (1 - since / 24) * 0.9;
        ctx.strokeStyle = MINES_ART.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, MINES_CELL * (0.3 + since / 60), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // A mine hit flashes its square.
  if (s.lastHit >= 0) {
    const age = s.tick - s.lastHitTick;
    const life = TICKS_PER_SECOND * 0.5;
    if (age >= 0 && age < life) {
      ctx.save();
      // Logic overhaul 1: a dull red pulse, not a bright white zap.
      ctx.globalAlpha = (1 - age / life) * 0.55;
      ctx.fillStyle = MINES_ART.boom;
      ctx.fillRect(minesCellX(s.lastHit, g), minesCellY(s.lastHit, g), MINES_CELL, MINES_CELL);
      ctx.restore();
    }
  }
}

/** The playable game with its art (the stage draws through this). One object per revision: a stage resets its
 * run when its game object changes, so a re-render (the Reveal / Flag switch) must hand it the same one. */
const ART_GAMES = new Map<number, ArcadeGame<MinesState, ArcadeInputEvent | null>>();
export function minesweeperArtGameFor(rev?: number | null): ArcadeGame<MinesState, ArcadeInputEvent | null> {
  const r = minesGeoFor(rev).rev;
  let game = ART_GAMES.get(r);
  if (!game) {
    game = { ...minesweeperGameFor(r), draw: drawMinesweeper };
    ART_GAMES.set(r, game);
  }
  return game;
}

/* ================================ The live board ================================ */
// The Logic redesign (Joe's round 3, 14 Dec 2026; display only): the live stage draws the board filling its space,
// squares up to 1.25× taller than wide (minesweeperView.ts), no HUD row in the world (the stage's goal row carries the
// counters; the arena's panel still gets them through the HUD painters' value channel), a small moment for each change
// (a square dug, a flag dropped in or lifted, a mine hit), and the round's own finish on the board: the win turns every
// mine's flag gold under a few sparkles, the buzzer shows every mine with the flags judged. The moments run on the wall
// clock (performance.now), never on the sim, whose tick stops when the run ends; under reduced motion each is a short
// fade with no movement.

/** What the live board remembers between frames (one per stage, made by minesNewLiveView). */
export interface MinesLiveView {
  /** The squares' height in world units (minesFitCellH). */
  cellH: number;
  /** The goal row's band across the top of the frame (world units). */
  band: number;
  /** The square the player last tapped: a cascade is dug out from it. */
  tap: number;
  /** The run being drawn (a new run clears the memory). */
  run: string;
  prev: readonly number[] | null;
  /** Each square's last change on screen: from and to (MINES_*), when (ms) and its delay (ms, a cascade's spread). */
  moments: Map<number, { from: number; to: number; at: number; delay: number }>;
  /** The finish on the board: which and when it started (ms), set by the stage (or the board, the first frame it sees it). */
  finish: { kind: MinesFinishKind; at: number } | null;
  /** Development only: a finish previewed on a live board (the review frames' loss), the sim untouched. */
  preview: MinesFinishKind | null;
}

export function minesNewLiveView(): MinesLiveView {
  return { cellH: MINES_CELL, band: 0, tap: -1, run: "", prev: null, moments: new Map(), finish: null, preview: null };
}

/** The finish the live board shows for a state: the win once cleared, the loss at the buzzer (or a preview). */
export function minesLiveFinishOf(s: MinesState, view: MinesLiveView): MinesFinishKind | null {
  if (minesCleared(s)) return "win";
  if (s.tick >= minesGeoFor(s.rev).runTicks) return "loss";
  return view.preview;
}

/** Starts the finish's clock the first time it is seen (the stage's sound observer usually sees it first). */
export function minesNoteFinish(s: MinesState, view: MinesLiveView, now: number): MinesLiveView["finish"] {
  const kind = minesLiveFinishOf(s, view);
  if (!kind) {
    view.finish = null;
    return null;
  }
  if (!view.finish || view.finish.kind !== kind) view.finish = { kind, at: now };
  return view.finish;
}

const DIG_MS = 150;
const FLAG_MS = 170;
const HIT_MS = 520;
const FADE_MS = 120;

function noteChanges(s: MinesState, view: MinesLiveView, v: MinesViewGeo, now: number): void {
  const run = `${s.seed}|${s.rev}`;
  if (view.run !== run || !view.prev || s.tick < 1) {
    if (view.run !== run || s.tick < 1) view.finish = null;
    view.run = run;
    view.prev = s.open;
    view.moments.clear();
    return;
  }
  if (view.prev === s.open) return;
  const origin = view.tap >= 0 ? view.tap : s.lastOpen;
  const ox = origin >= 0 ? origin % v.cols : 0;
  const oy = origin >= 0 ? Math.floor(origin / v.cols) : 0;
  for (let cell = 0; cell < v.cells; cell++) {
    const from = view.prev[cell]!;
    const to = s.open[cell]!;
    if (from === to) continue;
    const d = to === MINES_OPEN && origin >= 0 ? Math.max(Math.abs((cell % v.cols) - ox), Math.abs(Math.floor(cell / v.cols) - oy)) : 0;
    view.moments.set(cell, { from, to, at: now, delay: Math.min(320, d * 22) });
  }
  view.prev = s.open;
}

function paintFrameAndBoard(ctx: CanvasRenderingContext2D, s: MinesState, v: MinesViewGeo): void {
  // The mockup pass (Joe's round 3): the frame holds the board alone; the goal row's band above it stays clear, so the
  // page's Logic gradient (minesweeperFill, behind the world) shows through under the counters.
  const top = v.band;
  const h = v.worldH - top;
  const grad = ctx.createLinearGradient(0, top, 0, v.worldH);
  grad.addColorStop(0, MINES_ART.frameHi);
  grad.addColorStop(0.5, MINES_ART.frame);
  grad.addColorStop(1, MINES_ART.frameLo);
  // A soft shadow under the frame (blurred, so its foot meets the page's gradient below without a hard line).
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = grad;
  roundRect(ctx, 0, top, v.worldW, h - 3, 14);
  ctx.fill();
  ctx.restore();
  // The lit edge: bright along the top, fading out down the sides.
  const edge = ctx.createLinearGradient(0, top, 0, v.worldH);
  edge.addColorStop(0, "rgba(190,240,230,0.28)");
  edge.addColorStop(0.6, "rgba(190,240,230,0.12)");
  edge.addColorStop(1, "rgba(190,240,230,0)");
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  roundRect(ctx, 1, top + 1, v.worldW - 2, h - 5, 13);
  ctx.stroke();
  ctx.fillStyle = MINES_ART.bg;
  roundRect(ctx, v.boardX - 1, v.boardY - 1, v.boardW + 2, v.boardH + 2, 4);
  ctx.fill();
  // Four small rivets in the frame's corners.
  for (const [rx, ry] of [[5, top + 5], [v.worldW - 5, top + 5], [5, v.worldH - 8], [v.worldW - 5, v.worldH - 8]] as const) {
    ctx.fillStyle = MINES_ART.screw;
    ctx.strokeStyle = MINES_ART.frameLo;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (let cell = 0; cell < v.cells; cell++) {
    const r = minesViewCellRect(cell, v);
    const state = s.open[cell];
    if (state === MINES_OPEN) {
      paintMinesOpen(ctx, r.x, r.y, r.w, r.h);
      paintMinesNumber(ctx, s.nums[cell]!, r.x + r.w / 2, r.y + r.h / 2, r.w);
    } else if (state === MINES_BOOM) {
      paintMinesCrater(ctx, r.x, r.y, r.w, r.h, cell);
    } else {
      paintMinesCover(ctx, r.x, r.y, r.w, r.h);
      if (state === MINES_FLAG) paintMinesFlag(ctx, r.x, r.y, r.w, 1, r.h);
    }
  }
  // A soft lamp from above across the whole field.
  const lamp = ctx.createRadialGradient(v.boardX + v.boardW / 2, v.boardY, 0, v.boardX + v.boardW / 2, v.boardY, Math.max(v.boardW, v.boardH) * 0.9);
  lamp.addColorStop(0, "rgba(255,255,255,0.12)");
  lamp.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = lamp;
  ctx.fillRect(v.boardX, v.boardY, v.boardW, v.boardH);
}

const ease = (k: number) => 1 - (1 - k) * (1 - k);

/** A square's change, drawn over the settled board while it plays. */
function paintMoment(ctx: CanvasRenderingContext2D, s: MinesState, cell: number, m: { from: number; to: number; at: number; delay: number }, v: MinesViewGeo, now: number, still: boolean): boolean {
  const r = minesViewCellRect(cell, v);
  const age = now - m.at - m.delay;
  if (m.to === MINES_OPEN && m.from !== MINES_OPEN) {
    const len = still ? FADE_MS : DIG_MS;
    if (age >= len) return false;
    // The cover lifts off the square it hid (a cascade's squares one ring after another), shrinking as it fades.
    const k = Math.max(0, age) / len;
    ctx.save();
    ctx.globalAlpha = 1 - (still ? k : ease(k));
    if (!still) {
      const z = 1 - 0.22 * ease(k);
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
      ctx.scale(z, z);
      ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    }
    paintMinesCover(ctx, r.x, r.y, r.w, r.h);
    ctx.restore();
    return true;
  }
  if (m.to === MINES_FLAG && m.from === MINES_HIDDEN) {
    const len = still ? FADE_MS : FLAG_MS;
    if (age >= len) return false;
    const k = Math.max(0, age) / len;
    // The pennant drops onto its square.
    paintMinesCover(ctx, r.x, r.y, r.w, r.h);
    paintMinesFlag(ctx, r.x, r.y, r.w, still ? k : Math.min(1, k * 1.6), r.h, false, still ? 0 : -8 * (1 - ease(k)));
    return true;
  }
  if (m.to === MINES_HIDDEN && m.from === MINES_FLAG) {
    const len = still ? FADE_MS : FLAG_MS;
    if (age >= len) return false;
    const k = Math.max(0, age) / len;
    // Lifted off: the pennant rises a little as it fades.
    paintMinesFlag(ctx, r.x, r.y, r.w, 1 - k, r.h, false, still ? 0 : -6 * ease(k));
    return true;
  }
  if (m.to === MINES_BOOM) {
    if (age >= HIT_MS) return false;
    const k = Math.max(0, age) / HIT_MS;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    ctx.save();
    // A flash of the blast, its ring spreading over the neighbours, and (with motion) a few sparks thrown out.
    ctx.globalAlpha = (1 - k) * 0.7;
    ctx.fillStyle = "#FFB23D";
    ctx.beginPath();
    ctx.arc(cx, cy, r.w * 0.5, 0, Math.PI * 2);
    ctx.fill();
    if (!still) {
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = "#FF6A3D";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r.w * (0.4 + k * 1.1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#FFD36A";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + cell;
        const d = r.w * (0.3 + ease(k) * 0.9);
        ctx.fillRect(cx + Math.cos(a) * d - 1.5, cy + Math.sin(a) * d - 1.5, 3, 3);
      }
    }
    ctx.restore();
    void s;
    return true;
  }
  return false;
}

/** Seeded sparkle places over the board (the win), the same every frame. */
function sparkles(v: MinesViewGeo, n: number): { x: number; y: number; at: number }[] {
  let r = 77;
  const rnd = () => {
    r = (Math.imul(r ^ (r >>> 15), 2246822519) + 0x6d2b79f5) >>> 0;
    return (r % 10000) / 10000;
  };
  return Array.from({ length: n }, () => ({ x: v.boardX + 6 + rnd() * (v.boardW - 12), y: v.boardY + 6 + rnd() * (v.boardH - 12), at: rnd() * 1100 }));
}

function paintBanner(ctx: CanvasRenderingContext2D, v: MinesViewGeo, kind: MinesFinishKind, s: MinesState, alpha: number): void {
  if (alpha <= 0) return;
  const title = kind === "win" ? "Field cleared" : "Buzzer";
  const sub = kind === "win" ? `all ${minesCountFor(s.rev)} mines flagged` : "every mine shown";
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 22px Archivo, system-ui, sans-serif`;
  const tw = ctx.measureText(title).width;
  ctx.font = `700 13px Archivo, system-ui, sans-serif`;
  const sw = ctx.measureText(sub).width;
  const w = Math.min(v.worldW - 24, Math.max(tw, sw) + 44);
  const h = 58;
  const x = (v.worldW - w) / 2;
  const y = v.boardY + v.boardH / 2 - h / 2;
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  if (kind === "win") {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "#FFF3CF");
    g.addColorStop(1, "#E2C07A");
    ctx.fillStyle = g;
  } else ctx.fillStyle = "rgba(20,8,14,0.92)";
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.shadowColor = "transparent";
  if (kind === "loss") {
    ctx.strokeStyle = "#FF5A6E";
    ctx.lineWidth = 2;
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 13);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = kind === "win" ? "#2A1D05" : "#FF5A6E";
  ctx.font = `900 22px Archivo, system-ui, sans-serif`;
  ctx.fillText(title, v.worldW / 2, y + 22);
  ctx.fillStyle = kind === "win" ? "#4A3510" : "#FFD0D6";
  ctx.font = `700 13px Archivo, system-ui, sans-serif`;
  ctx.fillText(sub, v.worldW / 2, y + 42);
  ctx.restore();
}

/** The finish on the board, drawn over the settled squares from the plan's times. */
function paintFinish(ctx: CanvasRenderingContext2D, s: MinesState, v: MinesViewGeo, finish: { kind: MinesFinishKind; at: number }, now: number, still: boolean): void {
  const age = now - finish.at;
  const plan = minesFinishPlan(s, finish.kind);
  for (const step of plan) {
    const t = still ? age - 100 : age - step.at;
    if (t < 0) continue;
    const r = minesViewCellRect(step.cell, v);
    const k = Math.min(1, t / (still ? FADE_MS : 220));
    if (finish.kind === "win") {
      // Every mine's flag turns gold, out from the last square dug, each with a brief gold flash.
      paintMinesCover(ctx, r.x, r.y, r.w, r.h);
      paintMinesFlag(ctx, r.x, r.y, r.w, 1, r.h, true, 0);
      if (!still && t < 300) {
        ctx.save();
        ctx.globalAlpha = (1 - t / 300) * 0.8;
        ctx.strokeStyle = MINES_ART.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w * (0.35 + (t / 300) * 0.4), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.globalAlpha = 0.92 * k;
      const z = still ? 1 : 0.6 + 0.4 * ease(k);
      paintMinesMine(ctx, r.x + r.w / 2, r.y + r.h / 2 - 1, r.w * z);
      ctx.restore();
    }
  }
  if (finish.kind === "loss" && age >= MINES_JUDGE_AT) {
    const k = Math.min(1, (age - MINES_JUDGE_AT) / (still ? FADE_MS : 200));
    for (let cell = 0; cell < v.cells; cell++) {
      if (s.open[cell] !== MINES_FLAG) continue;
      const r = minesViewCellRect(cell, v);
      paintFlagJudged(ctx, r.x, r.y, r.w, r.h, Boolean(s.mines[cell]), k);
    }
  }
  if (finish.kind === "win" && !still) {
    // A few sparkles twinkle across the cleared field.
    ctx.save();
    ctx.fillStyle = "#FFF6D6";
    for (const p of sparkles(v, 24)) {
      const t = (age - 150 - p.at) / 500;
      if (t < 0) continue;
      const k = t < 1 ? Math.sin(Math.PI * t) : 0.45 + 0.25 * Math.sin((age - p.at) / 260);
      const z = Math.max(0, k) * v.cellW * 0.24;
      if (z <= 0.2) continue;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - z);
      ctx.quadraticCurveTo(p.x, p.y, p.x + z, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + z);
      ctx.quadraticCurveTo(p.x, p.y, p.x - z, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - z);
      ctx.fill();
    }
    ctx.restore();
  }
  const at = MINES_BANNER_AT[finish.kind];
  paintBanner(ctx, v, finish.kind, s, still ? (age >= 100 ? 1 : 0) : Math.max(0, Math.min(1, (age - at) / 250)));
}

/**
 * The live board (the stage's draw): the frame and squares, cached in a device layer keyed on the squares, then the
 * moving moments and the finish over it. The HUD's values are only noted for the arena's panel (never drawn here).
 */
export function drawMinesLive(ctx: CanvasRenderingContext2D, s: MinesState, view: MinesLiveView, now = typeof performance !== "undefined" ? performance.now() : 0): void {
  const v = minesViewGeo(s.rev, view.cellH, view.band);
  noteChanges(s, view, v, now);
  const still = reducedMotion();
  // The world is see-through outside its frame (the band, the frame's corners): cleared every frame, so nothing drawn
  // there lingers over the page's gradient behind.
  ctx.clearRect(0, 0, v.worldW, v.worldH);
  deviceLayer(ctx, `mines-live|${s.seed}|${v.cellH}|${v.band}|${s.open.join("")}`, (c) => paintFrameAndBoard(c, s, v));
  for (const [cell, m] of view.moments) if (!paintMoment(ctx, s, cell, m, v, now, still)) view.moments.delete(cell);
  // A number tapped too early shakes (as on the square board).
  if (nudge.cell >= 0 && nudge.cell < v.cells && s.open[nudge.cell] === MINES_OPEN) {
    const age = s.tick - nudge.at;
    if (age >= 0 && age < NUDGE_TICKS) {
      const r = minesViewCellRect(nudge.cell, v);
      const dx = still ? 0 : Math.sin(age * 1.4) * 2.2 * (1 - age / NUDGE_TICKS);
      paintMinesOpen(ctx, r.x, r.y, r.w, r.h);
      paintMinesNumber(ctx, s.nums[nudge.cell]!, r.x + r.w / 2 + dx, r.y + r.h / 2, r.w);
    }
  }
  const finish = minesNoteFinish(s, view, now);
  if (finish) paintFinish(ctx, s, v, finish, now, still);
  // The arena's panel lists the counters (hudPlacement.ts's value channel); on a phone they are the stage's goal row.
  if (!hudInWorld()) paintHud(ctx, s);
}

/** The live board as a game the stage runs (its own object per view, so a re-render hands the stage the same one). */
export function minesweeperLiveGameFor(rev: number | null | undefined, view: MinesLiveView): ArcadeGame<MinesState, ArcadeInputEvent | null> {
  return { ...minesweeperGameFor(minesGeoFor(rev).rev), draw: (ctx, s) => drawMinesLive(ctx, s, view) };
}

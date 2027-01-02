/**
 * Minesweeper's art (display only; never imported by the sim or the server). The run summary's board in a violet frame with
 * corner screws over a faint hexagon background; the live board on the play screen's own ground; a gold ripple on the last
 * square revealed (a wide one when the board is cleared). The board is painted into a device layer keyed on the squares'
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
  minesLockLeft,
  MINES_LOCK_TICKS,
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
  minesViewCellRect,
  minesViewGeo,
  type MinesFinishKind,
  type MinesViewGeo,
} from "./minesweeperView";

/**
 * The signed look (Dec 2026; docs/build-dec-2026/; display only): pale stone covers on a violet ground, dug squares in navy
 * under a fine grid, red cloth flags and black iron mines. Every piece inside its own cell, as before.
 */
export const MINES_ART = {
  bg: "#201A32",
  hex: "rgba(150, 132, 214, 0.07)",
  frameHi: "#5A4F92",
  frame: "#372E5E",
  frameLo: "#1B152E",
  slate: "#201A32",
  // The signed look (Dec 2026): pale stone covers, dug squares in navy under a fine blue grid, on a violet ground.
  ground: "#201A32",
  cover: "#F8F1E3",
  coverHi: "#FEFAEE",
  coverLo: "#F1E9D9",
  coverRim: "#EAE6DE",
  open: "#102742",
  grid: "#324C67",
  mine: "#E8414A",
  boom: "#8E2424",
  gold: "#F2C75C",
  goldDeep: "#B8892E",
  chip: "rgba(20, 24, 30, 0.92)",
  chipEdge: "rgba(255, 255, 255, 0.12)",
  text: "#F3F1EC",
  muted: "#AEB6C0",
};

/** Number colours 1–8, each distinct, as signed (1 mint, 2 yellow, 3 coral, 4 lilac, 5 pink), then sky, white, grey. */
export const MINES_NUMBER_COLOURS = ["", "#55E2C1", "#FFD374", "#FF877C", "#C2ACFF", "#F98EDD", "#7FC4FF", "#F5F5F5", "#B7C0CA"];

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

/** The covers' stone grain, drawn once (the same on every square, as signed). Null where there is no canvas to make it. */
let grainTile: HTMLCanvasElement | null | undefined;
/** The stone's mottling, measured from the signed picture: levels round the tile's own shade (8), a hex digit each. */
const STONE = [
  "acdddc95679bcddefeffedccbdeffffcbaa9bdb",
  "8bbaaba7668aabbcdddcba999beeeee878769b9",
  "9a9569aa97689978abb9777669bccab867669b8",
  "897478ab98798877787545555889cb987756aba",
  "7a87aaa9999ba988776455555988bc9896459aa",
  "6999998a9aaca87a9688898889779cbbb8535a9",
  "8a88889abaaca87898accca8788779deda525aa",
  "99899889aa9bba888bbbbb9a766569cefc868a8",
  "9999989899abba766ab999bda87547aadc77aca",
  "988865878acca864588778cba998677899556aa",
  "7477546679cc8532556778a9776766556745799",
  "7468775777ab65366469a988764232256758996",
  "a8ac97676656888bb778a989775133357659985",
  "bbdd978744347bbcdb878999ba725545557a875",
  "acdd9796114699acdc96789abb837767558cb95",
  "99ab89b93146769acd97889b99667aa8577aa96",
  "88777cdea31289bbceb89aaa88556deb7659a88",
  "96349dffd5027aa9bd9548b867669dfda756888",
  "76337aed952579999b6215888877addb96457a8",
  "76511488568977668a633579a954699776436a8",
  "8763114346bc9758956655798863676564537bb",
  "8983333315ab989c9556569a7665665666769cc",
  "ab857689779876bda77877ab9677666aa7879db",
  "cb8898bda776569db9ba879a988789acc879ac9",
  "cdba97bfc95435adebba99aba9857bcdc758ab6",
  "abbda79eba9635cfdba9889a79868dcda645686",
  "aaca98bb89b966cfc98756a84678bdcb7413565",
  "9ac998889ccb98cfa87636774447dea85403765",
  "acb76658edaa78ddca8644465558bec74316877",
  "9b842235996647ccfeb8667987569ca6444789a",
  "8a7521126533137bfffc9aabaa536a7548788ab",
  "9b9633237a764459fffeccb86983588876697ac",
  "88762576becb8766affc9ba357977aba977758c",
  "9775139efffdcba639db6970057afffb988758b",
  "b93003affeeeeb9115a84850037bfffb9799866",
  "bc5016bca7afea70148656634589ffe869aaa64",
  "cf9349c8879ed97435a999989bdaffa53589884",
  "bfb76ac6868cfd9534869deeefdabb654687793",
  "8ba74685647aeb7432336beffeccc84479aaed5",
  "8c973652005ce97210148ddefc9b95548999ddb",
  "8da75621005bd96310279b9ac97664028878ddc",
  "7c8565333249cd630344248b750053133447ddb",
  "698679888889ad62368636ada50044455565695",
  "6868cd99a988851138bdbaabb81014577750030",
] as const;
function stoneGrain(): HTMLCanvasElement | null {
  if (grainTile !== undefined) return grainTile;
  grainTile = null;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = STONE[0].length;
  canvas.height = STONE.length;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  STONE.forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      const level = (parseInt(line[x]!, 16) - 8) * 0.8;
      // A light speck lifts towards white, a dark one sinks towards sand.
      ctx.fillStyle = level > 0 ? `rgb(255 255 250 / ${Math.min(1, level / 17)})` : `rgb(186 172 148 / ${Math.min(1, -level / 44)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  grainTile = canvas;
  return canvas;
}

/** The tile's colours across its whole box; the caller cuts them to the tile's rounded shape. */
function coverFace(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, u: number): void {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#f6f1e6");
  g.addColorStop(0.05, MINES_ART.coverHi);
  g.addColorStop(0.42, MINES_ART.cover);
  g.addColorStop(1, MINES_ART.coverLo);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  const grain = stoneGrain();
  if (grain) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(grain, x + w * 0.07, y + h * 0.09, w * 0.86, h * 0.82);
  }
  // Sand gathers along the left edge, a cool shade along the right and the foot.
  const sand = ctx.createLinearGradient(x + 0.8 * u, 0, x + 4.2 * u, 0);
  sand.addColorStop(0, "rgba(214,204,186,0.95)");
  sand.addColorStop(0.4, "rgba(222,210,186,0.6)");
  sand.addColorStop(1, "rgba(226,214,190,0)");
  ctx.fillStyle = sand;
  ctx.fillRect(x, y + 2 * u, 4.2 * u, h - 3 * u);
  const side = ctx.createLinearGradient(x + w - 4.6 * u, 0, x + w - 1 * u, 0);
  side.addColorStop(0, "rgba(200,199,195,0)");
  side.addColorStop(0.55, "rgba(200,199,195,0.5)");
  side.addColorStop(1, "rgba(172,170,168,1)");
  ctx.fillStyle = side;
  ctx.fillRect(x + w - 4.6 * u, y + 2 * u, 4.6 * u, h - 3 * u);
  const foot = ctx.createLinearGradient(0, y + h - 5 * u, 0, y + h - 1 * u);
  foot.addColorStop(0, "rgba(196,196,191,0)");
  foot.addColorStop(0.55, "rgba(196,196,191,0.5)");
  foot.addColorStop(1, "rgba(166,165,163,1)");
  ctx.fillStyle = foot;
  ctx.fillRect(x + u, y + h - 5 * u, w - 2 * u, 5 * u);
  // The worn rim: one light line round the whole tile.
  ctx.strokeStyle = "rgba(230,226,218,0.96)";
  ctx.lineWidth = u;
  roundRect(ctx, x + 0.5 * u, y + 0.5 * u, w - u, h - u, 3.9 * u);
  ctx.stroke();
}

/** Tiles already drawn, by their size in the canvas's own pixels: a clip leaves the corners jagged, so each is cut once with a soft edge. */
const coverTiles = new Map<string, HTMLCanvasElement | null>();
function coverTile(w: number, h: number): HTMLCanvasElement | null {
  const key = `${w}x${h}`;
  const known = coverTiles.get(key);
  if (known !== undefined) return known;
  if (coverTiles.size > 24) coverTiles.clear();
  let canvas: HTMLCanvasElement | null = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const u = w / 47.75;
    const at = 0.55 * u;
    coverFace(ctx, at, at, w - 2 * at, h - 2 * at, u);
    ctx.globalCompositeOperation = "destination-in";
    roundRect(ctx, at, at, w - 2 * at, h - 2 * at, 4.4 * u);
    ctx.fillStyle = "black";
    ctx.fill();
  } else canvas = null;
  coverTiles.set(key, canvas);
  return canvas;
}

/** How many of the canvas's own pixels one unit is drawn over (0 where the canvas cannot say). */
const pixelsPerUnit = (ctx: CanvasRenderingContext2D): number => (typeof ctx.getTransform === "function" ? ctx.getTransform().a : 0);

/**
 * A covered square (the signed look, Dec 2026): a pale speckled stone tile with a worn light rim, sand along its left edge
 * and a cool shade along its right and its foot. `h` defaults to the width (the live board's squares may be a little
 * taller). Inside its own square, its edges on whole pixels. `moving`: the still board's pixels per unit, for a cover
 * drawn smaller as it lifts, which then reuses the still one's tile.
 */
export function paintMinesCover(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, h = size, moving = 0): void {
  const w = size;
  const scale = moving || pixelsPerUnit(ctx);
  if (typeof document !== "undefined" && scale > 0) {
    if (moving) {
      const tile = coverTile(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
      if (tile) return ctx.drawImage(tile, x, y, w, h);
    }
    const m = ctx.getTransform();
    const left = Math.round(m.a * x + m.e);
    const top = Math.round(m.d * y + m.f);
    const tile = m.b || m.c || m.d <= 0 ? null : coverTile(Math.max(1, Math.round(m.a * (x + w) + m.e) - left), Math.max(1, Math.round(m.d * (y + h) + m.f) - top));
    if (tile) return ctx.drawImage(tile, (left - m.e) / m.a, (top - m.f) / m.d, tile.width / m.a, tile.height / m.d);
  }
  const u = w / 47.75;
  const at = 0.55 * u;
  ctx.save();
  roundRect(ctx, x + at, y + at, w - 2 * at, h - 2 * at, 4.4 * u);
  ctx.clip();
  coverFace(ctx, x + at, y + at, w - 2 * at, h - 2 * at, u);
  ctx.restore();
}

/** A revealed square: flat navy between the grid's fine lines. */
export function paintMinesOpen(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, h = size): void {
  ctx.save();
  ctx.fillStyle = MINES_ART.open;
  ctx.fillRect(x, y, size, h);
  ctx.strokeStyle = MINES_ART.grid;
  ctx.lineWidth = Math.max(0.6, size * 0.025);
  ctx.strokeRect(x, y, size, h);
  ctx.restore();
}

/** A number in its colour, heavy, straight on the navy. */
export function paintMinesNumber(ctx: CanvasRenderingContext2D, n: number, cx: number, cy: number, size = MINES_CELL): void {
  if (n <= 0 || n > 8) return;
  const fs = Math.max(12, size * 0.575);
  ctx.save();
  ctx.font = FONT.replace("800 22px", `800 ${fs}px`);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = MINES_NUMBER_COLOURS[n]!;
  ctx.fillText(String(n), cx, cy + fs * 0.332);
  ctx.restore();
}

/**
 * The signed flag: a square red cloth flown from a thin dark pole, straight on the stone. `gold` is the older win's cloth
 * (still used where a caller asks for it), `dy` lifts it (the flag dropping in), `alpha` fades it.
 */
export function paintMinesFlag(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, alpha = 1, h = size, gold = false, dy = 0): void {
  if (alpha <= 0) return;
  const u = Math.min(size / 47.75, h / 42);
  const left = x + size / 2 - 11.4 * u;
  const top = y + h / 2 - 14.8 * u + dy;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = "rgba(90,70,60,0.22)";
  ctx.fillRect(left + 2.4 * u, top + 17.4 * u, 26 * u, 1.4 * u);
  ctx.fillStyle = "#262A3C";
  ctx.fillRect(left - 1 * u, top, 2.2 * u, 32 * u);
  const cloth = ctx.createLinearGradient(left, top, left + 23 * u, top + 5 * u);
  cloth.addColorStop(0, gold ? "#FFE9A6" : "#F0303A");
  cloth.addColorStop(0.26, gold ? "#F2C75C" : "#FF4953");
  cloth.addColorStop(0.6, gold ? "#D9A53F" : "#CB182B");
  cloth.addColorStop(1, gold ? "#D9A53F" : "#E9222F");
  ctx.fillStyle = cloth;
  ctx.fillRect(left, top, 27 * u, 17.4 * u);
  ctx.fillStyle = gold ? "#FFF6D0" : "#FF7A5E";
  ctx.fillRect(left, top, 27 * u, 1.1 * u);
  ctx.fillStyle = "rgba(120,10,24,0.55)";
  ctx.fillRect(left, top + 16.4 * u, 27 * u, 1 * u);
  ctx.fillRect(left + 26 * u, top, 1 * u, 17.4 * u);
  ctx.restore();
}

/** A mine: black iron with eight barbed spikes and a dull sheen on its dome. */
export function paintMinesMine(ctx: CanvasRenderingContext2D, cx: number, cy: number, size = MINES_CELL): void {
  const r = size * 0.232;
  ctx.save();
  ctx.fillStyle = "#07070A";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const long = r * (i % 2 ? 1.74 : 1.8);
    const px = Math.cos(a);
    const py = Math.sin(a);
    const b = r * 0.36;
    ctx.moveTo(cx + px * r * 0.8 - py * b, cy + py * r * 0.8 + px * b);
    ctx.quadraticCurveTo(cx + px * r * 1.25 - py * b * 0.7, cy + py * r * 1.25 + px * b * 0.7, cx + px * long, cy + py * long);
    ctx.quadraticCurveTo(cx + px * r * 1.25 + py * b * 0.7, cy + py * r * 1.25 - px * b * 0.7, cx + px * r * 0.8 + py * b, cy + py * r * 0.8 - px * b);
  }
  ctx.fill();
  const dome = ctx.createRadialGradient(cx - r * 0.1, cy - r * 0.32, r * 0.05, cx, cy, r);
  dome.addColorStop(0, "#A2948B");
  dome.addColorStop(0.36, "#5C5250");
  dome.addColorStop(0.72, "#1A1719");
  dome.addColorStop(1, "#050507");
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(222,206,196,0.32)";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.06, cy - r * 0.36, r * 0.3, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The glow a hit mine throws, over its own square and a little of the ones beside it. */
export function paintMinesGlow(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, alpha = 1): void {
  const r = size * 0.98;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(196,84,58,${0.95 * alpha})`);
  g.addColorStop(0.42, `rgba(170,72,56,${0.72 * alpha})`);
  g.addColorStop(0.7, `rgba(176,64,46,${0.24 * alpha})`);
  g.addColorStop(1, "rgba(176,64,46,0)");
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

/** A mine that was hit (it cost 5 and play went on): the iron mine on its dug square, still glowing. Inside its square. */
export function paintMinesCrater(ctx: CanvasRenderingContext2D, x: number, y: number, size = MINES_CELL, h = size): void {
  ctx.save();
  paintMinesOpen(ctx, x, y, size, h);
  ctx.beginPath();
  ctx.rect(x, y, size, h);
  ctx.clip();
  paintMinesGlow(ctx, x + size / 2, y + h / 2, size);
  paintMinesMine(ctx, x + size / 2, y + h / 2, size);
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
      paintMinesCrater(ctx, x, y);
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
// The signed look (Dec 2026; display only): the live stage draws the board on the game's violet ground, centred under the
// count (minesweeperView.ts), no HUD in the world (the arena's panel still gets the counters through the HUD painters'
// value channel), and a small moment for each change (a square dug, a flag dropped in or lifted, a mine hit). The moments
// run on the wall clock (performance.now), never on the sim; under reduced motion each is a short fade with no movement.
// The finish is the shared round end's (src/puzzles/logicB/minesweeperEnd.tsx).

/** What the live board remembers between frames (one per stage, made by minesNewLiveView). */
export interface MinesLiveView {
  /** The board's place and the squares' shape, set by the stage from its own box (null until it is measured). */
  geo: MinesViewGeo | null;
  /** The square the player last tapped: a cascade is dug out from it. */
  tap: number;
  /** The run being drawn (a new run clears the memory). */
  run: string;
  prev: readonly number[] | null;
  /** Each square's last change on screen: from and to (MINES_*), when (ms) and its delay (ms, a cascade's spread). */
  moments: Map<number, { from: number; to: number; at: number; delay: number }>;
  /** The finish on the board: which and when it started (ms), set by the stage (or the board, the first frame it sees it). */
  finish: { kind: MinesFinishKind; at: number } | null;
}

export function minesNewLiveView(): MinesLiveView {
  return { geo: null, tap: -1, run: "", prev: null, moments: new Map(), finish: null };
}

/** How a run has ended: the win once cleared, the loss at the buzzer, null while it is played. */
export function minesLiveFinishOf(s: MinesState): MinesFinishKind | null {
  if (minesCleared(s)) return "win";
  if (s.tick >= minesGeoFor(s.rev).runTicks) return "loss";
  return null;
}

/** Starts the finish's clock the first time it is seen (the stage's sound observer usually sees it first). */
export function minesNoteFinish(s: MinesState, view: MinesLiveView, now: number): MinesLiveView["finish"] {
  const kind = minesLiveFinishOf(s);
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

function paintLiveBoard(ctx: CanvasRenderingContext2D, s: MinesState, v: MinesViewGeo): void {
  ctx.fillStyle = MINES_ART.ground;
  ctx.fillRect(v.boardX, v.boardY, v.boardW, v.boardH);
  // The dug squares and their grid first, so every cover sits over the lines round it.
  for (let cell = 0; cell < v.cells; cell++) {
    if (s.open[cell] !== MINES_OPEN && s.open[cell] !== MINES_BOOM) continue;
    const r = minesViewCellRect(cell, v);
    paintMinesOpen(ctx, r.x, r.y, r.w, r.h);
    if (s.open[cell] === MINES_OPEN) paintMinesNumber(ctx, s.nums[cell]!, r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h * 1.2));
  }
  for (let cell = 0; cell < v.cells; cell++) {
    if (s.open[cell] === MINES_OPEN || s.open[cell] === MINES_BOOM) continue;
    const r = minesViewCellRect(cell, v);
    paintMinesCover(ctx, r.x, r.y, r.w, r.h);
    if (s.open[cell] === MINES_FLAG) paintMinesFlag(ctx, r.x, r.y, r.w, 1, r.h);
  }
  for (let cell = 0; cell < v.cells; cell++) {
    if (s.open[cell] !== MINES_BOOM) continue;
    const r = minesViewCellRect(cell, v);
    const m = Math.min(r.w, r.h * 1.1);
    paintMinesGlow(ctx, r.x + r.w / 2, r.y + r.h / 2, m);
    paintMinesMine(ctx, r.x + r.w / 2, r.y + r.h / 2, m);
  }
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
    const sharp = pixelsPerUnit(ctx);
    if (!still) {
      const z = 1 - 0.22 * ease(k);
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
      ctx.scale(z, z);
      ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    }
    paintMinesCover(ctx, r.x, r.y, r.w, r.h, sharp);
    ctx.restore();
    return true;
  }
  if (m.to === MINES_FLAG && m.from === MINES_HIDDEN) {
    const len = still ? FADE_MS : FLAG_MS;
    if (age >= len) return false;
    const k = Math.max(0, age) / len;
    // The pennant drops onto its square.
    paintMinesCover(ctx, r.x, r.y, r.w, r.h);
    paintMinesFlag(ctx, r.x, r.y, r.w, still ? k : Math.min(1, k * 1.6), r.h, false, still ? 0 : (1 - k) * (5 * k - 2));
    return true;
  }
  if (m.to === MINES_HIDDEN && m.from === MINES_FLAG) {
    const len = still ? FADE_MS : FLAG_MS;
    if (age >= len) return false;
    const k = Math.max(0, age) / len;
    // Lifted off: the pennant rises a little as it fades.
    paintMinesFlag(ctx, r.x, r.y, r.w, 1 - k, r.h, false, still ? 0 : -2 * ease(k));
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
      ctx.arc(cx, cy, r.w * (0.4 + ease(k) * 1.1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#FFD36A";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + cell;
        const d = r.w * (0.3 + ease(k) * 0.9);
        ctx.fillRect(cx + Math.cos(a) * d - 1.5, cy + Math.sin(a) * d + r.h * 0.44 * k * k - 1.5, 3, 3);
      }
    }
    ctx.restore();
    void s;
    return true;
  }
  return false;
}

/** The blast rolls out from the mine over this many ticks; the smoke lifts over the lock's last LIFT. */
const BLAST_ROLL_TICKS = 30;
const BLAST_LIFT_TICKS = 18;

/** While a blast locks the board (minesRev 12 on): smoke over every square, its ring rolling out, and the wait running down round the mine. */
function paintBlastLock(ctx: CanvasRenderingContext2D, s: MinesState, v: MinesViewGeo, still: boolean): void {
  const left = minesLockLeft(s, s.tick);
  if (left <= 0 || s.lastHit < 0 || minesLiveFinishOf(s)) return;
  const age = MINES_LOCK_TICKS - left;
  const r = minesViewCellRect(s.lastHit, v);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(v.boardX, v.boardY, v.boardW, v.boardH);
  ctx.clip();
  const reach = Math.hypot(v.boardW, v.boardH);
  const roll = still ? 1 : Math.min(1, age / BLAST_ROLL_TICKS);
  ctx.globalAlpha = 0.5 * Math.min(1, left / BLAST_LIFT_TICKS);
  ctx.fillStyle = MINES_ART.ground;
  ctx.beginPath();
  ctx.arc(cx, cy, reach * roll, 0, Math.PI * 2);
  ctx.fill();
  if (roll < 1) {
    ctx.globalAlpha = 0.8 * (1 - roll);
    ctx.strokeStyle = "#FF6A3D";
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  // The wait: a ring round the mine that empties as the board comes back.
  const size = Math.min(r.w, r.h);
  ctx.globalAlpha = 1;
  paintMinesMine(ctx, cx, cy, size);
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#FFD36A";
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.62, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * left) / MINES_LOCK_TICKS);
  ctx.stroke();
  ctx.restore();
}

/**
 * The live board (the stage's draw): the squares, cached in a device layer keyed on them, then the moving moments. The HUD's values are only noted for the arena's panel (never drawn here).
 */
export function drawMinesLive(ctx: CanvasRenderingContext2D, s: MinesState, view: MinesLiveView, now = typeof performance !== "undefined" ? performance.now() : 0): void {
  const v = view.geo ?? minesViewGeo(s.rev, 0, 0, false);
  noteChanges(s, view, v, now);
  const still = reducedMotion();
  // The world is see-through round the board: cleared every frame, so nothing lingers over the ground behind.
  ctx.clearRect(0, 0, v.worldW, v.worldH);
  deviceLayer(ctx, `mines-live|${s.seed}|${v.worldW}x${v.worldH}|${v.cellH}|${s.open.join("")}`, (c) => paintLiveBoard(c, s, v));
  for (const [cell, m] of view.moments) if (!paintMoment(ctx, s, cell, m, v, now, still)) view.moments.delete(cell);
  paintBlastLock(ctx, s, v, still);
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
  // The arena's panel lists the counters (hudPlacement.ts's value channel); on a phone they are the stage's count.
  if (!hudInWorld()) paintHud(ctx, s);
}

/** The live board as a game the stage runs (its own object per view, so a re-render hands the stage the same one). */
export function minesweeperLiveGameFor(rev: number | null | undefined, view: MinesLiveView): ArcadeGame<MinesState, ArcadeInputEvent | null> {
  return { ...minesweeperGameFor(minesGeoFor(rev).rev), draw: (ctx, s) => drawMinesLive(ctx, s, view) };
}

/**
 * Tilt in the Toybox world: a wooden labyrinth disc on an oak board. Render
 * only; mirrors the sim's private geometry (FP, centre, wall test, pit square
 * half-size cs/4) and reads state without writing it.
 */
import { drawFinishPlaque, finishPlaqueAge } from "./finishPlaque.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { strategyArtVersion, strategyImage } from "./strategyArt";
import { fxAmount, fxMemory, strategyFx } from "./strategyFx";
import { tiltPitLip } from "./tiltLip";
import { drawArtSprite } from "./sprites.renderer";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { TILT_FX } from "./arcadeFxGames.renderer";
import { TILT_DISC_R, TILT_MAX_MAZES, TILT_WORLD_H, TILT_WORLD_W, tiltBandGame, tiltGame, tiltRev2Game, tiltStarPoint, tiltTotalStars, tiltTunecGame, tiltTargetGame, tiltStrictGame, tiltExpandGame, tiltLiftGame, tiltStdGame, tiltParGame, tiltBigGame, tiltParLeftX, tiltOverParT, tiltIsExpand, TILT_REV, TILT_REV_PAR, TILT_REV_BIG, TILT_B_CUP, TILT_REV_BAND, TILT_REV_TUNEC, TILT_REV_TARGET, TILT_REV_STRICT, TILT_REV_EXPAND, TILT_REV_LIFT, TILT_REV_STD, TILT_X_W, TILT_X_H, TILT_X_QUICK_TAIL, TILT_X_FALL_HOLD, tiltCellCentre, tiltQuickLeftX, tiltQuickFullLeftX, tiltLevelGame, tiltLevelGameV13, tiltThreeGame, TILT_REV_THREE, tiltLeanGame, tiltLeanLevelGame, TILT_REV_LEAN, TILT_REV_PLATES, TILT_LEAN_R, isTiltLevel, tiltParScore, type TiltLevel, type Maze, type TiltState } from "./tilt";
import { TILT_PLATE, TILT_REV_TIMED, TILT_V16_TIME, tiltPlatesGame, tiltTimeLeftPoints, tiltTimeShare } from "./tiltPlates";
import { drawTable } from "./tiltTable.renderer";
import {
  TOY_BRASS, TOY_BRASS_DARK, TOY_INK, TOY_OAK_LIGHT, TOY_TABLE, TOY_TABLE_LIT, TOY_WOOD_DARK,
  toyBoard, toyChangeAge, toyGrain, toyMarble,
} from "./toybox.renderer";
import { reducedMotion } from "./art.renderer";
import { revealStdParts } from "./revealStdParts";
import { drawRunBankedCard, runBankedSpan } from "./runBankedCard.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { artCanvas, artContext, deviceLayer, type ArtCanvas } from "./cache.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { tiltFill, tiltWalnutFill } from "./arenaFills.renderer";
import { drawHudPill, drawHudPillRow, HUD_PILL_GAP, HUD_PILL_H } from "./hudPill.renderer";

const FP = 256;
const CX = 220;
const CY = 254;
const TILT_R0 = TILT_DISC_R;
/** drawTableDressing's defaults: the original world and disc centre (tiltRev 8 passes its own). */
const TILT_W0 = TILT_WORLD_W;
const TILT_H0 = TILT_WORLD_H;
const CX0 = CX;
const CY0 = CY;
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];
export const TILT_MARBLE_BLUE = "#3E7BFA";
export const TILT_MARBLE_RED = "#E8394A";
/** tiltRev 2: the second marble and its cup. */
export const TILT_MARBLE_AMBER = "#F29A1F";
const CUP_AMBER_GLASS = "#FFD99A";
const STAR_GOLD = "#FFD23F";
const STAR_EDGE = "#9A6A10";
const STRIP = "#8C5A30";
const STRIP_TOP = "#B9824C";
export const CUP_GLASS = "#C4E9FA";
const CUP_BLUE = "#83C9EA";
const CUP_GLOW = "rgba(151,218,249,0.4)";

function openNeighbour(m: Maze, c: number, d: number): number {
  const i = (c % m.n) + DX[d]!;
  const j = Math.trunc(c / m.n) + DY[d]!;
  if (i < 0 || j < 0 || i >= m.n || j >= m.n) return -1;
  const nc = j * m.n + i;
  if (!m.inside[nc]) return -1;
  const wall = d === 0 ? m.wallR[c] : d === 1 ? m.wallD[c] : d === 2 ? m.wallR[nc] : m.wallD[nc];
  return wall ? -1 : nc;
}

function edge(ctx: CanvasRenderingContext2D, m: Maze, c: number, d: number, o: number, dx = 0, dy = 0) {
  const cs = m.cs / FP;
  const x = (c % m.n) * cs - o + dx;
  const y = Math.trunc(c / m.n) * cs - o + dy;
  if (d === 0) { ctx.moveTo(x + cs, y); ctx.lineTo(x + cs, y + cs); }
  else if (d === 1) { ctx.moveTo(x, y + cs); ctx.lineTo(x + cs, y + cs); }
  else if (d === 2) { ctx.moveTo(x, y); ctx.lineTo(x, y + cs); }
  else { ctx.moveTo(x, y); ctx.lineTo(x + cs, y); }
}

/**
 * The cup just beyond an exit edge, in disc-centred maze coordinates. Original
 * rounds keep the marble-sized cup; rev 2 draws a larger cup (rim + colour) so
 * marble, dark hole and cup never read as three similar dots.
 */
export function cupOf(m: Maze, o: number, exit = m.exit, exitDir = m.exitDir, big = false) {
  const cs = m.cs / FP;
  const cx = (exit % m.n) * cs + cs / 2 - o + (DX[exitDir]! * cs) / 2;
  const cy = Math.trunc(exit / m.n) * cs + cs / 2 - o + (DY[exitDir]! * cs) / 2;
  const r = big ? Math.min(cs * 0.55, (m.br / FP) * 1.75) : m.br / FP;
  return { x: cx + DX[exitDir]! * r, y: cy + DY[exitDir]! * r, r };
}

/** tiltRev 2 cup: dark brass rim, coloured glass, a deep centre and a bright lip, in the marble's colour. */
export function drawBigCup(ctx: CanvasRenderingContext2D, cup: { x: number; y: number; r: number }, colour: string, glass: string, filled: boolean): void {
  ctx.fillStyle = TOY_BRASS_DARK;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r + 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TOY_BRASS;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r + 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glass;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (!filled) {
    ctx.fillStyle = "rgba(20,10,4,0.55)";
    ctx.beginPath();
    ctx.arc(cup.x, cup.y + cup.r * 0.08, cup.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  // Polish G: a glass shine on the upper-left inside the cup, and a lit brass lip.
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r * 0.72, Math.PI * 1.05, Math.PI * 1.45);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,240,190,0.6)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r + 1.8, Math.PI * 0.95, Math.PI * 1.6);
  ctx.stroke();
  // The Strategy overhaul, stage 2 (display only): a filled cup lights in its marble's colour, a crisp ring on the
  // brass (no glow), so a marble home reads at a glance.
  if (filled) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cup.x, cup.y, cup.r + 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * Polish G: the oak disc face (grain and growth rings) is one cached sprite,
 * drawn in the disc's rotating frame; a screen-fixed lamp gloss goes on top in
 * drawWorld, so the light stays put while the board turns.
 */
const DISC_SCALE = 2;
let discSprite: ArtCanvas | null | undefined;
export function paintDisc(c: CanvasRenderingContext2D, r = TILT_DISC_R): void {
  c.fillStyle = TOY_OAK_LIGHT;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.clip();
  toyGrain(c, -r, -r, r * 2, r * 2, 12);
  // Faint growth rings from an off-centre heart, and a few darker flecks.
  c.strokeStyle = "rgba(150,100,50,0.12)";
  c.lineWidth = 1;
  for (let k = 1; k < 9; k++) {
    c.beginPath();
    c.ellipse(-r * 0.9, r * 0.2, k * 26 * (r / TILT_DISC_R), k * 20 * (r / TILT_DISC_R), 0.3, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = "rgba(110,70,35,0.25)";
  for (let k = 0; k < 40; k++) {
    const a = k * 2.399, d = (k * 37) % r;
    c.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2, 0.8);
  }
  c.restore();
}
function drawDiscSurface(ctx: CanvasRenderingContext2D): void {
  if (discSprite === undefined) {
    const size = Math.ceil((TILT_DISC_R * 2 + 2) * DISC_SCALE);
    const canvas = artCanvas(size, size);
    const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
    if (canvas && c) {
      c.scale(DISC_SCALE, DISC_SCALE);
      c.translate(TILT_DISC_R + 1, TILT_DISC_R + 1);
      paintDisc(c);
    }
    discSprite = canvas && c ? canvas : null;
  }
  if (discSprite) ctx.drawImage(discSprite as CanvasImageSource, -TILT_DISC_R - 1, -TILT_DISC_R - 1, TILT_DISC_R * 2 + 2, TILT_DISC_R * 2 + 2);
  else paintDisc(ctx);
}

/**
 * Polish A4 (25 Oct 2026, display only): the table round the maze board: plank seams across the oak
 * (kept 12 px clear of the world's top and bottom, so the board meets its scene with no line), a little
 * more grain and a warm pool of lamplight over the board's centre, fading out before the edges.
 */
function drawTableDressing(c: CanvasRenderingContext2D, TILT_WORLD_W = TILT_W0, TILT_WORLD_H = TILT_H0, CX = CX0, CY = CY0): void {
  c.save();
  for (let y = 58; y < TILT_WORLD_H - 12; y += 58) {
    c.fillStyle = "rgba(70,40,16,0.32)";
    c.fillRect(0, y, TILT_WORLD_W, 1.2);
    c.fillStyle = "rgba(255,230,190,0.16)";
    c.fillRect(0, y + 1.2, TILT_WORLD_W, 1);
    // A butt joint in each plank, staggered (none in the edge planks, so nothing reaches the world's edge).
    if (y - 58 >= 24) {
      const jx = 60 + ((y * 7) % 300);
      c.fillStyle = "rgba(70,40,16,0.28)";
      c.fillRect(jx, y - 57, 1, 56);
    }
  }
  for (let k = 0; k < 60; k++) {
    const h = Math.imul(k * 2654435761 + 97, 0x85ebca6b) >>> 0;
    const y = 14 + (h % (TILT_WORLD_H - 28));
    c.strokeStyle = h % 3 ? "rgba(110,66,30,0.12)" : "rgba(255,226,180,0.09)";
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(TILT_WORLD_W * 0.3, y + ((h >>> 5) % 7) - 3, TILT_WORLD_W * 0.7, y - ((h >>> 9) % 5) + 2, TILT_WORLD_W, y + 1);
    c.stroke();
  }
  // The lamplight and the vignette are painted on their own layer, which fades out over the 48 px
  // nearest the world's top and bottom edges: those edges meet the screen fill's plain oak, so the
  // board's box never shows.
  const K = 2;
  const layer = artCanvas(TILT_WORLD_W * K, TILT_WORLD_H * K);
  const l = layer && (artContext(layer) as CanvasRenderingContext2D | null);
  const target = l ?? c;
  if (l) l.scale(K, K);
  const pool = target.createRadialGradient(CX - 20, CY - 40, 20, CX - 20, CY - 40, 300);
  pool.addColorStop(0, "rgba(255,214,140,0.5)");
  pool.addColorStop(0.45, "rgba(255,200,120,0.26)");
  pool.addColorStop(0.8, "rgba(255,190,110,0.06)");
  pool.addColorStop(1, "rgba(255,190,110,0)");
  target.fillStyle = pool;
  target.fillRect(0, 0, TILT_WORLD_W, TILT_WORLD_H);
  // A darker vignette towards the sides (an ellipse taller than it is wide).
  target.save();
  target.translate(CX, CY);
  target.scale(1, 1.6);
  const vignette = target.createRadialGradient(0, 0, 120, 0, 0, 262);
  vignette.addColorStop(0, "rgba(40,20,6,0)");
  vignette.addColorStop(0.6, "rgba(40,20,6,0.12)");
  vignette.addColorStop(1, "rgba(40,20,6,0.38)");
  target.fillStyle = vignette;
  target.fillRect(-CX, -CY / 1.6, TILT_WORLD_W, TILT_WORLD_H / 1.6);
  target.restore();
  if (l && layer) {
    const fade = l.createLinearGradient(0, 0, 0, TILT_WORLD_H);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(48 / TILT_WORLD_H, "rgba(0,0,0,1)");
    fade.addColorStop(1 - 48 / TILT_WORLD_H, "rgba(0,0,0,1)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    l.globalCompositeOperation = "destination-in";
    l.fillStyle = fade;
    l.fillRect(0, 0, TILT_WORLD_W, TILT_WORLD_H);
    c.drawImage(layer as CanvasImageSource, 0, 0, TILT_WORLD_W, TILT_WORLD_H);
  }
  c.restore();
}

/** The disc's carved groove and bevelled rim, about the disc's centre (static: in the cached board layer). */
export function drawDiscBed(ctx: CanvasRenderingContext2D, TILT_DISC_R = TILT_R0): void {
  // Polish G: the disc sits in a carved groove in the board, casting a soft shadow down-right.
  // Polish A4: a deeper drop shadow under it.
  const drop = ctx.createRadialGradient(8, 6, TILT_DISC_R - 12, 8, 6, TILT_DISC_R + 13);
  drop.addColorStop(0, "rgba(24,10,2,0.85)");
  drop.addColorStop(0.5, "rgba(24,10,2,0.4)");
  drop.addColorStop(1, "rgba(24,10,2,0)");
  ctx.fillStyle = drop;
  ctx.beginPath();
  ctx.arc(8, 6, TILT_DISC_R + 13, 0, Math.PI * 2);
  ctx.fill();
  const groove = ctx.createRadialGradient(3, 4, TILT_DISC_R - 4, 3, 4, TILT_DISC_R + 12);
  groove.addColorStop(0, "rgba(40,20,6,0.55)");
  groove.addColorStop(1, "rgba(40,20,6,0)");
  ctx.fillStyle = groove;
  ctx.beginPath();
  ctx.arc(3, 4, TILT_DISC_R + 12, 0, Math.PI * 2);
  ctx.fill();
  // Disc rim: darker wood ring just outside the sim's disc, bevelled (lit upper left).
  ctx.fillStyle = TOY_WOOD_DARK;
  ctx.beginPath();
  ctx.arc(0, 0, TILT_DISC_R + 6, 0, Math.PI * 2);
  ctx.fill();
  // The bevel: a bright lit face on the upper left, a dark one on the lower right.
  const bevel = ctx.createLinearGradient(-TILT_DISC_R, -TILT_DISC_R, TILT_DISC_R, TILT_DISC_R);
  bevel.addColorStop(0, "rgba(255,236,196,0.95)");
  bevel.addColorStop(0.35, "rgba(255,226,180,0.35)");
  bevel.addColorStop(0.6, "rgba(20,8,2,0.15)");
  bevel.addColorStop(1, "rgba(20,8,2,0.7)");
  ctx.strokeStyle = bevel;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, TILT_DISC_R + 3.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "rgba(255,246,220,0.85)";
  ctx.beginPath();
  ctx.arc(0, 0, TILT_DISC_R + 4.8, Math.PI * 0.95, Math.PI * 1.55);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(20,8,2,0.6)";
  ctx.beginPath();
  ctx.arc(0, 0, TILT_DISC_R + 0.6, 0, Math.PI * 2);
  ctx.stroke();
}

/** Polish A4: a soft marble shadow, cast down-right from the screen-fixed lamp (offset turned into the disc's frame). */
export function marbleShadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  const dx = 1.6 * Math.cos(-rot) - 2.4 * Math.sin(-rot);
  const dy = 1.6 * Math.sin(-rot) + 2.4 * Math.cos(-rot);
  const g = ctx.createRadialGradient(x + dx, y + dy, r * 0.4, x + dx, y + dy, r * 1.25);
  g.addColorStop(0, "rgba(30,14,4,0.45)");
  g.addColorStop(1, "rgba(30,14,4,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x + dx, y + dy, r * 1.25, 0, Math.PI * 2);
  ctx.fill();
}

/** Polish A4: a glossy window highlight and a soft rim light over a marble, screen-fixed (inside its circle). */
export function marbleGloss(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-rot);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.42, r * 0.34, r * 0.17, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = Math.max(0.6, r * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, Math.PI * 0.2, Math.PI * 0.75);
  ctx.stroke();
  ctx.restore();
}

/** tiltRev 2 bonus star: a gold five-point star filling most of its dead-end cell. */
function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-rot);
  // Polish A4: a warm glow round the star (light only).
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.6);
  glow.addColorStop(0, "rgba(255,240,140,0.9)");
  glow.addColorStop(0.4, "rgba(255,220,80,0.45)");
  glow.addColorStop(1, "rgba(255,210,63,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  const face = ctx.createLinearGradient(0, -r, 0, r);
  face.addColorStop(0, "#FFF2A0");
  face.addColorStop(0.5, STAR_GOLD);
  face.addColorStop(1, "#E8A21E");
  ctx.fillStyle = face;
  ctx.fill();
  ctx.strokeStyle = STAR_EDGE;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath();
  ctx.arc(-r * 0.16, -r * 0.2, Math.max(0.8, r * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function walls(ctx: CanvasRenderingContext2D, m: Maze, o: number, dx: number, dy: number) {
  ctx.beginPath();
  for (let c = 0; c < m.n * m.n; c++) {
    if (!m.inside[c]) continue;
    for (let d = 0; d < 4; d++) {
      if (c === m.exit && d === m.exitDir) continue;
      // tiltRev 2: the amber marble's exit is open too (it was drawn shut, so its cup looked sealed off).
      if (c === m.exit2 && d === m.exitDir2) continue;
      if (openNeighbour(m, c, d) >= 0) continue;
      const i = (c % m.n) + DX[d]!;
      const j = Math.trunc(c / m.n) + DY[d]!;
      const nIn = i >= 0 && j >= 0 && i < m.n && j < m.n && m.inside[j * m.n + i] === 1;
      if (nIn && d >= 2) continue;
      edge(ctx, m, c, d, o, dx, dy);
    }
  }
  ctx.stroke();
}

function padlock(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, open: number) {
  ctx.save();
  ctx.strokeStyle = TOY_BRASS_DARK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - w * 0.25 - open * w * 0.25, w * 0.32, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = TOY_BRASS;
  ctx.fillRect(x - w / 2, y - w * 0.25, w, w * 0.7);
  ctx.fillStyle = TOY_INK;
  ctx.fillRect(x - 1, y, 2, w * 0.25);
  ctx.restore();
}

/** The maze's pits, in the disc's rotating frame. */
export function drawPits(ctx: CanvasRenderingContext2D, m: Maze): void {
  const cs = m.cs / FP;
  const o = (m.n * cs) / 2;
  // Full square collision footprint; rounded bevel stays inside the dark cut.
  const pr = cs / 4;
  for (const p of m.pits) {
    const x = (p % m.n) * cs + cs / 2 - o;
    const y = Math.trunc(p / m.n) * cs + cs / 2 - o;
    ctx.fillStyle = "#120A05";
    ctx.fillRect(x - pr, y - pr, pr * 2, pr * 2);
    // Polish G: depth inside the square: black at the centre, warm wood showing at the sides.
    const deep = ctx.createRadialGradient(x, y, 0, x, y, pr * 1.3);
    deep.addColorStop(0, "#000000");
    deep.addColorStop(0.6, "#0E0703");
    deep.addColorStop(1, "#3A2210");
    ctx.fillStyle = deep;
    ctx.fillRect(x - pr, y - pr, pr * 2, pr * 2);
    // Polish A4: a deeper pit: its inner walls, shadowed at the top and left, the lit bottom wall showing.
    const wall = Math.max(1.5, pr * 0.32);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - pr, y - pr, pr * 2, wall);
    ctx.fillRect(x - pr, y - pr, wall, pr * 2);
    ctx.fillStyle = "rgba(120,70,30,0.55)";
    ctx.fillRect(x - pr + wall, y + pr - wall, pr * 2 - wall, wall);
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(x - pr * 0.45, y - pr * 0.45, pr * 0.9, pr * 0.9);
    ctx.strokeStyle = TOY_WOOD_DARK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - pr + 0.75, y - pr + 0.75, pr * 2 - 1.5, pr * 2 - 1.5, 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,230,190,0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - pr + 2, y + pr - 0.5);
    ctx.lineTo(x + pr - 2, y + pr - 0.5);
    ctx.stroke();
  }
}

/** Raised wooden strips with a slight shadow, in the disc's rotating frame. */
export function drawStrips(ctx: CanvasRenderingContext2D, m: Maze, lite: boolean): void {
  const o = (m.n * (m.cs / FP)) / 2;
  // Reduced effects (lib/fx/lowEnd.ts, slow devices only): the strips keep their shadow, body and
  // top edge; the soft outer shadow and the faint highlight are skipped (the strips' footprint is unchanged).
  ctx.lineCap = "round";
  if (!lite) {
    ctx.strokeStyle = "rgba(30,15,5,0.35)";
    ctx.lineWidth = 4.5;
    walls(ctx, m, o, 2.2, 2.9);
  }
  // Polish A4: deeper carving: a darker edge on the shadow side and a brighter lit edge.
  ctx.strokeStyle = "rgba(30,15,5,0.7)";
  ctx.lineWidth = 3;
  walls(ctx, m, o, 1.4, 1.9);
  ctx.strokeStyle = STRIP;
  ctx.lineWidth = 3;
  walls(ctx, m, o, 0, 0);
  ctx.strokeStyle = "rgba(50,24,8,0.8)";
  ctx.lineWidth = 1;
  walls(ctx, m, o, 0.9, 0.9);
  ctx.strokeStyle = STRIP_TOP;
  ctx.lineWidth = 1.2;
  walls(ctx, m, o, -0.5, -0.5);
  if (!lite) {
    ctx.strokeStyle = "rgba(255,240,210,0.85)";
    ctx.lineWidth = 0.9;
    walls(ctx, m, o, -1, -1);
  }
}

/** Reduced effects only: the disc, pits and strips of one maze at the canvas's scale (null without offscreen canvases). */
const mazeSprites = new WeakMap<Maze, { k: number; sprite: ArtCanvas | null }>();
function mazeSprite(ctx: CanvasRenderingContext2D, m: Maze): ArtCanvas | null {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const k = Math.round(Math.max(0.25, Math.min(2, t ? Math.hypot(t.a, t.b) : 1)) * 100) / 100;
  const old = mazeSprites.get(m);
  if (old && old.k === k) return old.sprite;
  const size = Math.ceil((TILT_DISC_R * 2 + 2) * k);
  const canvas = artCanvas(size, size);
  const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
  if (canvas && c) {
    c.scale(size / (TILT_DISC_R * 2 + 2), size / (TILT_DISC_R * 2 + 2));
    c.translate(TILT_DISC_R + 1, TILT_DISC_R + 1);
    c.save();
    c.beginPath();
    c.arc(0, 0, TILT_DISC_R + 1, 0, Math.PI * 2);
    c.clip();
    paintDisc(c);
    drawPits(c, m);
    drawStrips(c, m, true);
    c.restore();
  }
  const sprite = canvas && c ? canvas : null;
  mazeSprites.set(m, { k, sprite });
  return sprite;
}

/** The maze drawing through the shared success layer (presentation only). */
function draw(ctx: CanvasRenderingContext2D, state: TiltState, size: CanvasSize): void {
  // tiltRev 8 states (replays, reveals and icons reach this draw too) take the expansion's.
  if (state.xp) return drawX(ctx, state, size);
  arcadeFx(ctx, TILT_FX, state, () => drawWorld(ctx, state, size), size);
}

function drawWorld(ctx: CanvasRenderingContext2D, state: TiltState, size: CanvasSize): void {
  const scale = Math.min(size.width / TILT_WORLD_W, size.height / TILT_WORLD_H);
  const ox = (size.width - TILT_WORLD_W * scale) / 2;
  const oy = (size.height - TILT_WORLD_H * scale) / 2;
  const m = state.list[Math.min(state.level, state.list.length - 1)]!;
  const cs = m.cs / FP;
  const o = (m.n * cs) / 2;
  const cup = cupOf(m, o);
  // Rev 2 remembers both cups and which marbles were still out, so whichever finished last sinks into its own cup.
  const finish = toyChangeAge(
    ctx,
    "tilt-mazes",
    state.mazes,
    state.rev
      ? {
          blue: cupOf(m, o, m.exit, m.exitDir, true),
          amber: state.b && (m.exit2 ?? -1) >= 0 ? cupOf(m, o, m.exit2!, m.exitDir2!, true) : null,
          aHome: !!state.aHome,
          bHome: !!state.bHome,
          r: m.br / FP,
        }
      : cup,
  );
  const gate = toyChangeAge(ctx, "tilt-gate", state.level * 2 + state.gate);
  const rot = (state.angle / 65536) * Math.PI * 2;

  // Low-end performance (16 Oct 2026): the tabletop, board and the disc's groove and rim never move,
  // so they are one cached layer (cache.renderer deviceLayer; the same pixels). The maze text above
  // the groove is drawn after it, as before (they never overlap: the text ends 8 px above the groove).
  deviceLayer(ctx, `tilt-board:${ox},${oy},${scale}`, (c) => {
    // 17 Oct 2026 (screen fill-ins, display only): no table or rim round the board inside the canvas; any
    // sub-pixel margin is the board's edge oak, so the world meets the scene's oak with no dark line.
    c.fillStyle = "#9A7347";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.save();
    c.translate(ox, oy);
    c.scale(scale, scale);
    toyBoard(c, 0, 0, TILT_WORLD_W, TILT_WORLD_H, 10, false);
    drawTableDressing(c);
    c.translate(CX, CY);
    drawDiscBed(c);
    c.restore();
  });
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  ctx.fillStyle = TOY_INK;
  ctx.font = "600 16px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText(`Maze ${Math.min(TILT_MAX_MAZES, state.mazes + 1)} / ${TILT_MAX_MAZES}`, 14, 26);
  if (state.rev) {
    ctx.textAlign = "right";
    ctx.fillText(`Stars ${state.stars ?? 0} / ${tiltTotalStars(state)}`, TILT_WORLD_W - 14, 26);
    ctx.textAlign = "left";
  }

  ctx.translate(CX, CY);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, TILT_DISC_R + 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(rot);
  // Reduced effects (lib/fx/lowEnd.ts, slow devices only): the disc, its pits and its strips are one
  // sprite per maze, drawn rotated in one copy (no gloss; cups and stars then sit over the strips).
  // The sprite is the same geometry at the canvas's scale: nothing that collides moves.
  const baked = arcadeReducedEffects() ? mazeSprite(ctx, m) : null;
  if (baked) ctx.drawImage(baked as CanvasImageSource, -TILT_DISC_R - 1, -TILT_DISC_R - 1, TILT_DISC_R * 2 + 2, TILT_DISC_R * 2 + 2);
  else {
    drawDiscSurface(ctx);
    ctx.save();
    ctx.rotate(-rot);
    const gloss = ctx.createRadialGradient(-TILT_DISC_R * 0.45, -TILT_DISC_R * 0.5, 10, 0, 0, TILT_DISC_R);
    gloss.addColorStop(0, "rgba(255,236,196,0.46)");
    gloss.addColorStop(0.6, "rgba(255,246,220,0)");
    gloss.addColorStop(1, "rgba(60,30,10,0.32)");
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.arc(0, 0, TILT_DISC_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawPits(ctx, m);
  }

  if (state.rev) {
    // Rev 2: bigger rimmed cups in each marble's colour; a stars in dead-end detours.
    drawBigCup(ctx, cupOf(m, o, m.exit, m.exitDir, true), TILT_MARBLE_BLUE, CUP_GLASS, !!state.aHome);
    if ((m.exit2 ?? -1) >= 0) drawBigCup(ctx, cupOf(m, o, m.exit2!, m.exitDir2!, true), TILT_MARBLE_AMBER, CUP_AMBER_GLASS, !!state.bHome);
    (m.stars ?? []).forEach((_c, k) => {
      if ((state.starGot ?? [])[k]) return;
      // tiltRev 4 stars sit at their own point (a hole's mouth); earlier ones at their cell's centre.
      const p = tiltStarPoint(m, k);
      drawStar(ctx, p.x / FP - o, p.y / FP - o, cs * 0.3, rot);
    });
  } else {
  // Blue glass cup: the soft glow is contained in the existing outer ring.
  const cupGlow = ctx.createRadialGradient(cup.x, cup.y, cup.r * 0.5, cup.x, cup.y, cup.r + 2);
  cupGlow.addColorStop(0, CUP_GLASS);
  cupGlow.addColorStop(1, CUP_GLOW);
  ctx.fillStyle = cupGlow;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CUP_GLASS;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, cup.r + 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = TOY_BRASS;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = CUP_BLUE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cup.x, cup.y, Math.max(1, cup.r - 1), 0, Math.PI * 2);
  ctx.stroke();
  }

  if (!baked) drawStrips(ctx, m, false);

  if (m.crevice >= 0) {
    const lx = (m.lock % m.n) * cs + cs / 2 - o;
    const ly = Math.trunc(m.lock / m.n) * cs + cs / 2 - o;
    const w = Math.max(6, cs * 0.34);
    const anim = state.gate === 1 && !reducedMotion() && gate.age < 450 ? gate.age / 450 : state.gate === 1 ? 1 : 0;
    if (state.gate === 0) {
      ctx.strokeStyle = TOY_BRASS;
      ctx.lineWidth = 4;
      ctx.beginPath();
      edge(ctx, m, m.crevice, m.gateDir, o);
      ctx.stroke();
      padlock(ctx, lx, ly, w, 0);
    } else if (anim < 1) {
      // Latch swings open about its first end and fades.
      const x = (m.crevice % m.n) * cs - o;
      const y = Math.trunc(m.crevice / m.n) * cs - o;
      const d = m.gateDir;
      const ax = d === 0 ? x + cs : x;
      const ay = d === 1 ? y + cs : y;
      const horizontal = d === 1 || d === 3;
      ctx.save();
      ctx.globalAlpha = 1 - anim;
      ctx.translate(ax, ay);
      ctx.rotate((horizontal ? -1 : 1) * anim * (Math.PI / 2));
      ctx.strokeStyle = TOY_BRASS;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      if (horizontal) ctx.lineTo(cs, 0);
      else ctx.lineTo(0, cs);
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 1 - anim;
      padlock(ctx, lx, ly, w, anim);
      ctx.globalAlpha = 1;
    }
    if (state.chaser) {
      marbleShadow(ctx, state.chaser.x / FP - o, state.chaser.y / FP - o, m.br / FP, rot);
      toyMarble(ctx, state.chaser.x / FP - o, state.chaser.y / FP - o, m.br / FP, TILT_MARBLE_RED, -rot, 2);
    }
  }

  // Finishing a maze: the marble sinks into the previous maze's cup.
  type Cup = { x: number; y: number; r: number };
  type Rev2Finish = { blue: Cup; amber: Cup | null; aHome: boolean; bHome: boolean; r: number };
  const prev2 = state.rev ? (finish.before as Rev2Finish | undefined) : undefined;
  if (prev2 && finish.age < 400 && !reducedMotion()) {
    // Rev 2: each marble that was still rolling when the maze ended (the last one home) sinks into its own cup.
    const u = finish.age / 400;
    ctx.globalAlpha = 1 - u;
    if (!prev2.aHome) tiltMarbleArt(ctx, prev2.blue.x, prev2.blue.y, prev2.r * (1 - 0.6 * u), TILT_MARBLE_BLUE, -rot);
    if (prev2.amber && !prev2.bHome) tiltMarbleArt(ctx, prev2.amber.x, prev2.amber.y, prev2.r * (1 - 0.6 * u), TILT_MARBLE_AMBER, -rot, 3);
    ctx.globalAlpha = 1;
  }
  const prevCup = state.rev ? undefined : (finish.before as Cup | undefined);
  if (prevCup && finish.age < 400 && !reducedMotion()) {
    const u = finish.age / 400;
    ctx.globalAlpha = 1 - u;
    tiltMarbleArt(ctx, prevCup.x, prevCup.y, prevCup.r * (1 - 0.6 * u), TILT_MARBLE_BLUE, -rot);
    ctx.globalAlpha = 1;
  }
  if (state.rev) {
    // Rev 2: a marble in its cup rests at the cup's centre; the amber marble is code art.
    const mr = m.br / FP;
    if (state.b) {
      const cup = cupOf(m, o, m.exit2!, m.exitDir2!, true);
      const at = state.bHome ? cup : { x: state.b.x / FP - o, y: state.b.y / FP - o };
      if (!(state.ended === 1 && state.mazes >= TILT_MAX_MAZES)) {
        if (!state.bHome) marbleShadow(ctx, at.x, at.y, mr, rot);
        tiltMarbleArt(ctx, at.x, at.y, mr, TILT_MARBLE_AMBER, -rot, 3);
      }
    }
    if (state.aHome) {
      const cup = cupOf(m, o, m.exit, m.exitDir, true);
      tiltMarbleArt(ctx, cup.x, cup.y, mr, TILT_MARBLE_BLUE, -rot);
    }
  }
  if (!(state.ended === 1 && state.mazes >= TILT_MAX_MAZES) && !state.aHome) {
    // Art pilot (Toybox): marble sprite fills the marble's collision circle; code art when absent.
    const mx = state.x / FP - o, my = state.y / FP - o, mr = m.br / FP;
    marbleShadow(ctx, mx, my, mr, rot);
    if (!tiltRenderedMarble(ctx, mx, my, mr, TILT_MARBLE_BLUE, -rot) && !drawArtSprite(ctx, "toybox", "marble", mx - mr, my - mr, mr * 2, mr * 2, { angle: -rot })) tiltMarbleArt(ctx, mx, my, mr, TILT_MARBLE_BLUE, -rot);
    marbleGloss(ctx, mx, my, mr, rot);
    // The marbles roll through each other, and pressed into the same corner they sit exactly on top of
    // each other (and then move as one). The blue one is drawn last, so it used to hide the amber one
    // completely: while their centres are within a marble radius, the amber marble's right half is drawn
    // over the blue one, so the pair reads as one half-blue, half-amber marble and neither disappears.
    if (state.b && !state.bHome) {
      const bx = state.b.x / FP - o, by = state.b.y / FP - o;
      if (Math.hypot(bx - mx, by - my) < mr) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, mr, -Math.PI / 2, Math.PI / 2);
        ctx.closePath();
        ctx.clip();
        tiltMarbleArt(ctx, bx, by, mr, TILT_MARBLE_AMBER, -rot, 3);
        ctx.restore();
      }
    }
  }
  ctx.restore();
  ctx.restore();
}

export const tiltArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltGame, draw };
/** tiltRev 2 with the same art (the drawing reads the revision from the state). */
export const tiltRev2ArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltRev2Game, draw };
const tiltBandArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltBandGame, draw };
const tiltTunecArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltTunecGame, draw };
const tiltTargetArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltTargetGame, draw };
const tiltStrictArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltStrictGame, draw };
export function tiltArtGameFor(rev?: number | null, level?: unknown): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  // tiltRev 14 (the Strategy redesign build): the leaned game in tiltRev 12's art, the pad and the in-world finish over it.
  if (rev === TILT_REV_LEAN) return tiltLeanArtGame(isTiltLevel(level) ? level : undefined);
  // tiltRev 15 (pressure plates): the same art, with the plates drawn plainly.
  if (rev === TILT_REV_PLATES || rev === TILT_REV_TIMED) return tiltPlatesArtGame(isTiltLevel(level) ? level : undefined, rev === TILT_REV_TIMED ? 16 : 15);
  // D6: tiltRev 13 plays tiltRev 12's world (Normal its first three mazes, a level D6's own mazes) in tiltRev 12's art.
  if (rev === TILT_REV_THREE && isTiltLevel(level)) return tiltLevelArtGameV13(level);
  if (rev === TILT_REV_THREE) return tiltThreeArtGame;
  // Levels (stage 3): a tiltRev 12 round dealt at easy, hard or expert draws its level's game (tiltRev 12's art).
  if (rev === TILT_REV_BIG && isTiltLevel(level)) return tiltLevelArtGame(level);
  if (rev === TILT_REV_BIG) return tiltBigArtGame;
  if (rev === TILT_REV_PAR) return tiltParArtGame;
  if (rev === TILT_REV_STD) return tiltStdArtGame;
  if (rev === TILT_REV_LIFT) return tiltLiftArtGame;
  if (rev === TILT_REV_EXPAND) return tiltExpandArtGame;
  if (rev === TILT_REV_STRICT) return tiltStrictArtGame;
  if (rev === TILT_REV_TARGET) return tiltTargetArtGame;
  if (rev === TILT_REV_TUNEC) return tiltTunecArtGame;
  if (rev === TILT_REV_BAND) return tiltBandArtGame;
  return rev === TILT_REV ? tiltRev2ArtGame : tiltArtGame;
}

/**
 * Arena scene (15 Oct 2026, display only; arenaScene.renderer.ts): more of the lamp-lit
 * table round the board (above and below it: the stage centres Tilt's world in its box). The board's own dark rim (just outside the world, as toyBoard
 * draws it) sits on wooden table planks; the board, disc and maze are unchanged.
 */
export function tiltArenaScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  // 17 Oct 2026 (screen fill-ins, display only): the board's oak runs on to the screen's edges with no
  // rim, so the maze and its surroundings are one wooden scene (arenaFills.renderer.ts, tiltFill).
  tiltFill(ctx, view, TILT_WORLD_W, TILT_WORLD_H);
}

/** The arena scene for a stored round's revision (tiltRev 8: the taller world). */
export function tiltArenaSceneFor(rev?: number | null): (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void {
  if (!tiltIsExpand(rev)) return tiltArenaScene;
  // tiltRev 12: the dark walnut table runs on to the screen's edges.
  if (rev === TILT_REV_BIG) return (ctx, view) => tiltWalnutFill(ctx, view, TILT_X_W, TILT_X_H);
  // D6: tiltRev 13 plays tiltRev 12's walnut world (and tiltRev 14 the same).
  if (rev === TILT_REV_THREE || rev === TILT_REV_LEAN || rev === TILT_REV_PLATES || rev === TILT_REV_TIMED) return (ctx, view) => tiltWalnutFill(ctx, view, TILT_X_W, TILT_X_H);
  return (ctx, view) => tiltFill(ctx, view, TILT_X_W, TILT_X_H);
}

/* ================= Expansion (tiltRev 8, 25 Oct 2026) ================= */

/*
 * tiltRev 8 draws its bigger mazes through a fixed camera (display only; until 27 Oct 2026 it followed the
 * marbles): the disc's centre stands at the screen's centre, scaled so the whole disc fits the width
 * (tiltFixedZoom), and the drawing turns about it. The sim never reads it: gravity is turned into the maze
 * frame by the angle alone. The table is screen-fixed (as the board always was); the disc turns with the maze.
 * Ice is frosted cells, keys are brass (or verdigris) keys with a matching gate across the route, quick
 * stars carry a draining ring for their window, and a marble the camera cannot show gets an edge arrow.
 */

// Subtler since 27 Oct 2026 (Joe's phone notes): a light frost, so the maze's walls and openings read through it.
const ICE_FROST = "rgba(214,240,255,0.2)";
const ICE_EDGE = "rgba(255,255,255,0.26)";
const ICE_GLINT = "rgba(255,255,255,0.5)";
/** Key and gate colours, by key: brass, then verdigris. */
export const KEY_COLOURS = [
  { body: TOY_BRASS, dark: TOY_BRASS_DARK, lit: "#FFE9A8" },
  { body: "#3FA79A", dark: "#1E5E57", lit: "#B5F0E6" },
] as const;
const QUICK_RING = "#FFF1B0";
const QUICK_RING_LATE = "#FF9A3D";

/** The disc's radius for a maze (px): its grid's half-width and a rim's margin. */
export function discRadiusX(m: Maze, big = false): number {
  // tiltRev 12: a wider rim, so the bigger cups sit on the disc.
  if (big) return (m.n * (m.cs / FP)) / 2 + TILT_B_RIM;
  return (m.n * (m.cs / FP)) / 2 + 16;
}

/** The last view any canvas drew: its turn and zoom (the success layer's pops read it to place themselves). */
let lastView: { rot: number; zoom: number; at?: (x: number, y: number) => { x: number; y: number } } = { rot: 0, zoom: 1 };

/**
 * The fixed camera's zoom for a maze (display only; Joe's phone notes, 27 Oct 2026: the view no longer pans with
 * the marbles): the disc, its rim and groove fill the world's width, centred, so the whole maze is always on
 * screen and only the board turns. Mazes 1–3 draw at about 0.98, 0.86 and 0.77 of their size; tiltRev 10's fourth maze
 * (19 cells of 16 px, a 336 px disc) at full size, a smaller disc on screen than maze 3's.
 */
function tiltFixedZoom(R: number): number {
  return Math.min(1, (TILT_X_W / 2 - 4) / (R + 10));
}

/**
 * The Strategy overhaul (15 Nov 2026, display only; tiltRev 12): every maze's disc, rim included, fills the width
 * (smaller mazes drawn larger, the largest no longer shrunk), so maze 4's paths read on a phone. Older revisions keep
 * tiltFixedZoom.
 */
export function tiltFillZoom(R: number): number {
  return (TILT_X_W / 2 - 3) / (R + 9);
}

/** The disc face for a radius (cached sprite per radius). */
const discSpritesX = new Map<number, ArtCanvas | null>();
function drawDiscSurfaceX(ctx: CanvasRenderingContext2D, r: number): void {
  let sprite = discSpritesX.get(r);
  if (sprite === undefined) {
    const size = Math.ceil((r * 2 + 2) * DISC_SCALE);
    const canvas = artCanvas(size, size);
    const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
    if (canvas && c) {
      c.scale(DISC_SCALE, DISC_SCALE);
      c.translate(r + 1, r + 1);
      paintDisc(c, r);
    }
    sprite = canvas && c ? canvas : null;
    discSpritesX.set(r, sprite);
  }
  if (sprite) ctx.drawImage(sprite as CanvasImageSource, -r - 1, -r - 1, r * 2 + 2, r * 2 + 2);
  else paintDisc(ctx, r);
}

/**
 * tiltRev 8 sprites (presentation only): pieces drawn every frame about a fixed point (the rim's bevel and drop
 * shadow, the lamp's gloss, a star), baked once per size and canvas scale and blitted. At 4× CPU slowdown their
 * gradients and paths cost most of the frame.
 */
const spritesX = new Map<string, ArtCanvas | null>();
function blitX(ctx: CanvasRenderingContext2D, key: string, half: number, paint: (c: CanvasRenderingContext2D) => void): void {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const k = Math.round(Math.max(0.25, Math.min(3, t ? Math.hypot(t.a, t.b) : 1)) * 20) / 20;
  const id = `${key}@${k}`;
  let sprite = spritesX.get(id);
  if (sprite === undefined) {
    const size = Math.ceil(half * 2 * k);
    const canvas = artCanvas(size, size);
    const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
    if (canvas && c) {
      c.scale(size / (half * 2), size / (half * 2));
      c.translate(half, half);
      paint(c);
    }
    sprite = canvas && c ? canvas : null;
    if (spritesX.size > 64) spritesX.clear();
    spritesX.set(id, sprite);
  }
  if (sprite) ctx.drawImage(sprite as CanvasImageSource, -half, -half, half * 2, half * 2);
  else paint(ctx);
}
/** A star upright on the screen at (x, y) in the disc's frame, from its sprite. */
function drawStarX(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-rot);
  blitX(ctx, `star:${r.toFixed(2)}`, r * 2.7, (c) => drawStar(c, 0, 0, r, 0));
  ctx.restore();
}

/** Frosted ice over a maze's iced cells (in the disc's frame, under the strips). */
function drawIce(ctx: CanvasRenderingContext2D, m: Maze, o: number): void {
  if (!m.ice) return;
  const cs = m.cs / FP;
  for (let c = 0; c < m.n * m.n; c++) {
    if (m.ice[c] !== 1) continue;
    const x = (c % m.n) * cs - o;
    const y = Math.trunc(c / m.n) * cs - o;
    ctx.fillStyle = ICE_FROST;
    ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
    // A pale rim and two glints per cell (fixed per cell), so the patch reads as ice, not paint.
    ctx.strokeStyle = ICE_EDGE;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 2, y + 2, cs - 4, cs - 4);
    const h = Math.imul(c + 17, 2654435761) >>> 0;
    ctx.strokeStyle = ICE_GLINT;
    ctx.lineWidth = 1.1;
    for (let k = 0; k < 2; k++) {
      const gx = x + 5 + ((h >>> (k * 7)) % Math.max(1, cs - 14));
      const gy = y + 5 + ((h >>> (k * 7 + 3)) % Math.max(1, cs - 14));
      ctx.beginPath();
      ctx.moveTo(gx, gy + 5);
      ctx.lineTo(gx + 5, gy);
      ctx.stroke();
    }
  }
}

/** tiltRev 14 (the Strategy redesign): the mockup's table and disc are the build's walnut under a brighter lamp, sampled
 * at 3.2x (table) and 2.08x (disc face) the old walnut's linear colour. tilt3d uses the same numbers. */
export const TILT_LEAN_TABLE_LIFT = 3.2;
export const TILT_LEAN_DISC_LIFT = 2.08;
/** The 2D table starts from the darker walnut (#2B1A10, not the 3D table's colour), so it takes a larger lift to reach the mockup's orange. */
const TILT_LEAN_TABLE_LIFT_2D = 6.8;
const srgbToLin = (v: number): number => (v <= 10 ? v / 3294.6 : Math.pow((v / 255 + 0.055) / 1.055, 2.4));
const linToSrgb = (v: number): number => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.min(1, v), 1 / 2.4) - 0.055));
const liftLut = new Map<number, Uint8ClampedArray>();
/** Multiplies a canvas's colours in linear light (one pass over a cached layer, never per frame). */
function liftPixels(c: CanvasRenderingContext2D, mul: number): void {
  if (typeof c.getImageData !== "function") return;
  let lut = liftLut.get(mul);
  if (!lut) {
    lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) lut[v] = linToSrgb(srgbToLin(v) * mul);
    liftLut.set(mul, lut);
  }
  const w = c.canvas.width, h = c.canvas.height;
  if (!w || !h) return;
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = lut[d[i]!]!;
    d[i + 1] = lut[d[i + 1]!]!;
    d[i + 2] = lut[d[i + 2]!]!;
  }
  c.putImageData(img, 0, 0);
}

/** The disc, its pits, its ice and its strips for one maze, at the canvas's scale (one sprite per maze and scale). */
const mazeSpritesX = new WeakMap<Maze, { k: number; sprite: ArtCanvas | null }>();
function mazeSpriteX(ctx: CanvasRenderingContext2D, m: Maze, lite: boolean, big = false, warm = false): ArtCanvas | null {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const k = Math.round(Math.max(0.25, Math.min(2.5, t ? Math.hypot(t.a, t.b) : 1)) * 100) / 100 + (lite ? 1000 : 0) + (big ? 10000 + 100000 * strategyArtVersion() : 0) + (warm ? 0.001 : 0);
  const old = mazeSpritesX.get(m);
  if (old && old.k === k) return old.sprite;
  const R = discRadiusX(m, big);
  const scale = Math.round(k % 1000 * 100) / 100;
  const size = Math.ceil((R * 2 + 2) * scale);
  const canvas = artCanvas(size, size);
  const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
  if (canvas && c) {
    c.scale(size / (R * 2 + 2), size / (R * 2 + 2));
    c.translate(R + 1, R + 1);
    c.save();
    c.beginPath();
    c.arc(0, 0, R + 1, 0, Math.PI * 2);
    c.clip();
    if (big) paintWalnutDisc(c, R);
    else drawDiscSurfaceX(c, R);
    // tiltRev 14: the mockup's warm orange walnut (the disc face lifted before the ice, pits and strips go on).
    if (warm) liftPixels(c, TILT_LEAN_DISC_LIFT);
    drawIce(c, m, (m.n * (m.cs / FP)) / 2);
    drawPits(c, m);
    if (big) drawBrassStrips(c, m, lite);
    else drawStrips(c, m, lite);
    c.restore();
  }
  const sprite = canvas && c ? canvas : null;
  mazeSpritesX.set(m, { k, sprite });
  return sprite;
}

/** A small brass key, upright on the screen (rot undoes the disc's turn). */
function drawKey(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number, colour: (typeof KEY_COLOURS)[number], lite: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-rot);
  if (!lite) {
    const glow = ctx.createRadialGradient(0, 0, size * 0.2, 0, 0, size * 1.5);
    glow.addColorStop(0, "rgba(255,236,170,0.7)");
    glow.addColorStop(1, "rgba(255,236,170,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-0.6);
  ctx.fillStyle = colour.dark;
  ctx.strokeStyle = colour.dark;
  ctx.lineWidth = size * 0.22;
  ctx.lineCap = "round";
  // Shank and teeth.
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, 0);
  ctx.lineTo(size * 0.75, 0);
  ctx.moveTo(size * 0.55, 0);
  ctx.lineTo(size * 0.55, size * 0.28);
  ctx.moveTo(size * 0.75, 0);
  ctx.lineTo(size * 0.75, size * 0.32);
  ctx.stroke();
  ctx.strokeStyle = colour.body;
  ctx.lineWidth = size * 0.13;
  ctx.stroke();
  // Bow: a ring.
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = colour.dark;
  ctx.beginPath();
  ctx.arc(-size * 0.42, 0, size * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = size * 0.12;
  ctx.strokeStyle = colour.body;
  ctx.stroke();
  ctx.strokeStyle = colour.lit;
  ctx.lineWidth = Math.max(0.6, size * 0.05);
  ctx.beginPath();
  ctx.arc(-size * 0.42, 0, size * 0.28, Math.PI * 1.05, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
}

/** A shut gate: a bar along the cell edge in its key's colour with a keyhole plate (the old gate's latch). */
/**
 * tiltRev 15's pressure plates, drawn plainly (Codex builds the look): the dish is a ring at the sim's own rim
 * (TILT_PLATE.rim) in its gate's colour, faint when empty, filled while a marble sits in it, grey once its gate is locked
 * open. The gate is a bar while shut; dashes while only held open; two end posts once locked open.
 */
export function drawPlates(ctx: CanvasRenderingContext2D, m: Maze, state: TiltState, o: number): void {
  const keys = m.keys?.length ?? 0;
  const cs = m.cs / FP;
  m.plates!.forEach((c, k) => {
    const colour = KEY_COLOURS[(keys + k) % KEY_COLOURS.length]!;
    const locked = ((state.plateLock ?? 0) >> k) & 1;
    const down = ((state.plateDown ?? 0) >> k) & 1;
    const open = ((state.keysGot ?? 0) >> (keys + k)) & 1;
    const p = tiltCellCentre(m, c);
    const line = locked ? "#8C8478" : colour.body; // design-lint-ignore: 3D game art
    ctx.save();
    ctx.translate(p.x / FP - o, p.y / FP - o);
    ctx.beginPath();
    ctx.arc(0, 0, TILT_PLATE.rim - 1, 0, Math.PI * 2);
    ctx.fillStyle = down && !locked ? colour.body : "rgba(0,0,0,0.45)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = line;
    ctx.stroke();
    ctx.restore();
    const gc = m.gates![2 * (keys + k)]!;
    const gd = m.gates![2 * (keys + k) + 1]!;
    if (!open) {
      drawGateBar(ctx, m, gc, gd, o, colour, 0);
      return;
    }
    const x = (gc % m.n) * cs - o + (gd === 0 ? cs : 0);
    const y = Math.trunc(gc / m.n) * cs - o + (gd === 1 ? cs : 0);
    const across = gd === 1 || gd === 3;
    const [ex, ey] = across ? [x + cs, y] : [x, y + cs];
    ctx.save();
    ctx.strokeStyle = colour.lit;
    ctx.fillStyle = colour.body;
    if (!locked) {
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    for (const [px, py] of [[x, y], [ex, ey]] as const) {
      ctx.beginPath();
      ctx.arc(px, py, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawGateBar(ctx: CanvasRenderingContext2D, m: Maze, c: number, d: number, o: number, colour: (typeof KEY_COLOURS)[number], open: number): void {
  const cs = m.cs / FP;
  const x = (c % m.n) * cs - o;
  const y = Math.trunc(c / m.n) * cs - o;
  const ax = d === 0 ? x + cs : x;
  const ay = d === 1 ? y + cs : y;
  const horizontal = d === 1 || d === 3;
  ctx.save();
  ctx.globalAlpha = 1 - open;
  ctx.translate(ax, ay);
  // Opening swings it about its first end, as the old padlock gate did.
  ctx.rotate((horizontal ? -1 : 1) * open * (Math.PI / 2));
  const len = cs;
  ctx.lineCap = "round";
  ctx.strokeStyle = colour.dark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  if (horizontal) ctx.lineTo(len, 0);
  else ctx.lineTo(0, len);
  ctx.stroke();
  ctx.strokeStyle = colour.body;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = colour.lit;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(1, -1);
    ctx.lineTo(len - 1, -1);
  } else {
    ctx.moveTo(-1, 1);
    ctx.lineTo(-1, len - 1);
  }
  ctx.stroke();
  // The keyhole plate at the bar's middle.
  const px = horizontal ? len / 2 : 0;
  const py = horizontal ? 0 : len / 2;
  ctx.fillStyle = colour.body;
  ctx.strokeStyle = colour.dark;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(px, py, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = TOY_INK;
  ctx.beginPath();
  ctx.arc(px, py - 0.8, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(px - 0.6, py - 0.5, 1.2, 2.6);
  ctx.restore();
}

/** A quick star: the bonus star, and round it a ring that drains as its window runs out. */
function drawQuickStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, left: number, life: number, full: boolean, lite: boolean): void {
  const share = left / Math.max(1, life);
  // The last two seconds it fades away with its ring.
  const fade = Math.min(1, left / 120);
  ctx.save();
  ctx.globalAlpha = fade;
  drawStarX(ctx, x, y, r, rot);
  ctx.translate(x, y);
  ctx.rotate(-rot);
  ctx.strokeStyle = "rgba(60,30,8,0.45)";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.75, 0, Math.PI * 2);
  ctx.stroke();
  // Full points while the ring is pale gold; amber once they start to fall.
  ctx.strokeStyle = full ? QUICK_RING : QUICK_RING_LATE;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.75, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
  ctx.stroke();
  if (!lite) {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.05, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
    ctx.stroke();
  }
  ctx.restore();
}

/** An arrow on the screen's edge toward a marble the camera cannot show. */
function edgeArrow(ctx: CanvasRenderingContext2D, x: number, y: number, W: number, H: number, colour: string): void {
  const pad = 22;
  if (x > pad && x < W - pad && y > pad + 40 && y < H - pad) return;
  const cx = W / 2;
  const cy = H / 2;
  const dx = x - cx;
  const dy = y - cy;
  const s = Math.min((W / 2 - pad) / Math.max(1e-6, Math.abs(dx)), (H / 2 - pad - 20) / Math.max(1e-6, Math.abs(dy)));
  const ex = cx + dx * s;
  const ey = cy + dy * s;
  const a = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(a);
  ctx.fillStyle = "rgba(30,14,4,0.55)";
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-4, -6);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawX(ctx: CanvasRenderingContext2D, state: TiltState, size: CanvasSize): void {
  // tiltRev 15: the signed walnut table (Dec 2026, tiltTable.renderer.ts); the stamps before it keep the pictures below.
  if (state.plate) return drawTable(ctx, state, size, { play: false });
  arcadeFx(ctx, TILT_X_FX, state, () => drawWorldX(ctx, state, size), size);
  // tiltRev 14: the pad, callouts and in-world finish over the upright disc (the 2D fallback of the 3D table).
  if (state.lean) {
    const m = state.list[Math.min(state.level, state.list.length - 1)]!;
    const z = lastView.zoom;
    const R = discRadiusX(m, true);
    withWorldX(ctx, size, () => drawTiltLeanLayer(ctx, state, leanCup2D(state, z), TILT_X_H / 2 + R * z + 26, ...leanUnits(size)));
    return;
  }
  if (tiltShowsFinish(state)) drawTiltFinish(ctx, state, size);
}

/** Draws in the 440 × 820 world fitted and centred in `size` (as drawWorldX places it). */
/** World px per CSS px, and the screen's bottom edge in world px (the RUN BANKED plate sits 24 px off it). */
function leanUnits(size: CanvasSize): [number, number] {
  const scale = Math.min(size.width / TILT_X_W, size.height / TILT_X_H);
  return [1 / scale, TILT_X_H + (size.height - TILT_X_H * scale) / 2 / scale];
}

function withWorldX(ctx: CanvasRenderingContext2D, size: CanvasSize, draw: () => void): void {
  const scale = Math.min(size.width / TILT_X_W, size.height / TILT_X_H);
  ctx.save();
  ctx.translate((size.width - TILT_X_W * scale) / 2, (size.height - TILT_X_H * scale) / 2);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

/** The cup the run last finished into, in world px on the upright disc (the win's gold ring stands on it). */
function leanCup2D(state: TiltState, zoom: number): { x: number; y: number; r: number } | null {
  const m = state.list[Math.min(state.level, state.list.length - 1)];
  if (!m) return null;
  const o = (m.n * (m.cs / FP)) / 2;
  const two = !!state.b && (m.exit2 ?? -1) >= 0;
  const c = two && state.bHome && !state.aHome ? cupOfB(m, o) : two && (state.bHome ?? 0) ? cupOfB(m, o, m.exit2!, m.exitDir2!) : cupOfB(m, o);
  return { x: TILT_X_W / 2 + c.x * zoom, y: TILT_X_H / 2 + c.y * zoom, r: c.r * zoom };
}

/**
 * The 3D engine's pilot (14 Dec 2026, display only): everything the 2D renderer draws over the world (the HUD pills, the
 * success layer's words and edge effects, the finish plaque), on the stage's transparent 2D canvas over the 3D view.
 * `at` is the view's own projection of a maze point (maze-centred px) to world px, for the pops placed on the marble.
 */
export function drawTiltOverlay(
  ctx: CanvasRenderingContext2D,
  state: TiltState,
  size: CanvasSize,
  view: { rot: number; zoom: number; at: (x: number, y: number) => { x: number; y: number } },
): void {
  lastView = view;
  const W = TILT_X_W;
  const H = TILT_X_H;
  const scale = Math.min(size.width / W, size.height / H);
  const ox = (size.width - W * scale) / 2;
  const oy = (size.height - H * scale) / 2;
  const all = state.list.length;
  const done = state.ended === 1 && state.mazes >= all;
  arcadeFx(ctx, TILT_X_FX, state, () => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    drawBigHud(ctx, state, all, done);
    // tiltRev 14: the pad, callouts and in-world finish, placed by the 3D view's own projection.
    if (state.lean) {
      const m = state.list[Math.min(state.level, state.list.length - 1)]!;
      const R = discRadiusX(m, true);
      const c2 = leanCup2D(state, 1);
      const cup = c2 ? { ...view.at(c2.x - W / 2, c2.y - H / 2), r: c2.r * view.zoom } : null;
      drawTiltLeanLayer(ctx, state, cup, view.at(0, R + 14).y + 22, ...leanUnits(size));
    }
    ctx.restore();
  }, size);
  if (state.lean) return;
  if (tiltShowsFinish(state)) drawTiltFinish(ctx, state, size);
}

/** Stage 12 F5 (5 Dec 2026): a finished tiltRev 11+ run (par times recorded) ends on the Strategy family's plaque. */
export const tiltShowsFinish = (state: TiltState): boolean => state.ended !== 0 && !!state.parClean;

/**
 * The finish (the arcade finishes audit: "the maze just stops"): the plaque over the table, the mazes cleared counting
 * up, each finished maze's time landing in turn under it (display only; the stage holds FINISH_PLAQUE_MS).
 */
function drawTiltFinish(ctx: CanvasRenderingContext2D, state: TiltState, size: CanvasSize): void {
  const times = state.mazeTicks ?? [];
  const total = state.list.length;
  const done = Math.min(times.length, total);
  drawFinishPlaque(
    ctx,
    size.width,
    size.height,
    finishPlaqueAge(ctx, state.endedTick, "tilt"),
    {
      count: { value: done, after: ` / ${total} MAZES` },
      line: "CLEARED",
      chips: times.slice(0, 4).map((t, i) => ({ label: `Maze ${i + 1}`, value: `${(t / 60).toFixed(1)} s` })),
    },
    { still: reducedMotion(), cy: size.height * 0.42 },
  );
}

function drawWorldX(ctx: CanvasRenderingContext2D, state: TiltState, size: CanvasSize): void {
  const W = TILT_X_W;
  const H = TILT_X_H;
  const scale = Math.min(size.width / W, size.height / H);
  const ox = (size.width - W * scale) / 2;
  const oy = (size.height - H * scale) / 2;
  const m = state.list[Math.min(state.level, state.list.length - 1)]!;
  const cs = m.cs / FP;
  const o = (m.n * cs) / 2;
  // tiltRev 12 (3 Nov 2026): bigger marbles, cups and keys in a walnut and brass board, and the HUD in pills.
  const big = !!state.big;
  const R = discRadiusX(m, big);
  const lite = arcadeReducedEffects();
  const rot = (state.angle / 65536) * Math.PI * 2;
  const cupAt = (exit: number, exitDir: number) => (big ? cupOfB(m, o, exit, exitDir) : cupOf(m, o, exit, exitDir, true));
  const finish = toyChangeAge(ctx, "tilt-mazes", state.mazes, {
    blue: cupAt(m.exit, m.exitDir),
    amber: state.b && (m.exit2 ?? -1) >= 0 ? cupAt(m.exit2!, m.exitDir2!) : null,
    aHome: !!state.aHome,
    bHome: !!state.bHome,
    r: m.br / FP,
    level: state.level,
  });
  // tiltRev 15: the plates' gates share keysGot; only the keys' bits are a key taken.
  const keyAge = toyChangeAge(ctx, "tilt-keys", state.level * 8 + (state.plate ? (state.keysGot ?? 0) & ((1 << (m.keys?.length ?? 0)) - 1) : (state.keysGot ?? 0)));

  // The table: screen-fixed, one cached layer (the oak board, its planks and the lamplight pool).
  const warm = !!state.lean;
  deviceLayer(ctx, `tilt-x-board${big ? "-walnut" : ""}${warm ? "-warm" : ""}:${ox},${oy},${scale}`, (c) => {
    c.fillStyle = big ? WALNUT_TABLE : "#9A7347";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.save();
    c.translate(ox, oy);
    c.scale(scale, scale);
    if (big) drawWalnutTable(c, W, H);
    else {
      toyBoard(c, 0, 0, W, H, 10, false);
      drawTableDressing(c, W, H, W / 2, H / 2);
    }
    c.restore();
    // tiltRev 14: the mockup's warm orange wood table (the 2D walnut lifted to the 3D table's orange).
    if (warm) liftPixels(c, TILT_LEAN_TABLE_LIFT_2D);
  });
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  // The camera stays on the disc's centre (display only): screen = centre + zoom · rotate(angle) · maze point.
  const cam = { x: 0, y: 0 };
  const zoom = big ? tiltFillZoom(R) : tiltFixedZoom(R);
  lastView = { rot, zoom };
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.rotate(rot);
  // The Strategy overhaul, stage 2 (tiltRev 12; display only; the kit's variants, strategyFx.ts): a knock on a wall nudges
  // the disc a pixel and a half the way the marble was going; a finished maze spins away as the next one drops in.
  const fxm = fxMemory(ctx, "tilt-strategy", state.tick, () => ({ tick: -1, vx: 0, vy: 0, level: state.level, knock: -1000, kx: 0, ky: 0 }));
  if (state.tick !== fxm.tick) {
    if (state.level === fxm.level) {
      const hitX = Math.abs(fxm.vx) > 100 && state.vx === 0, hitY = Math.abs(fxm.vy) > 100 && state.vy === 0;
      if (hitX || hitY) { fxm.knock = state.tick; fxm.kx = hitX ? Math.sign(fxm.vx) : 0; fxm.ky = hitY ? Math.sign(fxm.vy) : 0; }
    }
    fxm.vx = state.vx; fxm.vy = state.vy; fxm.level = state.level; fxm.tick = state.tick;
  }
  const prevFinish = finish.before as { level: number } | undefined;
  const swapU = big && prevFinish && prevFinish.level !== state.level && finish.age < 500 ? finish.age / 500 : 1;
  const swapFx = fxAmount(strategyFx("slide"));
  if (big) {
    const nudge = fxAmount(strategyFx("tap")), age = state.tick - fxm.knock;
    if (nudge && age >= 0 && age < 6) ctx.translate(fxm.kx * 1.5 * nudge * (1 - age / 6), fxm.ky * 1.5 * nudge * (1 - age / 6));
    if (swapU < 1 && swapFx) { const e = swapU * swapU * (3 - 2 * swapU); ctx.scale(0.86 + 0.14 * e, 0.86 + 0.14 * e); }
  }

  // The groove and rim, turned with the disc (their light stays screen-fixed: drawn unrotated about the centre).
  ctx.save();
  ctx.rotate(-rot);
  if (big) blitX(ctx, `bed-brass:${R}`, R + 26, (c) => drawBrassBed(c, R));
  else blitX(ctx, `bed:${R}`, R + 26, (c) => drawDiscBed(c, R));
  ctx.restore();
  if (big) {
    // The rim ticks like a dial (stage 2): 48 brass notches turning with the disc past a fixed pointer at the top.
    blitX(ctx, `dial:${R}`, R + 26, (c) => {
      c.lineCap = "round";
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2, long = k % 4 === 0;
        c.strokeStyle = long ? "rgba(255,226,150,0.75)" : "rgba(255,226,150,0.42)";
        c.lineWidth = long ? 2 : 1.3;
        c.beginPath();
        c.moveTo(Math.cos(a) * (R + 6), Math.sin(a) * (R + 6));
        c.lineTo(Math.cos(a) * (R + (long ? 15 : 11)), Math.sin(a) * (R + (long ? 15 : 11)));
        c.stroke();
      }
    });
    ctx.save();
    ctx.rotate(-rot);
    ctx.fillStyle = "#F2C75C";
    ctx.strokeStyle = "rgba(40,20,4,0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, -R - 24);
    ctx.lineTo(6, -R - 24);
    ctx.lineTo(0, -R - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R + 2, 0, Math.PI * 2);
  ctx.clip();
  const baked = mazeSpriteX(ctx, m, lite, big, !!state.lean);
  if (baked) ctx.drawImage(baked as CanvasImageSource, -R - 1, -R - 1, R * 2 + 2, R * 2 + 2);
  else {
    if (big) paintWalnutDisc(ctx, R);
    else drawDiscSurfaceX(ctx, R);
    drawIce(ctx, m, o);
    drawPits(ctx, m);
    if (big) drawBrassStrips(ctx, m, lite);
    else drawStrips(ctx, m, lite);
  }
  if (!lite) {
    // The lamp's gloss over the disc, screen-fixed.
    ctx.save();
    ctx.rotate(-rot);
    // The Strategy overhaul (stage 2): on tiltRev 12 the lacquer's rendered reflection of the lamp (a small, soft spot
    // upper left, screen-fixed; strategy_art.py), in place of the code gloss once it has loaded.
    const lacquer = big ? strategyImage("tilt-disc-gloss") : null;
    if (lacquer) ctx.drawImage(lacquer, -R, -R, R * 2, R * 2);
    else blitX(ctx, `gloss:${R}`, R + 1, (c) => {
      const gloss = c.createRadialGradient(-R * 0.45, -R * 0.5, 10, 0, 0, R);
      gloss.addColorStop(0, "rgba(255,236,196,0.4)");
      gloss.addColorStop(0.6, "rgba(255,246,220,0)");
      gloss.addColorStop(1, "rgba(60,30,10,0.3)");
      c.fillStyle = gloss;
      c.beginPath();
      c.arc(0, 0, R, 0, Math.PI * 2);
      c.fill();
    });
    ctx.restore();
  }

  if (big && swapU < 1 && prevFinish && swapFx) {
    // The maze just finished, spinning away and shrinking as it fades, over the new one dropping in.
    const old = state.list[prevFinish.level];
    const sprite = old ? mazeSpriteX(ctx, old, lite, big) : null;
    const oldR = old ? discRadiusX(old, big) : R;
    if (sprite) {
      ctx.save();
      ctx.globalAlpha = 1 - swapU;
      ctx.rotate(swapU * 1.6 * swapFx);
      const k = 1 - 0.55 * swapU;
      ctx.scale(k, k);
      ctx.beginPath();
      ctx.arc(0, 0, oldR + 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(sprite as CanvasImageSource, -oldR - 1, -oldR - 1, oldR * 2 + 2, oldR * 2 + 2);
      ctx.restore();
    }
  }
  drawBigCup(ctx, cupAt(m.exit, m.exitDir), TILT_MARBLE_BLUE, CUP_GLASS, !!state.aHome);
  if ((m.exit2 ?? -1) >= 0) drawBigCup(ctx, cupAt(m.exit2!, m.exitDir2!), TILT_MARBLE_AMBER, CUP_AMBER_GLASS, !!state.bHome);
  (m.stars ?? []).forEach((_c, k) => {
    if ((state.starGot ?? [])[k]) return;
    const p = tiltStarPoint(m, k);
    drawStarX(ctx, p.x / FP - o, p.y / FP - o, cs * 0.3, rot);
  });
  // Quick stars: each ring drains over the star's life (pale gold while it scores in full, amber after).
  const quickLife = (k: number) => (m.quickAt?.[k] ?? 0) + TILT_X_QUICK_TAIL;
  (m.quick ?? []).forEach((c, k) => {
    const left = tiltQuickLeftX(state, k);
    if ((state.quickGot ?? [])[k] || left <= 0) return;
    const p = tiltCellCentre(m, c);
    drawQuickStar(ctx, p.x / FP - o, p.y / FP - o, cs * 0.27, rot, left, quickLife(k), tiltQuickFullLeftX(state, k) > 0, lite);
  });
  // Keys and gates: a gate swings open (and its key fades) as the key is taken.
  const gates = m.gates ?? [];
  (m.keys ?? []).forEach((c, k) => {
    const colour = KEY_COLOURS[k % KEY_COLOURS.length]!;
    const got = ((state.keysGot ?? 0) >> k) & 1;
    const just = got && keyAge.age < 450 && !reducedMotion() ? keyAge.age / 450 : got ? 1 : 0;
    if (just < 1) {
      const p = tiltCellCentre(m, c);
      ctx.save();
      ctx.globalAlpha = 1 - just;
      // tiltRev 12: the key drawn to its bigger pickup reach (TILT_B_KEY_REACH % of a cell each way).
      drawKey(ctx, p.x / FP - o, p.y / FP - o, cs * (big ? TILT_B_KEY_SIZE : 0.42), rot, colour, lite);
      ctx.restore();
      drawGateBar(ctx, m, gates[2 * k]!, gates[2 * k + 1]!, o, colour, just);
    }
  });

  // tiltRev 15: the plates' dishes and their gates.
  if (m.plates) drawPlates(ctx, m, state, o);

  // Marbles: a marble in its cup rests there; the last one home sinks into its cup when a maze ends.
  type Cup = { x: number; y: number; r: number };
  type Finish = { blue: Cup; amber: Cup | null; aHome: boolean; bHome: boolean; r: number; level: number };
  const mr = m.br / FP;
  // The run's last maze: 3 on tiltRev 8 and 9, 4 on tiltRev 10 (each state lists its own mazes).
  const all = state.list.length;
  const done = state.ended === 1 && state.mazes >= all;
  const prev = finish.before as Finish | undefined;
  if (prev && finish.age < 400 && !reducedMotion() && prev.level !== state.level) {
    // The previous maze is gone from view; its cup's marble sinks at the screen's centre instead.
    const u = finish.age / 400;
    ctx.save();
    ctx.globalAlpha = 1 - u;
    tiltMarbleArt(ctx, cam.x, cam.y, prev.r * (1 - 0.6 * u), TILT_MARBLE_BLUE, -rot);
    ctx.restore();
  }
  // A marble back at its start after a black hole fades in over its hold (still: no fade).
  const holdAlpha = (hold: number | undefined) => {
    const left = (hold ?? 0) - state.tick;
    return left <= 0 || reducedMotion() ? 1 : 0.25 + 0.75 * (1 - left / TILT_X_FALL_HOLD);
  };
  if (state.b) {
    const cup = cupAt(m.exit2!, m.exitDir2!);
    const at = state.bHome ? cup : { x: state.b.x / FP - o, y: state.b.y / FP - o };
    if (!done) {
      ctx.save();
      if (!state.bHome) ctx.globalAlpha = holdAlpha(state.holdB);
      if (!state.bHome) marbleShadow(ctx, at.x, at.y, mr, rot);
      tiltMarbleArt(ctx, at.x, at.y, mr, TILT_MARBLE_AMBER, -rot, 3);
      ctx.restore();
    }
  }
  if (state.aHome) {
    const cup = cupAt(m.exit, m.exitDir);
    tiltMarbleArt(ctx, cup.x, cup.y, mr, TILT_MARBLE_BLUE, -rot);
  } else if (!done) {
    let mx = state.x / FP - o, my = state.y / FP - o;
    // On a black hole's lip (stage 2): the marble wobbles a pixel either way (inside the arcade bounds rule).
    const wobble = big ? fxAmount(strategyFx("nearMiss")) : 0;
    if (wobble && tiltPitLip(m, mx, my, mr) >= 0) {
      mx += Math.sin(state.tick * 1.3) * 1.2 * wobble;
      my += Math.cos(state.tick * 1.7) * 0.6 * wobble;
    }
    ctx.save();
    ctx.globalAlpha = holdAlpha(state.holdA);
    marbleShadow(ctx, mx, my, mr, rot);
    if (!tiltRenderedMarble(ctx, mx, my, mr, TILT_MARBLE_BLUE, -rot) && !drawArtSprite(ctx, "toybox", "marble", mx - mr, my - mr, mr * 2, mr * 2, { angle: -rot })) tiltMarbleArt(ctx, mx, my, mr, TILT_MARBLE_BLUE, -rot);
    marbleGloss(ctx, mx, my, mr, rot);
    ctx.restore();
    if (state.b && !state.bHome) {
      const bx = state.b.x / FP - o, by = state.b.y / FP - o;
      if (Math.hypot(bx - mx, by - my) < mr) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, mr, -Math.PI / 2, Math.PI / 2);
        ctx.closePath();
        ctx.clip();
        tiltMarbleArt(ctx, bx, by, mr, TILT_MARBLE_AMBER, -rot, 3);
        ctx.restore();
      }
    }
  }
  ctx.restore();
  ctx.restore();

  // Edge arrows for a marble out of view, then the counts.
  const toScreen = (x: number, y: number) => {
    const dx = (x - cam.x) * zoom;
    const dy = (y - cam.y) * zoom;
    return { x: W / 2 + Math.cos(rot) * dx - Math.sin(rot) * dy, y: H / 2 + Math.sin(rot) * dx + Math.cos(rot) * dy };
  };
  if (!state.aHome && !done) {
    const p = toScreen(state.x / FP - o, state.y / FP - o);
    edgeArrow(ctx, p.x, p.y, W, H, TILT_MARBLE_BLUE);
  }
  if (state.b && !state.bHome && !done) {
    const p = toScreen(state.b.x / FP - o, state.b.y / FP - o);
    edgeArrow(ctx, p.x, p.y, W, H, TILT_MARBLE_AMBER);
  }
  if (big) {
    drawBigHud(ctx, state, all, done);
    ctx.restore();
    return;
  }
  ctx.fillStyle = TOY_INK;
  ctx.font = "600 16px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText(`Maze ${Math.min(all, state.mazes + 1)} / ${all}`, 14, 26);
  ctx.textAlign = "right";
  if (state.parClean) {
    // tiltRev 11: no gold stars; the seconds left to this maze's par (or the pars made once the run is over), and
    // "Clean" while no marble has fallen into a black hole.
    const left = tiltParLeftX(state);
    ctx.fillText(done ? `Par ${state.parsMet ?? 0} / ${all}` : left > 0 ? `Par ${Math.ceil(left / 60)} s` : "Over par", W - 14, 26);
    if (!(state.falls ?? 0)) {
      ctx.font = "600 13px ui-monospace, monospace";
      ctx.fillText("Clean", W - 14, 46);
      ctx.font = "600 16px ui-monospace, monospace";
    }
  } else ctx.fillText(`Stars ${state.stars ?? 0} / ${tiltTotalStars(state)}`, W - 14, 26);
  // Quick stars left in this maze, with the window's ring.
  const quickOn = (m.quick ?? []).map((_c, k) => k).filter((k) => !(state.quickGot ?? [])[k] && tiltQuickLeftX(state, k) > 0);
  const quickLeft = quickOn.length;
  if (quickLeft > 0 && !done) {
    const k = quickOn[0]!;
    ctx.textAlign = "left";
    drawQuickStar(ctx, 24, 50, 7, 0, tiltQuickLeftX(state, k), quickLife(k), tiltQuickFullLeftX(state, k) > 0, true);
    ctx.fillStyle = TOY_INK;
    ctx.fillText(`×${quickLeft}`, 40, 56);
  }
  ctx.restore();
}

/** The world y of Tilt's text strip: between the HUD pills and the top of the disc (which fills the width). */
export const TILT_X_TEXT_Y = 140;

/** tiltRev 8's success layer: the old one's moments for three mazes, plus quick stars and keys. */
export const TILT_X_FX: ArcadeFxSpec<TiltState> = {
  ...TILT_FX,
  width: TILT_X_W,
  height: TILT_X_H,
  // The Strategy overhaul (15 Nov 2026, display only): "MAZE 3 DONE!" and every other word above the disc, under the
  // counters, never on the maze.
  textBand: TILT_X_TEXT_Y,
  // The old moments first, in their order (the replay moments read them by index), then the new ones.
  events: [
    // Each state lists its own mazes (3 on tiltRev 8 and 9, 4 on tiltRev 10).
    { kind: "clear", count: (s) => s.mazes, when: (s) => s.mazes < s.list.length, label: (_s, n) => `MAZE ${n} DONE!` },
    { kind: "final", count: (s) => (s.mazes >= s.list.length ? 1 : 0), label: (s) => `ALL ${s.list.length} MAZES!` },
    { kind: "pop", count: (s) => s.stars ?? 0, at: (s) => tiltMarbleAtX(s), label: () => "BONUS STAR!" },
    {
      kind: "pop",
      count: (s) => (s.b ? (s.aHome ?? 0) + (s.bHome ?? 0) : 0),
      when: (s) => !(s.aHome && s.bHome),
      at: () => ({ x: TILT_X_W / 2, y: 90 }),
      label: (s) => (s.aHome ? "BLUE IN! NOW THE AMBER" : "AMBER IN! NOW THE BLUE"),
    },
    { kind: "pop", count: (s) => s.quickTaken ?? 0, at: (s) => tiltMarbleAtX(s), label: () => "QUICK STAR!" },
    { kind: "pop", count: (s) => s.keysTaken ?? 0, at: (s) => tiltMarbleAtX(s), label: () => "GATE OPEN!" },
    // tiltRev 11 (appended, so the moments above keep their indices): a maze finished within its par.
    { kind: "pop", count: (s) => s.parsMet ?? 0, at: () => ({ x: TILT_X_W / 2, y: 130 }), label: () => "UNDER PAR!" },
  ],
  // tiltRev 8: a fall into a black hole sends the marble back to its start (the run goes on).
  misses: [{ count: (s) => s.falls ?? 0, at: (s) => tiltMarbleAtX(s) }],
};

/** Where the marble nearest the last moment is on the screen (the last view drawn). */
function tiltMarbleAtX(s: TiltState): { x: number; y: number } {
  const m = s.list[Math.min(s.level, s.list.length - 1)]!;
  const o = (m.n * m.cs) / 2;
  const ball = !s.aHome || !s.b ? { x: s.x, y: s.y } : s.b;
  // The 3D view (lib/three/games/tilt3d.ts) leaves its own projection, so pops land on the marble it draws.
  if (lastView.at) return lastView.at((ball.x - o) / FP, (ball.y - o) / FP);
  const dx = ((ball.x - o) / FP) * lastView.zoom;
  const dy = ((ball.y - o) / FP) * lastView.zoom;
  const a = lastView.rot;
  return { x: TILT_X_W / 2 + Math.cos(a) * dx - Math.sin(a) * dy, y: TILT_X_H / 2 + Math.sin(a) * dx + Math.cos(a) * dy };
}

const tiltExpandArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltExpandGame, draw: drawX };
const tiltLiftArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltLiftGame, draw: drawX };
const tiltStdArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltStdGame, draw: drawX };
const tiltParArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltParGame, draw: drawX };
const tiltBigArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltBigGame, draw: drawX };
const levelArtGames = new Map<TiltLevel, ArcadeGame<TiltState, ArcadeInputEvent | null>>();
function tiltLevelArtGame(level: TiltLevel): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  let g = levelArtGames.get(level);
  if (!g) {
    g = { ...tiltLevelGame(level), draw: drawX };
    levelArtGames.set(level, g);
  }
  return g;
}
/** tiltRev 13 (D6): Normal's three mazes and the levels' own, all in tiltRev 12's art. */
const tiltThreeArtGame: ArcadeGame<TiltState, ArcadeInputEvent | null> = { ...tiltThreeGame, draw: drawX };
const levelArtGamesV13 = new Map<TiltLevel, ArcadeGame<TiltState, ArcadeInputEvent | null>>();
function tiltLevelArtGameV13(level: TiltLevel): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  let g = levelArtGamesV13.get(level);
  if (!g) {
    g = { ...tiltLevelGameV13(level), draw: drawX };
    levelArtGamesV13.set(level, g);
  }
  return g;
}

/* ================= tiltRev 12 (3 Nov 2026): walnut and brass, bigger pieces, the HUD in pills ================= */

/*
 * Joe's audit of Tilt (display only; the sim's bigger marbles and keys are tiltRev 12's, src/lib/arcade/tilt.ts): Tilt
 * leaves Ball Tracker's light wood for a dark walnut table and disc with a brass rim and brass wall strips; the marbles
 * are drawn at their (bigger) collision radius, the keys to their pickup reach and the cups TILT_B_CUP % of the marble;
 * the HUD is the shared pills ("Maze 1 / 4" first, then the par countdown, "Over par" only once the par has passed).
 */
export const WALNUT_TABLE = "#2B1A10";
/** The table's shade beyond the lamp pool (the world's edges): its colour there is WALNUT_TABLE_EDGE. */
export const TILT_TABLE_SHADE = 0.25;
/** WALNUT_TABLE under TILT_TABLE_SHADE: the edge colour the arena fill continues. */
export const WALNUT_TABLE_EDGE = "#20140C";
const WALNUT_DISC = "#4E2C18";
const WALNUT_DISC_LIT = "#7A4A2B";
const WALNUT_GRAIN = "#3A2213";
// The Strategy overhaul (15 Nov 2026): the walls stay gold, a brighter champagne gold that reads on the dark wood.
const BRASS = "#D8B25A";
const BRASS_LIT = "#F8E6AE";
const BRASS_DARK = "#7A561C";
/** The rim's margin round a tiltRev 12 grid (px; 16 before), so the bigger cups sit on the disc. */
const TILT_B_RIM = 26;
/** The key's drawn size (× a cell): its outline reaches about TILT_B_KEY_REACH % of a cell from the key's centre. */
const TILT_B_KEY_SIZE = 0.54;

/** A tiltRev 12 cup: TILT_B_CUP % of the marble's radius, its centre 0.6 of a radius beyond the exit edge (on the rim). */
export function cupOfB(m: Maze, o: number, exit = m.exit, exitDir = m.exitDir) {
  const cs = m.cs / FP;
  const cx = (exit % m.n) * cs + cs / 2 - o + (DX[exitDir]! * cs) / 2;
  const cy = Math.trunc(exit / m.n) * cs + cs / 2 - o + (DY[exitDir]! * cs) / 2;
  const r = ((m.br / FP) * TILT_B_CUP) / 100;
  return { x: cx + DX[exitDir]! * r * 0.6, y: cy + DY[exitDir]! * r * 0.6, r };
}

/** The walnut table under the board (screen-fixed, in the cached board layer): long grain, a warm lamp pool, darker edges. */
export function drawWalnutTable(c: CanvasRenderingContext2D, W: number, H: number): void {
  c.save();
  c.fillStyle = WALNUT_TABLE;
  c.fillRect(0, 0, W, H);
  for (let k = 0; k < 70; k++) {
    const h = Math.imul(k * 2654435761 + 131, 0x85ebca6b) >>> 0;
    const y = 6 + (h % (H - 12));
    c.strokeStyle = h % 3 ? "rgba(12,6,2,0.32)" : "rgba(160,104,60,0.12)";
    c.lineWidth = h % 5 ? 0.9 : 1.6;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(W * 0.3, y + ((h >>> 5) % 9) - 4, W * 0.7, y - ((h >>> 9) % 7) + 3, W, y + 1);
    c.stroke();
  }
  // The polish plan's C2.4 (Joe, 20 Nov 2026): the lighter walnut again (#2B1A10, was near-black #140C07) and the old
  // lamp pool, falling to a gentler shade (0.25, was 0.5) that is the same at every edge of the world, so the fill
  // outside it, which starts from that shade (WALNUT_TABLE_EDGE), meets it with no seam.
  const pool = c.createRadialGradient(W / 2 - 20, H / 2 - 50, 20, W / 2 - 20, H / 2 - 50, Math.max(W, H) * 0.6);
  pool.addColorStop(0, "rgba(255,190,120,0.22)");
  pool.addColorStop(0.5, "rgba(255,170,100,0.08)");
  pool.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = pool;
  c.fillRect(0, 0, W, H);
  const shade = c.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W / 2);
  shade.addColorStop(0, "rgba(0,0,0,0)");
  shade.addColorStop(1, `rgba(0,0,0,${TILT_TABLE_SHADE})`);
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  c.restore();
}

/** The walnut disc face (grain and growth rings), in the disc's turning frame. */
function paintWalnutDisc(c: CanvasRenderingContext2D, r: number): void {
  // The Strategy overhaul (stage 2, display only): concept A's lacquered walnut, a Cycles render (strategy_art.py)
  // filling the disc; the code walnut until it has loaded (and in checks, where there is no Image).
  const rendered = strategyImage("tilt-disc");
  if (rendered) {
    c.save();
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.clip();
    c.drawImage(rendered, -r, -r, r * 2, r * 2);
    c.restore();
    return;
  }
  const face = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  face.addColorStop(0, WALNUT_DISC_LIT);
  face.addColorStop(1, WALNUT_DISC);
  c.fillStyle = face;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.clip();
  c.strokeStyle = WALNUT_GRAIN;
  c.lineWidth = 1;
  for (let i = 0, gy = -r + 6; gy < r; gy += 11, i++) {
    c.globalAlpha = 0.28 + (i % 3) * 0.08;
    c.beginPath();
    c.moveTo(-r, gy);
    c.bezierCurveTo(-r * 0.4, gy + (i % 2 ? 5 : -4), r * 0.4, gy + (i % 2 ? -5 : 4), r, gy + 1);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.strokeStyle = "rgba(20,10,4,0.22)";
  for (let k = 1; k < 9; k++) {
    c.beginPath();
    c.ellipse(-r * 0.9, r * 0.2, k * 26 * (r / TILT_DISC_R), k * 20 * (r / TILT_DISC_R), 0.3, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

/** The disc's brass rim and the shadow it casts on the walnut table, about the disc's centre (static, light screen-fixed). */
function drawBrassBed(ctx: CanvasRenderingContext2D, R: number): void {
  const drop = ctx.createRadialGradient(8, 6, R - 12, 8, 6, R + 14);
  drop.addColorStop(0, "rgba(0,0,0,0.85)");
  drop.addColorStop(0.5, "rgba(0,0,0,0.4)");
  drop.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = drop;
  ctx.beginPath();
  ctx.arc(8, 6, R + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BRASS_DARK;
  ctx.beginPath();
  ctx.arc(0, 0, R + 7, 0, Math.PI * 2);
  ctx.fill();
  const bevel = ctx.createLinearGradient(-R, -R, R, R);
  bevel.addColorStop(0, BRASS_LIT);
  bevel.addColorStop(0.4, BRASS);
  bevel.addColorStop(0.7, "#9E7426");
  bevel.addColorStop(1, BRASS_DARK);
  ctx.strokeStyle = bevel;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, R + 3.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "rgba(255,248,220,0.9)";
  ctx.beginPath();
  ctx.arc(0, 0, R + 5.4, Math.PI * 0.95, Math.PI * 1.55);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.beginPath();
  ctx.arc(0, 0, R + 0.6, 0, Math.PI * 2);
  ctx.stroke();
}

/** Raised brass wall strips (the same 3 px footprint on the cell edges as the wooden ones), in the disc's frame. */
function drawBrassStrips(ctx: CanvasRenderingContext2D, m: Maze, lite: boolean): void {
  const o = (m.n * (m.cs / FP)) / 2;
  ctx.lineCap = "round";
  if (!lite) {
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 4.5;
    walls(ctx, m, o, 2.2, 2.9);
  }
  ctx.strokeStyle = "rgba(20,10,2,0.75)";
  ctx.lineWidth = 3;
  walls(ctx, m, o, 1.4, 1.9);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  walls(ctx, m, o, 0, 0);
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 1;
  walls(ctx, m, o, 0.9, 0.9);
  ctx.strokeStyle = BRASS_LIT;
  ctx.lineWidth = 1.1;
  walls(ctx, m, o, -0.5, -0.5);
}

/**
 * tiltRev 12's HUD in the shared pills (hudPill.renderer.ts): "Maze 1 / 4" first, then the seconds left to this maze's
 * par ("Par 8 s"), "Over par" only once the par has passed (tiltOverParT: a maze finished at exactly its par still
 * meets it), and a gold "Clean" while no marble has fallen; at the end, the pars met. At most two rows.
 */
function drawBigHud(ctx: CanvasRenderingContext2D, state: TiltState, all: number, done: boolean): void {
  const pills: { label: string; value: string; opts?: { gold?: boolean; alert?: boolean } }[] = [{ label: "Maze", value: `${Math.min(all, state.mazes + 1)} / ${all}` }];
  if (done) pills.push({ label: state.timed ? "In time" : "Par", value: `${state.parsMet ?? 0} / ${all}` });
  // tiltRev 16: the maze's time, then the points still on offer once it has gone.
  else if (state.timed) pills.push(tiltOverParT(state) > 0 ? { label: "Time", value: `+${tiltTimeLeftPoints(state)}`, opts: { alert: true } } : { label: "Time", value: `${Math.max(1, Math.ceil(tiltParLeftX(state) / 60))} s` });
  else if (tiltOverParT(state) > 0) pills.push({ label: "", value: "Over par", opts: { alert: true } });
  else pills.push({ label: "Par", value: `${Math.max(1, Math.ceil(tiltParLeftX(state) / 60))} s` });
  // tiltRev 15: no clean-run points, so no "Clean".
  if (!(state.falls ?? 0) && !state.plate) pills.push({ label: "", value: "Clean", opts: { gold: true } });
  const row = drawHudPillRow(ctx, 12, 12, pills, TILT_X_W - 12);
  let x = 12;
  for (const p of row.rest) x += drawHudPill(ctx, x, 12 + HUD_PILL_H + HUD_PILL_GAP, p.label, p.value, p.opts) + HUD_PILL_GAP;
}

/**
 * The Strategy overhaul (stage 2, display only): Tilt's glass marbles as Cycles renders (strategy_art.py) at the
 * marble's own radius, drawn turned by `angle` (the maze's turn undone, so the light's highlight stays where the lamp
 * is). False when the image isn't there (not loaded yet, or a check with no Image), so the code marble is drawn.
 */
function tiltRenderedMarble(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, angle: number): boolean {
  const name = colour === TILT_MARBLE_BLUE ? "tilt-marble-blue" : colour === TILT_MARBLE_AMBER ? "tilt-marble-amber" : null;
  const body = name ? strategyImage(name) : null;
  const shine = body ? strategyImage("marble-gloss") : null;
  if (!body || !shine) return false;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(body, -r, -r, r * 2, r * 2);
  ctx.drawImage(shine, -r, -r, r * 2, r * 2);
  ctx.restore();
  return true;
}

/** A blue or amber marble: the rendered one when loaded, else the code marble (toyMarble) exactly as before. */
function tiltMarbleArt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, angle: number, seed = 0): void {
  if (!tiltRenderedMarble(ctx, x, y, r, colour, angle)) toyMarble(ctx, x, y, r, colour, angle, seed);
}

/* ================= tiltRev 14 (the Strategy redesign build, 18 Dec 2026): the steering pad and the in-world finish ================= */

/*
 * Display only (the signed Strategy gallery, round 4: docs/mockups/strategy-redesign/round-4/screens/tilt.html): the pad
 * that leans the disc, low in the world under the disc (80 px across at 390 wide: 90 world px), its caption under it; a
 * callout strip under the disc ("Under par", "Into the pit" as a marble drops in, "Time up"); the win (every maze done):
 * the last cup's gold ring swells and sparks, then the table dims and RUN BANKED; time up: the table dims and RUN BANKED.
 * The stage holds the submit TILT_LEAN_FINISH_MS (tilt.tsx).
 */
export const TILT_PAD_CX = TILT_X_W / 2;
export const TILT_PAD_CY = 726;
export const TILT_PAD_R = 45;
/** The thumb's reach on the pad: a full lean at this many world px from the pad's centre. */
export const TILT_PAD_REACH = 34;
const TILT_PAD_CAP_Y = 792;
/** The in-world finish, then RUN BANKED (the gallery: the moment to 2.0 s, RUN BANKED 2.0–2.6 s). */
export const TILT_LEAN_FINISH_MS = 2600;
const TILT_LEAN_BANKED_AT = 1400;

const leanArtGames = new Map<string, ArcadeGame<TiltState, ArcadeInputEvent | null>>();
/** tiltRev 14's game with tiltRev 12's art (the disc upright; the pad and the in-world finish over it). */
function tiltLeanArtGame(level?: TiltLevel): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  const key = level ?? "normal";
  let g = leanArtGames.get(key);
  if (!g) {
    g = { ...(level ? tiltLeanLevelGame(level) : tiltLeanGame), draw: drawX };
    leanArtGames.set(key, g);
  }
  return g;
}

const plateArtGames = new Map<string, ArcadeGame<TiltState, ArcadeInputEvent | null>>();
/** tiltRev 15's game (and tiltRev 16's) in the same art. */
function tiltPlatesArtGame(level?: TiltLevel, rev: 15 | 16 = 15): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  const key = `${rev}:${level ?? "normal"}`;
  let g = plateArtGames.get(key);
  if (!g) {
    g = { ...tiltPlatesGame(level, rev), draw: drawX };
    plateArtGames.set(key, g);
  }
  return g;
}

/** The pad: a dark dish with a brass ring and eight ticks, the gold knob where the thumb leans it, the caption under it. */
export function drawTiltLeanPad(ctx: CanvasRenderingContext2D, state: TiltState): void {
  const cx = TILT_PAD_CX, cy = TILT_PAD_CY, r = TILT_PAD_R;
  ctx.save();
  const dish = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r);
  dish.addColorStop(0, "#2A2320"); // design-lint-ignore: 3D game art
  dish.addColorStop(1, "#0E0B0A"); // design-lint-ignore: 3D game art
  ctx.fillStyle = dish;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#C99A45"; // design-lint-ignore: 3D game art
  ctx.stroke();
  ctx.strokeStyle = "rgba(242,199,92,0.75)";
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13));
    ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.stroke();
  }
  const kr = r * 0.26;
  const kx = cx + ((state.lx ?? 0) / TILT_LEAN_R) * r * 0.6;
  const ky = cy + ((state.ly ?? 0) / TILT_LEAN_R) * r * 0.6;
  const knob = ctx.createRadialGradient(kx - kr * 0.35, ky - kr * 0.4, kr * 0.1, kx, ky, kr);
  knob.addColorStop(0, "#FFF1C4"); // design-lint-ignore: 3D game art
  knob.addColorStop(0.55, "#E7B652"); // design-lint-ignore: 3D game art
  knob.addColorStop(1, "#8A5E1E"); // design-lint-ignore: 3D game art
  ctx.fillStyle = knob;
  ctx.beginPath();
  ctx.arc(kx, ky, kr, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "600 15px Archivo, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(243,233,214,0.62)";
  ctx.fillText("Drag here to lean the disc", cx, TILT_PAD_CAP_Y);
  ctx.restore();
}

/**
 * One callout in the strip under the disc (centred at y), faded in and out over its life: the gallery's `.callout span`
 * (800 15/1, 0.4 px apart, 4 × 14 padding, a round pill of surface at 82 % with a 1 px border at 45 %; gold, or red for
 * "Into the pit" and "Time up"), scaling up from 0.9 as it comes in. `u` is world px per CSS px.
 */
function leanCallout(ctx: CanvasRenderingContext2D, text: string, red: boolean, y: number, age: number, life: number, u = 1): void {
  if (age < 0 || age > life) return;
  const k = age / life;
  const a = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1;
  const grow = reducedMotion() ? 1 : 0.9 + 0.1 * (1 - Math.pow(1 - Math.min(1, age * 5), 3));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(TILT_X_W / 2, y);
  ctx.scale(grow, grow);
  ctx.font = `800 ${15 * u}px Archivo, sans-serif`;
  ctx.letterSpacing = `${0.4 * u}px`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width + 28 * u;
  const h = 23 * u;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = "rgba(16,26,51,0.82)"; // design-lint-ignore: 3D game art
  ctx.fill();
  ctx.lineWidth = u;
  ctx.strokeStyle = red ? "rgba(255,59,92,0.45)" : "rgba(226,192,122,0.45)"; // design-lint-ignore: 3D game art
  ctx.stroke();
  ctx.fillStyle = red ? "#FF3B5C" : "#E2C07A"; // design-lint-ignore: 3D game art
  ctx.fillText(text, 0, 1 * u);
  ctx.restore();
}

/** Whether the run's last event was a marble into a pit (its fall's hold still running or the very last thing that happened). */
function lastFell(state: TiltState): boolean {
  return (state.falls ?? 0) > 0 && (state.fallTick ?? -1) >= (state.mazeAt ?? 0);
}

/** What a finished maze is called out as: "Under par"; on tiltRev 16 what its time earned ("In time +23", "Time +11"). Null when nothing. */
function tiltMazeWords(state: TiltState, n: number): string | null {
  const took = state.mazeTicks?.[n], m = state.list[n];
  if (took === undefined || !m) return null;
  if (!state.timed) return took <= (m.par ?? 0) ? "Under par" : null;
  const share = tiltTimeShare(m, took, state.timed);
  const points = Math.round((TILT_V16_TIME * share) / (1000 * state.list.length));
  return points > 0 ? `${share >= 1000 ? "In time" : "Time"} +${points}` : null;
}

/** The plate's why line: "Three mazes, every par, clean" on a win; "Into the pit in maze 3" / "Time up in maze 3". */
function tiltLeanWhy(state: TiltState, won: boolean): string {
  const n = state.list.length;
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
  if (!won) return `${lastFell(state) ? "Into the pit" : "Time up"} in maze ${Math.min(n, state.mazes + 1)}`;
  const times = state.mazeTicks ?? [];
  const pars = times.every((t, i) => t <= (state.list[i]?.par ?? 0));
  return `${words[n] ?? n} maze${n === 1 ? "" : "s"}${pars ? (state.timed ? ", every one in time" : ", every par") : ""}${(state.falls ?? 0) === 0 && !state.plate ? ", clean" : ""}`;
}

/**
 * Everything tiltRev 14 draws over the world (world px, 440 × 820): the pad, the callouts and the finish. `cup` is the
 * last-entered cup's centre in world px (the 3D view's projection, or the 2D renderer's), `stripY` the strip's centre.
 */
export function drawTiltLeanLayer(ctx: CanvasRenderingContext2D, state: TiltState, cup: { x: number; y: number; r: number } | null, stripY: number, u = 1, bottom: number = TILT_X_H): void {
  drawTiltLeanPad(ctx, state);
  const tick = state.tick;
  if (state.ended === 0) {
    // A marble just dropped into a hole (the fall's hold): "Into the pit".
    if ((state.falls ?? 0) > 0) leanCallout(ctx, "Into the pit", true, stripY, (tick - (state.fallTick ?? -1000)) / 60, 1.4, u);
    // tiltRev 15: a plate's gate just locked open.
    if (state.plateLock) leanCallout(ctx, "Gate locked open", false, stripY, (tick - (state.plateTick ?? -1000)) / 60, 1.4, u);
    // A maze just finished within its par: "Under par".
    const times = state.mazeTicks ?? [];
    const last = times.length - 1;
    const words = tiltMazeWords(state, last);
    if (words) leanCallout(ctx, words, false, stripY, (tick - (state.mazeAt ?? 0)) / 60, 1.6, u);
    return;
  }
  // Its own clock from the first frame of the end (not delayed by the shared fx moment): the whole finish, RUN BANKED
  // included, plays inside the stage's 2.6 s hold (TILT_LEAN_FINISH_MS).
  const age = finishPlaqueAge(ctx, state.endedTick);
  const won = state.mazes >= state.list.length;
  if (won && cup && !reducedMotion()) {
    // The gold ring swells out of the last cup, with sparks (the gallery's 0.25–1.6 s).
    const k = Math.min(1, Math.max(0, (age - 200) / 1200));
    const ring = 1 - Math.min(1, Math.max(0, (age - 1300) / 1100));
    ctx.save();
    ctx.globalAlpha = 0.85 * ring;
    ctx.strokeStyle = "#FFD36A"; // design-lint-ignore: 3D game art
    ctx.lineWidth = 3.2;
    ctx.shadowColor = "rgba(255,200,90,0.9)";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cup.x, cup.y, cup.r * (1.1 + 1.4 * (1 - (1 - k) * (1 - k))), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    const sk = Math.min(1, Math.max(0, (age - 250) / 1350));
    if (sk > 0 && sk < 1) {
      ctx.fillStyle = "#FFE6A3"; // design-lint-ignore: 3D game art
      ctx.globalAlpha = 1 - sk;
      for (let i = 0; i < 28; i++) {
        const h = Math.imul(i * 2654435761 + 77, 0x85ebca6b) >>> 0;
        const a = ((h % 360) * Math.PI) / 180;
        const s = (24 + (h % 37)) * sk;
        ctx.beginPath();
        ctx.arc(cup.x + Math.cos(a) * s, cup.y + Math.sin(a) * s - 30 * sk + 40 * sk * sk, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (won) {
    const lastT = (state.mazeTicks ?? [])[state.list.length - 1];
    const under = lastT !== undefined && lastT <= (state.list[state.list.length - 1]?.par ?? 0);
    leanCallout(ctx, tiltMazeWords(state, state.list.length - 1) ?? (under ? "Under par" : "Cleared"), false, stripY, (age - 500) / 1000, 1.6, u);
  } else leanCallout(ctx, lastFell(state) ? "Into the pit" : "Time up", true, stripY, age / 1000, 1.6, u);
  // The table dims from 0.9 s and RUN BANKED is up by 1.7 s, well inside the 2.6 s hold (the gallery's last beat).
  const dim = Math.min(1, Math.max(0, (age - 900) / 500));
  if (dim > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(6,4,3,${(0.45 * dim).toFixed(3)})`;
    ctx.fillRect(-TILT_X_W, -TILT_X_H, TILT_X_W * 3, TILT_X_H * 3);
    ctx.restore();
    // RUN BANKED: the gallery's plate low on the screen (the why line, the score, the parts).
    if (age >= TILT_LEAN_BANKED_AT) drawRunBankedCard(ctx, { look: "strategy", line: tiltLeanWhy(state, won), parts: revealStdParts("tilt", state) ?? [], score: tiltParScore(state), loss: !won }, TILT_X_W, bottom, u, age - TILT_LEAN_BANKED_AT, runBankedSpan(TILT_LEAN_FINISH_MS, TILT_LEAN_BANKED_AT));
  }
}

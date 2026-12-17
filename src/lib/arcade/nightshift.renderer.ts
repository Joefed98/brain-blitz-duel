/**
 * Night Shift's art (shiftRev 1, Dec 2026, the first half: rough on purpose, rules first; docs/arcade-standard/nightshift.md).
 * Display only: everything is drawn from the sim's state, never Math.random or the clock, and never imported by the sim
 * or the server replay.
 *
 * The world is NS_WORLD_W × NS_WORLD_H: a strip along the top (floor, battery, seen) and the floor's grid of 32 px
 * tiles. The torch light is drawn on exactly the tiles the sim's sight rule sees (`nsLitTiles`), and every piece sits on
 * its tile, so what looks lit is what is seen (the bounds rule). The player slides between tiles over the first ticks
 * of a beat (display only: the sim's tile changes on the beat).
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import {
  NS_BEAT, NS_COLS, NS_FLOORS, NS_ROWS, NS_TILES, T_CRATE, T_WALL, nightshiftGameFor, nsBeat, nsCol, nsGuardAt, nsLitTiles, nsRow,
  type NsFloor, type NsLevel, type NsState,
} from "./nightshift";

export const NS_TILE_PX = 32;
export const NS_WORLD_W = 390;
export const NS_WORLD_H = 720;
export const NS_GRID_X = Math.trunc((NS_WORLD_W - NS_COLS * NS_TILE_PX) / 2);
export const NS_GRID_Y = 76;
export const NS_BG = "#07070A";

const FLOOR = "#151826";
const FLOOR_ALT = "#171B2B";
const WALL = "#2C3042";
const WALL_EDGE = "#3B4058";
const CRATE = "#6B5133";
const CRATE_EDGE = "#8C6B43";
const LIGHT = "rgba(255, 214, 107, 0.30)";
const LIGHT_EDGE = "rgba(255, 214, 107, 0.55)";
const GUARD = "#7C95FF";
const PLAYER = "#F2C75C";
const RED = "#FF4D5E";
const GREEN = "#49D17D";
const TXT = "#F5F5F7";
const DIM = "#9A9AAB";
const FONT = "'Archivo', system-ui, sans-serif";

/** The tile under world point (x, y), or null off the grid. */
export function nsTileAt(x: number, y: number): { col: number; row: number } | null {
  const col = Math.floor((x - NS_GRID_X) / NS_TILE_PX);
  const row = Math.floor((y - NS_GRID_Y) / NS_TILE_PX);
  if (col < 0 || row < 0 || col >= NS_COLS || row >= NS_ROWS) return null;
  return { col, row };
}

const tx = (tile: number) => NS_GRID_X + nsCol(tile) * NS_TILE_PX;
const ty = (tile: number) => NS_GRID_Y + nsRow(tile) * NS_TILE_PX;

const litCache = new WeakMap<NsFloor, Map<number, Set<number>>>();
function litAt(floor: NsFloor, lv: NsLevel, beat: number): Set<number> {
  let m = litCache.get(floor);
  if (!m) {
    m = new Map();
    litCache.set(floor, m);
  }
  const key = beat % (24 * lv.guardBeats);
  let lit = m.get(key);
  if (!lit) {
    lit = nsLitTiles(floor, lv, beat);
    m.set(key, lit);
  }
  return lit;
}

function drawBattery(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  const w = 12 * scale;
  const h = 20 * scale;
  ctx.fillStyle = PLAYER;
  ctx.fillRect(cx - w / 2, cy - h / 2 + 3 * scale, w, h - 3 * scale);
  ctx.fillRect(cx - 3 * scale, cy - h / 2, 6 * scale, 3 * scale);
  ctx.fillStyle = "#3A2A08";
  ctx.beginPath();
  ctx.moveTo(cx + 1 * scale, cy - 5 * scale);
  ctx.lineTo(cx - 3 * scale, cy + 2 * scale);
  ctx.lineTo(cx, cy + 2 * scale);
  ctx.lineTo(cx - 1 * scale, cy + 8 * scale);
  ctx.lineTo(cx + 3 * scale, cy);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();
}

function drawNightshift(ctx: CanvasRenderingContext2D, s: NsState, size: CanvasSize) {
  ctx.save();
  ctx.scale(size.width / NS_WORLD_W, size.height / NS_WORLD_H);
  ctx.fillStyle = NS_BG;
  ctx.fillRect(0, 0, NS_WORLD_W, NS_WORLD_H);
  const fi = Math.min(s.fi, NS_FLOORS - 1);
  const floor = s.floors[fi]!;
  const beat = nsBeat(s);
  const done = s.fi >= NS_FLOORS;

  // The grid.
  for (let t = 0; t < NS_TILES; t++) {
    const x = tx(t);
    const y = ty(t);
    const v = floor.grid[t];
    if (v === T_WALL) {
      ctx.fillStyle = WALL;
      ctx.fillRect(x, y, NS_TILE_PX, NS_TILE_PX);
      ctx.fillStyle = WALL_EDGE;
      ctx.fillRect(x, y, NS_TILE_PX, 3);
    } else if (v === T_CRATE) {
      ctx.fillStyle = CRATE;
      ctx.fillRect(x + 1, y + 1, NS_TILE_PX - 2, NS_TILE_PX - 2);
      ctx.strokeStyle = CRATE_EDGE;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, NS_TILE_PX - 6, NS_TILE_PX - 6);
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 4);
      ctx.lineTo(x + NS_TILE_PX - 4, y + NS_TILE_PX - 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = (nsCol(t) + nsRow(t)) % 2 ? FLOOR : FLOOR_ALT;
      ctx.fillRect(x, y, NS_TILE_PX, NS_TILE_PX);
    }
  }
  // The start, the exit (shut until the battery is carried), the battery.
  ctx.strokeStyle = DIM;
  ctx.lineWidth = 2;
  ctx.strokeRect(tx(floor.start) + 4, ty(floor.start) + 4, NS_TILE_PX - 8, NS_TILE_PX - 8);
  const open = s.battery === 1 || done;
  ctx.fillStyle = open ? GREEN : RED;
  ctx.fillRect(tx(floor.exit) + 4, ty(floor.exit) + 2, NS_TILE_PX - 8, NS_TILE_PX - 4);
  ctx.fillStyle = NS_BG;
  ctx.fillRect(tx(floor.exit) + 8, ty(floor.exit) + 6, NS_TILE_PX - 16, NS_TILE_PX - 10);
  ctx.fillStyle = open ? GREEN : RED;
  ctx.font = `800 9px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", tx(floor.exit) + NS_TILE_PX / 2, ty(floor.exit) + NS_TILE_PX / 2 + 2);
  if (!s.battery && !done) drawBattery(ctx, tx(floor.battery) + NS_TILE_PX / 2, ty(floor.battery) + NS_TILE_PX / 2);

  // Torch light: exactly the tiles the sight rule sees.
  if (!done) {
    for (const t of litAt(floor, s.lv, beat)) {
      ctx.fillStyle = LIGHT;
      ctx.fillRect(tx(t), ty(t), NS_TILE_PX, NS_TILE_PX);
      ctx.strokeStyle = LIGHT_EDGE;
      ctx.lineWidth = 1;
      ctx.strokeRect(tx(t) + 0.5, ty(t) + 0.5, NS_TILE_PX - 1, NS_TILE_PX - 1);
    }
    // Guards, on their tiles, a wedge for the way they face.
    for (const g0 of floor.guards) {
      const g = nsGuardAt(g0, beat, s.lv.guardBeats);
      const cx = tx(g.tile) + NS_TILE_PX / 2;
      const cy = ty(g.tile) + NS_TILE_PX / 2;
      ctx.fillStyle = GUARD;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = NS_BG;
      ctx.beginPath();
      ctx.moveTo(cx + g.dx * 12, cy + g.dy * 12);
      ctx.lineTo(cx - g.dy * 6, cy + g.dx * 6);
      ctx.lineTo(cx + g.dy * 6, cy - g.dx * 6);
      ctx.closePath();
      ctx.fill();
    }
    // The tile walked to.
    if (s.target !== s.pos) {
      ctx.strokeStyle = PLAYER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx(s.target) + NS_TILE_PX / 2, ty(s.target) + NS_TILE_PX / 2, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The player, sliding from the tile it left over the beat's first ticks.
    const into = Math.min(1, (s.fTick % NS_BEAT) / (NS_BEAT - 2));
    const px = tx(s.from) + (tx(s.pos) - tx(s.from)) * into + NS_TILE_PX / 2;
    const py = ty(s.from) + (ty(s.pos) - ty(s.from)) * into + NS_TILE_PX / 2;
    ctx.fillStyle = NS_BG;
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PLAYER;
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fill();
    if (s.battery) drawBattery(ctx, px + 9, py - 9, 0.55);
  }

  // The strip along the top.
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = TXT;
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText(done ? "ALL CLEAR" : `FLOOR ${s.fi + 1} OF ${NS_FLOORS}`, NS_GRID_X + 4, 26);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = s.battery ? PLAYER : DIM;
  ctx.fillText(s.battery ? "Battery: got it, go to EXIT" : done ? "Three floors cleared" : "Find the battery", NS_GRID_X + 4, 52);
  ctx.textAlign = "right";
  ctx.fillStyle = s.seen ? RED : GREEN;
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText(s.seen ? `SEEN ×${s.seen}` : "UNSEEN", NS_WORLD_W - NS_GRID_X - 4, 26);
  ctx.fillStyle = DIM;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(`Cleared unseen: ${s.unseenFloors}`, NS_WORLD_W - NS_GRID_X - 4, 52);

  // Spotted: a red wash and the word, for three quarters of a second.
  const sinceSeen = s.tick - s.lastSeenTick;
  if (sinceSeen >= 0 && sinceSeen < 45 && !done) {
    ctx.fillStyle = `rgba(255, 77, 94, ${(0.28 * (45 - sinceSeen)) / 45})`;
    ctx.fillRect(NS_GRID_X, NS_GRID_Y, NS_COLS * NS_TILE_PX, NS_ROWS * NS_TILE_PX);
    ctx.fillStyle = RED;
    ctx.font = `900 34px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("SPOTTED", NS_WORLD_W / 2, NS_GRID_Y + (NS_ROWS * NS_TILE_PX) / 2);
  }
  // A new floor's banner.
  if (!done && s.fi > 0 && s.fTick < 50) {
    ctx.fillStyle = "rgba(7, 7, 10, 0.6)";
    ctx.fillRect(NS_GRID_X, NS_GRID_Y + 250, NS_COLS * NS_TILE_PX, 70);
    ctx.fillStyle = PLAYER;
    ctx.font = `900 28px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(`FLOOR ${s.fi + 1}`, NS_WORLD_W / 2, NS_GRID_Y + 285);
  }
  if (done) {
    ctx.fillStyle = GREEN;
    ctx.font = `900 30px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("ALL CLEAR", NS_WORLD_W / 2, NS_GRID_Y + 285);
  }
  ctx.restore();
}

/** The game with its art, at a level (Normal when none). */
export function nightshiftArtGame(level?: Level | null): ArcadeGame<NsState, ArcadeInputEvent | null> {
  return { ...nightshiftGameFor(level), draw: drawNightshift };
}

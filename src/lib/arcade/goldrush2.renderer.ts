/**
 * Gold Rush's plain art for goldrushRev 2 (docs/arcade-standard/goldrush.md "goldrushRev 2"): flat shapes on the sim's
 * own cells, a placeholder until the look is built. A cell is 30 world px and everything drawn for it stays inside it,
 * so what the player sees is what the sim collides. The camera follows the vehicle down the shaft. Display only: it
 * reads the state and never writes to it. goldrushRev 3's rounds are drawn by goldrushDeep.renderer.ts (goldrush2ArtGame);
 * what this file draws for them is the plain look they had before it.
 *
 * goldrushRev 3 (the deep dig) adds the depth: the four layers of ground are different earth (a colour and a mark each),
 * and a slim gauge down the right edge shows the layers and where the digger is, never what lies in them. The cave is
 * drawn a little smaller to leave the gauge its own strip, so it covers no cell.
 */
import { reducedMotion } from "./art.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { drawGoldrushDeep } from "./goldrushDeep.renderer";
import { drawHudPill, HUD_PILL_GAP, HUD_PILL_H, hudPillWidth } from "./hudPill.renderer";
import {
  goldrush2GameFor, goldrush2LayerOf, goldrush2LayerTop, GOLDRUSH_REV_DEEP, gr2IsGem, GR2_BED, GR2_BLAST_RADIUS, GR2_COLS, GR2_CRATE, GR2_DEPOT,
  GR2_FALL_TICKS, GR2_FUSE_TICKS, GR2_GEM, GR2_LEFT, GR2_RECOVER_TICKS, GR2_ROCK, GR2_SOIL, type Goldrush2State, type GoldrushDepotRev,
} from "./goldrush2";
import type { Level } from "@/lib/levels/levels";

export const GOLDRUSH2_WORLD_W = 390;
export const GOLDRUSH2_WORLD_H = 610;
/** A cell in world px (13 across fill the world). */
export const GOLDRUSH2_CELL = GOLDRUSH2_WORLD_W / GR2_COLS;
/** The HUD's strip over the cave. */
const TOP = 78;
const C = GOLDRUSH2_CELL;
const FONT = "'Archivo', system-ui, sans-serif";
/** The gauge's strip down the right edge (goldrushRev 3), and what is left of the width for the cave. */
export const GOLDRUSH2_GAUGE_W = 16;
const DEEP_SCALE = (GOLDRUSH2_WORLD_W - GOLDRUSH2_GAUGE_W) / GOLDRUSH2_WORLD_W;
/** The four layers of ground, shallowest first: two tones a layer (row about), and the colour of its marks. */
const EARTH = [
  ["#5a3a24", "#543521", "#7a5436"],
  ["#74302a", "#6b2b26", "#9a4a3e"],
  ["#34495a", "#2f4352", "#557084"],
  ["#4d2f66", "#462a5e", "#71508e"],
] as const;
/** The four gems, least value first (1, 3, 5, 10; goldrushRev 3: 2, 6, 15, 30): a colour and a number of facets, so value never rests on colour alone. */
const GEMS = ["#c98a4a", "#d8dee8", "#ffd84a", "#5ce1ff"] as const;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Where the vehicle is drawn: between the cell it left and the cell it is in, as the move's ticks run. */
export function goldrush2VehicleAt(s: Goldrush2State): { x: number; y: number } {
  const k = s.busy > s.tick && s.moveTicks > 0 ? (s.busy - s.tick) / s.moveTicks : 0;
  const at = { x: s.at % GR2_COLS, y: Math.floor(s.at / GR2_COLS) };
  const from = { x: s.from % GR2_COLS, y: Math.floor(s.from / GR2_COLS) };
  return { x: at.x + (from.x - at.x) * k, y: at.y + (from.y - at.y) * k };
}

/** Bedrock drawn under a deep cave's last row, so its bottom rows stay clear of the round buttons on a short phone. */
const FLOOR_ROWS = 3;

/** The first row shown (in rows, a fraction while moving). */
export function goldrush2Camera(s: Goldrush2State): number {
  const deep = s.rev === GOLDRUSH_REV_DEEP;
  const shown = (GOLDRUSH2_WORLD_H - TOP) / (C * (deep ? DEEP_SCALE : 1));
  return clamp(goldrush2VehicleAt(s).y - shown * 0.45, 0, Math.max(0, s.rows + (deep ? FLOOR_ROWS : 0) - shown));
}

function gem(ctx: CanvasRenderingContext2D, x: number, y: number, tier: number): void {
  const cx = x + C / 2;
  const cy = y + C / 2;
  const r = 7 + tier * 1.6;
  const n = 4 + tier;
  ctx.fillStyle = GEMS[tier]!;
  ctx.strokeStyle = "#0a0610";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function object(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number): void {
  if (gr2IsGem(cell)) return gem(ctx, x, y, cell - GR2_GEM);
  if (cell === GR2_ROCK) {
    ctx.fillStyle = "#8b8794";
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, C - 2, C - 2, 8);
    ctx.fill();
    ctx.fillStyle = "#6b6775";
    ctx.fillRect(x + 6, y + C - 10, C - 12, 4);
    return;
  }
  if (cell === GR2_CRATE) {
    ctx.fillStyle = "#b5422e";
    ctx.fillRect(x + 3, y + 5, C - 6, C - 8);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 10px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TNT", x + C / 2, y + C / 2 + 1);
  }
}

/** A soil cell of layer `b`, with the layer's own marks: specks, level bands, slants, crosses. */
function earth(ctx: CanvasRenderingContext2D, x: number, y: number, row: number, col: number, b: number): void {
  const [one, two, mark] = EARTH[b]!;
  ctx.fillStyle = row % 2 ? one : two;
  ctx.fillRect(x, y, C, C);
  ctx.fillStyle = mark;
  if (b === 0) {
    ctx.fillRect(x + 6 + ((col * 7 + row * 5) % 14), y + 8, 3, 3);
    ctx.fillRect(x + 4 + ((col * 11 + row * 3) % 16), y + 20, 3, 3);
  } else if (b === 1) {
    ctx.fillRect(x, y + 9, C, 2);
    ctx.fillRect(x, y + 21, C, 2);
  } else {
    ctx.strokeStyle = mark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 21);
    ctx.lineTo(x + 21, y + 9);
    if (b === 3) {
      ctx.moveTo(x + 9, y + 9);
      ctx.lineTo(x + 21, y + 21);
    }
    ctx.stroke();
  }
}

/** The depth gauge: the four layers to scale and the digger's row on them. Nothing in the cave is shown on it. */
function gauge(ctx: CanvasRenderingContext2D, s: Goldrush2State): void {
  const x = GOLDRUSH2_WORLD_W - GOLDRUSH2_GAUGE_W + 3;
  const w = GOLDRUSH2_GAUGE_W - 5;
  const h = GOLDRUSH2_WORLD_H - TOP - 8;
  const at = (row: number) => TOP + 2 + (row / s.rows) * h;
  ctx.fillStyle = "#07041a";
  ctx.fillRect(GOLDRUSH2_WORLD_W - GOLDRUSH2_GAUGE_W, TOP, GOLDRUSH2_GAUGE_W, GOLDRUSH2_WORLD_H - TOP);
  ctx.fillStyle = "#3dff8a";
  ctx.fillRect(x, at(0), w, at(1) - at(0));
  for (let b = 0; b < 4; b++) {
    const y0 = at(b ? goldrush2LayerTop(b, s.rows) : 1);
    ctx.fillStyle = EARTH[b]![2];
    ctx.fillRect(x, y0, w, at(b < 3 ? goldrush2LayerTop(b + 1, s.rows) : s.rows) - y0 - (b < 3 ? 2 : 0));
  }
  if (s.out) return;
  const y = at(goldrush2VehicleAt(s).y + 0.5);
  ctx.fillStyle = "#07041a";
  ctx.fillRect(x - 3, y - 5, w + 5, 10);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - 2, y - 3, w + 3, 6);
}

/** The hero, a digger with a spiral drill, inside its cell: tracks, a cab and the drill towards where it last moved. */
function digger(ctx: CanvasRenderingContext2D, s: Goldrush2State, x: number, y: number): void {
  const step = s.at - s.from;
  ctx.save();
  ctx.translate(x + C / 2, y + C / 2);
  if (step === GR2_COLS) ctx.rotate(Math.PI / 2);
  else if (step === -GR2_COLS) ctx.rotate(-Math.PI / 2);
  else if (step === -1 || (step !== 1 && s.face === GR2_LEFT)) ctx.scale(-1, 1);
  ctx.fillStyle = "#1a1424";
  ctx.fillRect(-13, -12, 15, 24);
  ctx.fillStyle = "#8b8794";
  for (let k = 0; k < 4; k++) {
    ctx.fillRect(-12 + k * 4, -12, 2, 4);
    ctx.fillRect(-12 + k * 4, 8, 2, 4);
  }
  ctx.fillStyle = s.hull < 2 ? "#e0703a" : "#f2c14e";
  ctx.fillRect(-12, -8, 14, 16);
  ctx.fillStyle = "#cfe8ff";
  ctx.fillRect(-8, -4, 6, 8);
  // The drill: a cone with its spiral, which turns while the digger moves.
  ctx.beginPath();
  ctx.moveTo(2, -10);
  ctx.lineTo(14, 0);
  ctx.lineTo(2, 10);
  ctx.closePath();
  ctx.fillStyle = "#e6e9f0";
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = "#5b6070";
  ctx.lineWidth = 2;
  ctx.beginPath();
  const turn = s.busy > s.tick ? s.tick % 5 : 0;
  for (let k = -1; k < 4; k++) {
    ctx.moveTo(k * 5 + turn, -10);
    ctx.lineTo(k * 5 + turn + 4, 10);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawGoldrush2(ctx: CanvasRenderingContext2D, s: Goldrush2State, size: CanvasSize, opts: { reveal?: boolean } = {}): void {
  const k = Math.min(size.width / GOLDRUSH2_WORLD_W, size.height / GOLDRUSH2_WORLD_H);
  ctx.save();
  ctx.translate((size.width - GOLDRUSH2_WORLD_W * k) / 2, (size.height - GOLDRUSH2_WORLD_H * k) / 2);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.rect(0, 0, GOLDRUSH2_WORLD_W, GOLDRUSH2_WORLD_H);
  ctx.clip();
  ctx.fillStyle = "#07041a";
  ctx.fillRect(0, 0, GOLDRUSH2_WORLD_W, GOLDRUSH2_WORLD_H);

  ctx.save();
  // The reveal shows the whole cave (a deep one is too tall to read whole); play follows the vehicle.
  const deep = s.rev === GOLDRUSH_REV_DEEP;
  const all = Boolean(opts.reveal) && !deep;
  const whole = deep ? DEEP_SCALE : all ? Math.min(1, (GOLDRUSH2_WORLD_H - TOP) / (s.rows * C)) : 1;
  const cam = all ? 0 : goldrush2Camera(s);
  ctx.beginPath();
  ctx.rect(0, TOP, GOLDRUSH2_WORLD_W, GOLDRUSH2_WORLD_H - TOP);
  ctx.clip();
  ctx.translate(deep ? 0 : (GOLDRUSH2_WORLD_W * (1 - whole)) / 2, TOP - cam * C * whole);
  ctx.scale(whole, whole);
  const r0 = Math.max(0, Math.floor(cam));
  const r1 = Math.min(s.rows - 1, Math.ceil(cam + (GOLDRUSH2_WORLD_H - TOP) / (C * whole)));
  ctx.fillStyle = "#24304f";
  ctx.fillRect(0, 0, GOLDRUSH2_WORLD_W, C);
  // The depot's pad, on the surface.
  ctx.fillStyle = "#3dff8a";
  ctx.fillRect(GR2_DEPOT * C + 2, C - 4, C - 4, 4);
  if (deep) {
    ctx.fillStyle = "#2c2838";
    ctx.fillRect(0, s.rows * C, GOLDRUSH2_WORLD_W, FLOOR_ROWS * C);
  }
  const moving = new Map(s.loose.map((l) => [l.c, l]));
  for (let y = r0; y <= r1; y++) {
    const layer = deep ? goldrush2LayerOf(y, s.rows) : 0;
    for (let x = 0; x < GR2_COLS; x++) {
      const c = y * GR2_COLS + x;
      const cell = s.grid[c]!;
      const px = x * C;
      const py = y * C;
      if (y > 0) {
        if (cell === GR2_SOIL || (cell >= GR2_ROCK && cell !== GR2_BED && !moving.has(c))) {
          if (deep) earth(ctx, px, py, y, x, layer);
          else {
            ctx.fillStyle = y % 2 ? EARTH[0][0] : EARTH[0][1];
            ctx.fillRect(px, py, C, C);
          }
          // A line where the harder ground starts.
          if (deep && layer && y === goldrush2LayerTop(layer, s.rows)) {
            ctx.fillStyle = "#f4efe6";
            ctx.fillRect(px, py, C, 2);
          }
        } else {
          ctx.fillStyle = cell === GR2_BED ? "#2c2838" : "#130c1c";
          ctx.fillRect(px, py, C, C);
        }
        if (cell === GR2_BED) {
          ctx.fillStyle = "#3b3650";
          ctx.fillRect(px + 4, py + 4, C - 8, 3);
          ctx.fillRect(px + 4, py + C - 8, C - 8, 3);
        }
      }
      if (cell !== GR2_ROCK && cell < GR2_GEM) continue;
      const l = moving.get(c);
      // Shaking: a pixel each way. Falling: the way down to the next cell (it is in this cell until it gets there).
      const dx = l?.st === 1 && !reducedMotion() ? (Math.floor(s.tick / 3) % 2 ? 1 : -1) : 0;
      const dy = l?.st === 2 ? Math.min(2, ((GR2_FALL_TICKS - l.t) * 2) / GR2_FALL_TICKS) : 0;
      object(ctx, px + dx, py + dy, cell);
    }
  }
  // Charges: the fuse's seconds and the square the blast will take.
  for (const q of s.charges) {
    const qx = (q.c % GR2_COLS) * C;
    const qy = Math.floor(q.c / GR2_COLS) * C;
    ctx.strokeStyle = "#ff5a4e";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(qx - GR2_BLAST_RADIUS * C + 1, qy - GR2_BLAST_RADIUS * C + 1, (GR2_BLAST_RADIUS * 2 + 1) * C - 2, (GR2_BLAST_RADIUS * 2 + 1) * C - 2);
    ctx.setLineDash([]);
    ctx.fillStyle = "#d63a2e";
    ctx.fillRect(qx + 5, qy + 5, C - 10, C - 10);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(Math.min(Math.ceil(GR2_FUSE_TICKS / 60), Math.ceil(q.t / 60))), qx + C / 2, qy + C / 2 + 1);
  }
  for (const p of s.pops) {
    const age = s.tick - p.t;
    if (p.k !== 5 || age > 14) continue;
    ctx.fillStyle = `rgba(255,190,90,${(0.6 * (1 - age / 15)).toFixed(3)})`;
    ctx.fillRect(((p.c % GR2_COLS) - GR2_BLAST_RADIUS) * C, (Math.floor(p.c / GR2_COLS) - GR2_BLAST_RADIUS) * C, (GR2_BLAST_RADIUS * 2 + 1) * C, (GR2_BLAST_RADIUS * 2 + 1) * C);
  }
  if (!s.out) {
    const v = goldrush2VehicleAt(s);
    const vx = v.x * C;
    const vy = v.y * C;
    digger(ctx, s, vx, vy);
    if (s.recover) {
      const f = clamp((s.tick - s.recover) / GR2_RECOVER_TICKS, 0, 1);
      ctx.fillStyle = "#1a1424";
      ctx.fillRect(vx, vy + 1, C, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(vx, vy + 1, C * f, 4);
    }
  }
  ctx.restore();
  if (deep) gauge(ctx, s);

  // Banked, carried and depth; the TNT and the vehicle's state under them.
  ctx.fillStyle = "#07041a";
  ctx.fillRect(0, 0, GOLDRUSH2_WORLD_W, TOP);
  const row = (y: number, pills: readonly (readonly [string, string, { gold?: boolean; alert?: boolean }])[]) => {
    let x = 10;
    for (const [label, value, o] of pills) {
      drawHudPill(ctx, x, y, label, value, o);
      x += hudPillWidth(ctx, label, value, HUD_PILL_H) + HUD_PILL_GAP;
    }
  };
  const depth = Math.floor(s.at / GR2_COLS);
  row(8, [["Banked", String(s.banked), { gold: s.banked >= 200 }], ["Aboard", String(s.load), {}], ["Depth", deep ? `${depth} of ${s.rows}` : String(depth), {}]]);
  row(8 + HUD_PILL_H + 6, [["TNT", String(s.tnt), {}], s.out ? ["Back in", `${Math.ceil((s.out - s.tick) / 60)} s`, { alert: true }] : ["Digger", s.hull < 2 ? "Damaged" : "Sound", { alert: s.hull < 2 }]]);

  if (s.ended) {
    const title = s.ended === 1 ? "200 banked" : `${s.banked} banked`;
    const sub = s.ended === 1 ? "The full haul, home" : s.load ? `Time: ${s.load} still aboard is lost` : "Time";
    ctx.fillStyle = "rgba(8,10,20,0.92)";
    ctx.beginPath();
    ctx.roundRect(45, 190, 300, 66, 14);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(title, 195, 212);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = "#c9d3e6";
    ctx.fillText(sub, 195, 238);
  }
  ctx.restore();
}

/** The sim with this renderer's draw. */
export function goldrush2ArtGame(level?: Level | null, rev: GoldrushDepotRev = GOLDRUSH_REV_DEEP): ArcadeGame<Goldrush2State, ArcadeInputEvent | null> {
  return { ...goldrush2GameFor(level, rev), draw: rev === GOLDRUSH_REV_DEEP ? (ctx, state, size) => drawGoldrushDeep(ctx, state, size) : (ctx, state, size) => drawGoldrush2(ctx, state, size) };
}

/** A finished round's last frame in its own revision's look (the reveal, the run summary, the demo); a goldrushRev 2 cave whole. */
export function drawGoldrushDepot(ctx: CanvasRenderingContext2D, s: Goldrush2State, size: CanvasSize, reveal = false): void {
  if (s.rev === GOLDRUSH_REV_DEEP) drawGoldrushDeep(ctx, s, size);
  else drawGoldrush2(ctx, s, size, { reveal });
}

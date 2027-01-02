/**
 * The Divide live's board: The Divide's signed field, tiles, coins, plasma and fire (divide2.renderer.ts, divide3.renderer.ts)
 * with two sides on it. This player is cyan from the bottom with the white-gold spark; the rival is orange from the top, a
 * diamond with their name. Every square is drawn on the sim's own, so what is seen is what touches. Display only.
 */
import { beacon, cellsPath, edgePath, paintField, paintTiles, plasma, softLine, type Has, marker } from "@/lib/arcade/divide2.renderer";
import { flames, spot, stretch } from "@/lib/arcade/divide3.renderer";
import { divideCellRect, divideLayout, divideToScreen, type DivideLayout } from "@/lib/arcade/divide.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { clamp, clamp01, drawSprite, easeOut, glow, hash, JZ_FONT, linear, rgba, screenScale, shards, strokeLight, TAU, type Ctx, type Point, type Rgb } from "@/lib/arcade/joulzArt.renderer";
import {
  DIVIDE_LIVE_COLS, DIVIDE_LIVE_ROWS, DIVIDE_LIVE_SQUARE, divideLiveHome, divideLiveX, divideLiveY, divideRunnerAt, divideWireHead, OPEN, RAIL, type DivideLiveState, type DivideRunner,
} from "./game";
import { DIVIDE_LIVE_TUNING } from "./tuning";

const CYAN: Rgb = [34, 226, 245];
const ORANGE: Rgb = [255, 134, 87];
const AMBER: Rgb = [255, 122, 34];
const COLS = DIVIDE_LIVE_COLS;
const N = COLS * DIVIDE_LIVE_ROWS;

/** What the board is drawn from: this player's own view of both moments, and what has just happened on it. */
export interface DivideLivePicture {
  /** Me to this moment, and the fraction of a tick since; the rival, and the fraction still to come. */
  now: DivideLiveState;
  ahead: number;
  known: DivideLiveState;
  behind: number;
  /** Whose each square is, as it is to be seen. */
  owner: readonly number[];
  ground: number;
  /** Squares that have just changed hands, by when (ms ago). */
  fresh: readonly { cells: readonly number[]; mine: boolean; age: number }[];
  /** What a claim was worth, and a wire's end. */
  news: readonly { x: number; y: number; age: number; text: string; mine: boolean; burst: boolean }[];
  rival: string;
  /** False on a TV, where the board lies on its side. */
  words: boolean;
  away: boolean;
  waiting: boolean;
  still: boolean;
  low: boolean;
  /** Nobody has moved yet: say how. */
  hint: boolean;
}

export const divideLiveLayout = (size: CanvasSize): DivideLayout => divideLayout(size, 3);

/** Whose each square is: the board as far as the rival's doings are known, and my own claims at once. */
let merged: { key: string; owner: readonly number[]; ground: number } | null = null;
export function divideLiveOwner(now: DivideLiveState, known: DivideLiveState): { owner: readonly number[]; ground: number } {
  if (now.ground === known.ground) return { owner: now.owner, ground: now.ground };
  const key = `${now.ground}:${known.ground}`;
  if (merged?.key !== key) {
    const owner = known.owner.map((o, i) => (now.owner[i] === 1 ? 1 : o));
    merged = { key, owner, ground: now.ground ^ (known.ground * 31) };
  }
  return merged;
}

/** The blue slab's twin, in the rival's orange. */
function paintTheirs(c: Ctx, L: DivideLayout): void {
  c.fillStyle = "#33170F";
  c.fillRect(0, 0, L.w, L.h);
  for (let i = 0; i < L.g.cols * L.g.rows; i++) {
    const b = divideCellRect(L, i);
    const [x, y, w, h] = [b.x + 0.4, b.y + 0.4, b.w - 1.5, b.h - 1.5];
    if (w <= 0 || h <= 0) continue;
    c.globalAlpha = 0.9 + hash(i % L.g.cols, Math.floor(i / L.g.cols)) * 0.1;
    c.fillStyle = linear(c, x, y, x + w * 0.7, y + h, [[0, "#9A4A2A"], [0.5, "#7F3B22"], [1, "#5E2A18"]]);
    c.fillRect(x, y, w, h);
    c.globalAlpha = 1;
    c.fillStyle = "rgba(255,176,138,0.5)";
    c.fillRect(x, y, w, 1);
    c.fillStyle = "rgba(255,150,110,0.18)";
    c.fillRect(x, y, 1, h);
    c.fillStyle = "rgba(30,10,4,0.4)";
    c.fillRect(x, y + h - 1.4, w, 1.4);
    c.fillRect(x + w - 1.2, y, 1.2, h);
  }
}
/** The walls: each half in its own side's light. */
function paintWalls(c: Ctx, L: DivideLayout): void {
  const reach = clamp(L.w * 0.1, 24, 44);
  const mid = L.h / 2;
  for (const [rgb, top, bottom, edge] of [[ORANGE, 0, mid, 0], [CYAN, mid, L.h, L.h]] as const) {
    const light = (x0: number, y0: number, x1: number, y1: number, a: number) => linear(c, x0, y0, x1, y1, [[0, rgba(rgb, 0.66 * a)], [0.18, rgba(rgb, 0.38 * a)], [0.5, rgba(rgb, 0.14 * a)], [1, rgba(rgb, 0)]]);
    c.save();
    c.beginPath();
    c.rect(0, top, L.w, bottom - top);
    c.clip();
    c.fillStyle = light(0, 0, reach, 0, 0.8);
    c.fillRect(0, top, reach, bottom - top);
    c.fillStyle = light(L.w, 0, L.w - reach, 0, 0.8);
    c.fillRect(L.w - reach, top, reach, bottom - top);
    c.fillStyle = light(0, edge, 0, edge ? edge - reach : reach, 1);
    c.fillRect(0, edge ? edge - reach : 0, L.w, reach);
    c.restore();
  }
  for (const [w, a] of [[5.4, 0.28], [2.4, 1]] as const) {
    c.strokeStyle = linear(c, 0, 0, 0, L.h, [[0, rgba(ORANGE, a)], [0.46, rgba(ORANGE, a)], [0.54, rgba(CYAN, a)], [1, rgba(CYAN, a)]]);
    c.lineWidth = w;
    c.strokeRect(1.3, 1.3, L.w - 2.6, L.h - 2.6);
  }
}
function paintGround(c: Ctx, L: DivideLayout, owner: readonly number[], low: boolean): void {
  drawSprite(c, `divide2-field:${L.key}`, 0, 0, L.w, L.h, (g) => paintField(g, L));
  const sides: [Has, string, (g: Ctx) => void, Rgb, string][] = [
    [(i) => owner[i] === 2 || (owner[i] === RAIL && i < N / 2 && near(owner, i, 2)), "dividelive-theirs", (g) => paintTheirs(g, L), ORANGE, "#FFB089"],
    [(i) => owner[i] === 1 || (owner[i] === RAIL && i >= N / 2 && near(owner, i, 1)), "divide2-tiles", (g) => paintTiles(g, L, false), [44, 226, 244], "#26FAFF"],
  ];
  for (const [on, key, paint, rgb, core] of sides) {
    c.save();
    cellsPath(c, L, on);
    c.clip();
    drawSprite(c, `${key}:${L.key}`, 0, 0, L.w, L.h, paint);
    c.restore();
    edgePath(c, L, on);
    softLine(c, rgb, core, 2, 15, 0.24, low);
  }
  drawSprite(c, `dividelive-walls:${L.key}`, 0, 0, L.w, L.h, (g) => paintWalls(g, L), 1);
}
/** The rail is a third of a square: the land beside it runs on to the wall. */
function near(owner: readonly number[], i: number, side: number): boolean {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  return owner[clamp(r, 1, DIVIDE_LIVE_ROWS - 2) * COLS + clamp(c, 1, COLS - 2)] === side;
}

const at = (L: DivideLayout, p: { x: number; y: number }): Point => divideToScreen(L, p.x, p.y);
const cellAt = (L: DivideLayout, cell: number): Point => divideToScreen(L, divideLiveX(cell), divideLiveY(cell));
/** A runner part of a tick from where the sim has them. */
function moved(r: DivideRunner, ticks: number, owner: readonly number[], side: number): DivideRunner {
  if (r.to < 0 || r.down) return r;
  const speed = owner[r.cell] === side && owner[r.to] === side ? DIVIDE_LIVE_TUNING.run : DIVIDE_LIVE_TUNING.speed;
  return { ...r, prog: clamp(r.prog + ticks * speed, 0, DIVIDE_LIVE_SQUARE) };
}

/** A wire and the fire on it: cyan is mine, orange theirs. */
function wire(c: Ctx, L: DivideLayout, r: DivideRunner, mine: boolean, tick: number, low: boolean): void {
  if (!r.trail.length) return;
  const pts: Point[] = [cellAt(L, r.anchor), ...r.trail.map((cell) => cellAt(L, cell)), at(L, divideRunnerAt(r))];
  const head = Math.max(1, divideWireHead(r));
  const rgb = mine ? CYAN : ORANGE;
  const burnt = r.fire && !r.fire.hold ? Math.min(r.fire.at, head) : 0;
  c.lineJoin = "round";
  c.lineCap = "butt";
  if (burnt) {
    stretch(c, pts, 0, burnt, head);
    for (const [w, col] of [[6, "rgba(255,90,30,0.16)"], [3, "#5E2A1C"]] as const) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke();
    }
  } else glow(c, ...pts[0]!, 28, rgb, 0.85);
  stretch(c, pts, burnt, head, head);
  for (const [w, col] of [[14, rgba(rgb, 0.12)], [8.6, rgba(rgb, 0.26)], [4.6, mine ? "#34E4FC" : "#FF8657"], [1.9, mine ? "#FFFFFF" : "#FFE6DA"]] as const) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  if (!r.fire) return;
  const [x, y] = spot(pts, Math.min(r.fire.at, head), head);
  const left = r.fire.hold / DIVIDE_LIVE_TUNING.smoulder;
  flames(c, x, y, r.fire.hold ? 0.5 + 0.4 * (1 - left) : 1, Math.floor(tick / 3), mine ? 0 : 20, low);
  if (r.fire.hold) {
    c.beginPath();
    c.arc(x, y, 9 + 18 * left, 0, TAU);
    strokeLight(c, AMBER, "#FFE0A8", 2.2, 1, 4);
  }
}
function word(c: Ctx, L: DivideLayout, text: string, x: number, y: number, size: number, colour: string, a = 1, top = 12): void {
  if (a <= 0) return;
  c.font = `800 ${size}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const half = c.measureText(text).width / 2 + 7;
  const px = clamp(x, half, Math.max(half, L.w - half));
  const py = clamp(y, top, L.h - 12);
  c.save();
  c.globalAlpha *= clamp01(a);
  c.strokeStyle = "rgba(3,8,14,0.78)";
  c.lineWidth = Math.max(4, size * 0.22);
  c.strokeText(text, px, py);
  c.fillStyle = colour;
  c.fillText(text, px, py);
  c.restore();
}
/** The rival: an orange diamond, with their name by it. */
function diamond(c: Ctx, L: DivideLayout, x: number, y: number, name: string, away: boolean): void {
  glow(c, x, y, 34, ORANGE, away ? 0.3 : 0.95);
  const r = 7.4;
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.fillStyle = away ? "#8B8F9B" : "#FFF1EA";
  c.fill();
  c.lineWidth = 2.4;
  c.strokeStyle = away ? "#5D6270" : "#FF7A45";
  c.stroke();
  if (name) word(c, L, name, x, y > 34 ? y - 20 : y + 20, 12, away ? "#B9BECB" : "#FFC0A6");
}
/** Waiting to come back: a ring at home that closes as the second runs out. */
function returning(c: Ctx, L: DivideLayout, home: number, left: number, rgb: Rgb): void {
  const [x, y] = cellAt(L, home);
  c.lineWidth = 3;
  c.strokeStyle = rgba(rgb, 0.28);
  c.beginPath();
  c.arc(x, y, 10, 0, TAU);
  c.stroke();
  c.strokeStyle = rgba(rgb, 1);
  c.beginPath();
  c.arc(x, y, 10, -TAU / 4, -TAU / 4 + TAU * (1 - left));
  c.stroke();
}

let board: { key: string; canvas: HTMLCanvasElement } | null = null;
/** The ground only changes when a square does: kept, so a frame costs its pieces. */
function ground(c: Ctx, L: DivideLayout, p: DivideLivePicture): void {
  const ratio = Math.max(1, screenScale(c));
  const key = `${L.key}:${ratio.toFixed(2)}:${p.ground}:${p.low}`;
  if (board?.key !== key) {
    const canvas = board?.canvas ?? document.createElement("canvas");
    canvas.width = Math.round(L.w * ratio);
    canvas.height = Math.round(L.h * ratio);
    const g = canvas.getContext("2d");
    if (!g) return paintGround(c, L, p.owner, p.low);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintGround(g, L, p.owner, p.low);
    board = { key, canvas };
  }
  c.drawImage(board.canvas, 0, 0, L.w, L.h);
}

export function drawDivideLive(c: Ctx, p: DivideLivePicture, size: CanvasSize): void {
  const L = divideLiveLayout(size);
  const t = p.now.tick + p.ahead;
  c.save();
  c.beginPath();
  c.rect(0, 0, L.w, L.h);
  c.clip();
  ground(c, L, p);
  for (const f of p.fresh) {
    const a = 1 - easeOut(f.age / 520);
    if (a <= 0) continue;
    const on = new Set(f.cells);
    cellsPath(c, L, (i) => on.has(i));
    c.fillStyle = f.mine ? `rgba(206,250,255,${(0.72 * a).toFixed(3)})` : `rgba(255,214,196,${(0.72 * a).toFixed(3)})`;
    c.fill();
  }
  p.now.beacons.forEach((b) => {
    const [x, y] = [divideLiveX(b) + DIVIDE_LIVE_SQUARE / 2, divideLiveY(b) + DIVIDE_LIVE_SQUARE / 2];
    const who = p.owner[b]!;
    const held = who !== OPEN && [b + 1, b + COLS, b + COLS + 1].every((i) => p.owner[i] === who);
    const [sx, sy] = divideToScreen(L, x, y);
    beacon(c, L, sx, sy, held, p.still ? 0 : t, 0);
    if (held) {
      // Whose it is: a ring in their colour round the coin.
      c.beginPath();
      c.arc(sx, sy, Math.min(L.cw, L.ch) * 1.14, 0, TAU);
      strokeLight(c, who === 1 ? CYAN : ORANGE, who === 1 ? "#9CF6FF" : "#FFC7AE", 2.4, 1, 4);
    }
  });
  if (!p.waiting) {
    const beat = Math.floor(t / 3);
    p.now.sparks.forEach((q, i) => {
      if (q.out) return;
      const [x, y] = divideToScreen(L, q.x + q.vx * p.ahead, q.y + q.vy * p.ahead);
      plasma(c, L, x, y, p.still ? 0 : beat, i, 1, 0.86, 1);
    });
  }
  const me = moved(p.now.p[0], p.ahead, p.now.owner, 1);
  const them = moved(p.known.p[1], -p.behind, p.known.owner, 2);
  wire(c, L, them, false, t, p.low);
  wire(c, L, me, true, t, p.low);
  if (them.down) returning(c, L, divideLiveHome(1), clamp01((them.down - p.known.tick) / DIVIDE_LIVE_TUNING.down), ORANGE);
  else diamond(c, L, ...at(L, divideRunnerAt(them)), p.rival, p.away || p.waiting);
  if (me.down) returning(c, L, divideLiveHome(0), clamp01((me.down - t) / DIVIDE_LIVE_TUNING.down), CYAN);
  else marker(c, ...at(L, divideRunnerAt(me)), p.still ? 0 : t, 1);
  for (const n of p.news) {
    const a = clamp01((1400 - n.age) / 350);
    if (a <= 0) continue;
    const [x, y] = divideToScreen(L, n.x, n.y);
    if (n.burst && n.age < 700) {
      const rgb = n.mine ? ORANGE : CYAN;
      glow(c, x, y, 70, rgb, 1 - n.age / 700);
      shards(c, x, y, p.low ? 8 : 20, 70, n.age / 700, 5, n.mine ? ["#FF9A5C", "#FFFFFF"] : ["#8CF4FF", "#FFFFFF"], 0.8);
    }
    if (p.words) word(c, L, n.text, x, y - (p.still ? 0 : n.age * 0.014), n.burst ? 18 : 24, n.mine ? "#C8F8FF" : "#FFC7AE", a, 60);
  }
  if (p.hint) {
    const [, y] = cellAt(L, divideLiveHome(0));
    word(c, L, "Swipe to go", L.w / 2, y - 48, 22, "#FFFFFF");
  }
  c.restore();
}

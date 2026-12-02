/**
 * Tile mock-ups v4 (2 Dec 2026; a design tool, never imported by the app): each game's tile as a poster of its own
 * game, drawn with the game's real art (its renderer's painters, or the puzzle's own board components and CSS) and
 * recomposed close so the key moment fills the 208 × 208 tile. Two options a game. Puzzles sit on their category
 * colour; arcade and sports games on their own world. No text, HUD or name: the gallery's shared frame adds those.
 */
import type { ReactNode } from "react";

import { BRK_BALL_R, BRK_BRICK_H, BRK_BRICK_W } from "@/lib/arcade/breaker";
import { PADDLE as BRK_PADDLE, paintBrick } from "@/lib/arcade/breaker.renderer";
import { glow } from "@/lib/arcade/polishA1.renderer";
import { RETRO_WHITE, drawRetroTrail, retroBall, retroPaddle } from "@/lib/arcade/retro.renderer";
import { REAL_GOLD } from "@/lib/arcade/realworld.renderer";
import { STEEL_LIGHT, drawBlock } from "@/lib/arcade/skyline.renderer";
import { cardOf } from "@/lib/arcade/cards/cards";
import { drawCard, paintFelt } from "@/lib/arcade/cards/cards.renderer";
import { poolGameFor, POOL_REV } from "@/lib/arcade/pool";
import { drawPool } from "@/lib/arcade/pool.renderer";
import { UnblockBoard } from "@/components/puzzles/UnblockPuzzle";
import { SudokuGrid } from "@/puzzles/miniSudoku";

export const T = 208;
type Ctx = CanvasRenderingContext2D;
export type V4Scene =
  | { kind: "canvas"; bg?: (c: Ctx) => void; paint: (c: Ctx, k: number) => void; sprites?: readonly (readonly [string, readonly string[]])[] }
  | { kind: "dom"; bg: string; render: () => ReactNode };

function at(c: Ctx, x: number, y: number, s: number, f: () => void) {
  c.save(); c.translate(x, y); c.scale(s, s); f(); c.restore();
}
function vgrad(c: Ctx, stops: [number, string][]) {
  const g = c.createLinearGradient(0, 0, 0, T); for (const [o, col] of stops) g.addColorStop(o, col); c.fillStyle = g; c.fillRect(0, 0, T, T);
}
function radial(c: Ctx, x: number, y: number, r: number, col: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
  c.save(); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, T, T); c.restore();
}
/** The shared light: a soft lift top left and a quiet vignette, so every tile has the same quality of light. */
export function light(c: Ctx) {
  radial(c, T * 0.22, T * 0.12, T * 0.9, "rgba(255,248,236,1)", 0.07);
  const g = c.createRadialGradient(T / 2, T * 0.45, T * 0.42, T / 2, T * 0.45, T * 0.82);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.38)"); c.fillStyle = g; c.fillRect(0, 0, T, T);
}

/** Puzzle backgrounds: the category colour as a rich, lit field (deep at the bottom, lighter at the top). */
export const CAT_FIELD = {
  logic: "radial-gradient(120% 90% at 25% 10%, #4FE6CB 0%, #24B49C 38%, #0E6E60 78%, #08463D 100%)",
  pattern: "radial-gradient(120% 90% at 25% 10%, #C996FF 0%, #9A57E8 38%, #5B2C9E 78%, #36195F 100%)",
};

/** Breaker's arcade field: its navy into black, a blue glow above, faint scanlines. */
function breakerField(c: Ctx) {
  vgrad(c, [[0, "#0A1A44"], [0.5, "#06102C"], [1, "#01030A"]]);
  radial(c, T * 0.5, T * 0.15, T * 0.7, "#2A55C8", 0.35);
  c.fillStyle = "rgba(255,255,255,0.025)"; for (let y = 0; y < T; y += 3) c.fillRect(0, y, T, 1);
}
/** Neon pixel bricks: Breaker's own brick painter, in two tones only (cyan and magenta), the gold as the paddle. */
const NEON = ["#3DFFE0", "#FF3BB0", "#5CD0FF"];
function brickWall(c: Ctx, rows: number, cols: number, x0: number, y0: number, s: number, skip: (r: number, k: number) => boolean, tone: (r: number) => string) {
  at(c, x0, y0, s, () => {
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      if (skip(r, k)) continue;
      c.save(); c.translate(k * (BRK_BRICK_W + 4), r * (BRK_BRICK_H + 4)); paintBrick(c, tone(r), -1, 0, 0.6); c.restore();
    }
  });
}

function poolState(balls: [number, number, number][]) {
  const s = poolGameFor(POOL_REV).init(1);
  return { ...s, tick: 999, shots: 1, phase: 0, balls: balls.map(([id, x, y]) => ({ id, x: x * 256, y: y * 256, vx: 0, vy: 0, down: 0 })) };
}
const RACK: [number, number][] = [];
{ const R = 9.4; for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) RACK.push([195 + (i - row / 2) * 2 * R, 150 - row * R * 1.76]); }
const RACK_IDS = [1, 9, 2, 10, 3, 11, 4, 12, 5, 13];

function tower(c: Ctx, base: number, floors: [number, number][], H: number) {
  floors.forEach(([x, w], i) => drawBlock(c, x, base - (i + 1) * H, w, H, i, 100));
}
function hanging(c: Ctx, bx: number, bw: number, top: number, H: number) {
  const hookX = bx + bw / 2;
  c.strokeStyle = STEEL_LIGHT; c.lineWidth = 2.5; c.beginPath();
  c.moveTo(hookX, -20); c.lineTo(hookX, top - 16); c.moveTo(hookX, top - 16); c.lineTo(bx + 3, top); c.moveTo(hookX, top - 16); c.lineTo(bx + bw - 3, top); c.stroke();
  c.fillStyle = REAL_GOLD; c.fillRect(hookX - 6, top - 23, 12, 9);
  drawBlock(c, bx, top, bw, H, 2);
}
function nightSky(c: Ctx) {
  vgrad(c, [[0, "#050A1E"], [0.55, "#121A46"], [1, "#2E2A6E"]]);
  radial(c, T * 0.82, T * 0.1, 46, "#FBFCEF", 0.25);
  c.fillStyle = "#FBFCEF"; c.beginPath(); c.arc(T * 0.82, T * 0.1, 9, 0, Math.PI * 2); c.fill();
  let a = 7; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  c.fillStyle = "#E5EDFF"; for (let i = 0; i < 30; i++) { c.globalAlpha = 0.3 + r() * 0.5; c.fillRect(r() * T, r() * T * 0.55, 1.4, 1.4); } c.globalAlpha = 1;
  for (let x = -6; x < T; x += 24) {
    const h = 40 + r() * 60; c.fillStyle = "#1C1F4E"; c.fillRect(x, T - h, 20, h);
    c.fillStyle = "rgba(169,184,255,0.35)"; for (let wy = T - h + 6; wy < T - 4; wy += 9) for (let wx = x + 3; wx < x + 18; wx += 6) if (r() > 0.5) c.fillRect(wx, wy, 2.5, 3);
  }
}

const SUDOKU_VALUES = [1, 2, 3, 0, 5, 0, 4, 5, 6, 0, 0, 3, 0, 3, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0];
const sudokuTones = (pick: number) => SUDOKU_VALUES.map((_, cell) => (cell === pick ? "entry" : "given")) as never;
const PLAY_LOGIC = { "data-puzzle-play": "", "data-category": "logic" };
function Placed({ x, y, scale, w, h, attrs, tilt, board, children }: { x: number; y: number; scale: number; w: number; h?: number; attrs?: Record<string, string>; tilt?: string; board?: boolean; children: ReactNode }) {
  return (
    <div style={{ position: "absolute", inset: 0, perspective: tilt ? "520px" : undefined }}>
      <div {...attrs} style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `${tilt ?? ""} scale(${scale})`, transformOrigin: "0 0",
        filter: "drop-shadow(0 18px 22px rgba(0,0,0,0.45)) drop-shadow(0 3px 5px rgba(0,0,0,0.35))" }}>
        {board ? <div style={{ position: "absolute", inset: -6, borderRadius: 10, background: "linear-gradient(160deg,#1C1C25,#0E0E14)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)" }} /> : null}
        <div style={{ position: "relative" }}>{children}</div>
      </div>
    </div>
  );
}

export const V4: Record<string, V4Scene> = {
  // Box Six 1: the real board's top-left box, big, its digits large, one picked in gold, bleeding off right and bottom.
  "sudoku-1": { kind: "dom", bg: CAT_FIELD.logic, render: () => (
    <Placed x={26} y={26} scale={1.5} w={180} h={180} attrs={PLAY_LOGIC} board><SudokuGrid values={SUDOKU_VALUES} tones={sudokuTones(7)} selected={7} /></Placed>
  ) },
  // Box Six 2: the whole board laid back like a poster, the gold cell near the front.
  "sudoku-2": { kind: "dom", bg: CAT_FIELD.logic, render: () => (
    <Placed x={10} y={8} scale={1.04} w={180} h={180} attrs={PLAY_LOGIC} tilt="rotateX(24deg) rotateZ(-8deg)" board><SudokuGrid values={SUDOKU_VALUES} tones={sudokuTones(14)} selected={14} /></Placed>
  ) },
  // Gridlock 1: the gold car lined up on the exit, a lorry and a car across its way, close on the lot.
  "unblock-1": { kind: "dom", bg: CAT_FIELD.pattern, render: () => (
    <Placed x={-46} y={-18} scale={1.3} w={200} h={200} attrs={{ "data-polish": "unblock" }}>
      <UnblockBoard size={200} vehicles={[
        { id: 0, axis: "h", len: 2, row: 3, col: 3 }, { id: 1, axis: "v", len: 3, row: 2, col: 5 },
        { id: 2, axis: "h", len: 2, row: 1, col: 4 }, { id: 3, axis: "v", len: 2, row: 4, col: 6 },
      ] as never} />
    </Placed>
  ) },
  // Gridlock 2: the whole lot laid back, a jam of real cars and lorries, the gold car in the middle.
  "unblock-2": { kind: "dom", bg: CAT_FIELD.pattern, render: () => (
    <Placed x={14} y={8} scale={1.0} w={180} h={180} attrs={{ "data-polish": "unblock" }} tilt="rotateX(26deg) rotateZ(7deg)">
      <UnblockBoard size={180} vehicles={[
        { id: 0, axis: "h", len: 2, row: 3, col: 1 }, { id: 1, axis: "v", len: 3, row: 2, col: 4 },
        { id: 2, axis: "h", len: 3, row: 0, col: 2 }, { id: 3, axis: "v", len: 2, row: 4, col: 0 },
        { id: 4, axis: "h", len: 2, row: 6, col: 3 }, { id: 5, axis: "v", len: 2, row: 1, col: 6 },
      ] as never} />
    </Placed>
  ) },
  // Breaker 1: the neon wall filling the top, the glowing ball rising on its trail, the gold paddle.
  "breaker-1": { kind: "canvas", bg: breakerField, paint: (c) => {
    brickWall(c, 3, 4, -10, 6, 1.2, (r, k) => (r === 2 && (k === 1 || k === 2)) || (r === 1 && k === 2), (r) => NEON[r % 2]!);
    drawRetroTrail(c, [{ x: 62, y: 142 }, { x: 76, y: 124 }, { x: 90, y: 106 }, { x: 102, y: 92 }], BRK_BALL_R * 1.4, "#BFF6FF");
    glow(c, "#9FEFFF", 106, 86, 22, 22, 0.55); retroBall(c, 106, 86, BRK_BALL_R * 1.5, "#BFF6FF", RETRO_WHITE);
    glow(c, BRK_PADDLE, 62, 140, 60, 14, 0.4); retroPaddle(c, 20, 134, 86, 12, BRK_PADDLE, "#5A4510", 0.4);
  } },
  // Breaker 2: close on the wall as the ball breaks through a brick, the wall leaning away in a diagonal.
  "breaker-2": { kind: "canvas", bg: breakerField, paint: (c) => {
    at(c, T / 2, T / 2, 1, () => { c.rotate(-0.12); c.translate(-T / 2, -T / 2);
      brickWall(c, 5, 5, -40, -6, 1.45, (r, k) => (r === 4 && k === 2) || (r === 3 && k === 2), (r) => NEON[(r + 1) % 2]!);
    });
    drawRetroTrail(c, [{ x: 60, y: 200 }, { x: 78, y: 176 }, { x: 94, y: 156 }], BRK_BALL_R * 1.8, "#BFF6FF");
    glow(c, "#9FEFFF", 106, 140, 30, 30, 0.6); retroBall(c, 106, 140, BRK_BALL_R * 2, "#BFF6FF", RETRO_WHITE);
  } },
  // Cue Ball 1 (Studio): the full rack on the real table, the cue ball lined up for the break.
  "pool-1": { kind: "canvas", sprites: [["pool", ["table"]]], paint: (c) => {
    const balls: [number, number, number][] = RACK.map(([x, y], i) => [RACK_IDS[i]!, x, y]); balls.push([0, 202, 232]);
    at(c, 0, 0, 1.55, () => { c.translate(-128, -78); drawPool(c, poolState(balls) as never, null); });
  } },
  // Cue Ball 2 (Studio): the corner pocket close, the 8 on the lip, the cue ball and a stripe behind it.
  "pool-2": { kind: "canvas", sprites: [["pool", ["table"]]], paint: (c) => {
    at(c, 0, 0, 1.9, () => { c.translate(-6, -620); drawPool(c, poolState([[11, 38, 692], [0, 86, 648], [3, 66, 706], [5, 28, 636]]) as never, null); });
  } },
  // Free Cell 1: a column's sorted run cascading down the felt, the Ace sent home beside it, glowing.
  "freecell-1": { kind: "canvas", paint: (c) => {
    paintFelt(c, T, T); c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(0, 0, T, T);
    const W = 82, H = 116;
    drawCard(c, cardOf(3, 13), 16, -46, W, H); drawCard(c, cardOf(1, 12), 16, -8, W, H); drawCard(c, cardOf(0, 11), 16, 30, W, H);
    drawCard(c, cardOf(1, 10), 16, 68, W, H, { glow: 0.9 });
    drawCard(c, cardOf(1, 1), 112, 46, W, H);
  } },
  // Free Cell 2: the four free cells along the top holding cards, a column below; the table's own felt.
  "freecell-2": { kind: "canvas", paint: (c) => {
    paintFelt(c, T, T); c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(0, 0, T, T);
    const W = 60, H = 85;
    drawCard(c, cardOf(0, 1), 10, 10, W, H, { glow: 0.8 }); drawCard(c, cardOf(1, 1), 74, 10, W, H);
    drawCard(c, cardOf(3, 9), 40, 104, W + 14, H + 20); drawCard(c, cardOf(1, 8), 40, 128, W + 14, H + 20); drawCard(c, cardOf(0, 7), 40, 152, W + 14, H + 20, { glow: 0.7 });
  } },
  // High Rise 1: the tower rising from the bottom edge, the next floor swinging in on the hook, the night city behind.
  "skyline-1": { kind: "canvas", bg: nightSky, paint: (c) => {
    tower(c, 236, [[18, 172], [28, 166], [12, 174]], 42);
    hanging(c, 30, 170, 70, 42);
  } },
  // High Rise 2: close and low on the floor swinging in over the tower's top, tilted on its slings.
  "skyline-2": { kind: "canvas", bg: nightSky, paint: (c) => {
    tower(c, 252, [[-6, 230], [6, 220]], 50);
    at(c, T / 2, 70, 1, () => { c.rotate(0.07); c.translate(-T / 2, -70); hanging(c, 14, 196, 56, 50); });
  } },
};

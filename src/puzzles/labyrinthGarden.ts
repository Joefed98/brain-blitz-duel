/**
 * Labyrinth's garden, the signed December 2026 look: clipped hedges on raked sand, a small blue marble with a cyan trail,
 * the rhythm gates as banded bars with a ring that runs down to the next change, the flag, the gold keys and both finishes.
 * It paints what the round holds and decides nothing: a gate is open or shut by mazeGates.ts's own rule on the round clock.
 */
import { step } from "@/components/puzzles/attention/looksEnd";
import { MAZE_E, MAZE_N, MAZE_S, MAZE_W } from "@/lib/duel/maze";
import { GATE_BEAT_MS, GATE_OPEN_MS, GATE_WARN_MS, gatePhase, type MazeGate } from "@/lib/duel/mazeGates";

type Ctx = CanvasRenderingContext2D;

export interface GardenMaze {
  cells: readonly number[];
  cols: number;
  exit: number;
  gates: readonly MazeGate[];
  keys: readonly number[];
}

/** Where the garden stands on its canvas, in CSS px. */
export interface GardenFit {
  w: number;
  h: number;
  /** The grid: its outer hedge runs along this box's edges. */
  x: number;
  y: number;
  cw: number;
  ch: number;
  cols: number;
  rows: number;
  /** The keys row's middle, or null without keys. */
  keysY: number | null;
}

const EDGE = 8;
const KEYS_ROW = 34;
const TALLEST = 2.1;

export function gardenFit(w: number, h: number, cols: number, rows: number, keysRow: boolean, widest = 1): GardenFit {
  const below = keysRow ? KEYS_ROW : 3;
  const wide = w - 2 * (EDGE + 3);
  const tall = h - below - 2 * EDGE - 1;
  const cw = Math.min(wide / cols, (tall / rows) * widest);
  const ch = Math.min(tall / rows, cw * TALLEST);
  const x = (w - cw * cols) / 2;
  const y = 1 + EDGE + (tall - ch * rows) / 2;
  return { w, h, x, y, cw, ch, cols, rows, keysY: keysRow ? y + ch * rows + EDGE + KEYS_ROW / 2 : null };
}

/** How far a gate's bar stands across the way at round-clock `ms` (0 open, 1 shut). */
export function grilleShare(gate: MazeGate, ms: number): number {
  const p = gatePhase(gate, ms);
  if (p >= GATE_OPEN_MS) return 1;
  const left = GATE_OPEN_MS - p;
  return left < GATE_WARN_MS ? 0.25 * (1 - left / GATE_WARN_MS) : 0;
}

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return (seed >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface P {
  x: number;
  y: number;
}
const centre = (f: GardenFit, cell: number): P => ({ x: f.x + ((cell % f.cols) + 0.5) * f.cw, y: f.y + (Math.floor(cell / f.cols) + 0.5) * f.ch });

/** Every hedge as one straight run, so its leaves and round ends are drawn once. */
function runsOf(m: GardenMaze, f: GardenFit): [P, P][] {
  const wall = (cell: number, side: number) => !((m.cells[cell] ?? 0) & side);
  const out: [P, P][] = [];
  const add = (count: number, has: (i: number) => boolean, at: (i: number) => P) => {
    for (let i = 0, from = -1; i <= count; i++) {
      const on = i < count && has(i);
      if (on && from < 0) from = i;
      if (!on && from >= 0) (out.push([at(from), at(i)]), (from = -1));
    }
  };
  for (let r = 0; r <= f.rows; r++)
    add(f.cols, (c) => (r < f.rows ? wall(r * f.cols + c, MAZE_N) : wall((r - 1) * f.cols + c, MAZE_S)), (i) => ({ x: f.x + i * f.cw, y: f.y + r * f.ch }));
  for (let c = 0; c <= f.cols; c++)
    add(f.rows, (r) => (c < f.cols ? wall(r * f.cols + c, MAZE_W) : wall(r * f.cols + c - 1, MAZE_E)), (i) => ({ x: f.x + c * f.cw, y: f.y + i * f.ch }));
  return out;
}

const hedgeWidth = (f: GardenFit) => Math.max(4, Math.min(11, 0.41 * f.cw - 0.8));

/** A fine grain as one small tile laid again and again: a dot for every `each` square pixels, `size` across. */
function grain(ctx: Ctx, ratio: number, rand: () => number, dots: readonly [string, number, number][]): CanvasPattern | string {
  const px = Math.round(97 * ratio);
  const tile = document.createElement("canvas");
  tile.width = tile.height = px;
  const g = tile.getContext("2d");
  if (!g) return "transparent";
  for (const [colour, each, size] of dots) {
    g.fillStyle = colour;
    for (let i = (97 * 97) / each; i > 0; i--) g.fillRect(rand() * px, rand() * px, size * ratio, size * ratio);
  }
  const p = ctx.createPattern(tile, "repeat");
  p?.setTransform(new DOMMatrix().scale(97 / px));
  return p ?? "transparent";
}

/** The standing garden: painted once per size, `ratio` device px to a CSS px. */
export function paintGarden(ctx: Ctx, m: GardenMaze, f: GardenFit, ratio: number): void {
  const rand = seeded(m.exit * 7919 + f.cols * 31 + 5);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = "#09201a";
  ctx.fillRect(0, 0, f.w, f.h);
  ctx.fillStyle = grain(ctx, ratio, rand, [["rgba(120,200,170,0.05)", 18, 1], ["rgba(0,0,0,0.2)", 18, 1]]);
  ctx.fillRect(0, 0, f.w, f.h);
  // The sand bed on its wooden edge.
  const gw = f.cw * f.cols;
  const gh = f.ch * f.rows;
  const plate = (inset: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(f.x - EDGE + inset, f.y - EDGE + inset, gw + 2 * (EDGE - inset), gh + 2 * (EDGE - inset), r);
  };
  ctx.fillStyle = "#6d4f2a";
  plate(0, 8);
  ctx.fill();
  // Its lip catches the light along the top and the left.
  const lip = ctx.createLinearGradient(f.x, f.y, f.x + gw * 0.5, f.y + gh);
  lip.addColorStop(0, "#c39b67");
  lip.addColorStop(0.4, "#b08853");
  lip.addColorStop(1, "#8f6a3c");
  ctx.fillStyle = lip;
  plate(0.6, 7.5);
  ctx.fill();
  const sand = ctx.createLinearGradient(0, f.y, 0, f.y + gh);
  sand.addColorStop(0, "#d9c597");
  sand.addColorStop(0.5, "#c5ad7d");
  sand.addColorStop(1, "#b49867");
  ctx.fillStyle = sand;
  plate(2.4, 6);
  ctx.fill();
  const shine = ctx.createLinearGradient(f.x - EDGE, f.y - EDGE, f.x + gw * 0.4, f.y + gh * 0.4);
  shine.addColorStop(0, "rgba(255,240,205,0.95)");
  shine.addColorStop(1, "rgba(255,240,205,0)");
  ctx.strokeStyle = shine;
  ctx.lineWidth = 1.2;
  plate(3, 5.6);
  ctx.stroke();
  ctx.save();
  plate(2.4, 6);
  ctx.clip();
  ctx.fillStyle = grain(ctx, ratio, rand, [["rgba(255,248,222,0.17)", 3, 0.7], ["rgba(96,70,34,0.15)", 3, 0.7]]);
  ctx.fillRect(f.x - EDGE, f.y - EDGE, gw + 2 * EDGE, gh + 2 * EDGE);
  const specks: [string, number, number][] = [["rgba(96,68,34,0.36)", 560, 1.15], ["rgba(255,247,220,0.4)", 900, 1.1]];
  for (const [colour, each, size] of specks) {
    ctx.fillStyle = colour;
    for (let i = (gw * gh) / each; i > 0; i--) ctx.fillRect(f.x - EDGE + rand() * (gw + 2 * EDGE), f.y - EDGE + rand() * (gh + 2 * EDGE), size, size * (0.6 + rand() * 0.6));
  }
  ctx.restore();
  // The hedges: one shadow down and to the right, the dark foot, the body, the lit crown.
  const runs = runsOf(m, f);
  const path = new Path2D();
  for (const [a, b] of runs) (path.moveTo(a.x, a.y), path.lineTo(b.x, b.y));
  const wide = hedgeWidth(f);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const line = (colour: string, width: number, dx: number, dy: number) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke(path);
    ctx.restore();
  };
  ctx.save();
  ctx.shadowColor = "rgba(44,26,8,0.85)";
  ctx.shadowBlur = wide * 0.62 * ratio;
  ctx.shadowOffsetX = wide * 0.3 * ratio;
  ctx.shadowOffsetY = wide * 0.44 * ratio;
  line("#123e21", wide, 0, 0.3);
  ctx.restore();
  line("#123e21", wide, 0, 0.3);
  line("#27733a", wide * 0.84, -wide * 0.03, -wide * 0.05);
  line("#3a8a3e", wide * 0.6, -wide * 0.07, -wide * 0.11);
  line("#4f9a42", wide * 0.36, -wide * 0.11, -wide * 0.17);
  // The leaf's fine grain, over the hedges alone.
  ctx.fillStyle = grain(ctx, ratio, rand, [["rgba(8,46,22,0.2)", 3, 0.8], ["rgba(170,220,120,0.13)", 3.6, 0.8]]);
  ctx.beginPath();
  for (const [a, b] of runs) ctx.rect(Math.min(a.x, b.x) - wide * 0.42, Math.min(a.y, b.y) - wide * 0.42, Math.abs(b.x - a.x) + wide * 0.8, Math.abs(b.y - a.y) + wide * 0.8);
  ctx.fill();
  const leaf = (p: P, size: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, size, size * 0.52, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  };
  const big = 0.68 + wide * 0.088;
  for (const [a, b] of runs) {
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const across = a.x === b.x;
    let near = rand();
    for (let i = Math.round((long / wide) * 3.4); i > 0; i--) {
      // Leaves gather in small clumps: pale ones along the crown, dark ones along the foot.
      const t = rand() < 0.45 ? clamp(near + ((rand() - 0.5) * wide * 1.6) / long) : (near = rand());
      const lit = rand();
      const side = lit < 0.5 ? -0.42 + rand() * 0.34 : 0.1 + rand() * 0.36;
      const p = { x: a.x + (b.x - a.x) * t + (across ? side * wide : 0), y: a.y + (b.y - a.y) * t + (across ? 0 : side * wide) };
      leaf(p, big * (0.55 + rand() * 0.62), lit < 0.2 ? "#c3dd78" : lit < 0.5 ? "#83c452" : lit < 0.68 ? "#2c7136" : "#134626");
    }
  }
}

/* ---- What moves ---- */

const CYAN = "#16eaff";
const OPEN = "#3df3ea";
const AMBER = "#ffb02a";

const trailWidth = (f: GardenFit) => Math.min(14, 4 + 0.29 * f.cw);
export const marbleRadius = (f: GardenFit) => Math.min(10, 1.5 + 0.24 * f.cw);

function polyline(ctx: Ctx, pts: readonly P[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}
function trail(ctx: Ctx, pts: readonly P[], width: number, layers: readonly (readonly [string, number])[]): void {
  if (pts.length < 2) return;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  polyline(ctx, pts);
  for (const [colour, share] of layers) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * share;
    ctx.stroke();
  }
}
const TRAIL = [["#063d49", 1], [CYAN, 0.68], ["#e6ffff", 0.2]] as const;

/**
 * The gate's two posts: the far dot first, the ring second, on the hedges either side of the way through. Where the way
 * turns inside the cell the bar runs from the turn's inner corner to its outer one, so it shuts both mouths at once: the
 * code stops a marble at the cell, whichever side it comes from.
 */
function posts(m: GardenMaze, f: GardenFit, gate: MazeGate): [P, P] {
  const mask = m.cells[gate.cell] ?? 0;
  const c = centre(f, gate.cell);
  const ns = (mask & MAZE_N ? 1 : 0) + (mask & MAZE_S ? 1 : 0);
  const ew = (mask & MAZE_E ? 1 : 0) + (mask & MAZE_W ? 1 : 0);
  if (ns === 1 && ew === 1) {
    const dx = ((mask & MAZE_E ? 1 : -1) * f.cw) / 2;
    const dy = ((mask & MAZE_S ? 1 : -1) * f.ch) / 2;
    return [{ x: c.x + dx, y: c.y + dy }, { x: c.x - dx, y: c.y - dy }];
  }
  return ns > ew ? [{ x: c.x - f.cw / 2, y: c.y }, { x: c.x + f.cw / 2, y: c.y }] : [{ x: c.x, y: c.y - f.ch / 2 }, { x: c.x, y: c.y + f.ch / 2 }];
}

const disc = (ctx: Ctx, p: P, r: number, colour: string) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
};

/** A banded bar from `from` along `turn` (radians) for `long` px. */
function bar(ctx: Ctx, from: P, turn: number, long: number, width: number, gold: boolean): void {
  if (long < 1) return;
  ctx.save();
  ctx.translate(from.x, from.y);
  ctx.rotate(turn);
  ctx.fillStyle = gold ? "#a8721c" : "#2b1712";
  ctx.beginPath();
  ctx.roundRect(-width * 0.2, -width * 0.72, long + width * 0.4, width * 1.44, width * 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.rect(0, -width * 0.44, long, width * 0.88);
  ctx.clip();
  const g = ctx.createLinearGradient(0, -width / 2, 0, width / 2);
  g.addColorStop(0, gold ? "#fff0ae" : "#ffd77c");
  g.addColorStop(0.5, gold ? "#ffcf4a" : "#e2922c");
  g.addColorStop(1, gold ? "#d99216" : "#9b5312");
  ctx.fillStyle = g;
  ctx.fillRect(0, -width, long, width * 2);
  ctx.strokeStyle = gold ? "#a8690f" : "#5f3208";
  ctx.lineWidth = width * 0.42;
  for (let x = width * 0.5; x < long + width; x += width * 1.55) {
    ctx.beginPath();
    ctx.moveTo(x - width * 0.6, width * 0.7);
    ctx.lineTo(x + width * 0.6, -width * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

/** One gate. `swing` 0 … 2: the win's opening, the far leaf first and then the ring's. */
function gateAt(ctx: Ctx, m: GardenMaze, f: GardenFit, gate: MazeGate, ms: number, swing: number): void {
  const [far, ring] = posts(m, f, gate);
  const phase = gatePhase(gate, ms);
  const open = phase < GATE_OPEN_MS;
  const left = open ? 1 - phase / GATE_OPEN_MS : (GATE_BEAT_MS - phase) / (GATE_BEAT_MS - GATE_OPEN_MS);
  const colour = swing > 0 ? "#ffe07a" : open ? OPEN : AMBER;
  const r = Math.min(9.4, 3.1 + 0.215 * f.cw);
  const thick = r * 0.5;
  const long = Math.hypot(ring.x - far.x, ring.y - far.y);
  const turn = Math.atan2(ring.y - far.y, ring.x - far.x);
  if (swing > 0) {
    const leaf = long * 0.46;
    bar(ctx, far, turn - step(swing, 0, 1) * (Math.PI / 2), leaf, thick, true);
    bar(ctx, ring, turn + Math.PI + step(swing, 1, 1) * (Math.PI / 2), leaf, thick, true);
  } else {
    // The bar slides out of the ring's post.
    bar(ctx, ring, turn + Math.PI, long * grilleShare(gate, ms), thick, false);
  }
  // Once it swings open at the win, its posts melt to pale gold.
  const melt = step(swing, 0.3, 0.9);
  if (melt > 0) {
    for (const [p, size] of [[far, 0.42], [ring, 0.42]] as const) {
      warm(ctx, p, r * 1.8, 0.45 * melt);
      disc(ctx, p, r * size, `rgba(255,232,160,${melt})`);
    }
    ctx.strokeStyle = `rgba(232,164,40,${0.95 * melt})`;
    ctx.lineWidth = r * 0.28;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, r * 0.74, 0, Math.PI * 2);
    ctx.stroke();
    if (melt >= 1) return;
  }
  ctx.save();
  ctx.globalAlpha = 1 - melt;
  ctx.save();
  ctx.shadowColor = "rgba(30,14,4,0.55)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  disc(ctx, ring, r, "#241614");
  ctx.restore();
  disc(ctx, far, r * 0.46, "#241614");
  disc(ctx, far, r * 0.31, colour);
  ctx.lineCap = "butt";
  ctx.lineWidth = r * 0.36;
  ctx.strokeStyle = "#6a6880";
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, r * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, r * 0.66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (swing > 0 ? 1 : left));
  ctx.stroke();
  disc(ctx, ring, r * 0.48, "#141527");
  disc(ctx, ring, r * 0.18, colour);
  ctx.restore();
}

function flag(ctx: Ctx, f: GardenFit, exit: number): void {
  const c = centre(f, exit);
  const k = Math.min(1, Math.max(0.8, f.ch / 21));
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#3a1020";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5.4, -8.6);
  ctx.lineTo(7.4, -8);
  ctx.lineTo(4, -3.2);
  ctx.lineTo(7.4, 1.6);
  ctx.lineTo(-5.4, 1.4);
  ctx.closePath();
  ctx.fillStyle = "#ff4763";
  ctx.stroke();
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-7.6, -9.6, 3, 19, 1.4);
  ctx.fillStyle = "#fffdf3";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

/** A key, its bow up and to the left; `size` is its whole length. */
function keyAt(ctx: Ctx, at: P, size: number, colour: string, edge: string, glow: string | null): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.72);
    g.addColorStop(0, glow);
    g.addColorStop(1, "rgba(255,226,40,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-size, -size, size * 2, size * 2);
  }
  ctx.rotate(Math.PI / 4);
  ctx.scale(size, size);
  const shape = new Path2D();
  shape.arc(-0.27, 0, 0.225, 0, Math.PI * 2);
  shape.moveTo(-0.06, -0.068);
  shape.lineTo(0.44, -0.068);
  shape.arcTo(0.5, -0.068, 0.5, 0, 0.06);
  shape.lineTo(0.5, 0.15);
  shape.arcTo(0.5, 0.21, 0.44, 0.21, 0.055);
  shape.arcTo(0.38, 0.21, 0.38, 0.15, 0.055);
  shape.lineTo(0.36, 0.09);
  shape.lineTo(0.31, 0.09);
  shape.arcTo(0.31, 0.18, 0.25, 0.18, 0.05);
  shape.arcTo(0.19, 0.18, 0.19, 0.1, 0.05);
  shape.lineTo(0.18, 0.068);
  shape.lineTo(-0.06, 0.068);
  shape.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = edge;
  ctx.lineWidth = 0.1;
  if (glow) {
    ctx.shadowColor = "rgba(40,20,4,0.6)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
  }
  ctx.stroke(shape);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = colour;
  ctx.fill(shape);
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.arc(-0.27, 0, 0.112, 0, Math.PI * 2);
  ctx.fill();
  if (glow) {
    ctx.strokeStyle = "rgba(255,255,236,0.85)";
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.arc(-0.27, 0, 0.17, Math.PI * 0.75, Math.PI * 1.45);
    ctx.stroke();
  }
  ctx.restore();
}

function keysRow(ctx: Ctx, f: GardenFit, taken: number, all: number): void {
  if (f.keysY === null) return;
  for (let i = 0; i < all; i++) {
    const at = { x: f.w / 2 + (i - (all - 1) / 2) * 38, y: f.keysY };
    const got = i < taken;
    disc(ctx, at, 13, got ? "#231a0c" : "#0b1a17");
    ctx.strokeStyle = got ? "#f3c04a" : "#5f8c7e";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(at.x, at.y, 13, 0, Math.PI * 2);
    ctx.stroke();
    keyAt(ctx, at, 19, got ? "#ffe52e" : "#6b4f4c", got ? "#4a3608" : "#201b1c", null);
  }
}

function marble(ctx: Ctx, at: P, r: number, halo: string, wide = 2.3): void {
  const g = ctx.createRadialGradient(at.x, at.y, r * 0.6, at.x, at.y, r * wide);
  g.addColorStop(0, halo);
  g.addColorStop(0.55, halo.replace(/[\d.]+\)$/, (a) => `${parseFloat(a) * 0.62})`));
  g.addColorStop(1, halo.replace(/[\d.]+\)$/, "0)"));
  ctx.fillStyle = g;
  ctx.fillRect(at.x - r * wide, at.y - r * wide, r * wide * 2, r * wide * 2);
  // A short contact shadow separates the marble from the cyan path, even on the tightest grid.
  disc(ctx, { x: at.x + r * 0.16, y: at.y + r * 0.29 }, r + 1, "rgba(0,0,0,0.52)");
  disc(ctx, at, r + 0.9, "#06315a");
  disc(ctx, at, r, "#f2fbff");
  const b = ctx.createRadialGradient(at.x - r * 0.4, at.y - r * 0.42, r * 0.05, at.x - r * 0.24, at.y - r * 0.26, r * 1.24);
  b.addColorStop(0, "#c9f6ff");
  b.addColorStop(0.24, "#4fd2fb");
  b.addColorStop(0.52, "#1690ec");
  b.addColorStop(0.8, "#0a55c4");
  // Sand and the turquoise wake reflect back into the underside of the glass.
  b.addColorStop(0.9, "#073a97");
  b.addColorStop(1, "#51c9ea");
  ctx.fillStyle = b;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r * 0.88, 0, Math.PI * 2);
  ctx.fill();
  disc(ctx, { x: at.x - r * 0.32, y: at.y - r * 0.38 }, r * 0.24, "rgba(255,255,255,0.92)");
}

/** What the garden shows now. */
export interface GardenNow {
  /** The trail as walked, folded; the marble is at its end. */
  path: readonly number[];
  /** Where the marble was before its last step, and how far (0 … 1) it has rolled on. */
  from?: number | null;
  rolled?: number;
  /** A small sideways knock, px (a hedge or a shut gate). */
  knock?: number;
  clockMs: number;
  taken: readonly number[];
  exitShown: boolean;
  /** The reveal: the route to compare with, drawn under the trail. */
  ghost?: readonly number[] | undefined;
  end?: { win: boolean; s: number } | null;
}

export const MAZE_FINISH_MS = { win: 3_700, loss: 3_500 } as const;

const FRONT_FROM = 0.3;
const FRONT_FOR = 1.45;

export function drawGarden(ctx: Ctx, ground: CanvasImageSource, m: GardenMaze, f: GardenFit, now: GardenNow): void {
  const s = now.end?.s ?? 0;
  const lost = !!now.end && !now.end.win;
  const won = !!now.end && now.end.win;
  ctx.drawImage(ground, 0, 0, f.w, f.h);
  const head = now.path[now.path.length - 1] ?? 0;
  const at = centre(f, head);
  const pts = now.path.map((c) => centre(f, c));
  const rolled = now.rolled ?? 1;
  if (now.from !== null && now.from !== undefined && rolled < 1) {
    const back = centre(f, now.from);
    // The head already occupies its new cell. Seat the marble along the final
    // two pixels of travel, leaving room for the existing knock displacement.
    const distance = Math.hypot(back.x - at.x, back.y - at.y);
    const travel = Math.min(distance, 2 - Math.abs(now.knock ?? 0)) * (1 - rolled) ** 2;
    if (distance > 0) {
      at.x += ((back.x - at.x) / distance) * travel;
      at.y += ((back.y - at.y) / distance) * travel;
    }
    if (now.path[now.path.length - 2] === now.from) pts.pop();
    pts.push(at);
  }
  at.x += now.knock ?? 0;
  const wide = trailWidth(f);
  const r = marbleRadius(f) * (now.end ? 1 + 0.28 * step(s, 0, 0.5) : 1);
  const front = won ? step(s, FRONT_FROM, FRONT_FOR) : 0;

  if (now.exitShown && !won) flag(ctx, f, m.exit);
  if (now.ghost && now.ghost.length > 1) {
    const g = now.ghost.map((c) => centre(f, c));
    ctx.save();
    ctx.setLineDash([f.cw * 0.4, f.cw * 0.28]);
    trail(ctx, g, wide, [["#5b3a00", 0.62], ["#ffcf33", 0.5]]);
    ctx.restore();
  }
  if (!lost) trail(ctx, pts, wide, TRAIL);
  const lit = won ? cut(pts, front) : [];
  for (const gate of m.gates) gateAt(ctx, m, f, gate, now.clockMs, won ? 2 * step(s, 0.15 + (0.9 * now.path.indexOf(gate.cell)) / Math.max(1, pts.length), 0.95) : 0);
  if (won) goldRoute(ctx, m, f, now.path, pts, lit, front, s);
  for (const cell of m.keys) {
    if (now.taken.includes(cell)) continue;
    const size = Math.min(44, Math.max(32, f.cw * 2.5));
    const c = centre(f, cell);
    const inside = (v: number, from: number, long: number) => Math.max(from + size * 0.36, Math.min(from + long - size * 0.36, v));
    keyAt(ctx, { x: inside(c.x, f.x, f.cw * f.cols), y: inside(c.y, f.y, f.ch * f.rows) }, size, "#ffe92f", "#33121a", "rgba(255,226,40,0.66)");
  }
  keysRow(ctx, f, now.taken.length, m.keys.length);
  if (lost) dusk(ctx, m, f, pts, at, r, wide, s, now.exitShown);
  else if (!won) marble(ctx, at, r, "rgba(22,234,255,0.62)");
  else {
    warm(ctx, at, 74, 0.75 * step(s, 0.2, 0.9));
    flagUp(ctx, f, at, s);
    if (s > 1.7) rays(ctx, at, r * 1.1, r * 3.6, 14, pulse(s, 1.75, 1));
    marble(ctx, at, r, "rgba(255,246,190,0.8)");
  }
}

const pulse = (s: number, from: number, over: number) => {
  const t = clamp((s - from) / over);
  return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * Math.sqrt(t));
};

/** The first `share` of a line, by length. */
function cut(pts: readonly P[], share: number): P[] {
  if (share <= 0 || pts.length < 2) return [];
  if (share >= 1) return [...pts];
  const legs = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  let left = legs.reduce((a, b) => a + b, 0) * share;
  const out = [pts[0]!];
  for (let i = 0; i < legs.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    if (legs[i]! > left) {
      const t = left / legs[i]!;
      out.push({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });
      break;
    }
    out.push(b);
    left -= legs[i]!;
  }
  return out;
}

const corners = (pts: readonly P[]) => pts.filter((p, i) => i === 0 || i === pts.length - 1 || (pts[i - 1]!.x === p.x) !== (pts[i + 1]!.x === p.x));

function star(ctx: Ctx, at: P, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.2 : r;
    ctx.lineTo(at.x + d * Math.cos(a), at.y + d * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
}

/** The gold's strokes, widest first: a glow that dies away evenly, then the line from amber to white. */
const GOLD = [
  ...Array.from({ length: 9 }, (_, i) => ["rgba(255,190,10,0.1)", 2.5 - i * 0.17] as const),
  ["#f7ab00", 1.02],
  ["#ffba0c", 0.88],
  ["#ffcf2c", 0.72],
  ["#ffe05a", 0.58],
  ["#fff08e", 0.44],
  ["#fffce0", 0.24],
] as const;

/** Gold runs the route from the entrance; blossom opens on the hedges beside it as it passes. */
function goldRoute(ctx: Ctx, m: GardenMaze, f: GardenFit, path: readonly number[], pts: readonly P[], lit: readonly P[], front: number, s: number): void {
  if (lit.length < 2) return;
  const wide = trailWidth(f);
  const swell = pulse(s, 1.5, 1.5);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  polyline(ctx, lit);
  for (const [colour, w] of GOLD) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide * (w > 1 ? w * (1 + 0.42 * swell) : w);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#fffef0";
  const turns = corners(lit);
  turns.forEach((p, i) => {
    disc(ctx, p, wide * 0.36, "#fff6ae");
    if (i % 5 === 0) star(ctx, p, wide * (0.62 + 0.3 * swell));
  });
  // Blossom: on a hedge beside every few cells of the route, the same places every time.
  const every = Math.max(3, Math.round(pts.length / 17));
  const wideOf = Math.min(8.4, 3 + f.cw * 0.16);
  for (let i = 1, n = 0; i < path.length - 2; i += every) {
    const reach = i / path.length;
    if (front < reach) break;
    const cell = path[i]!;
    const mask = m.cells[cell] ?? 0;
    const col = cell % f.cols;
    const row = Math.floor(cell / f.cols);
    // The garden's outer hedge stays clear, so no blossom is cut by the screen's edge.
    const outer = (row === 0 ? MAZE_N : 0) | (row === f.rows - 1 ? MAZE_S : 0) | (col === 0 ? MAZE_W : 0) | (col === f.cols - 1 ? MAZE_E : 0);
    const sides = [MAZE_N, MAZE_S, MAZE_W, MAZE_E].filter((side) => !((mask | outer) & side));
    const side = sides[(cell * 7 + i) % Math.max(1, sides.length)];
    if (side === undefined) continue;
    const c = centre(f, cell);
    const at = { x: c.x + (side === MAZE_W ? -f.cw / 2 : side === MAZE_E ? f.cw / 2 : 0), y: c.y + (side === MAZE_N ? -f.ch / 2 : side === MAZE_S ? f.ch / 2 : 0) };
    const born = FRONT_FROM + FRONT_FOR * reach;
    const grow = step(s, born, 0.35);
    // Each leans its own way, a little off the hedge's middle.
    at.x += (((cell * 13) % 7) - 3) * 0.6;
    at.y += (((cell * 5) % 7) - 3) * 0.6;
    blossom(ctx, at, wideOf * grow * (1 + 0.86 * swell + 0.32 * Math.sin(Math.PI * grow)), n % 3 === 0 ? PINK : BUTTER, (cell % 7) * 0.33 + 0.25 * swell);
    n++;
  }
}

const PINK = ["#d94a70", "#ff7898", "#fff3b4"] as const;
const BUTTER = ["#d8b04a", "#ffe07c", "#fff7cc"] as const;

export function blossom(ctx: Ctx, at: P, r: number, [edge, petal, eye]: readonly [string, string, string], turn: number): void {
  if (r < 0.4) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn);
  disc(ctx, { x: 0, y: 0 }, r * 0.34, petal);
  for (const [colour, grow] of [[edge, 1.07], [petal, 1]] as const) {
    ctx.fillStyle = colour;
    // A soft shadow under the whole flower, with the first pass.
    ctx.shadowColor = colour === edge ? "rgba(60,34,8,0.6)" : "transparent";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1.5;
    for (let i = 0; i < 5; i++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.6, r * 0.33 * grow, r * 0.46 * grow, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  disc(ctx, at, r * 0.29, "#b0602e");
  disc(ctx, { x: at.x + r * 0.03, y: at.y - r * 0.03 }, r * 0.22, eye);
}

function warm(ctx: Ctx, at: P, r: number, alpha: number): void {
  if (alpha <= 0) return;
  const g = ctx.createRadialGradient(at.x, at.y, 4, at.x, at.y, r);
  g.addColorStop(0, `rgba(255,238,170,${alpha})`);
  g.addColorStop(0.45, `rgba(255,224,140,${alpha * 0.5})`);
  g.addColorStop(1, "rgba(255,220,130,0)");
  ctx.fillStyle = g;
  ctx.fillRect(at.x - r, at.y - r, r * 2, r * 2);
}

function rays(ctx: Ctx, at: P, from: number, to: number, count: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#fff6bf";
  ctx.lineWidth = 1.5;
  ctx.lineCap = "butt";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.1;
    const long = to * [1, 0.7, 0.88, 0.62, 0.8][i % 5]!;
    ctx.beginPath();
    ctx.moveTo(at.x + from * Math.cos(a), at.y + from * Math.sin(a));
    ctx.lineTo(at.x + long * Math.cos(a), at.y + long * Math.sin(a));
    ctx.stroke();
  }
  ctx.restore();
}

/** The flag springs up out of the exit and unfurls, swells once, and stands flying. */
function flagUp(ctx: Ctx, f: GardenFit, foot: P, s: number): void {
  const left = foot.x > f.w / 2 ? -1 : 1;
  const down = foot.y > f.h / 2 ? -1 : 1;
  const rise = step(s, 0.55, 0.35) * 0.32 + step(s, 1.6, 0.35) * 0.68;
  if (rise <= 0) return;
  const big = 1 + 0.45 * pulse(s, 1.75, 1.7);
  const pole = 106 * rise * (1 + 0.16 * pulse(s, 1.75, 1.7)) * down;
  const top = { x: foot.x + 6 * -left, y: foot.y + pole };
  top.x = Math.max(4, Math.min(f.w - 4, top.x));
  const open = 0.42 * step(s, 0.7, 0.3) + 0.58 * step(s, 1.7, 0.4);
  const burst = pulse(s, 1.72, 1.6);
  if (burst > 0) {
    warm(ctx, { x: top.x, y: top.y + 22 }, 78, burst * 0.85);
    rays(ctx, { x: top.x, y: top.y + 24 }, 14, 66, 52, burst * 0.8);
  }
  ctx.strokeStyle = "#8a5510";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  polyline(ctx, [{ x: top.x, y: foot.y }, top]);
  ctx.stroke();
  ctx.strokeStyle = "#ffdf82";
  ctx.lineWidth = 1.7;
  ctx.stroke();
  const w = 61 * open * big;
  const h = 37 * Math.min(1, open * 1.35) * big;
  const wave = 0.75 + 0.25 * Math.sin(Math.min(s, 3.7) * 5.2 + 1.2);
  const y0 = top.y + 3;
  ctx.save();
  ctx.translate(top.x, y0);
  ctx.scale(left, 1);
  ctx.beginPath();
  // One wave along the cloth, the same on its top and bottom edges; a swallowtail end.
  const lift = h * 0.3 * wave;
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(w * 0.26, 0, w * 0.4, -lift, w * 0.58, -lift);
  ctx.bezierCurveTo(w * 0.76, -lift, w * 0.86, lift * 0.1, w, lift * 0.08);
  ctx.lineTo(w * 0.78, h * 0.4);
  ctx.lineTo(w, h + lift * 0.08);
  ctx.bezierCurveTo(w * 0.86, h + lift * 0.1, w * 0.76, h - lift, w * 0.58, h - lift);
  ctx.bezierCurveTo(w * 0.4, h - lift, w * 0.26, h, 0, h);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "#b01040");
  g.addColorStop(0.2, "#f4315c");
  g.addColorStop(0.42, "#ff7a62");
  g.addColorStop(0.66, "#d3163c");
  g.addColorStop(0.84, "#9e0f34");
  g.addColorStop(1, "#c81a40");
  ctx.fillStyle = g;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#94480f";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fill();
  ctx.strokeStyle = "#ffdf86";
  ctx.lineWidth = 1.9;
  ctx.stroke();
  ctx.restore();
  if (s > 1.8) {
    warm(ctx, top, 20, 0.7);
    ctx.fillStyle = "#fffef0";
    star(ctx, top, 10);
  }
}

/** Time ran out: dusk falls, the path walked stays lit and the flag glows a little way off. */
function dusk(ctx: Ctx, m: GardenMaze, f: GardenFit, pts: readonly P[], at: P, r: number, wide: number, s: number, exitShown: boolean): void {
  const flagAt = centre(f, m.exit);
  const close = exitShown && Math.hypot(at.x - flagAt.x, at.y - flagAt.y) <= 1.5 * f.cw;
  const fall = step(s, 0, close ? 2.3 : 1.35);
  const deep = pulse(s, 1, 2.2);
  const shade = (day: number, night: number, low: number) => Math.round(mix(mix(day, night, fall), low, deep * 0.55));
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = `rgb(${shade(255, 121, 80)},${shade(255, 126, 96)},${shade(255, 137, 126)})`;
  ctx.fillRect(0, 0, f.w, f.h);
  // The shadows and the hedges take the night's blue.
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = `rgb(0,${Math.round(5 * fall)},${Math.round(25 * fall)})`;
  ctx.fillRect(0, 0, f.w, f.h);
  ctx.restore();
  if (exitShown) {
    const c = centre(f, m.exit);
    warm(ctx, c, 78, 0.78 * step(s, 0.35, 1));
  }
  const slim = mix(1, 0.8, fall);
  trail(ctx, pts, wide * slim, [["#0a2140", 1.06], ["#2fb4e2", 0.66], ["#8fe6fd", 0.52], ["#f4fdff", 0.3]]);
  if (fall > 0.3) {
    ctx.save();
    ctx.globalAlpha = (fall - 0.3) / 0.7;
    corners(pts).forEach((p, i) => {
      if (i % 3) return;
      marbleGlow(ctx, p, wide * 1.4, 0.5);
      disc(ctx, p, wide * 0.38, "#7fe0fb");
      disc(ctx, p, wide * 0.22, "#f4fdff");
    });
    ctx.restore();
  }
  marbleGlow(ctx, at, r * (4.4 + 2.6 * deep), 0.62 * fall);
  const ring = (radius: number, alpha: number) => {
    if (alpha <= 0) return;
    ctx.strokeStyle = `rgba(166,234,255,${alpha})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(at.x, at.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  };
  ring(r + 6, 0.8 * step(s, 0.3, 0.5));
  ring(r + 6 + 6 * step(s, 1, 0.6), 0.7 * pulse(s, 1, 1.6));
  ring(r + 6 + 12 * step(s, 1.1, 0.7), 0.6 * pulse(s, 1.1, 1.6));
  marble(ctx, at, r, "rgba(110,214,255,0.7)");
}

function marbleGlow(ctx: Ctx, at: P, r: number, alpha: number): void {
  if (alpha <= 0) return;
  const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
  g.addColorStop(0, `rgba(130,222,255,${alpha})`);
  g.addColorStop(1, "rgba(130,222,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(at.x - r, at.y - r, r * 2, r * 2);
}

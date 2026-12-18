/**
 * Meteor (`snake`): star loops. Today's frames are main's renderer on real runs (snakeRev 17). The new frames are the
 * same renderer on real states with the comet's body cells, the star and the rocks moved, plus the new pieces drawn here
 * in the game's own look: the clusters (small cyan stars in a dashed ring), the ghost arc, the bridge, the loop's flash
 * and the stars flying in, and a LOOPS chip in the Retro HUD's row.
 */
import { snakeArtGame } from "@/lib/arcade/snake.renderer";
import { chips } from "@/lib/arcade/retroRound.renderer";
import { clone, ease, phone, type FrameId, type Phone } from "../kit";

/* ---------------------------------------------------------------- geometry (main's portrait board, snakeRev 17) */

const W = 468;
const COLS = 19;
const ROWS = 34;
const M = 6;
const TOP = 44;
const CS = 24;
const PIXEL = '"Press Start 2P"';
const CYAN = "#59F8FF";
const ICE = "#DAFFFF";
const GOLD = "#FFD84A";
const COMET = "#FFB800";
const RED = "#FF586A";

type S = Record<string, any>;
type Run = { rev: number; states: Record<string, S>; scores: Record<string, number>; lastTick: number; runTicks: number; score: number };
type Data = Record<"near" | "perfect" | "average" | "easy" | "hard" | "expert", Run>;

const cell = (c: number, r: number) => r * COLS + c;
const colOf = (x: number) => x % COLS;
const rowOf = (x: number) => Math.trunc(x / COLS);

function geo(p: Phone) {
  const scale = p.size.width / W;
  const H = p.size.height / scale;
  const dy = (H - 52) / ROWS;
  const pt = (c: number, r: number) => ({ x: M + (c + 0.5) * CS, y: TOP + (r + 0.5) * dy });
  return { scale, H, dy, pt };
}
type Geo = ReturnType<typeof geo>;

/** Draws in the world's own units (the renderer's 468-wide portrait). */
function world(p: Phone, fn: (g: Geo) => void): void {
  const g = geo(p);
  p.ctx.save();
  p.ctx.scale(g.scale, g.scale);
  fn(g);
  p.ctx.restore();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ticks = (run: Run) => Object.keys(run.states).map(Number).sort((a, b) => a - b);
const at = (run: Run, tick: number) => {
  const all = ticks(run);
  const t = all.reduce((best, x) => (Math.abs(x - tick) < Math.abs(best - tick) ? x : best), all[0]!);
  return { s: run.states[t]!, score: run.scores[t] ?? 0, tick: t };
};

/* ---------------------------------------------------------------- the new pieces */

interface Cluster {
  /** Star squares. */
  stars: [number, number][];
  /** The ring's centre (in squares, may be fractional) and radius (in squares). */
  cx: number;
  cy: number;
  rad: number;
  /** Stars already taken (drawn flying or gone). */
  taken?: boolean;
  /** Expert's fuse: share of the 8 s left (1 → 0). */
  fuse?: number;
  /** Hard's rock inside the ring. */
  rock?: [number, number];
  wide?: boolean;
}

function star5(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke: string, glowCol: string): void {
  ctx.save();
  ctx.shadowColor = glowCol;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? 0.49 : 1;
    ctx.lineTo(x + r * d * Math.cos(a), y + r * d * Math.sin(a));
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function pixelText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, colour: string, align: CanvasTextAlign = "center"): void {
  ctx.save();
  ctx.font = `${px}px ${PIXEL}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(4,7,23,0.95)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A cluster: the dashed ring zone, its stars (smaller than the queue's star) and the star count. */
function drawCluster(ctx: CanvasRenderingContext2D, g: Geo, k: Cluster, t = 0): void {
  const c = g.pt(k.cx, k.cy);
  const rx = k.rad * CS;
  const ry = k.rad * g.dy;
  ctx.save();
  ctx.fillStyle = "rgba(89,248,255,0.07)";
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = k.fuse !== undefined ? "rgba(124,244,255,0.35)" : "rgba(124,244,255,0.85)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 6]);
  ctx.lineDashOffset = -t * 18;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (k.fuse !== undefined) {
    // Expert's fuse: the ring burns down clockwise from the top (what's left is bright, red in the last quarter).
    ctx.setLineDash([]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = k.fuse < 0.25 ? RED : "#7CF4FF";
    ctx.shadowColor = ctx.strokeStyle;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k.fuse);
    ctx.stroke();
  }
  ctx.restore();
  if (k.wide) {
    // Easy: the ring's own route, a dotted square path one square outside the stars.
    ctx.save();
    ctx.fillStyle = "rgba(124,244,255,0.7)";
    const cs = k.stars.map((s) => s[0]);
    const rs = k.stars.map((s) => s[1]);
    const c0 = Math.min(...cs) - 1;
    const c1 = Math.max(...cs) + 1;
    const r0 = Math.min(...rs) - 1;
    const r1 = Math.max(...rs) + 1;
    for (const [cc, r] of ringCells(c0 + 1, c1 - 1, r0 + 1, r1 - 1)) {
      const p = g.pt(cc, r);
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.restore();
  }
  if (k.rock) {
    // Hard: a rock inside the ring (drawn by the renderer from the state; here only its warning halo).
    const p = g.pt(k.rock[0], k.rock[1]);
    ctx.save();
    ctx.strokeStyle = "rgba(255,88,106,0.75)";
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(p.x - CS / 2 - 1, p.y - g.dy / 2 - 1, CS + 2, g.dy + 2);
    ctx.restore();
  }
  if (!k.taken) for (const [sc, sr] of k.stars) {
    const p = g.pt(sc, sr);
    const tw = 0.85 + 0.15 * Math.sin(t * 4 + sc * 1.7 + sr);
    star5(ctx, p.x, p.y, 7.5 * tw + 1, ICE, CYAN, CYAN);
  }
  const lab = g.pt(k.cx, k.cy - k.rad - 1.1);
  pixelText(ctx, `×${k.stars.length}`, lab.x, lab.y, 13, "#7CF4FF");
}

/** The ring of squares round an interior rectangle (columns c0–c1, rows r0–r1), clockwise from its top-left corner. */
function ringCells(c0: number, c1: number, r0: number, r1: number): [number, number][] {
  const out: [number, number][] = [];
  for (let c = c0 - 1; c <= c1 + 1; c++) out.push([c, r0 - 1]);
  for (let r = r0; r <= r1 + 1; r++) out.push([c1 + 1, r]);
  for (let c = c1; c >= c0 - 1; c--) out.push([c, r1 + 1]);
  for (let r = r1; r >= r0; r--) out.push([c0 - 1, r]);
  return out;
}

/** A route: the approach along the ring's top row from the left, then the ring clockwise. */
function loopRoute(c0: number, c1: number, r0: number, r1: number, approach: number): [number, number][] {
  const out: [number, number][] = [];
  for (let k = approach; k >= 1; k--) out.push([c0 - 1 - k, r0 - 1]);
  return out.concat(ringCells(c0, c1, r0, r1));
}

const DIRS: Record<string, number> = { "0,-1": 0, "1,0": 1, "0,1": 2, "-1,0": 3 };

/** The state with the comet on the route up to step `i` (head first, `len` squares long). */
function onRoute(base: S, route: [number, number][], i: number, len: number): S {
  const s = clone(base);
  const body: number[] = [];
  for (let k = i; k >= 0 && body.length < len; k--) body.push(cell(route[k]![0], route[k]![1]));
  s.body = body;
  const a = route[Math.max(0, i - 1)]!;
  const b = route[i]!;
  s.dir = DIRS[`${b[0] - a[0]},${b[1] - a[1]}`] ?? 1;
  s.nextDir = s.dir;
  return s;
}

/** Keeps a state's own pieces off the squares the scene needs (the star, the gold star, rocks and their warnings). */
function clearSquares(s: S, keep: Set<number>, starAt: number): void {
  if (keep.has(s.pellet)) s.pellet = starAt;
  s.gold = -1;
  s.rocks = (s.rocks ?? []).filter((x: number) => !keep.has(x) && !keep.has(x + 1) && !keep.has(x + COLS) && !keep.has(x + COLS + 1));
  s.rockWarn = -1;
  s.showerWarn = [];
}

/** The enclosed squares of a closed loop: flood from the board's edge over every square not on the loop or the bridge. */
function enclosed(wall: Set<number>): number[] {
  const seen = new Uint8Array(COLS * ROWS);
  const q: number[] = [];
  for (let c = 0; c < COLS; c++) for (const r of [0, ROWS - 1]) q.push(cell(c, r));
  for (let r = 0; r < ROWS; r++) for (const c of [0, COLS - 1]) q.push(cell(c, r));
  for (const x of q) if (!wall.has(x)) seen[x] = 1;
  const open = q.filter((x) => !wall.has(x));
  while (open.length) {
    const x = open.pop()!;
    const c = colOf(x);
    const r = rowOf(x);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const n = cell(nc, nr);
      if (seen[n] || wall.has(n)) continue;
      seen[n] = 1;
      open.push(n);
    }
  }
  const out: number[] = [];
  for (let x = 0; x < COLS * ROWS; x++) if (!seen[x] && !wall.has(x)) out.push(x);
  return out;
}

/** The loop's flash: the enclosed squares filled in the comet's gold, brightest at the start, with a bright rim. */
function drawFill(ctx: CanvasRenderingContext2D, g: Geo, squares: number[], k: number): void {
  if (k <= 0) return;
  const set = new Set(squares);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const x of squares) {
    const p = g.pt(colOf(x), rowOf(x));
    ctx.fillStyle = `rgba(255,184,0,${0.34 * k})`;
    ctx.fillRect(p.x - CS / 2, p.y - g.dy / 2, CS, g.dy);
  }
  ctx.fillStyle = `rgba(255,241,113,${0.9 * k})`;
  for (const x of squares) {
    const p = g.pt(colOf(x), rowOf(x));
    const c = colOf(x);
    const r = rowOf(x);
    if (!set.has(cell(c, r - 1))) ctx.fillRect(p.x - CS / 2, p.y - g.dy / 2, CS, 2);
    if (!set.has(cell(c, r + 1))) ctx.fillRect(p.x - CS / 2, p.y + g.dy / 2 - 2, CS, 2);
    if (!set.has(cell(c - 1, r))) ctx.fillRect(p.x - CS / 2, p.y - g.dy / 2, 2, g.dy);
    if (!set.has(cell(c + 1, r))) ctx.fillRect(p.x + CS / 2 - 2, p.y - g.dy / 2, 2, g.dy);
  }
  ctx.restore();
}

/** The bridge: the one-square gap the loop closes across, a bright gold link with a spark. */
function drawBridge(ctx: CanvasRenderingContext2D, g: Geo, a: [number, number], b: [number, number], k: number): void {
  const p = g.pt(a[0], a[1]);
  const q = g.pt(b[0], b[1]);
  ctx.save();
  ctx.globalAlpha = k;
  ctx.shadowColor = COMET;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = "#FFF171";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(q.x, q.y);
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + k;
    const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    ctx.fillRect(m.x + Math.cos(ang) * 14 * k - 1.5, m.y + Math.sin(ang) * 14 * k - 1.5, 3, 3);
  }
  ctx.restore();
}

/** The ghost arc: where the loop would close, dashed along the squares still to go. */
function drawGhost(ctx: CanvasRenderingContext2D, g: Geo, path: [number, number][], alpha: number): void {
  if (path.length < 2 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#FFD45A";
  ctx.lineWidth = 3;
  ctx.setLineDash([4, 6]);
  ctx.lineJoin = "round";
  ctx.beginPath();
  path.forEach(([c, r], i) => {
    const p = g.pt(c, r);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.stroke();
  const end = g.pt(path.at(-1)![0], path.at(-1)![1]);
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(end.x, end.y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Stars flying from their squares into the comet's head (k 0 → 1), each with a short trail. */
function drawFly(ctx: CanvasRenderingContext2D, g: Geo, stars: [number, number][], head: [number, number], k: number): void {
  if (k <= 0 || k >= 1) return;
  const h = g.pt(head[0], head[1]);
  stars.forEach(([c, r], i) => {
    const s = g.pt(c, r);
    const kk = ease.inOut(Math.min(1, Math.max(0, k * 1.25 - i * 0.06)));
    const x = s.x + (h.x - s.x) * kk;
    const y = s.y + (h.y - s.y) * kk;
    ctx.save();
    ctx.strokeStyle = "rgba(124,244,255,0.6)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x + (h.x - s.x) * Math.max(0, kk - 0.25), s.y + (h.y - s.y) * Math.max(0, kk - 0.25));
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
    star5(ctx, x, y, 7.5 * (1 - 0.4 * kk), ICE, CYAN, "#FFFFFF");
  });
}

function arrowUp(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  ctx.save();
  ctx.strokeStyle = "#FFF171";
  ctx.fillStyle = "#FFF171";
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2 + 6);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 5, y2 + 8);
  ctx.lineTo(x2 + 5, y2 + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The trimmed HUD (Joe's add-on, 18 Dec 2026): the renderer's row (STARS, GOLD, COMBO) painted over and redrawn in the
 * Retro HUD's own chip style with what the new split counts: stars, loops (clusters looped), clean sectors.
 */
/** The new split (snakeRev 18, Normal's lines): stars 75 at 36, clusters 65 at 4, extra stars 35 at 10, clean sectors 5 each to 25. */
function newScore(stars: number, loops: number, extras: number, clean: number, loopsFull = 4): number {
  return (
    Math.floor((75 * Math.min(stars, 36)) / 36) +
    Math.floor((65 * Math.min(loops, loopsFull)) / loopsFull) +
    Math.floor((35 * Math.min(extras, 10)) / 10) +
    5 * Math.min(clean, 5)
  );
}

function hud(ctx: CanvasRenderingContext2D, stars: number, done: number, of: number, clean: number, flash = 0): void {
  ctx.save();
  ctx.fillStyle = "rgb(12,8,33)";
  ctx.fillRect(0, 0, W, 37);
  ctx.restore();
  chips(ctx, W, [["STARS", stars, "#68F6FF"], ["LOOPS", `${done}/${of}`, flash > 0 ? "#FFF171" : GOLD]], [["CLEAN", `${clean}/6`, "#DAE3F7"]]);
}

/**
 * The trimmed set on the new stamp: no speed lanes, no expiring gold star, no combo; wormholes only from Hard (kept as
 * a thing to steer through, worth no bonus).
 */
function trim(s: S, warps: boolean): S {
  delete s.laneCol;
  delete s.laneCol2;
  delete s.laneRow;
  s.gold = -1;
  s.combo = 0;
  if (!warps) s.warps = [];
  return s;
}

function levelPill(ctx: CanvasRenderingContext2D, g: Geo, lines: [string, string]): void {
  const y = g.H - 64;
  ctx.save();
  ctx.font = `13px ${PIXEL}`;
  const w = Math.max(ctx.measureText(lines[0]).width, ctx.measureText(lines[1]).width) + 28;
  ctx.fillStyle = "rgba(4,7,23,0.92)";
  ctx.strokeStyle = "rgba(161,208,255,0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(W / 2 - w / 2, y, w, 50, 9);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  pixelText(ctx, lines[0], W / 2, y + 15, 13, GOLD);
  pixelText(ctx, lines[1], W / 2, y + 35, 13, "#DAE3F7");
}

/* ---------------------------------------------------------------- the rival (race, ghost, live, Versus) */

const RIVAL = "#FF8AD8";

/** The rival's ghost comet on your board (the same seed: the same clusters): hollow beads in their colour, their head
 *  lit, a name chip with their LOOPS count. Their run is replayed from their inputs, so it is exact. */
function drawRival(ctx: CanvasRenderingContext2D, g: Geo): void {
  const path: [number, number][] = [];
  for (let r = 30; r >= 20; r--) path.push([17, r]);
  for (let c = 16; c >= 12; c--) path.push([c, 20]);
  path.reverse(); // head first: (12, 20)
  ctx.save();
  path.forEach(([c, r], i) => {
    const p = g.pt(c, r);
    ctx.globalAlpha = i === 0 ? 0.85 : 0.6 - (i / path.length) * 0.35;
    ctx.strokeStyle = RIVAL;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = RIVAL;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, i === 0 ? 10 : 8 - (i / path.length) * 3, 0, Math.PI * 2);
    ctx.stroke();
    if (i === 0) {
      ctx.fillStyle = "rgba(255,138,216,0.45)";
      ctx.fill();
    }
  });
  ctx.restore();
  const h = g.pt(12, 20);
  ctx.save();
  ctx.font = `13px ${PIXEL}`;
  const label = "MAYA  LOOPS 2/4";
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = "rgba(4,7,23,0.92)";
  ctx.strokeStyle = RIVAL;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(h.x - w + 30, h.y - 46, w, 26, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  pixelText(ctx, label, h.x - w / 2 + 30, h.y - 32, 13, RIVAL);
}

/** The clusters the rival has already looped: a pink tick badge on the ring (yours are still to take). */
function rivalMarks(ctx: CanvasRenderingContext2D, g: Geo): void {
  for (const [cx, cy, rad] of [[8.5, 14.5, 2.05], [14, 25.6, 1.7]] as const) {
    const p = g.pt(cx + rad * 0.72, cy - rad * 0.72);
    ctx.save();
    ctx.fillStyle = "rgba(4,7,23,0.95)";
    ctx.strokeStyle = RIVAL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = RIVAL;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x - 5, p.y);
    ctx.lineTo(p.x - 1, p.y + 4);
    ctx.lineTo(p.x + 6, p.y - 5);
    ctx.stroke();
    ctx.restore();
  }
  // The race strip's line for the pair (as the live strip shows it): your score against theirs, both ticking with loops.
  const y = g.H - 58;
  ctx.save();
  ctx.fillStyle = "rgba(4,7,23,0.92)";
  ctx.strokeStyle = "rgba(161,208,255,0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(24, y, W - 48, 40, 9);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  pixelText(ctx, "YOU 66 · 1/4", 40, y + 20, 13, GOLD, "left");
  pixelText(ctx, "2/4 · 100 MAYA", W - 40, y + 20, 13, RIVAL, "right");
}

/* ---------------------------------------------------------------- the scenes */

const art = snakeArtGame;

async function drawEnded(p: Phone, s: S): Promise<void> {
  // The renderer's finish plays on a clock from the first frame that sees the end: draw it through its moment.
  for (let ms = 0; ms <= 1700; ms += 100) {
    art.draw(p.ctx, s as never, p.size);
    await sleep(100);
  }
}

/** The signature scene at loop step `i` (0 at the approach's start); returns what to overlay. */
function signatureScene(base: S, _i: number) {
  // Interior 4 × 4 at columns 7–10, rows 13–16: five stars; the ring is the 6 × 6 square round it.
  const c0 = 7;
  const c1 = 10;
  const r0 = 13;
  const r1 = 16;
  const stars: [number, number][] = [[7, 13], [10, 13], [8, 15], [10, 16], [7, 16]];
  const route = loopRoute(c0, c1, r0, r1, APPROACH);
  // The loop closes when the head reaches the ring's second-last square: one square short of the body's first ring
  // square (the bridge square is the ring's last, (6, 13)).
  const closeAt = route.length - 2;
  const keep = new Set<number>(route.map(([c, r]) => cell(c, r)));
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) keep.add(cell(c, r));
  const b = clone(base);
  clearSquares(b, keep, cell(15, 27));
  return { b, route, closeAt, stars, cluster: { stars, cx: 8.5, cy: 14.5, rad: 2.05 } as Cluster, bridge: [route[route.length - 1]!, route[APPROACH]!] as [[number, number], [number, number]] };
}

const APPROACH = 6;
const LEN = 24;

function loopWall(route: [number, number][], upto: number, bridge: [number, number]): Set<number> {
  const wall = new Set<number>();
  for (let k = Math.max(0, upto - LEN + 1); k <= upto; k++) wall.add(cell(route[k]![0], route[k]![1]));
  wall.add(cell(bridge[0], bridge[1]));
  return wall;
}

export async function draw(frame: FrameId, k: { t: number; data: unknown }): Promise<unknown> {
  const d = k.data as Data;
  const near = d.near;
  const ocFree = (run: Run, want: number) => {
    const oc = run.states[String(ticks(run)[0])]!.oc as { from: number; to: number } | undefined;
    return oc && want >= oc.from - 60 && want <= oc.to + 60 ? oc.from - 120 : want;
  };

  if (frame === "today-play") {
    const { s, score, tick } = at(near, ocFree(near, 1500));
    const p = phone({ game: "snake", score, time: 1 - tick / near.runTicks });
    art.draw(p.ctx, s as never, p.size);
    return { tick, score };
  }
  if (frame === "today-moment") {
    // A star picked off on its own: the near-perfect player's head one square from the queue's star.
    let best = { t: 0, dist: 99 };
    for (const t of ticks(near)) {
      const s = near.states[t]!;
      const oc = s.oc as { from: number; to: number };
      if (t > oc.from - 60 && t < oc.to + 60) continue;
      if (t < 300) continue;
      const h = s.body[0];
      const dist = Math.abs(colOf(h) - colOf(s.pellet)) + Math.abs(rowOf(h) - rowOf(s.pellet));
      if (dist >= 1 && dist < best.dist) best = { t, dist };
    }
    const s = near.states[best.t]!;
    const p = phone({ game: "snake", score: near.scores[best.t] ?? 0, time: 1 - best.t / near.runTicks });
    art.draw(p.ctx, s as never, p.size);
    return { tick: best.t, dist: best.dist };
  }
  if (frame === "today-win") {
    const run = d.perfect;
    const s = run.states[run.lastTick]!;
    const p = phone({ game: "snake", score: run.score, time: 0 });
    await drawEnded(p, s);
    return { tick: run.lastTick, score: run.score };
  }
  if (frame === "today-loss") {
    const run = d.average;
    const s = run.states[run.lastTick]!;
    const p = phone({ game: "snake", score: run.score, time: 1 - run.lastTick / run.runTicks });
    art.draw(p.ctx, s as never, p.size);
    await sleep(260);
    art.draw(p.ctx, s as never, p.size);
    return { tick: run.lastTick, score: run.score };
  }

  if (frame === "new-signature" || frame === "clip") {
    const { s: base, score } = at(near, ocFree(near, 1500));
    const sc = signatureScene(base, 0);
    const { route, closeAt, stars, cluster, bridge } = sc;
    // The clip: 4 squares a second along the route; the loop closes on step closeAt, then the comet carries on.
    const t = frame === "clip" ? k.t : 0;
    const stepRate = 5.4;
    const tClose = (closeAt + 0.4) / stepRate;
    let i: number;
    let after: number; // seconds since the loop closed (frame: mid-flash)
    if (frame === "clip") {
      i = Math.min(route.length - 1, Math.floor(t * stepRate) + 0);
      i = Math.min(i, closeAt);
      after = t - tClose;
    } else {
      i = closeAt;
      after = 0.6;
    }
    // After the loop the comet carries on down the ring's left side and out (extend the route).
    const ext: [number, number][] = route.slice();
    for (let r = 13; r <= 30; r++) ext.push([5, r]);
    if (frame === "clip" && after > 0) i = Math.min(ext.length - 1, closeAt + Math.floor(after * stepRate) + 0);
    const closed = after >= 0;
    const looped = closed;
    const st = trim(onRoute(sc.b, ext, i, LEN), false);
    void score;
    const shown = closed && after > 1.05 ? newScore(20, 2, 8, 1) : newScore(15, 1, 4, 1);
    const p = phone({ game: "snake", score: shown, time: 1 - (base.tick + t * 30) / near.runTicks });
    art.draw(p.ctx, st as never, p.size);
    world(p, (g) => {
      const ctx = p.ctx;
      const flyK = closed ? ease.span(after, 0.15, 1.05) : 0;
      const fillK = closed ? 1 - ease.span(after, 0.5, 2.2) : 0;
      const wall = loopWall(ext, closeAt, bridge[0]);
      const inside = enclosed(wall);
      drawFill(ctx, g, inside, fillK);
      drawCluster(ctx, g, { ...cluster, taken: closed && after > 0.15 }, t);
      if (!closed) {
        // The ghost arc from the head round the rest of the ring to the closing square, once past half the ring.
        const ringDone = i - APPROACH;
        if (ringDone >= 6) drawGhost(ctx, g, ext.slice(i, closeAt + 1).concat([bridge[0]]), Math.min(0.85, (ringDone - 5) * 0.22));
      }
      if (closed) drawBridge(ctx, g, ext[closeAt]!, bridge[1], 1 - ease.span(after, 0.6, 1.6));
      drawFly(ctx, g, stars, ext[i]!, flyK);
      if (closed && after < 2.6) {
        const c = g.pt(8.5, 9.2);
        const a = 1 - ease.span(after, 2.0, 2.6);
        ctx.save();
        ctx.globalAlpha = a;
        pixelText(ctx, "LOOP!", c.x, c.y - ease.out(after) * 10, 22, "#FFF171");
        pixelText(ctx, "+5 STARS", c.x, c.y + 28 - ease.out(after) * 10, 13, "#7CF4FF");
        ctx.restore();
      }
      const got = closed && after > 1.05;
      hud(ctx, 15 + (got ? 5 : 0), got ? 2 : 1, 4, 1, got && after < 1.7 ? 1 : 0);
      if (frame === "new-signature") {
        // Stills only: a caption chip naming the generous close (the clip shows it moving).
        const h = g.pt(0, 19.2);
        pixelText(ctx, "1-SQUARE BRIDGE", h.x, h.y, 13, "#FFF171", "left");
        const b0 = g.pt(6, 13);
        arrowUp(ctx, h.x + 6, h.y - 12, b0.x, b0.y + g.dy / 2 + 2);
      }
    });
    return { tick: base.tick, closeAt, steps: ext.length };
  }

  if (frame === "new-play" || frame === "new-rival") {
    // Mid-play: the near-perfect player's real board; a cluster ahead of the comet, its loop half drawn.
    const { s: base, score, tick } = at(near, ocFree(near, 1500));
    const sc = signatureScene(base, 0);
    const i = APPROACH + 9; // the approach plus nine ring squares
    const st = trim(onRoute(sc.b, sc.route, i, LEN), false);
    const p = phone({ game: "snake", score: newScore(15, 1, 4, 1), time: 1 - tick / near.runTicks });
    art.draw(p.ctx, st as never, p.size);
    world(p, (g) => {
      if (frame === "new-rival") drawRival(p.ctx, g);
      drawCluster(p.ctx, g, sc.cluster);
      drawGhost(p.ctx, g, sc.route.slice(i, sc.closeAt + 1).concat([sc.bridge[0]]), 0.7);
      // A second cluster lower down, still to come.
      drawCluster(p.ctx, g, { stars: [[13, 25], [14, 26], [15, 25]], cx: 14, cy: 25.6, rad: 1.7 });
      if (frame === "new-rival") rivalMarks(p.ctx, g);
      hud(p.ctx, 15, 1, 4, 1);
    });
    return { tick, score };
  }

  if (frame === "new-win") {
    const run = d.perfect;
    const s = trim(clone(run.states[run.lastTick]!), false);
    const p = phone({ game: "snake", score: 200, time: 0 });
    for (let ms = 0; ms <= 1700; ms += 100) {
      art.draw(p.ctx, s as never, p.size);
      world(p, (g) => {
        // Every cluster's ring left behind as a faint gold mark where it was looped.
        for (const [c, r] of [[4, 9], [14, 13], [6, 22], [13, 28]] as const) {
          const q = g.pt(c, r);
          p.ctx.save();
          p.ctx.strokeStyle = "rgba(255,212,90,0.45)";
          p.ctx.lineWidth = 2;
          p.ctx.setLineDash([4, 5]);
          p.ctx.beginPath();
          p.ctx.ellipse(q.x, q.y, 2.1 * CS, 2.1 * g.dy, 0, 0, Math.PI * 2);
          p.ctx.stroke();
          p.ctx.restore();
          star5(p.ctx, q.x, q.y, 9, "#FFF171", COMET, COMET);
        }
        hud(p.ctx, 47, 4, 4, 6, 1);
        // The marquee's GOLD line (cut on the new stamp) painted over with the new counts, in the marquee's own band.
        const band = p.ctx.createLinearGradient(0, 490, 0, 526);
        band.addColorStop(0, "rgb(16,33,46)");
        band.addColorStop(1, "rgb(20,52,62)");
        p.ctx.fillStyle = band;
        p.ctx.fillRect(20, 490, W - 40, 37);
        pixelText(p.ctx, "LOOPS 4/4  CLEAN 6/6", W / 2, 508, 13, GOLD);
      });
      await sleep(100);
    }
    return { tick: run.lastTick };
  }

  if (frame === "new-loss") {
    // The comet tightens its loop too soon and runs into its own tail inside the ring: the run ends there.
    const { s: base, tick } = at(near, ocFree(near, 1500));
    const sc = signatureScene(base, 0);
    // A route that turns in one square early: down the ring's right side, then cuts back left along row 15 into the body.
    const route: [number, number][] = [];
    for (let c = 0; c <= 11; c++) route.push([c, 12]);
    for (let r = 13; r <= 17; r++) route.push([11, r]);
    for (let c = 10; c >= 6; c--) route.push([c, 17]);
    route.push([6, 16], [7, 16], [8, 16], [9, 16], [9, 15], [9, 14], [9, 13], [9, 12]);
    const st = trim(onRoute(sc.b, route, route.length - 1, LEN), false);
    st.dead = true;
    st.endedTick = st.tick;
    const p = phone({ game: "snake", score: newScore(15, 1, 4, 0), time: 1 - tick / near.runTicks });
    art.draw(p.ctx, st as never, p.size);
    await sleep(110);
    art.draw(p.ctx, st as never, p.size);
    world(p, (g) => {
      drawCluster(p.ctx, g, { stars: [[7, 13], [10, 13], [8, 15], [10, 15], [7, 14]], cx: 8.5, cy: 14.5, rad: 2.05 });
      const h = g.pt(9, 12);
      p.ctx.save();
      p.ctx.strokeStyle = RED;
      p.ctx.lineWidth = 3;
      p.ctx.beginPath();
      p.ctx.arc(h.x, h.y, 16, 0, Math.PI * 2);
      p.ctx.stroke();
      p.ctx.restore();
      pixelText(p.ctx, "CUT YOUR OWN TAIL", W / 2, g.pt(9, 21).y, 15, RED);
      pixelText(p.ctx, "TURNED IN A SQUARE TOO SOON", W / 2, g.pt(9, 22).y + 6, 13, "#DAE3F7");
      hud(p.ctx, 15, 1, 4, 0);
    });
    return { tick };
  }

  /* levels */
  const LV: Record<string, { run: keyof Data; want: number; pill: [string, string]; clusters: Cluster[]; of: number }> = {
    "lv-easy": {
      run: "easy",
      want: 1200,
      pill: ["EASY", "WRAP · 3 CLUSTERS · ROUTE SHOWN"],
      of: 3,
      clusters: [{ stars: [[9, 15], [11, 15], [10, 17]], cx: 10, cy: 16, rad: 2.6, wide: true }],
    },
    "lv-normal": {
      run: "near",
      want: 1500,
      pill: ["NORMAL", "4 CLUSTERS"],
      of: 4,
      clusters: [
        { stars: [[5, 9], [7, 9], [6, 10], [5, 11]], cx: 6, cy: 10, rad: 2.3 },
        { stars: [[12, 20], [14, 20], [13, 21], [14, 22]], cx: 13, cy: 21, rad: 2.3 },
      ],
    },
    "lv-hard": {
      run: "hard",
      want: 1500,
      pill: ["HARD", "WALLS · WORMHOLES · ROCK INSIDE"],
      of: 4,
      clusters: [{ stars: [[8, 14], [10, 14], [8, 16], [10, 16], [9, 13]], cx: 9, cy: 15, rad: 2.6, rock: [9, 15] }],
    },
    "lv-expert": {
      run: "expert",
      want: 1300,
      pill: ["EXPERT", "8-SECOND FUSE · 1 LIFE"],
      of: 4,
      clusters: [{ stars: [[8, 14], [10, 14], [9, 15], [8, 16], [10, 16]], cx: 9, cy: 15, rad: 2.5, fuse: 0.22, rock: [9, 16] }],
    },
  };
  const spec = LV[frame];
  if (!spec) throw new Error(`no frame ${frame}`);
  const run = d[spec.run];
  const { s: base, score, tick } = at(run, ocFree(run, spec.want));
  const s = clone(base);
  const keep = new Set<number>();
  for (const k2 of spec.clusters) {
    const r = Math.ceil(k2.rad) + 1;
    for (let c = Math.floor(k2.cx) - r; c <= Math.ceil(k2.cx) + r; c++) for (let rr = Math.floor(k2.cy) - r; rr <= Math.ceil(k2.cy) + r; rr++) keep.add(cell(c, rr));
  }
  // Keep the real comet clear of the clusters: if it crosses one, slide its body sideways out of the way.
  const hit = (s.body as number[]).some((x) => keep.has(x));
  if (hit) {
    const route: [number, number][] = [];
    for (let r = 32; r >= 33 - LEN; r--) route.push([1, r]);
    const moved = onRoute(s, route, route.length - 1, LEN);
    s.body = moved.body;
    s.dir = 0;
    s.nextDir = 0;
  }
  clearSquares(s, keep, cell(16, 4));
  trim(s, frame === "lv-hard" || frame === "lv-expert");
  // The level's rock inside the ring is a real rock square in the state (the renderer draws it).
  for (const k2 of spec.clusters) if (k2.rock) s.rocks = [...(s.rocks ?? []), cell(k2.rock[0], k2.rock[1])];
  const p = phone({ game: "snake", score: newScore(14, 1, frame === "lv-easy" ? 2 : 3, frame === "lv-easy" ? 2 : 1, spec.of), time: 1 - tick / run.runTicks });
  art.draw(p.ctx, s as never, p.size);
  world(p, (g) => {
    for (const c of spec.clusters) drawCluster(p.ctx, g, c, 0);
    if (frame === "lv-expert") {
      const c = g.pt(9, 15);
      pixelText(p.ctx, "2S", c.x + 2.5 * CS + 22, c.y - 2.5 * g.dy, 13, RED);
    }
    hud(p.ctx, 14, 1, spec.of, frame === "lv-easy" ? 2 : 1);
    levelPill(p.ctx, g, spec.pill);
  });
  return { tick, score };
}

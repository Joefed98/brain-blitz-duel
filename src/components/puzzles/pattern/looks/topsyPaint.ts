/**
 * Topsy-Turvy's tray as signed (December 2026, docs/build-dec-2026/): a square 10 × 10 wooden tray under a camera that
 * looks almost straight down, painted on one canvas. Squares, turns and the wall are given; nothing here decides a move.
 *
 * Units are squares. The tray's middle is (0, 0), x to the right, y towards the player, z up out of the floor.
 */
import { COLOUR_MARK_PATH, drawColourMark } from "@/lib/colourMark";
import type { TopsyBoard } from "@/lib/duel/topsy";
import { TOPSY_SIZE, topsyBarCells } from "@/lib/duel/topsy";
import { prefersMoreContrast } from "@/lib/motion";

/** The marbles and their cups, in ball order. */
export const TOPSY_HUES = ["#f6d20a", "#10cfa2", "#b98cf7", "#f9307c", "#2489f4", "#f7570f", "#93d615", "#f3eff4"] as const; // design-lint-ignore (marble art)
/** The phone's Increase Contrast: each marble's own shape, on it and in its cup, in the same order. */
export const TOPSY_MARKS = (["YELLOW", "GREEN", "PURPLE", "PINK", "BLUE", "RED", "LIME", "SILVER"] as const).map((c) => COLOUR_MARK_PATH[c]);

const HALF = TOPSY_SIZE / 2;
/** The rim's width and height, how deep the tray's side goes, and a stone's height. */
const RIM = 0.43;
const RIM_UP = 0.46;
const RIM_DOWN = -0.72;
const STONE_UP = 1.18;
const WALL_UP = 0.8;
/** The camera leans 14 degrees back from straight down, far away. */
const SIN = Math.sin(0.24);
const COS = Math.cos(0.24);
const FAR = 75;

export interface TopsyGeo {
  /** The canvas, px, and a square's size. */
  w: number;
  h: number;
  cell: number;
  cx: number;
  cy: number;
}

/** The tray `w` px wide: the canvas round it, room for its shadow and a marble's hop included. */
export function topsyGeo(w: number): TopsyGeo {
  const cell = w / (TOPSY_SIZE + 2 * RIM + 0.36);
  const top = (HALF + RIM) * COS + RIM_UP * SIN;
  const foot = (HALF + RIM) * COS - RIM_DOWN * SIN;
  return { w, h: Math.ceil((top + foot + 0.34) * cell), cell, cx: w / 2, cy: (top + 0.08) * cell };
}
/** The tray's height for its width. */
export const topsyTall = (w: number) => topsyGeo(w).h / w;

type Pt = readonly [number, number];

/** A place on the turned tray, on the canvas. */
export function topsyPoint(g: TopsyGeo, x: number, y: number, z: number, angle = 0): Pt {
  const c = Math.cos(angle), s = Math.sin(angle);
  const X = x * c - y * s, Y = x * s + y * c;
  const k = FAR / (FAR - (Y * SIN + z * COS));
  return [g.cx + X * k * g.cell, g.cy + (Y * COS - z * SIN) * k * g.cell];
}
export const squareAt = (cell: number): Pt => [(cell % TOPSY_SIZE) - HALF + 0.5, Math.floor(cell / TOPSY_SIZE) - HALF + 0.5];

function mix(a: string, b: string, t: number): string {
  const n = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const p = n(a), q = n(b);
  return `#${p.map((v, i) => Math.round(v + (q[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** Speckle for stone, wood and the slate floor: the same tile every time. */
const grains = new Map<string, CanvasPattern | null>();
function grain(ctx: CanvasRenderingContext2D, kind: "stone" | "wood" | "slate", ratio: number): CanvasPattern | null {
  const key = `${kind}:${ratio}`;
  let made = grains.get(key);
  if (made === undefined) {
    const c = document.createElement("canvas"), n = 128;
    c.width = c.height = n;
    const g = c.getContext("2d")!;
    let seed = kind === "stone" ? 7 : kind === "wood" ? 21 : 43;
    const next = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
    const dot = (r: number, dark: number, light: number, long = 1) => {
      g.fillStyle = next() < 0.55 ? `rgba(52,28,26,${(next() * dark).toFixed(3)})` : `rgba(255,246,228,${(next() * light).toFixed(3)})`;
      g.beginPath();
      g.ellipse(next() * n, next() * n, r * long, r, 0, 0, 7);
      g.fill();
    };
    // Sandstone's soft mottle and slate's fine tooth: every pixel its own shade, never a spot.
    const tooth = (size: number, dark: number, light: number) => {
      for (let y = 0; y < n; y += size)
        for (let x = 0; x < n; x += size) {
          const v = next() - 0.5;
          g.fillStyle = v < 0 ? `rgba(66,40,28,${(-v * 2 * dark).toFixed(3)})` : `rgba(255,244,224,${(v * 2 * light).toFixed(3)})`;
          g.fillRect(x, y, size, size);
        }
    };
    if (kind === "stone") {
      tooth(4, 0.1, 0.12);
      tooth(2, 0.12, 0.12);
    } else if (kind === "wood") for (let i = 0; i < 180; i++) dot(0.8 + next(), 0.1, 0.04, 12);
    else {
      tooth(2, 0.11, 0.05);
      tooth(1, 0.12, 0.06);
    }
    made = ctx.createPattern(c, "repeat");
    // Half a css pixel a grain, so it stays fine on a sharp screen.
    made?.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
    grains.set(key, made);
  }
  return made;
}

export interface TopsyScene {
  board: TopsyBoard;
  /** Radians the tray has turned clockwise. */
  angle: number;
  /** 0 as dealt, 1 turned. */
  bar: number;
  /** A light on the waiting wall, 0 to 1. */
  barLit: number;
  /** Each marble: where it is (squares from the middle), how high, and how brightly it glows. */
  balls: readonly { x: number; y: number; z: number; glow: number; home: boolean }[];
  /** The win: a switch that has been used lights again. */
  lit?: boolean;
  /** The lights going down, 0 to 1. */
  dusk: number;
  /** Marbles not home at the buzzer, and in the reveal: their cups and they are ringed. */
  missed: boolean;
}

function path(ctx: CanvasRenderingContext2D, pts: readonly Pt[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Paints the whole tray. The context is scaled to CSS px already. */
export function paintTopsy(ctx: CanvasRenderingContext2D, g: TopsyGeo, s: TopsyScene, ratio: number): void {
  const marks = prefersMoreContrast();
  const { cell } = g, a = s.angle, night = "#120a1c";
  const at = (x: number, y: number, z: number) => topsyPoint(g, x, y, z, a);
  /** How far towards the player a place on the tray is: what is drawn later. */
  const near = (x: number, y: number) => x * Math.sin(a) + y * Math.cos(a);
  const dim = (hex: string, much = 0.56) => (s.dusk ? mix(hex, night, s.dusk * much) : hex);
  const quad = (x0: number, y0: number, x1: number, y1: number, z: number): Pt[] => [at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)];
  const fill = (pts: readonly Pt[], style: string | CanvasGradient, round = 0) => {
    path(ctx, pts);
    ctx.fillStyle = style;
    ctx.fill();
    if (!round) return;
    ctx.lineJoin = "round";
    ctx.lineWidth = round;
    ctx.strokeStyle = style;
    ctx.stroke();
  };
  const speckle = (pts: readonly Pt[], kind: "stone" | "wood" | "slate") => {
    const p = grain(ctx, kind, ratio);
    if (!p) return;
    path(ctx, pts);
    ctx.fillStyle = p;
    ctx.fill();
  };

  /** A box standing on the tray, turned `turn` on its own middle. Its sides darken away from the light (top left). */
  const box = (cx: number, cy: number, w: number, d: number, z0: number, z1: number, paint: { top: string; side: string; foot: string }, turn = 0, round = 1.6) => {
    const c = Math.cos(turn), n = Math.sin(turn);
    const corner = (i: number, z: number) => {
      const x = (i === 0 || i === 3 ? -w : w) / 2, y = (i < 2 ? -d : d) / 2;
      return at(cx + x * c - y * n, cy + x * n + y * c, z);
    };
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, p = corner(i, z1), q = corner(j, z1);
      if (q[0] >= p[0] - 0.01) continue; // a side turned away from the player
      const face = [p, q, corner(j, z0), corner(i, z0)];
      const lit = (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1]);
      const shade = ctx.createLinearGradient(0, Math.min(p[1], q[1]), 0, Math.max(face[2]![1], face[3]![1]));
      const tone = (hex: string) => (lit > 0 ? mix(hex, "#1a0a18", lit * 0.35) : mix(hex, "#ffe9d0", -lit * 0.12));
      shade.addColorStop(0, tone(paint.side));
      shade.addColorStop(1, tone(paint.foot));
      fill(face, shade, round);
    }
    const top = [0, 1, 2, 3].map((i) => corner(i, z1));
    fill(top, paint.top, round);
    return top;
  };

  ctx.clearRect(0, 0, g.w, g.h);
  ctx.lineCap = "round";

  // The tray's own shadow on the table, its deep side, then the slate floor.
  ctx.save();
  ctx.shadowColor = "rgba(24, 4, 28, 0.6)";
  ctx.shadowBlur = cell * 0.27 * ratio;
  ctx.shadowOffsetY = cell * 0.16 * ratio;
  const out = HALF + RIM;
  fill(quad(-out, -out, out, out, RIM_DOWN), "#2c0a1c");
  ctx.restore();
  const floor = quad(-HALF, -HALF, HALF, HALF, 0);
  const slate = ctx.createLinearGradient(g.cx - HALF * cell, g.cy - 2 * cell, g.cx + HALF * cell, g.cy + 2 * cell);
  ([[0, "#7d6870"], [0.16, "#664d59"], [0.42, "#543444"], [1, "#401f35"]] as const).forEach(([k, c]) => slate.addColorStop(k, dim(c, 0.5)));
  fill(floor, slate);
  speckle(floor, "slate");
  ctx.save();
  path(ctx, floor);
  ctx.clip();
  ctx.lineWidth = 1.1;
  for (const [ink, off] of [["rgba(255, 214, 226, 0.05)", 0.9], ["rgba(28, 8, 26, 0.78)", 0]] as const) {
    ctx.strokeStyle = ink;
    ctx.beginPath();
    for (let i = 1; i < TOPSY_SIZE; i++) {
      for (const [p, q] of [[at(i - HALF, -HALF, 0), at(i - HALF, HALF, 0)], [at(-HALF, i - HALF, 0), at(HALF, i - HALF, 0)]] as const) {
        ctx.moveTo(p[0] + off, p[1] + off);
        ctx.lineTo(q[0] + off, q[1] + off);
      }
    }
    ctx.stroke();
  }

  // What stands on the floor throws its shadow down and to the right.
  const bar = s.board.bar;
  const barAt = bar ? squareAt(bar.at) : null;
  const barTurn = bar ? ((bar.across ? 0 : 1) + s.bar * bar.dir) * (Math.PI / 2) : 0;
  const cast = (x: number, y: number, w: number, d: number, up: number, turn = 0) => {
    const c = Math.cos(turn), n = Math.sin(turn);
    const foot = ([[-w, -d], [w, -d], [w, d], [-w, d]] as const).map(([u, v]) => at(x + (u * c - v * n) / 2, y + (u * n + v * c) / 2, 0));
    const dx = up * 0.62 * cell, dy = up * 0.5 * cell;
    const pts = [...foot, ...foot.map(([p, q]) => [p + dx, q + dy] as const)];
    // The outline round both ends.
    const sorted = pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = (list: readonly Pt[]) => {
      const h: Pt[] = [];
      for (const p of list) {
        while (h.length > 1 && (h[h.length - 1]![0] - h[h.length - 2]![0]) * (p[1] - h[h.length - 2]![1]) - (h[h.length - 1]![1] - h[h.length - 2]![1]) * (p[0] - h[h.length - 2]![0]) <= 0) h.pop();
        h.push(p);
      }
      return h.slice(0, -1);
    };
    path(ctx, [...half(sorted), ...half([...sorted].reverse())]);
    ctx.fill();
  };
  ctx.save();
  const AWAY = 4000;
  ctx.shadowColor = "rgba(28, 2, 24, 0.68)";
  ctx.shadowBlur = cell * 0.24 * ratio;
  ctx.shadowOffsetX = AWAY * ratio;
  ctx.fillStyle = "#000";
  ctx.translate(-AWAY, 0);
  const stones = s.board.walls.map(squareAt);
  for (const [x, y] of stones) cast(x, y, 0.86, 0.86, STONE_UP);
  if (bar && barAt) cast(barAt[0], barAt[1], 2.84, 0.8, WALL_UP, barTurn);
  // The rim's own shadow, along the sides the light comes over.
  for (const turn of [0, 1, 2, 3]) {
    const t = (turn * Math.PI) / 2, x = Math.cos(t) * (HALF + 0.2), y = Math.sin(t) * (HALF + 0.2);
    cast(x, y, 0.4, TOPSY_SIZE, 0.55, t);
  }
  ctx.restore();

  // Where the wall's switch will turn it.
  if (bar && barAt && s.bar < 0.5) {
    const next = bar.across, w = next ? 0.41 : 1.44, d = next ? 1.44 : 0.41;
    ctx.save();
    ctx.globalAlpha = (1 - s.bar * 2) * (1 - s.dusk * 0.5);
    path(ctx, quad(barAt[0] - w, barAt[1] - d, barAt[0] + w, barAt[1] + d, 0));
    ctx.setLineDash([cell * 0.17, cell * 0.1]);
    ctx.lineCap = "butt";
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#f3dfa8";
    ctx.stroke();
    ctx.restore();
  }

  // The cups: a thick ring in the marble's colour round a bowl of the same.
  s.board.holes.forEach((hole, i) => {
    const [x, y] = squareAt(hole), [px, py] = at(x, y, 0), hue = TOPSY_HUES[i]!, ball = s.balls[i]!;
    const lost = s.missed && !ball.home;
    const ink = dim(hue, ball.home ? 0.1 : 0.42), r = cell * 0.46;
    ctx.save();
    ctx.shadowColor = "rgba(16, 2, 20, 0.55)";
    ctx.shadowBlur = 2 * ratio;
    ctx.shadowOffsetY = 1.4 * ratio;
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * COS, 0, 0, 7);
    ctx.fillStyle = mix(ink, "#140418", 0.18);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(px, py - cell * 0.012, r * 0.94, r * 0.91, 0, 0, 7);
    ctx.fillStyle = mix(ink, "#ffffff", 0.1);
    ctx.fill();
    const bowl = ctx.createLinearGradient(0, py - r * 0.72, 0, py + r * 0.72);
    bowl.addColorStop(0, mix(ink, "#120414", 0.72));
    bowl.addColorStop(0.3, mix(ink, "#120414", 0.42));
    bowl.addColorStop(1, mix(ink, "#ffffff", 0.06));
    ctx.beginPath();
    ctx.ellipse(px, py, r * 0.72, r * 0.7, 0, 0, 7);
    ctx.fillStyle = bowl;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px, py + r * 0.08, r * 0.52, r * 0.5, 0, 0, 7);
    const dish = ctx.createRadialGradient(px + r * 0.14, py + r * 0.26, r * 0.04, px, py + r * 0.08, r * 0.56);
    dish.addColorStop(0, mix(ink, "#ffffff", 0.5));
    dish.addColorStop(0.35, mix(ink, "#ffffff", 0.1));
    dish.addColorStop(1, mix(ink, "#120414", 0.16));
    ctx.fillStyle = dish;
    ctx.fill();
    // The light on the near lip.
    ctx.beginPath();
    ctx.ellipse(px, py - cell * 0.012, r * 0.86, r * 0.83, 0, Math.PI * 0.2, Math.PI * 0.8);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = mix(ink, "#ffffff", 0.45);
    ctx.stroke();
    if (marks) drawColourMark(ctx, TOPSY_MARKS[i]!, px, py, r * 1.05);
    if (lost) ring(px, py, r * 1.12);
  });
  ctx.restore(); // the floor's clip

  function ring(x: number, y: number, r: number) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ff4d5e";
    ctx.stroke();
  }

  // ---------------------------------------------------------------- what stands up, furthest first
  const wood = { top: dim("#650a2c", 0.5), side: dim("#8e1a45", 0.5), foot: dim("#3a0a20", 0.5) };
  // The lamp in the lacquer: strongest half way down the left rim, wherever the tray has turned.
  const sheen = ctx.createRadialGradient(g.cx - HALF * cell, g.cy - cell * 0.6, cell * 0.3, g.cx - HALF * cell, g.cy - cell * 0.6, cell * 6.4);
  ([[0, 0.62], [0.35, 0.4], [1, 0]] as const).forEach(([k, o]) => sheen.addColorStop(k, `rgba(255, 158, 168, ${o * (1 - s.dusk * 0.8)})`));
  const gold = dim("#dfa545", 0.55), pale = dim("#f2d288", 0.5);
  const rimBar = (side: number) => () => {
    const t = (side * Math.PI) / 2, r = HALF + RIM / 2, long = side % 2 === 0 ? TOPSY_SIZE + 2 * RIM : TOPSY_SIZE;
    // Side 0 is the tray's foot as dealt, then clockwise.
    const x = -Math.sin(t) * r, y = Math.cos(t) * r;
    const top = box(x, y, long, RIM, near(x, y) > 0.01 ? RIM_DOWN : 0, RIM_UP, wood, t, 0.8);
    speckle(top, "wood");
    fill(top, sheen);
    const c = Math.cos(t), n = Math.sin(t), u = long / 2 - 0.05, v = RIM / 2 - 0.05;
    const line = ([[-u, -v], [u, -v], [u, v], [-u, v]] as const).map(([p, q]) => at(x + p * c - q * n, y + p * n + q * c, RIM_UP));
    path(ctx, line);
    ctx.lineJoin = "miter";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "rgba(40, 2, 14, 0.5)";
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = gold;
    ctx.stroke();
    // The light along the rim's inner edge.
    const lit = ([[-u, -RIM / 2], [u, -RIM / 2]] as const).map(([p, q]) => at(x + p * c - q * n, y + p * n + q * c, RIM_UP));
    ctx.beginPath();
    ctx.moveTo(...lit[0]!);
    ctx.lineTo(...lit[1]!);
    ctx.lineWidth = 1;
    ctx.strokeStyle = dim("#c8466c", 0.6);
    ctx.stroke();
  };
  /** A tray switch's plate on the rim: an arrow the way the tray will turn, its shaft the switch marble's colour. */
  const plate = (k: number) => () => {
    const spins = s.board.spins!, spin = spins[k]!, x = (k - (spins.length - 1) / 2) * 4.6, y = HALF + RIM / 2;
    const spent = s.balls[spin.ball]!.home, up = RIM_UP + 0.12;
    const top = box(x, y + 0.02, 3.4, 0.54, RIM_UP - 0.1, up, { top: dim("#850f3a", 0.5), side: dim("#5d0a28", 0.5), foot: dim("#3d071c", 0.5) }, 0, 0.8);
    path(ctx, top);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = gold;
    ctx.stroke();
    const mark = (pts: readonly Pt[], ink: string, w: number) => {
      ctx.beginPath();
      pts.map(([p, q]) => at(x + p, y + 0.02 + q, up)).forEach(([p, q], i) => (i ? ctx.lineTo(p, q) : ctx.moveTo(p, q)));
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.lineWidth = w * cell;
      ctx.strokeStyle = ink;
      ctx.stroke();
    };
    ctx.save();
    ctx.globalAlpha = spent && !s.lit ? 0.62 : 1;
    for (const e of [-1.45, 1.45]) mark([[e, 0], [e, 0.001]], pale, 0.17);
    // Clockwise, the foot of the tray goes left.
    const d = -spin.dir;
    mark([[-1.1 * d, 0], [0.98 * d, 0]], pale, 0.16);
    mark([[-1.06 * d, 0], [0.86 * d, 0]], mix(TOPSY_HUES[spin.ball]!, "#ffffff", 0.08), 0.09);
    mark([[0.66 * d, -0.24], [1.08 * d, 0], [0.66 * d, 0.24]], pale, 0.12);
    if (marks) drawColourMark(ctx, TOPSY_MARKS[spin.ball]!, ...at(x, y + 0.02, up), cell * 0.5);
    ctx.restore();
  };

  const things: { near: number; draw: () => void }[] = [];
  for (const side of [0, 1, 2, 3]) {
    const t = (side * Math.PI) / 2, r = HALF + RIM / 2, y = near(-Math.sin(t) * r, Math.cos(t) * r);
    // The rim's far half stands behind everything; the near half in front of it.
    things.push({ near: y > 0.6 ? 50 + y : -50 + y, draw: rimBar(side) });
  }
  s.board.spins?.forEach((_, k) => things.push({ near: near(0, HALF) > 0.6 ? 90 : -20, draw: plate(k) }));
  const stone = { top: dim("#d2bca3", 0.46), side: dim("#b0967b", 0.5), foot: dim("#6f5644", 0.54) };
  for (const [x, y] of stones) {
    things.push({
      near: near(x, y),
      draw: () => {
        // Worn corners: the block is cut smaller and its outline drawn round.
        const worn = Math.max(2.4, cell * 0.17);
        const top = box(x, y, 0.94 - worn / cell, 0.94 - worn / cell, 0.02 + worn / cell / 2, STONE_UP, stone, 0, worn);
        // Lit from the upper left, mottled all over, and its top edges softly worn.
        const mid = at(x, y, STONE_UP), day = ctx.createLinearGradient(mid[0] - cell * 0.45, mid[1] - cell * 0.45, mid[0] + cell * 0.45, mid[1] + cell * 0.45);
        const much = Math.max(0, 0.34 - (mid[0] - g.cx + g.w / 2) / g.w * 0.34) * (1 - s.dusk);
        day.addColorStop(0, mix(stone.top, "#ffeed4", 0.16 + much));
        day.addColorStop(0.7, mix(stone.top, "#ffeed4", much * 0.6));
        day.addColorStop(1, mix(stone.top, "#4e301e", 0.14));
        fill(top, day, worn);
        const edge = [...top].sort((p, q) => p[1] - q[1]);
        const sunk = at(x, y, 0)[1] - mid[1], out = worn * 0.42;
        const grown = top.map(([p, q]): Pt => [p + Math.sign(p - mid[0]) * out, q + Math.sign(q - mid[1]) * out]);
        const front = [...grown].sort((p, q) => q[1] - p[1]).slice(0, 2) as [Pt, Pt];
        speckle(grown, "stone");
        speckle([front[0], front[1], [front[1][0], front[1][1] + sunk], [front[0][0], front[0][1] + sunk]], "stone");
        for (const [p, q, ink] of [[edge[0]!, edge[1]!, "rgba(255, 246, 228, 0.3)"], [edge[2]!, edge[3]!, "rgba(74, 46, 28, 0.1)"]] as const) {
          ctx.beginPath();
          ctx.moveTo(...p);
          ctx.lineTo(...q);
          ctx.lineCap = "round";
          ctx.lineWidth = worn * 0.6;
          ctx.strokeStyle = ink;
          ctx.stroke();
        }
      },
    });
  }
  if (bar && barAt) {
    things.push({
      near: near(...barAt) + 0.02,
      draw: () => {
        const [x, y] = barAt, c = Math.cos(barTurn), n = Math.sin(barTurn);
        const top = box(x, y, 2.86, 0.8, 0.04, WALL_UP, { top: dim("#8b1240", 0.45), side: dim("#7a0f36", 0.45), foot: dim("#520a26", 0.45) }, barTurn, 1);
        const P = (u: number, v: number) => at(x + u * c - v * n, y + u * n + v * c, WALL_UP);
        const lit = dim(mix("#d6a740", "#fff1b8", s.barLit), 0.45);
        for (const u of [-1.02, -0.66, 0.4, 0.76]) fill([P(u - 0.14, -0.31), P(u + 0.08, -0.31), P(u + 0.26, 0.31), P(u + 0.04, 0.31)], lit);
        for (const u of [-1.33, 1.25]) fill([P(u, -0.31), P(u + 0.08, -0.31), P(u + 0.08, 0.31), P(u, 0.31)], lit);
        path(ctx, top);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = dim(mix("#d99a35", "#fff1b8", s.barLit), 0.45);
        ctx.stroke();
        // The pivot: a disc with the way the wall turns, its hub the switch marble's colour.
        const [px, py] = at(x, y, WALL_UP + 0.05), r = cell * 0.46;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, 7);
        ctx.fillStyle = dim("#5c0c2a", 0.45);
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = dim(mix("#d99a35", "#fff1b8", s.barLit), 0.45);
        ctx.stroke();
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a + s.bar * bar.dir * (Math.PI / 2));
        ctx.scale(bar.dir, 1);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.62, Math.PI * 0.8, Math.PI * 2.24);
        ctx.lineCap = "butt";
        ctx.lineWidth = r * 0.24;
        ctx.strokeStyle = dim(s.bar === 1 ? "#a98a58" : "#efd79a", 0.45);
        ctx.stroke();
        ctx.rotate(Math.PI * 0.24);
        ctx.beginPath();
        ctx.moveTo(r * 0.26, -r * 0.02);
        ctx.lineTo(r * 0.98, -r * 0.02);
        ctx.lineTo(r * 0.6, r * 0.44);
        ctx.fillStyle = dim(s.bar === 1 ? "#a98a58" : "#efd79a", 0.45);
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(px, py, r * 0.26, 0, 7);
        ctx.fillStyle = dim(TOPSY_HUES[bar.ball]!, 0.3);
        ctx.fill();
        if (marks) drawColourMark(ctx, TOPSY_MARKS[bar.ball]!, px, py, r * 0.8);
      },
    });
  }
  s.balls.forEach((ball, i) => {
    things.push({
      near: near(ball.x, ball.y) + 0.01,
      draw: () => {
        const [px, py] = at(ball.x, ball.y, ball.z), [fx, fy] = at(ball.x, ball.y, 0), r = cell * 0.49;
        const hue = dim(TOPSY_HUES[i]!, ball.home ? 0.12 : 0.18);
        if (!ball.home) {
          const shade = ctx.createRadialGradient(fx + r * 0.42, fy + r * 0.34, r * 0.2, fx + r * 0.42, fy + r * 0.34, r * 1.15);
          shade.addColorStop(0, "rgba(16, 2, 20, 0.62)");
          shade.addColorStop(1, "rgba(16, 2, 20, 0)");
          ctx.fillStyle = shade;
          ctx.fillRect(fx - r, fy - r, r * 3, r * 2.8);
        }
        if (ball.glow > 0.01) {
          const light = ctx.createRadialGradient(px, py, r * 0.7, px, py, r * 1.9);
          light.addColorStop(0, `${TOPSY_HUES[i]}${Math.round(ball.glow * 150).toString(16).padStart(2, "0")}`);
          light.addColorStop(1, `${TOPSY_HUES[i]}00`);
          ctx.fillStyle = light;
          ctx.fillRect(px - r * 2, py - r * 2, r * 4, r * 4);
        }
        const face = ctx.createRadialGradient(px - r * 0.3, py - r * 0.36, r * 0.1, px - r * 0.1, py - r * 0.12, r * 1.16);
        const body = mix(hue, "#ffffff", ball.glow * 0.22);
        face.addColorStop(0, mix(body, "#ffffff", 0.42));
        face.addColorStop(0.34, body);
        face.addColorStop(0.78, mix(body, "#2a0a30", 0.22));
        face.addColorStop(1, mix(body, "#2a0a30", 0.44));
        ctx.beginPath();
        ctx.arc(px, py, r, 0, 7);
        ctx.fillStyle = face;
        ctx.fill();
        // The room's lamps in the glass: a soft window, a dot beside it, and a low streak.
        for (const [grow, ink] of [[1.5, 0.18], [1.15, 0.3], [0.8, 0.75]] as const) {
          ctx.fillStyle = `rgba(255, 255, 255, ${ink * (1 - s.dusk * 0.35)})`;
          for (const [u, v, rx, ry, turn] of [[-0.12, -0.48, 0.14, 0.1, -0.35], [0.4, -0.46, 0.05, 0.04, 0], [0.5, -0.12, 0.13, 0.055, 0.6], [0.26, 0.36, 0.15, 0.075, -0.15]] as const) {
            ctx.beginPath();
            ctx.ellipse(px + r * u, py + r * v, r * rx * grow, r * ry * grow, turn, 0, 7);
            ctx.fill();
          }
        }
        if (marks) drawColourMark(ctx, TOPSY_MARKS[i]!, px, py, r * 1.15);
        // Home: the cup's rim holds it, a bright line under it.
        if (ball.home) {
          ctx.beginPath();
          ctx.arc(px, py, r * 1.0, Math.PI * 0.14, Math.PI * 0.86);
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = mix(hue, "#fff4c8", 0.55);
          ctx.stroke();
        } else if (s.missed) ring(px, py, r * 1.06);
      },
    });
  });
  things.sort((p, q) => p.near - q.near);
  for (const t of things) t.draw();
}

/** The squares the wall fills as it stands (for the board's spoken description). */
export const topsyWallSquares = (board: TopsyBoard, turned: boolean) => (board.bar ? topsyBarCells(board.bar, turned) : []);

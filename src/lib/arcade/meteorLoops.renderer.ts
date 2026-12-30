/**
 * Meteor's signed look for snakeRev 18 (the December 2026 looks build): a purple-to-teal deep space that fills the screen,
 * ice and gold pixel stars, pixel rocks, swirling wormholes, and a comet whose recent tail glows along the spectrum while
 * the older, dangerous part is dark beads with a hard edge. Shields stand top left. Its finishes: gold runs up the tail and
 * the comet leaves (win), space cracks round the rock it hit, the charge runs along the tail it hit, or the tail freezes.
 *
 * The board is the sim's 19 by 34 squares over the whole picture; every solid thing stays within 2 px of its square.
 * Display only: it reads the state, ages everything by the sim tick (the finishes by the round-end clock) and never writes
 * to it. Older stamps keep snake.renderer.ts's own art.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { scoreOutcome } from "@/lib/roundEnd/types";
import { reducedMotion } from "./art.renderer";
import { hudInWorld } from "./hudPlacement";
import { banked, endClock, type EndClock } from "./retroEnd.renderer";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import { bakeBloom, clamp, crisp, css, easeIn, easeOut, fbm, glow, hash, lerp, mix, neon, paintStars, pixelArt, pixelsPerUnit, puff, ramp, rng, sheet, shock, smooth, spark, starburst, TAU, type Ctx, type Rgb } from "./retroGlow.renderer";
import { SNAKE_RUN_TICKS, snakeStunned, type SnakeState } from "./snake";
import { snakeLoopAhead, snakeLoopBright, snakeLoopFalling, snakeLoopInside, snakeLoopLv, snakeLoopsScore, type SnakeLoopMark, type SnakeLoopsState } from "./snakeLoops";
import { LOOP_ENCLOSE_POINTS, LOOP_GOLDS_FULL, LOOP_STARS_FULL } from "./snakeLoopsTuning";
import { uprightSprite } from "./uprightSprites";

const COLS = 19;
const ROWS = 34;
export const METEOR_FINISH_MS = 2_700;
const FINISH_S = METEOR_FINISH_MS / 1000;

/** Head to tail: the comet's own spectrum, its end the colour of the old beads. */
const SPEC = ["#FFE48A", "#FFC93D", "#FF9A3D", "#FF6B5C", "#FF4FA0", "#E14FD8", "#B26BFF", "#8E6BFF", "#7468E8", "#5E5ACF", "#4C4BB5"] as const;
const FRESH = SPEC.slice(0, 8);
const OLD = SPEC.slice(7);
const GOLD = "#FFC93D";
const RED = "#FF2430";
/** A wormhole pair's colour and how many arms its swirl has (so the pairs differ without colour too). */
const PAIRS = [["#FF4FD8", 3], ["#4BFF7A", 4], ["#FFB43A", 2]] as const;

interface Point {
  x: number;
  y: number;
}
interface View {
  W: number;
  H: number;
  u: number;
  cx: number;
  cy: number;
  /** A bead's radius. */
  r: number;
  at: (cell: number) => Point;
  /** Only for the foot pass, below the main canvas. Includes the widest
   * stationary glow and a margin for pixel rounding. */
  above?: number;
}
/**
 * The board over a picture `W` by `H`: each square's own box, and the round things that stand in it. The picture's last `foot` px
 * (the screen's bottom strip) are sky alone: every square, so the comet on the last row too, stands above them, with 2 px more
 * for the art that passes its square.
 */
export function meteorBoard(W: number, H: number, foot = 0): View {
  const cx = W / COLS;
  const cy = (H - (foot ? foot + 2 : 0)) / ROWS;
  return { W, H, u: W / 390, cx, cy, r: Math.min(cx, cy) * 0.52, at: (cell) => ({ x: ((cell % COLS) + 0.5) * cx, y: (Math.trunc(cell / COLS) + 0.5) * cy }) };
}
/** The widest a round thing may be drawn: 1.9 px past its square where the square is narrowest. */
const widest = (v: View): number => Math.min(v.cx, v.cy) + 3.8;
/** A diameter near `want` that stays within 2 px of the square both ways. */
const fitted = (v: View, want: number): number => Math.min(widest(v), Math.max(want, Math.max(v.cx, v.cy) - 3.8));

/* ================================ Space ================================ */

const CLOUDS = [[0.22, 0.27, 0.46, "#7A35E8"], [0.95, 0.5, 0.42, "#D0358F"], [0.32, 0.86, 0.5, "#12A593"], [0.8, 0.08, 0.36, "#3A4BE8"]] as const;
function paintSky(c: Ctx, W: number, H: number): void {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0E0730");
  g.addColorStop(0.4, "#1C0D48");
  g.addColorStop(0.75, "#0D2038");
  g.addColorStop(1, "#07161F");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const w = Math.ceil(W / 4);
  const h = Math.ceil(H / 4);
  const clouds = sheet(`met-clouds:${w}x${h}`, w, h, 1, (x) => {
    const im = x.createImageData(w, h);
    const f = fbm(12, 5);
    const cols = CLOUDS.map(([, , , q]) => mix(q, q, 0));
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const n = 0.28 + 1.5 * Math.max(0, f(i / 22.5, j / 22.5) - 0.24);
        let r = 0;
        let gg = 0;
        let b = 0;
        CLOUDS.forEach(([a, e, s], k) => {
          const d = ((i / w - a) ** 2 + ((j / h - e) * (H / W)) ** 2) / (s * s);
          const t = Math.exp(-d * 1.6) * n * 0.72;
          r += cols[k]![0] * t;
          gg += cols[k]![1] * t;
          b += cols[k]![2] * t;
        });
        const k = (j * w + i) * 4;
        im.data[k] = r;
        im.data[k + 1] = gg;
        im.data[k + 2] = b;
        im.data[k + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
  });
  if (clouds) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(clouds, 0, 0, W, H);
    c.restore();
  }
  paintStars(c, W, H, 170, 23, { big: 0.022, a: 0.75 });
}
function sky(ctx: Ctx, v: View): void {
  const art = sheet(`met-sky:${Math.round(v.W)}x${Math.round(v.H)}`, v.W, v.H, Math.min(2, pixelsPerUnit(ctx)), (c) => {
    paintSky(c, v.W, v.H);
    bakeBloom(c, 0.42);
  });
  if (art) ctx.drawImage(art, 0, 0, v.W, v.H);
  else {
    ctx.fillStyle = "#130A38";
    ctx.fillRect(0, 0, v.W, v.H);
  }
}

/* ================================ What stands on the board ================================ */

const starPath = (c: Ctx, x: number, y: number, R: number, inner: number) => {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const q = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? R * inner : R;
    c.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d);
  }
  c.closePath();
};
/** Pale ice with a white edge, or gold with a second star set in it. `w` is its width. */
function star(ctx: Ctx, x: number, y: number, w: number, gold = false, a = 1, halo = 1): void {
  if (a <= 0.01) return;
  const n = gold ? 26 : 18;
  const art = pixelArt(gold ? "met-gold" : "met-ice", n, n, 1, (k) => {
    const R = n / 2 - 0.6;
    k.lineJoin = "miter";
    starPath(k, n / 2, n / 2 + 0.6, R, 0.5);
    if (gold) {
      const g = k.createLinearGradient(0, 2, 0, n - 3);
      g.addColorStop(0, "#FFF3C0");
      g.addColorStop(0.45, "#FFD65A");
      g.addColorStop(0.72, "#FFA21E");
      g.addColorStop(1, "#FF8A0A");
      k.fillStyle = g;
    } else k.fillStyle = "#C4ECFF";
    k.fill();
    k.save();
    k.clip();
    k.strokeStyle = "#FFFFFF";
    k.lineWidth = gold ? 2.5 : 2.3;
    k.stroke();
    k.restore();
    if (gold) {
      starPath(k, n / 2, n / 2 + 0.6, R * 0.56, 0.5);
      k.fillStyle = "#FFDB4A";
      k.fill();
      k.strokeStyle = "#FFF6D0";
      k.lineWidth = 1.2;
      k.stroke();
    }
  });
  glow(ctx, x, y, w * (gold ? 1.5 : 1.33), gold ? "#FFB000" : "#8FD0FF", (gold ? 1.1 : 1.05) * a * halo);
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  uprightSprite(ctx, x, y, () => crisp(ctx, art, x, y, w, w));
  ctx.globalAlpha = was;
}

const FORMS = [
  [[3, 1], [8, 0], [12, 2], [14, 6], [13, 11], [9, 14], [4, 13], [0, 9], [1, 4]],
  [[4, 0], [10, 1], [14, 4], [13, 9], [14, 12], [8, 14], [2, 13], [0, 7], [2, 3]],
  [[2, 2], [7, 1], [11, 0], [14, 5], [12, 10], [10, 14], [5, 13], [1, 12], [0, 6]],
] as const;
const PITS = [
  [[4, 4, 3], [9, 8, 3], [5, 10, 2]],
  [[8, 4, 3], [3, 8, 2], [9, 10, 2]],
  [[4, 7, 3], [9, 3, 2], [8, 10, 2]],
] as const;
/** Few tones, square craters, a hard dark outline, light from the upper left. */
function rock(ctx: Ctx, x: number, y: number, w: number, form: number, a = 1): void {
  if (a <= 0.01) return;
  const f = ((form % 3) + 3) % 3;
  const art = pixelArt(`met-rock${f}`, 16, 16, 1, (k) => {
    const path = (g: number) => {
      k.beginPath();
      FORMS[f]!.forEach(([p, q]) => k.lineTo(8 + (p - 7) * g, 8 + (q - 7) * g));
      k.closePath();
    };
    const patch = (col: string, L: readonly (readonly [number, number])[]) => {
      k.fillStyle = col;
      k.beginPath();
      L.forEach(([p, q]) => k.lineTo(p, q));
      k.fill();
    };
    k.fillStyle = "#1A1018";
    path(1.12);
    k.fill();
    path(0.96);
    k.save();
    k.clip();
    k.fillStyle = "#8A6A56";
    k.fillRect(0, 0, 16, 16);
    patch("#B8937A", [[0, 0], [14, 0], [10, 5], [6, 7], [4, 11], [0, 13]]);
    patch("#E8C6A4", [[0, 0], [11, 0], [6, 3], [3, 6], [0, 9]]);
    patch("#573E3C", [[16, 6], [12, 8], [10, 11], [5, 13], [5, 16], [16, 16]]);
    patch("#38262E", [[16, 10], [12, 12], [8, 14], [8, 16], [16, 16]]);
    k.restore();
    for (const [p, q, s] of PITS[f]!) {
      k.fillStyle = "#E0BC9A";
      k.fillRect(p + 1, q + 1, s, s);
      k.fillStyle = "#33222A";
      k.fillRect(p, q, s, s);
    }
  });
  glow(ctx, x, y, w * 0.95, "#FF8A4A", 0.34 * a);
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  crisp(ctx, art, x, y, w, w);
  ctx.globalAlpha = was;
}
const rockForm = (cell: number): number => Math.floor(hash(cell, 7) * 3);

function hole(ctx: Ctx, x: number, y: number, w: number, i: number, turn: number, u: number): void {
  const [col, arms] = PAIRS[(i >> 1) % PAIRS.length]!;
  const r = Math.round((w / u) * 2) / 4 - 1.1;
  const box = r * 2 + 4;
  const steps = 12;
  const at = ((Math.round(turn * steps) % steps) + steps) % steps;
  const art = pixelArt(`met-hole:${col}:${at}:${r}`, box, box, 1, (k) => {
    k.translate(box / 2, box / 2);
    k.fillStyle = css(mix(col, "#FFFFFF", 0.35));
    k.beginPath();
    k.arc(0, 0, r + 1.1, 0, TAU);
    k.fill();
    k.fillStyle = "#0A0418";
    k.beginPath();
    k.arc(0, 0, r - 0.7, 0, TAU);
    k.fill();
    k.lineCap = "round";
    for (let a = 0; a < arms; a++) {
      const f = (j: number) => {
        const t = j / 14;
        const q = 0.4 + (at / steps) * (TAU / arms) + (a * TAU) / arms + t * 2.7;
        const d = r * (1 - t * 0.8);
        return [Math.cos(q) * d, Math.sin(q) * d] as const;
      };
      for (let j = 1; j < 14; j++) {
        k.strokeStyle = css(mix(mix(col, "#FFFFFF", 0.3), "#0A0418", (j / 14) * 0.6));
        k.lineWidth = lerp(0.3, 0.12, j / 14) * r;
        k.beginPath();
        k.moveTo(...f(j - 1));
        k.lineTo(...f(j));
        k.stroke();
      }
    }
  });
  glow(ctx, x, y, w * 1.25, col, 0.8);
  crisp(ctx, art, x, y, Math.round(box) * u, Math.round(box) * u);
}

function shields(ctx: Ctx, n: number, of: number, u: number, lost: number): void {
  const one = (on: boolean) =>
    pixelArt(`met-shield${on}`, 18, 21, 1.5, (k) => {
      const p = (o: number) => {
        k.beginPath();
        for (const [x, y] of [[9, o], [18 - o, 3 + o * 0.6], [18 - o, 11], [14, 17 - o * 0.5], [9, 21 - o * 1.2], [4, 17 - o * 0.5], [o, 11], [o, 3 + o * 0.6]] as const) k.lineTo(x, y);
        k.closePath();
      };
      k.fillStyle = on ? "#F2FEFF" : "#6E64A8";
      p(0);
      k.fill();
      k.fillStyle = on ? "#35B4F0" : "#1C1440";
      p(2);
      k.fill();
      if (!on) return;
      k.fillStyle = "#A8F0FF";
      k.beginPath();
      for (const [x, y] of [[9, 3], [9, 18], [4, 14], [3, 5]] as const) k.lineTo(x, y);
      k.fill();
    });
  for (let i = 0; i < of; i++) {
    const x = (19 + i * 22) * u;
    const y = 20 * u;
    const on = i < n;
    uprightSprite(ctx, x, y, () => {
      if (on) glow(ctx, x, y, 24 * u, "#7FE9FF", 0.8);
      crisp(ctx, one(on), x, y, 18 * u, 21 * u);
    });
    // The one just spent: it flares and comes apart.
    if (i === n && lost < 1) {
      glow(ctx, x, y, lerp(20, 46, lost) * u, "#7FE9FF", 1 - lost);
      for (let j = 0; j < 7; j++) {
        const q = (j * TAU) / 7 + 0.4;
        const d = easeOut(lost) * (14 + 10 * hash(j, 3)) * u;
        spark(ctx, x + Math.cos(q) * d, y + Math.sin(q) * d + 10 * lost * lost * u, lerp(5, 2, lost) * u, "#7FE9FF", 1 - lost);
      }
    }
  }
}

/** A rock on its way in: a red ring closing on its square, a hot trail falling into it. `k` 0 to 1 as it lands. */
function incoming(ctx: Ctx, x: number, y: number, r: number, k: number, u: number): void {
  const R = lerp(17 * u, r, k);
  glow(ctx, x, y, R * 2.3, RED, 0.65);
  ctx.fillStyle = "rgba(90,6,18,0.45)";
  ctx.beginPath();
  ctx.arc(x, y, R, 0, TAU);
  ctx.fill();
  neon(ctx, (p) => p.arc(x, y, R, 0, TAU), RED, 2.8 * u, { core: "#FF9A90" });
  const far = lerp(1.35, 0.8, k);
  for (let i = 4; i > 0; i--) {
    const s = (6.4 - i * 1.1) * u;
    ctx.fillStyle = css(mix("#FF3A2A", "#FFB06A", 1 - i / 4), 0.95 - i * 0.18);
    ctx.fillRect(x + i * 5.4 * far * u - s / 2, y - i * 9.4 * far * u - s / 2, s, s);
  }
  spark(ctx, x, y, 7 * u, "#FF5A4A");
}

/* ================================ The comet ================================ */

const step12 = (col: string | Rgb): Rgb => {
  const v = mix(col, col, 0);
  return [Math.min(255, Math.round(v[0] / 12) * 12), Math.min(255, Math.round(v[1] / 12) * 12), Math.min(255, Math.round(v[2] / 12) * 12)];
};
type Sheen = readonly (readonly [number, string | Rgb])[];
function bead(ctx: Ctx, x: number, y: number, r0: number, col: string | Rgb, kind: string, sheen: Sheen, edge: string | null, u: number): void {
  const q = 1.25;
  const r = Math.round((r0 / u) * 4) / 4;
  const w = Math.ceil((r * 2 + 3.5) / q) * q;
  const art = pixelArt(`met-bead:${kind}:${css(col)}:${r}`, w, w, q, (k) => {
    k.translate(w / 2, w / 2);
    if (edge) {
      k.fillStyle = edge;
      k.beginPath();
      k.arc(0, 0, r + 1.4, 0, TAU);
      k.fill();
    }
    const g = k.createRadialGradient(-r * 0.28, -r * 0.36, 0, 0, 0, r);
    for (const [p, c] of sheen) g.addColorStop(p, css(c));
    k.fillStyle = g;
    k.beginPath();
    k.arc(0, 0, r, 0, TAU);
    k.fill();
  });
  crisp(ctx, art, x, y, w * u, w * u);
}
/** The recent tail: a bright bead in its own light. */
function lit(ctx: Ctx, x: number, y: number, r: number, colour: string | Rgb, k: number, u: number): void {
  const col = step12(colour);
  glow(ctx, x, y, r * 3, col, 0.6 * k);
  bead(ctx, x, y, r, col, "lit", [[0, "#FFFFFF"], [0.3, mix(col, "#FFFFFF", 0.6)], [0.6, col], [1, mix(col, "#30063A", 0.28)]], null, u);
}
/** The older tail, which crashes the comet: dark, unlit, hard-edged. */
function dim(ctx: Ctx, x: number, y: number, r: number, t: number, u: number): void {
  const k = step12(mix(ramp(OLD, t), "#140C38", 0.24));
  bead(ctx, x, y, r, k, "old", [[0, mix(k, "#FFFFFF", 0.5)], [0.35, k], [0.9, mix(k, "#0A0720", 0.4)], [1, mix(k, "#C9C4FF", 0.3)]], "#04020F", u);
}
function headBall(ctx: Ctx, x: number, y: number, r: number, k: number, u: number): void {
  glow(ctx, x, y, r * 6, "#FFAA00", 0.6 * k);
  glow(ctx, x, y, r * 3.2, "#FFB800", 0.95 * k);
  bead(ctx, x, y, r, "#FFBE2A", "head", [[0, "#FFFFFF"], [0.24, "#FFFFF2"], [0.55, "#FFF586"], [0.84, "#FFBE2A"], [1, "#FF9900"]], null, u);
}
const headR = (v: View): number => Math.min(v.r * 1.4, Math.min(v.cx, v.cy) / 2 + 1.9);
const freshColour = (i: number, bright: number): Rgb => ramp(FRESH, Math.round((i / Math.max(1, bright)) * 20) / 20);

/** How each bead of the tail is drawn at a finish: return false to have it drawn as in play. */
type BeadPaint = (i: number, p: Point) => boolean;
function tail(ctx: Ctx, s: SnakeLoopsState, v: View, paint: BeadPaint | null, safe: boolean): void {
  const { body } = s;
  const bright = snakeLoopBright(s);
  const n = body.length;
  for (let i = n - 1; i > 0; i--) {
    const p = v.at(body[i]!);
    // Finish painters can move a bead away from its original square.
    if (!paint && v.above !== undefined && p.y < v.above) continue;
    if (paint?.(i, p)) continue;
    if (i > bright) {
      const was = ctx.globalAlpha;
      // Protected after a recovery or an empty crossing: faint until it can crash the comet again.
      if (safe) ctx.globalAlpha = was * 0.42;
      dim(ctx, p.x, p.y, Math.min(v.r * 0.95, widest(v) / 2 - 1.4 * v.u), Math.round(((i - bright) / Math.max(1, n - bright - 1)) * 6) / 6, v.u);
      ctx.globalAlpha = was;
    } else lit(ctx, p.x, p.y, v.r, freshColour(i, bright), lerp(1.2, 0.8, i / Math.max(1, bright)), v.u);
  }
}

/* ================================ What just happened ================================ */

const CAPTURE = 34;
const insides = new WeakMap<SnakeLoopMark, number[]>();
function insideOf(mark: SnakeLoopMark): number[] {
  let list = insides.get(mark);
  if (!list) insides.set(mark, (list = [...snakeLoopInside(mark.cells)].flatMap((on, cell) => (on ? [cell] : []))));
  return list;
}
const middle = (v: View, cells: readonly number[]): Point => {
  let x = 0;
  let y = 0;
  for (const c of cells) {
    const p = v.at(c);
    x += p.x / cells.length;
    y += p.y / cells.length;
  }
  return { x, y };
};
/** Under the comet: the loop it closed, full of warm light, its beads turning gold and coming apart from the crossing on. */
function loopUnder(ctx: Ctx, mark: SnakeLoopMark, v: View, k: number): void {
  const u = v.u;
  const took = mark.kind === "capture";
  const inside = insideOf(mark);
  const m = middle(v, inside.length ? inside : mark.cells);
  const fade = 1 - smooth(0.45, 1, k);
  ctx.save();
  ctx.beginPath();
  for (const cell of inside) {
    const p = v.at(cell);
    ctx.rect(p.x - v.cx / 2 - 0.3, p.y - v.cy / 2 - 0.3, v.cx + 0.6, v.cy + 0.6);
  }
  ctx.clip();
  ctx.fillStyle = took ? `rgba(255,140,40,${0.22 * fade})` : `rgba(190,196,230,${0.1 * fade})`;
  ctx.fillRect(0, 0, v.W, v.H);
  if (took) glow(ctx, m.x, m.y, Math.min(100, 26 + 5 * Math.sqrt(inside.length) * 2) * u, "#FF7E2E", 0.6 * fade);
  ctx.restore();
  const n = mark.cells.length;
  if (!took) {
    for (let i = 1; i < n; i++) {
      const p = v.at(mark.cells[i]!);
      glow(ctx, p.x, p.y, v.r * 2.4, "#C9CFEA", 0.34 * fade);
    }
    return;
  }
  for (let i = 1; i < n; i++) {
    const p = v.at(mark.cells[i]!);
    // Whole on the far side the longest; nearest the crossing they come apart first.
    const far = Math.min(i, n - i) / (n / 2);
    const a = clamp(far * 1.25 + 0.7 - 2.1 * k);
    if (a > 0.5) {
      const heat = clamp(1 - k * 1.6);
      glow(ctx, p.x, p.y, v.r * 4.4, "#FFA51E", 0.4 * a);
      lit(ctx, p.x, p.y, v.r * lerp(0.85, 1.02, a), mix("#FFA526", "#FFDC6A", Math.round((0.4 * a + 0.6 * heat) * 6) / 6), 0.5 * a, u);
    } else if (a > 0) {
      const d = 0.16 * (1 - a * 2);
      spark(ctx, p.x + (p.x - m.x) * d, p.y + (p.y - m.y) * d, lerp(2.5, 8, a * 2) * u, "#FFB52E", Math.min(1, a * 3));
    }
  }
}
/** Over the comet: the ring at the crossing, and the stars it took flying in to the head. */
function loopOver(ctx: Ctx, mark: SnakeLoopMark, v: View, k: number, head: Point): void {
  const u = v.u;
  const cross = v.at(mark.cells[0]!);
  if (mark.kind === "empty") {
    shock(ctx, cross.x, cross.y, lerp(8, 26, easeOut(k)) * u, "#C9CFEA", 2 * u, 0.7 * (1 - k));
    return;
  }
  glow(ctx, cross.x, cross.y, 40 * u, "#FFE9A0", 0.6 * (1 - k));
  shock(ctx, cross.x, cross.y, lerp(12, 30, easeOut(k)) * u, "#FFE08A", 2.2 * u, 0.9 * (1 - k));
  // They all meet at the comet, so they share one star's light: the loop stays warm, never white.
  const halo = 1 / (mark.stars.length + mark.golds.length);
  const fly = (cell: number, gold: boolean, i: number) => {
    const p = v.at(cell);
    const t = clamp((k - 0.08 * (i % 5)) / 0.62);
    if (t >= 1) return;
    const e = easeIn(t);
    const x = lerp(p.x, head.x, e);
    const y = lerp(p.y, head.y, e);
    for (let j = 4; j > 0; j--) {
      const b = Math.max(0, easeIn(t - j * 0.055));
      const w = lerp(7, 2.5, j / 4) * u;
      ctx.fillStyle = css(gold ? mix("#FFF3C0", GOLD, j / 4) : mix("#FFFFFF", "#59C8FF", j / 4), (1 - j / 6) * Math.min(1, t * 4));
      ctx.fillRect(lerp(p.x, head.x, b) - w / 2, lerp(p.y, head.y, b) - w / 2, w, w);
    }
    star(ctx, x, y, (gold ? 25 : 21) * u * (1 + 0.25 * Math.sin(Math.PI * t)), gold, 1, halo);
  };
  mark.stars.forEach((cell, i) => fly(cell, false, i));
  mark.golds.forEach((cell, i) => fly(cell, true, i + 2));
}

interface Memo {
  tick: number;
  eaten: number;
  golds: number;
  enclosed: number;
  took: { tick: number; x: number; y: number; gold: boolean } | null;
}
const memos = new WeakMap<object, Memo>();
/** A star eaten by the head itself: a small burst where it was. */
function eaten(ctx: Ctx, s: SnakeLoopsState, v: View, head: Point): void {
  const golds = s.goldsEaten ?? 0;
  let m = memos.get(ctx);
  if (!m || s.tick < m.tick) {
    m = { tick: s.tick, eaten: s.eaten, golds, enclosed: s.lp.enclosed, took: null };
    memos.set(ctx, m);
  }
  if (s.eaten + golds - s.lp.enclosed > m.eaten + m.golds - m.enclosed) m.took = { tick: s.tick, x: head.x / v.W, y: head.y / v.H, gold: golds > m.golds };
  m.tick = s.tick;
  m.eaten = s.eaten;
  m.golds = golds;
  m.enclosed = s.lp.enclosed;
  if (!m.took) return;
  const k = (s.tick - m.took.tick) / 18;
  if (k >= 1) return;
  const x = m.took.x * v.W;
  const y = m.took.y * v.H;
  const col = m.took.gold ? "#FFC24A" : "#8FD0FF";
  shock(ctx, x, y, lerp(9, 27, easeOut(k)) * v.u, col, 2.2 * v.u, 0.9 * (1 - k));
  for (let i = 0; i < 6; i++) {
    const q = (i * TAU) / 6 + 0.35;
    const d = lerp(8, 27 + 7 * hash(i, 2), easeOut(k)) * v.u;
    spark(ctx, x + Math.cos(q) * d, y + Math.sin(q) * d, lerp(6, 2, k) * v.u, col, 1 - k);
  }
}

function board(ctx: Ctx, s: SnakeLoopsState, v: View, end: EndClock | null): void {
  const u = v.u;
  const still = reducedMotion();
  const spin = still ? 0 : s.tick / 90;
  (s.warps ?? []).forEach((cell, i) => {
    const p = v.at(cell);
    if (v.above !== undefined && p.y < v.above) return;
    hole(ctx, p.x, p.y, fitted(v, 30.8 * u), i, i % 2 ? -spin : spin, u);
  });
  // The one it hit is drawn by the finish itself.
  const hit = end?.cause === "rock" ? hitCell(s) : -1;
  for (const cell of s.rocks ?? []) {
    if (cell === hit) continue;
    const p = v.at(cell);
    if (v.above !== undefined && p.y < v.above) continue;
    rock(ctx, p.x, p.y, fitted(v, 24 * u), rockForm(cell));
  }
  for (const cell of [...s.lp.singles, ...s.lp.group]) {
    const p = v.at(cell);
    if (v.above !== undefined && p.y < v.above) continue;
    star(ctx, p.x, p.y, fitted(v, 18 * u));
  }
  if (s.lp.gold >= 0) {
    const p = v.at(s.lp.gold);
    if (v.above === undefined || p.y >= v.above) star(ctx, p.x, p.y, fitted(v, 26 * u), true);
  }
}
function rocksComing(ctx: Ctx, s: SnakeLoopsState, v: View): void {
  const warn = snakeLoopLv(s).warn;
  for (const slot of snakeLoopFalling(s)) {
    const p = v.at(slot.cell);
    incoming(ctx, p.x, p.y, Math.min(v.cx, v.cy) / 2, clamp(1 - (slot.tick - s.tick) / warn), v.u);
  }
  // Just landed: dust off the square.
  const slots = s.rockSlots ?? [];
  for (let i = (s.rockSlot ?? 0) - 1; i >= 0 && s.tick - slots[i]!.tick < 20; i--) {
    const k = (s.tick - slots[i]!.tick) / 20;
    const p = v.at(slots[i]!.cell);
    glow(ctx, p.x, p.y, 34 * v.u, "#FF7A3A", 0.9 * (1 - k));
    shock(ctx, p.x, p.y, lerp(12, 28, easeOut(k)) * v.u, "#FF8A4A", 2 * v.u, 0.8 * (1 - k));
    for (let j = 0; j < 4; j++) puff(ctx, p.x + (j % 2 ? 1 : -1) * lerp(8, 20, easeOut(k)) * v.u, p.y + (j < 2 ? 6 : -4) * v.u, lerp(4, 8, k) * v.u, 0.6 * (1 - k), 0.5, j);
  }
}

/** The square the run ended on: the one ahead, or the head's own where a rock fell on it. */
function hitCell(s: SnakeLoopsState): number {
  return s.rockHit === 2 ? s.body[0]! : snakeLoopAhead(s, s.dir).cell;
}

/* ================================ The finishes ================================ */

/** A spiked burst: red outside, white in the middle. `r` its longest spike. */
function burst(ctx: Ctx, x: number, y: number, r: number, a: number, cols: readonly string[], ray: string, seed: number): void {
  if (a <= 0.01 || r <= 1) return;
  glow(ctx, x, y, r * 1.5, ray, 0.8 * a);
  ctx.save();
  ctx.globalAlpha *= a;
  // Thin needles of light past the spikes.
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 26; i++) {
    const q = (i * TAU) / 26 + 0.1 * hash(i, seed);
    const d = r * (1.2 + 1.15 * hash(i, seed + 1));
    const w = 0.11 + 0.08 * hash(i, seed + 2);
    ctx.fillStyle = css(ray, 0.45);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(q - w) * d * 0.12, y + Math.sin(q - w) * d * 0.12);
    ctx.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d);
    ctx.lineTo(x + Math.cos(q + w) * d * 0.12, y + Math.sin(q + w) * d * 0.12);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  cols.forEach((col, j) => {
    const R = r * (1 - j * 0.24);
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const q = (i * TAU) / 24 + 0.13;
      const d = i % 2 ? R * 0.5 : R * (0.68 + 0.32 * hash(i, seed + 3));
      ctx.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d);
    }
    ctx.fill();
  });
  ctx.restore();
  glow(ctx, x, y, r * 0.75, "#FFFFFF", a);
}

/** The last star is in: gold runs back along the whole tail, the loop is left as rings, and the comet flies on up. */
function winFinish(ctx: Ctx, s: SnakeLoopsState, v: View, t: number): void {
  const u = v.u;
  const mark = s.lp.mark?.kind === "capture" && s.tick - s.lp.mark.tick <= 2 ? s.lp.mark : null;
  const from = v.at(s.body[0]!);
  const loop = mark?.cells ?? [];
  const taken = mark ? [...mark.golds, ...mark.stars][0] : undefined;
  const n = s.body.length;
  const m = loop.length ? middle(v, loop) : from;

  // Gold from the head back.
  const run = easeOut((t - 0.15) / 1.1) * (n + 8);
  tail(ctx, s, v, (i, p) => {
    const lead = run - i;
    if (lead < 0) return false;
    const f = i / Math.max(1, n);
    lit(ctx, p.x, p.y, v.r, lead < 6 ? ramp([...FRESH].reverse(), clamp(lead / 6)) : mix("#FFE46A", "#FFB52E", Math.round(f * 5) / 5), lead < 6 ? 1 : 0.55, u);
    return true;
  }, false);
  // The loop's own beads: lit till the gold passes, then rings that draw in.
  const L = loop.length;
  for (let i = 1; i < L; i++) {
    const p = v.at(loop[i]!);
    const at = 0.2 + (i / L) * 0.85;
    if (t < at) lit(ctx, p.x, p.y, v.r, ramp(FRESH, Math.round(clamp(i / L - (t / at) * 0.5) * 20) / 20), 1, u);
    else {
      const e = clamp((t - at) / 0.2);
      const r = lerp(v.r * 1.1, v.r * 0.55, smooth(1.5, 2.5, t));
      neon(ctx, (c) => c.arc(p.x, p.y, lerp(v.r * 0.6, r, e), 0, TAU), "#FFE46A", 1.7 * u, { a: 0.9, bloom: 0.8 });
    }
  }
  // Rings going out from where the star was.
  for (let i = 0; i < 4; i++) {
    const k = clamp((t - 0.45 - i * 0.24) / 1.35);
    if (k > 0 && k < 1) shock(ctx, m.x, m.y, lerp(4, 215, easeOut(k)) * u, "#FFE08A", 2.3 * u, 0.85 * (1 - k) ** 0.8, 1.45);
  }

  // The way out: across, then up to a place clear of the box.
  const up = v.H * 0.126;
  const side = from.x < v.W * 0.52 ? 1 : -1;
  const to = { x: v.W * 0.54, y: up };
  const bend = { x: clamp(from.x + side * 130 * u, 40 * u, v.W - 40 * u), y: lerp(from.y, up, 0.12) };
  const way = (k: number): Point => {
    const q = clamp(k);
    const a = (1 - q) ** 2;
    const b = 2 * q * (1 - q);
    return { x: from.x * a + bend.x * b + to.x * q * q, y: from.y * a + bend.y * b + to.y * q * q };
  };
  const go = (q: number) => smooth(0.85, 2.05, q);
  const h = way(go(t));
  // What it leaves: long pale streaks and small rings that thin out behind it.
  const streak = (p: Point, a: number, w: number) => {
    if (a <= 0.01) return;
    const len = 176 * u;
    const g = ctx.createLinearGradient(p.x, p.y, p.x - 34 * u, p.y + len);
    g.addColorStop(0, `rgba(255,255,246,${a})`);
    g.addColorStop(0.55, `rgba(255,246,200,${a * 0.85})`);
    g.addColorStop(1, `rgba(255,222,120,${a * 0.2})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.x - w, p.y + 4 * u);
    ctx.lineTo(p.x + w, p.y + 8 * u);
    ctx.lineTo(p.x - 34 * u, p.y + len);
    ctx.fill();
  };
  if (t > 0.86) {
    for (let i = 16; i > 0; i--) {
      const back = t - i * 0.045;
      const p = way(go(back));
      if (Math.hypot(p.x - h.x, p.y - h.y) < 3 * u) continue;
      const a = (1 - i / 17) * 0.42;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      streak(p, a, 7 * u);
      ctx.restore();
      glow(ctx, p.x, p.y, 26 * u, "#FFD84A", a);
      neon(ctx, (c) => c.arc(p.x, p.y, lerp(9, 4, i / 16) * u, 0, TAU), "#FFE96A", 1.4 * u, { a: 1 - i / 17, bloom: 0.6 });
    }
  }
  const ball = clamp(t / 0.2);
  streak(h, 0.95 * ball, 12 * u);
  // It swells as the last star reaches it and burns down as it comes to rest.
  const flare = smooth(0.45, 0.85, t) * (1 - smooth(1.75, 2.35, t));
  glow(ctx, h.x, h.y, 150 * u, "#FFB01E", 0.85 * flare);
  glow(ctx, h.x, h.y, 74 * u, "#FFD96A", 0.9 * ball);
  glow(ctx, h.x, h.y, 42 * u, "#FFFFFF", lerp(0.85, 1.2, flare) * ball);
  if (flare > 0.01) starburst(ctx, h.x, h.y, 118 * u * flare, 0.95 * Math.min(1, flare * 1.5), "#FFD27A");
  star(ctx, h.x, h.y, lerp(32, 86, flare) * u * lerp(0.5, 1, ball), true);
  // The captured star comes to the head.
  if (taken !== undefined && t < 0.85) {
    const p = v.at(taken);
    const k = smooth(0.25, 0.85, t);
    star(ctx, lerp(p.x, from.x, k), lerp(p.y, from.y, k), lerp(26, 46, Math.sin(Math.min(1, k * 1.2) * Math.PI * 0.6)) * u, true);
  }
  // And a mark stays where it set off.
  if (t > 1.5) star(ctx, from.x, from.y, 20 * u, true, smooth(1.5, 1.9, t));
}

/** The rock it hit goes white hot and space cracks open all round it; the front of the tail burns away. */
function rockFinish(ctx: Ctx, s: SnakeLoopsState, v: View, t: number): void {
  const u = v.u;
  const cell = hitCell(s);
  const p = v.at(cell);
  const gone = clamp((t - 0.2) / 1.9) * 4.2;
  // What is left keeps its run of colour, yellow at the front: the light goes down it as it shortens.
  const run = 10 * smooth(0.1, 0.7, t);
  tail(ctx, s, v, (i, b) => {
    const k = gone - (i - 1);
    if (k <= 0) {
      const j = Math.max(0, i - 1 - Math.floor(gone));
      if (j >= run && i > snakeLoopBright(s)) return false;
      lit(ctx, b.x, b.y, v.r, freshColour(Math.min(10, j), 10), lerp(1.2, 0.8, Math.min(1, j / 10)), v.u);
      return true;
    }
    if (k < 1) {
      lit(ctx, b.x, b.y, v.r * (1 - k * 0.6), "#FFF3C0", 1 - k, u);
    }
    return true;
  }, false);
  if (t < 0.12 && s.rockHit !== 2) {
    const h = v.at(s.body[0]!);
    const k = t / 0.12;
    headBall(ctx, lerp(h.x, p.x, k * 0.6), lerp(h.y, p.y, k * 0.6), headR(v), 1, u);
  }
  const N = 13;
  const seed = cell + 5;
  // At a side impact let more of the fracture fan travel into the board.
  // The two outermost rays still meet the edge at the actual impact.
  const edge = 1 - smooth(0, 110 * u, Math.min(p.x, v.W - p.x));
  const inward = p.x < v.W / 2 ? 0 : Math.PI;
  for (let i = 0; i < N; i++) {
    const spoke = (i + 0.25 + 0.5 * hash(i, seed)) / N - 0.5;
    const q0 = inward + spoke * TAU * (1 - 0.38 * edge);
    const far = (190 + 150 * hash(i, seed + 1)) * u;
    const grown = easeOut((t - 0.5 - 0.12 * hash(i, seed + 2)) / 1.25) * far;
    if (grown < 6 * u) continue;
    const z = rng(seed * 31 + i);
    const pts: Point[] = [p];
    let q = q0;
    let at: Point = p;
    let left = grown;
    while (left > 0) {
      const d = Math.min(left, (24 + 26 * z()) * u);
      q = q0 + (z() - 0.5) * 1.25;
      at = { x: at.x + Math.cos(q) * d, y: at.y + Math.sin(q) * d };
      pts.push(at);
      left -= d;
    }
    neon(ctx, (c) => pts.forEach((o, j) => (j ? c.lineTo(o.x, o.y) : c.moveTo(o.x, o.y))), "#FF9A5A", lerp(2.6, 1.9, smooth(1.4, 2.4, t)) * u, { core: "#FFE0B8", a: 0.92, bloom: 0.8 });
  }
  const hot = 1 - smooth(1.3, 2.6, t);
  const boom = easeOut(t / 0.45);
  rock(ctx, p.x, p.y, fitted(v, 24 * u) * lerp(1, 1.12, hot), rockForm(cell));
  if (t < 1.35) {
    const a = 1 - smooth(0.75, 1.35, t);
    burst(ctx, p.x, p.y, lerp(10, 92, boom) * u, a, ["#F0402A", "#FF8A2A", "#FFD23A", "#FFF6C0"], "#FF8A4A", 11);
  }
  const ring = clamp(t / 1.35);
  if (ring < 1) shock(ctx, p.x, p.y, lerp(14, 158, easeOut(ring * 1.25)) * u, "#FFA05A", 3 * u, 0.95 * (1 - smooth(0.55, 1, ring)));
  if (hot > 0.01) starburst(ctx, p.x, p.y, 62 * u * lerp(0.7, 1, hot), hot, "#FFC48A");
  glow(ctx, p.x, p.y, 44 * u, "#FF8A4A", 0.35);
}

/** The tail it hit takes the charge: a pink line runs both ways along it while violet orbits swing out and fade. */
function tailFinish(ctx: Ctx, s: SnakeLoopsState, v: View, t: number): void {
  const u = v.u;
  const { body } = s;
  const cell = hitCell(s);
  const p = v.at(cell);
  const at = Math.max(1, body.lastIndexOf(cell));
  const n = body.length;
  tail(ctx, s, v, null, false);
  if (t < 0.12) {
    const h = v.at(body[0]!);
    headBall(ctx, lerp(h.x, p.x, (t / 0.12) * 0.6), lerp(h.y, p.y, (t / 0.12) * 0.6), headR(v), 1, u);
  } else glow(ctx, p.x, p.y, 30 * u, GOLD, 0.6);

  for (let i = 0; i < 3; i++) {
    const k = clamp((t - 0.55 - i * 0.16) / 1.0);
    const a = (1 - smooth(1.75 + i * 0.12, 2.45, t)) * Math.min(1, k * 4);
    if (a <= 0.01) continue;
    const R = lerp(20, 168 - i * 34 * (1 - smooth(1.2, 1.9, t)), easeOut(k)) * u;
    for (const side of [1, -1]) neon(ctx, (c) => c.ellipse(p.x, p.y, R, R * 0.44, side * 0.62, 0, TAU), "#A98BFF", 2.5 * u, { a: 0.95 * a });
  }

  // The charge: from the hit back along the old tail to its end, and forward along it towards the head.
  const reach = easeOut((t - 0.25) / 1.75) * Math.max(at, n - at);
  const line = (dir: 1 | -1, from: number, last: number) => {
    const pts: Point[] = [];
    let cut: Point | null = null;
    for (let d = 0; ; d++) {
      const i = from + dir * d;
      if (dir > 0 ? i > last : i < last) break;
      if (d > reach) break;
      pts.push(v.at(body[i]!));
      const next = body[i + dir];
      if (next !== undefined && d + 1 > reach) {
        const a = v.at(body[i]!);
        const b = v.at(next);
        if (Math.hypot(a.x - b.x, a.y - b.y) < v.cx + v.cy) cut = { x: lerp(a.x, b.x, reach - d), y: lerp(a.y, b.y, reach - d) };
      }
    }
    if (cut) pts.push(cut);
    if (pts.length < 2) return;
    neon(ctx, (c) => {
      pts.forEach((o, j) => {
        const b = pts[j - 1];
        // Edges and wormholes break the line.
        if (!b || Math.hypot(o.x - b.x, o.y - b.y) > v.cx + v.cy) c.moveTo(o.x, o.y);
        else c.lineTo(o.x, o.y);
      });
    }, "#FF5AA8", 3.6 * u, { core: "#FFE0EE", a: 0.95 });
    const tip = pts[pts.length - 1]!;
    if (t < 1.95) starburst(ctx, tip.x, tip.y, 26 * u, 0.95 * (1 - smooth(1.7, 1.95, t)), "#FF9AD0");
  };
  if (t > 0.25) {
    line(1, at, n - 1);
    line(-1, at, 0);
  }
  if (t < 1.4) {
    const a = 1 - smooth(0.85, 1.4, t);
    burst(ctx, p.x, p.y, lerp(9, 78, easeOut(t / 0.55)) * u, a, ["#FF4F8A", "#FF6A3A", "#FFC23A", "#FFF6C0"], "#FF5AB0", 23);
  }
  const ring = clamp(t / 1.45);
  if (ring < 1) shock(ctx, p.x, p.y, lerp(10, 126, easeOut(ring * 1.2)) * u, "#FF6AA0", 3 * u, 0.95 * (1 - smooth(0.6, 1, ring)));
  const hot = clamp(t / 0.3) * lerp(1, 0.55, smooth(1.6, 2.6, t));
  starburst(ctx, p.x, p.y, 66 * u * hot, hot, "#FFC0E0");
}

/** Time: a cold front runs down the tail, spirals wind out of the stars and every star left closes up. */
function timeFinish(ctx: Ctx, s: SnakeLoopsState, v: View, t: number): void {
  const u = v.u;
  const { body } = s;
  const n = body.length;
  const head = v.at(body[0]!);
  const front = easeOut((t - 0.12) / 1.75) * (n + 5);
  const bright = snakeLoopBright(s);
  const heart = s.lp.gold >= 0 ? v.at(s.lp.gold) : head;

  // Bubbles on the stars still standing: they open, then draw in to a small ring.
  s.lp.singles.forEach((cell, i) => {
    const p = v.at(cell);
    const open = easeOut((t - 0.3 - i * 0.05) / 0.75);
    const shut = smooth(1.55, 2.4, t);
    const r = lerp(43 * open, 9, shut) * u;
    if (open <= 0.02) return;
    glow(ctx, p.x, p.y, r * 1.1, "#9A8CFF", 0.75 * open * (1 - shut));
    neon(ctx, (c) => c.ellipse(p.x, p.y, r, r * lerp(0.62, 0.86, shut), 0.75, 0, TAU), "#6FD0FF", 2.1 * u, { a: 0.9 });
  });
  // Two spirals, cold blue and the last of the gold.
  const wind = easeOut((t - 0.35) / 1.5);
  const gone = 1 - smooth(1.75, 2.5, t);
  if (wind > 0.01 && gone > 0.01) {
    for (const [phase, col, k] of [[0, "#6FD0FF", 1], [Math.PI, "#FFC46A", 0.78]] as const) {
      neon(ctx, (c) => {
        const turns = 2.1 * TAU * k;
        for (let i = 0; i <= 72; i++) {
          const f = (i / 72) * wind;
          const q = phase + f * turns + t * 0.5;
          const d = 235 * u * f ** 1.35 * k;
          if (i) c.lineTo(heart.x + Math.cos(q) * d, heart.y + Math.sin(q) * d);
          else c.moveTo(heart.x, heart.y);
        }
      }, col, 2.4 * u, { a: 0.85 * gone });
    }
  }
  const ice = (i: number, p: Point): boolean => {
    const k = front - i;
    if (k <= 0) return false;
    const was = i > bright;
    const col = was ? mix("#7FD8FF", "#4FB4F0", Math.round((i / n) * 4) / 4) : ramp(["#FFFFF0", "#F0FFFA", "#D8F6FF", "#B8E8FF"], Math.round((i / Math.max(1, bright)) * 6) / 6);
    lit(ctx, p.x, p.y, v.r, col, was ? 0.85 : 1.25, u);
    if (k < 7) neon(ctx, (c) => c.arc(p.x, p.y, v.r * lerp(1.7, 1, k / 7), 0, TAU), "#6FD8FF", 2 * u, { a: 1 - k / 7 });
    else if (was) neon(ctx, (c) => c.arc(p.x, p.y, v.r * 1.02, 0, TAU), "#5FC8FF", 1.2 * u, { a: 0.7, core: null, bloom: 0.6 });
    return true;
  };
  tail(ctx, s, v, ice, false);
  if (!ice(0, head)) headBall(ctx, head.x, head.y, headR(v), 1, u);
}

/* ================================ The frame ================================ */

export function drawMeteorLoops(ctx: Ctx, state: SnakeState, size: FootSize, saved = false): void {
  const s = state as SnakeLoopsState;
  const v = meteorBoard(size.width, size.height + (size.foot ?? 0), size.foot);
  const { W, H, u } = v;
  const over = s.dead || s.tick >= SNAKE_RUN_TICKS || Boolean(s.lp.done);
  const outcome = saved && over ? scoreOutcome(snakeLoopsScore(s), !s.dead ? "clock" : s.rockHit ? "rock" : "tail") : undefined;
  const end = endClock("snake", over, FINISH_S, outcome);
  if (size.strip) v.above = size.height - 2 - Math.max(6 * headR(v), 1.5 * widest(v));
  const head = v.at(s.body[0]!);
  const mark = s.lp.mark;
  const age = mark ? s.tick - mark.tick : 9_999;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  sky(ctx, v);
  const all = snakeLoopLv(s).recoveries;
  const crashed = mark?.kind === "crash" && !s.dead ? age / 34 : 1;
  sidePanel(size, () => [
    ["STARS", `${Math.min(LOOP_STARS_FULL, s.eaten)}/${LOOP_STARS_FULL}`, "main"],
    ["GOLD", `${Math.min(LOOP_GOLDS_FULL, s.goldsEaten ?? 0)}/${LOOP_GOLDS_FULL}`],
    ["LOOP", Math.min(LOOP_ENCLOSE_POINTS, s.lp.enclosed)],
    ["SAVE", s.grace ?? 0],
  ]);
  // A computer lists the shields in its side panel instead.
  if (!size.strip && hudInWorld()) shields(ctx, s.grace ?? 0, all, u, reducedMotion() ? 1 : crashed);
  board(ctx, s, v, end);

  if (end) {
    if (end.won) winFinish(ctx, s, v, end.t);
    else if (end.cause === "rock") rockFinish(ctx, s, v, end.t);
    else if (end.cause === "tail") tailFinish(ctx, s, v, end.t);
    else timeFinish(ctx, s, v, end.t);
    if (!size.strip) banked(ctx, W, H, end, (H + 52) * 0.874 - 52);
    ctx.restore();
    return;
  }

  const looped = mark && (mark.kind === "capture" || mark.kind === "empty") && age < CAPTURE ? age / CAPTURE : 1;
  if (mark && looped < 1) loopUnder(ctx, mark, v, looped);
  const held = snakeStunned(s);
  const safe = s.lp.safe > 0 || held;
  tail(ctx, s, v, null, safe);
  rocksComing(ctx, s, v);
  if (v.above === undefined || head.y >= v.above) headBall(ctx, head.x, head.y, headR(v), arcadeReducedEffects() ? 0.8 : 1, u);
  if (safe && !s.dead) {
    // The shield round the head while nothing in the tail can crash it.
    const beat = reducedMotion() ? 0 : Math.sin(s.tick / 5);
    neon(ctx, (c) => c.arc(head.x, head.y, (17.5 + beat) * u, 0, TAU), "#7FE9FF", 1.8 * u, { a: held ? 1 : 0.55 });
  }
  if (mark && looped < 1) loopOver(ctx, mark, v, looped, head);
  if (mark && (mark.kind === "wrap" || mark.kind === "warp") && age < 20) {
    const k = age / 20;
    const pair = mark.kind === "warp" ? (s.warps ?? []).findIndex((cell) => cell === mark.cells[1]) >> 1 : -1;
    const col = pair >= 0 ? PAIRS[pair % PAIRS.length]![0] : "#BFD8FF";
    for (const cell of mark.cells) {
      const p = v.at(cell);
      shock(ctx, p.x, p.y, lerp(8, 27, easeOut(k)) * u, col, 2.4 * u, 0.95 * (1 - k));
      glow(ctx, p.x, p.y, 40 * u, col, 0.8 * (1 - k));
    }
  }
  if (mark?.kind === "crash" && !s.dead && age < 30) {
    const k = age / 30;
    const ahead = v.at(snakeLoopAhead(s, s.dir).cell);
    const x = (head.x + ahead.x) / 2;
    const y = (head.y + ahead.y) / 2;
    if (Math.hypot(ahead.x - head.x, ahead.y - head.y) < v.cx + v.cy) {
      starburst(ctx, x, y, 44 * u * (1 - k), 1 - k, "#FFB08A");
      shock(ctx, x, y, lerp(10, 58, easeOut(k)) * u, "#FF586A", 3 * u, 1 - k);
    } else shock(ctx, head.x, head.y, lerp(10, 58, easeOut(k)) * u, "#FF586A", 3 * u, 1 - k);
  }
  if (!size.strip) eaten(ctx, s, v, head);
  ctx.restore();
}

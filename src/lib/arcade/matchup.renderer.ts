import { banked, progress, strategyStats } from "./strategyFrame.renderer";
/**
 * Matchup art pass and swap tween. Render only: reads MatchupState and never
 * mutates it. Gems sit on the sim's cell centres at the sim's symbol radius;
 * each colour keeps its own cut so shapes stay distinguishable. The six-goal board uses
 * gemLayout for both drawing and input at the mounted size.
 */
import { pearlCutPoints } from "./matchupPearl.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { fxAmount, fxMemory, strategyFx } from "./strategyFx";
import { strategyArtVersion, strategyImage } from "./strategyArt";
import type { CanvasSize } from "./engine";
import { CUT_FINISH_MS, cutLayout, drawCutFinish, drawCutScene, drawCutSelection, drawCutSwap } from "./matchupCut.renderer";
import { arcadeFx } from "./arcadeFx.renderer";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { MATCHUP_FX, fxSpecAt } from "./arcadeFxGames.renderer";
import type { SoundId } from "@/lib/fx/manifest";
import {
  matchupGame, matchupIndex, matchupShowHint, matchupTransform, matchupCellAt, matchupStdScore,
  MATCHUP_BOARD_W, MATCHUP_BOARD_X, MATCHUP_BOARD_Y, MATCHUP_BOMB, MATCHUP_CELL_PX,
  MATCHUP_CLEAR_MS, MATCHUP_COLOURS, MATCHUP_CROSS, MATCHUP_DETONATE_MS, MATCHUP_DROP_MS, MATCHUP_GOLD,
  MATCHUP_NEXT_H, MATCHUP_NEXT_Y, MATCHUP_QUEUE_LEN, MATCHUP_ROWS, MATCHUP_SIZE, MATCHUP_STAR,
  MATCHUP_SYMBOL_PCT, MATCHUP_TEXT, MATCHUP_JACKPOT, MATCHUP_WORLD_H, MATCHUP_WORLD_W, matchupIsJackpot, matchupPending, matchupStepTiming,
  matchupHintSwap, matchupRowsOf, matchupWorldH, MATCHUP_TREASURE, MATCHUP_V9_BOARD_H, MATCHUP_V9_PANEL_Y, matchupTreasuresOf, MATCHUP_V11_GOAL_LEVELS, matchupGoalsMet, MATCHUP_V12_GOALS,
  matchupBusy, matchupDrawStone, matchupV16RulesOf, MATCHUP_STONE,
  matchupGemColour, matchupGemShape, matchupKindOfColour, matchupGoalsOf,
  type MatchupAnimStep, type MatchupState,
} from "./matchup";
import { artHash, reducedMotion } from "./art.renderer";
import { sceneBelow, sceneFill, sceneSides, type ArenaSceneView } from "./arenaScene.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { successHud } from "./success.renderer";
import { hudInWorld, noteHud } from "./hudPlacement";

/** Nine frames at 60 Hz, independent of simulation ticks. */
export const MATCHUP_SWAP_MS = 150;
const RADIUS = (MATCHUP_CELL_PX * MATCHUP_SYMBOL_PCT) / 200;

/**
 * The board this frame draws (matchupRev 9: ten rows in a 390 × 720 world; eight in 390 × 560 before it). Set
 * from the state at the start of every draw call; render only.
 */
interface BoardLayout { rows: number; boardH: number; worldH: number }
const layoutOf = (rows: number, worldH: number): BoardLayout => ({ rows, boardH: rows * MATCHUP_CELL_PX, worldH });
const LAYOUT_8 = layoutOf(MATCHUP_ROWS, MATCHUP_WORLD_H);
let L: BoardLayout = LAYOUT_8;
/** Whether the frame being drawn is matchupRev 12's (its HUD pills and the grown board). */
let SIX = false;
function useLayout(state: MatchupState): void {
  const rows = matchupRowsOf(state.cells);
  // matchupRev 16: eight rows in the taller world.
  if (state.queue16) L = L.rows === rows && L.worldH === matchupWorldH(state) ? L : layoutOf(rows, matchupWorldH(state));
  else L = rows === MATCHUP_ROWS ? LAYOUT_8 : L.rows === rows ? L : layoutOf(rows, matchupWorldH(state));
  SIX = Boolean(state.six);
}

/**
 * One layout for the board, moving pieces, callouts, keyboard cursor and inverse pointer mapping. The board is ten rows'
 * height; matchupRev 16's eight rows sit at its foot, its previews in the two rows above (`rows`).
 */
export function gemLayout({ width, height }: CanvasSize, rows = 10) {
  // matchupRev 16's eight rows: the signed look's own layout (matchupCut.renderer.ts).
  if (rows === MATCHUP_ROWS) {
    const g = cutLayout({ width, height });
    return { goalCentre: g.goals.h * 0.4, x: g.x, y: g.y, w: g.w, h: g.h, strip: g.goals.y - (g.y + g.h * MATCHUP_ROWS), goals: g.goals.h };
  }
  const unit = Math.min(1, width / 320, height / 540);
  const head = 52 * unit,
    strip = 34 * unit,
    goals = (height > 690 ? 74 : 64) * unit;
  const spare = height - head - strip - goals;
  const w = Math.floor(Math.min((width - (width < 340 ? 4 : 8) * unit) / MATCHUP_SIZE, spare / 10));
  const h = Math.floor(Math.min(spare / 10, w * 1.25));
  // Keep the original goal centre when it fits. In a tall row constrain it
  // to the icon band, clear of the count. Sparks and icons use the same point.
  const panelOffset = MATCHUP_V9_PANEL_Y + 47 - (MATCHUP_BOARD_Y + MATCHUP_V9_BOARD_H);
  const goalCentre = Math.max(goals*.3,Math.min(goals*.37,panelOffset*h/MATCHUP_CELL_PX-strip));
  return {
    goalCentre,
    x: Math.round((width - w * MATCHUP_SIZE) / 2),
    y: head + Math.floor((spare - h * 10) / 2) + (10 - rows) * h,
    w,
    h,
    strip,
    goals,
  };
}
function withSixZoom(ctx: CanvasRenderingContext2D, size: CanvasSize, draw: () => void): void {
  if (!SIX) return draw();
  const { scale, offsetX, offsetY } = matchupTransform(size, L.worldH);
  const layout = gemLayout(size, L.rows);
  const { x, y, w, h } = layout;
  gemBoard.set(ctx,layout);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / (MATCHUP_CELL_PX * scale), h / (MATCHUP_CELL_PX * scale));
  ctx.translate(-offsetX - MATCHUP_BOARD_X * scale, -offsetY - MATCHUP_BOARD_Y * scale);
  gemAspect.set(ctx, w / h);
  try {
    draw();
  } finally {
    gemAspect.delete(ctx);
    gemBoard.delete(ctx);
    ctx.restore();
  }
}
export function matchupCellAtShown(
  size: CanvasSize,
  x: number,
  y: number,
  rows: number,
  worldH: number,
  six: boolean,
): { row: number; col: number } | null {
  if (!six) return matchupCellAt(size, x, y, rows, worldH);
  const g = gemLayout(size, rows);
  const row = Math.floor((y - g.y) / g.h),
    col = Math.floor((x - g.x) / g.w);
  return row >= 0 && row < rows && col >= 0 && col < MATCHUP_SIZE ? { row, col } : null;
}
const SPECIAL_WHITE = "#FFFFFF";
const BOMB_OUTLINE = "#D5D7DF";

export interface MatchupSwapTween {
  before: MatchupState;
  a: number;
  b: number;
  rejected: boolean;
  startedAt: number;
}

export function matchupSwapProgress(elapsedMs: number, rejected: boolean): number {
  const leg = Math.max(0, Math.min(rejected ? 2 : 1, elapsedMs / MATCHUP_SWAP_MS));
  const p = leg <= 1 ? leg : 2 - leg;
  return p * p * (3 - 2 * p);
}

/** Start offsets (ms after the swap tween) of each cascade step's clear. */
export function matchupStepOffsets(steps: readonly MatchupAnimStep[]): number[] {
  const out: number[] = [];
  let at = 0;
  for (const step of steps) {
    out.push(at);
    at += MATCHUP_CLEAR_MS + Math.max(1, step.ticks) * MATCHUP_DROP_MS;
  }
  return out;
}

/** Sound for each cascade step: the special that went off, else the match chime. */
export function matchupStepSound(step: MatchupAnimStep): SoundId {
  const kinds = new Set<number>();
  for (const index of step.detonated) {
    const kind = step.before[index] ?? -1;
    if (kind === MATCHUP_BOMB || kind === MATCHUP_CROSS || kind === MATCHUP_STAR) kinds.add(kind);
    if (matchupIsJackpot(kind)) kinds.add(MATCHUP_JACKPOT);
  }
  if (kinds.has(MATCHUP_JACKPOT)) return "matchup.jackpotBlast";
  if (kinds.has(MATCHUP_BOMB)) return "arc_gem_bomb";
  if (kinds.has(MATCHUP_STAR)) return "arc_gem_star";
  if (kinds.has(MATCHUP_CROSS)) return "arc_gem_zap";
  return "arc_gem_match";
}

/* ================================ Gems ================================ */

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Outline points for each cut, matching the sim's symbol silhouettes. */
function cutPoints(shape: string, cx: number, cy: number, r: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const ring = (n: number, rot: number, rr: (k: number) => number) => {
    for (let k = 0; k < n; k++) {
      const a = rot + (k / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rr(k), cy + Math.sin(a) * rr(k)]);
    }
  };
  if (shape === "circle") ring(10, -Math.PI / 2, () => r);
  else if (shape === "square") {
    const s = r * 0.88;
    const c = s * 0.32;
    pts.push([cx - s + c, cy - s], [cx + s - c, cy - s], [cx + s, cy - s + c], [cx + s, cy + s - c],
      [cx + s - c, cy + s], [cx - s + c, cy + s], [cx - s, cy + s - c], [cx - s, cy - s + c]);
  } else if (shape === "triangle") pts.push([cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8]);
  else if (shape === "diamond") pts.push([cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]);
  else if (shape === "star") ring(10, -Math.PI / 2, (k) => (k % 2 === 0 ? r : r * 0.45));
  else if (shape === "heart") {
    // matchupRev 13 Expert's seventh gem: a heart (the classic parametric curve), inside the symbol's square.
    for (let k = 0; k < 20; k++) {
      const t = (k / 20) * Math.PI * 2;
      const hx = 16 * Math.sin(t) ** 3;
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([cx + ((hx * 0.95) / 16) * r, cy + (((hy - 2.5) * 0.95) / 16) * r]);
    }
  } else if (shape === "pearl") pts.push(...pearlCutPoints(cx, cy, r)); // D6's eighth gem (matchupPearl.renderer.ts).
  else ring(6, -Math.PI / 2, () => r);
  return pts;
}

function pathOf(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function facetedGem(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, cx: number, cy: number, r: number, colour: string): void {
  const body = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  body.addColorStop(0, colour);
  body.addColorStop(0.5, colour);
  body.addColorStop(1, shade(colour, -0.2));
  ctx.save();
  pathOf(ctx, pts);
  ctx.clip();
  ctx.fillStyle = body;
  ctx.fill();
  // Table facet and spokes.
  const inner = pts.map(([x, y]) => [cx + (x - cx) * 0.52, cy + (y - cy) * 0.52 - r * 0.06] as [number, number]);
  ctx.strokeStyle = shade(colour, -0.25);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    ctx.moveTo(x, y);
    const point = inner[i];
    if (point) ctx.lineTo(point[0], point[1]);
  });
  ctx.stroke();
  pathOf(ctx, inner);
  ctx.fillStyle = colour;
  ctx.fill();
  // Darker base edge and a crisp rim.
  pathOf(ctx, pts);
  ctx.strokeStyle = shade(colour, -0.6);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  gemGlint(ctx, pts, cx, cy, r);
  ctx.restore();
}

/** Flat table and bevel planes: fixed per cut, with three own-colour shades (the polish plan's C2.1, Joe, 20 Nov 2026: the old flat cut again). */
function flatGem(ctx: CanvasRenderingContext2D, shape: string, cx: number, cy: number, r: number, colour: string): void {
  const pts = cutPoints(shape, cx, cy, r);
  const inner = pts.map(([x, y]) => [cx + (x - cx) * 0.52, cy + (y - cy) * 0.52 - r * 0.1] as [number, number]);
  const lx = -0.55, ly = -0.83;
  ctx.save();
  pathOf(ctx, pts);
  ctx.clip();
  ctx.fillStyle = shade(colour, -0.45);
  pathOf(ctx, pts);
  ctx.fill();
  let best = -2;
  let bestK = 0;
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k]; const b = pts[(k + 1) % pts.length];
    const ia = inner[k]; const ib = inner[(k + 1) % inner.length];
    if (!a || !b || !ia || !ib) continue;
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
    const len = Math.hypot(mx, my) || 1;
    const lit = (mx / len) * lx + (my / len) * ly;
    if (lit > best) { best = lit; bestK = k; }
    const outer = shade(colour, lit > 0 ? 0.5 * lit : 0.62 * lit);
    const innerC = shade(colour, lit > 0 ? 0.3 * lit + 0.05 : 0.35 * lit);
    const g = ctx.createLinearGradient(cx + mx, cy + my, cx + mx * 0.5, cy + my * 0.5);
    g.addColorStop(0, outer);
    g.addColorStop(1, innerC);
    ctx.fillStyle = g;
    pathOf(ctx, [a, b, ib, ia]);
    ctx.fill();
  }
  // The table: light refracted round its edge, deeper at its heart.
  const tcx = cx, tcy = cy - r * 0.1;
  const table = ctx.createRadialGradient(tcx - r * 0.08, tcy - r * 0.08, 0, tcx, tcy, r * 0.55);
  table.addColorStop(0, shade(colour, -0.12));
  table.addColorStop(0.55, colour);
  table.addColorStop(1, shade(colour, 0.32));
  ctx.fillStyle = table;
  pathOf(ctx, inner);
  ctx.fill();
  // Facet edges: thin lighter lines, never a glowing outline (stage 12 N3: crisper, 0.7 at 0.7 px, was 0.55 at 0.6).
  ctx.strokeStyle = shade(colour, 0.4);
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k]; const b = inner[k];
    if (!a || !b) continue;
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  }
  ctx.stroke();
  pathOf(ctx, inner); ctx.stroke();
  ctx.globalAlpha = 1;
  // A crisp specular strip on the most lit facet.
  const a = pts[bestK], b = pts[(bestK + 1) % pts.length], ia = inner[bestK], ib = inner[(bestK + 1) % inner.length];
  if (a && b && ia && ib) {
    const mid = (p: [number, number], q: [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    pathOf(ctx, [mid(a, ia, 0.22), mid(b, ib, 0.22), mid(b, ib, 0.42), mid(a, ia, 0.42)]);
    ctx.fill();
  }
  pathOf(ctx, pts);
  ctx.strokeStyle = shade(colour, -0.55);
  ctx.lineWidth = 1;
  ctx.stroke();
  gemGlint(ctx, pts, cx, cy, r);
  ctx.restore();
}

/**
 * Polish G: a lit upper-left rim, a shaded lower-right rim and a small white
 * glint on the table, all inside the cut's own outline (the caller clips to it).
 */
function gemGlint(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, cx: number, cy: number, r: number): void {
  ctx.save();
  pathOf(ctx, pts);
  ctx.clip();
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.6;
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, "rgba(255,255,255,0.55)");
  rim.addColorStop(0.45, "rgba(255,255,255,0)");
  rim.addColorStop(0.6, "rgba(0,0,0,0)");
  rim.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.strokeStyle = rim;
  pathOf(ctx, pts.map(([x, y]) => [cx + (x - cx) * 0.9, cy + (y - cy) * 0.9] as [number, number]));
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  const gx = cx - r * 0.28, gy = cy - r * 0.34, g = r * 0.2;
  ctx.beginPath();
  ctx.moveTo(gx, gy - g);
  ctx.lineTo(gx + g * 0.3, gy - g * 0.3);
  ctx.lineTo(gx + g, gy);
  ctx.lineTo(gx + g * 0.3, gy + g * 0.3);
  ctx.lineTo(gx, gy + g);
  ctx.lineTo(gx - g * 0.3, gy + g * 0.3);
  ctx.lineTo(gx - g, gy);
  ctx.lineTo(gx - g * 0.3, gy - g * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.arc(cx + r * 0.3, cy + r * 0.22, r * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One gem centred on (cx, cy) at the sim's symbol radius (vector; the game icon paints it at its real size). */
export function paintMatchupGem(ctx: CanvasRenderingContext2D, kind: number, cx: number, cy: number, radius: number, time = 0): void {
  ctx.save();
  // Includes special fuse details: never exceed the symbol's bounds.
  ctx.beginPath();
  ctx.rect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.clip();
  if (kind === MATCHUP_BOMB) {
    const pts = cutPoints("hexagon", cx, cy + radius * 0.06, radius * 0.86);
    facetedGem(ctx, pts, cx, cy + radius * 0.06, radius * 0.86, "#2A2A33");
    pathOf(ctx, pts);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = BOMB_OUTLINE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
    const pulse = 0.65 + 0.35 * Math.sin(time * 8);
    const spark = ctx.createRadialGradient(cx + radius * 0.55, cy - radius * 0.72, 0, cx + radius * 0.55, cy - radius * 0.72, radius * 0.5);
    spark.addColorStop(0, `rgba(255,220,120,${pulse})`);
    spark.addColorStop(0.4, `rgba(255,120,40,${0.7 * pulse})`);
    spark.addColorStop(1, "rgba(255,80,20,0)");
    ctx.strokeStyle = "#B88A4A";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + radius * 0.2, cy - radius * 0.6);
    ctx.quadraticCurveTo(cx + radius * 0.3, cy - radius * 0.95, cx + radius * 0.55, cy - radius * 0.72);
    ctx.stroke();
    ctx.fillStyle = spark;
    ctx.beginPath();
    ctx.arc(cx + radius * 0.55, cy - radius * 0.72, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === MATCHUP_CROSS) {
    const pts = cutPoints("square", cx, cy, radius);
    facetedGem(ctx, pts, cx, cy, radius, SPECIAL_WHITE);
    ctx.fillStyle = shade(MATCHUP_GOLD, -0.55);
    const w = radius * 0.22;
    ctx.fillRect(cx - radius * 0.85, cy - w / 2, radius * 1.7, w);
    ctx.fillRect(cx - w / 2, cy - radius * 0.85, w, radius * 1.7);
  } else if (matchupIsJackpot(kind)) {
    // Jackpot (matchupRev 2): a round brilliant in its colour inside a rainbow rim, a white star at its heart.
    const colour = matchupGemColour(matchupKindOfColour(kind - MATCHUP_JACKPOT)) ?? MATCHUP_GOLD;
    MATCHUP_COLOURS.forEach((rim, i) => {
      const a0 = -Math.PI / 2 + (i * Math.PI * 2) / MATCHUP_COLOURS.length;
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, a0, a0 + (Math.PI * 2) / MATCHUP_COLOURS.length);
      ctx.closePath();
      ctx.fill();
    });
    const pts = cutPoints("circle", cx, cy, radius * 0.74);
    facetedGem(ctx, pts, cx, cy, radius * 0.74, colour);
    ctx.fillStyle = SPECIAL_WHITE;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 4;
      const d = k % 2 === 0 ? radius * 0.42 : radius * 0.14;
      ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = SPECIAL_WHITE;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 0.8, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === MATCHUP_TREASURE) {
    // The treasure (the Strategy overhaul, 15 Nov 2026; look only, every revision): a treasure chest, never a gem's cut,
    // so it reads at once: a domed lid and a deep box in dark cherry wood, shiny bronze bands and lock plate (the
    // treasure's bronze since 27 Oct 2026) and a soft warm glint on the lid. Drawn inside the cell's square (the clip above).
    const w = radius * 1.84;
    const left = cx - w / 2;
    const lidTop = cy - radius * 0.86;
    const seam = cy - radius * 0.12;
    const bottom = cy + radius * 0.84;
    const wood = ctx.createLinearGradient(0, lidTop, 0, bottom);
    wood.addColorStop(0, "#9A3B22");
    wood.addColorStop(0.45, "#6E2414");
    wood.addColorStop(1, "#3E120A");
    // Box.
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.roundRect(left, seam, w, bottom - seam, radius * 0.12);
    ctx.fill();
    // Domed lid.
    ctx.beginPath();
    ctx.moveTo(left, seam);
    ctx.lineTo(left, lidTop + radius * 0.34);
    ctx.quadraticCurveTo(cx, lidTop - radius * 0.22, left + w, lidTop + radius * 0.34);
    ctx.lineTo(left + w, seam);
    ctx.closePath();
    const lid = ctx.createLinearGradient(0, lidTop, 0, seam);
    lid.addColorStop(0, "#B9502E");
    lid.addColorStop(1, "#7A2A16");
    ctx.fillStyle = lid;
    ctx.fill();
    // Gold bands: the seam, two uprights, the edges.
    const gold = ctx.createLinearGradient(left, 0, left + w, 0);
    gold.addColorStop(0, "#C8803E");
    gold.addColorStop(0.5, "#FFD3A1");
    gold.addColorStop(1, "#9A5A26");
    ctx.fillStyle = gold;
    ctx.fillRect(left, seam - radius * 0.08, w, radius * 0.16);
    for (const fx of [0.24, 0.76]) ctx.fillRect(left + w * fx - radius * 0.07, lidTop + radius * 0.1, radius * 0.14, bottom - lidTop - radius * 0.1);
    ctx.strokeStyle = "#E39A55";
    ctx.lineWidth = Math.max(1, radius * 0.09);
    ctx.beginPath();
    ctx.roundRect(left + 0.5, seam, w - 1, bottom - seam - 0.5, radius * 0.12);
    ctx.stroke();
    // Lock plate with a keyhole.
    const lw = radius * 0.46;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.roundRect(cx - lw / 2, seam - radius * 0.2, lw, radius * 0.56, radius * 0.08);
    ctx.fill();
    ctx.fillStyle = "#3A1A08";
    ctx.beginPath();
    ctx.arc(cx, seam + radius * 0.02, radius * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - radius * 0.035, seam + radius * 0.04, radius * 0.07, radius * 0.18);
    // A soft glint on the lid (no glare: small and warm).
    ctx.fillStyle = "rgba(255,240,200,0.55)";
    ctx.beginPath();
    ctx.ellipse(cx - w * 0.22, lidTop + radius * 0.3, radius * 0.22, radius * 0.07, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === MATCHUP_STAR) {
    const pts = cutPoints("star", cx, cy, radius);
    facetedGem(ctx, pts, cx, cy, radius, SPECIAL_WHITE);
    pathOf(ctx, pts);
    ctx.clip();
    ctx.strokeStyle = MATCHUP_GOLD;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    const shape = matchupGemShape(kind) ?? "circle";
    const colour = matchupGemColour(kind) ?? MATCHUP_GOLD;
    // The polish plan's C2.1 (Joe, 20 Nov 2026): the old flat-cut gems in code, no rendered stones (the heart included).
    flatGem(ctx, shape, cx, cy, radius, colour);
  }
  ctx.restore();
}

const gemSprites = new Map<string, ArtCanvas>();
export function drawMatchupGem(ctx: CanvasRenderingContext2D, kind: number, cx: number, cy: number, radius: number, time = 0): void {
 if (kind === MATCHUP_TREASURE) {
   const chest = strategyImage("matchup-chest");
   if (chest) {
     const z = radius * 2.57, h = z * (gemAspect.get(ctx) ?? 1);
     ctx.drawImage(chest, cx - z/2, cy - h/2, z, h);
     return;
   }
 }
 if (kind === MATCHUP_STONE) { const a = gemAspect.get(ctx) ?? 1; ctx.save(); ctx.translate(cx, cy); ctx.scale(1, a); matchupDrawStone(ctx, 0, 0, radius); ctx.restore(); return; }
 const key = `${kind}:${radius}:${strategyArtVersion()}`; let stamp = gemSprites.get(key);
 if (!stamp) { const canvas = artCanvas(Math.ceil(radius * 4 + 4), Math.ceil(radius * 4 + 4)); const native = canvas && artContext(canvas);
  if (canvas && native) { native.scale(2, 2); paintMatchupGem(native as CanvasRenderingContext2D, kind, radius + 1, radius + 1, radius, 0); stamp = canvas; if(gemSprites.size>=64){const oldest=gemSprites.keys().next().value;if(oldest!==undefined)gemSprites.delete(oldest);}gemSprites.set(key, stamp); }
 }
 const aspect=gemAspect.get(ctx)??1;
 if (stamp) ctx.drawImage(stamp, cx-radius-1, cy-(radius+1)*aspect, stamp.width/2, stamp.height/2*aspect);
 else paintMatchupGem(ctx, kind, cx, cy, radius, time);
}
const gemBoard=new WeakMap<CanvasRenderingContext2D,ReturnType<typeof gemLayout>>();
const gemAspect = new WeakMap<CanvasRenderingContext2D, number>();
const boardLayers = new WeakMap<CanvasRenderingContext2D, { canvas: ArtCanvas; cells: number[]; aspect:number; k: number; rows: number; v: number }>();

/* ================================ Board =============================== */

/** Gemstone's effects spec for a state: on matchupRev 12, every word in the strip between the board and its goals. */
function matchupFxFor(state: MatchupState) {
  const spec = fxSpecAt(MATCHUP_FX, matchupWorldH(state));
  return state.six ? { ...spec, textBand: MATCHUP_BOARD_Y + L.boardH + 15 } : spec;
}

const centre = (index: number) => ({
  x: MATCHUP_BOARD_X + ((index % MATCHUP_SIZE) + 0.5) * MATCHUP_CELL_PX,
  y: MATCHUP_BOARD_Y + (Math.floor(index / MATCHUP_SIZE) + 0.5) * MATCHUP_CELL_PX,
});

/**
 * Polish G: each cell is a recessed velvet socket (shadow on the upper-left
 * inner edge, a faint lit lip lower-right), filling exactly its cell.
 */
function paintSocket(c: CanvasRenderingContext2D, x: number, y: number, parity: number): void {
  const s = MATCHUP_CELL_PX;
  // The polish plan's C2.1: lighter cells, a lit violet velvet (were near-black #15151C / #101017), so the gems read on it.
  c.fillStyle = parity === 0 ? "#3B2F57" : "#33284C";
  c.fillRect(x, y, s, s);
  const well = c.createRadialGradient(x + s * 0.5, y + s * 0.56, s * 0.08, x + s * 0.5, y + s * 0.5, s * 0.62);
  well.addColorStop(0, parity === 0 ? "rgba(70,52,110,0.30)" : "rgba(60,44,96,0.26)");
  well.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = well;
  c.fillRect(x, y, s, s);
  // Stage 12 N3 (Joe, 5 Dec 2026: "a cleaner grid"): one fine hairline between cells (top and left of each, half a
  // pixel each side at 2×), in place of the 2 px dark groove and its 1 px highlight, so the board reads as a calm
  // checker and the gems carry the contrast.
  c.fillStyle = "rgba(10,6,20,0.32)";
  c.fillRect(x, y, s, 0.75);
  c.fillRect(x, y, 0.75, s);
}

const sockets = new Map<number, ArtCanvas>();
export function drawSocket(c: CanvasRenderingContext2D, x: number, y: number, parity: number): void {
  let sprite = sockets.get(parity);
  if (!sprite) {
    const canvas = artCanvas(MATCHUP_CELL_PX * 2, MATCHUP_CELL_PX * 2);
    const native = canvas && artContext(canvas);
    if (canvas && native) {
      native.scale(2, 2);
      paintSocket(native as CanvasRenderingContext2D, 0, 0, parity);
      sockets.set(parity, (sprite = canvas));
    }
  }
  if (sprite) c.drawImage(sprite as CanvasImageSource, x, y, MATCHUP_CELL_PX, MATCHUP_CELL_PX);
  else paintSocket(c, x, y, parity);
}

function drawFrame(ctx: CanvasRenderingContext2D): void {
  const x = MATCHUP_BOARD_X - 5;
  const y = MATCHUP_BOARD_Y - 5;
  const w = MATCHUP_BOARD_W + 10;
  const h = L.boardH + 10;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  const bevel = ctx.createLinearGradient(0, y, 0, y + h);
  bevel.addColorStop(0, "#4A4258");
  bevel.addColorStop(0.08, "#2C2638");
  bevel.addColorStop(1, "#121017");
  ctx.fillStyle = bevel;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
  // A thin gold inlay just inside the rim, and a diamond stud at each corner.
  // The board's edge is real (gems stay on it): a soft inlay, not a bright frame (17 Oct 2026, display only).
  ctx.strokeStyle = "rgba(245,184,46,0.2)";
  ctx.beginPath();
  ctx.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 8);
  ctx.stroke();
  ctx.fillStyle = "rgba(245,184,46,0.35)";
  for (const [sx, sy] of [[x + 2.5, y + 2.5], [x + w - 2.5, y + 2.5], [x + 2.5, y + h - 2.5], [x + w - 2.5, y + h - 2.5]] as const) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - 2.5);
    ctx.lineTo(sx + 2.5, sy);
    ctx.lineTo(sx, sy + 2.5);
    ctx.lineTo(sx - 2.5, sy);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGrid(ctx: CanvasRenderingContext2D): void {
  for (let row = 0; row < L.rows; row++) {
    for (let col = 0; col < MATCHUP_SIZE; col++) {
      drawSocket(ctx, MATCHUP_BOARD_X + col * MATCHUP_CELL_PX, MATCHUP_BOARD_Y + row * MATCHUP_CELL_PX, (row + col) % 2);
    }
  }
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 2;
  ctx.strokeRect(MATCHUP_BOARD_X + 1, MATCHUP_BOARD_Y + 1, MATCHUP_BOARD_W - 2, L.boardH - 2);
}

/**
 * Polish G: the world behind the board, painted once per device scale: deep
 * violet velvet fading to the arena fill at the bottom edge, a soft glow
 * behind the board and faint gem-coloured sparkles in the margins. No text.
 */
function paintBackdrop(c: CanvasRenderingContext2D): void {
  const W = MATCHUP_WORLD_W, H = L.worldH;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1B1131");
  g.addColorStop(0.55, "#130E21");
  g.addColorStop(1, "#0B0B0F");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W / 2, MATCHUP_BOARD_Y + L.boardH * 0.45, 40, W / 2, MATCHUP_BOARD_Y + L.boardH * 0.45, W * 0.75);
  glow.addColorStop(0, "rgba(120,80,200,0.22)");
  glow.addColorStop(1, "rgba(120,80,200,0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);
  // Diagonal sheen bands, fading out before the world's bottom edge so they never end in a line (A3).
  c.save();
  const sheen = c.createLinearGradient(0, 0, 0, H);
  sheen.addColorStop(0, "rgba(255,255,255,0.05)");
  sheen.addColorStop(0.7, "rgba(255,255,255,0.035)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = sheen;
  for (const [x0, wBand] of [[60, 34], [150, 14], [300, 26]] as const) {
    c.beginPath();
    c.moveTo(x0, 0);
    c.lineTo(x0 + wBand, 0);
    c.lineTo(x0 + wBand - 160, H);
    c.lineTo(x0 - 160, H);
    c.closePath();
    c.fill();
  }
  c.restore();
  paintTray(c);
  // Sparkles in the margins only (never behind a gem).
  const boardTop = TRAY_Y - 4, boardBottom = TRAY_Y + trayH() + 6;
  for (let k = 0; k < 46; k++) {
    const h = artHash(k, 431);
    const x = h % W;
    const y = (h >>> 9) % H;
    const inBoard = y > boardTop && y < boardBottom && x > TRAY_X - 4 && x < TRAY_X + TRAY_W + 4;
    // Clear of the HUD row too (the score and the collection bar, A3).
    if (inBoard || y < 46) continue;
    const colour = MATCHUP_COLOURS[k % MATCHUP_COLOURS.length] ?? MATCHUP_GOLD;
    const r = 0.8 + ((h >>> 20) % 3) * 0.6;
    c.globalAlpha = 0.35 + ((h >>> 4) % 4) * 0.1;
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(x, y - r * 2.2);
    c.lineTo(x + r * 0.5, y - r * 0.5);
    c.lineTo(x + r * 2.2, y);
    c.lineTo(x + r * 0.5, y + r * 0.5);
    c.lineTo(x, y + r * 2.2);
    c.lineTo(x - r * 0.5, y + r * 0.5);
    c.lineTo(x - r * 2.2, y);
    c.lineTo(x - r * 0.5, y - r * 0.5);
    c.closePath();
    c.fill();
  }
  c.globalAlpha = 1;
}

/**
 * Polish A3 (display only): a velvet tray under the next strip and the board, lifted off the
 * backdrop by a soft purple glow. It sits in the world's margins round the board (inside the
 * world rectangle), painted into the cached backdrop; the board and gems draw over it unchanged.
 */
const TRAY_X = MATCHUP_BOARD_X - 13;
const TRAY_Y = MATCHUP_NEXT_Y - 9;
const TRAY_W = MATCHUP_BOARD_W + 26;
/** The tray's height for the board being drawn. */
const trayH = () => MATCHUP_BOARD_Y + L.boardH + 13 - TRAY_Y;
function paintTray(c: CanvasRenderingContext2D): void {
  const cx = TRAY_X + TRAY_W / 2;
  // The glow: wide and soft, strongest under the tray's lower half.
  const glow = c.createRadialGradient(cx, TRAY_Y + trayH() * 0.62, TRAY_W * 0.2, cx, TRAY_Y + trayH() * 0.62, trayH() * 0.72);
  glow.addColorStop(0, "rgba(150,90,255,0.30)");
  glow.addColorStop(0.55, "rgba(130,70,230,0.12)");
  glow.addColorStop(1, "rgba(120,60,220,0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, MATCHUP_WORLD_W, L.worldH);
  // A soft drop shadow under the tray.
  c.save();
  c.beginPath();
  c.roundRect(TRAY_X + 2, TRAY_Y + 6, TRAY_W - 4, trayH(), 16);
  c.fillStyle = "rgba(4,2,10,0.45)";
  c.fill();
  c.restore();
  // The velvet: deep plum, lit from above, with a fine nap.
  c.save();
  c.beginPath();
  c.roundRect(TRAY_X, TRAY_Y, TRAY_W, trayH(), 16);
  const velvet = c.createLinearGradient(0, TRAY_Y, 0, TRAY_Y + trayH());
  velvet.addColorStop(0, "#3A2160");
  velvet.addColorStop(0.18, "#2A1748");
  velvet.addColorStop(0.75, "#1E1036");
  velvet.addColorStop(1, "#170C2A");
  c.fillStyle = velvet;
  c.fill();
  c.clip();
  const sheenV = c.createRadialGradient(cx, TRAY_Y, 10, cx, TRAY_Y, TRAY_W * 0.8);
  sheenV.addColorStop(0, "rgba(200,150,255,0.18)");
  sheenV.addColorStop(1, "rgba(200,150,255,0)");
  c.fillStyle = sheenV;
  c.fillRect(TRAY_X, TRAY_Y, TRAY_W, trayH());
  for (let k = 0; k < 900; k++) {
    const h = artHash(k, 613);
    c.fillStyle = h % 2 ? "rgba(255,230,255,0.035)" : "rgba(0,0,0,0.10)";
    c.fillRect(TRAY_X + (h % TRAY_W), TRAY_Y + ((h >>> 10) % trayH()), 1, 1);
  }
  // Inner shadow round the rim, so the tray reads as padded.
  c.lineWidth = 6;
  c.strokeStyle = "rgba(0,0,0,0.28)";
  c.beginPath();
  c.roundRect(TRAY_X + 1, TRAY_Y + 3, TRAY_W - 2, trayH() - 2, 15);
  c.stroke();
  c.restore();
  // Piping: a lit top lip and a thin gold cord.
  c.beginPath();
  c.roundRect(TRAY_X + 0.5, TRAY_Y + 0.5, TRAY_W - 1, trayH() - 1, 16);
  c.strokeStyle = "rgba(210,170,255,0.30)";
  c.lineWidth = 1;
  c.stroke();
  c.beginPath();
  c.roundRect(TRAY_X + 3.5, TRAY_Y + 3.5, TRAY_W - 7, trayH() - 7, 13);
  c.strokeStyle = "rgba(245,184,46,0.22)";
  c.stroke();
}

const backdrops = new WeakMap<CanvasRenderingContext2D, { key: string; layer: ArtCanvas }>();
function drawBackdrop(ctx: CanvasRenderingContext2D): void {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  // Reduced effects (lib/fx/lowEnd.ts, slow devices only): at the canvas's own scale even below 1, so it is copied 1:1.
  const scale = Math.min(3, Math.max(arcadeReducedEffects() ? 0.25 : 1, t ? Math.hypot(t.a, t.b) : 1));
  const key = `${scale.toFixed(3)}:${L.rows}`;
  let cached = backdrops.get(ctx);
  if (!cached || cached.key !== key) {
    const layer = artCanvas(Math.ceil(MATCHUP_WORLD_W * scale), Math.ceil(L.worldH * scale));
    const native = layer && artContext(layer);
    if (!layer || !native) {
      paintBackdrop(ctx);
      return;
    }
    native.scale(scale, scale);
    paintBackdrop(native as CanvasRenderingContext2D);
    backdrops.set(ctx, (cached = { key, layer }));
  }
  ctx.drawImage(cached.layer as CanvasImageSource, 0, 0, MATCHUP_WORLD_W, L.worldH);
}

function drawNextStrip(ctx: CanvasRenderingContext2D, state: MatchupState, time: number): void {
  ctx.beginPath();
  ctx.roundRect(MATCHUP_BOARD_X, MATCHUP_NEXT_Y, MATCHUP_BOARD_W, MATCHUP_NEXT_H, 12);
  const tray = ctx.createLinearGradient(0, MATCHUP_NEXT_Y, 0, MATCHUP_NEXT_Y + MATCHUP_NEXT_H);
  tray.addColorStop(0, "rgba(10,8,16,0.75)");
  tray.addColorStop(1, "rgba(60,48,84,0.45)");
  ctx.fillStyle = tray;
  ctx.fill();
  ctx.strokeStyle = "rgba(245,184,46,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(MATCHUP_BOARD_X + 10, MATCHUP_NEXT_Y + MATCHUP_NEXT_H - 1.5);
  ctx.lineTo(MATCHUP_BOARD_X + MATCHUP_BOARD_W - 10, MATCHUP_NEXT_Y + MATCHUP_NEXT_H - 1.5);
  ctx.stroke();
  for (let col = 0; col < MATCHUP_SIZE; col++) {
    const queue = state.queues[col] ?? [];
    const head = state.heads[col] ?? 0;
    drawMatchupGem(ctx, queue[head % MATCHUP_QUEUE_LEN] ?? 0,
      MATCHUP_BOARD_X + col * MATCHUP_CELL_PX + MATCHUP_CELL_PX / 2, MATCHUP_NEXT_Y + MATCHUP_NEXT_H / 2, 9, time);
  }
}

function drawSettled(ctx: CanvasRenderingContext2D, cells: readonly number[], time: number, skip?: ReadonlySet<number>): void {
 if (!skip) {
  // The settled board is a 2× layer; in reduced effects (lib/fx/lowEnd.ts, slow devices only) it is
  // painted at the canvas's own scale instead, so it is copied 1:1 rather than resampled every frame.
  // Stage 12 N3 (5 Dec 2026, "sharper gems"): with full effects the layer is painted at the canvas's own scale too (up
  // to 3×, a phone's board scale × its pixel ratio), so it is copied 1:1 rather than stretched from 2×.
  const t=typeof ctx.getTransform==="function"?ctx.getTransform():null;
  const k=t?Math.round(Math.max(0.25,Math.min(arcadeReducedEffects()?2:3,Math.hypot(t.a,t.b)))*1000)/1000:2;
  let layer=boardLayers.get(ctx);
  const v=strategyArtVersion();
  const aspect=gemAspect.get(ctx)??1;
  if (!layer||layer.aspect!==aspect||layer.k!==k||layer.rows!==L.rows||layer.v!==v) { const canvas=artCanvas(Math.round(MATCHUP_BOARD_W*k),Math.round(L.boardH*k)); layer=undefined; if(canvas){layer={canvas,cells:[],k,rows:L.rows,v,aspect};boardLayers.set(ctx,layer);} }
  const native=layer&&artContext(layer.canvas);
  if(layer&&native){const c=native as CanvasRenderingContext2D;gemAspect.set(c,aspect);c.save();c.scale(layer.canvas.width/MATCHUP_BOARD_W,layer.canvas.height/L.boardH);
   for(let i=0;i<cells.length;i++){if(layer.cells[i]===cells[i])continue;const x=(i%MATCHUP_SIZE)*MATCHUP_CELL_PX,y=Math.floor(i/MATCHUP_SIZE)*MATCHUP_CELL_PX;
    c.clearRect(x,y,MATCHUP_CELL_PX,MATCHUP_CELL_PX);paintSocket(c,x,y,(Math.floor(i/MATCHUP_SIZE)+i%MATCHUP_SIZE)%2);
    drawMatchupGem(c,cells[i]??0,x+MATCHUP_CELL_PX/2,y+MATCHUP_CELL_PX/2,RADIUS,time);layer.cells[i]=cells[i]??0;
   }c.restore();ctx.drawImage(layer.canvas,MATCHUP_BOARD_X,MATCHUP_BOARD_Y,MATCHUP_BOARD_W,L.boardH);
   ctx.strokeStyle="rgba(0,0,0,0.5)";ctx.lineWidth=2;ctx.strokeRect(MATCHUP_BOARD_X+1,MATCHUP_BOARD_Y+1,MATCHUP_BOARD_W-2,L.boardH-2);return;
  }
 }
  drawGrid(ctx);
  for (let index = 0; index < cells.length; index++) {
    if (skip?.has(index)) continue;
    const { x, y } = centre(index);
    drawMatchupGem(ctx, cells[index] ?? 0, x, y, RADIUS, time);
  }
}

function animatedKind(step: MatchupAnimStep, index: number): number {
  return step.created.find((item) => item.index === index)?.kind ?? step.before[index] ?? 0;
}

function shatter(ctx: CanvasRenderingContext2D, kind: number, index: number, p: number, still: boolean, shards = 4, cascade = 1): void {
  const { x, y } = centre(index);
  if (still) {
    ctx.globalAlpha = 1 - p;
    drawMatchupGem(ctx, kind, x, y, RADIUS);
    ctx.globalAlpha = 1;
    return;
  }
  const colour = matchupGemColour(kind) ?? MATCHUP_GOLD;
  ctx.globalAlpha = Math.max(0, 1 - p * 2.2);
  drawMatchupGem(ctx, kind, x, y, RADIUS);
  ctx.globalAlpha = 1;
  const ease = 1 - (1 - p) * (1 - p);
  for (let k = 0; k < shards; k++) {
    const h = artHash(index * 31 + k, 5);
    const a = (k / 7) * Math.PI * 2 + (h % 100) / 60;
    const d = ease * (14 + (h >>> 8) % 12) * Math.min(1.6, 1 + (cascade-1)*0.2);
    const s = 2.5 + ((h >>> 4) % 3);
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = colour;
    ctx.save();
    ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + ease * ease * 6);
    ctx.rotate(a + p * 4);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.7, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawDetonations(ctx: CanvasRenderingContext2D, step: MatchupAnimStep, progress: number): void {
  for (const index of step.detonated) {
    const kind = step.before[index] ?? -1;
    const { x, y } = centre(index);
    ctx.save();
    ctx.globalAlpha = 1 - progress * 0.7;
    ctx.strokeStyle = MATCHUP_GOLD;
    ctx.lineWidth = 2;
    if (matchupIsJackpot(kind)) {
      // Jackpot: a white cross sweep plus a ring on every gem of its colour.
      const colour = matchupGemColour(matchupKindOfColour(kind - MATCHUP_JACKPOT)) ?? MATCHUP_GOLD;
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(MATCHUP_BOARD_X, y - 5, MATCHUP_BOARD_W, 10);
      ctx.fillRect(x - 5, MATCHUP_BOARD_Y, 10, L.boardH);
      ctx.strokeStyle = colour;
      ctx.lineWidth = 3;
      for (let target = 0; target < step.before.length; target++) {
        if (step.before[target] !== matchupKindOfColour(kind - MATCHUP_JACKPOT)) continue;
        const c = centre(target);
        ctx.beginPath();
        ctx.arc(c.x, c.y, RADIUS * (0.6 + progress * 0.9), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.arc(x, y, 8 + progress * MATCHUP_CELL_PX * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === MATCHUP_STAR) {
      const spread = MATCHUP_CELL_PX * (0.5 + progress * MATCHUP_SIZE);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - spread, y - spread);
      ctx.lineTo(x + spread, y + spread);
      ctx.moveTo(x + spread, y - spread);
      ctx.lineTo(x - spread, y + spread);
      ctx.stroke();
      ctx.fillStyle = "rgba(247, 247, 248, 0.5)";
      ctx.beginPath();
      ctx.arc(x, y, 6 + progress * MATCHUP_CELL_PX, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === MATCHUP_CROSS) {
      const spread = MATCHUP_CELL_PX * (0.5 + progress * MATCHUP_SIZE);
      ctx.fillStyle = "rgba(245, 184, 46, 0.18)";
      ctx.fillRect(MATCHUP_BOARD_X, y - 3, MATCHUP_BOARD_W, 6);
      ctx.fillRect(x - 3, MATCHUP_BOARD_Y, 6, L.boardH);
      ctx.beginPath();
      ctx.moveTo(x - spread, y);
      ctx.lineTo(x + spread, y);
      ctx.moveTo(x, y - spread);
      ctx.lineTo(x, y + spread);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 8 + progress * MATCHUP_CELL_PX * 1.8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawAnimated(ctx: CanvasRenderingContext2D, state: MatchupState, elapsedMs: number, time: number): void {
  const still = reducedMotion();
  let remaining = elapsedMs;
  for (const [stepOffset, step] of state.lastAnimation.entries()) {
    // matchupRev 2 animates one step at a time; its chain depth is the sim's own count.
    const stepIndex = state.rev ? Math.max(0, state.lastSteps - 1) : stepOffset;
    const { clear: clearMs, drop: dropMs } = matchupStepTiming(step, state);
    if (remaining >= clearMs + dropMs) {
      remaining -= clearMs + dropMs;
      continue;
    }
    const cleared = new Set(step.cleared);
    if (remaining < clearMs) {
      const p = remaining / clearMs;
      drawGrid(ctx);
      for (let index = 0; index < L.rows * MATCHUP_SIZE; index++) {
        if (cleared.has(index)) continue;
        const { x, y } = centre(index);
        drawMatchupGem(ctx, animatedKind(step, index), x, y, RADIUS, time);
      }
      for (const index of step.refills ?? []) drawRefillRing(ctx, centre(index), 21, 1 - p);
      let budget=16;
      for (const index of cleared) {const shards=Math.min(4,budget);budget-=shards;shatter(ctx,animatedKind(step,index),index,p,still,shards,stepIndex+1);}
      if(stepIndex>0){ctx.save();ctx.globalAlpha=1-p;ctx.fillStyle=MATCHUP_GOLD;ctx.font="700 20px 'JetBrains Mono', monospace";ctx.textAlign="right";ctx.textBaseline="top";ctx.fillText(`×${stepIndex+1}`,MATCHUP_BOARD_X+MATCHUP_BOARD_W-8,12);ctx.restore();}
      drawDetonations(ctx, step, Math.min(1, remaining / Math.min(MATCHUP_DETONATE_MS, clearMs * 1.25)));
      return;
    }
    const p = Math.min(1, (remaining - clearMs) / dropMs);
    drawGrid(ctx);
    for (let row = 0; row < L.rows; row++) {
      for (let col = 0; col < MATCHUP_SIZE; col++) {
        const index = matchupIndex(row, col);
        if (cleared.has(index)) continue;
        if (step.moves.some((move) => move.fromRow === row && move.fromCol === col)) continue;
        const { x, y } = centre(index);
        drawMatchupGem(ctx, animatedKind(step, index), x, y, RADIUS, time);
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(MATCHUP_BOARD_X, MATCHUP_BOARD_Y, MATCHUP_BOARD_W, L.boardH);
    ctx.clip();
    for (const move of step.moves) {
      const from = centre(matchupIndex(move.fromRow, move.fromCol));
      const to = centre(matchupIndex(move.toRow, move.toCol));
      drawMatchupGem(ctx, move.kind, from.x + (to.x - from.x) * p, from.y + (to.y - from.y) * p, RADIUS, time);
    }
    ctx.restore();
    return;
  }
  drawSettled(ctx, state.cells, time);
}

interface SceneOptions {
  animationMs?: number | null;
  cells?: readonly number[];
  skip?: ReadonlySet<number>;
}

/* ============================ matchupRev 9: ice, goals, banners ============================ */

/** A frozen cell: pale frosted glass over the gem, a white rim, two cracks and frost in the corners. */
function paintIce(c: CanvasRenderingContext2D, s: number): void {
  const inset = 2.5;
  c.beginPath();
  c.roundRect(inset, inset, s - inset * 2, s - inset * 2, 7);
  const glass = c.createLinearGradient(0, 0, s, s);
  glass.addColorStop(0, "rgba(220,245,255,0.52)");
  glass.addColorStop(0.5, "rgba(170,225,255,0.30)");
  glass.addColorStop(1, "rgba(140,205,255,0.42)");
  c.fillStyle = glass;
  c.fill();
  c.strokeStyle = "rgba(240,252,255,0.9)";
  c.lineWidth = 1.5;
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,0.75)";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(s * 0.18, s * 0.3);
  c.lineTo(s * 0.4, s * 0.46);
  c.lineTo(s * 0.36, s * 0.66);
  c.moveTo(s * 0.4, s * 0.46);
  c.lineTo(s * 0.62, s * 0.4);
  c.moveTo(s * 0.7, s * 0.72);
  c.lineTo(s * 0.84, s * 0.6);
  c.stroke();
  c.fillStyle = "rgba(255,255,255,0.85)";
  for (const [x, y] of [[0.16, 0.16], [0.84, 0.16], [0.16, 0.84], [0.84, 0.84]] as const) {
    c.beginPath();
    c.arc(s * x, s * y, 1.6, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "rgba(255,255,255,0.35)";
  c.fillRect(inset + 4, inset + 3, s * 0.36, 2);
}

let iceSprite: ArtCanvas | null = null;
/**
 * matchupRev 13's cracked ice (one hit taken): bold white fault lines from the centre over the ice, and a dark seam
 * under them, so a cracked cell reads apart from a whole one at a glance. Inside the cell.
 */
function paintIceCrack(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const lines: readonly (readonly [number, number])[][] = [
    [[0.5, 0.5], [0.3, 0.36], [0.12, 0.3]],
    [[0.5, 0.5], [0.66, 0.3], [0.8, 0.12]],
    [[0.5, 0.5], [0.72, 0.62], [0.9, 0.7]],
    [[0.5, 0.5], [0.44, 0.74], [0.3, 0.9]],
  ];
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const [colour, width] of [["rgba(20,50,80,0.55)", 3], ["rgba(255,255,255,0.95)", 1.6]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    for (const line of lines) line.forEach(([px, py], i) => (i === 0 ? c.moveTo(x + px * s, y + py * s) : c.lineTo(x + px * s, y + py * s)));
    c.stroke();
  }
  c.restore();
}

function drawIce(ctx: CanvasRenderingContext2D, ice: readonly number[] | undefined, twoHit = false): void {
  if (!ice) return;
  if (!iceSprite) {
    const canvas = artCanvas(MATCHUP_CELL_PX * 2, MATCHUP_CELL_PX * 2);
    const native = canvas && artContext(canvas);
    if (canvas && native) {
      native.scale(2, 2);
      paintIce(native as CanvasRenderingContext2D, MATCHUP_CELL_PX);
      iceSprite = canvas;
    }
  }
  for (let index = 0; index < ice.length; index++) {
    if (!ice[index]) continue;
    const x = MATCHUP_BOARD_X + (index % MATCHUP_SIZE) * MATCHUP_CELL_PX;
    const y = MATCHUP_BOARD_Y + Math.floor(index / MATCHUP_SIZE) * MATCHUP_CELL_PX;
    if (iceSprite) ctx.drawImage(iceSprite as CanvasImageSource, x, y, MATCHUP_CELL_PX, MATCHUP_CELL_PX);
    else {
      ctx.save();
      ctx.translate(x, y);
      paintIce(ctx, MATCHUP_CELL_PX);
      ctx.restore();
    }
    // matchupRev 13: 2 = whole, 1 = cracked (one more hit breaks it).
    if (twoHit && ice[index] === 1) paintIceCrack(ctx, x, y, MATCHUP_CELL_PX);
  }
}

/** The goals panel under the board: the level, each goal colour's gems still to collect, ice left and treasure found. */
function drawGoalsPanel(ctx: CanvasRenderingContext2D, state: MatchupState, time: number): void {
  const x = MATCHUP_BOARD_X - 5, y = MATCHUP_V9_PANEL_Y, w = MATCHUP_BOARD_W + 10, h = 84;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  const tray = ctx.createLinearGradient(0, y, 0, y + h);
  tray.addColorStop(0, "rgba(10,8,16,0.78)");
  tray.addColorStop(1, "rgba(60,48,84,0.5)");
  ctx.fillStyle = tray;
  ctx.fill();
  ctx.strokeStyle = "rgba(245,184,46,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "700 12px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = MATCHUP_GOLD;
  // matchupRev 11: four goal levels; once all are met the panel says so (no level 5).
  const allMet = Boolean(state.std) && (state.level ?? 0) >= MATCHUP_V11_GOAL_LEVELS;
  ctx.fillText(allMet ? "ALL GOALS MET" : state.std ? `LEVEL ${(state.level ?? 0) + 1}/${MATCHUP_V11_GOAL_LEVELS}` : `LEVEL ${(state.level ?? 0) + 1}`, x + 12, y + 17);
  ctx.fillStyle = "rgba(247,247,248,0.62)";
  if (!allMet) ctx.fillText("COLLECT", x + 12, y + 33);
  // Goal gems: a gem, then the count still needed (a tick once done).
  const goal = state.goalLeft ?? [];
  const need = state.plan?.need[Math.min(state.level ?? 0, (state.plan?.need.length ?? 1) - 1)] ?? 0;
  const colours = allMet ? [] : goal.flatMap((left, kind) => ((state.plan?.colours[Math.min(state.level ?? 0, (state.plan?.colours.length ?? 1) - 1)] ?? []).includes(kind) ? [{ kind, left }] : []));
  colours.forEach(({ kind, left }, i) => {
    const gx = x + 96 + i * 66;
    drawMatchupGem(ctx, kind, gx, y + 25, 11, time);
    ctx.font = "700 15px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillStyle = left === 0 ? "#7CF5A4" : MATCHUP_TEXT;
    ctx.fillText(left === 0 ? "✓" : `${left}`, gx + 15, y + 26);
    const bw = 50;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(gx - 11, y + 41, bw, 3);
    ctx.fillStyle = MATCHUP_COLOURS[kind] ?? MATCHUP_GOLD;
    ctx.fillRect(gx - 11, y + 41, need > 0 ? (bw * (need - left)) / need : 0, 3);
  });
  // Bottom line: ice still on the board, treasure collected, the cascade multiplier's extra points.
  const iceLeft = (state.ice ?? []).reduce((n, v) => n + (v ? 1 : 0), 0);
  ctx.font = "600 12px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = "rgba(247,247,248,0.8)";
  if (iceSprite) ctx.drawImage(iceSprite as CanvasImageSource, x + 12, y + 54, 20, 20);
  ctx.fillText(`${iceLeft} left`, x + 37, y + 64);
  drawMatchupGem(ctx, MATCHUP_TREASURE, x + 120, y + 64, 9, time);
  ctx.fillText(`${state.treasures ?? 0}/${matchupTreasuresOf(state)}`, x + 134, y + 64);
  ctx.fillStyle = MATCHUP_GOLD;
  ctx.textAlign = "right";
  // matchupRev 11 pays lines of 4 or 5 (the cascade multiplier no longer scores); older revisions keep the cascade count.
  ctx.fillText(state.std ? `big lines ${state.bigLines ?? 0}` : `cascades +${state.cascadeExtra ?? 0}`, x + w - 12, y + 64);
  ctx.restore();
}

/* ============================ matchupRev 16: the previews (plain; Codex builds the look) ============================ */

/** The gold ring on a gem that earned refill credit (in the preview it came from and on the board as it clears). */
function drawRefillRing(ctx: CanvasRenderingContext2D, at: { x: number; y: number }, radius: number, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = MATCHUP_GOLD;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, radius, radius * (gemAspect.get(ctx) ?? 1), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * The next gems of each column above it, the lowest the next to fall. While the board is resolving a swap the previews
 * stay those the player saw before it, with every gem that earned refill credit ringed in gold and the rest dimmed.
 */
function drawPreviews(ctx: CanvasRenderingContext2D, state: MatchupState): void {
  const shown = state.preview ?? 0;
  if (!shown || !state.queues) return;
  const busy = matchupBusy(state) && (state.lastAnimation.length > 0);
  const heads = busy ? (state.prevHeads ?? state.heads) : state.heads;
  const credited = new Set(busy ? (state.lastRefills ?? []) : []);
  const pitch = 29;
  ctx.save();
  for (let col = 0; col < MATCHUP_SIZE; col++) {
    const x = MATCHUP_BOARD_X + (col + 0.5) * MATCHUP_CELL_PX;
    for (let place = 0; place < shown; place++) {
      const kind = state.queues[col]?.[((heads[col] ?? 0) + place) % MATCHUP_QUEUE_LEN];
      if (kind === undefined) continue;
      const y = MATCHUP_BOARD_Y - 22 - place * pitch;
      const lit = credited.has(col * 10 + place);
      ctx.globalAlpha = busy && !lit ? 0.35 : place === 0 ? 1 : 0.8;
      drawMatchupGem(ctx, kind, x, y, 11);
      if (lit) drawRefillRing(ctx, { x, y }, 13.5);
    }
  }
  ctx.restore();
}

/** One icon per active goal. Rev 12 stored the kind directly, later levels use colour indices. */
function drawSixGoalsPanel(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize) {
  if (!hudInWorld()) return noteSixGoals(state);
  const g = gemLayout(size, L.rows),
    count = matchupGoalsOf(state);
  const width = (g.w * MATCHUP_SIZE + 6) / count;
  const y = g.y + L.rows * g.h + g.strip;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  function drawGoal(i: number, kind: number) {
    const x = g.x + i * width,
      cx = x + (width - 6) / 2;
    const left = state.goalLeft?.[i] ?? 0,
      done = !left;
    ctx.fillStyle = "rgba(18,22,36,.9)";
    ctx.strokeStyle = done ? MATCHUP_GOLD : "rgba(255,255,255,.15)";
    ctx.beginPath();
    ctx.roundRect(x + 0.5, y, width - 7, g.goals, 10);
    ctx.fill();
    ctx.stroke();
    drawMatchupGem(ctx, kind, cx, y + g.goalCentre, Math.min(14, width * 0.36, g.goals * 0.23), state.tick / 60);
    ctx.fillStyle = done ? MATCHUP_GOLD : MATCHUP_TEXT;
    ctx.font = `800 ${Math.min(17, g.goals * 0.28)}px Archivo,sans-serif`;
    ctx.fillText(done ? "✓" : String(left), cx, y + g.goals * 0.76);
  }
  if (state.ice2) {
    for (let colour = 0; colour < count; colour++) drawGoal(colour, matchupKindOfColour(colour));
  } else {
    for (let kind = 0; kind < MATCHUP_V12_GOALS; kind++) drawGoal(kind, kind);
  }
  ctx.restore();
}

/** matchupRev 16's counts against the figure that fills each part. */
function statsV16(state: MatchupState): [string, string][] {
  const { full } = matchupV16RulesOf(state);
  return [
    ["Chests", `${state.treasures ?? 0} / ${full.treasure}`],
    ["Gems", `${state.gemsCleared ?? 0} / ${full.gems}`],
    ["Refills", `${state.refills ?? 0} / ${full.refills}`],
  ];
}

/** The goals panel's figures for the arena's side panel: its pills, then each goal by its gem's shape. */
function noteSixGoals(state: MatchupState): void {
  if (state.queue16) for (const [label, value] of statsV16(state)) noteHud({ label, value });
  else {
  const iceLeft = (state.ice ?? []).reduce((n, v) => n + (v ? 1 : 0), 0);
  noteHud({ label: "Ice", value: String(iceLeft) });
  noteHud({ label: "Treasure", value: `${state.treasures ?? 0}/${matchupTreasuresOf(state)}` });
  noteHud({ label: "Big lines", value: String(state.bigLines ?? 0) });
  }
  const need = state.goalNeed ?? [];
  const left = state.goalLeft ?? [];
  const count = state.ice2 ? matchupGoalsOf(state) : MATCHUP_V12_GOALS;
  for (let colour = 0; colour < count; colour++) {
    const kind = state.ice2 ? matchupKindOfColour(colour) : colour;
    const shape = matchupGemShape(kind) ?? "gem";
    const n = need[colour] ?? 0;
    const l = left[colour] ?? 0;
    const done = n > 0 && l === 0;
    noteHud({ label: shape.charAt(0).toUpperCase() + shape.slice(1), value: done ? "✓" : String(l), gold: done });
  }
}

/**
 * Banners for a goal met and a treasure collected (memory per canvas, keyed by the sim's counters; render only).
 * A deep cascade's multiplier already has the shared layer's "CASCADE ×n" banner.
 */
interface BannerMemory { tick: number; levels: number; treasures: number; mult: number; banners: { text: string; tick: number; gold: boolean }[] }
const bannerMemories = new WeakMap<CanvasRenderingContext2D, BannerMemory>();
function drawBanners(ctx: CanvasRenderingContext2D, state: MatchupState): void {
  let m = bannerMemories.get(ctx);
  if (!m || state.tick < m.tick) {
    m = { tick: state.tick, levels: state.levels ?? 0, treasures: state.treasures ?? 0, mult: state.swaps, banners: [] };
    bannerMemories.set(ctx, m);
  }
  if (state.six && state.lastScoreTick === state.tick && state.lastSteps === 2 && state.tick !== m.tick)
    m.banners.push({text:state.queue16&&state.lastRefills?.length?`+${state.lastRefills.length} refill${state.lastRefills.length===1?"":"s"}`:"Cascade ×2",tick:state.tick,gold:true});
  else if (state.queue16 && state.lastScoreTick === state.tick && state.tick !== m.tick && state.lastRefills?.length)
    m.banners.push({ text: `+${state.lastRefills.length} refill${state.lastRefills.length === 1 ? "" : "s"}`, tick: state.tick, gold: true });
  if ((state.levels ?? 0) > m.levels) m.banners.push({ text: "GOAL!", tick: state.tick, gold: false });
  if ((state.treasures ?? 0) > m.treasures) m.banners.push({ text: "TREASURE!", tick: state.tick, gold: true });
  m.levels = state.levels ?? 0;
  m.treasures = state.treasures ?? 0;
  m.mult = state.swaps;
  m.tick = state.tick;
  const still = reducedMotion();
  const life = 60;
  m.banners = m.banners.filter((b) => state.tick - b.tick < life).slice(-2);
  m.banners.forEach((b, i) => {
    const p = (state.tick - b.tick) / life;
    // The Strategy overhaul (15 Nov 2026): in the strip between the board and the goals panel, never over the gems.
    const centreY = state.six ? MATCHUP_BOARD_Y + L.boardH + 15 : MATCHUP_BOARD_Y + L.boardH + 9;
    const cy = centreY - (still ? 0 : p * 2);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - p) * 3) * (i === m.banners.length - 1 ? 1 : 0);
    ctx.font = "800 16px Archivo, ui-sans-serif, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(8,4,16,0.85)";
    ctx.lineWidth = 4;
    ctx.strokeText(b.text, MATCHUP_WORLD_W / 2, cy);
    ctx.fillStyle = b.gold ? MATCHUP_GOLD : "#BFE9FF";
    ctx.fillText(b.text, MATCHUP_WORLD_W / 2, cy);
    ctx.restore();
  });
}

/**
 * Cascade labels (presentation only): each clear (a swap's or a cascade
 * step's) labels its chain count on the first cell it cleared, read from the
 * sim's lastCleared (Tuning C removed the sparks and rings over the gems). Memory per canvas, keyed by the sim's clear
 * counters; a rewind (new run, replay, demo loop) resets it, and the first
 * frame a canvas sees never fires. Replaces the old ambient glints, which
 * sparkled on random gems and read as stray cascade effects.
 */
interface ClearBurst { tick: number; cells: number[]; steps: number }
interface ClearMemory { tick: number; key: string; bursts: ClearBurst[] }
const clearMemories = new WeakMap<CanvasRenderingContext2D, ClearMemory>();
const CLEAR_BURST_TICKS = 30;

function clearKey(state: MatchupState): string {
  return `${state.lastScoreTick}:${state.cascades}:${state.resolveSerial ?? 0}`;
}

function drawClearBursts(ctx: CanvasRenderingContext2D, state: MatchupState): void {
  let m = clearMemories.get(ctx);
  const key = clearKey(state);
  if (!m || state.tick < m.tick) {
    m = { tick: state.tick, key, bursts: [] };
    clearMemories.set(ctx, m);
  }
  if (key !== m.key && state.tick !== m.tick && state.lastCleared.length > 0) {
    m.bursts.push({ tick: state.tick, cells: state.lastCleared.slice(0, 24), steps: state.lastSteps });
    if (m.bursts.length > 3) m.bursts.shift();
  }
  m.key = key;
  m.tick = state.tick;
  const still = reducedMotion();
  const life = still ? 10 : CLEAR_BURST_TICKS;
  m.bursts = m.bursts.filter((burst) => state.tick - burst.tick >= 0 && state.tick - burst.tick < life);
  if (m.bursts.length === 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(MATCHUP_BOARD_X, MATCHUP_BOARD_Y, MATCHUP_BOARD_W, L.boardH);
  ctx.clip();
  for (const burst of m.bursts) {
    const p = (state.tick - burst.tick) / life;
    // Tuning C: no sparks or rings over the cleared gems (they read as bubbles); only the chain count text.
    // The chain count sits on the first cleared gem, as before.
    if (burst.steps > 1 && burst.cells.length > 0) {
      const { x, y } = centre(burst.cells[0]!);
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.font = "700 16px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = MATCHUP_GOLD;
      ctx.fillText(`×${burst.steps}`, x, y - RADIUS * 0.6 - (still ? 0 : p * 6));
    }
  }
  ctx.restore();
}

/** The board drawing through the shared success layer (presentation only). */
function drawScene(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize, options: SceneOptions = {}): void {
  // matchupRev 9: the shared layer spans the taller world (fxSpecAt, as the other taller worlds do).
  // matchupRev 12 (3 Nov 2026 polish): the world and its effects drawn zoomed, then the HUD pills on top, unzoomed.
  useLayout(state);
  if (SIX) { ctx.fillStyle="#180F32"; ctx.fillRect(0,0,size.width,size.height); }
  withSixZoom(ctx, size, () => arcadeFx(ctx, matchupFxFor(state), state, () => drawSceneWorld(ctx, state, size, options), size));
  drawSixHudOver(ctx, state, size);
}

/** matchupRev 12's HUD pills over the zoomed world, in unzoomed world units (nothing on earlier revisions). */
function drawSixHudOver(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize): void {
  if (state.six) {
    drawSixGoalsPanel(ctx, state, size);
    if (!hudInWorld()) return;
    if (state.queue16) return strategyStats(ctx, size.width, [["Score", String(matchupStdScore(state))], ...statsV16(state)]);
    strategyStats(ctx, size.width, [
      ["Score", String(matchupStdScore(state))],
      ["Ice", String(state.ice?.filter(Boolean).length ?? 0)],
      ["Treasure", `${state.treasures ?? 0} / ${matchupTreasuresOf(state)}`],
      ["Big lines", String(state.bigLines ?? 0)],
    ]);
  }
}

function drawSceneWorld(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize, options: SceneOptions = {}): void {
  const time = reducedMotion() ? 0 : state.tick / 60;
  useLayout(state);
  const { scale, offsetX, offsetY } = matchupTransform(size, L.worldH);
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.fillStyle = "rgba(11,11,15,0.6)";
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  drawBackdrop(ctx);
  if (!state.six) drawNextStrip(ctx, state, time);
  if (state.queue16) drawPreviews(ctx, state);
  drawFrame(ctx);
  const animationMs = options.animationMs;
  const animating = animationMs != null && state.lastAnimation.length > 0;
  if (animating && animationMs != null) drawAnimated(ctx, state, animationMs, time);
  else drawSettled(ctx, options.cells ?? state.cells, time, options.skip);
  // The Strategy overhaul (15 Nov 2026, display only): the treasure's fall trail and its rows-to-go hint.
  if (!animating && !options.cells) drawTreasureTrail(ctx, state, time);
  // matchupRev 9: frozen cells over the gems, and the goals panel under the board.
  if (state.goals) {
    drawIce(ctx, state.ice, Boolean(state.ice2));
    if (!state.six) drawGoalsPanel(ctx, state, time);
  }

  if (!animating && !options.cells && !matchupPending(state) && matchupShowHint(state)) {
    const hint = matchupHintSwap(state);
    if (hint) {
      ctx.strokeStyle = MATCHUP_GOLD;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      for (const cell of [{ row: hint.row1, col: hint.col1 }, { row: hint.row2, col: hint.col2 }]) {
        ctx.strokeRect(MATCHUP_BOARD_X + cell.col * MATCHUP_CELL_PX + 3, MATCHUP_BOARD_Y + cell.row * MATCHUP_CELL_PX + 3,
          MATCHUP_CELL_PX - 6, MATCHUP_CELL_PX - 6);
      }
      ctx.globalAlpha = 1;
    }
  }
  // A bigger score (A3): the number large, "pts" small beside it, on a soft shadow. matchupRev 12 draws its HUD
  // pills instead (drawSixHud, over the zoomed world).
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  if (!state.six) successHud(ctx,'matchup',state.tick,12,12,()=>{
    const num = `${state.raw}`;
    ctx.font = "700 28px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillText(num, 13, 39);
    ctx.fillStyle = MATCHUP_TEXT;
    ctx.fillText(num, 12, 38);
    const w = ctx.measureText(num).width;
    ctx.font = "600 13px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillStyle = "rgba(247,247,248,0.62)";
    ctx.fillText("pts", 12 + w + 5, 37);
  });
  if (!options.cells) {
    if (!state.six) drawClearBursts(ctx, state);
    drawStrategyGemFx(ctx, state);
  }
  if (state.goals && !options.cells) drawBanners(ctx, state);
  ctx.restore();
}

export function drawMatchupArt(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize): void {
  if (state.queue16) return drawCut(ctx, state, size);
  drawScene(ctx, state, size);
  if (matchupShowsFinish(state)) drawMatchupFinish(ctx, state, size);
}

export function drawMatchupArtAnimated(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize, elapsedMs: number): void {
  if (state.queue16) return drawCut(ctx, state, size, elapsedMs);
  drawScene(ctx, state, size, { animationMs: elapsedMs });
  if (matchupShowsFinish(state)) drawMatchupFinish(ctx, state, size);
}

/** matchupRev 16 on (the December 2026 look): its own table, tray, cut gems and goal row; the shared HUD values noted. */
function drawCut(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize, animationMs?: number): void {
  useLayout(state);
  if (!hudInWorld()) noteSixGoals(state);
  drawCutScene(ctx, state, size, { animationMs: animationMs ?? null });
}
/** Its signed finish at `p` (0 to 1), and the finishes' lengths. */
export function drawMatchupRoundEnd(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize, won: boolean, p: number): void {
  useLayout(state);
  if (!hudInWorld()) noteSixGoals(state);
  drawCutFinish(ctx, state, size, won, p);
}
export const MATCHUP_FINISH_MS = CUT_FINISH_MS;

/** Stage 12 F5 (5 Dec 2026): a finished six-goal run (matchupRev 12+) ends on the Strategy family's plaque. */
export const matchupShowsFinish = (state: MatchupState): boolean => !!state.six && matchupGame.isOver(state);
/** The goals tick off after the buzzer (the stage's matchup.goalTick sounds keep the same steps). */
export const MATCHUP_GOAL_TICK_FROM_MS = 400;
export const MATCHUP_GOAL_TICK_STEP_MS = 180;
/** The goals ticked `ms` after the end (all at once when still). */
export function matchupGoalsTicked(met: number, ms: number, still: boolean): number {
  if (still) return met;
  if (ms < MATCHUP_GOAL_TICK_FROM_MS) return 0;
  return Math.min(met, Math.floor((ms - MATCHUP_GOAL_TICK_FROM_MS) / MATCHUP_GOAL_TICK_STEP_MS) + 1);
}

/** Gold radiates out from the centre on completion. Ice sweeps across a timed-out board. */
function drawMatchupFinish(ctx: CanvasRenderingContext2D, state: MatchupState, size: CanvasSize): void {
  const met = matchupGoalsMet(state);
  const goals = matchupGoalsOf(state);
  const still = reducedMotion();
  const ms = finishPlaqueAge(ctx, state.tick, "matchup");
  const won = state.queue16 ? Boolean(state.full) : met >= goals;
  withSixZoom(ctx, size, () => {
    const { scale, offsetX, offsetY } = matchupTransform(size, L.worldH);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    const ice: number[] = [];
    ctx.beginPath();
    ctx.rect(MATCHUP_BOARD_X, MATCHUP_BOARD_Y, MATCHUP_BOARD_W, L.boardH);
    ctx.clip();
    const aspect = gemAspect.get(ctx) ?? 1;
    for (let i = 0; i < state.cells.length; i++) {
      const { x, y } = centre(i),
        r = Math.floor(i / MATCHUP_SIZE),
        col = i % MATCHUP_SIZE;
      const delay = won ? Math.hypot(r - 4.5, col - 3) * 95 : (0.62 * col + 0.78 * r) * 72;
      const k = still ? 1 : progress((ms - delay) / (won ? 490 : 230));
      if (!k) continue;
      if (won) {
        paintSocket(ctx, x - 25, y - 25, (r + col) % 2);
        ctx.save();
        const burst = progress((k - .52) / .48);
        ctx.globalAlpha = 1 - burst;
        const glow = ctx.createRadialGradient(x,y,2,x,y,38);
        glow.addColorStop(0,"#fff7b8"); glow.addColorStop(.48,"rgba(255,177,14,.6)"); glow.addColorStop(1,"rgba(245,121,0,0)");
        ctx.fillStyle=glow;ctx.fillRect(x-38,y-38,76,76);
        ctx.filter = "sepia(1) saturate(5) brightness(1.65)";
        drawMatchupGem(ctx,state.cells[i]!,x,y,RADIUS);
        ctx.restore();
        if (!still && burst > 0 && burst < 1) {
          for(let j=0;j<6;j++){
            const a=j*Math.PI/3+i;
            ctx.fillStyle=j%2?"#fff5bf":"#ffb60c";ctx.beginPath();
            ctx.ellipse(x+Math.cos(a)*burst*32,y+Math.sin(a)*burst*32,3*(1-burst),3*aspect*(1-burst),0,0,7);ctx.fill();
          }
        }
      } else {
        ice[i] = 2;
        ctx.fillStyle = `rgba(224,250,255,${Math.sin(k * Math.PI) * 0.8})`;
        ctx.fillRect(x - 25, y - 25, 50, 50);
      }
    }
    if (!won) {
      drawIce(ctx, ice, true);
      if (!still && ms > 0) {
        const position=ms/72, x=MATCHUP_BOARD_X+25, y=MATCHUP_BOARD_Y+25;
        const front=ctx.createLinearGradient(x,y,x+310,y+390);
        const at=position/10;
        for (const [offset,opacity] of [[0,.34],[Math.max(0,at-.24),.13],[Math.max(0,at-.05),.78],[at,0]] as const)
          front.addColorStop(Math.min(1,offset),`rgba(174,234,255,${opacity})`);
        ctx.fillStyle=front;ctx.fillRect(MATCHUP_BOARD_X,MATCHUP_BOARD_Y,MATCHUP_BOARD_W,L.boardH);
      }
    } else if (!still && ms > 0) {
      for(let i=0;i<134;i++){
        const t=(ms-140-(i*317)%680)/800;
        if(t<=0 || t>=1)continue;
        const x=MATCHUP_BOARD_X+(i*131)%350+Math.sin(i)*t*35;
        const y=MATCHUP_BOARD_Y+((i*149)%390)-100*t+410*t*t;
        const rad=1.8+(i*17%31)/8;
        const gold=ctx.createRadialGradient(x-1,y-1,0,x,y,rad);
        gold.addColorStop(0,"#fffcdc");gold.addColorStop(.45,"#ffde4c");gold.addColorStop(1,"#ed8804");
        ctx.fillStyle=gold;ctx.beginPath();ctx.ellipse(x,y,rad,rad*aspect,0,0,7);ctx.fill();
      }
    }
  });
  banked(
    ctx,
    size,
    ms,
    won,
    won ? (state.queue16 ? "Every target met" : "Every goal met") : `Time up, ${met} of ${goals} goals`,
    `${state.gemsCleared ?? 0} gems cleared · ${state.treasures ?? 0} ${state.queue16 ? "chests" : "treasures"}`,
  );
}

/** Selected gem glows gold. */
export function drawMatchupArtSelection(ctx: CanvasRenderingContext2D, size: CanvasSize, row: number, col: number): void {
  if (SIX && L.rows === MATCHUP_ROWS) return drawCutSelection(ctx, size, row, col);
  withSixZoom(ctx, size, () => drawSelection(ctx, size, row, col));
}

function drawSelection(ctx: CanvasRenderingContext2D, size: CanvasSize, row: number, col: number): void {
  const { scale, offsetX, offsetY } = matchupTransform(size, L.worldH);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  const x = MATCHUP_BOARD_X + col * MATCHUP_CELL_PX + 2;
  const y = MATCHUP_BOARD_Y + row * MATCHUP_CELL_PX + 2;
  const s = MATCHUP_CELL_PX - 4;
  // A3: a glowing gold frame: a warm wash in the cell, a soft outer glow, a metallic rim and a
  // bright inner line, inside the cell's own square.
  const wash = ctx.createRadialGradient(x + s / 2, y + s / 2, s * 0.2, x + s / 2, y + s / 2, s * 0.7);
  wash.addColorStop(0, "rgba(255,214,110,0)");
  wash.addColorStop(1, "rgba(255,200,80,0.22)");
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.roundRect(x, y, s, s, 8);
  ctx.fill();
  ctx.shadowColor = "rgba(255,196,60,0.95)";
  ctx.shadowBlur = 14;
  const rim = ctx.createLinearGradient(x, y, x + s, y + s);
  rim.addColorStop(0, "#FFE9A3");
  rim.addColorStop(0.45, MATCHUP_GOLD);
  rim.addColorStop(1, "#C98A0E");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(255,246,214,0.75)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 2.5, y + 2.5, s - 5, s - 5, 6);
  ctx.stroke();
  ctx.restore();
}

/** Draw the original gems moving; never interpolate or mutate sim cells. */
export function drawMatchupSwap(
  ctx: CanvasRenderingContext2D,
  state: MatchupState,
  size: CanvasSize,
  tween: MatchupSwapTween,
  elapsedMs: number,
): void {
  if (state.queue16) {
    useLayout(state);
    if (!hudInWorld()) noteSixGoals(state);
    return drawCutSwap(ctx, { ...state, heads: tween.before.heads, lastAnimation: [] }, size, tween.before.cells, tween.a, tween.b, matchupSwapProgress(elapsedMs, tween.rejected));
  }
  const scene = { ...state, heads: tween.before.heads };
  const options = { cells: tween.before.cells, skip: new Set([tween.a, tween.b]) };
  // The two sliding gems are part of the world, so the shared layer's effects (a refused swap's
  // miss puff, Polish 1) paint over them, as over every other gem.
  useLayout(scene);
  if (SIX) { ctx.fillStyle="#180F32"; ctx.fillRect(0,0,size.width,size.height); }
  withSixZoom(ctx, size, () => arcadeFx(ctx, matchupFxFor(state), scene, () => {
    drawSceneWorld(ctx, scene, size, options);
    const { scale, offsetX, offsetY } = matchupTransform(size, L.worldH);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    const a = centre(tween.a);
    const b = centre(tween.b);
    const p = matchupSwapProgress(elapsedMs, tween.rejected);
    drawMatchupGem(ctx, tween.before.cells[tween.a] ?? 0, a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, RADIUS);
    drawMatchupGem(ctx, tween.before.cells[tween.b] ?? 0, b.x + (a.x - b.x) * p, b.y + (a.y - b.y) * p, RADIUS);
    ctx.restore();
  }, size));
  drawSixHudOver(ctx, scene, size);
}

/** The sim with the art renderer swapped in; step/score are the sim's own. */
export const matchupArtGame = { ...matchupGame, draw: drawMatchupArt };

/**
 * Arena scene (15 Oct 2026, display only; arenaScene.renderer.ts): the velvet backdrop
 * continues past the world to the arena box's edges, starting from the world's own
 * bottom colour, with faint margin sparkles. No gems, sockets or anything that moves.
 */
export function matchupArenaScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const W = MATCHUP_WORLD_W, H = view.worldH;
  for (const side of sceneSides(view))
    sceneFill(ctx, side, 0, H, [[0, "#1B1131"], [0.55, "#130E21"], [1, "#0B0B0F"]]);
  const below = sceneBelow(view);
  if (!below) return;
  sceneFill(ctx, below, H, view.bottom, [[0, "#0B0B0F"], [Math.min(0.5, 90 / below.h), "#120D1F"], [1, "#160F28"]]);
  const glow = ctx.createRadialGradient(W / 2, view.bottom, 10, W / 2, view.bottom, Math.max(below.h, W * 0.6));
  glow.addColorStop(0, "rgba(120,80,200,0.14)");
  glow.addColorStop(1, "rgba(120,80,200,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(below.x, below.y, below.w, below.h);
  // Sparkles at the backdrop's own density, clear of the world's edge.
  const count = Math.round((below.w * below.h) / 4700);
  for (let k = 0; k < count; k++) {
    const h = artHash(k, 977);
    const x = below.x + (h % 10007) / 10007 * below.w;
    const y = below.y + 10 + ((h >>> 14) % 10009) / 10009 * Math.max(0, below.h - 14);
    const r = 0.8 + ((h >>> 20) % 3) * 0.6;
    ctx.globalAlpha = 0.25 + ((h >>> 4) % 4) * 0.08;
    ctx.fillStyle = MATCHUP_COLOURS[k % MATCHUP_COLOURS.length] ?? MATCHUP_GOLD;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2.2);
    ctx.lineTo(x + r * 0.5, y - r * 0.5);
    ctx.lineTo(x + r * 2.2, y);
    ctx.lineTo(x + r * 0.5, y + r * 0.5);
    ctx.lineTo(x, y + r * 2.2);
    ctx.lineTo(x - r * 0.5, y + r * 0.5);
    ctx.lineTo(x - r * 2.2, y);
    ctx.lineTo(x - r * 0.5, y - r * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * The Strategy overhaul (15 Nov 2026, display only): the treasure chest's way down. A soft gold trail runs from the
 * chest to the bottom row down its column, and, within three rows of home, a "↓ n" chip sits on the chest's own cell so
 * the player sees how close it is. Read from the settled cells only; nothing here touches the sim.
 */
function drawTreasureTrail(ctx: CanvasRenderingContext2D, state: MatchupState, time: number): void {
  const rows = L.rows;
  const cells = state.cells;
  for (let index = 0; index < cells.length; index++) {
    if (cells[index] !== MATCHUP_TREASURE) continue;
    const row = Math.floor(index / MATCHUP_SIZE);
    const col = index % MATCHUP_SIZE;
    const toGo = rows - 1 - row;
    const x = MATCHUP_BOARD_X + col * MATCHUP_CELL_PX;
    const top = MATCHUP_BOARD_Y + (row + 1) * MATCHUP_CELL_PX;
    const bottom = MATCHUP_BOARD_Y + rows * MATCHUP_CELL_PX;
    if (toGo > 0) {
      const pulse = 0.75 + 0.25 * Math.sin(time * 3);
      const trail = ctx.createLinearGradient(0, top, 0, bottom);
      trail.addColorStop(0, `rgba(242,212,138,${0.22 * pulse})`);
      trail.addColorStop(1, "rgba(242,212,138,0.04)");
      ctx.fillStyle = trail;
      ctx.fillRect(x + MATCHUP_CELL_PX * 0.3, top, MATCHUP_CELL_PX * 0.4, bottom - top);
    }
    if (toGo >= 1 && toGo <= 3) {
      const label = `↓ ${toGo}`;
      ctx.save();
      // On the chest's own cell (its top-right corner), never over a neighbouring gem.
      ctx.font = "800 12px Archivo, ui-sans-serif, sans-serif";
      const w = ctx.measureText(label).width + 8;
      const cx = x + MATCHUP_CELL_PX - w / 2 - 1;
      const cy = MATCHUP_BOARD_Y + row * MATCHUP_CELL_PX + 9;
      ctx.fillStyle = "rgba(14,20,44,0.92)";
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - 8, w, 16, 8);
      ctx.fill();
      ctx.strokeStyle = "#F2D48A";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#F2D48A";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, cy + 0.5);
      ctx.restore();
    }
  }
}

/**
 * The Strategy overhaul, stage 2 (display only; the kit's variants, lib/arcade/strategyFx.ts). On matchupRev 12:
 * a spark flies from each cleared gem of a goal colour still wanted down to that colour's goal under the board; an ice
 * cell broken cracks first (white fault lines over the ice), then shatters into falling shards. Read from the sim's
 * cells and ice each tick, compared with the previous tick's (memory per canvas).
 */
function drawStrategyGemFx(ctx: CanvasRenderingContext2D, state: MatchupState): void {
  if (!state.six) return;
  const m = fxMemory(ctx, "gem-strategy", state.tick, () => ({ tick: -1, cells: [] as number[], ice: [] as number[], sparks: [] as { tick: number; from: number; kind: number }[], cracks: [] as { tick: number; cell: number; step?: "crack" | "shatter" }[] }));
  if (state.tick !== m.tick) {
    if (m.cells.length && m.tick >= 0) {
      for (const cell of state.lastCleared) {
        const kind = m.cells[cell] ?? -1;
        // `kind` here is the goal's colour index (the seventh colour, kind 9, is goal 6).
        const colour = kind === matchupKindOfColour(6) ? 6 : kind;
        if (colour >= 0 && colour < matchupGoalsOf(state) && state.cells[cell] !== kind && m.sparks.length < 18) m.sparks.push({ tick: state.tick, from: cell, kind: colour });
      }
      (state.ice ?? []).forEach((v, cell) => {
        const was = m.ice[cell] ?? 0;
        if (!state.ice2) {
          if (!v && was) m.cracks.push({ tick: state.tick, cell });
        } else if (v < was) {
          // matchupRev 13's two-hit ice: the first hit cracks (fault lines only; the cell stays cracked), the second
          // shatters (shards only); both hits in one swap crack, then shatter.
          m.cracks.push({ tick: state.tick, cell, ...(v ? { step: "crack" as const } : was === 1 ? { step: "shatter" as const } : {}) });
        }
      });
    }
    m.cells = state.cells.slice();
    m.ice = (state.ice ?? []).slice();
    m.tick = state.tick;
  }
  const sparkFx = strategyFx("match");
  const crackFx = strategyFx("wrong");
  const SPARK_T = sparkFx === "full" ? 26 : 16;
  const CRACK_T = 20;
  m.sparks = m.sparks.filter((sp) => state.tick - sp.tick < SPARK_T);
  m.cracks = m.cracks.filter((c) => state.tick - c.tick < CRACK_T);
  if (sparkFx !== "reduced") {
    const g = gemBoard.get(ctx)!;
    const cellW = (g.w * MATCHUP_SIZE + 6) / matchupGoalsOf(state);
    for (const sp of m.sparks) {
      const u = (state.tick - sp.tick) / SPARK_T;
      const a = centre(sp.from);
      const b = { x: MATCHUP_BOARD_X + ((sp.kind + .5) * cellW - 3) * MATCHUP_CELL_PX / g.w, y: MATCHUP_BOARD_Y + L.boardH + (g.strip + g.goalCentre) * MATCHUP_CELL_PX / g.h };
      const e = u * u * (3 - 2 * u);
      const x = a.x + (b.x - a.x) * e;
      const y = a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 30;
      ctx.globalAlpha = u < 0.85 ? 1 : (1 - u) / 0.15;
      ctx.fillStyle = matchupGemColour(matchupKindOfColour(sp.kind)) ?? MATCHUP_GOLD;
      ctx.beginPath();
      ctx.arc(x, y, sparkFx === "full" ? 3.2 : 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(x - 0.8, y - 0.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const c of m.cracks) {
    const age = state.tick - c.tick;
    const x = MATCHUP_BOARD_X + (c.cell % MATCHUP_SIZE) * MATCHUP_CELL_PX;
    const y = MATCHUP_BOARD_Y + Math.floor(c.cell / MATCHUP_SIZE) * MATCHUP_CELL_PX;
    const s = MATCHUP_CELL_PX;
    ctx.save();
    // matchupRev 13: a crack-only hit stays in the crack's look; a shatter-only hit skips it.
    const crackOnly = c.step === "crack";
    if (c.step !== "shatter" && (crackFx === "reduced" || age < 8 || crackOnly)) {
      if (crackOnly && age >= 8 && crackFx !== "reduced") {
        // The crack's flash fades into the cracked ice the board now draws.
        ctx.restore();
        continue;
      }
      // First the crack: the ice still there, faulted with white lines from its centre.
      ctx.globalAlpha = crackFx === "reduced" ? 1 - age / CRACK_T : 0.85;
      ctx.fillStyle = "rgba(200,236,255,0.35)";
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const [dx, dy] of [[-0.4, -0.35], [0.38, -0.3], [0.32, 0.4], [-0.36, 0.32]] as const) {
        ctx.moveTo(x + s / 2, y + s / 2);
        ctx.lineTo(x + s / 2 + dx * s * 0.45 + 2, y + s / 2 + dy * s * 0.45 - 1);
        ctx.lineTo(x + s / 2 + dx * s * 0.9, y + s / 2 + dy * s * 0.9);
      }
      ctx.stroke();
    } else {
      // Then the shards: four slivers falling away and fading, inside the cell's own square.
      const u = c.step === "shatter" ? age / CRACK_T : (age - 8) / (CRACK_T - 8);
      ctx.globalAlpha = 1 - u;
      ctx.fillStyle = "rgba(214,242,255,0.9)";
      const drop = fxAmount(crackFx) * u * u * s * 0.4;
      for (const [dx, dy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.7], [0.72, 0.72]] as const) {
        const cx = x + s * dx + (dx - 0.5) * u * s * 0.3, cy = y + s * dy + drop;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5);
        ctx.lineTo(cx + 4, cy + 3);
        ctx.lineTo(cx - 4, cy + 3);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

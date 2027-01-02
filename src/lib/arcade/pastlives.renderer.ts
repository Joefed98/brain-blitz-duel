/**
 * Past Lives' look (pastRev 1, 27 Dec 2026): Joe's signed pictures (docs/design/new-games-dec26 stage 2, on PR 986). A navy
 * deck of hexagons lit along its seams, steel bars with a pale strip, the Captain from above in gold and every life already
 * lived as him again in cyan light, each with the tail of where it has just been (navy and cyan are its own colours: Joe, 27 Dec). Win: every life's path lit at once round
 * him. Loss: he and the ghost he touched break apart, that ghost's path lit and the rest dim.
 *
 * Since 30 Dec 2026 the deck is a clock: a great dial set into the plate, twelve marks of one second each, whose hand sweeps the
 * life being run and flies back as the next one starts, with a pip on its rim where each past life ends. Old lives sit back
 * behind him and the cells; one that is about to run into him turns coral, and the place they would meet is ringed.
 *
 * Display only: drawn from the state alone. The bounds rule: his shoulders and a ghost's are the body (PAST_BODY) across, a bar
 * is its rectangle, a cell is its radius; arms, cape and light reach past them and nothing there is ever counted as a touch.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import type { Level } from "@/lib/levels/levels";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

import { actionArtVersion, actionSheet, countDots, lightRing, linePath, neon, sparks, tail, vignette, type Pt } from "./actionLook.renderer";
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import { drawCaptainAbove } from "./captain2d.renderer";
import { aboveWalkLarge } from "./captain2d/aboveWalkLarge.data";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { additive, clamp01, dash, drawSprite, easeInOut, easeOut, glow, hash, lerp, radial, rgba, screenScale, screenScaleY, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { PAST_BODY, PAST_CELL, PAST_H, PAST_LEVELS, PAST_W, pastGameFor, PAST_CROSS_AHEAD, pastGhostAt, pastGhostStep, pastMeeting, pastRingCell, type PastGhost, type PastPlan, type PastRev, type PastState } from "./pastlives";

const W = PAST_W;
const H = PAST_H;
const U = 256;
export const PAST_BG = "#041030";
export const PAST_GOLD: Rgb = [255, 201, 74];
export const PAST_CYAN: Rgb = [47, 230, 255];
const WHITE: Rgb = [255, 255, 255];
/** Life k's ghost is this colour: five cyans, from ice to deep blue, so two that cross still read as two. */
export const PAST_HUES: readonly Rgb[] = [[47, 230, 255], [70, 150, 255], [70, 246, 214], [170, 232, 255], [28, 190, 244]];
/** A power cell: warm, so it is never taken for a ghost. */
export const PAST_AMBER: Rgb = [255, 176, 46];
export const pastHue = (k: number): Rgb => PAST_HUES[k % PAST_HUES.length]!;

export const PAST_FINISH_WIN_MS = 3600;
export const PAST_FINISH_LOSS_MS = 3000;
/** The tail behind him, ticks; an old life's is shorter, so ten of them never cover the deck. */
const TAIL = 46;
const GHOST_TAIL = 26;
/** Danger, and only danger: a life about to run into him, and the one that did. */
export const PAST_CORAL: Rgb = [255, 92, 104];
/** The dial: its middle and rim, world px, and the ticks in one turn of its hand (twelve seconds, a mark each). */
const DIAL_X = W / 2;
const DIAL_Y = 402;
const DIAL_R = 170;
const DIAL_LAP = 720;
const STEEL: Rgb = [126, 170, 238];

/* ============================== The deck ============================== */

/** The plate itself, its cells of light turned right down so what runs on it is what shows. */
function paintDeck(c: Ctx): void {
  c.fillStyle = PAST_BG;
  c.fillRect(0, 0, W, H);
  const floor = actionSheet("pastlives/floor");
  if (!floor) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * 0.34;
  c.drawImage(floor, 0, 0, W, H);
  c.globalAlpha = was;
}
/** The clock set into the deck: a face, its rim with sixty ticks and twelve batons, and the grooves of the wheels round it. */
function paintDial(c: Ctx): void {
  const ring = (r: number, w: number, a: number) => {
    c.beginPath();
    c.arc(DIAL_X, DIAL_Y, r, 0, TAU);
    c.strokeStyle = rgba(STEEL, a);
    c.lineWidth = w;
    c.stroke();
  };
  c.beginPath();
  c.arc(DIAL_X, DIAL_Y, DIAL_R + 13, 0, TAU);
  c.fillStyle = radial(c, DIAL_X, DIAL_Y, 0, DIAL_R + 13, [[0, "rgba(28,66,142,0.62)"], [0.62, "rgba(16,42,104,0.6)"], [0.9, "rgba(8,24,70,0.72)"], [1, "rgba(5,16,52,0.85)"]]);
  c.fill();
  ring(DIAL_R + 13, 1.6, 0.5);
  ring(DIAL_R, 1, 0.34);
  ring(DIAL_R - 40, 0.8, 0.16);
  c.lineCap = "butt";
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * TAU;
    const [dx, dy] = [Math.sin(a), -Math.cos(a)];
    const hour = k % 5 === 0;
    c.beginPath();
    c.moveTo(DIAL_X + dx * (DIAL_R - (hour ? 26 : 5)), DIAL_Y + dy * (DIAL_R - (hour ? 26 : 5)));
    c.lineTo(DIAL_X + dx * (DIAL_R - 1), DIAL_Y + dy * (DIAL_R - 1));
    c.strokeStyle = rgba(STEEL, hour ? (k ? 0.36 : 0.62) : 0.28);
    c.lineWidth = hour ? (k ? 5 : 8) : 1.2;
    c.stroke();
  }
  // The wheels it runs on, grooves only: they carry the clock up and down the deck.
  for (const [r, teeth] of [[238, 72], [318, 96], [404, 120]] as const) {
    ring(r, 1, 0.16);
    ring(r + 9, 0.8, 0.1);
    c.beginPath();
    for (let k = 0; k < teeth; k++) {
      const a = (k / teeth) * TAU;
      c.moveTo(DIAL_X + Math.sin(a) * r, DIAL_Y - Math.cos(a) * r);
      c.lineTo(DIAL_X + Math.sin(a) * (r + 9), DIAL_Y - Math.cos(a) * (r + 9));
    }
    c.strokeStyle = rgba(STEEL, 0.13);
    c.lineWidth = 2;
    c.stroke();
  }
}
/** The hand on this life's own time, the light it leaves behind it, and a pip on the rim where each past life's run is over. */
function paintHand(c: Ctx, s: PastState, still: boolean): void {
  c.save();
  // The walls stand on the deck, so the hand goes under them.
  c.beginPath();
  c.rect(0, 0, W, H);
  for (const w of s.plan.walls) c.rect(w.x, w.y, w.w, w.h);
  c.clip("evenodd");
  // As a life ends the hand flies back to the top.
  const last = s.ghosts.length ? s.ghosts[s.ghosts.length - 1]!.path.length >> 1 : 0;
  const back = still || !last || s.lt >= 18 ? 0 : (Math.min(last, DIAL_LAP - 1) / DIAL_LAP) * TAU * (1 - easeOut(s.lt / 18));
  const a = back || ((s.lt % DIAL_LAP) / DIAL_LAP) * TAU;
  const sweep = back ? 0 : Math.min(a, 0.62);
  c.translate(DIAL_X, DIAL_Y);
  for (let q = 0; q < 6; q++) {
    if (sweep <= 0) break;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, DIAL_R - 2, a - Math.PI / 2 - (sweep * (q + 1)) / 6, a - Math.PI / 2);
    c.closePath();
    c.fillStyle = rgba(STEEL, 0.032);
    c.fill();
  }
  s.ghosts.forEach((g, i) => {
    if (g.burnt) return;
    const end = (((g.path.length >> 1) % DIAL_LAP) / DIAL_LAP) * TAU;
    const past = !PAST_LEVELS[s.level].back && s.lt > g.path.length >> 1;
    c.beginPath();
    c.arc(Math.sin(end) * (DIAL_R + 6.5), -Math.cos(end) * (DIAL_R + 6.5), 3.4, 0, TAU);
    c.fillStyle = rgba(pastHue(i), past ? 0.22 : 0.85);
    c.fill();
  });
  c.rotate(a);
  c.beginPath();
  c.moveTo(-4.5, 26);
  c.lineTo(-2.6, -(DIAL_R - 34));
  c.lineTo(0, -(DIAL_R - 6));
  c.lineTo(2.6, -(DIAL_R - 34));
  c.lineTo(4.5, 26);
  c.closePath();
  c.fillStyle = "rgba(176,206,255,0.44)";
  c.fill();
  c.beginPath();
  c.arc(0, 0, 9, 0, TAU);
  c.fillStyle = "#17346f";
  c.fill();
  c.strokeStyle = "rgba(176,206,255,0.6)";
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}
/** A steel bar: the sheet's bar cut in the middle to the wall's own length. */
export function paintPastWall(c: Ctx, x: number, y: number, w: number, h: number): void {
  const kit = actionSheet("pastlives/kit");
  c.fillStyle = "rgba(0,2,16,0.45)";
  c.fillRect(x + 1, y + 4, w, h);
  if (kit) {
    const half = (w > h ? w : h) / 2;
    if (w > h) {
      c.drawImage(kit, 100, 20, half * 2, 44, x, y, half, h);
      c.drawImage(kit, 400 - half * 2, 20, half * 2, 44, x + half, y, half, h);
    } else {
      c.drawImage(kit, 20, 20, 44, half * 2, x, y, w, half);
      c.drawImage(kit, 20, 320 - half * 2, 44, half * 2, x, y + half, w, half);
    }
  } else {
    c.fillStyle = "#10142c";
    c.fillRect(x, y, w, h);
  }
  // The strip's light, over the picture's own.
  additive(c, true);
  c.strokeStyle = "rgba(150,205,255,0.18)";
  c.lineWidth = 7;
  c.lineCap = "round";
  c.beginPath();
  if (w > h) {
    c.moveTo(x + 9, y + h / 2);
    c.lineTo(x + w - 9, y + h / 2);
  } else {
    c.moveTo(x + w / 2, y + 9);
    c.lineTo(x + w / 2, y + h - 9);
  }
  c.stroke();
  additive(c, false);
}
function paintStill(c: Ctx, plan: PastPlan): void {
  paintDeck(c);
  paintDial(c);
  for (const w of plan.walls) paintPastWall(c, w.x, w.y, w.w, w.h);
  vignette(c, 0, 0, W, H, W, H, 0.4);
}

/** The deck past the world's edges: the same plate turned over at each edge, so every seam runs on, and dimmed. */
export function pastScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const c = ctx;
  const y0 = Math.min(0, view.boxTop ?? view.top);
  c.save();
  c.fillStyle = PAST_BG;
  c.fillRect(view.left, y0, view.right - view.left, view.bottom - y0);
  for (let row = Math.floor(y0 / H); row * H < view.bottom; row++)
    for (let col = Math.floor(view.left / W); col * W < view.right; col++) {
      c.save();
      c.translate(col & 1 ? (col + 1) * W : col * W, row & 1 ? (row + 1) * H : row * H);
      c.scale(col & 1 ? -1 : 1, row & 1 ? -1 : 1);
      paintDeck(c);
      c.restore();
    }
  // The clock's wheels run on past the edges with it.
  paintDial(c);
  // Out of play: darker by degrees, with no line round the deck (arcade-fill-check).
  c.fillStyle = "rgba(2,8,24,0.4)";
  c.fillRect(view.left, y0, view.right - view.left, view.bottom - y0);
  for (const [edge, out] of [[0, view.left], [W, view.right]] as const) {
    const g = c.createLinearGradient(edge, 0, edge + Math.sign(out - edge) * 70, 0);
    g.addColorStop(0, "rgba(2,8,24,0)");
    g.addColorStop(1, "rgba(2,8,24,0.6)");
    c.fillStyle = g;
    c.fillRect(Math.min(edge, out), y0, Math.abs(out - edge), view.bottom - y0);
  }
  c.restore();
}
/** The scene is painted again when a picture arrives. */
export const pastSceneKey = (): number => actionArtVersion();

/* ============================== The runners ============================== */

const BOX = 92;
/** The Captain from above, his shoulders the body across: gold as he is, or all one neon as a life already lived. */
export function paintRunner(c: Ctx, x: number, y: number, turn: number, stride: boolean, hue: number | null, size = 1, a = 1): void {
  const was = c.globalAlpha;
  c.save();
  c.translate(x, y);
  c.rotate(turn + Math.PI / 2);
  c.scale(stride ? size : -size, size);
  c.globalAlpha = was * a;
  drawSprite(c, `past-man:${hue ?? "gold"}`, -BOX / 2, -BOX / 2, BOX, BOX, (g) => {
    const man = () => drawCaptainAbove(g, aboveWalkLarge, BOX / 2, BOX / 2, { across: PAST_BODY * 2 });
    man();
    if (hue === null) return;
    const [r, gr, b] = PAST_HUES[hue]!;
    const tint = () => {
      g.globalCompositeOperation = "color";
      g.globalAlpha = 1;
      g.fillStyle = `rgb(${r},${gr},${b})`;
      g.fillRect(0, 0, BOX, BOX);
      g.globalCompositeOperation = "destination-in";
      man();
    };
    tint();
    // Lit from inside: himself again on top as light, then back to his one colour, so nothing turns gold.
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.75;
    man();
    tint();
    // Then his cape takes the light's own colour, pale, so an old life reads as cyan and not as white.
    const pale = (v: number) => Math.round(v * 0.6 + 255 * 0.4);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = `rgb(${pale(r)},${pale(gr)},${pale(b)})`;
    g.fillRect(0, 0, BOX, BOX);
    g.globalCompositeOperation = "destination-in";
    man();
    g.globalCompositeOperation = "source-over";
  }, 3);
  c.restore();
}

const at = (path: readonly number[], i: number): Pt => [path[2 * i]! / U, path[2 * i + 1]! / U];
/** The stretch of a path from step a to step b, every `step`th point and always the last. */
function stretch(path: readonly number[], a: number, b: number, step: number): Pt[] {
  const n = path.length >> 1;
  const last = Math.min(b, n - 1);
  const out: Pt[] = [];
  for (let k = Math.max(0, a); k < last; k += step) out.push(at(path, k));
  if (last >= 0) out.push(at(path, last));
  return out;
}
/** Which way a run is heading at its last step, looking back over it until it has moved. */
function heading(from: (back: number) => Pt | null): number {
  const b = from(0);
  if (b)
    for (let k = 5; k < 40; k += 4) {
      const a = from(k);
      if (a && Math.hypot(b[0] - a[0], b[1] - a[1]) > 7) return Math.atan2(b[1] - a[1], b[0] - a[0]);
    }
  return -Math.PI / 2;
}
const pathHeading = (path: readonly number[], n: number) => heading((k) => (n - k >= 0 && n < path.length >> 1 ? at(path, n - k) : null));
const ghostPoint = (g: PastGhost, lt: number, back: boolean): Pt | null => {
  const i = pastGhostStep(g, lt, back);
  return i < 0 ? null : at(g.path, i);
};

/** A power cell: lit to be taken, or the dark socket of one that lights in the next life. */
export function paintCell(c: Ctx, x: number, y: number, lit: boolean, beat = 0, a = 1): void {
  if (!lit) {
    c.beginPath();
    c.arc(x, y, PAST_CELL - 1.5, 0, TAU);
    c.fillStyle = "rgba(4,10,34,0.55)";
    c.fill();
    c.strokeStyle = rgba(PAST_AMBER, 0.42 * a);
    c.lineWidth = 1.6;
    c.stroke();
    c.beginPath();
    c.arc(x, y, 3, 0, TAU);
    c.fillStyle = rgba(PAST_AMBER, 0.34 * a);
    c.fill();
    return;
  }
  additive(c, true);
  glow(c, x, y, 38 + 4 * beat, PAST_AMBER, 0.66 * a);
  additive(c, false);
  c.beginPath();
  c.arc(x, y, PAST_CELL, 0, TAU);
  c.fillStyle = "#4a2406";
  c.fill();
  c.strokeStyle = rgba(PAST_AMBER, 0.95 * a);
  c.lineWidth = 1.6;
  c.stroke();
  c.beginPath();
  c.arc(x, y, 8, 0, TAU);
  c.fillStyle = "#fff1cf";
  c.fill();
  c.strokeStyle = rgba(PAST_AMBER, 0.9);
  c.lineWidth = 2;
  c.stroke();
  // Only live pickups carry a charge mark. Next life's sockets stay hollow.
  c.fillStyle = "#833600";
  c.beginPath();
  c.moveTo(x + 1, y - 6);
  c.lineTo(x - 4, y + 1);
  c.lineTo(x, y + 1);
  c.lineTo(x - 1, y + 6);
  c.lineTo(x + 4, y - 1);
  c.lineTo(x, y - 1);
  c.closePath();
  c.fill();
}

/** The next life's first cell: a wide hollow ring, nothing in it to pick up yet. */
export function paintNextStart(c: Ctx, q: { x: number; y: number }, beat = 0): void {
  const r = PAST_CELL + 8 + beat * 1.5;
  c.beginPath();
  c.arc(q.x, q.y, r, 0, TAU);
  c.strokeStyle = "rgba(2,8,30,0.7)";
  c.lineWidth = 6;
  c.stroke();
  additive(c, true);
  glow(c, q.x, q.y, 40, PAST_AMBER, 0.22);
  additive(c, false);
  c.beginPath();
  c.arc(q.x, q.y, r, 0, TAU);
  c.strokeStyle = "#fff1cf";
  c.lineWidth = 2.8;
  c.stroke();
}

export function paintShield(c: Ctx, x: number, y: number, s: number, on: boolean): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 16, s / 16);
  c.beginPath();
  c.moveTo(0, -7.5);
  c.quadraticCurveTo(4, -5.5, 6.5, -5.5);
  c.quadraticCurveTo(7, 3.5, 0, 8);
  c.quadraticCurveTo(-7, 3.5, -6.5, -5.5);
  c.quadraticCurveTo(-4, -5.5, 0, -7.5);
  c.fillStyle = on ? "#FFC94A" : "rgba(51,64,95,0.55)";
  c.fill();
  c.strokeStyle = on ? "rgba(255,255,255,0.75)" : "rgba(160,175,215,0.4)";
  c.lineWidth = 1;
  c.stroke();
  c.restore();
}

/** The place a life already lived and he would meet: a coral ring that closes as the moment comes, and the way it gets there. */
function paintMeeting(c: Ctx, way: readonly Pt[], x: number, y: number, k: number): void {
  c.lineCap = "round";
  if (way.length > 2) {
    linePath(c, way);
    c.strokeStyle = "rgba(24,2,14,0.55)";
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = rgba(PAST_CORAL, 0.95);
    c.lineWidth = 3;
    c.stroke();
  }
  const r = 15 + 21 * k;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.strokeStyle = "rgba(24,2,14,0.55)";
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = rgba(PAST_CORAL, 1 - 0.45 * k);
  c.lineWidth = 2.6;
  c.stroke();
}

/* ============================== One frame ============================== */

function finishAt(c: Ctx, s: PastState, still: boolean): number {
  const end = roundEndNow("pastlives");
  if (end) return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
  if (still) return 1;
  return clamp01(finishPlaqueAge(c, s.endTick * 4 + s.ended) / (s.ended === 1 ? PAST_FINISH_WIN_MS : PAST_FINISH_LOSS_MS));
}

function drawPastWorld(ctx: CanvasRenderingContext2D, s: PastState, size: CanvasSize): void {
  const c = ctx;
  const still = reducedMotion() || Boolean(roundEndNow("pastlives")?.still);
  const low = arcadeReducedEffects();
  c.save();
  c.scale(size.width / W, size.height / H);
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  const sx = screenScale(c);
  const sy = screenScaleY(c);
  deviceLayer(c, `past:${actionArtVersion()}:${s.plan.walls.map((w) => `${w.x},${w.y},${w.w}`).join(";")}`, (g) => paintStill(g, s.plan));
  if (s.ended) paintFinish(c, s, finishAt(c, s, still), still, low);
  else paintRun(c, s, still, low);

  // The shields and the lives, in screen px.
  c.scale(1 / sx, 1 / sy);
  const o = PAST_LEVELS[s.level];
  if (livesOnCanvas(s.shields)) for (let i = 0; i < o.shields; i++) {
    const p = livesSlot(i, { size: 16, gap: 3 });
    paintShield(c, p.x - 2, p.y, 16, i < s.shields);
    // The one just lost goes out in coral, so the eye finds what the touch cost.
    const hit = i === s.shields ? [...s.moments].reverse().find((m) => m.k === "touch") : undefined;
    const k = hit ? (s.tick - hit.t) / 44 : 1;
    if (k >= 1 || still || s.ended) continue;
    const was = c.globalAlpha;
    c.globalAlpha = was * (1 - k);
    glow(c, p.x - 2, p.y, 24, PAST_CORAL, 0.9);
    paintShield(c, p.x - 2, p.y, 16 + 16 * easeOut(k), true);
    c.globalAlpha = was;
  }
  countDots(c, W * sx, 20, s.ended === 1 ? s.plan.lives.length : s.life, s.plan.lives.length, PAST_CYAN);
  c.restore();
}

function paintRun(c: Ctx, s: PastState, still: boolean, low: boolean): void {
  const o = PAST_LEVELS[s.level];
  const { lt, tick } = s;
  const x = s.x / U;
  const y = s.y / U;
  const beat = still ? 0 : Math.sin(tick / 9);
  // Who is about to reach him, if he runs on as he is.
  const meets = s.ghosts.map((g) => (g.burnt || s.cover > PAST_CROSS_AHEAD ? null : pastMeeting(s, g)));
  paintHand(c, s, still);

  // The life after this one: where its cells will light.
  for (const q of s.plan.lives[s.life + 1] ?? []) paintCell(c, q.x, q.y, false);
  const ring = pastRingCell(s);

  additive(c, true);
  // Where each ghost is about to go: always on Easy and Normal; on Hard and Expert only as it is about to cross him.
  {
    c.lineCap = "round";
    dash(c, [1, 7]);
    c.lineWidth = 3;
    s.ghosts.forEach((g, i) => {
      if (g.burnt) return;
      let p: Pt[] = [];
      if (o.look) p = stretch(g.path, lt, lt + o.look, 2);
      else {
        const meet = meets[i]?.in ?? 0;
        for (let k = 0; meet && k <= meet + 4; k += 2) {
          const q = ghostPoint(g, lt + k, o.back);
          if (q) p.push(q);
        }
      }
      if (p.length < 3) return;
      linePath(c, p);
      c.strokeStyle = rgba(pastHue(i), 0.6);
      c.stroke();
    });
    dash(c, []);
  }
  // Where everyone has just been.
  s.ghosts.forEach((g, i) => {
    if (g.burnt || pastGhostStep(g, lt, o.back) < 0) return;
    const p: Pt[] = [];
    for (let k = Math.min(GHOST_TAIL, lt - 1); k >= 0; k -= 3) {
      const q = ghostPoint(g, lt - k, o.back);
      if (q) p.push(q);
    }
    // The life just lived is the freshest; the older ones are fainter.
    tail(c, p, 8, pastHue(i), i === s.ghosts.length - 1 ? 0.7 : 0.45, low);
  });
  const n = (s.path.length >> 1) - 1;
  tail(c, stretch(s.path, n - TAIL, n, 3), 15, PAST_GOLD, 1.3, low);
  additive(c, false);

  // Two cells left: the hollow ring where the next life will start, so he can choose where to end this one.
  if (ring >= 0) paintNextStart(c, s.plan.lives[s.life + 1]![ring]!, beat);

  // The lives already lived.
  s.ghosts.forEach((g, i) => {
    const hue = i % PAST_HUES.length;
    if (g.burnt) return;
    const p = pastGhostAt(g, lt, o.back);
    if (!p) {
      // Its run over, it leaves the deck in a ring.
      const gone = (lt - (g.path.length >> 1)) / 22;
      if (gone < 1 && !still) {
        const e = at(g.path, (g.path.length >> 1) - 1);
        additive(c, true);
        lightRing(c, e[0], e[1], 8 + 24 * easeOut(gone), 1.4, pastHue(i), 1 - gone);
        additive(c, false);
      }
      return;
    }
    const gx = p.x / U;
    const gy = p.y / U;
    const near = Boolean(meets[i]?.hit);
    additive(c, true);
    glow(c, gx, gy, near ? 46 : 32, near ? PAST_CORAL : pastHue(i), near ? 0.9 : 0.34);
    additive(c, false);
    paintRunner(c, gx, gy, heading((k) => (lt - k >= 1 ? ghostPoint(g, lt - k, o.back) : null)), Math.floor((lt + i * 5) / 12) % 2 === 0, hue, 1, near ? 1 : 0.86);
  });

  // This life's cells, over the old lives: a ghost never hides what he is after.
  s.plan.lives[s.life]!.forEach((q, i) => {
    if (s.got & (1 << i)) return;
    const fresh = s.life > 0 && lt < 16 && !still ? lt / 16 : 1;
    paintCell(c, q.x, q.y, true, beat, 0.4 + 0.6 * fresh);
  });

  // The ones about to run into him: where, and how soon.
  s.ghosts.forEach((g, i) => {
    const m = meets[i];
    if (!m?.hit) return;
    const way: Pt[] = [];
    for (let k = 0; k <= m.in; k += 2) {
      const q = ghostPoint(g, lt + k, o.back);
      if (q) way.push(q);
    }
    paintMeeting(c, way, m.x / U, m.y / U, m.in / PAST_CROSS_AHEAD);
  });

  // The Captain, lifted off everything under him: covered (a life beginning, or just touched) he stands in a gold ring that runs out.
  glow(c, x, y, 40, [2, 6, 24], 0.85);
  additive(c, true);
  glow(c, x, y, 51, PAST_GOLD, 0.8);
  additive(c, false);
  const moving = n > 2 && (s.path[2 * n] !== s.path[2 * (n - 1)] || s.path[2 * n + 1] !== s.path[2 * (n - 1) + 1]);
  const turn = n > 6 ? pathHeading(s.path, n) : carriedHeading(s, n);
  paintRunner(c, x, y, turn, !moving || Math.floor(tick / 11) % 2 === 0, null);
  if (s.cover) {
    const k = s.cover / 50;
    c.strokeStyle = rgba([255, 240, 190], 0.9);
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(k));
    c.stroke();
  }
  if (!still) paintMoments(c, s, low);
}
/** In a life's first steps, he still faces the way the last one ended. */
function carriedHeading(s: PastState, n: number): number {
  const last = s.ghosts[s.ghosts.length - 1]?.path;
  if (n > 2) {
    const [a, b] = [at(s.path, 0), at(s.path, n)];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 4) return Math.atan2(b[1] - a[1], b[0] - a[0]);
  }
  return last ? pathHeading(last, (last.length >> 1) - 1) : -Math.PI / 2;
}

function paintMoments(c: Ctx, s: PastState, low: boolean): void {
  // Which life it was: the one that touched him lights its whole run, white where it struck, and breaks up there.
  for (const m of s.moments) {
    const g = m.k === "touch" ? s.ghosts[m.n] : undefined;
    const k = (s.tick - m.t) / 60;
    if (!g || k >= 1) continue;
    const a = 1 - span(k, 0.45, 1);
    additive(c, true);
    neon(c, stretch(g.path, 0, g.path.length >> 1, 4), 2.2, PAST_CORAL, 0.75 * a, WHITE, low);
    additive(c, false);
    const was = c.globalAlpha;
    c.globalAlpha = was * a;
    const step = pastGhostStep(g, s.lt - (s.tick - m.t), PAST_LEVELS[s.level].back);
    const p: Pt = step >= 0 ? at(g.path, step) : [m.x / U, m.y / U];
    paintShattered(c, p[0], p[1], step >= 0 ? pathHeading(g.path, step) : -Math.PI / 2, m.n % PAST_HUES.length, easeOut(k * 1.6), 3);
    c.globalAlpha = was;
  }
  additive(c, true);
  for (const m of s.moments) {
    const age = s.tick - m.t;
    const x = m.x / U;
    const y = m.y / U;
    if (m.k === "cell" && age < 24) {
      const k = age / 24;
      lightRing(c, x, y, PAST_CELL + 26 * easeOut(k), 1.8, PAST_AMBER, 1 - k);
      if (!low) sparks(c, x, y, 14, 40, k, [255, 232, 180], 1 - k, m.t, 1.5);
    } else if (m.k === "life" && age < 40) {
      // A life ends and every one of them starts again: a ring of its colour rolls out from him.
      const k = age / 40;
      lightRing(c, x, y, 20 + 170 * easeOut(k), 2.4, pastHue(m.n - 1), 1 - k);
      glow(c, x, y, 90, WHITE, 0.6 * (1 - span(k, 0, 0.35)));
      s.ghosts.forEach((g, i) => {
        if (g.burnt || !g.path.length) return;
        const p = at(g.path, 0);
        lightRing(c, p[0], p[1], 34 * (1 - easeOut(k)) + 8, 1.4, pastHue(i), 1 - k);
      });
    } else if (m.k === "near" && age < 26) {
      // A brush that cost nothing: a quick white arc off his shoulder.
      const k = age / 26;
      lightRing(c, s.x / U, s.y / U, 20 + 12 * easeOut(k), 1.8, [206, 240, 255], 1 - k);
      sparks(c, x, y, low ? 8 : 18, 42, k, [206, 240, 255], 1 - k, m.t, 1.6);
    } else if (m.k === "touch" && age < 46) {
      const k = age / 46;
      const hue = PAST_CORAL;
      glow(c, x, y, 86 + 26 * k, hue, 0.94 * (1 - k) * (1 - k));
      lightRing(c, x, y, 18 + 60 * easeOut(k), 3 - 1.6 * k, hue, 1 - k);
      sparks(c, x, y, low ? 16 : 40, 96, k, hue, 1 - k, m.t, 1.9);
    }
  }
  additive(c, false);
}

/** A runner broken into six pieces, `k` 0 to 1 how far they have flown. */
function paintShattered(c: Ctx, x: number, y: number, turn: number, hue: number | null, k: number, seed: number): void {
  for (let q = 0; q < 6; q++) {
    const an = (q / 6) * TAU + 0.4;
    const d = (15 + hash(seed, q) * 14) * easeOut(k);
    c.save();
    c.translate(x + Math.cos(an) * d, y + Math.sin(an) * d);
    c.rotate((hash(seed, q + 9) - 0.5) * 0.9 * k);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 60, an - 0.54, an + 0.54);
    c.closePath();
    c.clip();
    paintRunner(c, 0, 0, turn, true, hue, 1.2);
    c.restore();
  }
}

function paintFinish(c: Ctx, s: PastState, p: number, still: boolean, low: boolean): void {
  const win = s.ended === 1;
  const x = s.x / U;
  const y = s.y / U;
  const n = (s.path.length >> 1) - 1;
  const drawn = still ? 1 : easeInOut(span(p, 0.02, win ? 0.42 : s.life === s.plan.lives.length - 1 ? 0.62 : 0.36));
  additive(c, true);
  s.ghosts.forEach((g, i) => {
    const hot = s.ended === 2 && i === s.by;
    const len = g.path.length >> 1;
    neon(c, stretch(g.path, 0, Math.round((len - 1) * drawn), 4), hot ? 3.2 : 2, pastHue(i), win ? 0.8 : hot ? 1 : 0.24, hot ? WHITE : pastHue(i), low);
  });
  neon(c, stretch(s.path, 0, n, 4), 3.2, PAST_GOLD, 1, WHITE, low);
  additive(c, false);
  const turn = pathHeading(s.path, n);
  if (win) {
    const k = still ? 1 : easeOut(span(p, 0.3, 0.62));
    additive(c, true);
    glow(c, x, y, 190, [255, 217, 138], 0.9 * Math.max(k, still ? 1 : span(p, 0, 0.1) * 0.5));
    lightRing(c, x, y, 74 * easeOut(k), 2.4, PAST_GOLD, 0.9 * k);
    lightRing(c, x, y, 148 * k, 1.8, pastHue(2), 0.5 * k);
    sparks(c, x, y, low ? 30 : 90, 150, k, [255, 226, 160], still ? 1 : 1 - 0.35 * span(p, 0.7, 1), 7, 1.8);
    additive(c, false);
    // He turns to face up the screen, and stands up off the deck.
    const from = Math.atan2(Math.sin(turn + Math.PI / 2), Math.cos(turn + Math.PI / 2));
    paintRunner(c, x, y, lerp(from, 0, k) - Math.PI / 2, true, null, lerp(1, 1.34, k));
  } else if (s.ended === 2) {
    const hue = pastHue(s.by);
    const g = s.ghosts[s.by];
    const back = PAST_LEVELS[s.level].back;
    const step = g ? pastGhostStep(g, s.lt, back) : -1;
    const q = g && step >= 0 ? at(g.path, step) : ([x, y] as Pt);
    const k = still ? 1 : span(p, 0, 0.42);
    const settle = still ? 0.8 : 1 - 0.3 * span(p, 0.5, 1);
    additive(c, true);
    glow(c, x, y, 150, hue, 0.95 * settle);
    glow(c, x, y, 50, WHITE, 0.8 * settle);
    additive(c, false);
    if (g) paintShattered(c, q[0], q[1], pathHeading(g.path, step), s.by % PAST_HUES.length, k, 3);
    paintShattered(c, x, y, turn, null, k, 5);
    additive(c, true);
    lightRing(c, x, y, 62 * easeOut(k), 2.2, hue, settle);
    sparks(c, x, y, low ? 26 : 80, 120, k, [206, 240, 255], settle, 11, 1.8);
    additive(c, false);
  } else {
    // The clock: this life's cells go out one by one, and he stands where he stopped.
    s.plan.lives[s.life]!.forEach((q, i) => {
      if (!(s.got & (1 << i))) paintCell(c, q.x, q.y, !still && p < 0.2 + i * 0.09);
    });
    additive(c, true);
    glow(c, x, y, 58, PAST_GOLD, 0.6 - 0.4 * (still ? 1 : p));
    additive(c, false);
    paintRunner(c, x, y, turn, true, null);
  }
}

/** The shared miss effect only: everything else is the game's own. */
export const PAST_FX: ArcadeFxSpec<PastState> = {
  game: "pastlives",
  world: "space",
  width: W,
  height: H,
  shake: false,
  edgeGlow: false,
  events: [],
  misses: [{ count: (s) => PAST_LEVELS[s.level].shields - s.shields }],
};
/** The sim game with this art: what the stage and the stills draw. */
export function pastArtGame(level?: Level | null, rev?: PastRev): ArcadeGame<PastState, ArcadeInputEvent | null> {
  return { ...pastGameFor(level, rev), draw: withArcadeFx(PAST_FX, drawPastWorld) };
}
export { drawPastWorld };

/* ============================== The run's picture ============================== */

/** Every life's path at once, as the reveal shows a run. */
export function drawPastRunPicture(ctx: CanvasRenderingContext2D, s: PastState, size: CanvasSize): void {
  const c = ctx;
  c.save();
  c.clearRect(0, 0, size.width, size.height);
  c.scale(size.width / W, size.height / H);
  paintStill(c, s.plan);
  additive(c, true);
  s.ghosts.forEach((g, i) => neon(c, stretch(g.path, 0, g.path.length, 4), 2.6, pastHue(i), i === s.by ? 1 : 0.7, i === s.by ? WHITE : pastHue(i)));
  neon(c, stretch(s.path, 0, s.path.length, 4), 3.4, PAST_GOLD, 1);
  additive(c, false);
  if (s.ended !== 1) for (const [i, q] of s.plan.lives[s.life]!.entries()) if (!(s.got & (1 << i))) paintCell(c, q.x, q.y, false);
  paintRunner(c, s.x / U, s.y / U, pathHeading(s.path, (s.path.length >> 1) - 1), true, null, 1.5);
  c.restore();
}

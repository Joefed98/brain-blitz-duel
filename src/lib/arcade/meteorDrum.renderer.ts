/**
 * Meteor's drum (31 Dec 2026; off, src/config/meteorDrumConfig.ts): snakeRev 19's board rolled into a glass tube, after the
 * signed clip docs/design/mockups-dec-2026/meteor-3d/3-drum-played-well.mp4. The board's 34 rows go round the tube and its
 * 19 columns along it, so the two edges that join on the flat board join here to the eye as well; the tube's two ends are
 * joined too, and a ring at the far end shows where the comet will come out. A softly turning view keeps the comet in front.
 *
 * Display only, on the flat board's own state: the sim, the deal, the input log and the score know nothing of it. The board
 * is turned a quarter on the tube, so the stage turns a swipe with drumTurn before it is queued.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import { hudInWorld } from "./hudPlacement";
import { JZ_FONT } from "./joulzArt.renderer";
import { COLS, FINISH_S, headBall, hole, incoming, meteorBoard, rock, rockForm, ROWS, shields, sky, star } from "./meteorLoops.renderer";
import { isMeteorRush, meteorRushFalling, meteorRushFar, meteorRushLv, meteorRushOnLane, meteorRushOver, meteorRushStepTicks, type SnakeRushState } from "./meteorRush";
import {
  drawMeteorRush, rushAsked, rushBead, rushEvents, rushGoldBeat, rushGoldLeft, rushHeat, rushPairColour, rushPanel, rushRing, rushStarLeft, rushTouched, rushTrail, RUSH_ICE, RUSH_LANE, RUSH_SKIM, skimSparks,
  type RushEvent, type RushTrail,
} from "./meteorRush.renderer";
import { RUSH_SKIM_OLD } from "./meteorRushTuning";
import { endClock } from "./retroEnd.renderer";
import type { FootSize } from "./retroFoot.renderer";
import { clamp, css, easeOut, glow, hash, lerp, mix, neon, puff, rgb, shock, smooth, spark, starburst, TAU, type Ctx, type Rgb } from "./retroGlow.renderer";
import { snakeStunned, type SnakeState } from "./snake";
import type { SnakeTurn } from "./snakeTurns";

/** The way the thumb goes on the tube, as the board's own turn: up is a column on, right is a row on. */
export const drumTurn = (turn: SnakeTurn): SnakeTurn => ((turn + 1) % 4) as SnakeTurn;
/** The screen's way for each of the board's four headings: the other way about. */
const WAYS = [[-1, 0], [0, -1], [1, 0], [0, 1]] as const;

/** The tube, in squares: its radius, the eye's distance and the lens (px at 390 wide). */
const R = ROWS / TAU, FAR = 34, LENS = 1056;
/** The tube's edge as the eye sees it, as an angle from its front. */
const EDGE = Math.acos(R / FAR);
/** The size the art is drawn at before it is scaled to where it stands. */
const BASE = 20;

/* ================================ The view ================================ */

interface Cam { tick: number; yaw: number; v: number; cut: number }
const cams = new WeakMap<object, Cam>();
const round = (d: number): number => { const x = ((d % ROWS) + ROWS) % ROWS; return x > ROWS / 2 ? x - ROWS : x; };

/** The row at the front of the tube: a soft spring that leans into the way the comet is going and never snaps. */
function view(key: object, s: SnakeRushState, trail: RushTrail): number {
  const row = trail.spots[0]!.row;
  const moving = !s.dead && !snakeStunned(s) && !meteorRushOver(s) && trail.inside < 0;
  const way = s.dir === 2 ? 1 : s.dir === 0 ? -1 : 0;
  const speed = moving ? (way * 60) / meteorRushStepTicks(s) : 0;
  const warp = s.ru.mark?.kind === "warp" ? s.ru.mark.tick : -1;
  let c = cams.get(key);
  const jump = !!c && warp >= 0 && warp !== c.cut && (trail.inside < 0 || trail.inside >= 0.5);
  if (!c || s.tick < c.tick || s.tick - c.tick > 45 || jump) {
    cams.set(key, (c = { tick: s.tick, yaw: row, v: 0, cut: warp }));
    return c.yaw;
  }
  for (; c.tick < s.tick; c.tick++) {
    if (trail.inside >= 0 && trail.inside < 0.5) continue;
    const w = 7;
    c.v += (w * w * round(row + (moving ? way * 2.2 : 0) - c.yaw) + 2 * w * (speed * 0.8 - c.v)) / 60;
    c.yaw += c.v / 60;
  }
  c.yaw = ((c.yaw % ROWS) + ROWS) % ROWS;
  return c.yaw;
}

export interface Pt { x: number; y: number; /** A square's size here. */ s: number; /** 1 facing the eye, 0 at the tube's edge, less behind. */ face: number }
export interface Eye {
  W: number; H: number; cx: number; cy: number; u: number;
  /** Where a place on the tube stands on the screen; `lift` is how far off the glass, in squares. */
  put: (row: number, col: number, lift?: number) => Pt;
  /** The same by its angle from the front. */
  turn: (angle: number, col: number, lift?: number) => Pt;
  angle: (row: number) => number;
}
export function eyeOf(W: number, H: number, yaw: number): Eye {
  const k = Math.min(W / 390, H / 776), F = LENS * k, cx = W / 2, cy = H / 2;
  const angle = (row: number) => (round(row - yaw) / ROWS) * TAU;
  const turn = (a: number, col: number, lift = 0): Pt => {
    const r = R + lift, d = FAR - Math.cos(a) * r;
    return { x: cx + (F * Math.sin(a) * r) / d, y: cy - (F * (col - (COLS - 1) / 2)) / d, s: F / d, face: (FAR * Math.cos(a) - R) / (FAR - R) };
  };
  return { W, H, cx, cy, u: W / 390, turn, angle, put: (row, col, lift = 0) => turn(angle(row), col, lift) };
}
const cellAt = (e: Eye, cell: number, lift = 0): Pt => e.put(Math.trunc(cell / COLS), cell % COLS, lift);

/** Draws a piece of the flat board's art standing on the tube: inside, a square is BASE across and the piece is at 0, 0. */
function stand(ctx: Ctx, p: Pt, draw: () => void, a = 1): void {
  if (a <= 0.01) return;
  const was = ctx.globalAlpha;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s / BASE, p.s / BASE);
  ctx.globalAlpha = was * a;
  draw();
  ctx.restore();
}

/* ================================ The tube ================================ */

const LIGHTS = ([[[-0.6, 0.7, 0.4], "#7A35E8"], [[0.9, 0.1, -0.3], "#D0358F"], [[-0.1, -0.9, 0.35], "#12A593"], [[0.1, 0.5, -0.85], "#3A4BE8"]] as const).map(([d, col]) => {
  const l = Math.hypot(...d);
  return { d: d.map((v) => v / l), col: rgb(col) };
});
/** The signed sky's four colours laid over the tube by where a point is, on near black. */
function tint(row: number, t: number): Rgb {
  const a = (row / ROWS) * TAU, y = 1.05 - 2.1 * t, l = Math.hypot(1, y);
  const d = [Math.sin(a) / l, y / l, Math.cos(a) / l];
  const out: [number, number, number] = [11, 8, 34];
  for (const { d: q, col } of LIGHTS) {
    const k = Math.max(0, d[0]! * q[0]! + d[1]! * q[1]! + d[2]! * q[2]!) ** 1.7 * 0.62;
    for (let i = 0; i < 3; i++) out[i] = Math.min(255, out[i]! + col[i]! * k);
  }
  return out;
}
const TINTS = Array.from({ length: ROWS }, (_, row) => [0, 0.5, 1].map((t) => tint(row, t)));

/** One row of the board: a strip down the tube. */
function strip(ctx: Ctx, e: Eye, row: number): Pt {
  const a = e.turn(e.angle(row - 0.5), -0.5), b = e.turn(e.angle(row + 0.5), -0.5);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(b.x, 2 * e.cy - b.y);
  ctx.lineTo(a.x, 2 * e.cy - a.y);
  ctx.closePath();
  return a;
}
/** A line round the tube at `col`, over the side that faces the eye (or the other). */
function ringPath(ctx: Ctx, e: Eye, col: number, from = -EDGE, to = EDGE): void {
  for (let i = 0; i <= 18; i++) {
    const p = e.turn(lerp(from, to, i / 18), col);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
}
/** A band round the tube, one column wide. */
function bandPath(ctx: Ctx, e: Eye, col: number, from: number, to: number): void {
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) { const p = e.turn(lerp(from, to, i / 18), col + 0.5); ctx.lineTo(p.x, p.y); }
  for (let i = 18; i >= 0; i--) { const p = e.turn(lerp(from, to, i / 18), col - 0.5); ctx.lineTo(p.x, p.y); }
  ctx.closePath();
}

function glass(ctx: Ctx, e: Eye, near: boolean): void {
  for (let row = 0; row < ROWS; row++) {
    const face = e.put(row, 9).face;
    if (face > 0 !== near) continue;
    const top = strip(ctx, e, row).y;
    const shade = near ? 0.34 + 0.72 * Math.min(1, face) ** 0.8 : 0;
    const g = ctx.createLinearGradient(0, 2 * e.cy - top, 0, top);
    TINTS[row]!.forEach((c, i) => g.addColorStop(i / 2, near ? css(mix("#05030F", mix(c, "#FFFFFF", row % 2 ? 0.045 : 0), shade), 0.66) : css(mix(c, "#05030F", 0.45), 0.6)));
    ctx.fillStyle = g;
    ctx.fill();
    if (near) {
      ctx.strokeStyle = `rgba(190,180,255,${0.05 + 0.1 * shade})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }
  if (!near) return;
  ctx.strokeStyle = "rgba(190,180,255,0.12)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let c = 0.5; c < COLS - 1; c++) ringPath(ctx, e, c);
  ctx.stroke();
}
function rims(ctx: Ctx, e: Eye): void {
  for (const col of [-0.5, COLS - 0.5]) {
    neon(ctx, (c) => {
      for (let i = 0; i <= 48; i++) {
        const p = e.turn((i / 48) * TAU, col);
        if (i) c.lineTo(p.x, p.y);
        else c.moveTo(p.x, p.y);
      }
    }, "#9C8CFF", 1.4 * e.u, { a: 0.6, bloom: 0.7, core: "#E9E4FF" });
  }
}
/** Lanes: a lit road with chevrons both ways, because either way along it is quick. The one being ridden shines. */
function lanes(ctx: Ctx, s: SnakeRushState, e: Eye): void {
  const head = s.body[0]!;
  const riding = !s.dead && meteorRushOnLane(s.ru, head, s.dir);
  const chevron = (p: Pt, along: boolean, squash: number, a: number) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale((p.s / BASE) * squash, p.s / BASE);
    ctx.strokeStyle = css(mix(RUSH_LANE, "#FFFFFF", 0.35), 0.7 * a);
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const w of [-1, 1]) {
      if (along) { ctx.moveTo(-3.6, w * 2.6); ctx.lineTo(0, w * 5.6); ctx.lineTo(3.6, w * 2.6); }
      else { ctx.moveTo(w * 2.6, -3.6); ctx.lineTo(w * 5.6, 0); ctx.lineTo(w * 2.6, 3.6); }
    }
    ctx.stroke();
    ctx.restore();
  };
  for (const row of s.ru.laneRows) {
    const mid = e.put(row, 9);
    const on = riding && s.dir % 2 === 1 && Math.trunc(head / COLS) === row;
    strip(ctx, e, row);
    ctx.fillStyle = css(RUSH_LANE, mid.face > 0 ? (on ? 0.5 : 0.26) : 0.1);
    ctx.fill();
    if (mid.face <= 0.03) continue;
    ctx.strokeStyle = css(RUSH_LANE, 0.75);
    ctx.lineWidth = 1.2 * e.u;
    ctx.stroke();
    for (let c = 0; c < COLS; c++) chevron(e.put(row, c), true, Math.cos(e.angle(row)), clamp(mid.face * 3));
  }
  for (const col of s.ru.laneCols) {
    const on = riding && s.dir % 2 === 0 && head % COLS === col;
    bandPath(ctx, e, col, -EDGE, EDGE);
    ctx.fillStyle = css(RUSH_LANE, on ? 0.5 : 0.26);
    ctx.fill();
    ctx.strokeStyle = css(RUSH_LANE, 0.75);
    ctx.lineWidth = 1.2 * e.u;
    ctx.beginPath();
    ringPath(ctx, e, col - 0.5);
    ringPath(ctx, e, col + 0.5);
    ctx.stroke();
    for (let row = 0; row < ROWS; row++) {
      const p = e.put(row, col);
      if (p.face > 0.03) chevron(p, false, Math.cos(e.angle(row)), clamp(p.face * 3));
    }
  }
}

/** Lays a drawing flat on the glass, narrowed as the tube turns away. */
function lay(ctx: Ctx, e: Eye, cell: number, draw: () => void): void {
  const row = Math.trunc(cell / COLS), col = cell % COLS;
  const p = e.put(row, col), l = e.put(row - 0.4, col), r = e.put(row + 0.4, col);
  ctx.save();
  ctx.transform((r.x - l.x) / (0.8 * BASE), (r.y - l.y) / (0.8 * BASE), 0, p.s / BASE, p.x, p.y);
  draw();
  ctx.restore();
}

/* ================================ What is on it ================================ */

const STAR_W = 20, GOLD_W = 24, ROCK_W = 21, BEAD_R = 9.4, HEAD_R = 10.6;

/** A place on the tube, faded where it goes over an end, and again where it comes in at the other. */
function eachPlace(e: Eye, spot: { row: number; col: number }, draw: (p: Pt, a: number) => void, lift = 0.34): void {
  const over = spot.col < 0 ? -spot.col : spot.col > COLS - 1 ? spot.col - (COLS - 1) : 0;
  draw(e.put(spot.row, spot.col, lift), 1 - over);
  if (over > 0) draw(e.put(spot.row, spot.col < 0 ? spot.col + COLS : spot.col - COLS, lift), over);
}

/** What stands on the far side, seen dimly through the glass. */
function behind(ctx: Ctx, s: SnakeRushState, e: Eye, trail: RushTrail): void {
  const mouths = s.warps ?? [];
  // The way through the middle, between two mouths.
  for (let i = 0; i + 1 < mouths.length; i += 2) {
    const a = cellAt(e, mouths[i]!), b = cellAt(e, mouths[i + 1]!);
    neon(ctx, (c) => { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }, rushPairColour(s, mouths[i]!), 4 * e.u, { a: 0.3, core: "#FFFFFF" });
  }
  for (const m of mouths) { const p = cellAt(e, m); if (p.face <= 0) glow(ctx, p.x, p.y, p.s, rushPairColour(s, m), 0.6); }
  for (const cell of s.rocks ?? []) { const p = cellAt(e, cell, 0.3); if (p.face <= 0) stand(ctx, p, () => rock(ctx, 0, 0, ROCK_W, rockForm(cell)), 0.3); }
  const n = trail.spots.length;
  for (let i = n - 1; i > 0; i--) eachPlace(e, trail.spots[i]!, (p, a) => { if (p.face <= 0) stand(ctx, p, () => rushBead(ctx, 0, 0, BEAD_R, i, n, 1, 0), 0.32 * a); });
}
/** A star behind the glass: faint, in a broken ring. */
function through(ctx: Ctx, e: Eye, cell: number, gold: boolean): void {
  const p = cellAt(e, cell);
  if (p.face > 0.02) return;
  stand(ctx, p, () => star(ctx, 0, 0, gold ? GOLD_W : STAR_W, gold, 1, 0.5), 0.55);
  ctx.save();
  ctx.setLineDash([3 * e.u, 5 * e.u]);
  ctx.strokeStyle = css(gold ? "#FFD84A" : RUSH_ICE, 0.85);
  ctx.lineWidth = 1.6 * e.u;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 17 * e.u, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function inFront(ctx: Ctx, s: SnakeRushState, e: Eye): void {
  const spin = reducedMotion() ? 0 : s.tick / 90;
  (s.warps ?? []).forEach((cell, i) => { if (cellAt(e, cell).face > 0.05) lay(ctx, e, cell, () => hole(ctx, 0, 0, 23, i, i % 2 ? -spin : spin, 1)); });
  for (const cell of s.rocks ?? []) { const p = cellAt(e, cell, 0.3); if (p.face > 0) stand(ctx, p, () => rock(ctx, 0, 0, ROCK_W, rockForm(cell)), clamp(0.3 + p.face * 3)); }
  const p = cellAt(e, s.pellet, 0.34);
  if (p.face > 0.02) {
    const born = easeOut((s.tick - s.ru.starAt) / 20);
    if (born < 1) shock(ctx, p.x, p.y, lerp(120, 22, born) * e.u, RUSH_ICE, 2.6 * e.u, 0.35 + 0.6 * (1 - born));
    stand(ctx, p, () => { star(ctx, 0, 0, STAR_W * lerp(0.4, 1, born)); rushRing(ctx, 0, 0, 14.5, rushStarLeft(s), false, 1, 1); });
  }
  const g = (s.gold ?? -1) >= 0 ? cellAt(e, s.gold!, 0.34) : null;
  if (g && g.face > 0.02) {
    const beat = rushGoldBeat(s), come = easeOut((s.tick - s.ru.goldFrom) / 14);
    if (come < 1) shock(ctx, g.x, g.y, lerp(90, 26, come) * e.u, "#FFD84A", 3 * e.u, 1 - come * 0.7);
    stand(ctx, g, () => { star(ctx, 0, 0, GOLD_W * lerp(0.4, 1, come), true, 0.4 + 0.6 * beat); rushRing(ctx, 0, 0, 16.5, rushGoldLeft(s), true, 1, beat); });
  }
}
function falling(ctx: Ctx, s: SnakeRushState, e: Eye): void {
  const warn = meteorRushLv(s).warn;
  for (const slot of meteorRushFalling(s)) {
    const p = cellAt(e, slot.cell, 0.3);
    stand(ctx, p, () => incoming(ctx, 0, 0, BASE / 2, clamp(1 - (slot.tick - s.tick) / warn), 1), p.face > 0 ? 1 : 0.3);
  }
  const slots = s.rockSlots ?? [];
  for (let i = (s.rockSlot ?? 0) - 1; i >= 0 && s.tick - slots[i]!.tick < 20; i--) {
    const k = (s.tick - slots[i]!.tick) / 20, p = cellAt(e, slots[i]!.cell, 0.3);
    if (p.face <= 0) continue;
    stand(ctx, p, () => {
      glow(ctx, 0, 0, 34, "#FF7A3A", 0.9 * (1 - k));
      shock(ctx, 0, 0, lerp(12, 28, easeOut(k)), "#FF8A4A", 2, 0.8 * (1 - k));
      for (let j = 0; j < 4; j++) puff(ctx, (j % 2 ? 1 : -1) * lerp(8, 20, easeOut(k)), j < 2 ? 6 : -4, lerp(4, 8, k), 0.6 * (1 - k), 0.5, j);
    });
  }
}

/** Streaks past the head while it is quick, as on the flat board. */
function streaks(ctx: Ctx, s: SnakeRushState, e: Eye, head: Pt, quick: number): void {
  if (quick <= 0.02 || reducedMotion() || arcadeReducedEffects()) return;
  const [wx, wy] = WAYS[s.dir]!;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const seed = Math.floor(s.tick / 9 + i / 9 + i * 7), t = (s.tick / 9 + i / 9) % 1;
    const off = (hash(seed, i) - 0.5) * 100 * e.u, far = lerp(-34, 120, t) * e.u, len = lerp(16, 44, t) * e.u;
    const x = head.x - wx * far + wy * off, y = head.y - wy * far - wx * off;
    ctx.strokeStyle = css(RUSH_SKIM, 0.42 * quick * Math.sin(Math.PI * t));
    ctx.lineWidth = 1.8 * e.u;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - wx * len, y - wy * len);
    ctx.stroke();
  }
  ctx.restore();
}
function events(ctx: Ctx, s: SnakeRushState, e: Eye, list: readonly RushEvent[], head: Pt): void {
  for (const ev of list) {
    const age = s.tick - ev.tick, p = cellAt(e, ev.cell, 0.34);
    if ((ev.kind === "star" || ev.kind === "gold") && age < 18 && p.face > 0) {
      const gold = ev.kind === "gold", col = gold ? "#FFC24A" : RUSH_ICE, k = age / 18;
      const big = gold ? lerp(26, 52, clamp(ev.gain / 13)) : lerp(18, 40, clamp((ev.gain - 1) / 4));
      stand(ctx, p, () => {
        if (age < 9) star(ctx, 0, 0, (gold ? GOLD_W : STAR_W) * (1 - age / 9), gold);
        shock(ctx, 0, 0, lerp(9, big, easeOut(k)), col, 2.4, 0.9 * (1 - k));
        for (let i = 0; i < (gold ? 9 : 6); i++) {
          const q = (i * TAU) / (gold ? 9 : 6) + 0.35, d = lerp(8, big + 7 * hash(i, 2), easeOut(k));
          spark(ctx, Math.cos(q) * d, Math.sin(q) * d, lerp(6, 2, k), col, 1 - k);
        }
      });
    } else if (ev.kind === "skim") {
      if (age < 22 && p.face > 0) {
        const [wx, wy] = WAYS[ev.dir]!;
        for (const cell of rushTouched(s, ev)) {
          const by = cellAt(e, cell, 0.34);
          skimSparks(ctx, p, by, { x: -wx, y: -wy }, age / 22, p.s / BASE, ev.tick);
        }
      }
      if (ev.first && age < 16) shock(ctx, head.x, head.y, lerp(16, 80, easeOut(age / 16)) * e.u, RUSH_SKIM, 3.4 * e.u, 0.95 * (1 - age / 16));
    } else if (ev.kind === "crash" && !s.dead && age < 30) {
      const k = age / 30;
      starburst(ctx, head.x, head.y, 70 * e.u * (1 - k), 1 - k, "#FFB08A");
      shock(ctx, head.x, head.y, lerp(16, 84, easeOut(k)) * e.u, "#FF586A", 3.4 * e.u, 1 - k);
    }
  }
}

/** Where a star out of sight is: an arrow at the side, the short way round to it, and how many squares off it is. */
function pointers(ctx: Ctx, s: SnakeRushState, e: Eye, headRow: number): void {
  const taken: number[] = [];
  for (const [cell, gold] of [[s.pellet, false], [s.gold ?? -1, true]] as const) {
    if (cell < 0) continue;
    const p = cellAt(e, cell);
    if (p.face > 0.3) continue;
    const side = round(Math.trunc(cell / COLS) - headRow) >= 0 ? 1 : -1;
    const col = gold ? "#FFD84A" : RUSH_ICE, u = e.u;
    const x = side > 0 ? e.W - 14 * u : 14 * u;
    let y = clamp(p.y, 40 * u, e.H - 60 * u);
    for (const o of taken) if (Math.abs(o - y) < 52 * u) y = o + (y >= o ? 52 : -52) * u;
    taken.push(y);
    const beat = reducedMotion() ? 1 : 0.8 + 0.2 * Math.sin(s.tick / 7);
    glow(ctx, x, y, 24 * u, col, 0.6 * beat);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [w, c] of [[8, "#05030F"], [4.5, css(col, beat)]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w * u;
      ctx.beginPath();
      ctx.moveTo(x - side * 5 * u, y - 11 * u);
      ctx.lineTo(x + side * 6 * u, y);
      ctx.lineTo(x - side * 5 * u, y + 11 * u);
      ctx.stroke();
    }
    ctx.font = `800 ${15 * u}px ${JZ_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3.5 * u;
    ctx.strokeStyle = "rgba(4,5,12,0.85)";
    const text = String(meteorRushFar(s.body[0]!, cell));
    ctx.strokeText(text, x, y + 25 * u);
    ctx.fillStyle = col;
    ctx.fillText(text, x, y + 25 * u);
  }
}
/** Near an end and heading for it: a ring at the other end, where the comet will come in. */
function wayIn(ctx: Ctx, s: SnakeRushState, e: Eye, row: number, col: number): void {
  const left = s.dir === 1 ? COLS - 1 - col : s.dir === 3 ? col : 99;
  if (left > 5) return;
  const p = e.put(row, s.dir === 1 ? 0 : COLS - 1, 0.2);
  const a = clamp(1 - left / 6);
  glow(ctx, p.x, p.y, p.s * 1.4, "#FFD15A", 0.6 * a);
  neon(ctx, (c) => c.arc(p.x, p.y, p.s * lerp(0.9, 0.55, a), 0, TAU), "#FFD15A", 2 * e.u, { a: 0.9 * a });
}

/** Through the middle: rings of the pair's colour come past, over a dark that hides the view's turn. */
function tunnel(ctx: Ctx, s: SnakeRushState, e: Eye, inside: number): void {
  const a = Math.sin(Math.PI * clamp(inside)) ** 0.7, col = rushPairColour(s, s.ru.mark!.cell);
  ctx.fillStyle = `rgba(10,4,24,${0.9 * a})`;
  ctx.fillRect(0, 0, e.W, e.H);
  if (reducedMotion()) return;
  for (let j = 0; j < 7; j++) {
    const k = ((j / 7 + inside * 1.3) % 1) ** 2.2;
    neon(ctx, (c) => c.arc(e.cx, e.cy, (14 + 480 * k) * e.u, 0, TAU), col, (2 + 8 * k) * e.u, { a: 0.8 * a * (1 - k * 0.6) });
  }
}

/* ================================ One moment ================================ */

/** How long the tube stays up after the run ends, before the flat board's own finish takes over (s). */
const HOLD = 0.28;

export function drawMeteorDrum(ctx: Ctx, state: SnakeState, size: FootSize): void {
  if (!isMeteorRush(state)) return;
  const s = state;
  const end = endClock("snake", meteorRushOver(s), FINISH_S);
  if (end && end.t >= HOLD) {
    drawMeteorRush(ctx, s, size);
    const k = 1 - smooth(HOLD, HOLD * 2, end.t);
    if (k > 0) { ctx.fillStyle = `rgba(5,3,15,${k})`; ctx.fillRect(0, 0, size.width, size.height + (size.foot ?? 0)); }
    return;
  }
  const v = meteorBoard(size.width, size.height + (size.foot ?? 0), size.foot);
  const { W, H, u } = v;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  sky(ctx, v);
  ctx.fillStyle = "rgba(4,3,16,0.42)";
  ctx.fillRect(0, 0, W, H);
  if (!size.strip) {
    rushPanel(size, s);
    const trail = rushTrail(s);
    const list = rushEvents(ctx, s);
    const e = eyeOf(W, size.height, view(ctx, s, trail));
    const at = trail.spots[0]!;
    const n = trail.spots.length;
    glow(ctx, e.cx, e.cy, 340 * u, "#6B4BFF", 0.32);
    glass(ctx, e, false);
    behind(ctx, s, e, trail);
    glass(ctx, e, true);
    rims(ctx, e);
    lanes(ctx, s, e);
    through(ctx, e, s.pellet, false);
    if ((s.gold ?? -1) >= 0) through(ctx, e, s.gold!, true);
    inFront(ctx, s, e);
    const heat = rushHeat(s), held = snakeStunned(s), safe = s.ru.safe > 0 || held;
    if (heat > 0) {
      const m = Math.min(n, 2 + Math.max(2, s.ru.burst));
      for (let i = m - 1; i >= 0; i--) eachPlace(e, trail.spots[i]!, (p, a) => { if (p.face > 0) glow(ctx, p.x, p.y, p.s * lerp(1.3, 2, 1 - i / m), RUSH_SKIM, 0.42 * heat * (1 - i / m) * a); });
    }
    for (let i = n - 1; i > 0; i--) eachPlace(e, trail.spots[i]!, (p, a) => { if (p.face > 0) stand(ctx, p, () => rushBead(ctx, 0, 0, BEAD_R, i, n, 1, heat), a * (safe && i >= RUSH_SKIM_OLD ? 0.45 : 1)); });
    falling(ctx, s, e);
    const head = e.put(at.row, at.col, 0.34);
    const lane = meteorRushOnLane(s.ru, s.body[0]!, s.dir);
    if (trail.inside < 0) wayIn(ctx, s, e, at.row, at.col);
    streaks(ctx, s, e, head, trail.inside >= 0 || held ? 0 : Math.max(heat, lane ? 0.7 : 0));
    const small = trail.inside >= 0 ? 1 - 0.75 * trail.inside : 1;
    eachPlace(e, at, (p, a) => {
      if (heat > 0) glow(ctx, p.x, p.y, p.s * 2.1, RUSH_SKIM, 0.6 * heat * a);
      stand(ctx, p, () => {
        headBall(ctx, 0, 0, HEAD_R * small, arcadeReducedEffects() ? 0.8 : 1, 1);
        rushAsked(ctx, s, 0, 0, HEAD_R * small, WAYS);
      }, a);
    });
    if (safe) neon(ctx, (c) => c.arc(head.x, head.y, head.s * 0.85 + (reducedMotion() ? 0 : Math.sin(s.tick / 5)) * u, 0, TAU), "#7FE9FF", 2 * u, { a: held ? 1 : 0.55 });
    events(ctx, s, e, list, head);
    if (trail.inside >= 0) tunnel(ctx, s, e, trail.inside);
    else pointers(ctx, s, e, at.row);
    const crash = [...list].reverse().find((x) => x.kind === "crash");
    if (hudInWorld()) shields(ctx, s.grace ?? 0, meteorRushLv(s).recoveries, u, reducedMotion() || !crash ? 1 : (s.tick - crash.tick) / 34);
  }
  if (end) { ctx.fillStyle = `rgba(5,3,15,${smooth(HOLD * 0.4, HOLD, end.t)})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

/**
 * Meteor's look for snakeRev 19 (the rush, 31 Dec 2026): the signed space, stars, rocks, wormholes, comet and finishes of
 * meteorLoops.renderer.ts, with what this game adds: the comet glides from square to square, speed lanes run across the
 * board, a ring round each star shows what it is still worth, and a skim throws sparks off the thing it passed and sets the
 * comet alight for as long as its burst lasts.
 *
 * The board is the sim's 19 by 34 squares over the whole picture. The comet is drawn only over squares the sim has it on:
 * the head leaves its last square as the sim moves it, and stands on its new one as the next turn is taken, so a turn shows
 * exactly where the thumb asked for it. Every solid thing stays within 2 px of its square.
 *
 * Display only: it reads the state, ages everything by the sim tick (the finishes by the round-end clock) and never writes
 * to it. What the comet does is worked out here once (rushTrail, rushEvents), for this board and for the drum
 * (meteorDrum.renderer.ts).
 */
import { deviceLayer } from "./cache.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { stdLine } from "./arcadeStandard";
import { reducedMotion } from "./art.renderer";
import { hudInWorld } from "./hudPlacement";
import {
  bead, COLS, FINISH_S, fitted, freshColour, headBall, headR, hole, incoming, lit, meteorBoard, PAIRS, rock, rockFinish, rockForm, ROWS, shields, sky, SPEC, star, step12, tailFinish, timeFinish, winFinish,
  type Point, type TailPaint, type View,
} from "./meteorLoops.renderer";
import { isMeteorRush, meteorRushAhead, meteorRushBeside, meteorRushFalling, meteorRushLv, meteorRushOnLane, meteorRushOver, meteorRushStepTicks, meteorRushWorth, RUSH_DX, RUSH_DY, type MeteorRushMark, type SnakeRushState } from "./meteorRush";
import { RUSH_GOLD_POINTS, RUSH_SAFE_STEPS, RUSH_SKIM_OLD, RUSH_STAR_POINTS, RUSH_WORTH_MAX, RUSH_WORTH_MIN } from "./meteorRushTuning";
import { banked, endClock } from "./retroEnd.renderer";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import { clamp, css, easeOut, glow, hash, lerp, mix, neon, puff, ramp, sheet, shock, spark, starburst, TAU, pixelsPerUnit, type Ctx, type Rgb } from "./retroGlow.renderer";
import { snakeStunned, type SnakeState } from "./snake";
import type { SnakeLoopsState } from "./snakeLoops";

export const RUSH_LANE = "#A78BFF";
export const RUSH_ICE = "#8FD8FF";
/** A skim's own light: white hot at the touch, cyan behind. */
export const RUSH_SKIM = "#7DF9FF";

/* ================================ What the comet is doing ================================ */

/** Where a bead stands, in squares from the top left; `row` and `col` can be up to one square past an edge it is going round. */
export interface RushSpot { i: number; row: number; col: number }

const around = (d: number, size: number): number => (d > size / 2 ? d - size : d < -size / 2 ? d + size : d);
/** Part way from one square to the next, round an edge if that is the way; a wormhole's jump is made in one. */
function between(a: number, b: number, p: number, i: number): RushSpot {
  const ra = Math.trunc(a / COLS), ca = a % COLS;
  const dr = around(Math.trunc(b / COLS) - ra, ROWS), dc = around((b % COLS) - ca, COLS);
  if (Math.abs(dr) + Math.abs(dc) > 1) return { i, row: Math.trunc(b / COLS), col: b % COLS };
  return { i, row: ra + dr * p, col: ca + dc * p };
}

export interface RushTrail {
  /** 0 as the head leaves its last square, 1 as it stands on its new one. */
  p: number;
  /** Head first, then the tail to its end. */
  spots: RushSpot[];
  /** Inside a wormhole: 0 at the mouth to 1 as it comes out (-1 when it is not in one). */
  inside: number;
}
export function rushTrail(s: SnakeRushState): RushTrail {
  const { body } = s;
  const n = body.length;
  // Held after a crash, and until its first move from there, it stands still; so does a finished run.
  const still = s.dead || meteorRushOver(s) || snakeStunned(s) || s.ru.safe === RUSH_SAFE_STEPS;
  const p = still ? 1 : clamp(s.sinceMove / meteorRushStepTicks(s));
  const inside = !still && s.ru.inside > 0 && s.sinceMove < s.ru.inside ? s.sinceMove / s.ru.inside : -1;
  const spots: RushSpot[] = [];
  for (let i = 0; i < n; i++) spots.push(i + 1 < n ? between(body[i + 1]!, body[i]!, p, i) : between(body[i]!, body[i]!, 1, i));
  if (inside >= 0 && s.ru.mark?.kind === "warp") spots[0] = between(body[1] ?? body[0]!, s.ru.mark.cell, Math.min(1, inside * 1.6), 0);
  return { p, spots, inside };
}

/** What is worth showing for a moment after it happened. */
export interface RushEvent { kind: MeteorRushMark["kind"] | "skim"; tick: number; cell: number; to: number; gain: number; side: number; dir: number; first: boolean }
interface Memo { tick: number; last: RushEvent[]; skims: number; seenMark: number; seenSkim: number }
const memos = new WeakMap<object, Memo>();
const KEEP = 60;

/** The whole points a star or gold star just taken added to the score. */
function gained(s: SnakeRushState, mark: MeteorRushMark): number {
  const lv = meteorRushLv(s);
  return mark.kind === "gold"
    ? stdLine(RUSH_GOLD_POINTS, s.ru.goldWorth, lv.goldFull) - stdLine(RUSH_GOLD_POINTS, s.ru.goldWorth - mark.worth, lv.goldFull)
    : stdLine(RUSH_STAR_POINTS, s.ru.worth, lv.starsFull) - stdLine(RUSH_STAR_POINTS, s.ru.worth - mark.worth, lv.starsFull);
}
/** The last second's events, newest last, kept per canvas (the sim keeps only its last mark). */
export function rushEvents(key: object, s: SnakeRushState): readonly RushEvent[] {
  let m = memos.get(key);
  if (!m || s.tick < m.tick) memos.set(key, (m = { tick: s.tick, last: [], skims: s.ru.skims, seenMark: -1, seenSkim: -1 }));
  const mark = s.ru.mark;
  if (mark && mark.tick !== m.seenMark && s.tick - mark.tick < KEEP) {
    m.seenMark = mark.tick;
    m.last.push({ kind: mark.kind, tick: mark.tick, cell: mark.cell, to: mark.to, gain: mark.kind === "star" || mark.kind === "gold" ? gained(s, mark) : 0, side: 0, dir: s.dir, first: false });
  }
  if (s.ru.skimAt >= 0 && s.ru.skimAt !== m.seenSkim && s.tick - s.ru.skimAt < KEEP && s.ru.side) {
    m.seenSkim = s.ru.skimAt;
    m.last.push({ kind: "skim", tick: s.ru.skimAt, cell: s.body[0]!, to: s.body[0]!, gain: 0, side: s.ru.side, dir: s.dir, first: s.ru.skims !== m.skims });
  }
  m.skims = s.ru.skims;
  m.tick = s.tick;
  while (m.last.length && s.tick - m.last[0]!.tick >= KEEP) m.last.shift();
  return m.last;
}

/** Squares the last skim touched: the rocks or tail right beside the head. */
export function rushTouched(s: SnakeRushState, e: RushEvent): number[] {
  const out: number[] = [];
  if (e.side & 1) out.push(meteorRushBeside(e.cell, (e.dir + 3) % 4));
  if (e.side & 2) out.push(meteorRushBeside(e.cell, (e.dir + 1) % 4));
  return out;
}
/** How alight the comet is: 1 while a burst runs, dying over its last two squares. */
export const rushHeat = (s: SnakeRushState): number => (s.dead ? 0 : clamp(s.ru.burst / 2));

/** The colour of a bead `i` of `n`: the comet's spectrum over its whole length, the older part a little darker. */
export function rushColour(i: number, n: number): Rgb {
  if (i < RUSH_SKIM_OLD) return freshColour(i, RUSH_SKIM_OLD);
  const t = Math.round(((i - RUSH_SKIM_OLD) / Math.max(24, n - RUSH_SKIM_OLD)) * 16) / 16;
  return step12(mix(ramp(SPEC.slice(6), t), "#140C38", 0.12));
}
/** One bead: the newest in their own light; the older ones, which can be skimmed, solid with a dark edge and a pale rim. */
export function rushBead(ctx: Ctx, x: number, y: number, r: number, i: number, n: number, u: number, heat: number): void {
  const col = rushColour(i, n);
  if (i < RUSH_SKIM_OLD) {
    lit(ctx, x, y, r, heat > 0 && i < 6 ? step12(mix(col, "#E9FFFF", 0.45 * heat * (1 - i / 6))) : col, lerp(1.2, 0.85, i / RUSH_SKIM_OLD), u);
    return;
  }
  bead(ctx, x, y, r * 0.95, col, "rush", [[0, mix(col, "#FFFFFF", 0.62)], [0.34, mix(col, "#FFFFFF", 0.12)], [0.86, mix(col, "#0A0720", 0.34)], [1, mix(col, "#E6DEFF", 0.45)]], "#04020F", u);
}

/** What a star is still worth, as a ring that closes; the gold star's runs down with its stay and beats at the end. */
export function rushRing(ctx: Ctx, x: number, y: number, r: number, left: number, gold: boolean, u: number, beat: number): void {
  const col = gold ? "#FFD84A" : RUSH_ICE;
  ctx.strokeStyle = css(col, 0.2);
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  if (left > 0.01) neon(ctx, (c) => c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * left), col, 2.6 * u, { a: 0.95 * beat, bloom: 0.8, cap: "butt" });
}
export const rushStarLeft = (s: SnakeRushState): number => (meteorRushWorth(s.ru.starAt, s.tick) - RUSH_WORTH_MIN) / (RUSH_WORTH_MAX - RUSH_WORTH_MIN);
export const rushGoldLeft = (s: SnakeRushState): number => clamp(((s.goldEnd ?? 0) - s.tick) / meteorRushLv(s).goldLife);
/** A gold star about to go beats. */
export const rushGoldBeat = (s: SnakeRushState): number => ((s.goldEnd ?? 0) - s.tick > 60 || reducedMotion() ? 1 : 0.55 + 0.45 * Math.cos(((s.goldEnd ?? 0) - s.tick) / 3.2));

/** The state as the signed finishes read it: the star left on the board, the gold star, and a tail RUSH_SKIM_OLD squares fresh. */
export function rushAsLoops(s: SnakeRushState): SnakeLoopsState {
  return {
    ...s,
    lp: { level: s.ru.level, trail: RUSH_SKIM_OLD, safe: 0, grow: 0, turns: [], singles: [s.pellet], group: [], gold: s.gold ?? -1, groups: [], enclosed: 0, captures: 0, empties: 0, wraps: 0, done: s.ru.done, mark: null, bright: RUSH_SKIM_OLD },
  };
}

/* ================================ The flat board ================================ */

/** A lane's band with chevrons both ways: it is quick whichever way it is flown. */
function lanes(ctx: Ctx, s: SnakeRushState, v: View): void {
  const boardW = v.cx * COLS, boardH = v.cy * ROWS;
  const key = `${s.ru.laneRows.join()}/${s.ru.laneCols.join()}`;
  const art = sheet(`met-lanes:${key}:${Math.round(boardW)}x${Math.round(boardH)}`, boardW, boardH, Math.min(2, pixelsPerUnit(ctx)), (c) => {
    const band = (x: number, y: number, w: number, h: number, across: boolean) => {
      c.fillStyle = css(RUSH_LANE, 0.17);
      c.fillRect(x, y, w, h);
      c.fillStyle = css(RUSH_LANE, 0.6);
      if (across) { c.fillRect(x, y, w, 1.2 * v.u); c.fillRect(x, y + h - 1.2 * v.u, w, 1.2 * v.u); }
      else { c.fillRect(x, y, 1.2 * v.u, h); c.fillRect(x + w - 1.2 * v.u, y, 1.2 * v.u, h); }
      c.strokeStyle = css(mix(RUSH_LANE, "#FFFFFF", 0.25), 0.62);
      c.lineWidth = 2 * v.u;
      c.lineCap = "round";
      c.lineJoin = "round";
      const step = across ? v.cx * 1.9 : v.cy * 1.9;
      const long = across ? w : h;
      const n = Math.floor(long / step);
      for (let i = 0; i < n; i++) {
        const at = (long / n) * (i + 0.5);
        for (const way of [-1, 1]) {
          const a = 3.4 * v.u, b = 4.6 * v.u, gap = 3.2 * v.u;
          c.beginPath();
          if (across) { const X = x + at + way * gap, Y = y + h / 2; c.moveTo(X, Y - b); c.lineTo(X + way * a, Y); c.lineTo(X, Y + b); }
          else { const X = x + w / 2, Y = y + at + way * gap; c.moveTo(X - b, Y); c.lineTo(X, Y + way * a); c.lineTo(X + b, Y); }
          c.stroke();
        }
      }
    };
    for (const row of s.ru.laneRows) band(0, row * v.cy, boardW, v.cy, true);
    for (const col of s.ru.laneCols) band(col * v.cx, 0, v.cx, boardH, false);
  });
  if (art) ctx.drawImage(art, 0, 0, boardW, boardH);
  // The one being ridden shines.
  const head = s.body[0]!;
  if (!s.dead && meteorRushOnLane(s.ru, head, s.dir)) {
    const p = v.at(head);
    ctx.save();
    ctx.beginPath();
    if (s.dir % 2) ctx.rect(0, p.y - v.cy / 2, boardW, v.cy);
    else ctx.rect(p.x - v.cx / 2, 0, v.cx, boardH);
    ctx.clip();
    glow(ctx, p.x, p.y, 120 * v.u, RUSH_LANE, 0.9);
    ctx.restore();
  }
}
/** A faint square grid: how far off a rock is can be read at a glance. */
function grid(ctx: Ctx, v: View): void {
  ctx.fillStyle = "rgba(190,180,255,0.07)";
  const w = Math.max(0.6, v.u * 0.8);
  for (let c = 1; c < COLS; c++) ctx.fillRect(c * v.cx - w / 2, 0, w, v.cy * ROWS);
  for (let r = 1; r < ROWS; r++) ctx.fillRect(0, r * v.cy - w / 2, v.cx * COLS, w);
}

const spotAt = (v: View, row: number, col: number): Point => ({ x: (col + 0.5) * v.cx, y: (row + 0.5) * v.cy });
/** A spot, and the same spot come round the edge it is crossing. */
function eachSpot(v: View, spot: { row: number; col: number }, draw: (p: Point) => void): void {
  draw(spotAt(v, spot.row, spot.col));
  const row = spot.row < 0 ? spot.row + ROWS : spot.row > ROWS - 1 ? spot.row - ROWS : spot.row;
  const col = spot.col < 0 ? spot.col + COLS : spot.col > COLS - 1 ? spot.col - COLS : spot.col;
  if (row !== spot.row || col !== spot.col) draw(spotAt(v, row, col));
}

/** The comet's tail as this game draws it, for the finishes (the comet at rest). */
const restTail: TailPaint = (ctx, s, v, paint) => {
  const n = s.body.length;
  for (let i = n - 1; i > 0; i--) {
    const p = v.at(s.body[i]!);
    if (!paint?.(i, p)) rushBead(ctx, p.x, p.y, v.r, i, n, v.u, 0);
  }
};

/** The flame a burst or a lane pulls out behind the head: as long as the burst has left to run. */
function flame(ctx: Ctx, s: SnakeRushState, v: View, trail: RushTrail, heat: number): void {
  const n = Math.min(trail.spots.length, 2 + Math.max(2, s.ru.burst));
  for (let i = n - 1; i >= 0; i--) {
    const k = 1 - i / n;
    eachSpot(v, trail.spots[i]!, (p) => {
      glow(ctx, p.x, p.y, v.r * lerp(2.6, 3.9, k), RUSH_SKIM, 0.42 * heat * k);
    });
  }
}
/** Short streaks streaming back past the head: how fast it is going, seen from the corner of the eye. */
function streaks(ctx: Ctx, s: SnakeRushState, v: View, head: Point, quick: number): void {
  if (quick <= 0.02 || reducedMotion() || arcadeReducedEffects()) return;
  const dx = -RUSH_DX[s.dir]!, dy = -RUSH_DY[s.dir]!;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const seed = Math.floor(s.tick / 9 + i / 9 + i * 7);
    const t = (s.tick / 9 + i / 9) % 1;
    const off = (hash(seed, i) - 0.5) * 74 * v.u;
    const far = lerp(-26, 92, t) * v.u;
    const len = lerp(12, 34, t) * v.u;
    const x = head.x + dx * far - dy * off, y = head.y + dy * far + dx * off;
    ctx.strokeStyle = css(RUSH_SKIM, 0.42 * quick * Math.sin(Math.PI * t));
    ctx.lineWidth = 1.6 * v.u;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx * len, y + dy * len);
    ctx.stroke();
  }
  ctx.restore();
}

const SKIM = 22;
/** The touch itself: a white line between the head and what it passed, and sparks thrown back off it. */
export function skimSparks(ctx: Ctx, at: Point, by: Point, back: Point, k: number, u: number, seed: number): void {
  const x = lerp(at.x, by.x, 0.5), y = lerp(at.y, by.y, 0.5);
  const a = 1 - k;
  glow(ctx, x, y, 26 * u * lerp(0.7, 1.2, k), RUSH_SKIM, 0.8 * a);
  if (k < 0.5) {
    const h = 10 * u;
    neon(ctx, (c) => { c.moveTo(x - back.x * h, y - back.y * h); c.lineTo(x + back.x * h, y + back.y * h); }, RUSH_SKIM, 3 * u, { a: 1 - k * 2 });
  }
  const nx = Math.sign(at.x - by.x), ny = Math.sign(at.y - by.y);
  const n = arcadeReducedEffects() ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const out = (0.15 + 0.7 * hash(i, seed)) * 26 * u;
    const far = easeOut(k) * (18 + 34 * hash(i, seed + 1)) * u;
    spark(ctx, x + back.x * far + nx * out * k, y + back.y * far + ny * out * k, lerp(5.5, 1.5, k) * u, i % 3 ? RUSH_SKIM : "#FFF3C0", a);
  }
}

function board(ctx: Ctx, s: SnakeRushState, v: View, hit: number, trail: RushTrail | null): void {
  const u = v.u;
  const spin = reducedMotion() ? 0 : s.tick / 90;
  (s.warps ?? []).forEach((cell, i) => {
    const p = v.at(cell);
    hole(ctx, p.x, p.y, fitted(v, 30.8 * u), i, i % 2 ? -spin : spin, u);
  });
  for (const cell of s.rocks ?? []) {
    if (cell === hit) continue;
    const p = v.at(cell);
    rock(ctx, p.x, p.y, fitted(v, 24 * u), rockForm(cell));
  }
  if (!trail) return;
  const p = v.at(s.pellet);
  // A new star calls the eye from anywhere on the board: a ring falls in on it.
  const born = easeOut((s.tick - s.ru.starAt) / 20);
  if (born < 1) shock(ctx, p.x, p.y, lerp(120, 17, born) * u, RUSH_ICE, 2.6 * u, 0.35 + 0.6 * (1 - born));
  star(ctx, p.x, p.y, fitted(v, 18 * u) * lerp(0.4, 1, born));
  rushRing(ctx, p.x, p.y, 16.5 * u, rushStarLeft(s), false, u, 1);
  if ((s.gold ?? -1) >= 0) {
    const g = v.at(s.gold!);
    const beat = rushGoldBeat(s);
    const come = easeOut((s.tick - s.ru.goldFrom) / 14);
    if (come < 1) shock(ctx, g.x, g.y, lerp(80, 20, come) * u, "#FFD84A", 3 * u, 1 - come * 0.7);
    glow(ctx, g.x, g.y, 46 * u, "#FFB000", 0.5 * beat);
    star(ctx, g.x, g.y, fitted(v, 26 * u) * lerp(0.4, 1, come), true, 0.4 + 0.6 * beat);
    rushRing(ctx, g.x, g.y, 20.5 * u, rushGoldLeft(s), true, u, beat);
  }
}
function rocksComing(ctx: Ctx, s: SnakeRushState, v: View): void {
  const warn = meteorRushLv(s).warn;
  for (const slot of meteorRushFalling(s)) {
    const p = v.at(slot.cell);
    incoming(ctx, p.x, p.y, Math.min(v.cx, v.cy) / 2, clamp(1 - (slot.tick - s.tick) / warn), v.u);
  }
  const slots = s.rockSlots ?? [];
  for (let i = (s.rockSlot ?? 0) - 1; i >= 0 && s.tick - slots[i]!.tick < 20; i--) {
    const k = (s.tick - slots[i]!.tick) / 20;
    const p = v.at(slots[i]!.cell);
    glow(ctx, p.x, p.y, 34 * v.u, "#FF7A3A", 0.9 * (1 - k));
    shock(ctx, p.x, p.y, lerp(12, 28, easeOut(k)) * v.u, "#FF8A4A", 2 * v.u, 0.8 * (1 - k));
    for (let j = 0; j < 4; j++) puff(ctx, p.x + (j % 2 ? 1 : -1) * lerp(8, 20, easeOut(k)) * v.u, p.y + (j < 2 ? 6 : -4) * v.u, lerp(4, 8, k) * v.u, 0.6 * (1 - k), 0.5, j);
  }
}

/** The side panel's counts on a computer; the phone's picture draws none (the header has the score). */
export function rushPanel(size: FootSize, s: SnakeRushState): void {
  sidePanel(size, () => [
    ["STARS", s.eaten, "main"],
    ["GOLD", s.goldsEaten ?? 0],
    ["SKIMS", s.ru.skims],
    ["SAVE", s.grace ?? 0],
  ]);
}
export const rushPairColour = (s: SnakeState, cell: number): string => PAIRS[(Math.max(0, (s.warps ?? []).indexOf(cell)) >> 1) % PAIRS.length]![0];
export const rushHitCell = (s: SnakeRushState): number => (s.rockHit === 2 ? s.body[0]! : meteorRushAhead(s, s.dir).cell);

/** What just happened, on the flat board. */
function events(ctx: Ctx, s: SnakeRushState, v: View, list: readonly RushEvent[], head: Point): void {
  const u = v.u;
  for (const e of list) {
    const age = s.tick - e.tick;
    const p = v.at(e.cell);
    if ((e.kind === "star" || e.kind === "gold") && age < 46) {
      const gold = e.kind === "gold";
      const col = gold ? "#FFC24A" : RUSH_ICE;
      const k = age / 18;
      // The more it was worth, the bigger it goes up: a fresh star's ring is twice an old one's.
      const big = gold ? lerp(26, 52, clamp(e.gain / 13)) : lerp(18, 40, clamp((e.gain - 1) / 4));
      // The star shrinks into the head as it glides onto the square.
      if (age < 9) star(ctx, p.x, p.y, fitted(v, (gold ? 26 : 18) * u) * (1 - age / 9), gold);
      if (k < 1) {
        shock(ctx, p.x, p.y, lerp(9, big, easeOut(k)) * u, col, 2.6 * u, 0.9 * (1 - k));
        for (let i = 0; i < (gold ? 9 : 6); i++) {
          const q = (i * TAU) / (gold ? 9 : 6) + 0.35;
          const d = lerp(8, big + 7 * hash(i, 2), easeOut(k)) * u;
          spark(ctx, p.x + Math.cos(q) * d, p.y + Math.sin(q) * d, lerp(6, 2, k) * u, col, 1 - k);
        }
      }
    } else if (e.kind === "warp" && age < 22) {
      const k = age / 22;
      const col = rushPairColour(s, e.to);
      for (const cell of [e.cell, e.to]) {
        const q = v.at(cell);
        shock(ctx, q.x, q.y, lerp(8, 34, easeOut(k)) * u, col, 2.6 * u, 0.95 * (1 - k));
        glow(ctx, q.x, q.y, 46 * u, col, 0.85 * (1 - k));
      }
    } else if (e.kind === "skim") {
      if (age < SKIM) {
        const back = { x: -RUSH_DX[e.dir]!, y: -RUSH_DY[e.dir]! };
        const touch = Math.min(v.cx, v.cy);
        for (const cell of rushTouched(s, e)) {
          const side = cell === meteorRushBeside(e.cell, (e.dir + 3) % 4) ? 3 : 1;
          const d = (e.dir + side) % 4;
          skimSparks(ctx, p, { x: p.x + RUSH_DX[d]! * touch, y: p.y + RUSH_DY[d]! * touch }, back, age / SKIM, u, e.tick);
        }
      }
      // The start of a burst throws a ring off the head.
      if (e.first && age < 16) shock(ctx, head.x, head.y, lerp(12, 52, easeOut(age / 16)) * u, RUSH_SKIM, 3 * u, 0.95 * (1 - age / 16));
    } else if (e.kind === "crash" && !s.dead && age < 30) {
      const k = age / 30;
      starburst(ctx, head.x, head.y, 44 * u * (1 - k), 1 - k, "#FFB08A");
      shock(ctx, head.x, head.y, lerp(10, 58, easeOut(k)) * u, "#FF586A", 3 * u, 1 - k);
    }
  }
}

/** The turn just asked for: a small bright wedge on the head at once, before the square it is taken on. */
export function rushAsked(ctx: Ctx, s: SnakeRushState, x: number, y: number, r: number, ways: readonly (readonly [number, number])[]): void {
  const next = s.ru.turns[0];
  if (next === undefined || s.dead) return;
  const [dx, dy] = ways[next]!;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(x + dx * r * 1.02, y + dy * r * 1.02);
  ctx.lineTo(x + dx * r * 0.2 - dy * r * 0.62, y + dy * r * 0.2 + dx * r * 0.62);
  ctx.lineTo(x + dx * r * 0.2 + dy * r * 0.62, y + dy * r * 0.2 - dx * r * 0.62);
  ctx.fill();
}
const FLAT_WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

export function drawMeteorRush(ctx: Ctx, state: SnakeState, size: FootSize): void {
  if (!isMeteorRush(state)) return;
  const s = state;
  const v = meteorBoard(size.width, size.height + (size.foot ?? 0), size.foot);
  const { W, H, u } = v;
  const end = endClock("snake", meteorRushOver(s), FINISH_S);
  const trail = rushTrail(s);
  const last = size.strip ? [] : rushEvents(ctx, s);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  sky(ctx, v);
  deviceLayer(ctx, `rush-grid:${v.cx}:${v.cy}:${v.u}`, (c) => grid(c, v));
  lanes(ctx, s, v);
  rushPanel(size, s);
  const crash = [...last].reverse().find((e) => e.kind === "crash");
  if (!size.strip && hudInWorld()) shields(ctx, s.grace ?? 0, meteorRushLv(s).recoveries, u, reducedMotion() || !crash ? 1 : (s.tick - crash.tick) / 34);

  if (end) {
    board(ctx, s, v, end.cause === "rock" ? rushHitCell(s) : -1, null);
    const as = rushAsLoops(s);
    if (end.won) winFinish(ctx, as, v, end.t, restTail);
    else if (end.cause === "rock") rockFinish(ctx, as, v, end.t, restTail);
    else if (end.cause === "tail") tailFinish(ctx, as, v, end.t, restTail);
    else timeFinish(ctx, as, v, end.t, restTail);
    if (!size.strip) banked(ctx, W, H, end, (H + 52) * 0.874 - 52);
    ctx.restore();
    return;
  }

  board(ctx, s, v, -1, trail);
  const heat = rushHeat(s);
  const held = snakeStunned(s);
  const safe = s.ru.safe > 0 || held;
  const n = s.body.length;
  // The comet never leaves the board's own squares, even part way round an edge.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-2, -2, v.cx * COLS + 4, v.cy * ROWS + 4);
  ctx.clip();
  if (heat > 0) flame(ctx, s, v, trail, heat);
  for (let i = n - 1; i > 0; i--) {
    const was = ctx.globalAlpha;
    // Protected after a crash: the old tail is faint until it can crash the comet again.
    if (safe && i >= RUSH_SKIM_OLD) ctx.globalAlpha = was * 0.45;
    eachSpot(v, trail.spots[i]!, (p) => rushBead(ctx, p.x, p.y, v.r, i, n, u, heat));
    ctx.globalAlpha = was;
  }
  ctx.restore();
  rocksComing(ctx, s, v);
  const at = trail.spots[0]!;
  const head = spotAt(v, at.row, at.col);
  const shrink = trail.inside >= 0 ? 1 - 0.75 * trail.inside : 1;
  const onLane = meteorRushOnLane(s.ru, s.body[0]!, s.dir);
  streaks(ctx, s, v, head, trail.inside >= 0 || held ? 0 : Math.max(heat, onLane ? 0.7 : 0));
  ctx.save();
  ctx.beginPath();
  ctx.rect(-2, -2, v.cx * COLS + 4, v.cy * ROWS + 4);
  ctx.clip();
  eachSpot(v, at, (p) => {
    if (heat > 0) glow(ctx, p.x, p.y, headR(v) * 3.9, RUSH_SKIM, 0.6 * heat);
    headBall(ctx, p.x, p.y, headR(v) * shrink, arcadeReducedEffects() ? 0.8 : 1, u);
    rushAsked(ctx, s, p.x, p.y, headR(v) * shrink, FLAT_WAYS);
  });
  ctx.restore();
  if (safe) {
    const beat = reducedMotion() ? 0 : Math.sin(s.tick / 5);
    neon(ctx, (c) => c.arc(head.x, head.y, (17.5 + beat) * u, 0, TAU), "#7FE9FF", 1.8 * u, { a: held ? 1 : 0.55 });
  }
  events(ctx, s, v, last, head);
  ctx.restore();
}

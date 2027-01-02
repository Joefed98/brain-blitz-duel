/**
 * The Divide on divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md): the signed board, pieces and finishes
 * (divide2.renderer.ts) with the new rules' own pieces on them.
 *
 *  - Red plasma flies straight; a violet dart hunts, and flares when it has smelt your wire. Each one's real path is drawn
 *    ahead of it, bounces and all.
 *  - The patrol is an orange lamp on your land's own edge, its tail behind it and its line ahead.
 *  - A touched wire smoulders: a ring closes on a small flame. Then the flame runs and the wire behind it is ember.
 *  - While you are out the board shows what carrying straight on would take: its share, or the pocket that would be a cage.
 *    Charged, the lightning's line stands ready in gold.
 *
 * Drawn on the sim's own cells and circles, so what is seen is what touches. Display only: read from the state, every
 * flicker a hash of the tick. Never imported by the sim or the server replay.
 */
import { noteHud } from "./hudPlacement";
import { stdLine } from "./arcadeStandard";
import type { DivideState } from "./divide";
import {
  divide3Ahead, divide3CanGo, divide3Front, divide3Head, divide3Judge, divide3Laid, divide3Line, divide3Next, divide3PatrolAt, divide3PatrolPath, divide3X, divide3Y, DIVIDE3_BY_FIRE, DIVIDE3_COLS,
  DIVIDE3_CUTS_MAX, DIVIDE3_SPARK_R, DIVIDE3_UNITS_FULL, type Divide3State, type Divide3Verdict, type DivideSpark,
} from "./divide3";
import {
  beacon, cellAt, cutMark, divide2HoldMs, drawCutEnd, drawDivideBoard, drawKept, drawTimeEnd, drawWinLight, drawWireBack, marker, openRun, plasma, readouts, skyline, wirePts, type Divide2End, type Has,
} from "./divide2.renderer";
import { divideCellRect, divideToScreen, type DivideLayout } from "./divide.renderer";
import type { CanvasSize } from "./engine";
import {
  additive, boltPath, clamp, clamp01, dash, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, ringPath, rgba, rrect, shards, span, strokeLight, TAU, trace, type Ctx, type Point, type Rgb,
} from "./joulzArt.renderer";

const RED: Rgb = [255, 34, 74];
const VIOLET: Rgb = [190, 84, 255];
const AMBER: Rgb = [255, 122, 34];
const FLAME: Rgb = [255, 216, 128];
const LAMP: Rgb = [255, 92, 40];
const GOLD: Rgb = [255, 200, 90];

/** Three quarters claimed is the win; else the third life, or the buzzer. */
export function divide3End(s: DivideState): Divide2End {
  return s.ended === 1 ? "win" : s.ended === 2 ? "cut" : "time";
}
export const divide3HoldMs = (s: DivideState): number => divide2HoldMs(s, divide3End);

const at = (L: DivideLayout, p: { x: number; y: number }): Point => divideToScreen(L, p.x, p.y);

/* ============================== Blocks ============================== */

/** Solid blocks: cold raised steel, yours with a bright cyan rim, gold on a won board. */
function paintBlocks(c: Ctx, L: DivideLayout, s: Divide3State, on: Has, how: "play" | "over" | "won"): void {
  for (const b of s.plan.blocks) {
    const first = b.r * DIVIDE3_COLS + b.c;
    const from = divideCellRect(L, first);
    const to = divideCellRect(L, (b.r + b.h - 1) * DIVIDE3_COLS + b.c + b.w - 1);
    const { x, y } = from;
    const w = to.x + to.w - x;
    const h = to.y + to.h - y;
    const mine = on(first);
    const gold = mine && how === "won";
    c.fillStyle = "rgba(0,0,0,0.5)";
    rrect(c, x + 1, y + 2, w, h, 3);
    c.fill();
    c.fillStyle = linear(c, x, y, x + w * 0.5, y + h, gold ? [[0, "#FFE1A0"], [0.5, "#E8B566"], [1, "#B9803A"]] : mine ? [[0, "#4795B4"], [0.5, "#2B6C88"], [1, "#1B4A60"]] : [[0, "#67759A"], [0.5, "#434F70"], [1, "#2A3450"]]);
    rrect(c, x + 0.5, y + 0.5, w - 1, h - 1, 3);
    c.fill();
    c.strokeStyle = gold ? "#FFF3CC" : mine ? "rgba(132,244,255,0.9)" : "rgba(200,214,244,0.85)";
    c.lineWidth = 1.6;
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.14)";
    c.lineWidth = 1;
    rrect(c, x + 4.5, y + 4.5, w - 9, h - 9, 2);
    c.stroke();
    if (how === "over") {
      c.fillStyle = "rgba(1,9,15,0.4)";
      rrect(c, x + 0.5, y + 0.5, w - 1, h - 1, 3);
      c.fill();
    }
  }
}

/* ============================== The sparks ============================== */

/** A thin line of fading light along a path. */
function fading(c: Ctx, pts: readonly Point[], rgb: Rgb, a: number, width: number): void {
  c.lineCap = "round";
  c.lineWidth = width;
  for (let i = 1; i < pts.length; i++) {
    c.strokeStyle = rgba(rgb, a * (1 - ((i - 1) / pts.length) * 0.8));
    c.beginPath();
    c.moveTo(...pts[i - 1]!);
    c.lineTo(...pts[i]!);
    c.stroke();
  }
}
function pathAhead(c: Ctx, L: DivideLayout, s: Divide3State, p: DivideSpark): void {
  const pts = divide3Ahead(s, p, p.awake ? 44 : 36, 3).map((q) => at(L, q));
  fading(c, pts, p.k ? [214, 134, 255] : [255, 72, 98], p.awake ? 1 : 0.72, p.awake ? 2.6 : 1.7);
}
/** A hunter: a violet dart, its nose the way it is going; its fins only light. Awake, it flares and its fins flicker. */
function dart(c: Ctx, L: DivideLayout, p: DivideSpark, beat: number, seed: number): void {
  const [x, y] = at(L, p);
  const r = (DIVIDE3_SPARK_R / 24) * Math.min(L.cw, L.ch);
  const hot = p.awake === 1;
  glow(c, x, y, hot ? 52 : 40, VIOLET, hot ? 1 : 0.7);
  glow(c, x, y, hot ? 30 : 22, hot ? [226, 160, 255] : VIOLET, hot ? 0.95 : 0.6);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(p.vy * (L.ch / L.cw), p.vx));
  c.lineCap = "round";
  c.lineJoin = "round";
  // The fins' light, swept back.
  const reach = r * (hot ? 2.7 + 0.7 * hash(beat, seed) : 2.3);
  c.beginPath();
  for (const side of [-1, 1]) {
    c.moveTo(r * 0.5, side * r * 0.6);
    c.lineTo(-reach * 0.72, side * reach * 0.72);
    c.lineTo(-r * 0.9, side * r * 0.35);
  }
  strokeLight(c, VIOLET, hot ? "#F4DEFF" : "#C98BFF", hot ? 1.8 : 1.4, 1, 4);
  c.beginPath();
  c.moveTo(r * 1.36, 0);
  c.lineTo(-r * 0.95, r * 0.98);
  c.lineTo(-r * 0.4, 0);
  c.lineTo(-r * 0.95, -r * 0.98);
  c.closePath();
  c.fillStyle = hot ? "#FFFFFF" : "#F1DEFF";
  c.fill();
  c.strokeStyle = hot ? "#E6B4FF" : "#9A4BE8";
  c.lineWidth = 1.3;
  c.stroke();
  c.restore();
}
/** A spark that has just been caged: a square shuts on it and it goes out. */
function snuff(c: Ctx, L: DivideLayout, p: DivideSpark, age: number, low: boolean): void {
  if (age < 0 || age >= 48) return;
  const [x, y] = at(L, p);
  const k = age / 48;
  const a = 1 - easeOut(span(k, 0.4, 1));
  const r = lerp(30, 11, easeOut(span(k, 0, 0.3)));
  const rgb = p.k ? VIOLET : RED;
  glow(c, x, y, 46, rgb, a * 0.9);
  glow(c, x, y, 20 * (1 - k), [255, 255, 255], a);
  rrect(c, x - r, y - r, r * 2, r * 2, 2);
  strokeLight(c, rgb, "#FFFFFF", 2.4, a, 5);
  shards(c, x, y, low ? 6 : 16, 54, span(k, 0.2, 1), p.x & 255, p.k ? ["#D58CFF", "#FFFFFF"] : ["#FF6A8C", "#FFFFFF"], 0.7);
}
/** The patrol: an orange lamp on your land's edge, the line it came by behind it and the one it will take ahead. */
function patrol(c: Ctx, L: DivideLayout, s: Divide3State, beat: number): void {
  const [x, y] = at(L, divide3PatrolAt(s.patrol));
  const sliding = s.patrol.glide > 0;
  fading(c, divide3PatrolPath(s, 9, 2048).map((p) => at(L, p)), [255, 150, 90], 0.75, 1.7);
  const back = divide3PatrolPath(s, 7, 2048, true).map((p) => at(L, p));
  c.lineCap = "round";
  for (let i = back.length - 1; i > 0; i--) {
    c.strokeStyle = rgba(LAMP, 0.85 * (1 - i / back.length));
    c.lineWidth = 2 + 4 * (1 - i / back.length);
    c.beginPath();
    c.moveTo(...back[i]!);
    c.lineTo(...back[i - 1]!);
    c.stroke();
  }
  const was = c.globalAlpha;
  c.globalAlpha = was * (sliding ? 0.45 : 1);
  glow(c, x, y, 42, LAMP, 0.9);
  glow(c, x, y, 20, [255, 176, 110], 1);
  const r = 4.6;
  // A diamond in a ring: nothing like a spark.
  c.beginPath();
  c.arc(x, y, r + 3.4, 0, TAU);
  strokeLight(c, LAMP, "#FFD2B0", 1.7, 1, 4);
  c.beginPath();
  for (const turn of [0, 1, 2, 3]) {
    const a = (turn * TAU) / 4;
    const far = r + 7 + 2.4 * hash(beat, turn);
    c.moveTo(x + Math.cos(a) * (r + 4.4), y + Math.sin(a) * (r + 4.4));
    c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  strokeLight(c, LAMP, "#FFC79C", 1.4, 1, 3);
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.fill();
  c.globalAlpha = was;
}

/* ============================== The wire and its fire ============================== */

/** The wire's own points: where it left your land, each laid cell, then you. */
function line(L: DivideLayout, s: Divide3State, x: number, y: number): Point[] {
  return [cellAt(L, s.anchor), ...s.trail.slice(0, divide3Laid(s)).map((cell) => cellAt(L, cell)), [x, y]];
}
/** A place on it, `along` in 1/256 cells. */
export function spot(pts: readonly Point[], along: number, head: number): Point {
  const i = clamp(along >> 8, 0, pts.length - 2);
  const len = i === pts.length - 2 ? Math.max(1, head - i * 256) : 256;
  const k = clamp01((along - i * 256) / len);
  return [lerp(pts[i]![0], pts[i + 1]![0], k), lerp(pts[i]![1], pts[i + 1]![1], k)];
}
/** Part of it on the current path. */
export function stretch(c: Ctx, pts: readonly Point[], from: number, to: number, head: number): void {
  c.beginPath();
  c.moveTo(...spot(pts, from, head));
  for (let i = Math.floor(from / 256) + 1; i * 256 < to && i < pts.length - 1; i++) c.lineTo(...pts[i]!);
  c.lineTo(...spot(pts, to, head));
}
export function flames(c: Ctx, x: number, y: number, z: number, beat: number, seed: number, low: boolean): void {
  glow(c, x, y, 46 * z, AMBER, 0.95);
  glow(c, x, y, 24 * z, FLAME, 1);
  const n = low ? 5 : 8;
  for (const [w, col] of [[3.8, "#FF7A22"], [1.7, "#FFF3C4"]] as const) {
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + hash(beat, i + seed);
      const far = z * (9 + 10 * hash(beat, i + 9 + seed));
      boltPath(x, y, x + Math.cos(a) * far, y + Math.sin(a) * far - 3 * z, 3.4, beat * 7 + i + seed, 4).forEach(([px, py], j) => (j ? c.lineTo(px, py) : c.moveTo(px, py)));
    }
    c.strokeStyle = col;
    c.lineWidth = w * (0.6 + 0.4 * z);
    c.lineCap = "round";
    c.stroke();
  }
}
function drawWire(c: Ctx, s: Divide3State, pts: readonly Point[], low: boolean): void {
  const head = divide3Head(s);
  const beat = Math.floor(s.tick / 3);
  const burning = s.fires.reduce((n, f) => (!f.hold && f.at > n ? f.at : n), -1);
  const from = Math.max(0, burning);
  c.lineJoin = "round";
  c.lineCap = "butt";
  if (burning >= 0) {
    // What the fire has had: ember, cooling away from it.
    stretch(c, pts, 0, burning, head);
    for (const [w, col] of [[8, "rgba(255,90,30,0.2)"], [3.4, "#9E3A1A"], [1.4, "#FFB070"]] as const) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke();
    }
  }
  // The live wire, its light pooled where it leaves your land.
  if (burning < 0) glow(c, ...pts[0]!, 30, [46, 246, 255], 0.9);
  stretch(c, pts, from, head, head);
  for (const [w, col] of [[14, "rgba(34,226,245,0.12)"], [8.6, "rgba(34,226,245,0.26)"], [4.6, "#34E4FC"], [1.9, "#FFFFFF"]] as const) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  for (const [i, f] of s.fires.entries()) {
    if (f.at < burning) continue;
    const [x, y] = spot(pts, Math.min(f.at, head), head);
    if (!f.hold) {
      flames(c, x, y, 1, beat, i * 20, low);
      continue;
    }
    // It smoulders: the wire there glows, and a ring closes as its time runs out.
    const left = f.hold / s.lv.smoulder;
    flames(c, x, y, 0.4 + 0.45 * (1 - left), beat, i * 20, low);
    c.beginPath();
    c.arc(x, y, 9 + 20 * left, 0, TAU);
    strokeLight(c, AMBER, "#FFE0A8", 2.2, 1, 4);
  }
}

/* ============================== What a cut would take ============================== */

interface Look extends Divide3Verdict {
  pct: number;
  /** The cells still to cross, and the land they reach. */
  ahead: readonly number[];
  end: number;
  from: number;
  gold: boolean;
}
let lookKey = "";
let looks: Look[] = [];
/** Out on the wire: straight on from here. Charged on your own land: every way the lightning could go, the best first. */
function look(s: Divide3State): Look[] {
  const here = s.to >= 0 ? s.to : s.cell;
  const key = `${s.claimHash}:${s.plan.beacons.join()}:${here}:${s.dir}:${s.trail.length}:${s.charge}:${s.cuts}:${s.tick >> 2}`;
  if (key === lookKey) return looks;
  lookKey = key;
  looks = [];
  const solid = (cell: number) => s.owned[cell] === 1 || s.plan.blk[cell]! > 0;
  if (s.trail.length) {
    const ahead: number[] = [];
    let cell = here;
    while (cell >= 0 && !solid(cell) && s.dir) {
      const next = divide3Next(cell, s.dir);
      if (next < 0 || s.trail.includes(next) || (cell === s.cell && !divide3CanGo(s, cell, s.dir))) return looks;
      cell = next;
      if (!solid(cell)) ahead.push(cell);
    }
    if (!solid(cell)) return looks;
    const v = divide3Judge(s, [...s.trail, ...ahead], false);
    looks = [{ ...v, pct: Math.floor((v.gain * 100) / s.field), ahead, end: cell, from: here, gold: false }];
  } else if (s.charge) {
    for (let dir = 1; dir <= 4; dir++) {
      const next = divide3Next(here, dir);
      if (next < 0 || s.owned[next]) continue;
      const way = divide3Line(s, here, dir);
      if (!way) continue;
      const v = divide3Judge(s, way.cells, true);
      looks.push({ ...v, pct: Math.floor((v.gain * 100) / s.field), ahead: way.cells, end: way.end, from: here, gold: true });
    }
    looks.sort((a, b) => b.gain - a.gain);
  }
  return looks;
}
/** Words on the board, in their own soft shadow, kept on it. */
function words(c: Ctx, L: DivideLayout, text: string, x: number, y: number, size: number, colour: string, a = 1): void {
  if (a <= 0) return;
  c.font = `800 ${Math.max(10, size)}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const half = c.measureText(text).width / 2 + 8;
  const px = clamp(x, half, Math.max(half, L.w - half));
  const py = clamp(y, 36 + size / 2, L.h - size);
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  c.strokeStyle = "rgba(3,8,14,0.66)";
  c.lineWidth = Math.max(4, size * 0.2);
  c.strokeText(text, px, py);
  c.fillStyle = colour;
  c.fillText(text, px, py);
  c.globalAlpha = was;
}
/** Shades what would be taken; gives the words to set over the pieces. */
function drawLook(c: Ctx, L: DivideLayout, s: Divide3State, still: boolean): (() => void) | null {
  const list = look(s);
  if (!list.length) return null;
  const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(s.tick / 7);
  const said: (() => void)[] = [];
  list.forEach((v, n) => {
    if (!n) {
      let big = -1;
      v.sizes.forEach((size, k) => {
        if (v.fate[k] === "claim" && (big < 0 || size > v.sizes[big]!)) big = k;
      });
      v.sizes.forEach((size, k) => {
        const fate = v.fate[k];
        if (fate === "open") return;
        let sx = 0;
        let sy = 0;
        c.beginPath();
        v.area.forEach((id, cell) => {
          if (id !== k) return;
          const b = divideCellRect(L, cell);
          c.rect(b.x, b.y, b.w, b.h);
          sx += divide3X(cell);
          sy += divide3Y(cell);
        });
        c.fillStyle = fate === "cage" ? `rgba(255,255,255,${(0.16 + 0.16 * pulse).toFixed(3)})` : v.gold ? "rgba(255,206,110,0.2)" : "rgba(60,226,250,0.18)";
        c.fill();
        const [x, y] = divideToScreen(L, sx / size, sy / size);
        if (fate === "cage") said.push(() => words(c, L, "Cage", x, y, 16, "#FFFFFF"));
        else if (k === big && v.pct >= 4) said.push(() => words(c, L, `${v.pct}%`, x, y, 16 + 22 * Math.min(1, v.pct / 30), v.gold ? "#FFE3A0" : "#C8F8FF"));
      });
    }
    if (!v.ahead.length) return;
    const [ax, ay] = cellAt(L, v.from);
    const [bx, by] = cellAt(L, v.end);
    c.save();
    c.lineCap = "round";
    dash(c, v.gold ? [7, 7] : [2, 7], still ? 0 : -s.tick / 1.5);
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    if (v.gold) {
      c.strokeStyle = n ? "rgba(255,200,90,0.14)" : "rgba(255,200,90,0.34)";
      c.lineWidth = 6;
      c.stroke();
    }
    c.strokeStyle = v.gold ? (n ? "rgba(255,236,180,0.5)" : "#FFF1C4") : "rgba(140,244,255,0.75)";
    c.lineWidth = v.gold ? 2.4 : 2.2;
    c.stroke();
    c.restore();
  });
  return () => said.forEach((say) => say());
}

/* ============================== What just happened ============================== */

/** The points the cuts up to and with this one pay over those before it. */
function paid(s: Divide3State, i: number): number {
  let before = 0;
  for (let n = 0; n < i; n++) before += s.loops[n]!.units;
  return stdLine(DIVIDE3_CUTS_MAX, before + s.loops[i]!.units, DIVIDE3_UNITS_FULL) - stdLine(DIVIDE3_CUTS_MAX, before, DIVIDE3_UNITS_FULL);
}
function drawNews(c: Ctx, L: DivideLayout, s: Divide3State, still: boolean): void {
  const t = s.tick;
  const rise = (age: number) => (still ? 0 : age * 0.24);
  const pop = (age: number) => (still ? 1 : 0.6 + 0.4 * clamp01((age + 1) / 7));
  for (let i = Math.max(0, s.loops.length - 3); i < s.loops.length; i++) {
    const lp = s.loops[i]!;
    const age = t - lp.t;
    const pct = (lp.n * 100) / s.field;
    const big = clamp01(pct / 25);
    const life = 54 + 42 * big;
    if (age < 0 || age >= life) continue;
    // The next cut's words take over from these.
    const next = s.loops[i + 1];
    const a = Math.min(1, ((life - age) / life) * 3) * (next ? 1 - clamp01((t - next.t) / 10) : 1);
    if (a <= 0) continue;
    const [x, y] = at(L, { x: (divide3X(lp.c0) + divide3X(lp.c1)) / 2, y: (divide3Y(lp.r0 * DIVIDE3_COLS) + divide3Y(lp.r1 * DIVIDE3_COLS)) / 2 });
    const points = paid(s, i);
    const notes = [points > 0 && `+${points}`, lp.caged > 0 && (lp.caged > 1 ? `${lp.caged} caged` : "caged"), lp.saved === 1 && "beat the fire"].filter(Boolean).join(", ");
    const size = (lp.caged && pct < 10 ? 27 : 17 + 36 * big) * pop(age);
    const say = lp.caged && pct < 10 ? (lp.caged > 1 ? `${lp.caged} caged!` : "Caged!") : `${Math.max(1, Math.floor(pct))}%`;
    words(c, L, say, x, y - rise(age), size, lp.caged && pct < 10 ? "#FFFFFF" : "#FFE9B0", a);
    if (pct >= 5 && pct >= (lp.caged ? 10 : 5) && notes) words(c, L, notes, x, y - rise(age) + size * 0.5 + 13, 15, "#FFFFFF", a);
    else if (lp.saved) words(c, L, "beat the fire", x, y - rise(age) + size * 0.5 + 12, 14, "#FFD9A0", a);
  }
  const hit = s.hit;
  if (hit && t - hit.t < 66) {
    const age = t - hit.t;
    const [x, y] = at(L, hit);
    words(c, L, hit.why === DIVIDE3_BY_FIRE ? "Burnt" : "Patrol", x, y - 34 - rise(age), 25 * pop(age), "#FFC2CE", Math.min(1, (66 - age) / 22));
  }
}
/** Lightning: one bolt from edge to edge. */
function drawBolt(c: Ctx, L: DivideLayout, s: Divide3State, low: boolean): void {
  if (!s.bolt) return;
  const age = s.tick - s.bolt.t;
  if (age < 0 || age >= 34) return;
  const a = 1 - easeOut(span(age, 12, 34));
  const [ax, ay] = cellAt(L, s.bolt.from);
  const [bx, by] = cellAt(L, s.bolt.to);
  const strike = Math.floor(age / 10);
  additive(c, true);
  const path = boltPath(ax, ay, bx, by, 20, 77 + strike, 11);
  trace(c, path);
  c.lineJoin = "round";
  for (const [w, col] of [[26, "rgba(255,196,84,0.22)"], [12, "rgba(255,226,150,0.45)"]] as const) {
    c.lineWidth = w * a;
    c.strokeStyle = col;
    c.stroke();
  }
  strokeLight(c, GOLD, "#FFFDF0", 4.6, a, 8);
  if (!low) {
    trace(c, boltPath(ax, ay, bx, by, 34, 177 + strike, 9));
    strokeLight(c, GOLD, "#FFF1C4", 1.4, 0.8 * a, 3);
  }
  additive(c, false);
  for (const [x, y] of [[ax, ay], [bx, by]] as const) flare(c, x, y, 54 * a, 54 * a, 7, "#FFF8E0", a);
}
/** Charged: lightning runs round you. */
function drawCharge(c: Ctx, x: number, y: number, tick: number, fresh: number): void {
  glow(c, x, y, 54 + 30 * fresh, GOLD, 0.7);
  const beat = Math.floor(tick / 4);
  for (let i = 0; i < 3; i++) {
    const from = tick / 16 + (i * TAU) / 3;
    trace(c, ringPath(x, y, 21 + 26 * fresh, 4, beat + i * 9, from, from + 1.45, 5));
    strokeLight(c, GOLD, "#FFF6D4", 2.4, 1, 5);
  }
}

/* ============================== The frame ============================== */

export function drawDivide3(ctx: Ctx, s: Divide3State, size: CanvasSize, opts: { reveal?: boolean } = {}): void {
  const c = ctx;
  const reveal = Boolean(opts.reveal);
  // The shared board, readouts and finishes read only what every Divide state has.
  const q = s as unknown as DivideState;
  const key = `:${s.plan.blocks.map((b) => `${b.c},${b.r},${b.w},${b.h}`).join(";")}`;
  const { L, low, still, unit, ending, k, x, y, beat, on } = drawDivideBoard(c, q, size, reveal, { end: divide3End, also: (g, lay, own, how) => paintBlocks(g, lay, s, own, how), key });
  // The side panel on a computer.
  if (!reveal) noteHud({ label: "Sparks caged", value: String(s.cages), desk: true });
  if (reveal) {
    for (const p of s.sparks) {
      if (!p.out) continue;
      const [px, py] = at(L, p);
      rrect(c, px - 5, py - 5, 10, 10, 2);
      c.fillStyle = "rgba(4,6,12,0.7)";
      c.fill();
      c.strokeStyle = p.k ? "#DDA8FF" : "#FF8FA8";
      c.lineWidth = 1.6;
      c.stroke();
    }
    c.restore();
    return;
  }
  const t = s.tick;
  const live = !ending;
  const say = live ? drawLook(c, L, s, still) : null;
  // Beacons stand clear of what the preview shades.
  if (say) s.plan.beacons.forEach((cell, i) => beacon(c, L, ...cellAt(L, cell), ((s.bmask >> i) & 1) === 1, t, 0));
  if (live) for (const p of s.sparks) if (!p.out) pathAhead(c, L, s, p);

  const pts = s.trail.length ? line(L, s, x, y) : [];
  if (live && pts.length) drawWire(c, s, pts, low);
  const plasmaBeat = ending ? Math.floor(k * 40) : beat;
  s.sparks.forEach((p, i) => {
    if (p.out) return snuff(c, L, p, t - p.out, low);
    if (p.k) return dart(c, L, p, plasmaBeat, i);
    const [px, py] = at(L, p);
    plasma(c, L, px, py, plasmaBeat, i, 1, 0.86, unit);
  });
  patrol(c, L, s, plasmaBeat);

  const hitAge = s.hit ? t - s.hit.t : 1e9;
  const burnt = s.hit !== null && s.cut !== null && s.cut.t === s.hit.t;
  if (live) {
    if (burnt) cutMark(c, L, q, hitAge, t, low);
    else if (hitAge < 48 && s.hit) {
      const [hx, hy] = at(L, s.hit);
      glow(c, hx, hy, 70, LAMP, 1 - hitAge / 48);
      shards(c, hx, hy, low ? 10 : 22, 90, hitAge / 48, 5, ["#FF9A5C", "#FFFFFF", "#FF5A2E"], 0.8);
    }
    drawBolt(c, L, s, low);
    const charged = s.pops.find((p) => p.k === 10 && t - p.t < 40);
    if (s.charge) drawCharge(c, x, y, t, charged && !still ? 1 - easeOut((t - charged.t) / 40) : 0);
    const front = divide3Front(s);
    if (front >= 0) {
      const near = clamp01(1 - (divide3Head(s) - front) / (256 * 9));
      if (near > 0) glow(c, x, y, 46, AMBER, 0.45 * near);
    }
    // Nothing can touch you for a moment: your light breathes.
    marker(c, x, y, t, s.shield && !still ? 0.62 + 0.38 * Math.sin(s.shield / 4) : 1);
    say?.();
    drawNews(c, L, s, still);
    if (!s.acted) {
      // Clear of a beacon low on the board.
      let row = y - 62;
      while (s.plan.beacons.some((cell) => Math.abs(cellAt(L, cell)[1] - row) < 44)) row -= 12;
      words(c, L, "Swipe to go", L.w / 2, row, 22, "#FFFFFF", still ? 1 : clamp01(t / 20));
    }
  } else if (ending === "win") {
    drawWinLight(c, L, q, k + 0.075 * Math.sin(Math.PI * k), x, y, low);
  } else {
    const shore = skyline(L, on);
    if (ending === "cut" && s.hit) {
      if (burnt && s.cut) drawWireBack(c, wirePts(L, s.cut.anchor, s.cut.trail, at(L, s.hit)), k, true);
      drawKept(c, L, q, s.land >= 0.7 * s.field ? k * k : k, shore, low);
      drawCutEnd(c, ...at(L, s.hit), k, low);
    } else {
      if (pts.length) drawWireBack(c, wirePts(L, s.anchor, s.trail.slice(0, divide3Laid(s)), [x, y]), k, false);
      else marker(c, x, y, 0, 1 - span(k, 0.5, 0.7) * 0.4, 0.9);
      const run = openRun(L, on, y);
      drawKept(c, L, q, s.land >= 0.7 * s.field ? k * k : k, shore, low);
      drawTimeEnd(c, run.x0, run.x1, run.y, [x, y], pts.length > 0, k, low);
    }
  }
  readouts(c, L, q, ending && ending !== "win" ? 1e9 : hitAge, s.field, ending ? unit : undefined);
  c.restore();
}

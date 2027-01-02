/**
 * Circuit Duel's reworked game (circuitRev 3, 1 Jan 2027; docs/arcade-standard/circuit.md "circuitRev 3") in the look Joe signed:
 * circuit2.renderer.ts's plates, tracks, live wire, spark, puck and finishes, with what the new rules need beside them.
 *
 * New here: a gold terminal is a gold contact with a bolt in it; a dead square is a black ribbed well with no plate; the
 * Overdrive control is a rail the board's full height beside it, on the thumb's side, with what a tile counts at its top and
 * the tiles ready ahead as dots down its inner edge. A crossing that can be split wears a ring with its two arrows, white
 * once tapped. A loop that is ready is washed in gold with what it counts, and when it closes every tile on it and in it
 * turns gold, outwards from where the halves met. After it the puck waits with an arrow.
 *
 * Words on the board are facts (what a loop counts, how many terminals, why a wire burnt), never points: only the reveal
 * shows the stored score. Every moment is read from the state's `events` and the tick. Display only, never imported by the
 * sim or the server replay.
 */
import type { RailSide } from "./circuitRail";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow } from "@/lib/roundEnd/moment";

import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import type { CtLayout, CtRunPicture } from "./circuit.renderer";
import {
  circuit2End, CYAN, finish, frame, GOLD, litTrack, lives, liveWire, lock, nextTile, paintFloor, plate, progress, RED, routeFrame, routePoints, spark, STEEL, STEEL_NEW, STEEL_USED, terminal,
  tint, track, type Step,
} from "./circuit2.renderer";
import { C3_DEAD, C3_GOLD, C3_GOLD_INSIDE, C3_RUSH_TICKS, c3HoldWorth, c3Ways, c3X, c3Y, type C3Event, type C3State } from "./circuit3";
import { c3Ahead, c3Lit, type C3Ahead } from "./circuit3Look";
import { ctPulsePoint, wirePath } from "./circuitWire.renderer";
import { CT_BURN_EDGE, CT_CELLS, CT_COLS, CT_CROSS, CT_DX, CT_DY, CT_P_ONE, CT_ROWS, ctIndex } from "./circuitBase";
import type { CanvasSize } from "./engine";
import {
  clamp, clamp01, cutRect, dash, easeOut, glow, JZ_FONT, linear, radial, rgba, rrect, screenScale, shards, softLight, span, strokeLight, TAU, trace, boltMark, type Ctx,
} from "./joulzArt.renderer";
import { newBolts, stamp } from "./joulzKept.renderer";

const WHITE: readonly [number, number, number] = [255, 255, 255];
const GOLD_TEXT = "#FFE7A4";
const size = (L: CtLayout) => `${L.cw.toFixed(2)}x${L.ch.toFixed(2)}`;

/* ============================== The layout ============================== */

const layouts = new Map<string, CtLayout>();
/** The board from just under the header to the foot, and the Overdrive rail its full height on the thumb's side. */
export function circuit3Layout(W: number, A: number, side: RailSide = "right"): CtLayout {
  const key = `${W}x${A}:${side}`;
  const hit = layouts.get(key);
  if (hit) return hit;
  const rail = clamp(W * 0.14, 50, 62);
  const gap = 7;
  const pad = 3;
  let cw = (W - rail - gap - pad * 2) / CT_COLS;
  let ch = (A - pad * 2 - 2) / CT_ROWS;
  if (cw > ch * 1.1) cw = ch * 1.1;
  if (ch > cw * 1.56) ch = cw * 1.56;
  // A stage not laid out yet can be a few pixels tall for a frame: a tile never goes under a size the plates can be drawn at.
  cw = Math.max(16, cw);
  ch = Math.max(16, ch);
  const bw = cw * CT_COLS;
  const bh = ch * CT_ROWS;
  const x0 = (W - bw - gap - rail) / 2;
  const by = Math.max(pad, (A - bh) / 2);
  const left = side === "left";
  const L: CtLayout = {
    W, A, tall: A >= 700, hudH: 0, cw, ch, c: Math.min(cw, ch), bx: left ? x0 + rail + gap : x0, by, bw, bh, side,
    od: { x: left ? x0 : x0 + bw + gap, y: by + 1.5, w: rail, h: bh - 3 },
  };
  if (layouts.size > 32) layouts.clear();
  layouts.set(key, L);
  return L;
}
const mid = (L: CtLayout, i: number): [number, number] => [L.bx + (c3X(i) + 0.5) * L.cw, L.by + (c3Y(i) + 0.5) * L.ch];
const at = (L: CtLayout, q: { x: number; y: number; from: number; to: number }, p: number) => ctPulsePoint(L, q.from | q.to, q.x, q.y, q.from, q.to, p);

/** A word on the board: it keeps clear of the board's sides. */
function word(c: Ctx, L: CtLayout, text: string, x: number, y: number, px: number, colour: string, a = 1, edge = "rgba(3,5,10,0.94)"): void {
  if (a <= 0.01) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  c.font = `800 ${px.toFixed(1)}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const half = c.measureText(text).width / 2 + 5;
  const cx = clamp(x, L.bx + half, Math.max(L.bx + half, L.bx + L.bw - half));
  const cy = clamp(y, L.by + px * 0.6, L.by + L.bh - px * 0.6);
  c.strokeStyle = edge;
  c.lineWidth = Math.max(4, px * 0.26);
  c.strokeText(text, cx, cy);
  c.fillStyle = colour;
  c.fillText(text, cx, cy);
  c.globalAlpha = was;
}

/* ============================== The plates ============================== */

/** A dead square: the plate is gone. A black well with ribs across it, so it can't be taken for a tile. */
function deadPlate(c: Ctx, x: number, y: number, cw: number, ch: number): void {
  const w = cw - 6;
  const h = ch - 6;
  c.save();
  c.translate(x + 3, y + 3);
  cutRect(c, 0, 0, w, h, 9);
  c.fillStyle = linear(c, 0, 0, 0, h, [[0, "#010204"], [1, "#07090D"]]);
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = "#1A222B";
  c.lineWidth = 3.2;
  for (let d = -h; d < w + h; d += 11) {
    c.beginPath();
    c.moveTo(d, h);
    c.lineTo(d + h, 0);
    c.stroke();
  }
  c.restore();
  cutRect(c, 0, 0, w, h, 9);
  c.strokeStyle = "#36434F";
  c.lineWidth = 1.6;
  c.stroke();
  cutRect(c, 3, 3, w - 6, h - 6, 8);
  c.strokeStyle = "#0A0E13";
  c.lineWidth = 1.4;
  c.stroke();
  c.restore();
}
function paintPlates(c: Ctx, L: CtLayout, kind: readonly number[]): void {
  paintFloor(c, L.W, L.A);
  c.fillStyle = "#020306";
  c.fillRect(L.bx - 3, L.by - 3, L.bw + 6, L.bh + 6);
  for (let i = 0; i < CT_CELLS; i++) (kind[i] === C3_DEAD ? deadPlate : plate)(c, L.bx + c3X(i) * L.cw, L.by + c3Y(i) * L.ch, L.cw, L.ch);
}

/** A gold terminal: a round contact with a bolt in it, set in a crossing of gold wire. */
export function goldArt(c: Ctx, L: CtLayout): void {
  const r = L.c * 0.28;
  wirePath(c, CT_CROSS, L.cw, L.ch);
  c.lineCap = "butt";
  c.strokeStyle = "rgba(2,4,8,0.6)";
  c.lineWidth = 7;
  c.stroke();
  c.strokeStyle = "#E6C67E";
  c.lineWidth = 4;
  c.stroke();
  glow(c, 0, 0, r * 2.4, GOLD, 0.5);
  c.fillStyle = "#6E5426";
  c.beginPath();
  c.arc(0, 1.6, r, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, -r, -r, r, r, [[0, "#FBEDC4"], [0.34, "#E6C67E"], [0.68, "#D2AC5E"], [1, "#EED79C"]]);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.fillStyle = radial(c, 0, 0, 1, r * 0.7, [[0, "#3A2B10"], [1, "#171007"]]);
  c.beginPath();
  c.arc(0, 0, r * 0.7, 0, TAU);
  c.fill();
  c.strokeStyle = "#8A6A2E";
  c.lineWidth = 1.2;
  c.stroke();
  boltMark(c, 0, 0, r * 0.95);
  c.fillStyle = GOLD_TEXT;
  c.fill();
}
function gold(c: Ctx, L: CtLayout, i: number, k: number, unit: number, a = 1): void {
  const [x, y] = mid(L, i);
  if (k < 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    goldArt(c, L);
    c.restore();
    return;
  }
  const m = 8;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  stamp(c, `circuit3-gold:${size(L)}`, x - L.cw / 2 - m, y - L.ch / 2 - m, L.cw + 2 * m, L.ch + 2 * m, (g) => {
    g.translate(L.cw / 2 + m, L.ch / 2 + m);
    goldArt(g, L);
  }, unit);
  c.globalAlpha = was;
}

function tracks(c: Ctx, L: CtLayout, s: C3State, live: ReadonlySet<number>, unit: number): void {
  for (let i = 0; i < CT_CELLS; i++) {
    if (s.kind[i] === C3_DEAD || !s.grid[i] || s.laid[i]! > s.tick) continue;
    const [x, y] = mid(L, i);
    const laid = s.laid[i]! >= 0 ? s.tick - s.laid[i]! : 999;
    if (laid < 18 && !s.ended) glow(c, x, y, L.c * 0.7, s.kind[i] === C3_GOLD ? GOLD : CYAN, 0.6 * (1 - laid / 18));
    if (s.kind[i] === C3_GOLD) {
      gold(c, L, i, laid < 14 && !reducedMotion() ? easeOut(laid / 14) : 1, unit);
      continue;
    }
    const used = s.spent[i]! >= 0 && !live.has(i);
    const turned = s.turned[i]! >= 0 ? s.tick - s.turned[i]! : 99;
    const rot = turned < 6 && !s.ended ? (-Math.PI / 2) * (1 - turned / 6) ** 2 : 0;
    const look = used ? "used" : s.gen[i] ? "new" : "none";
    const colour = used ? STEEL_USED : s.gen[i] ? STEEL_NEW : STEEL;
    const fuse = used ? (s.tick - s.spent[i]!) / s.lv.fadeTicks : 0;
    const dim = fuse > 0.72 && (reducedMotion() || Math.floor(s.tick / 6) % 2) ? 0.45 : 1;
    if (turned < 14 && !s.ended) glow(c, x, y, L.c * 0.5, CYAN, 0.4 * (1 - turned / 14));
    c.save();
    c.globalAlpha *= dim;
    if (rot) {
      c.beginPath();
      c.rect(x - L.cw / 2, y - L.ch / 2, L.cw, L.ch);
      c.clip();
      c.translate(x, y);
      track(c, L, s.grid[i]!, colour, rot, look);
    } else
      stamp(c, `circuit3-track:${s.grid[i]}:${look}:${size(L)}`, x - L.cw / 2, y - L.ch / 2, L.cw, L.ch, (g) => {
        g.translate(L.cw / 2, L.ch / 2);
        track(g, L, s.grid[i]!, colour, 0, look);
      }, unit);
    c.restore();
  }
}

/* ============================== The light ============================== */

/** A tile of a loop: washed in gold with a dashed edge while it is ready, a full gold plate as it closes. */
function loopTile(c: Ctx, L: CtLayout, i: number, look: "ready" | "closed", a: number, unit: number): void {
  if (a <= 0.01) return;
  const m = 12;
  const { cw, ch } = L;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  stamp(c, `circuit3-loop-${look}:${size(L)}`, L.bx + c3X(i) * cw - m, L.by + c3Y(i) * ch - m, cw + 2 * m, ch + 2 * m, (g) => {
    g.translate(m, m);
    if (look === "ready") {
      rrect(g, 1.3, 1.3, cw - 2.6, ch - 2.6, 4.5);
      g.fillStyle = "rgba(255,206,104,0.18)";
      g.fill();
      cutRect(g, 4, 4, cw - 8, ch - 8, 5);
      dash(g, [6, 5]);
      g.strokeStyle = "rgba(255,226,150,0.85)";
      g.lineWidth = 1.5;
      g.stroke();
      return;
    }
    cutRect(g, 1.3, 1.3, cw - 2.6, ch - 2.6, 4);
    g.fillStyle = radial(g, cw / 2, ch / 2, 2, ch * 0.75, [[0, "#FFF6D8"], [0.35, "#F0CE82"], [1, "#A97F35"]]);
    g.fill();
    boltMark(g, cw / 2, ch / 2, L.c * 0.36);
    g.fillStyle = "rgba(96,66,20,0.75)";
    g.fill();
    cutRect(g, 2.2, 2.2, cw - 4.4, ch - 4.4, 4);
    softLight(g, [255, 214, 104], "#FFF5B4", 2.3, 9.5, 1.5, 12);
  }, unit);
  c.globalAlpha = was;
}

/** The waiting spark on its puck: its ring is the countdown, and after a loop an arrow shows the way it will go. */
function puck(c: Ctx, x: number, y: number, r: number, left: number, dir: number, tick: number): void {
  c.fillStyle = "rgba(0,0,0,0.55)";
  c.beginPath();
  c.arc(x, y + 4, r * 1.05, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, x, y - r, x, y + r, [[0, "#2A3540"], [0.4, "#0F151C"], [1, "#05080C"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = "#070B11";
  c.beginPath();
  c.arc(x, y, r * 0.86, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(24,214,240,0.22)";
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(x, y, r * 0.8, 0, TAU);
  c.stroke();
  c.beginPath();
  c.arc(x, y, r * 0.8, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(1 - left));
  strokeLight(c, CYAN, "#4CEBFF", 2.6, 1, 4);
  glow(c, x, y, r * 0.55, CYAN, 0.3 + 0.12 * Math.sin(tick / 7));
  if (!dir) {
    boltMark(c, x, y, r * 0.76);
    c.fillStyle = "#EAFBFF";
    c.fill();
    return;
  }
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(CT_DY[dir]!, CT_DX[dir]!));
  c.beginPath();
  c.moveTo(r * 0.52, 0);
  c.lineTo(-r * 0.12, -r * 0.44);
  c.lineTo(-r * 0.12, -r * 0.16);
  c.lineTo(-r * 0.46, -r * 0.16);
  c.lineTo(-r * 0.46, r * 0.16);
  c.lineTo(-r * 0.12, r * 0.16);
  c.lineTo(-r * 0.12, r * 0.44);
  c.closePath();
  c.fillStyle = GOLD_TEXT;
  c.fill();
  c.restore();
}

/** The crossing ahead: ringed with its two ways while a tap would split there, charged white once tapped. */
function crossing(c: Ctx, L: CtLayout, s: C3State, cross: NonNullable<C3Ahead["cross"]>, unit: number): void {
  const armed = s.armed === cross.i;
  if (!armed && !cross.open) return;
  const [x, y] = mid(L, cross.i);
  const r = L.c * (armed ? 0.3 : 0.36 + (reducedMotion() ? 0 : 0.045 * Math.sin(s.tick / 4.2)));
  if (armed) {
    glow(c, x, y, L.c * 0.9, WHITE, 0.75);
    spark(c, x, y, L.c * 0.07, [255, 236, 190], "#FFFFFF", Math.floor(s.tick / 4) + 200, "circuit3-armed", unit);
  }
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  strokeLight(c, armed ? WHITE : GOLD, armed ? "#FFFFFF" : GOLD_TEXT, 2.4, 1, 5);
  for (const to of c3Ways(cross.from)) {
    c.save();
    c.translate(x + CT_DX[to]! * (r + 7), y + CT_DY[to]! * (r + 7));
    c.rotate(Math.atan2(CT_DY[to]!, CT_DX[to]!));
    c.beginPath();
    c.moveTo(8, 0);
    c.lineTo(-3, -7.5);
    c.lineTo(-3, 7.5);
    c.closePath();
    c.strokeStyle = "#0A0806";
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = armed ? "#FFFFFF" : GOLD_TEXT;
    c.fill();
    c.restore();
  }
}

/* ============================== The Overdrive rail ============================== */

function rail(c: Ctx, L: CtLayout, s: C3State, ready: number, unit: number, dim: number): void {
  const b = L.od;
  const on = s.od === 1 && !s.ended;
  rrect(c, b.x, b.y, b.w, b.h, 10);
  c.fillStyle = on
    ? linear(c, b.x, 0, b.x + b.w, 0, [[0, "#35D9EE"], [0.3, "#149DB6"], [0.75, "#0B6C84"], [1, "#25B8D0"]])
    : linear(c, b.x, 0, b.x + b.w, 0, [[0, "#114A5A"], [0.3, "#0C2A38"], [0.72, "#0A1622"], [1, "#0D2B38"]]);
  c.fill();
  stamp(c, `circuit3-rail-${on ? "on" : "off"}:${b.w.toFixed(1)}x${b.h.toFixed(1)}`, b.x - 10, b.y - 10, b.w + 20, b.h + 20, (g) => {
    g.translate(10, 10);
    rrect(g, 1, 1, b.w - 2, b.h - 2, 9.5);
    if (on) softLight(g, CYAN, "#D8FCFF", 2, 9, 1, 10);
    else softLight(g, CYAN, "#2ACDE4", 1.7, 5, 0.6, 7);
  }, unit);
  const cx = b.x + b.w / 2;
  // Up the middle: chevrons, running while it is held.
  c.lineCap = "butt";
  c.lineJoin = "miter";
  c.lineWidth = 3.4;
  for (const base of [b.y + b.h * 0.34, b.y + b.h * 0.87])
    for (let j = 0; j < 3; j++) {
      const run = on && !reducedMotion() ? 0.35 + 0.65 * Math.max(0, Math.cos((s.tick / 14 - j / 3) * TAU)) : 1;
      const y = base - j * 15;
      c.strokeStyle = on ? `rgba(255,255,255,${run.toFixed(2)})` : "#2FE4F8";
      c.beginPath();
      c.moveTo(cx - 11, y);
      c.lineTo(cx, y - 8);
      c.lineTo(cx + 11, y);
      c.stroke();
    }
  c.save();
  c.translate(cx, b.y + b.h * 0.58);
  c.rotate(-Math.PI / 2);
  c.font = `800 ${L.tall ? 21 : 19}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = on ? "#021A20" : "#F3FBFF";
  c.fillText("Overdrive", 0, 1);
  c.restore();
  // At its top: how many a fresh tile counts for now.
  const worth = on ? c3HoldWorth(s.held) : c3HoldWorth(0);
  rrect(c, b.x + 6, b.y + 7, b.w - 12, 50, 7);
  c.fillStyle = on ? "rgba(2,20,26,0.88)" : "rgba(3,8,13,0.72)";
  c.fill();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = on ? GOLD_TEXT : "#A9CBD7";
  c.font = `800 ${on ? 23 : 20}px ${JZ_FONT}`;
  c.fillText(`×${worth}`, cx, b.y + 25);
  c.font = `700 13px ${JZ_FONT}`;
  c.fillStyle = on ? "#D8FCFF" : "#A9CBD7";
  c.fillText("wire", cx, b.y + 46);
  // Down its inner edge: how many tiles are ready ahead. Red when the next one is the last.
  const px = L.side === "left" ? b.x + b.w - 6.5 : b.x + 6.5;
  const top = b.y + 72;
  const room = b.h - 88;
  for (let k = 0; k < 8; k++) {
    c.fillStyle = k < ready ? (ready <= 1 ? "#FF6A84" : on ? "#FFFFFF" : "#4CEBFF") : "rgba(2,8,12,0.75)";
    c.beginPath();
    c.arc(px, top + room * (1 - (k + 0.5) / 8), 2.8, 0, TAU);
    c.fill();
  }
  if (dim > 0) {
    rrect(c, b.x - 5, b.y - 5, b.w + 10, b.h + 10, 12);
    c.fillStyle = `rgba(2,4,8,${(0.7 * dim).toFixed(3)})`;
    c.fill();
  }
}

/* ============================== The moments ============================== */

const WHY: Readonly<Record<"edge" | "dead" | "wire" | "split", string>> = { edge: "Off the board", dead: "Dead square", wire: "Broken wire", split: "Loop lost" };

/** Each thing that happened lasts a set number of ticks and leaves nothing behind. */
function moment(c: Ctx, L: CtLayout, s: C3State, e: C3Event, low: boolean, unit: number): void {
  const age = s.tick - e.t;
  const [x, y] = mid(L, e.i);
  const seed = e.t + e.i * 7;
  const n = low ? 0.4 : 1;
  if (e.kind === "tile") {
    if (age < 16) glow(c, x, y, L.c * 0.8, e.od ? [255, 250, 235] : CYAN, (e.od ? 0.55 : 0.3) * (1 - age / 16));
  } else if (e.kind === "gold") {
    const k = age / 45;
    if (k >= 1) return;
    shards(c, x, y, Math.round(20 * n), L.c * 1.7, Math.min(1, k * 1.3), seed, [GOLD_TEXT, "#FFFFFF", "#D2AC5E"]);
    glow(c, x, y, L.c * (0.8 + k), GOLD, 0.8 * (1 - k));
    word(c, L, "Gold", x, y - L.c * (0.3 + 0.5 * easeOut(k)), L.c * 0.36, GOLD_TEXT, 1 - span(k, 0.6, 1));
  } else if (e.kind === "split") {
    const k = age / 25;
    if (k >= 1) return;
    glow(c, x, y, L.c * (1.2 + 1.8 * k), WHITE, 0.9 * (1 - k));
    shards(c, x, y, Math.round(26 * n), L.c * 2.2, k, seed, ["#FFFFFF", "#96F1FF", "#35DAF6"]);
    c.beginPath();
    c.arc(x, y, L.c * (0.3 + 1.6 * easeOut(k)), 0, TAU);
    strokeLight(c, CYAN, "#FFFFFF", 2, 1 - k, 6);
  } else if (e.kind === "loop") {
    const k = age / 78;
    if (k >= 1) return;
    const all = [...e.ring, ...e.inside];
    // Every tile on it and in it turns gold, out from where the halves met, then flips to new wire.
    for (const i of all) {
      const d = Math.abs(c3X(i) - c3X(e.i)) + Math.abs(c3Y(i) - c3Y(e.i));
      const t = age - d * 2;
      const a = Math.min(span(t, 0, 4), 1 - span(t, 26, 36));
      loopTile(c, L, i, "closed", a, unit);
      if (a > 0 && e.golds.includes(i)) gold(c, L, i, 1, unit, a);
    }
    shards(c, x, y, Math.round(40 * n), L.c * 4.5, clamp01(age / 37), seed, [GOLD_TEXT, "#FFFFFF", "#E6C67E"]);
    const spots = all.map((i) => mid(L, i));
    const cx = (Math.min(...spots.map((p) => p[0])) + Math.max(...spots.map((p) => p[0]))) / 2;
    const cy = (Math.min(...spots.map((p) => p[1])) + Math.max(...spots.map((p) => p[1]))) / 2;
    const px = L.c * Math.min(1.1, 0.5 + e.worth * 0.02);
    const pop = reducedMotion() ? 1 : 1 + 0.4 * (1 - easeOut(age / 10));
    const gone = 1 - span(k, 0.78, 1);
    word(c, L, `Loop ${e.worth}`, cx, cy - 6, px * pop, "#FFFFFF", gone, "#4A3510");
    word(c, L, `${e.ring.length} round${e.inside.length ? `, ${e.inside.length} inside ×2` : ""}`, cx, cy - 6 + px * 0.5 + 14, Math.max(17, L.c * 0.32), GOLD_TEXT, gone, "#2A1D08");
    if (e.golds.length) word(c, L, `Gold ×${C3_GOLD_INSIDE}`, cx, cy - 6 + px * 0.5 + 36, Math.max(17, L.c * 0.32), GOLD_TEXT, gone, "#2A1D08");
  } else if (e.kind === "burn") {
    const k = age / 60;
    if (k >= 1) return;
    if (e.trail.length) {
      trace(c, routePoints(L, e.trail));
      c.lineCap = "butt";
      for (const [w, col] of [[14, rgba(RED, 0.35 * (1 - k))], [4.2, `rgba(255,140,160,${(1 - k).toFixed(3)})`]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
    }
    const bx = x + CT_DX[e.side]! * L.cw * 0.5;
    const by = y + CT_DY[e.side]! * L.ch * 0.5;
    tint(c, L, c3X(e.i), c3Y(e.i), `rgba(208,20,58,${(0.5 * (1 - k)).toFixed(3)})`);
    frame(c, L, c3X(e.i), c3Y(e.i), RED, "#FF5C7C", 1.8, 1 - k, 3, false);
    glow(c, bx, by, L.ch * 1.3, RED, 1 - k);
    shards(c, bx, by, Math.round(34 * n), L.c * 2.2, k, seed, ["#FF4F72", "#FF8FA6", "#FFFFFF"], 1, 14);
    const why = e.split ? WHY.split : e.cause === CT_BURN_EDGE ? WHY.edge : s.kind[e.i] === C3_DEAD ? WHY.dead : WHY.wire;
    word(c, L, why, bx, clamp(by - L.c * 0.75, L.by + 30, L.by + L.bh - 30), Math.max(16, L.c * 0.34), "#FF9DB0", 1 - span(k, 0.65, 1));
  } else if (e.kind === "early") {
    const k = age / 42;
    if (k < 1) word(c, L, "Too early", x, y - L.ch * 0.5 - 8 * k, 16, GOLD_TEXT, 1 - span(k, 0.6, 1));
  }
}

/* ============================== The board in play ============================== */

function play(c: Ctx, L: CtLayout, s: C3State, cursor: { x: number; y: number } | null, low: boolean, unit: number, ahead: C3Ahead): void {
  const od = s.od === 1;
  const part = (s.pulse?.p ?? 0) / CT_P_ONE;
  const trails = s.pulse ? (s.twin ? [c3Lit(s, s.trail), c3Lit(s, s.twinTrail)] : [c3Lit(s, s.trail)]) : [];
  const before = s.split ? c3Lit(s, s.preTrail) : [];
  const live = new Set([...trails.flat(), ...before].map((q) => ctIndex(q.x, q.y)));
  tracks(c, L, s, live, unit);

  // The loop that is ready.
  const ready = ahead.loop;
  if (ready) {
    const a = ahead.sure ? (reducedMotion() ? 1 : 0.8 + 0.2 * Math.sin(s.tick / 5)) : ahead.cross?.open ? 1 : 0.62;
    for (const i of [...ready.ring, ...ready.inside]) loopTile(c, L, i, "ready", a, unit);
  }

  // The wire that is joined up ahead: the next tile gold, the two after it cyan, the rest lit. A sure loop shows only its own.
  const only = ahead.twins?.loop ? new Set(ahead.twins.loop.ring) : null;
  for (const way of ahead.ways) {
    way.cells.forEach((q, k) => {
      if (only && !only.has(q.i)) return;
      const isGold = s.kind[q.i] === C3_GOLD;
      if (k === 0) nextTile(c, L, q.x, q.y, true, unit);
      else if (k < 3 && !isGold) nextTile(c, L, q.x, q.y, false, unit);
      if (isGold) gold(c, L, q.i, 1, unit);
      else litTrack(c, L, q.x, q.y, q.from | q.to, k === 0 ? GOLD : CYAN, k === 0 ? "#FFE58F" : "#A8EDF7", k < 3 ? 1 : 0.8);
    });
    // The next tile won't take the pulse yet: outlined in gold all the same, its own wire showing.
    if (!way.cells.length && way.end && way.end.cause !== CT_BURN_EDGE) {
      const i = ctIndex(way.end.x, way.end.y);
      if (s.kind[i] !== C3_DEAD && s.grid[i] && s.laid[i]! <= s.tick) {
        nextTile(c, L, way.end.x, way.end.y, true, unit);
        const [x, y] = mid(L, i);
        c.save();
        c.translate(x, y);
        track(c, L, s.grid[i]!, "#FFE58F", 0, "none");
        c.restore();
      }
    }
  }
  // The two ways a split would send it, when it is close.
  const cross = ahead.cross;
  if (cross && (cross.open || cross.k <= 2)) {
    const a = cross.open || s.armed === cross.i ? 0.9 : 0.5;
    for (const arm of [cross.look.a, cross.look.b])
      for (const q of arm.slice(0, cross.look.loop ? 20 : 4)) if (s.kind[q.i] !== C3_GOLD) litTrack(c, L, q.x, q.y, q.from | q.to, GOLD, "#F0CE82", a);
  }

  // The live wire. A lone pulse's oldest tiles flicker as their fuse runs out; a loop being made stays alight.
  if (before.length) liveWire(c, routePoints(L, before, 0.5), 0.75, false, low, unit, "circuit3-before");
  trails.forEach((t, n) => {
    if (!t.length) return;
    let old = 0;
    if (!s.split) while (old < t.length - 1 && (s.tick - s.spent[ctIndex(t[old]!.x, t[old]!.y)]!) / s.lv.fadeTicks > 0.72) old++;
    if (old) liveWire(c, routePoints(L, t.slice(0, old)), reducedMotion() || Math.floor(s.tick / 5) % 2 ? 0.34 : 0.62, false, low, unit, `circuit3-old${n}`);
    if (t.length - 1 > old) liveWire(c, routePoints(L, t.slice(old, -1)), 1, od, low, unit, `circuit3-wire${n}`);
    liveWire(c, routePoints(L, t.slice(-1), part), 1, od, low, unit);
  });
  if (s.split) glow(c, ...mid(L, s.split.c), L.c * 0.7, WHITE, 0.55);
  if (cross && !s.split) crossing(c, L, s, cross, unit);
  if (ready) {
    const spots = [...ready.ring, ...ready.inside].map((i) => mid(L, i));
    const cx = (Math.min(...spots.map((p) => p[0])) + Math.max(...spots.map((p) => p[0]))) / 2;
    const cy = (Math.min(...spots.map((p) => p[1])) + Math.max(...spots.map((p) => p[1]))) / 2;
    word(c, L, `Loop ${ready.worth}`, cx, cy, Math.max(17, L.c * 0.4), GOLD_TEXT, ahead.sure || cross?.open ? 1 : 0.8);
  }

  // Where it would break, or leave the board.
  if (!ahead.sure)
    ahead.ways.forEach((way, n) => {
      if (!way.end || way.cells.length >= 6) return;
      const last = way.cells[way.cells.length - 1] ?? (n ? s.twin : s.pulse);
      const e = way.end;
      const [x, y] = last ? at(L, last, CT_P_ONE) : [L.bx + (e.x + 0.5 + CT_DX[e.from]! * 0.5) * L.cw, L.by + (e.y + 0.5 + CT_DY[e.from]! * 0.5) * L.ch];
      spark(c, clamp(x, L.bx + 4, L.bx + L.bw - 4), clamp(y, L.by + 4, L.by + L.bh - 4), L.c * (way.cells.length < 2 ? 0.09 : 0.07), RED, "#FF9DB0", Math.floor(s.tick / 6) + 400 + n, `circuit3-fail${n}`, unit, 0.85 + 0.15 * Math.sin(s.tick / 5));
    });

  for (const [n, q] of [s.pulse, s.twin].entries()) {
    if (!q) continue;
    const [x, y] = at(L, q, q.p);
    if (!s.split && q.from) lock(c, L.bx + q.x * L.cw + 10, L.by + q.y * L.ch + (q.x === 0 && q.y === 0 ? 26 : 11));
    spark(c, x, y, L.c * (od ? 0.105 : 0.088), [12, 136, 255], "#9BEBFF", Math.floor(s.tick / (od ? 3 : 5)) + n * 3, `circuit3-pulse${n}`, unit);
  }
  if (!s.pulse) {
    if (s.launch) puck(c, ...mid(L, ctIndex(s.launch.x, s.launch.y)), L.c * 0.44, s.wait / s.waitFull, s.launch.dir, s.tick);
    else {
      terminal(c, L.bx + (s.src.x + 0.5 + CT_DX[s.src.side]! * 0.5) * L.cw, L.by + (s.src.y + 0.5 + CT_DY[s.src.side]! * 0.5) * L.ch);
      puck(c, ...mid(L, ctIndex(s.src.x, s.src.y)), L.c * 0.36, s.wait / s.waitFull, 0, s.tick);
    }
  }
  for (const e of s.events) moment(c, L, s, e, low, unit);
  const rush = s.tick - C3_RUSH_TICKS;
  if (rush >= 0 && rush < 80) word(c, L, "Flat out!", L.bx + L.bw / 2, L.by + L.bh * 0.3 - 8 * (rush / 80), L.c * 0.5, "#FF9DB0", Math.min(span(rush, 0, 10), 1 - span(rush, 56, 80)));

  if (cursor) {
    cutRect(c, L.bx + cursor.x * L.cw + 5, L.by + cursor.y * L.ch + 5, L.cw - 10, L.ch - 10, 5);
    dash(c, [5, 4]);
    c.strokeStyle = "#EAFBFF";
    c.lineWidth = 2;
    c.stroke();
    dash(c, []);
  }
}

/** The last 20 seconds: the board's top and bottom edges glow red. */
function rushEdge(c: Ctx, L: CtLayout, s: C3State): void {
  if (s.tick < C3_RUSH_TICKS) return;
  const a = clamp01((s.tick - C3_RUSH_TICKS) / 60) * (0.42 + (reducedMotion() ? 0 : 0.18 * Math.sin(s.tick / 8)));
  for (const [y, to] of [[L.by, L.by + 34], [L.by + L.bh, L.by + L.bh - 34]] as const) {
    c.fillStyle = linear(c, 0, y, 0, to, [[0, rgba(RED, a)], [1, rgba(RED, 0)]]);
    c.fillRect(L.bx, Math.min(y, to), L.bw, 34);
  }
}

/* ============================== One frame ============================== */

/** The live route an ended run's finish plays on: the pulse's own, or the wire that burnt out. */
function lastRoute(s: C3State): Step[] {
  if (s.ended === 2) {
    const burn = s.events.filter((e) => e.kind === "burn").pop();
    return burn?.kind === "burn" ? c3Lit(s, burn.trail) : [];
  }
  return c3Lit(s, s.split ? [...s.preTrail.slice(0, -1), ...s.trail] : s.trail);
}

/** The whole frame at the canvas's own size. */
export function drawCircuit3(ctx: CanvasRenderingContext2D, s: C3State, canvas: CanvasSize, cursor: { x: number; y: number } | null, side: RailSide): void {
  const c = ctx;
  const low = arcadeReducedEffects();
  const L = circuit3Layout(canvas.width, canvas.height, side);
  const unit = screenScale(c) * (typeof window === "undefined" ? 1 : arcadeCanvasRatio());
  newBolts();
  c.save();
  const dead = s.kind.flatMap((k, i) => (k === C3_DEAD ? [i] : []));
  deviceLayer(c, `circuit3-plates:${L.W}x${L.A}:${side}:${dead.join()}`, (g) => paintPlates(g, L, s.kind));
  if (!s.ended) {
    const ahead = c3Ahead(s);
    play(c, L, s, cursor, low, unit, ahead);
    rushEdge(c, L, s);
    lives(c, L, s);
    rail(c, L, s, ahead.ready, unit, 0);
    c.restore();
    return;
  }
  const how = circuit2End(s);
  const phase = progress(c, s, reducedMotion() || Boolean(roundEndNow("circuit")?.still));
  const p = phase + (how === "win" ? 0.065 : s.charge >= 0.9 * s.lv.coreFull ? -0.09 : 0) * Math.sin(Math.PI * phase);
  const route = lastRoute(s);
  tracks(c, L, s, new Set(route.map((q) => ctIndex(q.x, q.y))), unit);
  if (s.ended === 1 && s.twin) {
    // Still split at the buzzer: the other half's wire stays lit beside the one the finish runs along.
    const other = c3Lit(s, s.twinTrail);
    for (const q of other) routeFrame(c, L, q.x, q.y, "cyan", 0.5, unit);
    liveWire(c, routePoints(L, other, s.twin.p / CT_P_ONE), 0.8, false, low, unit, "circuit3-wire1");
  }
  lives(c, L, s);
  rail(c, L, s, 0, unit, how === "win" ? 0 : easeOut(span(p, 0, 0.1)));
  // The signed finish runs round the board; its bar is beside the board now, so the light keeps to the board's own edge.
  finish(c, { ...L, od: { x: L.bx, y: L.by + L.bh - 6, w: L.bw, h: 0 } }, s, how, p, low, unit, route);
  c.restore();
}

/* ============================== The reveal's picture of a run ============================== */

/** The run on its last board: the wire it ran kept dim, the best loop in gold with what it held, sources numbered, burn-outs crossed. */
export function paintCircuit3Run(c: Ctx, run: CtRunPicture, cellPx: number, pad: number): void {
  const F = run.state as C3State;
  const L: CtLayout = {
    W: cellPx * CT_COLS + pad * 2, A: cellPx * CT_ROWS + pad * 2, tall: false, hudH: 0, cw: cellPx, ch: cellPx, c: cellPx, bx: pad, by: pad, bw: cellPx * CT_COLS, bh: cellPx * CT_ROWS,
    od: { x: 0, y: 0, w: 0, h: 0 },
  };
  const best = run.best ?? null;
  c.save();
  rrect(c, pad - 5, pad - 5, L.bw + 10, L.bh + 10, 8);
  c.fillStyle = "#020306";
  c.fill();
  c.strokeStyle = "#1B5564";
  c.lineWidth = 1.2;
  c.stroke();
  for (let i = 0; i < CT_CELLS; i++) {
    const x = pad + c3X(i) * cellPx;
    const y = pad + c3Y(i) * cellPx;
    if (F.kind[i] === C3_DEAD) deadPlate(c, x, y, cellPx, cellPx);
    else plate(c, x, y, cellPx, cellPx);
  }
  const wire = (steps: readonly Step[], rgb: readonly [number, number, number], body: string, core: string, w: number, a: number) => {
    const was = c.globalAlpha;
    c.globalAlpha = was * a;
    c.lineCap = "butt";
    c.lineJoin = "round";
    for (const st of steps) {
      trace(c, routePoints(L, [st]));
      for (const [col, k] of [[rgba(rgb, 0.16), 0.28], [body, w], [core, w * 0.36]] as const) {
        c.strokeStyle = col;
        c.lineWidth = cellPx * k;
        c.stroke();
      }
    }
    c.globalAlpha = was;
  };
  wire(run.steps, CYAN, "#12C3E0", "#B9F6FF", 0.12, best ? 0.34 : 0.8);
  if (best) {
    for (const i of best.inside) {
      tint(c, L, c3X(i), c3Y(i), "#3A2C12");
      frame(c, L, c3X(i), c3Y(i), GOLD, "#C9A052", 1.2, 0.8, 2, true);
      if (best.golds.includes(i)) {
        c.save();
        c.translate(...mid(L, i));
        goldArt(c, L);
        c.restore();
      }
    }
    for (const q of best.wire) {
      tint(c, L, q.x, q.y, "#171F26");
      frame(c, L, q.x, q.y, GOLD, "#FFF5B4", 1.8, 1, 4, true);
    }
    wire(best.wire, GOLD, "#F0BE5A", "#FFF6DC", 0.2, 1);
  }
  for (const b of run.burns) {
    const cx = pad + (b.x + 0.5) * cellPx;
    const cy = pad + (b.y + 0.5) * cellPx;
    frame(c, L, b.x, b.y, RED, "#FF5C7C", 1.8, 1, 3, false);
    const r = cellPx * 0.13;
    c.lineCap = "round";
    for (const [col, w] of [["#2A060E", 7], ["#FF5C7C", 3.4]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(cx - r, cy - r);
      c.lineTo(cx + r, cy + r);
      c.moveTo(cx + r, cy - r);
      c.lineTo(cx - r, cy + r);
      c.stroke();
    }
  }
  // The number is 10 px or more at the picture's narrowest (220 px, where a unit is 0.57 px).
  run.sources.forEach((src, i) => {
    const x = pad + (src.x + 0.5 + CT_DX[src.side]! * 0.5) * cellPx;
    const y = pad + (src.y + 0.5 + CT_DY[src.side]! * 0.5) * cellPx;
    c.fillStyle = "#04141A";
    c.beginPath();
    c.arc(x, y, 13.6, 0, TAU);
    c.fill();
    c.strokeStyle = "#1FD6EC";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 12, 0, TAU);
    c.stroke();
    c.fillStyle = "#EAFBFF";
    c.font = `800 17.7px ${JZ_FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(i + 1), x, y + 0.5);
  });
  c.restore();
}

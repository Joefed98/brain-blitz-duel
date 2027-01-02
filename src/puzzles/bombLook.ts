/**
 * Bomb Defusal's December 2026 look: where the cards, the case and the bottom row go, the light on the case (the tapped
 * card's parts, a moved switch) and its two finishes, "The last cut" and "Power down". Presentation only: it reads the steps
 * and the public clues, and writes nothing.
 */
import type { FinishLengths } from "@/lib/roundEnd/types";
import { step } from "@/components/puzzles/attention/looksEnd";
import { bombFirstBreak, bombSolutions } from "@/lib/duel/attentionPlay/bombDefusal";
import { isCut, type BombAction, type BombSwitch } from "@/lib/duel/bomb";
import type { BombClue } from "@/lib/duel/bombClues";
import type { BombPuzzleData } from "@/lib/duel/types";
import { caseTopMinHeight, type Geo } from "./bombCase";
import { phraseKind } from "./bombPhrases";

export const BOMB_FINISH_MS: FinishLengths = { win: 3_900, loss: 3_300 };

/* ------------------------------------------------------------------ the layout */

export interface BombPlan {
  /** Drawn at this many times a phone's size. */
  k: number;
  w: number;
  h: number;
  cards: { x: number; y: number; w: number; rowH: number; gap: number; rows: number[] };
  case: { x: number; y: number; w: number; h: number };
  bar: { x: number; y: number; w: number; h: number };
}

/** The controls end this far above the screen's bottom (the app's rule for every control). */
const FOOT = 16;
const BAR = 44;

/** `n` cards in `rows` rows, the fuller rows first. */
const spread = (n: number, rows: number) => Array.from({ length: rows }, (_, r) => Math.floor(n / rows) + (r < n % rows ? 1 : 0));

export function bombPlan(w: number, h: number, cards: number, wires: number): BombPlan {
  if (w >= 760 && w > h * 1.05) {
    // A computer: the cards in a column beside the case.
    const k = Math.max(1, Math.min(1.5, h / 600));
    const lw = w / k;
    const lh = h / k;
    const cardW = 214;
    const caseW = Math.min(410, lw - cardW - 40);
    const x = Math.max(8, (lw - cardW - 14 - caseW) / 2);
    const caseH = Math.min(560, lh - 8 - 8 - BAR - FOOT);
    const rowH = Math.min(54, (caseH - 20 - 5 * (cards - 1)) / cards);
    const y = 6;
    const cx = x + cardW + 14;
    return {
      k, w: lw, h: lh,
      cards: { x, y: y + 10, w: cardW, rowH, gap: 5, rows: new Array<number>(cards).fill(1) },
      case: { x: cx, y, w: caseW, h: caseH },
      bar: { x: cx + 10, y: y + caseH + 6, w: caseW - 18, h: BAR },
    };
  }
  const k = w >= 600 ? Math.max(1, Math.min(1.6, w / 440, h / 720)) : 1;
  const lw = w / k;
  const lh = h / k;
  const cw = Math.min(lw, 460);
  const x = (lw - cw) / 2;
  const top = 2.5;
  const gap = 3;
  const tall = Math.max(45.5, Math.min(49.5, 45.5 + (lh - 615) * 0.0226));
  const barY = lh - FOOT - BAR;
  const under = 5;
  const need = caseTopMinHeight(wires, true);
  const room = barY - under - top - 4 - need;
  let rows = Math.ceil(cards / 2);
  while (rows > 2 && rows * (42.5 + gap) - gap > room && Math.ceil(cards / (rows - 1)) <= 3) rows--;
  const rowH = Math.max(38, Math.min(tall, (room + gap) / rows - gap));
  const caseY = top + rows * (rowH + gap) - gap + 4;
  return {
    k, w: lw, h: lh,
    cards: { x: x + 4.5, y: top, w: cw - 9, rowH, gap, rows: spread(cards, rows) },
    case: { x, y: caseY, w: cw, h: Math.min(640, barY - under - caseY) },
    bar: { x: x + 10, y: barY, w: cw - 18, h: BAR },
  };
}

/** The cards in reading order: what the panel does, then what goes before what, then a step's own place. */
export function cardOrder(clues: readonly BombClue[]): number[] {
  const rank = { panel: 0, order: 1, place: 2 } as const;
  return clues.map((_, i) => i).sort((a, b) => rank[phraseKind(clues[a]!)] - rank[phraseKind(clues[b]!)] || a - b);
}

/* ------------------------------------------------------------------ reading the round's end */

/** The step (from 0) at which a card is kept on a defuse: its last action's, or the last step for a "never". */
export function cardStep(clue: BombClue, acts: readonly BombAction[], order: readonly BombAction[]): number {
  if (clue.kind === "no" || clue.kind === "none" || clue.kind === "cuts") return order.length - 1;
  if (clue.kind === "move" || clue.kind === "turn" || clue.kind === "whenSwitch" || clue.kind === "whenWire") return Math.max(0, order.indexOf(clue.a));
  return Math.max(0, ...acts.map((a) => order.indexOf(a)));
}

export interface StillNeeded {
  /** The steps made that stand. */
  right: number;
  /** The next step the clues ask for, and the card that asks for it. */
  next: BombAction | null;
  card: number;
}

/** What was still connected as the clock ran out, worked out from the public clues alone. */
export function stillNeeded(puzzle: BombPuzzleData, clues: readonly BombClue[], actions: readonly BombAction[]): StillNeeded {
  const order = bombSolutions(puzzle, clues, 1)[0] ?? [];
  let right = 0;
  while (right < actions.length && actions[right] === order[right]) right++;
  if (bombFirstBreak(puzzle, clues, actions.slice(0, right), false)) right = 0;
  const next = order[right] ?? null;
  const asks = (c: BombClue) =>
    c.kind === "step" ? c.a === next : c.kind === "next" || c.kind === "before" ? c.b === next : false;
  const names = (c: BombClue) => "a" in c && c.a === next;
  const found = [clues.findIndex((c) => c.kind === "step" && asks(c)), clues.findIndex((c) => c.kind === "next" && asks(c)), clues.findIndex(asks), clues.findIndex(names)].find((i) => i >= 0);
  return { right, next, card: found ?? -1 };
}

/* ------------------------------------------------------------------ light on the case */

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function glow(g: C, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0.003) return;
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, `rgba(${rgb},${a})`);
  f.addColorStop(0.45, `rgba(${rgb},${a * 0.42})`);
  f.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function ring(g: C, x: number, y: number, w: number, h: number, r: number, hex: string, rgb: string, line = 2, blur = 9): void {
  g.save();
  g.shadowColor = `rgba(${rgb},0.85)`;
  g.shadowBlur = blur;
  g.strokeStyle = hex;
  g.lineWidth = line;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.stroke();
  g.restore();
}

/** How far a wire hangs at its middle (bombCase.ts draws it). */
const sag = (i: number) => 6 + (i % 3) * 3;

export interface CaseMarks {
  lit: readonly BombAction[];
  gate: boolean;
  /** The parts are the ones a failed attempt broke on. */
  broken: boolean;
  /** Where the switch stood when the round began. */
  from: BombSwitch;
  at: BombSwitch;
}

const SPOT = { LEFT: 0, MID: 1, RIGHT: 2 } as const;

export function drawCaseMarks(g: C, geo: Geo, m: CaseMarks): void {
  const hex = m.broken ? "#ff6f6b" : "#7df3f5";
  const rgb = m.broken ? "255,96,92" : "96,236,240";
  const { x, y } = geo.sw;
  if (m.from !== m.at) {
    ring(g, x - 21, y - 15.4, 42, 23, 6, "#ffe08a", "255,205,96", 1.6, m.gate ? 1 : 4);
    const ay = y - 2.8;
    const dir = SPOT[m.at] > SPOT[m.from] ? 1 : -1;
    const free = m.at === "MID" ? -dir : m.at === "RIGHT" ? -1 : 1;
    const cx = x + free * (m.at === "MID" ? 13 : 7.5);
    const half = m.at === "MID" ? 5 : 6.5;
    g.save();
    g.strokeStyle = "#ffe08a";
    g.lineWidth = 2;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(cx - half * dir, ay);
    g.lineTo(cx + half * dir, ay);
    g.moveTo(cx + (half - 4.4) * dir, ay - 4.4);
    g.lineTo(cx + half * dir, ay);
    g.lineTo(cx + (half - 4.4) * dir, ay + 4.4);
    g.stroke();
    g.restore();
  }
  if (m.gate) ring(g, x - 22.8, y - 16.9, 45.6, 26, 7.5, hex, rgb);
  for (const a of m.lit) {
    if (isCut(a)) {
      const i = Number(a.slice(1));
      const wy = geo.wireY(i) + sag(i) * 0.45;
      ring(g, geo.tl - 3, wy - 14, geo.tr - geo.tl + 6, 28, 14, hex, rgb);
      glow(g, geo.tl + 2, wy - 3, 20, rgb, 0.7);
      glow(g, geo.tr - 2, wy - 3, 20, rgb, 0.7);
    } else {
      const k = geo.keys[a.slice(1) as "A" | "B"];
      ring(g, k.x - geo.kz - 1.4, k.y - geo.kz - 0.3, geo.kz * 2 + 2.8, geo.kz * 2 + 3, 10.5, hex, rgb);
    }
  }
}

/* ------------------------------------------------------------------ the finishes */

/** When step `k` of `n` lights in the win, in seconds. */
const stepAt = (k: number, n: number) => 0.3 + (n > 1 ? (k * 1.95) / (n - 1) : 0);
/** The gold a kept step (and its cards) shows at `s`, 0 to 1. */
export const stepGold = (s: number, k: number, n: number) => step(s, stepAt(k, n), 0.18) * (1 - step(s, stepAt(k, n) + 0.62, 0.4));
/** The green it settles to. */
export const stepSafe = (s: number, k: number, n: number) => step(s, stepAt(k, n) + 0.55, 0.45);

export interface FinishScene {
  /** The stage, and where the case stands on it. */
  w: number;
  h: number;
  x: number;
  y: number;
  geo: Geo;
  wires: number;
}

/** Wire `i`'s current: a trace on the board under it, lamps along its raised run, a bright pad at one end. */
function current(g: C, geo: Geo, i: number, pitch: number, on: number): void {
  if (on <= 0) return;
  const low = geo.wireY(i) + Math.min(40, Math.max(pitch * 0.47, Math.min(pitch * 0.47 + 8, pitch - 15)));
  const high = low - Math.min(12, pitch * 0.22);
  const x0 = geo.tl + 3;
  const x1 = geo.tr - 3;
  const span = x1 - x0;
  const padRight = i % 2 === 0;
  g.save();
  g.globalAlpha = on;
  g.save();
  g.beginPath();
  g.rect(padRight ? x1 - 28 : x0 - 7, low - 21, 35, 37);
  g.clip();
  glow(g, padRight ? x1 + 2 : x0 - 2, low - 3, 33, "72,236,150", 0.95);
  g.restore();
  g.strokeStyle = "#76fccb";
  g.shadowColor = "rgba(30,240,150,0.95)";
  g.shadowBlur = 6;
  g.lineWidth = 1.7;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(x0, low);
  g.lineTo(x0 + span * 0.165, low);
  g.lineTo(x0 + span * 0.21, high);
  g.lineTo(x0 + span * 0.8, high);
  g.lineTo(x0 + span * 0.845, low);
  g.lineTo(x1, low);
  g.stroke();
  g.shadowBlur = 0;
  for (const at of [0.168, 0.335, 0.5, 0.665, 0.832]) {
    const dx = x0 + span * at;
    const dy = at < 0.2 || at > 0.8 ? (low + high) / 2 - 3 : high;
    glow(g, dx, dy, 14, "20,222,132", 1);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(dx, dy, 2.7, 0, TAU);
    g.fill();
  }
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(padRight ? x0 : x1, low, 4, 0, TAU);
  g.fill();
  g.fillStyle = "#9dffd2";
  g.beginPath();
  g.arc(padRight ? x1 : x0, low, 3.8, 0, TAU);
  g.fill();
  g.restore();
}

/** "The last cut": the lamp turns green over the board, current runs back along every trace, the last cut sparks. */
export function drawWinFx(g: C, f: FinishScene, order: readonly BombAction[], s: number): void {
  const { geo } = f;
  const n = order.length;
  const pitch = geo.wireY(1) - geo.wireY(0);
  g.save();
  g.translate(f.x, f.y);
  // The lamp and its light down the board: two beams from the lamp, the dark opening between them, under the traces.
  const lamp = step(s, 0.05, 0.35);
  const { x: lx, y: ly } = geo.led;
  const beam = step(s, 0.15, 0.6) * (0.5 + 0.5 * step(s, 0.9, 0.8)) * (1 - 0.67 * step(s, 2.1, 1.6));
  const bottom = f.h - f.y;
  const split = ly + 34;
  const open = 0.4 + 0.6 * step(s, 0.15, 0.8);
  for (const side of [-1, 1]) {
    const fill = g.createLinearGradient(0, ly, 0, bottom);
    fill.addColorStop(0, `rgba(130,255,196,${0.58 * beam})`);
    fill.addColorStop(0.5, `rgba(92,240,170,${0.31 * beam})`);
    fill.addColorStop(1, `rgba(92,240,170,${0.105 * beam})`);
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(lx, ly - 3);
    g.lineTo(lx + side * (bottom - ly) * 0.67 * open, bottom);
    g.lineTo(lx + side * (bottom - split) * 0.078, bottom);
    g.lineTo(lx, split);
    g.closePath();
    g.fill();
  }
  const peak = step(s, 0.3, 0.8) * (1 - step(s, 2.1, 1.6));
  glow(g, lx, ly, 96, "84,232,164", lamp * (0.2 + 0.3 * peak));
  const ball = g.createRadialGradient(lx, ly, 0, lx, ly, 48);
  for (const [at, rgb, a] of [[0, "150,255,200", 0.95], [0.16, "104,250,172", 0.9], [0.5, "80,226,150", 0.4], [0.8, "70,210,140", 0.12], [1, "70,210,140", 0]] as const) ball.addColorStop(at, `rgba(${rgb},${a * lamp})`);
  g.fillStyle = ball;
  g.fillRect(lx - 48, ly - 48, 96, 96);
  for (let i = 0; i < f.wires; i++) current(g, geo, i, pitch, step(s, 0.15 + i * 0.09, 0.4));
  for (let i = 0; i < f.wires; i++) {
    const on = step(s, 0.2 + i * 0.09, 0.35) * 0.75;
    glow(g, geo.tl + 2, geo.wireY(i), 15, "110,255,150", on);
    glow(g, geo.tr - 2, geo.wireY(i), 15, "110,255,150", on);
  }
  // The keys and cuts of the order, each gold as its step lights.
  order.forEach((a, k) => {
    const gold = stepGold(s, k, n);
    if (gold <= 0) return;
    if (isCut(a)) {
      const i = Number(a.slice(1));
      glow(g, (geo.tl + geo.tr) / 2 + (i % 2 ? 18 : -18), geo.wireY(i) + sag(i), k === n - 1 ? 58 : 30, "255,214,130", gold * 0.85);
    } else {
      const key = geo.keys[a.slice(1) as "A" | "B"];
      glow(g, key.x, key.y, k === n - 1 ? 58 : 42, "255,220,150", gold * 0.8);
    }
  });
  // Sparks where the last wire parted.
  const last = order.at(-1);
  if (last && isCut(last)) {
    const i = Number(last.slice(1));
    const cx = (geo.tl + geo.tr) / 2 + (i % 2 ? 18 : -18);
    const cy = geo.wireY(i) + sag(i) * 0.8;
    const on = step(s, 0.05, 0.25) * (1 - step(s, 2.5, 0.9));
    glow(g, cx - 8, cy, 17, "120,255,200", 0.55 + 0.4 * on);
    glow(g, cx + 8, cy, 17, "120,255,200", 0.55 + 0.4 * on);
    glow(g, cx, cy, 64, "70,226,190", 0.5 * on);
    const len = 14 + 22 * step(s, 0.4, 1.2) * (1 - 0.6 * step(s, 2, 0.7));
    g.lineCap = "round";
    for (const side of [-1, 1])
      for (let j = 0; j < 6; j++) {
        const a = -0.48 + j * 0.19;
        const from = 15 + ((j * 5) % 7);
        const to = from + len * (0.62 + 0.38 * Math.abs(Math.cos(j * 2.1)));
        g.strokeStyle = `rgba(214,255,238,${0.75 * on})`;
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(cx + side * Math.cos(a) * from, cy + Math.sin(a) * from);
        g.lineTo(cx + side * Math.cos(a) * to, cy + Math.sin(a) * to);
        g.stroke();
      }
  }
  g.restore();
}

/** "Power down": the work light closes in on the part the clues still ask for. */
export function drawLossFx(g: C, f: FinishScene, next: BombAction | null, s: number): void {
  if (!next) return;
  const { geo } = f;
  const on = step(s, 0.25, 0.55) * (0.45 + 0.55 * step(s, 0.8, 0.7)) * (1 - 0.6 * step(s, 1.9, 1));
  const close = step(s, 1.3, 1.7);
  g.save();
  g.translate(f.x, f.y);
  if (isCut(next)) {
    const i = Number(next.slice(1));
    const y = geo.wireY(i) + 1;
    const half = 140 * (1 - close) + 36 * close;
    g.beginPath();
    g.rect(geo.tl - 18, geo.inner.y + geo.topH + 4, geo.tr - geo.tl + 36, geo.inner.y + geo.inner.h - geo.inner.y - geo.topH - 8);
    g.clip();
    for (const [from, to] of [[geo.tl, geo.tr], [geo.tr, geo.tl]] as const) {
      const fill = g.createLinearGradient(from, 0, to, 0);
      fill.addColorStop(0, `rgba(150,240,250,${0.62 * on})`);
      fill.addColorStop(0.5, `rgba(120,222,236,${0.46 * on})`);
      fill.addColorStop(1, `rgba(120,222,236,${0.1 * on})`);
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(from, y);
      g.lineTo(to, y - half);
      g.lineTo(to, y + half);
      g.closePath();
      g.fill();
    }
    g.save();
    g.translate((geo.tl + geo.tr) / 2, y);
    g.scale(1, 0.16);
    glow(g, 0, 0, (geo.tr - geo.tl) / 2, "190,250,255", 0.6 * on * (1 - 0.45 * close));
    g.restore();
    g.restore();
    g.save();
    g.translate(f.x, f.y);
    const ends = step(s, 0.2, 0.4) * 0.85;
    glow(g, geo.tl - 2, y, 24, "130,240,250", ends);
    glow(g, geo.tr + 2, y, 24, "130,240,250", ends);
  } else {
    const key = geo.keys[next.slice(1) as "A" | "B"];
    const r = 120 * (1 - close) + 46 * close;
    g.globalCompositeOperation = "lighter";
    glow(g, key.x, key.y, r, "120,226,240", 0.8 * on);
    g.globalCompositeOperation = "source-over";
    ring(g, key.x - geo.kz - 2.5, key.y - geo.kz - 2, geo.kz * 2 + 5, geo.kz * 2 + 4, 11, `rgba(125,243,245,${step(s, 0.2, 0.4)})`, "96,236,240");
  }
  g.restore();
}

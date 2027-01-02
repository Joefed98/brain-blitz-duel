/**
 * Fission's signed December 2026 look for burstRev 18 (docs/design/signed-dec-2026/burst): a dark green reactor of faint
 * rings, glass-like atoms, a gold stepped cannon and a cyan beam on a 2 px pixel grid; the finishes' neon over it.
 *
 * Display only: everything is read from the state. Atoms and the cannon are drawn at the size the sim collides with, and
 * the camera is burstRev 17's (a view taller than the chamber opens its empty air, never an atom or the last 100 px).
 */
import { cutSince } from "./demoFeed";
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { noteHud } from "./hudPlacement";
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { BURST_PLAYER_H, BURST_SHORT_LEN, burstCeilingOf, burstRadius, type BurstBall, type BurstState } from "./burst";
import { FUSION_WAVES } from "./burstFusion";
import { BOUNCE_HEAVY, BOUNCE_LIGHT, FUSION_TUNING, type FusionBody } from "./burstFusionTuning";
import { reducedMotion } from "./art.renderer";
import { ditherWash, halo, inkAt, inkMix, pixelStage, wash, type PixelPass } from "./pixelStage.renderer";
import { verticalCamera } from "./retroOrbit.renderer";
import { fusionAim, fusionBody, fusionRadius, fusionSplitPaths } from "./burstFusion";
import { bankedSign, boxDim, signedEnd, type SignedEnd } from "./signedEnd.renderer";

type Ctx = CanvasRenderingContext2D;

export const BURST_FINISH_MS: FinishLengths = { win: 3_000, loss: { clock: 3_000, impact: 3_000 } };

/** Won when all five waves are cleared; lost to the last life's atom, or the clock. */
export function burstOutcome(s: BurstState): RoundOutcome {
  if (s.done) return { result: "win" };
  return { result: "loss", cause: s.ended === 2 ? "impact" : "clock" };
}

const W = 390;
const FP = 256;
const TAU = Math.PI * 2;
const CYAN = "#5CF6F2";
const GREEN = "#3FF0A8";
const GOLD = "#FFD84A";
const ORANGE = "#FF9A48";
const PINK = "#FF5C7E";
const VIOLET = "#B79BFF";

/** Large, medium, small and tiny atoms: body, dark rim and light. */
const ATOMS = [
  { body: "#A96CFF", mid: "#7A3CD0", deep: "#2E1450", light: "#9A5CF0" },
  { body: "#4A9CFF", mid: "#2A66CC", deep: "#0E2456", light: "#2E8CF0" },
  { body: "#52E070", mid: "#259A48", deep: "#0C3020", light: "#38D858" },
  { body: "#FFBC38", mid: "#BE7C1C", deep: "#4A2A08", light: "#F0B030" },
] as const;

/** Where things stand in a view `h` units tall. */
export function chamberFloor(h: number): number {
  return h * (1 - 0.0366);
}
const coreY = (h: number) => h * 0.4;
/** The chamber's rings: half-width and half-height, from the middle out. */
const rings = (h: number) => [1, 2, 3, 4, 5, 6].map((i) => ({ rx: i * 56 - 2, ry: (i * 97 - 6) * Math.min(1, h / 792) }));

function oval(c: Ctx, x: number, y: number, rx: number, ry: number): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  c.stroke();
}

function chamber(pass: PixelPass, h: number, floor: number): void {
  pass.still(`chamber-${h}`, (c) => {
    c.fillStyle = wash(c, 0, 0, 0, h, [[0, "#021A17"], [0.22, "#031E1A"], [0.44, "#05241F"], [0.62, "#031D1A"], [0.86, "#011110"], [1, "#010B0B"]]);
    c.fillRect(0, 0, W, h);
    if (typeof c.createRadialGradient === "function") {
      c.save();
      c.translate(W / 2, coreY(h));
      c.scale(1, 1.5);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 250);
      g.addColorStop(0, "rgba(14,92,72,0.4)");
      g.addColorStop(0.45, "rgba(8,70,60,0.24)");
      g.addColorStop(1, "rgba(4,20,18,0)");
      c.fillStyle = g;
      c.fillRect(-W, -h, W * 2, h * 2);
      c.restore();
    }
    // Corners fall away into the dark.
    for (const [x0, x1] of [[0, 70], [W, W - 70]] as const) {
      c.fillStyle = wash(c, x0, 0, x1, 0, [[0, "rgba(1,8,8,0.16)"], [1, "rgba(1,8,8,0)"]]);
      c.fillRect(Math.min(x0, x1), 0, 70, h);
    }
    c.lineWidth = 2;
    rings(h).forEach((r, i) => {
      c.strokeStyle = `rgba(64,190,130,${(0.125 - i * 0.013).toFixed(3)})`;
      oval(c, W / 2, coreY(h), r.rx, r.ry);
    });
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(170,240,220,${(0.12 + ((i * 7) % 5) * 0.05).toFixed(2)})`;
      c.fillRect((i * 149 + 31) % W, (i * 227 + 90) % Math.max(1, floor - 40), 2, 2);
    }
    ditherWash(c, pass.grid, 0.2);
    // The deck under the line: its boards run away to the middle.
    c.fillStyle = wash(c, 0, floor, 0, h, [[0, "#11503F"], [0.35, "#0A3329"], [1, "#07261E"]]);
    c.fillRect(0, floor, W, h - floor);
    c.strokeStyle = "rgba(52,190,140,0.4)";
    c.beginPath();
    for (let i = -7; i <= 7; i++) {
      c.moveTo(W / 2 + i * 47, floor);
      c.lineTo(W / 2 + i * 64, h);
    }
    c.stroke();
  });
}
function floorLine(c: Ctx, floor: number): void {
  c.fillStyle = "rgba(60,220,210,0.3)";
  c.fillRect(0, floor - 4, W, 10);
  c.fillStyle = CYAN;
  c.fillRect(0, floor - 2, W, 4);
  c.fillStyle = "#8CFFFA";
  c.fillRect(0, floor - 2, W, 2);
}

/** One atom at its own radius: `squash` is the camera's, 1 where it is round. */
function atom(c: Ctx, x: number, y: number, r: number, squash: number, size: number, turn: number, light = 1): void {
  const ink = ATOMS[size]!;
  halo(c, x, y, r * 2.05, ink.light, 0.78 * light);
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  if (typeof c.createRadialGradient === "function") {
    const g = c.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.05, -r * 0.05, -r * 0.05, r * 1.04);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(0.1, "#F4F0FF");
    g.addColorStop(0.3, ink.body);
    g.addColorStop(0.55, ink.mid);
    g.addColorStop(1, ink.deep);
    c.fillStyle = g;
  } else c.fillStyle = ink.body;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.lineWidth = r > 20 ? 1.8 : r > 10 ? 1.3 : 1;
  c.strokeStyle = `rgba(240,244,255,${r > 10 ? 0.7 : 0.5})`;
  for (let i = 0; i < 2; i++) {
    const tilt = turn * 0.35 + 0.8 + (i * Math.PI) / 2;
    c.beginPath();
    c.ellipse(0, 0, r * 0.93, r * 0.5, tilt, 0, TAU);
    c.stroke();
    const a = turn + i * 2.6;
    const ex = Math.cos(a) * r * 0.93;
    const ey = Math.sin(a) * r * 0.5;
    c.fillStyle = "#FFFFFF";
    const d = r > 20 ? 5 : r > 10 ? 3.6 : 2.4;
    c.fillRect(ex * Math.cos(tilt) - ey * Math.sin(tilt) - d / 2, ex * Math.sin(tilt) + ey * Math.cos(tilt) - d / 2, d, d);
  }
  c.restore();
}

/** What an atom carries: four brackets round an unstable one, the boss's unbroken rings, and an arrow for its bounce. */
function atomMarks(c: Ctx, s: BurstState, b: BurstBall, x: number, y: number, r: number, squash: number): void {
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  for (let i = 1; i <= (b.ring ?? 0); i++) {
    const ring = r + i * FUSION_TUNING.ringPx - 2;
    c.strokeStyle = "#8A5A12";
    c.lineWidth = 4;
    oval(c, 0, 0, ring, ring);
    c.strokeStyle = GOLD;
    c.lineWidth = 2;
    oval(c, 0, 0, ring, ring);
  }
  if (b.unstable) {
    c.strokeStyle = b.size === 1 ? "#5CE4FF" : b.size === 3 ? "#FFE04A" : ["#D9B4FF", "", "#8CFFA6"][b.size]!;
    c.lineWidth = 3;
    const spin = reducedMotion() ? 0 : Math.sin(s.tick / 34) * 0.16;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(0, 0, r + Math.max(4.5, r * 0.3), Math.PI / 4 + i * (Math.PI / 2) - 0.52 + spin, Math.PI / 4 + i * (Math.PI / 2) + 0.52 + spin);
      c.stroke();
    }
  }
  if (b.bounce === BOUNCE_LIGHT || b.bounce === BOUNCE_HEAVY) {
    const up = b.bounce === BOUNCE_LIGHT ? 1 : -1;
    const k = Math.max(3.4, r * 0.24);
    for (const [grow, ink] of [[2, "rgba(6,18,24,0.75)"], [0, "#FFFFFF"]] as const) {
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(0, -(k + grow) * up);
      c.lineTo(k + grow, (k * 0.7 + grow * 0.6) * up);
      c.lineTo(-k - grow, (k * 0.7 + grow * 0.6) * up);
      c.closePath();
      c.fill();
    }
  }
  c.restore();
}

/** The cannon: its steps' widths in grid squares, three squares high each; it fills the 34 x 36 px box the sim collides with. */
const CANNON = [1, 3, 7, 11, 15, 17] as const;
const STEP = 3;
function cannon(c: Ctx, g: number, x: number, floor: number, hot: number): void {
  const left = Math.round(x / g) * g;
  const top = floor - CANNON.length * STEP * g;
  halo(c, x, floor - 6, 58, "#FFC83C", 0.2 + hot * 0.12);
  CANNON.forEach((n, step) => {
    const x0 = left - ((n - 1) / 2) * g - g / 2;
    const foot = step === CANNON.length - 1;
    for (let row = 0; row < STEP; row++) {
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) : 0;
        let ink = row === 0 ? (u < 0.72 ? "#FFF6BE" : "#FFD870") : row === 1 ? (u < 0.3 ? "#FFE068" : u < 0.75 ? "#FFC93A" : "#D8922A") : u < 0.3 ? "#E8A832" : u < 0.75 ? "#C9841E" : "#8E5814";
        if (step === 0) ink = "#FFF8D0";
        if (foot && row) ink = row === 1 ? "#B47E26" : "#8A5C18";
        if ((step === 1 && row === 1 && i === 1) || (step === 3 && row === 1 && (i === 3 || i === 5 || i === 7))) ink = "#5A3206";
        c.fillStyle = ink;
        c.fillRect(x0 + i * g, top + (step * STEP + row) * g, g + 0.05, g + 0.05);
      }
    }
  });
  halo(c, x, top, 12 + hot * 3, "#FFF2B0", 0.7);
  c.fillStyle = "#FFFFFF";
  c.fillRect(left - g / 2, top, g, g * 2);
}

/** burstRev 19's cannon: the signed one, drawn on the boxes the atoms strike (69 x 78 px): a foot, a ledge, four steps and a white nozzle. */
function signedCannon(c: Ctx, g: number, x: number, floor: number, hot: number, { boxes }: FusionBody): void {
  const left = Math.round(x / g) * g;
  const box = (x0: number, up0: number, x1: number, up1: number, ink: string) => {
    c.fillStyle = ink;
    c.fillRect(left + x0, floor - up1, x1 - x0, up1 - up0);
  };
  const tip = boxes[boxes.length - 1]![1];
  halo(c, x, floor - 10, 84, "#FFC83C", 0.2 + hot * 0.12);
  boxes.forEach(([half, high], i) => {
    const low = i ? boxes[i - 1]![1] : 13;
    if (half < 5) {
      box(-half, low, half, high, "#6E5630");
      box(-half + 1, low, half - 1, high - 1, "#FFFFCD");
      box(-half + 1, high - 7, half - 1, high - 1, "#FFFFFF");
      return;
    }
    const w = half * 2;
    for (const [from, to, ink] of [[0, 0.26, "#FFFFB0"], [0.26, 0.6, "#FFF44B"], [0.6, 0.84, "#FFC23C"], [0.84, 1, "#C98E28"]] as const) box(-half + Math.round(w * from), low, -half + Math.round(w * to), high, ink);
    box(-half, high - 2, half - 6, high, "#FFFFEC");
    if (i === 4) box(-3, high - 10, 3, high - 5, "#775C16");
    if (i === 2) for (const [x0, x1] of [[-half + 6, -half + 12], [-3, 3], [half - 12, half]] as const) box(x0, low, x1, low + 5, "#B5892B");
  });
  const half = boxes[0]![0];
  box(-half + 1, 11, half - 1, 13, "#877123");
  box(-half, 9, half, 11, "#FFD84E");
  box(-half, 0, half, 9, "#C19C3D");
  halo(c, x, floor - tip, 16 + hot * 4, "#FFF2B0", 0.75);
}

/** The finishes' cannon, half as wide again as it grows out of the one in play: six gold steps in a dark outline, four studs. */
const GRAND = [10, 18, 26, 34, 42, 50] as const;
function grandCannon(c: Ctx, g: number, x: number, floor: number, k: number, { boxes }: FusionBody): void {
  /** What it grows out of, in squares from its top step down: the signed cannon's steps, or the smaller one's. */
  const was = boxes.length > 1 ? [...boxes].reverse().map(([half, high], i, all) => ({ n: (half * 2) / g, rows: (high - (all[i + 1]?.[1] ?? 0)) / g })) : CANNON.map((n) => ({ n, rows: STEP }));
  const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
  const left = Math.round(x / g) * g;
  halo(c, x, floor - 30, 60 + 24 * k, "#FFC83C", 0.3);
  const steps = GRAND.map((n, i) => ({ n: mix(was[i]!.n, n), rows: mix(was[i]!.rows, i === 0 || i === 5 ? 7 : 6) }));
  for (const line of [true, false]) {
    let y = floor;
    for (let i = 5; i >= 0; i--) {
      const { n, rows } = steps[i]!;
      const x0 = left - (n / 2) * g;
      y -= rows * g;
      if (line) {
        c.fillStyle = "#241504";
        c.fillRect(x0 - g, y - g, (n + 2) * g, (rows + (i === 5 ? 1 : 2)) * g);
        continue;
      }
      c.fillStyle = wash(c, x0, 0, x0 + n * g, 0, [[0, "#F6DC86"], [0.3, "#F0C022"], [0.62, "#DC861C"], [1, "#6A3C0C"]]);
      c.fillRect(x0, y, n * g, rows * g);
      c.fillStyle = wash(c, x0, 0, x0 + n * g, 0, [[0, "#FFF6CC"], [0.6, "#FFE68C"], [0.61, "#DCB050"], [1, "#B88A3C"]]);
      c.fillRect(x0, y, n * g, g);
      c.fillStyle = "rgba(70,34,2,0.5)";
      c.fillRect(x0, y + (rows - 1) * g, n * g, g);
      if (i === 5) c.fillRect(x0, y + (rows - 2) * g, n * g, g);
      if (k > 0.8 && (i === 3 || i === 4))
        for (const side of [-1, 1]) {
          const sx = left + side * (i === 3 ? 11 : 19) * g - g;
          halo(c, sx + g, y + 3.5 * g, 9, "#4CF0E8", 0.8);
          c.fillStyle = "#A8FFF4";
          c.fillRect(sx, y + 2 * g, 2 * g, 2 * g);
        }
    }
  }
}

const HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
function hud(c: Ctx, g: number, s: BurstState, unit: number): void {
  const at = (n: number) => Math.round(n / g) * g;
  const y = at(12 * unit);
  const lives = Math.max(s.lives, s.fu!.lv.lives);
  const shown = livesOnCanvas(s.lives) ? lives : 0;
  for (let i = 0; i < shown; i++) {
    const slot = livesSlot(i, { unit, size: (7 * g) / unit, gap: 4 / unit });
    const x = at(slot.x - slot.size / 2);
    const on = i < s.lives;
    HEART.forEach((row, r) => {
      for (let k = 0; k < 7; k++) {
        if (row[k] !== "X") continue;
        c.fillStyle = !on ? "#2A2C52" : r < 2 && k === 1 ? "#FFD0E4" : r > 3 ? "#E03C80" : "#FF5C9E";
        c.fillRect(x + k * g, y + r * g, g + 0.05, g + 0.05);
      }
    });
  }
  const wave = Math.max(1, s.wave);
  for (let i = 0; i < FUSION_WAVES; i++) {
    const x = at(W - 72 + i * 14);
    const on = i < wave;
    if (on) halo(c, x + g * 1.5, y + g * 3, 9, "#3FF08A", 0.5);
    c.fillStyle = on ? "#48E88A" : "#23264A";
    c.fillRect(x + g, y + g, g * 2, g * 4);
    c.fillRect(x, y + g * 2, g * 4, g * 2);
    if (on) {
      c.fillStyle = "#C8FFDC";
      c.fillRect(x + g, y + g * 2, g, g);
    }
  }
}

/** A jagged pixel fireball: red, orange, yellow, white from the outside in. */
function fireball(c: Ctx, x: number, y: number, r: number, alpha: number, turn: number, hot = false): void {
  if (r <= 1 || alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  ([[1, "#FF4A36"], [hot ? 0.9 : 0.8, "#FF9A2E"], [hot ? 0.78 : 0.6, "#FFE65A"], [hot ? 0.52 : 0.36, "#FFFFFF"]] as const).forEach(([k, ink], layer) => {
    c.fillStyle = ink;
    c.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + turn + layer * 0.17;
      const d = r * k * (i % 2 ? 0.74 : 0.92 + ((i * 7) % 5) * 0.04);
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath();
    c.fill();
  });
  c.restore();
}

/** Four long points and a white middle: the strike of a beam, and the finishes' sparks. */
function star(c: Ctx, x: number, y: number, r: number, ink: string, alpha: number): void {
  if (alpha <= 0 || r <= 0) return;
  halo(c, x, y, r * 0.9, ink, 0.6 * alpha);
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.1 : r;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fill();
  c.restore();
}

/** The strike's own star: thick, uneven points round a white middle, as signed. */
const STRIKE = [1, 0.62, 0.86, 0.7, 0.94, 0.6, 0.8] as const;
function strikeStar(c: Ctx, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0) return;
  halo(c, x, y, r * 1.7, "#2ED8FF", 0.9 * alpha);
  c.save();
  c.globalAlpha *= alpha;
  for (const [grow, ink] of [[1.12, "#8CF6FF"], [0.86, "#FFFFFF"]] as const) {
    c.fillStyle = ink;
    c.beginPath();
    STRIKE.forEach((k, i) => {
      const a = -Math.PI / 2 + (i / STRIKE.length) * TAU;
      const b = a + Math.PI / STRIKE.length;
      c.lineTo(x + Math.cos(a) * r * k * grow, y + Math.sin(a) * r * k * grow);
      c.lineTo(x + Math.cos(b) * r * 0.36 * grow, y + Math.sin(b) * r * 0.36 * grow);
    });
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** What a frame remembers of the ones before it (on this canvas): the last beam, and what has just happened. */
interface Memo {
  tick: number;
  beamX: number;
  hits: number;
  lives: number;
  shield: number;
  strike: { tick: number; x: number; y: number; beam: boolean } | null;
  lost: { tick: number; x: number } | null;
  broke: { tick: number; x: number } | null;
}
const memos = new WeakMap<object, Memo>();
function remember(ctx: object, s: BurstState): Memo {
  let m = memos.get(ctx);
  if (!m || cutSince(m) || s.tick < m.tick) memos.set(ctx, (m = { tick: s.tick, beamX: s.x / FP, hits: s.hits, lives: s.lives, shield: s.shield, strike: null, lost: null, broke: null }));
  if (s.shots[0]) m.beamX = s.shots[0].x / FP;
  if (s.hits > m.hits) {
    const fused = s.fu!.fuseAt > m.tick;
    m.strike = fused && s.popTick <= m.tick ? null : { tick: s.popTick, x: s.popX / FP, y: s.popY / FP, beam: true };
  }
  if (s.lives < m.lives) m.lost = { tick: s.tick, x: s.x / FP };
  if (m.shield && !s.shield) m.broke = { tick: s.tick, x: s.x / FP };
  Object.assign(m, { tick: s.tick, hits: s.hits, lives: s.lives, shield: s.shield });
  return m;
}

/** The signed beam: a white core 10 px wide in a cyan edge of 16; burstRev 18's, 6 in 12. */
const BEAM_SIGNED = [[18, "rgba(30,170,210,0.16)"], [12, "rgba(40,200,230,0.3)"], [8, "#4CEBFF"], [5, "#FFFFFF"]] as const;
const BEAM_SLIM = [[13, "rgba(30,170,210,0.16)"], [9, "rgba(40,200,230,0.3)"], [6, "#4CEBFF"], [3, "#FFFFFF"]] as const;
function beam(c: Ctx, x: number, top: number, foot: number, alpha = 1, signed = false): void {
  c.save();
  c.globalAlpha *= alpha;
  for (const [half, ink] of signed ? BEAM_SIGNED : BEAM_SLIM) {
    c.fillStyle = ink;
    c.fillRect(x - half, top, half * 2, foot - top);
  }
  c.restore();
}

function dome(c: Ctx, x: number, floor: number, r: number, alpha: number): void {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  halo(c, x, floor - r * 0.4, r * 1.5, "#2ED8E8", 0.28);
  c.beginPath();
  c.arc(x, floor, r, Math.PI, TAU);
  c.fillStyle = "rgba(20,120,130,0.16)";
  c.fill();
  c.strokeStyle = "rgba(90,230,240,0.42)";
  c.lineWidth = 1.6;
  for (const k of [0.32, 0.7]) {
    c.beginPath();
    c.ellipse(x, floor, r * k, r, 0, Math.PI, TAU);
    c.stroke();
  }
  c.strokeStyle = "#6CF8FA";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, floor, r, Math.PI, TAU);
  c.stroke();
  c.restore();
}

/**
 * burstRev 19's aiming marks, as signed (docs/mockups/signature-2-dec-2026/burst): under the atom the cannon is under, three
 * bars, the one the beam would meet lit, with arrows for the way its halves would go; and a dot every 5 ticks along the next
 * second of each half's flight, from the game's own step. Easy shows every other atom's halves too, struck in the middle.
 */
const AIM = "#58FFAD";
const AIM_TICKS = 60;
const AIM_EVERY = 5;
const CHEVRON = { right: ["X..X..", ".X..X.", "..X..X", ".X..X.", "X..X.."], left: ["..X..X", ".X..X.", "X..X..", ".X..X.", "..X..X"], up: ["..XX..", ".X..X.", "X.XX.X", ".X..X.", "X....X"] } as const;
function splitDots(c: Ctx, g: number, s: BurstState, b: BurstBall, side: number, y: (v: number) => number, ink: string, light: number): void {
  for (const half of fusionSplitPaths(s, b, side, AIM_TICKS, AIM_EVERY)) {
    half.at.forEach(([px, py], i) => {
      c.fillStyle = inkAt(ink, light * (1 - (i / half.at.length) * 0.72));
      c.fillRect(Math.round(px / g - 1) * g, Math.round(y(py) / g - 1) * g, 2 * g, 2 * g);
    });
  }
}
function aimMarks(c: Ctx, g: number, s: BurstState, y: (v: number) => number, easy: boolean): void {
  const aim = fusionAim(s);
  if (easy) for (const b of s.balls) if (b !== aim?.ball) splitDots(c, g, s, b, 0, y, ATOMS[Math.min(3, b.size + 1)]!.light, 0.5);
  if (!aim || aim.ball.ring || aim.ball.size >= 3) return;
  const { ball, side } = aim;
  splitDots(c, g, s, ball, side, y, AIM, 0.95);
  const snap = (v: number) => Math.round(v / g) * g;
  const x = ball.x / FP;
  const r = fusionRadius(s, ball);
  const edge = (r * FUSION_TUNING.centrePct) / 100;
  const at = snap(y(ball.y / FP + r) + 7);
  for (const [n, x0, x1] of [[-1, -r, -edge], [0, -edge, edge], [1, edge, r]] as const) {
    const lit = n === side;
    if (lit) halo(c, x + (x0 + x1) / 2, at + 3, (x1 - x0) / 2 + 9, AIM, 0.55);
    c.fillStyle = lit ? AIM : "rgba(52,140,104,0.72)";
    const left = snap(x + x0) + (n < 0 ? 0 : g / 2);
    c.fillRect(left, at, snap(x + x1) - (n > 0 ? 0 : g / 2) - left, 3 * g);
    if (!lit) continue;
    const mark = CHEVRON[side < 0 ? "right" : side ? "left" : "up"];
    c.fillStyle = "#EFFFF8";
    mark.forEach((row, j) => [...row].forEach((q, i) => q === "X" && c.fillRect(snap(x + (x0 + x1) / 2) + (i - 3) * g, at + (5 + j) * g, g + 0.05, g + 0.05)));
  }
}

/* ------------------------------------------------------------------ the finishes (neon, over the pixels) */

const ease = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
/** 0 before `a`, 1 after `b` (ms). */
const from = (ms: number, a: number, b: number) => Math.max(0, Math.min(1, (ms - a) / (b - a)));

/**
 * A finish is drawn twice: `under` in the pixels, where a line leaves only the light that blooms, and every wide glow
 * is laid; then over them, where the lines and stars are smooth. So the big soft fills stay small, and cheap.
 */
interface Pen {
  c: Ctx;
  under: boolean;
}

/** A neon line: its colour, and a light middle. `path` lays the line. */
function neon({ c, under }: Pen, ink: string, alpha: number, w: number, path: () => void): void {
  if (alpha <= 0.01) return;
  const passes: [number, string, number][] = under ? [[w * 0.95, inkMix(ink, "#FFFFFF", 0.25), 1]] : arcadeReducedEffects() ? [[w * 1.6, ink, 0.9]] : [[w * 3.4, ink, 0.2], [w * 1.4, ink, 0.92], [w * 0.5, "#FFFFFF", 0.66]];
  c.lineJoin = "round";
  for (const [width, stroke, a] of passes) {
    c.globalAlpha = alpha * a;
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.beginPath();
    path();
    c.stroke();
  }
  c.globalAlpha = 1;
}
const neonOval = (pen: Pen, ink: string, alpha: number, w: number, x: number, y: number, rx: number, ry: number) =>
  neon(pen, ink, alpha, w, () => pen.c.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU));
/** A wide glow, in the pixels only. */
const glow = (pen: Pen, x: number, y: number, r: number, ink: string, alpha: number) => {
  if (pen.under && alpha > 0.01) halo(pen.c, x, y, r, ink, alpha);
};
/** Four long points and a white middle; its own light is in the pixels. */
function spark(pen: Pen, x: number, y: number, r: number, ink: string, alpha: number): void {
  if (alpha <= 0.01) return;
  const { c, under } = pen;
  if (under) return halo(c, x, y, r * 0.8, ink, 0.75 * alpha);
  c.globalAlpha = alpha;
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.1 : r;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
}
/** Thin wedges of light thrown out of a middle. */
function wedges({ c, under }: Pen, x: number, y: number, count: number, near: number, wide: number, alpha: number, reach: (i: number) => number, ink: (i: number) => string): void {
  if (under || alpha <= 0.01) return;
  c.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + 0.06;
    const len = reach(i);
    c.fillStyle = ink(i);
    c.beginPath();
    c.moveTo(x + Math.cos(a - wide) * near, y + Math.sin(a - wide) * near);
    c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    c.lineTo(x + Math.cos(a + wide) * near, y + Math.sin(a + wide) * near);
    c.fill();
  }
  c.globalAlpha = 1;
}
const burnt = (pen: Pen, x: number, y: number, r: number, alpha: number, turn: number) => {
  if (!pen.under) fireball(pen.c, x, y, r, alpha, turn, true);
};

interface Scene {
  h: number;
  floor: number;
  /** The cannon's middle and its muzzle. */
  x: number;
  top: number;
  /** Where the last atom went, or the one left. */
  ax: number;
  ay: number;
}

function winNeon(pen: Pen, e: SignedEnd, v: Scene): void {
  const { c } = pen;
  const t = e.ms;
  const { h, x, top, ax, ay } = v;
  const cx = W / 2;
  const cy = coreY(h);
  const [inner, mid, outer] = rings(h) as [{ rx: number; ry: number }, { rx: number; ry: number }, { rx: number; ry: number }];
  const crown = cy - outer.ry + 9;
  // The line of light from the cannon to the crown of the rings: straight up where the cannon stands in the middle.
  const axis = (k: number) => x + (cx - x) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
  const yAt = (k: number) => top + (crown - top) * k;
  // The rings, the spokes and the muzzle stay lit; the column, the strands and the shells settle.
  const settle = 1 - from(t, 2720, 3000);

  // The chamber's own rings light and stay lit.
  const lit = from(t, 180, 620);
  neonOval(pen, "#48DDF0", lit, 2.4, cx, cy, outer.rx + 1, outer.ry);
  neonOval(pen, "#A89A3A", lit * 0.62, 1.9, cx, cy, mid.rx, mid.ry);
  neonOval(pen, "#2E9AA2", lit * 0.6, 1.8, cx, cy, inner.rx, inner.ry);

  // The gold column.
  const column = from(t, 420, 900) * settle;
  if (column > 0 && !pen.under) {
    c.globalAlpha = column;
    for (const [w0, w1, a] of [[8, 26, 0.3], [4, 17, 0.34]] as const) {
      c.fillStyle = wash(c, 0, top, 0, 0, [[0, "#FFFFFF"], [0.07, inkAt("#FFFA9A", 0.95)], [0.18, inkAt("#FFEB50", a + 0.45)], [0.45, inkAt("#D8D84E", a + 0.12)], [1, inkAt("#A8B04A", a * 0.8)]]);
      c.beginPath();
      for (let i = 0; i <= 12; i++) c.lineTo(axis(i / 12) - (w0 + ((w1 - w0) * i) / 12), yAt(i / 12));
      c.lineTo(cx - w1, 0);
      c.lineTo(cx + w1, 0);
      for (let i = 12; i >= 0; i--) c.lineTo(axis(i / 12) + (w0 + ((w1 - w0) * i) / 12), yAt(i / 12));
      c.closePath();
      c.fill();
    }
    c.globalAlpha = 1;
  }

  // Shells of light run outward from the core at one speed, evenly apart: green, then gold; 400 ms
  // apart, so no spot lights more than three times a second (the photosensitive limit; Joe, 25 Dec 2026).
  for (let i = 0; i < 14; i += 4) {
    const age = from(t, 430 + i * 100, 430 + i * 100 + 1220);
    if (age <= 0 || age >= 1) continue;
    const r = 0.1 + age * 1.3;
    neonOval(pen, i < 7 ? "#32EBAE" : "#F4D24C", Math.min(1, age * 7) * (1 - 0.85 * from(age, 0.66, 1)) * settle, 2.4, cx, cy, outer.rx * r, outer.ry * r);
  }

  // Two strands wind round the column.
  const strands = from(t, 300, 800) * settle;
  if (strands > 0) {
    const turn = t / 420;
    for (const [side, ink] of [[1, "#38EFA8"], [-1, "#FFD65A"]] as const) {
      neon(pen, ink, strands, 2.3, () => {
        for (let i = 0; i <= 90; i++) {
          const k = i / 90;
          const wide = Math.sin(k * Math.PI) ** 0.8 * 178 * Math.min(1, 0.6 + strands);
          const px = axis(k) + side * wide * Math.sin(k * Math.PI * 2.9 + turn) * 0.98;
          if (i) c.lineTo(px, yAt(k));
          else c.moveTo(px, yAt(k));
        }
      });
    }
  }

  // The last atom's own burst, where it broke, and the chamber's core answering it: fire in a crown of spokes.
  const blow = ease(from(t, 160, 620));
  const fade = 1 - from(t, 900, 1300);
  if (blow > 0 && fade > 0 && Math.hypot(ax - cx, ay - cy) > 60) {
    glow(pen, ax, ay, 74 * blow, GREEN, 0.7 * fade);
    wedges(pen, ax, ay, 22, 12, 0.05, fade, (i) => (38 + ((i * 37) % 34)) * blow, (i) => (i % 3 ? "rgba(70,245,190,0.5)" : "rgba(170,255,225,0.7)"));
    burnt(pen, ax, ay, 30 * blow, fade, 0.2);
  }
  const core = ease(from(t, 420, 1100)) * (1 - from(t, 1450, 1850));
  if (core > 0) {
    glow(pen, cx, cy, 130, "#2BE0A0", 0.85 * core);
    glow(pen, cx, cy, 70, "#FFE860", core);
    wedges(pen, cx, cy, 40, 40, 0.036, core, (i) => 44 + (52 + ((i * 31) % 66)) * core, (i) => (i % 3 ? "rgba(54,226,176,0.66)" : "rgba(170,255,214,0.8)"));
    burnt(pen, cx, cy, 50 * Math.min(1, core * 1.3), Math.min(1, core * 1.6), 0.2);
    if (!pen.under) {
      halo(c, cx, cy, 50, "#FFEE5A", 0.95 * core);
      halo(c, cx, cy, 34, "#FFFFFF", core);
    }
  }
  const spokes = from(t, 1500, 1900);
  if (spokes > 0) {
    glow(pen, cx, cy, 26, "#D8D040", 0.7 * spokes);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const len = i % 3 === 0 ? 24 : 15 + ((i * 5) % 6);
      neon(pen, "#F0E458", spokes, 2, () => {
        c.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
        c.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      });
    }
  }

  // Sparks ride out on the shells.
  for (let i = 0; i < 18; i++) {
    const age = from(t, 760 + (i % 6) * 150, 2350 + (i % 5) * 150);
    if (age <= 0 || age >= 1) continue;
    const a = i * 2.4 + 0.5;
    const d = 50 + 185 * age;
    spark(pen, cx + Math.cos(a) * d * 0.92, cy + Math.sin(a) * d * 1.3, 25 * (0.7 + ((i * 3) % 4) * 0.12), i % 3 ? "#8CFFF0" : GOLD, Math.min(1, age * 6) * (1 - from(age, 0.7, 1)));
  }
  const muzzle = from(t, 120, 500);
  glow(pen, x, top, 78, "#F0B428", 0.75 * muzzle * (0.6 + 0.4 * settle));
  if (!pen.under) halo(c, x, top, 20, "#FFF7B0", muzzle * (0.55 + 0.45 * settle));
}

/** The cracks: a bearing (from straight up), a length and a colour each. */
const CRACKS: readonly (readonly [number, number, string])[] = [
  [-1.02, 460, ORANGE], [-0.86, 470, PINK], [-0.68, 460, ORANGE], [-0.5, 470, ORANGE], [-0.2, 500, PINK], [-0.02, 505, ORANGE],
  [0.24, 435, PINK], [0.42, 590, ORANGE], [0.6, 480, PINK], [0.86, 460, ORANGE], [1.08, 480, PINK],
];
function crackPoints(i: number, x: number, y: number, short: number): [number, number][] {
  const [a, len] = CRACKS[i]!;
  const out: [number, number][] = [[x, y]];
  // From a cannon near a wall they lean back over the chamber.
  const lean = (W / 2 - x) * 0.8;
  for (let k = 1; k <= 7; k++) {
    const d = (len * short * k) / 7;
    const bend = Math.sin(i * 5.1 + k * 2.3) * (k > 1 ? 0.06 : 0.02);
    out.push([x + Math.sin(a * (0.72 + k * 0.04) + bend) * d + lean * (k / 7) ** 1.5, y - Math.cos(a * (0.72 + k * 0.04) + bend) * d]);
  }
  return out;
}

function impactNeon(pen: Pen, e: SignedEnd, v: Scene): void {
  const { c, under } = pen;
  const t = e.ms;
  const { h, x, top } = v;
  const cx = W / 2;
  const cy = coreY(h);
  const y = top + 2;
  // The chamber's rings run furnace orange, then go out.
  const ring = 0.95 * from(t, 260, 900) * (1 - 0.35 * from(t, 2100, 2700)) * (1 - from(t, 2700, 3000));
  rings(h).slice(0, 4).forEach((r) => neonOval(pen, "#F08A3A", ring, 2.3, cx, cy, r.rx, r.ry));

  // The blast: fire, a crown of rays, and one ring that opens from it. It burns out over the cannon, which stays white hot.
  const blow = ease(from(t, 160, 900));
  const fire = 1 - from(t, 1000, 1550);
  const rays = 1 - from(t, 1350, 1850);
  if (blow > 0) {
    glow(pen, x, y, 40 + 95 * blow * (0.6 + 0.4 * rays), "#FF5A34", 0.55 + 0.4 * rays);
    glow(pen, x, y, 30 + 40 * blow, "#FFB23C", 0.6 + 0.3 * rays);
    wedges(pen, x, y, 44, 14, 0.045, 0.25 * blow + 0.75 * rays, (i) => (52 + ((i * 41) % 100)) * blow * (0.42 + 0.58 * rays), (i) => (i % 2 ? "rgba(255,150,70,0.5)" : "rgba(255,216,140,0.72)"));
    burnt(pen, x, y, 62 * blow, fire, 0.1);
    if (!under) {
      halo(c, x, y - 1, 48, "#FFD860", 0.9 * Math.max(fire, 0.3) * blow);
      halo(c, x, y - 1, 34, "#FFE9B0", 0.85);
      halo(c, x, y - 1, 20, "#FFFFFF", 1);
      // What is left of the fire: short white-hot rays on the muzzle.
      c.strokeStyle = "#FFF0DC";
      c.lineWidth = 1.3;
      c.globalAlpha = 0.85 * blow;
      c.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU + 0.1;
        const len = i % 5 === 0 ? 50 : 18 + ((i * 7) % 5) * 5;
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      }
      c.stroke();
      c.globalAlpha = 1;
    }
  }
  const wave = from(t, 260, 1900);
  if (wave > 0 && wave < 1) neon(pen, "#FF9A48", 0.95 * (1 - wave) ** 0.7, 2.2, () => c.arc(x, y, 34 + 122 * ease(wave * 1.1), 0, TAU));

  // Lightning along the deck, either side.
  const deck = from(t, 160, 380);
  for (const side of [-1, 1]) {
    for (const [far, up] of [[1, 0], [0.86, 1]] as const) {
      neon(pen, "#FFA860", deck, 2, () => {
        const pts = up
          ? [[6, 4], [64, 14], [48, 24], [94, 34], [84, 46], [150 * far, 20]]
          : [[4, 14], [44, 28], [70, 26], [58, 6], [128, -20], [118, 0], [190, 26]];
        pts.forEach(([dx, dy], i) => (i ? c.lineTo(x + side * dx!, y + 10 + dy!) : c.moveTo(x + side * dx!, y + 10 + dy!)));
      });
    }
  }

  // Cracks climb from the cannon at one speed, a spark at the head of each until it stops.
  const short = Math.min(1, h / 792);
  CRACKS.forEach(([, , ink], i) => {
    const stop = 1950 + ((i * 7) % 5) * 105;
    const k = from(t, 560 + ((i * 3) % 5) * 70, stop);
    if (k <= 0) return;
    const pts = crackPoints(i, x, y, short);
    const at = (1 - (1 - k) ** 1.25) * (pts.length - 1);
    const whole = Math.min(pts.length - 1, Math.floor(at));
    const [p, q] = [pts[whole]!, pts[Math.min(pts.length - 1, whole + 1)]!];
    const head: [number, number] = [p[0] + (q[0] - p[0]) * (at - whole), p[1] + (q[1] - p[1]) * (at - whole)];
    neon(pen, ink === PINK ? "#F2506E" : "#EE8A3C", 0.95, 2.1, () => {
      c.moveTo(pts[0]![0], pts[0]![1]);
      for (let n = 1; n <= whole; n++) c.lineTo(pts[n]![0], pts[n]![1]);
      c.lineTo(head[0], head[1]);
    });
    spark(pen, head[0], head[1], 25, ink === PINK ? "#FF7AA8" : "#FFB45A", from(k, 0, 0.12) * (1 - from(t, stop, stop + 180)));
  });
}

function clockNeon(pen: Pen, e: SignedEnd, v: Scene, left: boolean): void {
  const { c, under } = pen;
  const t = e.ms;
  const { h, x, top, ax, ay } = v;
  const scale = Math.min(1, h / 792);
  // The rings close in on the atom that is left, one behind another, and go out as they reach it (every
  // other one: no spot lights more than three times a second).
  const near = from(t, 200, 620);
  for (let i = 0; i < 7 && near > 0; i += 2) {
    const free = 54 + 30 * i + 0.152 * (1300 - t);
    const r = Math.min(190 + i * 4, free);
    const alpha = near * from(r, 9, 22) * (free > 196 ? (i > 5 ? 0.25 : 0.6) : 1);
    if (alpha <= 0) continue;
    neonOval(pen, i % 4 ? "#4AE4F2" : "#A98CF0", alpha, 2.2, ax + (W / 2 - ax) * Math.min(1, r / 200), ay, r, r * (1.05 + 0.5 * Math.min(1, r / 140)) * scale);
  }
  // The last beam loses its reach and sinks into the cannon. Its hoops open round it, run down it, and end on the muzzle.
  const reach = Math.min(top - 24, ay + 16);
  const head = reach + (top - reach) * from(t, 1130, 2200) ** 1.1;
  const on = 1 - from(t, 2150, 2350);
  if (on > 0 && !under) {
    c.globalAlpha = on;
    c.fillStyle = wash(c, 0, head, 0, top, [[0, "#4FF0FF"], [0.12, "#C8FFFF"], [0.4, "#FFFFFF"], [1, "#FFFFFF"]]);
    c.beginPath();
    c.moveTo(x - 3.4, head);
    c.lineTo(x + 3.4, head);
    c.lineTo(x + 2.2, top + 4);
    c.lineTo(x - 2.2, top + 4);
    c.fill();
    c.globalAlpha = 1;
  } else if (on > 0) {
    c.fillStyle = "rgba(60,220,240,0.5)";
    c.fillRect(x - 4, head, 8, top - head);
  }
  const grow = ease(from(t, 320, 1150));
  const wide = 34 + 82 * grow;
  const last = 1 - from(t, 2750, 3000);
  // Every other hoop, for the same limit: they cross the closing rings.
  for (let i = 1; i < 10; i += 2) {
    const u = Math.max(0, Math.min(1, i * 0.125 - 0.12 + 0.000235 * (t - 500)));
    const y = Math.max(reach + (top - 1 - reach) * u * u * (3 - 2 * u), head);
    // One that has reached the muzzle, or been caught by the sinking beam, joins the one already there.
    const joined = i > 0 && (u >= 1 || (head > reach + 1 && y <= head));
    const born = from(t, 300 + i * 45, 640 + i * 45);
    if (born <= 0 || (joined && i !== 9)) continue;
    neonOval(pen, "#46E8F0", born * 0.92 * last, 2.1, x, y, wide, 11.5);
  }
  if (t > 1130) neonOval(pen, "#46E8F0", last * from(t, 1130, 1300), 2.1, x, Math.min(top - 1, head), wide * (1 - 0.32 * from(t, 2200, 3000)), 11.5);
  const seat = from(t, 700, 1000) * last;
  neonOval(pen, "#46E8F0", seat, 2.8, x, top - 1, wide * (1 - 0.3 * from(t, 2300, 3000)), 13);
  // The muzzle: a white flare, and ripples that stay.
  const flare = from(t, 260, 620) * (1 - from(t, 2650, 3000));
  if (flare > 0) {
    glow(pen, x, top, 74, "#38D8E8", 0.85 * flare);
    if (!under) {
      c.globalAlpha = flare;
      c.fillStyle = "#FFFFFF";
      for (const [rx, ry] of [[116 * grow, 4], [4.4, 100 * grow]] as const) {
        c.beginPath();
        c.moveTo(x - rx, top);
        c.lineTo(x, top - ry);
        c.lineTo(x + rx, top);
        c.lineTo(x, top + ry);
        c.fill();
      }
      c.globalAlpha = 1;
      halo(c, x, top, 26, "#FFFFFF", flare);
    }
  }
  const ripples = from(t, 240, 700);
  for (let i = 1; i <= 4; i++) neon(pen, "#36B8C2", ripples * 0.8, 1.7, () => c.arc(x, top + 2, 17 * i * (0.6 + 0.4 * ease(ripples)), Math.PI, TAU));
  if (left) {
    glow(pen, ax, ay, 52, "#38E88A", 0.75 * from(t, 200, 900));
    // The clock's hands, stopped.
    neon(pen, "#C8C24A", from(t, 160, 420) * 0.9, 2, () => {
      const hx = Math.abs(ax - x) > 30 ? x : x - 14;
      c.moveTo(hx, ay - 20);
      c.lineTo(hx, ay + 6);
      c.lineTo(hx + 26, ay + 6);
    });
  }
}

/* ------------------------------------------------------------------ the frame */

export function drawBurstChamber(ctx: Ctx, s: BurstState, size: { width: number; height: number }): void {
  const u = size.width / W;
  const h = size.height / u;
  const floor = Math.round(chamberFloor(h));
  const end = signedEnd(ctx, "burst", s.ended !== 0, s.tick, () => burstOutcome(s), BURST_FINISH_MS);
  const m = remember(ctx, s);
  const still = reducedMotion();
  const ceil = burstCeilingOf(s);
  const y = verticalCamera(ceil, 550, 42, floor - 100, s.balls.map((b) => {
    const r = fusionRadius(s, b);
    return [b.y / FP - r, b.y / FP + r];
  }));
  const x = s.x / FP;
  // Nothing strikes the cannon once the run is over: under the finish's flash it grows to the signed finish's size.
  const grown = end ? 1 + 1.2 * ease(from(end.ms, 140, 460)) : 1;
  const body = fusionBody(s);
  /** burstRev 19: the signed sizes. */
  const signed = body.dome > 0;
  const domeR = body.dome || 42;
  const top = floor - (signed ? body.boxes[body.boxes.length - 1]![1] : BURST_PLAYER_H * grown);
  const turn = still ? 0.6 : s.tick / 17;

  // The atom the clock's finish is about: the nearest to the middle of the chamber.
  const kept = end && !end.won && end.cause === "clock" ? [...s.balls].sort((a, b) => Math.abs(a.x / FP - W / 2) - Math.abs(b.x / FP - W / 2))[0] ?? null : null;
  const mid = (b: BurstBall) => {
    const r = burstRadius(s, b.size);
    return (y(b.y / FP - r) + y(b.y / FP + r)) / 2;
  };
  const wasFused = s.fu!.fuseAt >= s.popTick;
  const view: Scene = {
    h, floor, x, top,
    ax: kept ? kept.x / FP : end?.won ? (wasFused ? s.fu!.fuseX : s.popX) / FP : W / 2,
    ay: kept ? mid(kept) : end?.won ? y((wasFused ? s.fu!.fuseY : s.popY) / FP) : coreY(h),
  };

  const finishNeon = (pen: Pen, e: SignedEnd) => {
    if (e.won) winNeon(pen, e, view);
    else if (e.cause === "impact") impactNeon(pen, e, view);
    else clockNeon(pen, e, view, kept !== null);
    pen.c.globalAlpha = 1;
  };

  noteHud({ label: "Wave", value: `${s.wave} of ${FUSION_WAVES}`, main: true });
  ctx.save();
  ctx.scale(u, u);
  pixelStage(ctx, "burst", W, h, 0.36 + (end ? 0.3 * from(end.ms, 100, 600) : 0), (pass) => {
    const { c, grid } = pass;
    chamber(pass, h, floor);
    // The deck throws the cannon's light back.
    halo(c, x, floor + 8, 60, "#D8C050", 0.3);

    // The beam, and where it struck.
    for (const shot of s.shots) beam(c, shot.x / FP, y(shot.top / FP), shot.short ? y(shot.top / FP + BURST_SHORT_LEN) : floor, 1, signed);
    if (s.miss && s.tick - s.miss.tick < 16 && !end) {
      const k = (s.tick - s.miss.tick) / 16;
      const my = y(s.miss.y / FP);
      beam(c, s.miss.x / FP, my, floor, (1 - k) * 0.4, signed);
      c.fillStyle = inkAt("#9AB8C0", 0.7 * (1 - k));
      for (let i = 0; i < 6; i++) c.fillRect(s.miss.x / FP + (i - 2.5) * (5 + 7 * k) - 2, my + 4 + ((i * 5) % 9) + k * 14, 3, 3);
    }

    const goes = end ? 1 - from(end.ms, 0, 420) : 1;
    for (const b of s.balls) {
      const mine = b === kept;
      if (goes <= 0 && !mine) continue;
      const r = burstRadius(s, b.size);
      const bt = y(b.y / FP - r);
      const bb = y(b.y / FP + r);
      const squash = (bb - bt) / (2 * r);
      c.globalAlpha = mine ? 1 : goes;
      atom(c, b.x / FP, (bt + bb) / 2, r, squash, b.size, turn + (b.id ?? 0), mine ? 1.2 : 1);
      if (!end) atomMarks(c, s, b, b.x / FP, (bt + bb) / 2, r, squash);
      c.globalAlpha = 1;
    }

    if (signed && !end) aimMarks(c, grid.g, s, y, s.fu!.lv.ghosts === 1);

    const hitAge = m.strike ? (s.tick - m.strike.tick) / 20 : 1;
    if (m.strike && hitAge < 1 && !(end && end.ms > 500)) {
      const sy = y(m.strike.y);
      const k = still ? 0.4 : hitAge;
      if (hitAge < 0.45) beam(c, m.beamX, sy, floor, 1 - (hitAge / 0.45) ** 2, signed);
      halo(c, m.beamX, sy, 58 + 23 * k, "#28C8E8", 0.94 * (1 - hitAge));
      c.strokeStyle = inkAt("#7CF4FF", 1 - hitAge ** 2);
      c.lineWidth = 3.1 - 1.7 * k;
      const radius = 16 + 26 * ease(k * 1.4);
      oval(c, m.beamX, sy, radius, radius);
      strikeStar(c, m.beamX, sy, 27 * (1 - hitAge * 0.5), 1 - hitAge ** 2);
    }
    // Two atoms fused: both light, and a ring opens.
    const fuse = (s.tick - s.fu!.fuseAt) / 30;
    if (fuse < 1 && !(end && end.ms > 500)) {
      const [fx, fy] = [s.fu!.fuseX / FP, y(s.fu!.fuseY / FP)];
      const k = still ? 0.4 : fuse;
      halo(c, fx, fy, 49 + 51 * k, GOLD, 0.92 * (1 - fuse));
      for (const [grow, ink] of [[1, "#FFF2B0"], [0.6, "#6CF8FA"]] as const) {
        c.strokeStyle = inkAt(ink, 1 - fuse);
        c.lineWidth = 3;
        oval(c, fx, fy, 8 + 64 * ease(k) * grow, 8 + 64 * ease(k) * grow);
      }
      fireball(c, fx, fy, 22 * (1 - k * 0.6), 1 - fuse, 0.4);
    }

    // The shield: its dome is what an atom meets (before burstRev 19 it stood just clear of the box the atoms strike).
    if (s.shield && !end) dome(c, x, floor, domeR, 0.85 + (still ? 0 : 0.15 * Math.sin(s.tick / 14)));
    if (end) finishNeon({ c, under: true }, end);
    if (!end && s.tick < 150 && !s.shots.length) {
      c.save();
      c.globalAlpha = Math.min(1, (150 - s.tick) / 30);
      c.strokeStyle = "#93F9E1";
      c.lineWidth = 3;
      c.beginPath();
      for (const side of [-1, 1]) {
        if (x + side * 60 < 0 || x + side * 60 > W) continue;
        for (const d of signed ? [46, 56] : [42, 52]) {
          c.moveTo(x + side * d, floor - 22);
          c.lineTo(x + side * (d + 7), floor - 15);
          c.lineTo(x + side * d, floor - 8);
        }
      }
      c.stroke();
      c.restore();
    }
    // The cannon: it blinks while a lost life protects it.
    const hot = s.shots.length || (end && end.won) ? 1 : 0;
    const blink = s.invuln > 0 && !(signed && s.shield) && !end && !still && Math.floor(s.tick / 5) % 2 === 1;
    c.globalAlpha = blink ? 0.42 : 1;
    if (grown > 1) grandCannon(c, grid.g, x, floor, (grown - 1) / 1.2, body);
    else if (signed) signedCannon(c, grid.g, x, floor, hot, body);
    else cannon(c, grid.g, x, floor, hot);
    c.globalAlpha = 1;
    const broke = m.broke ? (s.tick - m.broke.tick) / 26 : 1;
    if (m.broke && broke < 1 && !end) dome(c, m.broke.x, floor, domeR + (still ? 0 : 34 * ease(broke)), 1 - broke);
    // A life lost: the blast at the cannon, and gold pieces thrown from it.
    const lost = m.lost ? (s.tick - m.lost.tick) / 38 : 1;
    if (m.lost && lost < 1 && !end) {
      const k = still ? 0.4 : lost;
      halo(c, m.lost.x, floor - 18, 78, "#FFAC4A", 0.88 * (1 - lost));
      fireball(c, m.lost.x, floor - 18, 34 * ease(k * 3), 1 - lost, k);
      c.strokeStyle = inkAt("#FFE08A", 0.8 * (1 - lost));
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(m.lost.x, floor, 30 + 66 * ease(k), Math.PI, TAU);
      c.stroke();
      c.fillStyle = "#FFC83C";
      c.globalAlpha = 1 - lost;
      for (let i = 0; i < 8; i++) {
        const a = Math.PI + ((i + 0.5) / 8) * Math.PI;
        const d = 20 + 58 * ease(k);
        c.fillRect(m.lost.x + Math.cos(a) * d - 3, floor - 10 + Math.sin(a) * d - 3, 6, 5);
      }
      c.globalAlpha = 1;
    }
    floorLine(c, floor);
    hud(c, grid.g, s, 1 / u);
  });

  if (end) finishNeon({ c: ctx, under: false }, end);
  ctx.restore();
  if (end) {
    ctx.save();
    boxDim(ctx, end, size.width, size.height);
    bankedSign(ctx, end, size.width, size.height);
    ctx.restore();
  }
}

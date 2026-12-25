/**
 * Fission's signed December 2026 look for burstRev 18 (docs/design/signed-dec-2026/burst): a dark green reactor of faint
 * rings, glass-like atoms, a gold stepped cannon and a cyan beam on a 2 px pixel grid; the finishes' neon over it.
 *
 * Display only: everything is read from the state. Atoms and the cannon are drawn at the size the sim collides with, and
 * the camera is burstRev 17's (a view taller than the chamber opens its empty air, never an atom or the last 100 px).
 */
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { noteHud } from "./hudPlacement";
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { BURST_PLAYER_H, BURST_SHORT_LEN, burstCeilingOf, burstRadius, type BurstBall, type BurstState } from "./burst";
import { FUSION_WAVES } from "./burstFusion";
import { BOUNCE_HEAVY, BOUNCE_LIGHT, FUSION_TUNING } from "./burstFusionTuning";
import { reducedMotion } from "./art.renderer";
import { ditherWash, halo, inkAt, pixelStage, wash, type PixelPass } from "./pixelStage.renderer";
import { verticalCamera } from "./retroOrbit.renderer";
import { fusionRadius } from "./burstFusion";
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
    c.fillStyle = wash(c, 0, 0, 0, h, [[0, "#021310"], [0.4, "#031D1B"], [0.78, "#021312"], [1, "#010C0C"]]);
    c.fillRect(0, 0, W, h);
    if (typeof c.createRadialGradient === "function") {
      c.save();
      c.translate(W / 2, coreY(h));
      c.scale(1, 1.5);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 250);
      g.addColorStop(0, "rgba(12,84,66,0.56)");
      g.addColorStop(0.45, "rgba(6,60,62,0.34)");
      g.addColorStop(1, "rgba(4,20,18,0)");
      c.fillStyle = g;
      c.fillRect(-W, -h, W * 2, h * 2);
      c.restore();
    }
    // Corners fall away into the dark.
    for (const [x0, x1] of [[0, 70], [W, W - 70]] as const) {
      c.fillStyle = wash(c, x0, 0, x1, 0, [[0, "rgba(1,8,8,0.34)"], [1, "rgba(1,8,8,0)"]]);
      c.fillRect(Math.min(x0, x1), 0, 70, h);
    }
    c.lineWidth = 2;
    rings(h).forEach((r, i) => {
      c.strokeStyle = `rgba(70,190,160,${(0.19 - i * 0.022).toFixed(3)})`;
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
    c.strokeStyle = "rgba(52,170,130,0.36)";
    c.beginPath();
    for (let i = -7; i <= 7; i++) {
      c.moveTo(W / 2 + i * 47, floor);
      c.lineTo(W / 2 + i * 64, h);
    }
    c.stroke();
  });
}
function floorLine(c: Ctx, floor: number): void {
  c.fillStyle = "rgba(60,220,210,0.34)";
  c.fillRect(0, floor - 4, W, 10);
  c.fillStyle = CYAN;
  c.fillRect(0, floor - 1, W, 4);
  c.fillStyle = "#B8FFFA";
  c.fillRect(0, floor, W, 2);
}

/** One atom at its own radius: `squash` is the camera's, 1 where it is round. */
function atom(c: Ctx, x: number, y: number, r: number, squash: number, size: number, turn: number, light = 1): void {
  const ink = ATOMS[size]!;
  halo(c, x, y, r * 2.1, ink.light, 0.55 * light);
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
function fireball(c: Ctx, x: number, y: number, r: number, alpha: number, turn: number): void {
  if (r <= 1 || alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  ([[1, "#FF4A36"], [0.8, "#FF9A2E"], [0.6, "#FFE65A"], [0.36, "#FFFFFF"]] as const).forEach(([k, ink], layer) => {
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
  if (!m || s.tick < m.tick) memos.set(ctx, (m = { tick: s.tick, beamX: s.x / FP, hits: s.hits, lives: s.lives, shield: s.shield, strike: null, lost: null, broke: null }));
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

function beam(c: Ctx, x: number, top: number, foot: number, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = "rgba(40,190,220,0.22)";
  c.fillRect(x - 11, top, 22, foot - top);
  c.fillStyle = "rgba(60,220,240,0.42)";
  c.fillRect(x - 7, top, 14, foot - top);
  c.fillStyle = "#5CF0FF";
  c.fillRect(x - 5, top, 10, foot - top);
  c.fillStyle = "#FFFFFF";
  c.fillRect(x - 3, top, 6, foot - top);
  c.restore();
}

function dome(c: Ctx, x: number, floor: number, r: number, alpha: number): void {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  halo(c, x, floor - r * 0.4, r * 1.5, "#2ED8E8", 0.28);
  c.beginPath();
  c.arc(x, floor, r, Math.PI, TAU);
  c.fillStyle = "rgba(50,220,230,0.10)";
  c.fill();
  c.strokeStyle = "rgba(90,230,240,0.34)";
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

/* ------------------------------------------------------------------ the finishes (neon, over the pixels) */

const ease = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
/** 0 before `a`, 1 after `b` (ms). */
const from = (ms: number, a: number, b: number) => Math.max(0, Math.min(1, (ms - a) / (b - a)));

/** A neon line: a wide soft pass, a coloured one and a light middle. `path` lays the line. */
function neon(c: Ctx, ink: string, alpha: number, w: number, path: () => void): void {
  if (alpha <= 0.01) return;
  const passes: [number, string, number][] = arcadeReducedEffects()
    ? [[w * 1.6, ink, 0.9]]
    : [[w * 4.4, ink, 0.13], [w * 2.6, ink, 0.26], [w * 1.5, ink, 0.9], [w * 0.6, "#F4FFF8", 0.62]];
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
const neonOval = (c: Ctx, ink: string, alpha: number, w: number, x: number, y: number, rx: number, ry: number) =>
  neon(c, ink, alpha, w, () => c.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU));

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

function winNeon(c: Ctx, e: SignedEnd, v: Scene): void {
  const t = e.ms;
  const { h, x, top, ax, ay } = v;
  const cx = W / 2;
  const cy = coreY(h);
  const [inner, mid, outer] = rings(h) as [{ rx: number; ry: number }, { rx: number; ry: number }, { rx: number; ry: number }];
  const crown = cy - outer.ry + 9;
  // The line of light from the cannon to the crown of the rings: straight up where the cannon stands in the middle.
  const axis = (k: number) => x + (cx - x) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
  const yAt = (k: number) => top + (crown - top) * k;

  // The chamber's own rings light and stay lit.
  const lit = from(t, 180, 620);
  neonOval(c, "#4FE0F0", lit, 2.1, cx, cy, outer.rx + 1, outer.ry);
  neonOval(c, GOLD, lit * 0.34, 1.6, cx, cy, mid.rx, mid.ry);
  neonOval(c, "#4FE0F0", lit * 0.4, 1.5, cx, cy, inner.rx, inner.ry);

  // The gold column.
  const column = from(t, 420, 800) * (1 - from(t, 2100, 2900));
  if (column > 0) {
    c.globalAlpha = column;
    for (const [w0, w1, a] of [[7, 25, 0.3], [4, 18, 0.32]] as const) {
      c.fillStyle = wash(c, 0, top, 0, 0, [[0, inkAt("#FFF27A", 0.95)], [0.3, inkAt("#F0E060", a + 0.28)], [1, inkAt("#C8C860", a * 0.5)]]);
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

  // Shells of light run outward from the core: green, then gold; 384 ms apart, so no spot lights more than three times a
  // second (the photosensitive limit; Joe, 25 Dec 2026).
  for (let i = 0; i < 13; i += 4) {
    const age = from(t, 440 + i * 96, 440 + i * 96 + 1330);
    if (age <= 0 || age >= 1) continue;
    const r = ease(age * 0.8) * 1.34;
    const alpha = Math.min(1, age * 7) * (1 - from(age, 0.62, 1));
    neonOval(c, i < 6 ? GREEN : GOLD, alpha * 0.95, 2, cx, cy, outer.rx * r, outer.ry * r);
  }

  // Two strands wind round the column.
  const strands = from(t, 300, 760) * (1 - from(t, 2350, 2950));
  if (strands > 0) {
    const turn = t / 420;
    for (const [side, ink] of [[1, GREEN], [-1, "#FFD65A"]] as const) {
      neon(c, ink, strands, 1.9, () => {
        for (let i = 0; i <= 90; i++) {
          const k = i / 90;
          const wide = Math.sin(k * Math.PI) ** 0.8 * 178 * Math.min(1, 0.35 + strands);
          const px = axis(k) + side * wide * Math.sin(k * Math.PI * 2.9 + turn) * 0.98;
          if (i) c.lineTo(px, yAt(k));
          else c.moveTo(px, yAt(k));
        }
      });
    }
  }

  // The burst itself, and the spokes it leaves.
  const blow = from(t, 160, 900);
  const fade = 1 - from(t, 1300, 2100);
  if (blow > 0 && fade > 0) {
    halo(c, ax, ay, 40 + 80 * ease(blow), GREEN, 0.7 * fade);
    c.globalAlpha = fade;
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU + 0.06;
      const len = (58 + ((i * 37) % 60)) * ease(blow);
      c.fillStyle = i % 3 ? "rgba(70,245,190,0.42)" : "rgba(170,255,225,0.6)";
      c.beginPath();
      c.moveTo(ax + Math.cos(a - 0.045) * 18, ay + Math.sin(a - 0.045) * 18);
      c.lineTo(ax + Math.cos(a) * len, ay + Math.sin(a) * len);
      c.lineTo(ax + Math.cos(a + 0.045) * 18, ay + Math.sin(a + 0.045) * 18);
      c.fill();
    }
    c.globalAlpha = 1;
    fireball(c, ax, ay, 46 * ease(blow), fade, 0.2);
  }
  // The chamber's core answers it, wherever the last atom broke, and keeps the spokes.
  const core = from(t, 380, 760) * (1 - from(t, 1700, 2350));
  if (core > 0) {
    halo(c, cx, cy, 120, GREEN, 0.8 * core);
    halo(c, cx, cy, 64, "#FFE860", core);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + 0.1;
      const len = (72 + ((i * 31) % 52)) * core;
      c.globalAlpha = core * (i % 3 ? 0.75 : 0.95);
      c.fillStyle = i % 3 ? "#50F0C0" : "#FFF2A0";
      c.beginPath();
      c.moveTo(cx + Math.cos(a - 0.05) * 8, cy + Math.sin(a - 0.05) * 8);
      c.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      c.lineTo(cx + Math.cos(a + 0.05) * 8, cy + Math.sin(a + 0.05) * 8);
      c.fill();
    }
    c.globalAlpha = 1;
    halo(c, cx, cy, 34, "#FFFFFF", core);
    halo(c, cx, cy, 20, "#FFFFFF", core);
  }
  const spokes = from(t, 1500, 2000);
  for (let i = 0; i < 12 && spokes > 0; i++) {
    const a = (i / 12) * TAU;
    const len = i % 3 === 0 ? 24 : 15 + ((i * 5) % 6);
    neon(c, "#E8E04A", spokes * 0.8, 1.7, () => {
      c.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
      c.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    });
  }

  // Sparks ride out on the shells.
  for (let i = 0; i < 18; i++) {
    const age = from(t, 620 + (i % 5) * 160, 2500 + (i % 4) * 140);
    if (age <= 0 || age >= 1) continue;
    const a = i * 2.4 + 0.5;
    const d = 50 + 190 * ease(age);
    star(c, (i % 3 ? cx : ax) + Math.cos(a) * d * 0.92, (i % 3 ? cy : ay) + Math.sin(a) * d * 1.18, 25 * (0.7 + ((i * 3) % 4) * 0.12), i % 3 ? "#8CFFF0" : GOLD, Math.min(1, age * 6) * (1 - from(age, 0.7, 1)));
  }
  halo(c, x, top, 74, GOLD, 0.6 * from(t, 120, 500));
  halo(c, x, top, 22, "#FFFFFF", from(t, 120, 500) * (1 - from(t, 2500, 3000) * 0.4));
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

function impactNeon(c: Ctx, e: SignedEnd, v: Scene): void {
  const t = e.ms;
  const { h, x, top } = v;
  const cx = W / 2;
  const cy = coreY(h);
  const y = top + 6;
  // The chamber's rings run furnace orange, then go out.
  const ring = from(t, 220, 640) * (1 - from(t, 2250, 2950));
  rings(h).slice(0, 4).forEach((r) => neonOval(c, ORANGE, ring, 2.1, cx, cy, r.rx, r.ry));

  // Lightning along the deck, either side.
  const deck = from(t, 160, 380);
  for (const side of [-1, 1]) {
    for (const [far, up] of [[1, 0], [0.86, 1]] as const) {
      neon(c, "#FFB878", deck * 0.9, 1.8, () => {
        const pts = up
          ? [[6, 4], [64, 14], [48, 24], [94, 34], [84, 46], [150 * far, 20]]
          : [[4, 14], [44, 28], [70, 26], [58, 6], [128, -14], [118, 0], [190, 26]];
        pts.forEach(([dx, dy], i) => (i ? c.lineTo(x + side * dx!, y + 6 + dy!) : c.moveTo(x + side * dx!, y + 6 + dy!)));
      });
    }
  }

  // The blast.
  const blow = from(t, 140, 760);
  const fade = 1 - from(t, 1500, 2300);
  if (blow > 0) {
    halo(c, x, y, 160 * ease(blow), "#FF7A2E", 0.9 * Math.max(0.6, fade));
    c.globalAlpha = Math.max(0.7, fade);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU + 0.03;
      const len = (60 + ((i * 41) % 96)) * ease(blow) * (0.5 + 0.5 * fade);
      c.fillStyle = i % 2 ? "rgba(255,160,80,0.5)" : "rgba(255,220,150,0.7)";
      c.beginPath();
      c.moveTo(x + Math.cos(a - 0.05) * 16, y + Math.sin(a - 0.05) * 16);
      c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      c.lineTo(x + Math.cos(a + 0.05) * 16, y + Math.sin(a + 0.05) * 16);
      c.fill();
    }
    c.globalAlpha = 1;
    fireball(c, x, y, 66 * ease(blow), fade, 0.1);
    halo(c, x, y, 84, "#FFC04A", 0.6 + 0.4 * fade);
    halo(c, x, y - 2, 48, "#FFFFFF", 1);
    halo(c, x, y - 2, 30, "#FFFFFF", 0.7 + 0.3 * fade);
  }
  for (const start of [180, 420]) {
    const age = from(t, start, start + 1300);
    if (age > 0 && age < 1) neon(c, ORANGE, 0.8 * (1 - age), 1.4, () => c.arc(x, y, 20 + 170 * ease(age), 0, TAU));
  }

  // Cracks climb from the cannon, a spark at the head of each.
  const short = Math.min(1, h / 792);
  CRACKS.forEach(([, , ink], i) => {
    const k = ease(from(t, 480 + ((i * 3) % 5) * 60, 2050 + ((i * 7) % 4) * 90));
    if (k <= 0) return;
    const pts = crackPoints(i, x, y, short);
    const at = k * (pts.length - 1);
    const whole = Math.floor(at);
    const [p, q] = [pts[whole]!, pts[Math.min(pts.length - 1, whole + 1)]!];
    const head: [number, number] = [p[0] + (q[0] - p[0]) * (at - whole), p[1] + (q[1] - p[1]) * (at - whole)];
    neon(c, ink, 0.95, 1.8, () => {
      c.moveTo(pts[0]![0], pts[0]![1]);
      for (let n = 1; n <= whole; n++) c.lineTo(pts[n]![0], pts[n]![1]);
      c.lineTo(head[0], head[1]);
    });
    star(c, head[0], head[1], 27, ink === PINK ? "#FF9AC0" : "#FFD08A", 1 - from(t, 1950, 2300));
  });
}

function clockNeon(c: Ctx, e: SignedEnd, v: Scene, left: boolean): void {
  const t = e.ms;
  const { h, x, top, ax, ay } = v;
  const scale = Math.min(1, h / 792);
  // The rings close in on the atom that is left (every other one: no spot lights more than three times a second).
  for (let i = 0; i < 8; i += 2) {
    const age = from(t, 100 + i * 50, 1150 + i * 170);
    if (age <= 0 || age >= 1) continue;
    const r = (1 - age ** 1.25) * (150 + i * 34) * 1.05 + 6;
    neonOval(c, i % 4 ? VIOLET : "#4FE8F0", Math.min(1, age * 5) * (1 - from(age, 0.93, 1)), 2, ax + (W / 2 - ax) * Math.min(1, r / 260), ay, r, r * 1.62 * scale + 2);
  }
  // The last beam loses its reach and sinks into the cannon, its hoops with it.
  const sink = ease(from(t, 1050, 2350));
  const reach = Math.min(top - 24, ay + 16);
  const head = reach + (top - reach) * sink;
  const on = 1 - from(t, 2250, 2700);
  if (on > 0) {
    c.globalAlpha = on;
    c.fillStyle = wash(c, 0, head, 0, top, [[0, "#4FF0FF"], [0.5, "#D8FFFF"], [1, "#FFFFFF"]]);
    c.beginPath();
    c.moveTo(x - 5, head);
    c.lineTo(x + 5, head);
    c.lineTo(x + 2.5, top + 4);
    c.lineTo(x - 2.5, top + 4);
    c.fill();
    c.globalAlpha = 1;
  }
  const grow = ease(from(t, 220, 900));
  const hoops = from(t, 200, 460) * (1 - from(t, 2300, 2750));
  for (let i = 0; i < 9 && hoops > 0; i++) {
    const y0 = reach + ((top - 2 - reach) * i) / 8.6;
    const y = Math.max(y0, head);
    const wide = (32 + 84 * grow) * (1 - 0.5 * from(t, 2250, 2700));
    neonOval(c, "#4FF0F4", hoops * (y0 < head - 60 ? 0.5 : 0.9), 1.8, x, Math.min(top - 1, y), wide, 13 * (0.6 + 0.4 * grow));
  }
  // The muzzle: a white flare, and ripples that stay.
  const flare = from(t, 260, 620) * (1 - from(t, 2300, 2850));
  if (flare > 0) {
    c.globalAlpha = flare;
    c.fillStyle = "#FFFFFF";
    for (const [rx, ry] of [[116 * grow, 5], [5, 98 * grow]] as const) {
      c.beginPath();
      c.moveTo(x - rx, top);
      c.lineTo(x, top - ry);
      c.lineTo(x + rx, top);
      c.lineTo(x, top + ry);
      c.fill();
    }
    c.globalAlpha = 1;
    star(c, x, top, 34, "#8CFFFF", flare);
  }
  const ripples = from(t, 240, 700);
  for (let i = 1; i <= 4; i++) neon(c, "#3FC8D0", ripples * 0.6, 1.4, () => c.arc(x, top + 2, 17 * i * (0.6 + 0.4 * ease(ripples)), Math.PI, TAU));
  if (left) {
    halo(c, ax, ay, 64, "#4CFF9A", 0.5 * from(t, 200, 900));
    // The clock's hands, stopped.
    neon(c, "#E8D84A", from(t, 160, 420) * 0.9, 1.8, () => {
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
  const top = floor - BURST_PLAYER_H * grown;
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

  noteHud({ label: "Wave", value: `${s.wave} of ${FUSION_WAVES}`, main: true });
  ctx.save();
  ctx.scale(u, u);
  pixelStage(ctx, "burst", W, h, 0.3, (pass) => {
    const { c, grid } = pass;
    chamber(pass, h, floor);
    // The deck throws the cannon's light back.
    halo(c, x, floor + 8, 60, "#D8C050", 0.3);

    // The beam, and where it struck.
    for (const shot of s.shots) beam(c, shot.x / FP, y(shot.top / FP), shot.short ? y(shot.top / FP + BURST_SHORT_LEN) : floor);
    if (s.miss && s.tick - s.miss.tick < 16 && !end) {
      const k = (s.tick - s.miss.tick) / 16;
      const my = y(s.miss.y / FP);
      beam(c, s.miss.x / FP, my, floor, (1 - k) * 0.4);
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

    const hitAge = m.strike ? (s.tick - m.strike.tick) / 20 : 1;
    if (m.strike && hitAge < 1 && !(end && end.ms > 500)) {
      const sy = y(m.strike.y);
      const k = still ? 0.4 : hitAge;
      if (hitAge < 0.45) beam(c, m.beamX, sy, floor, 1 - hitAge / 0.45);
      halo(c, m.beamX, sy, 70, "#3CE8FF", 0.7 * (1 - hitAge));
      c.strokeStyle = inkAt("#9CF8FF", 0.95 * (1 - hitAge));
      c.lineWidth = 2.4;
      oval(c, m.beamX, sy, 16 + 30 * ease(k * 1.4), 16 + 30 * ease(k * 1.4));
      star(c, m.beamX, sy, 32 * (1 - hitAge * 0.5), "#6CF4FF", 1 - hitAge);
      c.save();
      c.translate(m.beamX, sy);
      c.rotate(Math.PI / 4);
      star(c, 0, 0, 24 * (1 - hitAge * 0.5), "#6CF4FF", 1 - hitAge);
      c.restore();
    }
    // Two atoms fused: both light, and a ring opens.
    const fuse = (s.tick - s.fu!.fuseAt) / 30;
    if (fuse < 1 && !(end && end.ms > 500)) {
      const [fx, fy] = [s.fu!.fuseX / FP, y(s.fu!.fuseY / FP)];
      const k = still ? 0.4 : fuse;
      halo(c, fx, fy, 60 + 40 * k, GOLD, 0.8 * (1 - fuse));
      for (const [grow, ink] of [[1, "#FFF2B0"], [0.6, "#6CF8FA"]] as const) {
        c.strokeStyle = inkAt(ink, 1 - fuse);
        c.lineWidth = 3;
        oval(c, fx, fy, 8 + 64 * ease(k) * grow, 8 + 64 * ease(k) * grow);
      }
      fireball(c, fx, fy, 22 * (1 - k * 0.6), 1 - fuse, 0.4);
    }

    // The shield stands just clear of the box the atoms strike.
    if (s.shield && !end) dome(c, x, floor, 42, 0.85 + (still ? 0 : 0.15 * Math.sin(s.tick / 14)));
    // The cannon: it blinks while a lost life protects it.
    const hot = s.shots.length || (end && end.won) ? 1 : 0;
    const blink = s.invuln > 0 && !end && !still && Math.floor(s.tick / 5) % 2 === 1;
    c.globalAlpha = blink ? 0.42 : 1;
    if (grown > 1) {
      c.save();
      c.translate(x, floor);
      c.scale(grown, grown);
      cannon(c, grid.g, 0, 0, hot);
      c.restore();
    } else cannon(c, grid.g, x, floor, hot);
    c.globalAlpha = 1;
    const broke = m.broke ? (s.tick - m.broke.tick) / 26 : 1;
    if (m.broke && broke < 1 && !end) dome(c, m.broke.x, floor, 42 + (still ? 0 : 34 * ease(broke)), 1 - broke);
    // A life lost: the blast at the cannon, and gold pieces thrown from it.
    const lost = m.lost ? (s.tick - m.lost.tick) / 38 : 1;
    if (m.lost && lost < 1 && !end) {
      const k = still ? 0.4 : lost;
      halo(c, m.lost.x, floor - 18, 90, "#FF9A3C", 0.8 * (1 - lost));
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

  if (end) {
    if (end.won) winNeon(ctx, end, view);
    else if (end.cause === "impact") impactNeon(ctx, end, view);
    else clockNeon(ctx, end, view, kept !== null);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (end) {
    ctx.save();
    boxDim(ctx, end, size.width, size.height);
    bankedSign(ctx, end, size.width, size.height);
    ctx.restore();
  }
}

/**
 * The signed Retro finishes' light (December 2026): neon lines, stars and pixel fireballs drawn smoothly over a game's
 * pixel stage, and the two easings their timelines use. Display only.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { halo } from "./pixelStage.renderer";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export const ease = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
/** 0 before `a`, 1 after `b`. */
export const from = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));

export function neon(c: Ctx, ink: string, alpha: number, w: number, path: () => void): void {
  if (alpha <= 0.01) return;
  const passes: [number, string, number][] = arcadeReducedEffects()
    ? [[w * 1.6, ink, 0.9]]
    : [[w * 4.4, ink, 0.13], [w * 2.6, ink, 0.26], [w * 1.5, ink, 0.9], [w * 0.6, "#FFFFFF", 0.62]];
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
export const ring = (c: Ctx, ink: string, alpha: number, w: number, x: number, y: number, rx: number, ry = rx) => neon(c, ink, alpha, w, () => c.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU));
export function star(c: Ctx, x: number, y: number, r: number, ink: string, alpha: number): void {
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

/** A blast's ragged edge, a turn round: long tongues, short ones and notches. */
const RAGGED = [1, 0.66, 0.82, 0.58, 0.9, 0.7, 1.02, 0.6, 0.74, 0.94, 0.62, 0.84, 0.72, 1, 0.58, 0.78, 0.88, 0.62, 0.96, 0.68, 0.76, 0.9, 0.6] as const;
export function fireball(c: Ctx, x: number, y: number, r: number, alpha: number, turn: number): void {
  if (r <= 1 || alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  ([[1, "#FF4A36"], [0.8, "#FF9A2E"], [0.6, "#FFE65A"], [0.36, "#FFFFFF"]] as const).forEach(([k, ink], layer) => {
    c.fillStyle = ink;
    c.beginPath();
    for (let i = 0; i < RAGGED.length; i++) {
      const a = (i / RAGGED.length) * TAU + turn + layer * 0.05;
      const d = r * k * RAGGED[i]! * 1.06;
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath();
    c.fill();
  });
  c.restore();
}

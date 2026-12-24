// Shared presentation for the three space games. All timing after the last tick is canvas-local.
import { ocActive, type OcFields } from "./overcharge";
import { reducedMotion } from "./art.renderer";
import { arcadeFxNow } from "./arcadeFx.renderer";
import { retroMarquee, type RetroMarqueeStat } from "./retroFx.renderer";
import { arcadeReducedEffects } from "../fx/lowEnd";
import { roundEndMarqueeAge } from "@/lib/roundEnd/run";
export type C = CanvasRenderingContext2D;
export function glow(c: C, col: string, b: number) {
  if (!arcadeReducedEffects()) {
    c.shadowColor = col;
    c.shadowBlur = b;
  }
}
export function noGlow(c: C) {
  c.shadowBlur = 0;
}
export function rr(c: C, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
export function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export function label(
  c: C,
  s: string,
  x: number,
  y: number,
  color = "#fff",
  align: CanvasTextAlign = "left",
  size = 11,
) {
  c.save();
  c.font = Math.max(12, size) + 'px "Press Start 2P",monospace';
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(s, x, y);
  c.restore();
}
export function chip(c: C, x: number, title: string, value: string) {
  const w = title === "DELIVERIES" ? 175 : title === "CROSSINGS" ? 163 : title === "GUNSHIP" ? 150 : 114;
  rr(c, x, 10, w, 24, 6);
  c.fillStyle = "#080c20ed";
  c.fill();
  c.strokeStyle = "#6674a5";
  c.lineWidth = 1;
  c.stroke();
  label(c, title, x + 6, 23, "#d9dff2", "left", 11);
  label(c, value, x + w - 6, 23, "#fff", "right", 11);
}
export function pips(c: C, lives: number, max: number) {
  for (let i = 0; i < max; i++) {
    c.fillStyle = i < lives ? "#7cf4ff" : "#494156";
    c.fillRect(368 - i * 12, 18, 8, 9);
  }
}
export function space(c: C, h: number, t: number, purple = false) {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, purple ? "#0A0C26" : "#07051E");
  sky.addColorStop(1, purple ? "#05061A" : "#02030A");
  c.fillStyle = sky;
  c.fillRect(0, 0, 390, h);
  for (const [x, y, color] of [
    [312, h * 0.2, purple ? "#b26bff3a" : "#493a9614"],
    [75, h * 0.55, purple ? "#963cbe50" : "#36e2f509"],
  ] as const) {
    const mist = c.createRadialGradient(x, y, 0, x, y, 275);
    mist.addColorStop(0, color);
    mist.addColorStop(1, "transparent");
    c.fillStyle = mist;
    c.fillRect(0, 0, 390, h);
  }
  const rand = rng(12);
  for (let i = 0; i < 160; i++) {
    const near = i >= 120;
    c.globalAlpha = 0.35 + rand() * 0.6;
    c.fillStyle = near ? "#d5f6ff" : "#969cc9";
    c.fillRect(
      rand() * 390,
      (rand() * h + t * (near ? 0.06 : 0.01)) % h,
      near ? 2 : 1,
      near ? 2 : 1,
    );
  }
  c.globalAlpha = 1;
  if (!purple) return;
  const x = 330,
    y = h * 0.28,
    r = 56;
  const p = c.createRadialGradient(x - r * 0.4, y - r * 0.4, 4, x, y, r);
  p.addColorStop(0, "#6A78D8");
  p.addColorStop(1, "#1C2460");
  c.fillStyle = p;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.strokeStyle = "#accfff55";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x, y, r * 1.65, r * 0.35, -0.25, 0, 7);
  c.stroke();
}
export function sparks(c: C, x: number, y: number, k: number, color: string, d = 68) {
  if (k < 0 || k >= 1) return;
  c.save();
  c.globalAlpha = 1 - k;
  glow(c, color, 10);
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(x, y, 4 + d * k, 0, 7);
  c.stroke();
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      r = d * (0.5 + (i % 7) * 0.22) * Math.sqrt(k);
    c.fillStyle = ["white", color, "#ffab4b"][i % 3]!;
    c.fillRect(x + r * Math.cos(a), y + r * Math.sin(a), 5, 5);
  }
  c.restore();
}
export function clock(tick: number) {
  return reducedMotion() ? 0 : (tick * 1000) / 60;
}
// Keep the in-world still before banking even with reduced motion.
const endings = new WeakMap<C, { id: string; tick: number; start: number }>();
export function finish(
  c: C,
  id: string,
  ended: boolean,
  tick: number,
  h: number,
  win: boolean,
  stats: RetroMarqueeStat[],
  paint: (k: number) => void,
) {
  if (!ended) {
    endings.delete(c);
    return;
  }
  const now = arcadeFxNow();
  let entry = endings.get(c);
  if (!entry || entry.id !== id || entry.tick !== tick) {
    entry = { id, tick, start: now };
    endings.set(c, entry);
  }
  const age = now - entry.start;
  const still = reducedMotion();
  paint(still ? 0.55 : Math.min(1, age / 1050));
  const turn = roundEndMarqueeAge(now);
  const banked = turn === undefined ? age - 1050 : (turn ?? -1);
  if (banked >= 0)
    retroMarquee(c, 390, h, "RUN BANKED", stats, still ? 1600 : banked, {
      accent: win ? "#ffd45a" : "#36e2f5",
    });
}

export function charge(c: C, s: OcFields & { tick: number }, h: number) {
  if (!s.oc) return;
  const after = s.tick - s.oc.to;
  const active = ocActive(s.oc, s.tick);
  if (!active && (after < 0 || after >= 54)) return;
  c.save();
  c.strokeStyle = "#ffd45a";
  c.lineWidth = 4;
  if (!active && !reducedMotion()) c.globalAlpha = 1 - (after % 18) / 18;
  glow(c, "#ffd45a", 14);
  c.strokeRect(1, 1, 388, h - 2);
  c.restore();
}

// A camera with a single monotone projection for hulls, particles and projectiles.
// Keep occupied intervals at native scale, distributing the height change across
// gaps. If the screen is crowded, retain at least a quarter of each gap and
// project both edges of each sprite through the same fallback as its contacts.
export function verticalCamera(
  top: number,
  bottom: number,
  targetTop: number,
  targetBottom: number,
  spans: [number, number][],
) {
  const occupied: [number, number][] = [];
  for (const [a, b] of spans.sort((a, b) => a[0] - b[0])) {
    const lo = Math.max(top, a),
      hi = Math.min(bottom, b);
    if (hi <= lo) continue;
    const prev = occupied.at(-1);
    if (prev && prev[1] >= lo) prev[1] = Math.max(prev[1], hi);
    else occupied.push([lo, hi]);
  }
  const solid = occupied.reduce((sum, [a, b]) => sum + b - a, 0);
  const free = bottom - top - solid,
    height = targetBottom - targetTop;
  const gapScale = free > 0 ? Math.max(0.25, (height - solid) / free) : 1;
  const hullScale = solid > 0 ? Math.max(0, (height - free * gapScale) / solid) : 1;
  return (v: number) => {
    if (v <= top) return targetTop + v - top;
    if (v >= bottom) return targetBottom + v - bottom;
    let inside = 0;
    for (const [a, b] of occupied) {
      if (v <= a) break;
      inside += Math.min(v, b) - a;
    }
    return targetTop + inside * hullScale + (v - top - inside) * gapScale;
  };
}

/**
 * Common Ground's live table: the signed cream cards with their gold rims and painted pictures (commonGroundTable.tsx), one big card
 * and three small ones. Used by the match for two and by the whole room's. Display only: what a picture is worth is the rules'.
 */
import { commonGroundPlayLayout } from "@/lib/duel/attentionPlay/commonGround";
import type { CommonGroundPlace } from "@/lib/duel/commonGround";
import type { CanvasSize } from "@/lib/arcade/engine";
import { clamp01, drawSprite, easeOut, radial, TAU, type Ctx } from "@/lib/arcade/joulzArt.renderer";
import { paintPicture } from "./pictures";

export interface Disc {
  x: number;
  y: number;
  r: number;
}
export interface CommonLayout {
  ground: Disc;
  places: readonly [Disc, Disc, Disc];
}
/** Where the cards lie: the small ones over the ground, in a row or, where there is height for it, two and one; on a wide screen beside it. */
export function commonLayout({ width: W, height: A }: CanvasSize): CommonLayout {
  if (W > A * 1.15) {
    const R = Math.min(A / 2 - 8, W * 0.3);
    const room = W - 2 * R - 24;
    const r = Math.min(room / 4 - 5, (A - 30) / 3.74);
    const x = 2 * R + 14 + room / 2;
    const top = (A - (3.73 * r + 7)) / 2 + r;
    return { ground: { x: R + 10, y: A / 2, r: R }, places: [{ x: x - r - 4, y: top, r }, { x, y: top + 1.732 * (r + 4), r }, { x: x + r + 4, y: top, r }] };
  }
  const row = (W - 24) / 6;
  const R = Math.min((W - 13) / 2, (A - 2 * row - 30) / 2, 300);
  const spare = A - 2 * R - 26;
  const nest = Math.min((W - 20) / 4, (spare - 7) / 3.74);
  const ground = { x: W / 2, y: A - R - 9, r: R };
  if (nest > row * 1.06) {
    const top = Math.max(nest + 6, (spare - 3.73 * nest - 7) / 2 + nest + 6);
    return { ground, places: [{ x: W / 2 - nest - 4, y: top, r: nest }, { x: W / 2, y: top + 1.732 * (nest + 4), r: nest }, { x: W / 2 + nest + 4, y: top, r: nest }] };
  }
  const y = Math.max(row + 5, (spare + 4) / 2);
  return { ground, places: [{ x: W / 2 - 2 * row - 5, y, r: row }, { x: W / 2, y, r: row }, { x: W / 2 + 2 * row + 5, y, r: row }] };
}

const SIZES: Readonly<Record<number, readonly [number, number]>> = { 4: [0.27, 0.34], 5: [0.24, 0.31], 6: [0.22, 0.28], 7: [0.18, 0.26], 9: [0.16, 0.22], 10: [0.15, 0.2], 12: [0.14, 0.18] };
const kept = new Map<string, readonly CommonGroundPlace[]>();
/** Where a card's pictures go: the solo game's own throw, the same on every phone. */
export function placesOf(pics: readonly number[], look: number): readonly CommonGroundPlace[] {
  const key = `${look}:${pics.join()}`;
  let places = kept.get(key);
  if (!places) {
    if (kept.size > 200) kept.clear();
    kept.set(key, (places = commonGroundPlayLayout({ cards: [[...pics]], look }, { fullByS: 0, sizes: SIZES[pics.length] ?? [0.16, 0.22] }, 0)));
  }
  return places;
}
/** The picture under a finger on a card, or -1: a tap circle ends half way to the nearest neighbour. */
export function pictureAt(d: Disc, places: readonly CommonGroundPlace[], x: number, y: number): number {
  let best = { s: -1, d: 30 };
  if (Math.hypot(x - d.x, y - d.y) > d.r + 6) return -1;
  for (const p of places) {
    const far = Math.hypot(x - d.x - p.x * d.r, y - d.y - p.y * d.r);
    if (far < Math.max(best.s < 0 ? p.size * d.r * 1.25 : 0, 24) && far < best.d + (best.s < 0 ? 40 : 0)) best = { s: p.s, d: far };
  }
  return best.s;
}

const RIM = ["#f8e6b2", "#dab67a", "#b67a33", "#e1b46e", "#8e502f", "#c69869", "#edc991", "#efca93", "#8e5030", "#e4b770", "#b67a33", "#f5e1ab", "#f8e6b2"];
function disc(c: Ctx, r: number, gold: boolean): void {
  const u = r / 188;
  const rim = (a: number) => {
    const g = c.createConicGradient(-Math.PI / 2, 0, 0);
    (gold ? ["#FFF3C4", "#F9C933", "#D98F12", "#FFE27A", "#A9620C", "#F2BE4E", "#FFF0B0", "#F9C933", "#A9620C", "#FFD95C", "#D98F12", "#FFEFAE", "#FFF3C4"] : RIM).forEach((s, i, all) => g.addColorStop(i / (all.length - 1), s));
    c.strokeStyle = g;
    c.lineWidth = a;
  };
  c.fillStyle = gold ? "#8a5410" : "#966a4e";
  c.beginPath();
  c.arc(0, Math.max(2, 5 * u), r, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fillStyle = radial(c, -r * 0.24, -r * 0.4, 0, r * 1.45, gold ? [[0, "#FFFDF0"], [0.3, "#FFF3CF"], [0.7, "#F7DC9A"], [1, "#DDB25C"]] : [[0, "#fdfbf3"], [0.11, "#fbf2e3"], [0.3, "#f0e2cc"], [0.5, "#fbf6ec"], [0.72, "#eee5d7"], [1, "#cfbc9f"]]);
  c.fill();
  const edge = gold ? Math.max(4, 9 * u) : Math.max(2.4, 4 * u);
  rim(edge);
  c.beginPath();
  c.arc(0, 0, r - edge / 2, 0, TAU);
  c.stroke();
  c.strokeStyle = gold ? "#B9801F" : "#b98350";
  c.lineWidth = Math.max(0.8, 1.6 * u);
  c.beginPath();
  c.arc(0, 0, r - Math.max(5, 15 * u) - (gold ? edge / 2 : 0), 0, TAU);
  c.stroke();
}
/** The plum cloth the signed game lies on. */
export function paintCloth(c: Ctx, { width: W, height: A }: CanvasSize): void {
  drawSprite(c, `cg-cloth:${Math.round(W)}x${Math.round(A)}`, 0, 0, W, A, (g) => {
    const down = g.createLinearGradient(0, 0, W * 0.2, A);
    for (const [at, s] of [[0, "#5a1a36"], [0.3, "#4f1731"], [0.62, "#3a1130"], [1, "#14081f"]] as const) down.addColorStop(at, s);
    g.fillStyle = down;
    g.fillRect(0, 0, W, A);
    g.fillStyle = radial(g, 0, 0, 0, Math.max(W, A) * 0.8, [[0, "rgba(142,64,96,0.9)"], [0.4, "rgba(120,46,72,0.4)"], [1, "rgba(90,28,58,0)"]]);
    g.fillRect(0, 0, W, A);
    g.strokeStyle = "rgba(255,190,220,0.045)";
    g.lineWidth = 1;
    g.beginPath();
    for (let x = -A; x < W; x += 4) {
      g.moveTo(x, A);
      g.lineTo(x + A, 0);
    }
    g.stroke();
  }, 1);
}

export interface CardLook {
  pics: readonly number[];
  look: number;
  gold?: boolean;
  /** How far in it is, 0 to 1. */
  in?: number;
  /** Drawn fainter (somebody has it). */
  a?: number;
  /** A ring in somebody's colour. */
  ring?: string | null;
  /** Each picture's own say: how present it is (0: gone), a ring round it. */
  mark?(pic: number): { a?: number; ring?: string | null; wash?: string | null; swell?: number } | null;
}
export function drawCard(c: Ctx, d: Disc, { pics, look, gold = false, in: on = 1, a = 1, ring = null, mark }: CardLook): void {
  if (on <= 0 || a <= 0) return;
  const k = 0.82 + 0.18 * easeOut(clamp01(on));
  c.save();
  c.globalAlpha *= clamp01(on * 2) * a;
  c.translate(d.x, d.y);
  c.scale(k, k);
  const wide = d.r + 22;
  drawSprite(c, `cg-disc:${Math.round(d.r)}:${gold ? 1 : 0}`, -wide, -wide, wide * 2, wide * 2, (g) => {
    g.translate(wide, wide);
    g.shadowColor = "rgba(10,0,12,0.55)";
    g.shadowBlur = 24;
    g.shadowOffsetY = 12;
    g.fillStyle = "#966a4e";
    g.beginPath();
    g.arc(0, 0, d.r - 1, 0, TAU);
    g.fill();
    g.shadowColor = "transparent";
    disc(g, d.r, gold);
  });
  for (const p of placesOf(pics, look)) {
    const m = mark?.(p.s) ?? null;
    const seen = m?.a ?? 1;
    const size = p.size * 2 * d.r;
    c.save();
    c.translate(p.x * d.r, p.y * d.r);
    if (m?.ring || m?.wash) {
      c.beginPath();
      c.arc(0, 0, Math.max(18, size * 0.68), 0, TAU);
      if (m.wash) {
        c.fillStyle = m.wash;
        c.fill();
      }
      if (m.ring) {
        c.strokeStyle = m.ring;
        c.lineWidth = 3.5;
        c.stroke();
      }
    }
    if (seen > 0.01) {
      c.globalAlpha *= clamp01(seen);
      c.rotate((p.turn * Math.PI) / 180);
      const s = m?.swell ?? 1;
      c.scale(p.flip ? -s : s, s);
      paintPicture(c, p.s, size);
    }
    c.restore();
  }
  if (ring) {
    c.strokeStyle = ring;
    c.lineWidth = Math.max(4, d.r * 0.07);
    c.beginPath();
    c.arc(0, 0, d.r + 1, 0, TAU);
    c.stroke();
  }
  c.restore();
}
/** A word over the table, kept inside it. */
export function say(c: Ctx, W: number, text: string, x: number, y: number, px: number, colour: string, a = 1): void {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha *= clamp01(a);
  c.font = `800 ${px}px Archivo, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const half = c.measureText(text).width / 2 + 5;
  const cx = Math.min(W - half, Math.max(half, x));
  c.strokeStyle = "rgba(20,6,20,0.92)";
  c.lineWidth = Math.max(4, px * 0.26);
  c.strokeText(text, cx, y);
  c.fillStyle = colour;
  c.fillText(text, cx, y);
  c.restore();
}
/** Locked out: the table dims and a ring runs down. `left` and `of` in ms. */
export function drawLock(c: Ctx, { width: W, height: A }: CanvasSize, d: Disc, left: number, of: number): void {
  c.fillStyle = "rgba(16,4,20,0.5)";
  c.fillRect(0, 0, W, A);
  const r = Math.min(46, d.r * 0.4);
  c.fillStyle = "rgba(20,6,24,0.86)";
  c.beginPath();
  c.arc(d.x, d.y, r + 8, 0, TAU);
  c.fill();
  c.strokeStyle = "#FF4A62";
  c.lineWidth = 6;
  c.lineCap = "round";
  c.beginPath();
  c.arc(d.x, d.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(left / of));
  c.stroke();
  say(c, W, (left / 1000).toFixed(1), d.x, d.y + 1, r * 0.72, "#FFFFFF");
}

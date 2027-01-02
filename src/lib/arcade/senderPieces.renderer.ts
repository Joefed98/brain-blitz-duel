/**
 * Return to Sender's shared pieces (1 Jan 2027, moved here from sender.renderer.ts as they were): the signed sky, ships, missiles, domes and
 * the three finishes, which every stamp draws the same. What the well and the swing look like belongs to each: sender.renderer.ts
 * (senderRev 1 and 2) and senderVolley.renderer.ts (senderRev 3).
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

import { actionArtVersion, actionSheet, fireball, lightRing, sparks, tail, vignette, type Pt } from "./actionLook.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { additive, clamp01, easeIn, easeOut, glow, hash, lerp, linear, rgba, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { senderDomeX, SENDER_DOME_HITS, SENDER_DOME_R, SENDER_DOME_Y, SENDER_H, SENDER_SHIP_R, SENDER_W, type SenderMissile, type SenderShipKind } from "./sender";

const W = SENDER_W;
const H = SENDER_H;
const U = 256;
export const SENDER_BG = "#03130d";
/** A ship's colour and its missiles': none green or yellow, so each stands off the sky. */
export const SENDER_HUES: readonly Rgb[] = [[47, 168, 255], [255, 106, 31], [255, 63, 174], [238, 242, 255], [164, 104, 255]];
export const hue = (k: number): Rgb => SENDER_HUES[k % SENDER_HUES.length]!;
export const GOLD: Rgb = [255, 181, 46];
export const PALE: Rgb = [255, 226, 160];
/** Danger, and only danger: a dome about to be hit. */
export const RED: Rgb = [255, 88, 72];
export const GLASS: Rgb = [214, 255, 190];
/** The ships sunk, counted along the top. */
export const SENDER_YELLOW: Rgb = [255, 222, 64];

export const SENDER_FINISH_WIN_MS = 3400;
export const SENDER_FINISH_LOSS_MS = 3400;

/** What the finishes read of a run, whatever its stamp. */
export interface SenderFinished {
  ended: number;
  endTick: number;
  domes: readonly number[];
  moments: readonly { k: string; x: number; y: number; n: number; kind?: SenderShipKind }[];
}

/* ============================== The sky ============================== */

export function paintSky(c: Ctx, dusk: boolean): void {
  const sky = actionSheet(dusk ? "sender/dusk" : "sender/sky");
  if (sky) c.drawImage(sky, 0, 0, W, H);
  else {
    c.fillStyle = SENDER_BG;
    c.fillRect(0, 0, W, H);
  }
  if (dusk) return;
  // Turned down and cooled where the missiles fly; its own light is left at the top and along the city.
  c.fillStyle = linear(c, 0, 0, 0, H, [[0, "rgba(1,22,20,0.28)"], [0.22, "rgba(1,22,20,0.5)"], [0.68, "rgba(1,22,20,0.56)"], [0.88, "rgba(1,18,16,0.3)"], [1, "rgba(1,18,16,0.12)"]]);
  c.fillRect(0, 0, W, H);
}
/** The sky past the world's edges: the same picture turned over at each side, its foot run on down. */
export function senderScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, state?: { ended: number }): void {
  const c = ctx;
  const dusk = state?.ended === 2;
  const y0 = Math.min(0, view.boxTop ?? view.top);
  c.save();
  c.fillStyle = SENDER_BG;
  c.fillRect(view.left, y0, view.right - view.left, view.bottom - y0);
  for (let col = Math.floor(view.left / W); col * W < view.right; col++) {
    c.save();
    c.translate(col & 1 ? (col + 1) * W : col * W, 0);
    c.scale(col & 1 ? -1 : 1, 1);
    paintSky(c, dusk);
    const sky = actionSheet(dusk ? "sender/dusk" : "sender/sky");
    if (sky && view.bottom > H) c.drawImage(sky, 0, sky.height - 3, sky.width, 2, 0, H - 1, W, view.bottom - H + 1);
    c.restore();
  }
  // The ground runs on down, as dark as the picture's own foot.
  if (view.bottom > H) vignette(c, 0, H, W, view.bottom, W, H, 0.34);
  if (dusk) {
    // The fire's light on what lies outside (the finish's own glow), so the burning sky and ground have no edge where the world ends.
    c.save();
    c.beginPath();
    c.rect(view.left, y0, -view.left, view.bottom - y0);
    c.rect(W, y0, view.right - W, view.bottom - y0);
    if (view.bottom > H) c.rect(0, H, W, view.bottom - H);
    c.clip();
    additive(c, true);
    glow(c, W / 2, 740, 300, [255, 106, 42], 0.5);
    additive(c, false);
    c.restore();
  }
  // Out of play, darker by degrees: nothing at the world's edge, all of it 70 px out.
  for (const [edge, out] of [[0, view.left], [W, view.right]] as const) {
    const g = c.createLinearGradient(edge, 0, edge + Math.sign(out - edge) * 70, 0);
    g.addColorStop(0, "rgba(1,10,7,0.12)");
    g.addColorStop(1, "rgba(1,10,7,0.6)");
    c.fillStyle = g;
    c.fillRect(Math.min(edge, out), y0, Math.abs(out - edge), view.bottom - y0);
  }
  c.restore();
}
export const senderSceneKey = (s: { ended: number }): string => `${actionArtVersion()}:${s.ended === 2 ? 1 : 0}`;

/* ============================== The pieces ============================== */

/** The kit sheet's rows (docs/design/game-art/action/past-sender/sheets.py), in its own units: a colour is a column of 144. */
const ROW: Readonly<Record<SenderShipKind, readonly [number, number, number]>> = { gun: [0, 72, 36], twin: [72, 80, 40], heavy: [152, 80, 40], flag: [232, 116, 64] };

const MARKS: readonly (readonly Pt[])[] = [
  [[0, 0]], [[-3, 0], [3, 0]], [[-4, 2.4], [0, -3.6], [4, 2.4]], [[-3, -3], [3, -3], [-3, 3], [3, 3]], [[-4, -4], [4, -4], [0, 0], [-4, 4], [4, 4]],
];
/** Increase Contrast only: a colour's own count of dots, so a ship and its missile match without the colour. */
export function mark(c: Ctx, x: number, y: number, k: number, s: number): void {
  c.fillStyle = "#05060f";
  c.beginPath();
  c.arc(x, y, 8.5 * s, 0, TAU);
  c.fill();
  c.fillStyle = "#ffffff";
  for (const [dx, dy] of MARKS[k % MARKS.length]!) {
    c.beginPath();
    c.arc(x + dx * s, y + dy * s, 1.7 * s, 0, TAU);
    c.fill();
  }
}

export function paintShip(c: Ctx, kind: SenderShipKind, colour: number, x: number, y: number, a = 1): void {
  const kit = actionSheet("sender/kit");
  const [top, tall, mid] = ROW[kind];
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  if (kit) c.drawImage(kit, (colour % 5) * 288, top * 2, 288, tall * 2, x - 72, y - mid, 144, tall);
  else {
    c.fillStyle = rgba(hue(colour), 1);
    c.beginPath();
    c.arc(x, y, SENDER_SHIP_R[kind], 0, TAU);
    c.fill();
  }
  c.globalAlpha = was;
}
export function paintMissile(c: Ctx, m: Pick<SenderMissile, "angle" | "heavy" | "colour">, x: number, y: number): void {
  const kit = actionSheet("sender/kit");
  const s = m.heavy ? 4 / 3 : 1;
  c.save();
  c.translate(x, y);
  c.rotate((m.angle / 65536) * TAU + Math.PI / 2);
  if (kit) c.drawImage(kit, (m.colour % 5) * 288 + 100, 696, 88, 88, -22 * s, -22 * s, 44 * s, 44 * s);
  else {
    c.fillStyle = rgba(hue(m.colour), 1);
    c.fillRect(-4 * s, -13 * s, 8 * s, 26 * s);
  }
  c.restore();
}

/** One dome: whole, its glass cracked, or what is left of it. */
export function paintDome(c: Ctx, k: number, left: number, hurt = 0): void {
  const kit = actionSheet("sender/kit");
  const x = senderDomeX(k);
  const y = SENDER_DOME_Y;
  if (kit) c.drawImage(kit, (left ? 0 : 720) + k * 240, 792, 240, 144, x - 60, y - 52, 120, 72);
  if (!left) return;
  additive(c, true);
  glow(c, x, y - 18, 62, [255, 226, 96], 0.32);
  additive(c, false);
  c.beginPath();
  c.arc(x, y, SENDER_DOME_R, Math.PI, 0);
  c.strokeStyle = rgba([190, 255, 150], 0.25);
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = left < SENDER_DOME_HITS ? "rgba(255,190,170,0.85)" : "rgba(232,255,206,0.85)";
  c.lineWidth = 1.6;
  c.stroke();
  if (left < SENDER_DOME_HITS) {
    // The cracks run out from where the shot came through.
    const ox = x + (hash(k, 5) - 0.5) * 26;
    const oy = y - 30;
    c.save();
    c.beginPath();
    c.arc(x, y, SENDER_DOME_R - 0.5, Math.PI, 0);
    c.clip();
    c.lineCap = "round";
    for (const [w, ink] of [[3.6, "rgba(255,120,90,0.28)"], [1.3, "rgba(255,240,232,0.95)"]] as const) {
      c.beginPath();
      for (let j = 0; j < 7; j++) {
        let an = (j / 7) * TAU + hash(k, j) * 0.5;
        let [px, py] = [ox, oy];
        c.moveTo(px, py);
        for (let i = 0; i < 4; i++) {
          an += (hash(k * 9 + j, i + 20) - 0.5) * 1.2;
          px += Math.cos(an) * (7 + 5 * hash(j, i));
          py += Math.sin(an) * (7 + 5 * hash(j, i));
          c.lineTo(px, py);
        }
      }
      c.strokeStyle = ink;
      c.lineWidth = w;
      c.stroke();
    }
    c.restore();
  }
  if (hurt > 0) {
    c.beginPath();
    c.arc(x, y, SENDER_DOME_R, Math.PI, 0);
    c.fillStyle = `rgba(255,240,230,${(0.7 * hurt).toFixed(3)})`;
    c.fill();
  }
}

/* ============================== The finishes ============================== */

export function finishAt(c: Ctx, s: Pick<SenderFinished, "ended" | "endTick">, still: boolean): number {
  const end = roundEndNow("sender");
  if (end) return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
  if (still) return 1;
  return clamp01(finishPlaqueAge(c, s.endTick * 4 + s.ended) / (s.ended === 1 ? SENDER_FINISH_WIN_MS : SENDER_FINISH_LOSS_MS));
}

export function paintFinish(c: Ctx, s: SenderFinished, p: number, still: boolean, low: boolean): void {
  if (!still && s.ended !== 1 && s.domes.some((hp) => hp > 0)) p -= 0.1 * Math.sin(Math.PI * p);
  if (s.ended === 1) {
    // The last ship, where it went down.
    const last = [...s.moments].reverse().find((m) => m.k === "sunk");
    const x = lerp((last?.x ?? (W / 2) * U) / U, W / 2, 0.18);
    const y = Math.max(170, (last?.y ?? 200 * U) / U);
    const colour = hue(last?.n ?? 2);
    const k = still ? 1 : span(p, 0.02, 0.5);
    const rest = still || p > 0.3;
    const settle = still ? 1 : 1 - 0.25 * span(p, 0.6, 1);
    additive(c, true);
    for (const [a0, y0, bend] of [[60, 560, 1], [330, 520, -1], [195, 640, 0.6]] as const) {
      const pts: Pt[] = [];
      const to = still ? 1 : easeOut(span(p, 0, 0.14));
      for (let t = 0; t <= to + 0.001; t += 0.05) pts.push([lerp(a0, x, t) + Math.sin(t * Math.PI) * 90 * bend, lerp(y0, y, t * t * 0.4 + t * 0.6)]);
      tail(c, pts, 11, colour, still ? 0.8 : 1.6 * (1 - 0.7 * span(p, 0.3, 0.8)), low);
    }
    glow(c, x, y, 330, [255, 138, 74], 0.5 * settle * (still ? 1 : span(p, 0.02, 0.1)));
    additive(c, false);
    const grow = (from: number) => (rest ? 0.5 : clamp01((p - from) * 2.2));
    fireball(c, x, y, 92 * (still ? 1 : easeOut(span(p, 0.02, 0.3))), grow(0.02), 5, [255, 122, 58], rest);
    // What is left of it, in the middle of the fire.
    if (last?.kind) paintShip(c, last.kind, last.n, x, y, still ? 0.6 : 0.85 - 0.25 * span(p, 0.2, 0.7));
    fireball(c, x - 67, y - 40, 40 * (still ? 1 : easeOut(span(p, 0.08, 0.36))), grow(0.08), 8, undefined, rest);
    fireball(c, x + 73, y + 45, 46 * (still ? 1 : easeOut(span(p, 0.13, 0.4))), grow(0.13), 13, undefined, rest);
    additive(c, true);
    lightRing(c, x, y, 168 * easeOut(k), 2.6, [255, 176, 112], 0.85 * settle);
    sparks(c, x, y, low ? 24 : 60, 178, k, PALE, 0.8 * settle, 19, 1.6);
    additive(c, false);
  } else if (s.ended === 2) {
    for (let k = 0; k < 3; k++) {
      const x = senderDomeX(k);
      const from = [0.06, 0, 0.12][k]!;
      const r = k === 1 ? 66 : 42;
      const rest = still || p > from + 0.26;
      const grown = still ? 1 : easeOut(span(p, from, from + 0.26));
      // Smoke over the ruin.
      for (let q = 0; q < (low ? 3 : 8); q++) {
        const up = still ? 1 : span(p, from + 0.1, 0.9);
        glow(c, x + (hash(k, q) - 0.5) * 70, 700 - hash(k, q + 9) * 90 * up, 34 + 30 * hash(k, q + 3), [20, 12, 16], 0.6 * up);
      }
      fireball(c, x, SENDER_DOME_Y - 14, r * grown, rest ? 0.5 : clamp01((p - from) * 2), k + 4, undefined, rest);
    }
    const k = still ? 1 : span(p, 0, 0.55);
    additive(c, true);
    glow(c, W / 2, 740, 300, [255, 106, 42], 0.5 * (still ? 1 : span(p, 0, 0.1)));
    sparks(c, W / 2, 740, low ? 30 : 90, 230, k, [255, 192, 112], still ? 1 : 1 - 0.4 * span(p, 0.6, 1), 23, 1.7, 3.3, 6.1);
    additive(c, false);
  } else {
    // The clock: the sky and the ships still in it go dark, down to nothing at the ground; what stands of the city keeps its light.
    const up = still ? 1 : easeIn(span(p, 0.1, 0.9));
    const dark = c.createLinearGradient(0, 0, 0, 690);
    dark.addColorStop(0, `rgba(1,10,7,${(0.62 * up).toFixed(3)})`);
    dark.addColorStop(0.6, `rgba(1,10,7,${(0.5 * up).toFixed(3)})`);
    dark.addColorStop(1, "rgba(1,10,7,0)");
    c.fillStyle = dark;
    c.fillRect(0, 0, W, 690);
    additive(c, true);
    for (let k = 0; k < 3; k++) if (s.domes[k]! > 0) glow(c, senderDomeX(k), SENDER_DOME_Y - 30, 66, GLASS, 0.45 * up);
    additive(c, false);
  }
}

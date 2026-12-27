/**
 * Hit Me's picture (hitRev 1, 27 Dec 2026; display only), after the signed mockup (draft PR 986; the models and how they are
 * baked: docs/design/new-games-dec27/). The table, the guns and the ships are renders of the mockup's own models at the sim's
 * own places; the cards are the app's own (cards/cardFace.renderer.ts); the beams, the fire and the shields are drawn here
 * from the state. It never writes to the sim.
 *
 * What a gun would do is read off its tray: the total under the cards, gold from 12 up; the gun's rings light with its hits.
 */
import { prefersMoreContrast } from "@/lib/motion";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionCanvas, actionImage, clamp01, mix, preloadActionArt, ramp } from "./actionArt";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { reducedMotion } from "./art.renderer";
import { CARD_FACE_ASPECT, paintCardFace } from "./cards/cardFace.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { HIT_REV, HM_DEAL_REST, HM_EV, HM_H, HM_JAM, HM_LANE, HM_LANES, HM_LINE, HM_PACKS, HM_SWING_FROM, HM_SWING_OVER, HM_TOP, HM_W, hitmeGameFor, hmCard, hmPower, hmTotal, type HmEvent, type HmState } from "./hitme";
import { hudInWorld, noteHud } from "./hudPlacement";
import { blast, boltPts, haloRing, lit, litGlow, litInk, litRand, neon, smokePuff, sparkle } from "./litKit.renderer";

type Ctx = CanvasRenderingContext2D;
export const HITME_BG = "#1a0a06";
/** The table's foot, for what is under the world on a tall screen. */
export const HITME_FELT = "#074a30";
const FONT = "Archivo, system-ui, sans-serif";
const AMBER = "#ffb52e";
/** The hand's place, px. */
export const HM_DECK = { x: 195, y: 666, w: 64 } as const;
const TRAY_Y = 518;
const TOTAL_Y = 582;
const CARD_W = 50;
const MUZZLE = 398;
/** The felt the ships come down. */
const FELT = [-100, -20, 590, 500] as const;
const TABLE = [-100, 420, 590, 420] as const;

export const HITME_WIN_MS = 3400;
export const HITME_LOSS_MS = 2900;

export const hmLaneX = (lane: number): number => (lane + 0.5) * HM_LANE;

/** What the thumb holds: the card in hand, off the deck, and the gun it would go to. */
export interface HitmeView {
  drag: { x: number; y: number; lane: number } | null;
}
export const hitmeNewView = (): HitmeView => ({ drag: null });

interface Look { t: number; low: boolean; still: boolean; more: boolean; end: { p: number; win: boolean } | null }

const faces = new Map<number, HTMLCanvasElement | null>();
/** A card centred on (x, y), `w` px wide. */
function card(c: Ctx, n: number, x: number, y: number, w: number, turn = 0, alpha = 1): void {
  const h = w / CARD_FACE_ASPECT;
  let face = faces.get(n);
  if (face === undefined) {
    const m = actionCanvas(192, Math.round(192 / CARD_FACE_ASPECT));
    if (m) paintCardFace(m.ctx, n, m.canvas.width, m.canvas.height);
    face = m?.canvas ?? null;
    faces.set(n, face);
  }
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.fillStyle = "rgba(0,0,0,.34)";
  c.beginPath();
  c.roundRect(-w / 2 + 1, -h / 2 + 3, w, h, w * 0.1);
  c.fill();
  if (face) c.drawImage(face, -w / 2, -h / 2, w, h);
  else {
    c.translate(-w / 2, -h / 2);
    paintCardFace(c, n, w, h);
  }
  c.restore();
}

/** The newest event that fits. */
function latest(s: HmState, fits: (e: HmEvent) => boolean): HmEvent | undefined {
  for (let i = s.ev.length - 1; i >= 0; i--) if (fits(s.ev[i]!)) return s.ev[i];
  return undefined;
}

/** Where card `e` of `k` lies in a tray. */
function place(lane: number, e: number, k: number, jam: boolean): [x: number, y: number, turn: number] {
  const step = k > 1 ? Math.min(22, 34 / (k - 1)) : 0;
  const o = e - (k - 1) / 2;
  return [hmLaneX(lane) + o * step, TRAY_Y - 4 + e * 4 + (jam ? (e % 2 ? 6 : -4) : 0), jam ? (e - 1) * 0.22 : o * 0.05];
}

function felt(c: Ctx, red = 0): void {
  const img = actionImage("hitme/felt");
  if (img) c.drawImage(img, ...FELT);
  else {
    c.fillStyle = "#084c33";
    c.fillRect(0, 0, HM_W, 470);
  }
  if (red > 0.01) {
    const alt = actionImage("hitme/feltred");
    const was = c.globalAlpha;
    c.globalAlpha = was * red;
    if (alt) c.drawImage(alt, ...FELT);
    c.globalAlpha = was;
  }
  // The four lanes, faintly lit towards the guns.
  const g = c.createLinearGradient(0, 0, 0, HM_LINE);
  g.addColorStop(0, "rgba(255,220,130,0)");
  g.addColorStop(1, "rgba(255,214,110,.13)");
  c.fillStyle = g;
  for (let q = 0; q < HM_LANES; q++) c.fillRect(q * HM_LANE + 5, 0, HM_LANE - 10, 450);
}

function table(c: Ctx): void {
  const img = actionImage("hitme/table");
  if (img) {
    c.drawImage(img, ...TABLE);
    return;
  }
  c.fillStyle = HITME_FELT;
  c.fillRect(0, 446, HM_W, HM_H - 446);
  c.strokeStyle = "#d8a03c";
  c.lineWidth = 2;
  for (let q = 0; q < HM_LANES; q++) c.strokeRect(q * HM_LANE + 4, 454, HM_LANE - 8, 146);
}

/** The table is lost: the felt past the world's edges turns red with the one inside it (once it is part of the way there). */
function hitmeRed(): boolean {
  const end = roundEndNow("hitme");
  return Boolean(end && end.outcome.result !== "win" && (end.phase !== "finish" || roundEndProgress(end, performance.now()) >= 0.12));
}

/** The table past the world's edges, out to the screen's (ArcadeArenaSlot's scene). */
export function hitmeScene(c: Ctx, view: ArenaSceneView): void {
  c.fillStyle = HITME_BG;
  c.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  felt(c, hitmeRed() ? 1 : 0);
  c.fillStyle = HITME_FELT;
  c.fillRect(view.left, 460, view.right - view.left, Math.max(0, view.bottom - 460));
  table(c);
  const [x, , w] = FELT;
  for (const [edge, dir] of [[x, 1], [x + w, -1]] as const) {
    if (dir > 0 ? view.left > edge : view.right < edge) continue;
    const g = c.createLinearGradient(edge, 0, edge + dir * 70, 0);
    g.addColorStop(0, HITME_BG);
    g.addColorStop(1, "rgba(26,10,6,0)");
    c.fillStyle = g;
    c.fillRect(Math.min(edge, edge + dir * 70), view.top, 70, 446 - view.top);
  }
}
export const hitmeSceneKey = (): string => `${actionImage("hitme/felt") ? 1 : 0}${actionImage("hitme/table") ? 1 : 0}${hitmeRed() ? 1 : 0}`;

/** A ship: hits it takes, its place, its lean (radians). */
function ship(c: Ctx, hp: number, x: number, y: number, lean: number): void {
  const img = actionImage("hitme/kit");
  c.save();
  c.translate(x, y);
  if (lean) c.rotate(lean);
  if (img) c.drawImage(img, (hp - 1) * 276, 264, 276, 192, -46, -32, 92, 64);
  else {
    c.fillStyle = hp === 1 ? "#ff3b5c" : hp === 2 ? "#ff8a1f" : "#9a5cff";
    const w = [26, 32, 39][hp - 1]!;
    c.beginPath();
    c.moveTo(0, 24);
    c.lineTo(-w, -8);
    c.lineTo(0, -20);
    c.lineTo(w, -8);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Where a ship is across, and how far it leans into its swing. */
function across(s: HmState, i: number): [x: number, lean: number] {
  const e = s.ships[i]!;
  if (e.to === e.lane) return [hmLaneX(e.lane), 0];
  const p = clamp01((s.y[i]! / 256 - HM_SWING_FROM) / HM_SWING_OVER);
  const soft = p * p * (3 - 2 * p);
  const dir = Math.sign(e.to - e.lane);
  // It leans the way it will go from the moment it is seen.
  return [mix(hmLaneX(e.lane), hmLaneX(e.to), soft), -dir * (p < 1 ? 0.2 + 0.24 * Math.sin(p * Math.PI) : 0)];
}

function ships(c: Ctx, s: HmState, at: Look): void {
  const order = s.ships.map((_, i) => i).filter((i) => s.hp[i]! > 0 && s.y[i]! > HM_TOP * 256).sort((a, b) => s.y[a]! - s.y[b]!);
  // Under the ships: the way a swinging one will go.
  for (const i of order) {
    const e = s.ships[i]!;
    const y = s.y[i]! / 256;
    if (e.to === e.lane || y > HM_SWING_FROM + HM_SWING_OVER * 0.7) continue;
    const a = hmLaneX(e.lane);
    const b = hmLaneX(e.to);
    c.save();
    c.setLineDash([3, 9]);
    c.lineCap = "round";
    c.lineWidth = 3;
    c.strokeStyle = "rgba(255,214,150,.72)";
    if (!at.still) c.lineDashOffset = -at.t * 0.5;
    c.beginPath();
    c.moveTo(a, Math.max(y + 34, 40));
    c.lineTo(a, HM_SWING_FROM);
    c.bezierCurveTo(a, HM_SWING_FROM + 38, b, HM_SWING_FROM + 32, b, HM_SWING_FROM + HM_SWING_OVER + 14);
    c.stroke();
    c.restore();
  }
  for (const i of order) {
    const e = s.ships[i]!;
    const y = s.y[i]! / 256;
    const [x, lean] = across(s, i);
    const danger = ramp(HM_LINE - 110, HM_LINE - 20, y);
    if (danger > 0) litGlow(c, x, y, 58, "#ff2f4a", danger * (at.still ? 0.6 : 0.4 + 0.3 * Math.sin(at.t / 4)));
    // Its shadow on the felt: the lamp hangs over the middle of the table.
    c.fillStyle = "rgba(0,14,8,.42)";
    c.beginPath();
    c.ellipse(x + (x - 195) * 0.05, y + 13, [27, 32, 39][e.hp - 1]!, 13, lean, 0, 6.2832);
    c.fill();
    ship(c, e.hp, x, y, lean);
    // A hit it has already taken: it burns.
    for (let q = 0; q < e.hp - s.hp[i]!; q++) {
      const r = litRand(Math.trunc(at.t / 4) + i * 9 + q);
      const fx = x + (q ? -13 : 14);
      litGlow(c, fx, y - 4, 18, "#ff8a2a", 0.9);
      litGlow(c, fx, y - 4, 7, "#fff0c0", 1);
      if (!at.low) smokePuff(c, litRand(i + q), fx, y - 20, 11, 0.6, 3);
      lit(c, () => sparkle(c, r, fx, y - 4, 6, 15, "#ffc070", 1.2));
    }
    if (s.sh[i]) shield(c, x, y, e.hp, at);
    if (at.more) hits(c, x, y, s.hp[i]!);
  }
}

/** Increase Contrast: the hits it still takes, as white dots under it. */
function hits(c: Ctx, x: number, y: number, n: number): void {
  for (let q = 0; q < n; q++) {
    c.beginPath();
    c.arc(x + (q - (n - 1) / 2) * 9, y + 31, 3, 0, 6.2832);
    c.fillStyle = "#ffffff";
    c.fill();
  }
}

/** Only a 21 breaks it: a gold bubble round the ship. */
function shield(c: Ctx, x: number, y: number, hp: number, at: Look): void {
  const R = [38, 41, 44][hp - 1]!;
  const g = c.createRadialGradient(x, y - 8, R * 0.3, x, y, R);
  g.addColorStop(0, "rgba(255,212,94,.04)");
  g.addColorStop(0.75, "rgba(255,212,94,.16)");
  g.addColorStop(1, "rgba(255,226,140,.5)");
  c.beginPath();
  c.arc(x, y, R, 0, 6.2832);
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = "#ffe08a";
  c.lineWidth = at.more ? 3.4 : 2.2;
  c.stroke();
  litGlow(c, x, y, R * 1.35, "#ffd45e", 0.35);
  c.strokeStyle = "rgba(255,255,255,.75)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, R - 6, -2.5, -1.7);
  c.stroke();
}

/** A gun: `q` is its lit rings (0 to 3), 4 jammed. */
function gun(c: Ctx, lane: number, q: number, kick: number): void {
  const x = hmLaneX(lane);
  const y = 419 + kick;
  const img = actionImage("hitme/kit");
  if (img) c.drawImage(img, q * 168, 0, 168, 264, x - 28, y - 44, 56, 88);
  else {
    c.fillStyle = q === 4 ? "#7a2a35" : "#23211d";
    c.beginPath();
    c.arc(x, 442, 20, 0, 6.2832);
    c.fill();
    c.fillStyle = q && q < 4 ? "#ffd45e" : "#d9c08a";
    c.fillRect(x - 9, 398 + kick, 18, 36);
  }
}

/** The four trays: their cards, their totals, and the guns behind them. */
function trays(c: Ctx, s: HmState, at: Look, view: HitmeView | null, lost: boolean): void {
  const next = hmCard(s, s.at);
  for (let l = 0; l < HM_LANES; l++) {
    const x = hmLaneX(l);
    const jam = s.jam[l]! > 0 || (lost && (l === 0 || l === 2));
    const hand = s.hands[l]!;
    const total = hmTotal(hand);
    const over = !jam && s.lv.warn && hand.length > 0 && next >= 0 && hmTotal([...hand, next]) > 21;
    const aimed = view?.drag?.lane === l;
    if (jam || over) {
      const img = actionImage("hitme/kit");
      const was = c.globalAlpha;
      c.globalAlpha = was * (jam ? 1 : 0.62);
      if (img) c.drawImage(img, 840, 0, 184, 296, x - 46, 453, 92, 148);
      else {
        c.fillStyle = "#6a1628";
        c.fillRect(x - 43, 456, 86, 142);
      }
      c.globalAlpha = was;
    }
    if (aimed) {
      lit(c, () => {
        c.beginPath();
        c.roundRect(x - 43, 456, 86, 142, 3);
        c.fillStyle = jam ? "rgba(255,60,80,.16)" : "rgba(255,212,94,.2)";
        c.fill();
        c.strokeStyle = jam ? "#ff7a86" : "#ffe08a";
        c.lineWidth = 2.6;
        c.stroke();
      });
    }
    const last = s.last[l];
    const age = last ? s.tick - last.t : 1e9;
    if (jam) {
      const show = last?.c ?? [];
      const drop = at.still ? 0 : Math.max(0, 1 - age / 10);
      show.forEach((n, e) => {
        const [cx, cy, turn] = place(l, e, show.length, true);
        card(c, n, cx, cy - drop * 10, CARD_W, turn);
      });
      // The jam running out, round the breech.
      const left = clamp01(s.jam[l]! / HM_JAM);
      if (left > 0) {
        c.beginPath();
        c.arc(x, TOTAL_Y, 8, -1.571, -1.571 + 6.283 * left);
        c.strokeStyle = "#ff9aa6";
        c.lineWidth = 3.4;
        c.lineCap = "round";
        c.stroke();
      }
    } else {
      // A hand just fired goes up in light.
      if (last && age < 22 && !hand.length) {
        const p = age / 22;
        last.c.forEach((n, e) => {
          const [cx, cy, turn] = place(l, e, last.c.length, false);
          card(c, n, cx, cy - p * 26, CARD_W, turn, 1 - p * p);
        });
        words(c, String(last.n), x, TOTAL_Y - p * 8, last.n === 21 ? 25 + 9 * Math.sin(Math.min(1, p * 1.6) * Math.PI) : 25, last.n === 21 ? "#fff3c8" : "#ffd27a", 1 - p);
        litGlow(c, x, TRAY_Y, 70, "#ffd45e", 0.8 * (1 - p));
      }
      const from = latest(s, (e) => e.k === HM_EV.deal && e.lane === l);
      hand.forEach((n, e) => {
        const [cx, cy, turn] = place(l, e, hand.length, false);
        const f = e === hand.length - 1 && from && !at.still ? clamp01((s.tick - from.t + 1) / HM_DEAL_REST) : 1;
        const g = 1 - Math.pow(1 - f, 3);
        card(c, n, mix(HM_DECK.x, cx, g), mix(HM_DECK.y - 40, cy, g), mix(HM_DECK.w, CARD_W, g), turn * g);
      });
      if (hand.length) {
        const p = hmPower(total);
        if (p) litGlow(c, x, TOTAL_Y, 32, AMBER, 0.24 + p * 0.1);
        words(c, String(total), x, TOTAL_Y, 25, p ? "#ffd27a" : "#f2efe2");
      }
    }
    const shot = latest(s, (e) => e.k === HM_EV.beam && e.lane === l);
    const fired = shot ? s.tick - shot.t : 1e9;
    const hot = fired < 16 ? Math.min(3, shot!.n) : hand.length ? hmPower(total) : 0;
    gun(c, l, jam ? 4 : hot, at.still ? 0 : fired < 12 ? 7 * (1 - fired / 12) : 0);
    if (jam && !at.low) {
      const r = litRand(Math.trunc(at.t / 5) + l);
      smokePuff(c, litRand(l + 1), x, 404 - ((at.t * 0.4 + l * 13) % 12), 26, 0.7, 5);
      lit(c, () => sparkle(c, r, x, 416, 12, 34, "#ff7a4a", 1.4));
    }
    const no = latest(s, (e) => e.k === HM_EV.refuse && e.lane === l);
    if (no && s.tick - no.t < 16) {
      c.strokeStyle = litInk("#ff7a86", 1 - (s.tick - no.t) / 16);
      c.lineWidth = 3;
      c.strokeRect(x - 43, 456, 86, 142);
    }
  }
}

function words(c: Ctx, t: string, x: number, y: number, size: number, fill: string, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.font = `900 ${size}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.strokeStyle = "rgba(3,28,18,.75)";
  c.lineWidth = 4;
  c.strokeText(t, x, y);
  c.fillStyle = fill;
  c.fillText(t, x, y);
  c.restore();
}

/** A gun's beam up its lane to `top`. */
function beam(c: Ctx, lane: number, top: number, w: number, colour: string, k: number, at: Look, seed: number): void {
  const x = hmLaneX(lane);
  if (k <= 0) return;
  const g = c.createLinearGradient(x - w * 1.6, 0, x + w * 1.6, 0);
  g.addColorStop(0, litInk(colour, 0));
  g.addColorStop(0.32, litInk(colour, 0.32 * k));
  g.addColorStop(0.5, `rgba(255,255,255,${k.toFixed(3)})`);
  g.addColorStop(0.68, litInk(colour, 0.32 * k));
  g.addColorStop(1, litInk(colour, 0));
  lit(c, () => {
    c.fillStyle = g;
    c.fillRect(x - w * 1.6, top, w * 3.2, MUZZLE - top);
    if (at.low) return;
    const r = litRand(Math.trunc(at.t / 3) + seed);
    for (let e = 0; e < 3; e++) neon(c, boltPts(r, x + (r() - 0.5) * w, MUZZLE, x + (r() - 0.5) * w, top, 0.04, 6), 0.8, colour, 0.7 * k);
  });
  litGlow(c, x, MUZZLE, w * 2.4, "#fff0c0", k);
}

function shots(c: Ctx, s: HmState, at: Look): void {
  for (const e of s.ev) {
    const age = s.tick - e.t;
    if (e.k !== HM_EV.beam || age < 0) continue;
    const full = e.n >= 4;
    const len = full ? 26 : 13;
    if (age < len) beam(c, e.lane, Math.max(0, e.y), full ? 34 : 9 + e.n * 5, full ? "#ffcf5a" : AMBER, 1 - Math.pow(age / len, 2), at, e.t);
  }
}

function moments(c: Ctx, s: HmState, at: Look): void {
  for (const e of s.ev) {
    const age = s.tick - e.t;
    if (age < 0) continue;
    const x = e.id >= 0 && e.id < s.ships.length && e.k !== HM_EV.deal && e.k !== HM_EV.jam ? across(s, e.id)[0] : hmLaneX(e.lane);
    const r = litRand(e.t * 5 + e.k);
    if (e.k === HM_EV.kill && age < 46) blast(c, x, e.y, [30, 36, 46][e.n - 1]!, at.still ? 0.3 : (age + 1) / 46, e.id + 3, at.low);
    if (e.k === HM_EV.dent && age < 18) lit(c, () => sparkle(c, r, x, e.y + 8, at.low ? 8 : 22, 14 + 40 * Math.sqrt(age / 18), "#ffc070", 1.6, 1 - age / 18));
    if ((e.k === HM_EV.block || e.k === HM_EV.shield) && age < 24) {
      const p = age / 24;
      const broke = e.k === HM_EV.shield;
      lit(c, () => {
        haloRing(c, x, e.y, 38 + (broke ? 34 : 9) * Math.sqrt(p), 2.4 * (1 - p), "#ffd45e", 1 - p);
        sparkle(c, r, x, broke ? e.y : e.y + 34, at.low ? 8 : 24, 16 + 44 * Math.sqrt(p), "#ffe6a0", 1.6, 1 - p);
      });
    }
    if (e.k === HM_EV.land && age < 50) {
      const p = at.still ? 0.3 : (age + 1) / 50;
      blast(c, x, HM_LINE, 52, p, e.id, at.low);
      c.fillStyle = `rgba(255,30,50,${(0.2 * (1 - p)).toFixed(3)})`;
      c.fillRect(0, 0, HM_W, 450);
    }
    if (e.k === HM_EV.pack && age < 90) {
      // A fresh pack: whoever is counting starts again.
      words(c, "New pack", 78, 668, 17, "#fff3c8", at.still ? 1 : Math.min(1, (90 - age) / 24));
    }
  }
}

/** The card in hand and the ones after it. */
function deck(c: Ctx, s: HmState, at: Look, view: HitmeView | null): void {
  for (let q = s.lv.ahead; q >= 1; q--) if (hmCard(s, s.at + q) >= 0) card(c, hmCard(s, s.at + q), 206 + q * 44, HM_DECK.y + 6, 42, 0.1);
  if (hmCard(s, s.at) < 0) return;
  const d = view?.drag;
  const dealt = latest(s, (e) => e.k === HM_EV.deal);
  const up = dealt && !at.still ? clamp01((s.tick - dealt.t) / HM_DEAL_REST) : 1;
  const w = mix(42, HM_DECK.w, up);
  if (d) litGlow(c, d.x, d.y, 70, "#ffd45e", 0.4);
  card(c, hmCard(s, s.at), d ? d.x : mix(250, HM_DECK.x, up), d ? d.y : HM_DECK.y, d ? HM_DECK.w : w, d ? clamp01(Math.abs(d.x - HM_DECK.x) / 260) * Math.sign(d.x - HM_DECK.x) * 0.24 : 0.1 * (1 - up));
}

/** Cards left in the pack being dealt. */
const packLeft = (s: HmState): number => (s.at >= s.cards.length ? 0 : 52 - (s.at % 52));

function readout(c: Ctx, s: HmState, all: boolean): void {
  const n = all ? s.ships.length : s.killed;
  noteHud({ label: "Ships", value: `${n} of ${s.ships.length}`, main: true });
  noteHud({ label: "Ships by a 21", value: `${Math.min(s.by21, s.lv.goal)} of ${s.lv.goal}` });
  noteHud({ label: "Lives", value: `${s.lives} of ${s.lv.lives}` });
  noteHud({ label: "Cards left in the pack", value: String(packLeft(s)) });
  if (!hudInWorld()) return;
  // The top of the felt, darker, so a ship coming in never hides the lives or the count.
  const dark = c.createLinearGradient(0, -40, 0, 46);
  dark.addColorStop(0, "rgba(2,18,11,.9)");
  dark.addColorStop(0.72, "rgba(2,18,11,.66)");
  dark.addColorStop(1, "rgba(2,18,11,0)");
  c.fillStyle = dark;
  c.fillRect(-60, -40, HM_W + 120, 86);
  const y = 18;
  for (let k = 0; k < s.lv.lives; k++) {
    const x = 20 + k * 20;
    c.beginPath();
    c.moveTo(x, y - 9);
    c.quadraticCurveTo(x + 4, y - 6.4, x + 7.4, y - 6.4);
    c.lineTo(x + 7.4, y);
    c.quadraticCurveTo(x + 6.6, y + 6, x, y + 9.4);
    c.quadraticCurveTo(x - 6.6, y + 6, x - 7.4, y);
    c.lineTo(x - 7.4, y - 6.4);
    c.quadraticCurveTo(x - 4, y - 6.4, x, y - 9);
    c.closePath();
    c.fillStyle = k < s.lives ? "#ffc94a" : "rgba(2,18,11,.6)";
    c.fill();
    c.strokeStyle = k < s.lives ? "rgba(70,40,0,.65)" : "rgba(220,200,150,.6)";
    c.lineWidth = 1.2;
    c.stroke();
  }
  const m = s.ships.length;
  const step = Math.min(8, 190 / m);
  for (let k = 0; k < m; k++) {
    c.beginPath();
    c.arc(378 - (m - 1 - k) * step, y, Math.min(2.7, step * 0.42), 0, 6.2832);
    c.fillStyle = k < n ? "#ff5a78" : "rgba(226,214,170,.42)";
    c.fill();
  }
  // What is left of the pack's 52, for whoever counts, and whether another one follows.
  words(c, `${packLeft(s)} left`, 348, HM_DECK.y - 2, 15, "#cfeadb");
  words(c, s.at >= (HM_PACKS - 1) * 52 ? "last pack" : `${HM_PACKS - 1 - Math.trunc(s.at / 52)} more pack`, 348, HM_DECK.y + 16, 12, s.at >= (HM_PACKS - 1) * 52 ? "#ffd27a" : "#cfeadb");
}

/** The four guns fire together and what is left on the table goes up. */
function winFinish(c: Ctx, at: Look, p: number): void {
  const t = p * (HITME_WIN_MS / 1000);
  const spots = [[0, 150, 46], [2, 130, 58], [3, 210, 46], [1, 250, 64], [2, 60, 40], [0, 60, 38], [3, 90, 40], [1, 110, 44]] as const;
  for (let l = 0; l < HM_LANES; l++) {
    const from = 0.08 + l * 0.12;
    const k = at.still ? 0.8 : clamp01((t - from) * 9) * (1 - ramp(2.1, 2.9, t));
    beam(c, l, 0, l === 2 ? 40 : 26, l === 2 ? "#ffcf5a" : AMBER, k, at, l * 7);
  }
  spots.forEach(([l, y, R], q) => {
    if (at.still && q > 3) return;
    blast(c, hmLaneX(l), y, R, at.still ? 0.28 : (t - 0.28 - q * 0.17) / 2, q + 3, at.low);
  });
  litGlow(c, 195, 130, 320, "#ffb050", 0.3 * (1 - ramp(2.2, 3.2, t)));
}

/** One frame of the world, 390 by 720 px, on a canvas of `size`. */
export function drawHitme(c: Ctx, s: HmState, size: CanvasSize, view: HitmeView | null = null, outcome: { p: number; outcome: RoundOutcome } | null = null): void {
  preloadActionArt("hitme");
  actionImage("onebolt/fire");
  const still = reducedMotion();
  const end = outcome ? { p: outcome.p, win: outcome.outcome.result === "win" } : null;
  const at: Look = { t: still ? 0 : outcome ? performance.now() / 16.667 : s.tick, low: arcadeReducedEffects(), still, more: prefersMoreContrast(), end };
  const loss = Boolean(end && !end.win);
  c.save();
  c.scale(size.width / HM_W, size.height / HM_H);
  c.beginPath();
  c.rect(0, 0, HM_W, HM_H);
  c.clip();
  const hit = s.ev.find((e) => e.k === HM_EV.land && s.tick - e.t < 9);
  if (hit && !still && !at.low) c.translate(((s.tick * 7) % 7) - 3, ((s.tick * 11) % 5) - 2);
  felt(c, loss ? ramp(0, 0.25, end!.p) : 0);
  if (end?.win) winFinish(c, at, end.p);
  else {
    ships(c, s, at);
    shots(c, s, at);
  }
  table(c);
  trays(c, s, at, view, loss && s.ended === 2);
  if (!end?.win) moments(c, s, at);
  if (loss && s.ended === 2) {
    // The ship that got through takes its gun with it, and the ones beside it go.
    const over = latest(s, (e) => e.k === HM_EV.land)?.lane ?? 1;
    const t = end!.p * (HITME_LOSS_MS / 1000);
    const near = [over, (over + 2) % 4, (over + 3) % 4] as const;
    near.forEach((l, q) => blast(c, hmLaneX(l), 420 + q * 8, [74, 44, 34][q]!, still ? 0.3 : (t - q * 0.28) / 2.2, q * 4 + 3, at.low));
    litGlow(c, hmLaneX(over), 420, 260, "#ff5a2a", 0.5 * (1 - ramp(1.4, 2.6, t)));
  }
  if (!s.ended) deck(c, s, at, view);
  else if (hmCard(s, s.at) >= 0) card(c, hmCard(s, s.at), HM_DECK.x, HM_DECK.y, HM_DECK.w);
  readout(c, s, Boolean(end?.win) && s.landed === 0);
  c.restore();
}

/** Its place among the arcade effects: the picture draws its own, so none are added. */
// A ship that lands is the miss, at the foot of its lane.
export const HITME_FX: ArcadeFxSpec<HmState> = { game: "hitme", world: "cards", width: HM_W, height: HM_H, shake: false, edgeGlow: false, events: [], misses: [{ count: (s) => -s.lives, at: (s) => { const e = s.ev.filter((v) => v.k === HM_EV.land).pop(); return e ? { x: hmLaneX(e.lane), y: HM_LINE } : null; } }] };

const games = new Map<string, ArcadeGame<HmState, ArcadeInputEvent | null>>();
/** The game with its picture; `view` is what the thumb holds (one a stage). */
export function hitmeArtGame(level?: unknown, rev: number = HIT_REV, view: HitmeView | null = null): ArcadeGame<HmState, ArcadeInputEvent | null> {
  const key = `${rev}:${String(level ?? "")}`;
  const kept = view ? undefined : games.get(key);
  if (kept) return kept;
  const g: ArcadeGame<HmState, ArcadeInputEvent | null> = {
    ...hitmeGameFor(level, rev),
    draw: withArcadeFx(HITME_FX, (ctx, s, size) => {
      const end = s.ended ? roundEndNow("hitme") : null;
      drawHitme(ctx, s, size, view, end ? { p: end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1, outcome: end.outcome } : null);
    }),
  };
  if (!view) games.set(key, g);
  return g;
}
export const hitmeEndHoldMs = (s: HmState): number => (s.ended === 1 ? 700 : 900);

/**
 * Return to Sender's look on senderRev 3 (1 Jan 2027; docs/arcade-standard/sender.md, "Rev 3"): the signed sky, ships, domes and finishes
 * (senderPieces.renderer.ts) with a well that can be read at a glance when it holds several:
 *
 *  - each missile has a lane of its own, and the one that goes next is always the one on the outside;
 *  - only that one is at full light and has a line, the well's heart takes its colour and only its ship is ringed; the rest wait dimmer;
 *  - dots over the well say what comes after it, and turn gold as the volley goes home;
 *  - three marks close round a missile, one a lap: a closed gold ring is a heavy shot, the one that goes through steel;
 *  - while the thumb is off, the rim runs down the blink in white.
 *
 * Display only: drawn from the state alone. The bounds rule: a ship is drawn on its own circle, a missile's body within 2 px of its own, the
 * well's ring is its reach and a dome its half circle; trails, light, marks and steel reach past them and never count as a touch.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { prefersMoreContrast } from "@/lib/motion";
import { roundEndNow } from "@/lib/roundEnd/moment";

import { actionArtVersion, actionSheet, countDots, fireball, lightRing, sparks, tail, vignette, type Pt } from "./actionLook.renderer";
import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import type { CanvasSize } from "./engine";
import { additive, clamp01, easeIn, easeOut, glow, hash, JZ_FONT, lerp, radial, rgba, screenScale, screenScaleY, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { finishAt, GOLD, hue, mark, PALE, paintDome, paintFinish, paintMissile, paintShip, paintSky, RED, SENDER_YELLOW } from "./senderPieces.renderer";
import {
  SENDER_BLINK, VOLLEY_HEAVY, VOLLEY_REACH, VOLLEY_READY, VOLLEY_SHIP_R, VOLLEY_TURN, volleyAim, volleyFront, volleyHeading, volleyMissileR, volleyShipOf, type VolleyAim, type VolleyMissile, type VolleyMoment, type VolleyShip, type VolleyState,
} from "./senderVolley";
import { VOLLEY_LEVELS } from "./senderVolleyLevels";

const W = 390;
const H = 780;
const U = 256;
const DOME_Y = 744;
const DOME_R = 40;
const domeAt = (k: number): number => 75 + k * 120;
/** Gold for one thing: this shot is going home. */
const HOME: Rgb = [255, 222, 110];
const WHITE: Rgb = [255, 255, 255];
const laps = (m: Pick<VolleyMissile, "swept">): number => m.swept / VOLLEY_TURN;
const lastOf = <T,>(list: readonly T[], is: (v: T) => boolean): T | undefined => {
  for (let i = list.length - 1; i >= 0; i--) if (is(list[i]!)) return list[i];
  return undefined;
};
const radians = (a: number): number => (a / 65536) * TAU;

/* ============================== The well ============================== */

function paintWell(c: Ctx, s: VolleyState, front: VolleyMissile | undefined, still: boolean, low: boolean): void {
  const w = s.well;
  if (!w) return;
  const x = w.x / U;
  const y = w.y / U;
  const R = VOLLEY_REACH;
  const born = lastOf(s.moments, (m) => m.k === "well");
  const open = still ? 1 : easeOut((born ? s.tick - born.t : 99) / 9);
  const sky = actionSheet("sender/sky");
  if (sky && !low && open > 0.5) {
    // The sky bent and turned inside the ring.
    c.save();
    c.beginPath();
    c.arc(x, y, R * open, 0, TAU);
    c.clip();
    for (let q = 4; q > 0; q--) {
      const k = 1 + 0.5 * (1 - q / 4.5) ** 1.5;
      c.save();
      if (q < 4) {
        c.beginPath();
        c.arc(x, y, (R * q) / 4, 0, TAU);
        c.clip();
      }
      c.translate(x, y);
      c.rotate((1 - q / 4.5) * 1.2);
      c.scale(k, k);
      c.translate(-x, -y);
      c.drawImage(sky, 0, 0, W, H);
      c.restore();
    }
    c.restore();
  }
  c.beginPath();
  c.arc(x, y, R * open, 0, TAU);
  c.fillStyle = radial(c, x, y, 0, R * open, [[0, "rgba(1,14,14,0.6)"], [0.8, "rgba(1,14,14,0.7)"], [1, "rgba(1,14,14,0.35)"]]);
  c.fill();
  const turn = still ? 0 : (s.clock / U / 26) * (w.dir || 1);
  const heart = front ? hue(front.colour) : null;
  additive(c, true);
  glow(c, x, y, R * 1.2 * open, GOLD, w.off ? 0.08 : 0.2);
  c.lineCap = "round";
  // Fewer streaks the more it holds, so what swings in it stays clear.
  for (let q = 0; q < Math.max(6, (low ? 10 : 22) - s.held.length * 5); q++) {
    const r = (28 + hash(41, q) * 70) * open;
    const from = hash(42, q) * TAU + turn * (60 / (r + 20));
    c.beginPath();
    c.arc(x, y, r, from, from + 0.7 + 22 / (r + 8));
    c.strokeStyle = rgba([255, 207, 112], 0.06 + hash(43, q) * 0.14);
    c.lineWidth = 0.6 + hash(44, q) * 1.6;
    c.stroke();
  }
  const left = clamp01(1 - w.strain / (VOLLEY_LEVELS[s.level].hold * U));
  const ending = left < 0.28;
  const late = ending ? (still ? 1 : 0.5 + 0.5 * Math.sin(s.tick / 2.4)) : 0;
  if (w.off) {
    // The thumb is off: the rim runs down the blink. Back before it is gone and the rest stay.
    const time = clamp01(1 - (s.tick - w.off) / SENDER_BLINK);
    c.beginPath();
    c.arc(x, y, R, -Math.PI / 2 - Math.PI * time, -Math.PI / 2 + Math.PI * time);
    c.strokeStyle = "rgba(255,255,255,0.95)";
    c.lineWidth = 4;
    c.stroke();
    lightRing(c, x, y, R * open, 0.7, PALE, 0.4);
  } else lightRing(c, x, y, R * open, ending ? 1.6 + 1.4 * late : 1.3, ending ? [255, 70, 50] : GOLD, 0.85);
  // The heart is the colour of the one that goes next.
  glow(c, x, y, 30, heart ?? PALE, 0.9);
  additive(c, false);
  c.beginPath();
  c.arc(x, y, 9, 0, TAU);
  c.fillStyle = heart ? rgba(heart, 1) : "#fff6dc";
  c.fill();
  c.strokeStyle = "#fff6dc";
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  c.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * left);
  c.strokeStyle = ending ? rgba([255, 130, 90], 0.6 + 0.4 * late) : "#ffdf94";
  c.lineWidth = 3.4;
  c.stroke();
}

/** What comes next, over the well: gold for the ones already home, then the front one large, then the rest in order. */
function paintOrder(c: Ctx, s: VolleyState, front: VolleyMissile | undefined, marks: boolean): void {
  const w = s.well;
  if (!w || !s.held.length) return;
  const v = lastOf(s.volleys, (q) => q.well === w.id && !q.lost);
  const held = front ? [front, ...s.held.filter((m) => m !== front)] : s.held;
  const list: { rgb: Rgb; big: boolean; colour: number }[] = [
    ...Array.from({ length: v?.home ?? 0 }, () => ({ rgb: HOME, big: false, colour: -1 })),
    ...held.map((m, i) => ({ rgb: hue(m.colour), big: i === 0, colour: m.colour })),
  ];
  if (list.length < 2) return;
  const y = w.y / U - VOLLEY_REACH - 15;
  const x0 = w.x / U - (list.length - 1) * 10;
  list.forEach((d, i) => {
    c.beginPath();
    c.arc(x0 + i * 20, y, d.big ? 7.5 : 5, 0, TAU);
    c.strokeStyle = "rgba(1,10,7,0.85)";
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = rgba(d.rgb, 1);
    c.fill();
    if (d.big) {
      c.strokeStyle = "#ffffff";
      c.lineWidth = 2;
      c.stroke();
    }
    if (marks && d.colour >= 0) mark(c, x0 + i * 20, y, d.colour, 0.75);
  });
}

/** One mark a lap round a missile. All three make a whole ring, gold: a heavy shot. */
function paintLaps(c: Ctx, m: VolleyMissile, x: number, y: number, bright: number, size: number): void {
  const r = (volleyMissileR(m) + 6) * size;
  const heavy = m.swept >= VOLLEY_HEAVY;
  if (heavy) {
    additive(c, true);
    glow(c, x, y, 34 * size, HOME, 0.75 * bright);
    additive(c, false);
  }
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 3 + 0.14;
    const b = a + TAU / 3 - 0.28;
    const k = clamp01(laps(m) - i);
    c.beginPath();
    c.arc(x, y, r, a, b);
    c.strokeStyle = `rgba(255,255,255,${(0.22 * bright).toFixed(3)})`;
    c.lineWidth = 1.4;
    c.stroke();
    if (k <= 0) continue;
    c.beginPath();
    c.arc(x, y, r, a, a + (b - a) * k);
    c.strokeStyle = rgba(heavy ? HOME : [255, 236, 190], bright);
    c.lineWidth = heavy ? 3.6 : 2.6;
    c.stroke();
  }
}

/* ============================== The missiles ============================== */

function heldTrack(s: VolleyState, m: VolleyMissile): Pt[] {
  const w = s.well;
  const out: Pt[] = [];
  if (w) {
    const th = (m.th / VOLLEY_TURN) * TAU;
    for (let t = Math.min(0.9 + 0.45 * laps(m), laps(m) * TAU, 2.2); t > 0.04; t -= 0.12) out.push([(w.x + Math.cos(th - w.dir * t) * m.r) / U, (w.y + Math.sin(th - w.dir * t) * m.r) / U]);
  }
  out.push([m.x / U, m.y / U]);
  return out;
}
function flownTrack(m: VolleyMissile, long: number): Pt[] {
  const a = radians(m.angle);
  const out: Pt[] = [];
  for (let t = long; t > 0; t -= 9) out.push([m.x / U - Math.cos(a) * t, m.y / U - Math.sin(a) * t]);
  out.push([m.x / U, m.y / U]);
  return out;
}
/** How a thrown one is drawn: brighter and longer the more laps it had. */
const power = (m: VolleyMissile): number => Math.min(3, Math.floor(laps(m)));

/**
 * The front missile's line: the way it would leave now. White while it goes nowhere useful; on Easy and Normal gold, with a gold ring
 * round its ship, while it would go home and go through. It always stops short of a ship.
 */
function paintLine(c: Ctx, s: VolleyState, m: VolleyMissile, go: VolleyAim, gold: boolean): void {
  const a = radians(go.angle);
  const x = m.x / U;
  const y = m.y / U;
  let far = VOLLEY_LEVELS[s.level].line;
  for (const q of s.ships) {
    const [dx, dy] = [q.x / U - x, q.y / U - y];
    const along = dx * Math.cos(a) + dy * Math.sin(a);
    if (along > 0 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < VOLLEY_SHIP_R[q.kind]) far = Math.min(far, (along - VOLLEY_SHIP_R[q.kind]) * 0.6);
  }
  if (far < 12) return;
  const from = volleyMissileR(m) + 9;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from);
  c.lineTo(x + Math.cos(a) * (from + far), y + Math.sin(a) * (from + far));
  c.strokeStyle = "rgba(1,10,7,0.7)";
  c.lineWidth = gold ? 9 : 6.5;
  c.stroke();
  c.strokeStyle = gold ? rgba(HOME, 1) : "rgba(255,255,255,0.9)";
  c.lineWidth = gold ? 5 : 3;
  c.stroke();
}

/* ============================== The ships and the city ============================== */

function paintRing(c: Ctx, q: VolleyShip, rgb: Rgb, w: number): void {
  c.beginPath();
  c.arc(q.x / U, q.y / U, VOLLEY_SHIP_R[q.kind] + 9, 0, TAU);
  c.strokeStyle = "rgba(1,10,7,0.6)";
  c.lineWidth = w + 3;
  c.stroke();
  c.strokeStyle = rgba(rgb, 1);
  c.lineWidth = w;
  c.stroke();
}
function paintToughness(c: Ctx, q: VolleyShip): void {
  const r = VOLLEY_SHIP_R[q.kind];
  const x = q.x / U;
  const y = q.y / U;
  if (q.armour) {
    // Steel plates across the ship's front. Only a heavy shot goes through.
    c.lineCap = "butt";
    for (const [w, ink] of [[8, "rgba(3,12,12,0.85)"], [4.6, "#c8d4e6"], [1.4, "#ffffff"]] as const) {
      c.strokeStyle = ink;
      c.lineWidth = w;
      for (let k = 0; k < q.armour; k++) {
        c.beginPath();
        c.arc(x, y, r + 3, Math.PI * (k ? 0.53 : 0.14), Math.PI * (k ? 0.86 : 0.47));
        c.stroke();
      }
    }
  }
  if (q.hp >= q.most && q.kind !== "flag") return;
  const bw = q.kind === "flag" ? 13 : 9;
  const x0 = x - (q.most * bw + (q.most - 1) * 3) / 2;
  for (let k = 0; k < q.most; k++) {
    c.fillStyle = "rgba(3,16,11,0.8)";
    c.fillRect(x0 + k * (bw + 3) - 1, y - r - 17, bw + 2, 5);
    c.fillStyle = k < q.hp ? rgba(hue(q.plan.colour), 1) : "rgba(190,205,180,0.35)";
    c.fillRect(x0 + k * (bw + 3), y - r - 16, bw, 3);
  }
}

/** How soon something lands on each dome, ticks (Infinity: nothing within a second). */
function comingDown(s: VolleyState): number[] {
  const soon = [Infinity, Infinity, Infinity];
  for (const m of [...s.falling, ...s.shots]) {
    const a = radians(m.angle);
    const fall = Math.sin(a) * m.speed;
    if (fall <= 0) continue;
    const t = ((DOME_Y - 24) * U - m.y) / fall;
    const x = (m.x + Math.cos(a) * m.speed * t) / U;
    for (let k = 0; k < 3; k++) if (t < 60 && Math.abs(x - domeAt(k)) < DOME_R) soon[k] = Math.min(soon[k]!, Math.max(0, t));
  }
  return soon;
}

/* ============================== What is said and what goes bang ============================== */

function paintWords(c: Ctx, text: string, x: number, y: number, px: number, rgb: Rgb, a: number, grow = 1): void {
  if (a <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(grow, grow);
  c.globalAlpha *= a;
  c.font = `850 ${px}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.strokeStyle = "rgba(1,12,10,0.9)";
  c.lineWidth = px * 0.27;
  c.strokeText(text, 0, 0);
  c.fillStyle = rgba(rgb, 1);
  c.fillText(text, 0, 0);
  c.restore();
}

function paintMoment(c: Ctx, m: VolleyMoment, age: number, still: boolean, low: boolean): void {
  const x = m.x / U;
  const y = m.y / U;
  if (m.k === "chain" && age < 46) return paintWords(c, `${m.n} of ${m.of} home`, Math.max(70, Math.min(W - 70, x)), y + 4, 19, HOME, 1 - span(age, 28, 46), still ? 1 : 0.8 + 0.2 * easeOut(age / 8));
  if (m.k === "snap" && age < 40) paintWords(c, "Snapped", Math.max(60, Math.min(W - 60, x)), Math.max(260, y - 118), 20, RED, 1 - span(age, 24, 40));
  if (still) return;
  const ring = (r: number, w: number, rgb: Rgb, a: number) => {
    additive(c, true);
    lightRing(c, x, y, r, w, rgb, a);
    additive(c, false);
  };
  const fly = (n: number, reach: number, k: number, rgb: Rgb, w: number) => {
    additive(c, true);
    sparks(c, x, y, low ? Math.ceil(n / 2) : n, reach, k, rgb, 1 - k, m.t, w);
    additive(c, false);
  };
  if (m.k === "sunk" && age < 56) {
    const big = m.kind === "flag" ? 74 : 40;
    fireball(c, x, y, big, (age + 1) / 56, m.t);
    // Returned to sender: a gold ring rolls out of the fire.
    if (m.own) ring(big * 0.6 + big * 1.5 * easeOut(age / 40), 2.6, [255, 201, 74], 1 - span(age, 14, 44));
  } else if ((m.k === "hit" || m.k === "burst" || m.k === "strip") && age < 30) {
    fireball(c, x, y, m.k === "burst" ? 15 : 22, (age + 1) / 30, m.t);
    if (m.k === "strip") fly(26, 76, (age + 1) / 30, [214, 226, 245], 2.4);
  } else if (m.k === "armour" && age < 26) {
    const k = (age + 1) / 26;
    ring(8 + 20 * easeOut(k), 1.8, [200, 214, 240], 1 - k);
    fly(14, 46, k, [225, 235, 255], 1.5);
  } else if ((m.k === "crack" || m.k === "dome") && age < 60) {
    fireball(c, x, y - (m.k === "crack" ? 32 : 14), m.k === "crack" ? 24 : 46, (age + 1) / 60, m.t + m.n);
    additive(c, true);
    lightRing(c, x, y - 16, 20 + 70 * easeOut(age / 50), 2, [255, 110, 70], 1 - span(age, 8, 50));
    additive(c, false);
  } else if (m.k === "throw" && age < 18) {
    const k = (age + 1) / 18;
    ring(8 + (m.heavy ? 44 : 26) * easeOut(k), m.heavy ? 2.6 : 1.6, m.heavy ? HOME : hue(m.colour ?? 0), 1 - k);
  } else if (m.k === "blink" && age < 16) {
    const k = (age + 1) / 16;
    ring(VOLLEY_REACH - 10 * (1 - easeOut(k)), 2.4, GOLD, 1 - k);
  } else if (m.k === "lift" && age < 22) {
    const k = (age + 1) / 22;
    ring(VOLLEY_REACH + 26 * easeOut(k), 1.6, GOLD, 0.9 * (1 - k));
  } else if (m.k === "snap" && age < 40) {
    const k = (age + 1) / 40;
    ring(VOLLEY_REACH * (1 - easeIn(k)), 2.4, [255, 100, 70], 1 - k);
    fly(34, 100, k, [255, 170, 110], 1.8);
  } else if (m.k === "catch" && age < 16) ring(10 + 18 * easeOut(age / 16), 1.4, hue(m.colour ?? 0), 1 - age / 16);
  else if (m.k === "wide" && age < 16) {
    additive(c, true);
    glow(c, x, y, 26, hue(m.n), 0.8 * (1 - age / 16));
    additive(c, false);
  }
}

/** Ticks a full house is on the screen: as long as its slow motion and a little after. */
const FULL_SHOW = 150;
/** The full house: the sky goes down, each one's way home is drawn again in its own colour, and the city sends up its lights. */
function paintFull(c: Ctx, s: VolleyState, f: VolleyMoment, still: boolean, low: boolean): void {
  const age = ((s.tick - f.t) * 1000) / 60;
  const paths = f.paths ?? [];
  const n = paths.length;
  const a = 1 - span(age, 1900, 2500);
  // Dimmed round the moment, and gone by the sky's own edges: on a short phone the scene carries on past them.
  const dim = 0.72 * Math.min(span(age, 0, 120), a);
  c.save();
  c.translate(W / 2, 350);
  c.scale(1, 2.1);
  const dark = c.createRadialGradient(0, 0, 0, 0, 0, W / 2);
  for (const [at, k] of [[0, 1], [0.55, 0.9], [0.8, 0.5], [1, 0]] as const) dark.addColorStop(at, `rgba(0,8,8,${(dim * k).toFixed(3)})`);
  c.fillStyle = dark;
  c.fillRect(-W / 2, -350 / 2.1, W, H / 2.1);
  c.restore();
  additive(c, true);
  const from = { x: f.x / U, y: f.y / U };
  paths.forEach((p, j) => {
    const k = still ? 1 : easeOut((age - 90 - j * 110) / 260);
    if (k <= 0) return;
    const [px, py] = [p.x / U, p.y / U];
    const [mx, my] = [(from.x + px) / 2 + (px < from.x ? -1 : 1) * 46, (from.y + py) / 2];
    const pts: Pt[] = [];
    for (let t = 0; t <= k + 0.001; t += 0.05) pts.push([lerp(lerp(from.x, mx, t), lerp(mx, px, t), t), lerp(lerp(from.y, my, t), lerp(my, py, t), t)]);
    tail(c, pts, 13, hue(p.colour), 1.9 * a, low);
    if (k <= 0.96) return;
    const late = age - 350 - j * 110;
    glow(c, px, py, 120, hue(p.colour), 0.8 * a);
    lightRing(c, px, py, still ? 60 : 24 + 70 * easeOut(late / 700), 3, HOME, a * (1 - 0.6 * span(late, 200, 900)));
    if (!still) sparks(c, px, py, low ? 10 : 22, 96, clamp01(late / 800), hue(p.colour), a * (1 - 0.7 * span(late, 300, 1000)), j * 7 + 3, 2.2);
  });
  const big = age - 90 - n * 110;
  for (let k = 0; k < 3; k++) {
    if (!s.domes[k]) continue;
    glow(c, domeAt(k), DOME_Y - 18, 80, [255, 226, 96], 0.75 * a * span(age, 400, 700));
    if (still) continue;
    const up = age - 500 - k * 160;
    const y = 690 - 150 * easeOut(up / 420);
    if (up > 0 && up < 420) glow(c, domeAt(k), y, 16, HOME, 0.9);
    else if (up > 0) sparks(c, domeAt(k), y, low ? 14 : 30, 62, clamp01((up - 420) / 620), k === 1 ? HOME : [214, 255, 140], a * (1 - span(up, 760, 1240)), k + 50, 2);
  }
  if (!still) for (const late of [0, 130, 260]) if (big > late) lightRing(c, W / 2, 350, 40 + 330 * easeOut((big - late) / 900), 3.4, HOME, a * (1 - span(big - late, 200, 900)));
  glow(c, W / 2, 350, 260, HOME, 0.35 * a * clamp01(big / 120));
  additive(c, false);
  if (big <= 0) return;
  paintWords(c, "Full house!", W / 2, 338, 54, HOME, a, still ? 1 : 0.6 + 0.4 * easeOut(big / 220));
  paintWords(c, `All ${n} back where they came from`, W / 2, 384, 17, WHITE, a * span(big, 140, 300));
}

/* ============================== The first volleys' words ============================== */

let hints = false;
/** The live stage alone turns the words on, for a player who has not yet learned the blink; replays and stills never show them. */
export function volleyHints(on: boolean): void {
  hints = on;
}
export function volleyHint(s: VolleyState, front: VolleyMissile | undefined): readonly [string, string] | null {
  if (s.ended || s.blinks > 1 || s.wave < 0 || s.wave > 2 || s.slow) return null;
  if (!s.well) return s.falling.some((m) => m.y > 200 * U) ? ["Hold your thumb under them", "The well opens above it"] : null;
  if (!s.held.length || s.well.off) return null;
  if (!front || front.swept < VOLLEY_READY) return ["Keep holding", "It swings faster every lap"];
  return [VOLLEY_LEVELS[s.level].gold ? "Blink when the line turns gold" : "Blink as the line passes its ship", "Thumb off and straight back on throws one"];
}

/* ============================== One frame ============================== */

export function drawVolleyWorld(ctx: CanvasRenderingContext2D, s: VolleyState, size: CanvasSize): void {
  const c = ctx;
  const still = reducedMotion() || Boolean(roundEndNow("sender")?.still);
  const low = arcadeReducedEffects();
  const marks = prefersMoreContrast();
  const p = s.ended ? finishAt(c, s, still) : 0;
  const lost = s.ended === 2;
  const gold = VOLLEY_LEVELS[s.level].gold;
  c.save();
  c.scale(size.width / W, size.height / H);
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  const sx = screenScale(c);
  const sy = screenScaleY(c);
  const sky = (dusk: boolean) => (g: Ctx) => {
    paintSky(g, dusk);
    vignette(g, 0, 0, W, H, W, H, 0.34);
  };
  deviceLayer(c, `sender:${actionArtVersion()}`, sky(false));
  if (lost) deviceLayer(c, `sender-dusk:${actionArtVersion()}`, sky(true), still ? 1 : span(p, 0, 0.2));

  const front = volleyFront(s) ?? s.held[0];
  if (!lost) paintWell(c, s, front, still, low);
  const go = front && s.well && !s.well.off && front.swept >= VOLLEY_READY && !s.ended ? volleyAim(s, front, s.well.dir) : null;
  // Gold is a promise that it goes down, so never while its ship wears steel this shot would not get through.
  const home = Boolean(gold && go?.home && !(go.ship!.armour && front!.swept < VOLLEY_HEAVY));

  additive(c, true);
  for (const m of s.falling) {
    tail(c, flownTrack(m, 58), m.big ? 13 : 9, hue(m.colour), 1.5, low);
    glow(c, m.x / U, m.y / U, 22, hue(m.colour), 0.8);
  }
  for (const m of s.shots) {
    const k = power(m);
    tail(c, flownTrack(m, 60 + 26 * k), (m.big ? 13 : 9) * (0.8 + 0.22 * k), hue(m.colour), 1.5 + 0.2 * k, low);
    glow(c, m.x / U, m.y / U, 30 + 5 * k, hue(m.colour), 0.8);
    glow(c, m.x / U, m.y / U, 20, m.heavy ? HOME : [255, 240, 200], 0.85);
  }
  for (const m of s.held) {
    const next = m === front;
    tail(c, heldTrack(s, m), (m.big ? 12 : 8) * (next ? 1.1 : 0.7), hue(m.colour), next ? 1.7 : 0.75, low);
    glow(c, m.x / U, m.y / U, next ? 32 : 16, hue(m.colour), next ? 0.95 : 0.4);
  }
  additive(c, false);

  const soon = s.ended ? [] : comingDown(s);
  for (let k = 0; k < 3; k++) {
    const crack = still ? undefined : lastOf(s.moments, (m) => m.k === "crack" && m.n === k);
    paintDome(c, k, s.domes[k]!, crack ? clamp01(1 - (s.tick - crack.t) / 10) : 0);
    const t = soon[k] ?? Infinity;
    if (!s.domes[k] || t === Infinity) continue;
    // About to be hit: the glass goes red, more the nearer it is.
    const near = 1 - t / 60;
    c.beginPath();
    c.arc(domeAt(k), DOME_Y, DOME_R, Math.PI, 0);
    c.fillStyle = rgba(RED, 0.12 + 0.2 * near);
    c.fill();
    c.strokeStyle = rgba(RED, 0.5 + 0.5 * near);
    c.lineWidth = 3;
    c.stroke();
  }

  const mine = front && s.well && !s.ended ? volleyShipOf(s.ships, front.colour) : undefined;
  if (mine) paintRing(c, mine, home ? HOME : hue(front!.colour), home ? 4 : 2.6);
  for (const q of s.ships) {
    const x = q.x / U;
    const y = q.y / U;
    const r = VOLLEY_SHIP_R[q.kind];
    additive(c, true);
    glow(c, x, y, r * 1.5, hue(q.plan.colour), q === mine ? 0.65 : 0.3);
    additive(c, false);
    paintShip(c, q.kind, q.plan.colour, x, y);
    if (marks) mark(c, x, y, q.plan.colour, q.kind === "flag" ? 1.6 : 1.1);
    additive(c, true);
    if (q.load && !s.ended) glow(c, x, y + r * 0.8, 34, WHITE, (0.75 * q.load) / 256);
    if (q.hit && s.tick - q.hit < 12) glow(c, x, y, r * 1.3, WHITE, 0.9 * (1 - (s.tick - q.hit) / 12));
    additive(c, false);
    paintToughness(c, q);
  }

  const body = (m: VolleyMissile, angle: number, size: number) => {
    const [x, y] = [m.x / U, m.y / U];
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    paintMissile(c, { angle, heavy: m.big, colour: m.colour }, 0, 0);
    c.restore();
    if (marks) mark(c, x, y, m.colour, 0.8 * size);
  };
  for (const m of s.falling) body(m, m.angle, 1);
  for (let i = s.held.length - 1; i >= 0; i--) {
    const m = s.held[i]!;
    const next = m === front;
    // It comes round from the way it fell to the way it swings.
    const to = volleyHeading(m, s.well?.dir ?? 1);
    const off = ((to - m.angle + 32768) & 65535) - 32768;
    c.globalAlpha = next ? 1 : 0.72;
    body(m, m.angle + off * clamp01(laps(m) * 14), next ? 1.12 : 0.84);
    if (m.swept >= VOLLEY_READY) paintLaps(c, m, m.x / U, m.y / U, next ? 1 : 0.45, next ? 1.12 : 0.84);
    c.globalAlpha = 1;
  }
  for (const m of s.shots) {
    paintLaps(c, m, m.x / U, m.y / U, 0.9, 1);
    body(m, m.angle, 1.05);
  }
  if (!s.ended) {
    if (go) paintLine(c, s, front!, go, home);
    paintOrder(c, s, front, marks);
    for (const m of s.moments) paintMoment(c, m, s.tick - m.t, still, low);
    const full = lastOf(s.moments, (m) => m.k === "full");
    if (full && s.tick - full.t < FULL_SHOW) paintFull(c, s, full, still, low);
    else if (hints) {
      const words = volleyHint(s, front);
      if (words) {
        paintWords(c, words[0], W / 2, 292, 20, WHITE, 1);
        paintWords(c, words[1], W / 2, 316, 15, [214, 230, 214], 1);
      }
    }
  } else paintFinish(c, s, p, still, low);

  // The ships sunk, in screen px.
  c.scale(1 / sx, 1 / sy);
  countDots(c, W * sx, 20, s.sunk, s.plan.ships, SENDER_YELLOW);
  c.restore();
}

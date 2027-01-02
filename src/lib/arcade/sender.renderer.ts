/**
 * Return to Sender's look (senderRev 1, 27 Dec 2026): Joe's signed pictures (docs/design/new-games-dec26 stage 2, on PR 986) in the
 * colours he gave it that day, an emerald and yellow nebula, so it looks like no other game. A sky of cloud over a city under three glass domes; ships and their missiles in five shared colours, each missile with its
 * trail; the well a gold ring that bends the sky and swings what it catches. Win: the last ship goes up in fire inside a gold
 * ring. Loss: the sky burns to amber and the city with it.
 *
 * Since 30 Dec 2026 the nebula is turned down where the play is, so the missiles, their colours and the aim line are what
 * shows: a plain white line that goes gold, with a gold ring round the ship, when it would take the shot home. Two shots home from
 * one lift are called out. A dome about to be hit glows red first.
 *
 * These are senderRev 1 and 2's well and swing. senderRev 3 (1 Jan 2027) has its own (senderVolley.renderer.ts) on the same sky, ships,
 * domes and finishes (senderPieces.renderer.ts).
 *
 * Display only: drawn from the state alone. The bounds rule: a ship is drawn on its own circle, a missile's body on its own, the
 * well's ring is its reach and a dome its half circle; trails and light reach past them and never count as a touch.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { Level } from "@/lib/levels/levels";
import { prefersMoreContrast } from "@/lib/motion";
import { roundEndNow } from "@/lib/roundEnd/moment";

import { actionArtVersion, actionSheet, countDots, fireball, lightRing, sparks, tail, vignette, type Pt } from "./actionLook.renderer";
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { additive, clamp01, easeIn, easeOut, glow, hash, JZ_FONT, radial, rgba, screenScale, screenScaleY, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import {
  isVolley, senderAim, senderDomeX, senderGameFor, SENDER_CORE, SENDER_DOME_HITS, SENDER_DOME_R, SENDER_DOME_Y, SENDER_H, SENDER_LEVELS, SENDER_REACH, SENDER_SHIP_R, SENDER_W, senderMissileR, type SenderAnyState, type SenderMissile, type SenderRev, type SenderShip, type SenderState,
} from "./sender";
import { finishAt, GOLD, hue, mark, PALE, paintDome, paintFinish, paintMissile, paintShip, paintSky, RED, SENDER_YELLOW } from "./senderPieces.renderer";
import { drawVolleyWorld } from "./senderVolley.renderer";

export { SENDER_BG, SENDER_FINISH_LOSS_MS, SENDER_FINISH_WIN_MS, SENDER_HUES, SENDER_YELLOW, paintDome, paintMissile, paintShip, senderScene, senderSceneKey } from "./senderPieces.renderer";

const W = SENDER_W;
const H = SENDER_H;
const U = 256;

/** The well: the sky bent and turned inside its ring, streaks running round, a bright heart and the time it has left. */
function paintWell(c: Ctx, s: SenderState, still: boolean, low: boolean): void {
  const w = s.well;
  if (!w) return;
  const x = w.x / U;
  const y = w.y / U;
  const R = SENDER_REACH;
  const open = still ? 1 : easeOut(w.t / 9);
  const sky = actionSheet("sender/sky");
  if (sky && !low && open > 0.5) {
    c.save();
    c.beginPath();
    c.arc(x, y, R * open, 0, TAU);
    c.clip();
    for (let q = 5; q > 0; q--) {
      const k = 1 + 0.5 * (1 - q / 5.5) ** 1.5;
      c.save();
      if (q < 5) {
        c.beginPath();
        c.arc(x, y, (R * q) / 5, 0, TAU);
        c.clip();
      }
      c.translate(x, y);
      c.rotate((1 - q / 5.5) * 1.2);
      c.scale(k, k);
      c.translate(-x, -y);
      c.drawImage(sky, 0, 0, W, H);
      c.restore();
    }
    c.restore();
  }
  // The dark of the well: what swings in it stands out against it.
  c.beginPath();
  c.arc(x, y, R * open, 0, TAU);
  c.fillStyle = radial(c, x, y, 0, R * open, [[0, "rgba(1,14,14,0.5)"], [0.8, "rgba(1,14,14,0.62)"], [1, "rgba(1,14,14,0.3)"]]);
  c.fill();
  const turn = still ? 0 : w.t / 26;
  additive(c, true);
  glow(c, x, y, R * 1.2 * open, GOLD, 0.2);
  c.lineCap = "round";
  for (let q = 0; q < (low ? 10 : 26); q++) {
    const r = (28 + hash(41, q) * 70) * open;
    const from = hash(42, q) * TAU + turn * (60 / (r + 20));
    c.beginPath();
    c.arc(x, y, r, from, from + 0.7 + 22 / (r + 8));
    c.strokeStyle = rgba([255, 207, 112], 0.08 + hash(43, q) * 0.2);
    c.lineWidth = 0.6 + hash(44, q) * 1.8;
    c.stroke();
  }
  const left = clamp01(1 - w.t / SENDER_LEVELS[s.level].hold);
  const late = left < 0.28 && !still ? 0.5 + 0.5 * Math.sin(w.t / 2.4) : 0;
  lightRing(c, x, y, R * open, 1.3, late ? [255, 110, 70] : GOLD, 0.85);
  glow(c, x, y, 27, PALE, 0.85);
  c.beginPath();
  c.arc(x, y, SENDER_CORE - 3, 0, TAU);
  c.fillStyle = "#fff6dc";
  c.fill();
  additive(c, false);
  c.beginPath();
  c.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + TAU * left);
  c.strokeStyle = late ? rgba([255, 130, 90], 0.6 + 0.4 * late) : "#ffdf94";
  c.lineWidth = 3.4;
  c.stroke();
}

/** Where a missile has just been: back round the well when it is caught, straight back along its flight when it is not. */
function missileTail(m: SenderMissile, s: SenderState): Pt[] {
  const x = m.x / U;
  const y = m.y / U;
  const out: Pt[] = [];
  const w = s.well;
  if (m.caught && w) {
    const [wx, wy] = [w.x / U, w.y / U];
    const a = Math.atan2(y - wy, x - wx);
    const r = Math.hypot(x - wx, y - wy);
    const back = Math.min(2.4, (m.swept / 65536) * TAU);
    for (let t = back; t > 0.04; t -= 0.12) out.push([wx + Math.cos(a - m.side * t) * (r + t * 3), wy + Math.sin(a - m.side * t) * (r + t * 3)]);
  } else {
    const a = (m.angle / 65536) * TAU;
    for (let t = m.yours ? 84 : 58; t > 0; t -= 9) out.push([x - Math.cos(a) * t, y - Math.sin(a) * t]);
  }
  out.push([x, y]);
  return out;
}

/** Gold for one thing: this shot is going home. */
const HOME: Rgb = [255, 222, 110];
/**
 * Once a held missile is yours: a short plain line the way it would leave if you let go now, the send-off's turn and all. White while
 * it goes nowhere useful; gold, with a ring round the ship, while it would take the shot back to its own sender. On either it stops
 * well short of a ship, so the lead is yours to judge.
 */
function paintAim(c: Ctx, s: SenderState): void {
  if (!s.well) return;
  const long = SENDER_LEVELS[s.level].line;
  c.lineCap = "round";
  const lit = new Set<number>();
  for (const m of s.missiles) {
    if (!m.caught || !m.yours) continue;
    const aim = senderAim(s.ships, m, s.level, s.rev);
    const home = Boolean(aim?.home);
    if (aim && home && !lit.has(aim.ship.id)) {
      lit.add(aim.ship.id);
      const [qx, qy, r] = [aim.ship.x / U, aim.ship.y / U, SENDER_SHIP_R[aim.ship.kind] + 9];
      c.beginPath();
      c.arc(qx, qy, r, 0, TAU);
      c.strokeStyle = "rgba(1,10,7,0.6)";
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = rgba(HOME, 1);
      c.lineWidth = 3;
      c.stroke();
    }
    const a = ((aim?.angle ?? m.angle) / 65536) * TAU;
    const x = m.x / U;
    const y = m.y / U;
    let far = long;
    for (const q of s.ships) {
      const along = (q.x / U - x) * Math.cos(a) + (q.y / U - y) * Math.sin(a);
      const off = Math.abs((q.y / U - y) * Math.cos(a) - (q.x / U - x) * Math.sin(a));
      if (along > 0 && off < SENDER_SHIP_R[q.kind]) far = Math.min(far, (along - SENDER_SHIP_R[q.kind]) * 0.5);
    }
    if (far < 12) continue;
    const from = senderMissileR(m) + 7;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from);
    c.lineTo(x + Math.cos(a) * (from + far), y + Math.sin(a) * (from + far));
    c.strokeStyle = "rgba(1,10,7,0.7)";
    c.lineWidth = home ? 9 : 5.5;
    c.stroke();
    c.strokeStyle = home ? rgba(HOME, 1) : "rgba(255,255,255,0.78)";
    c.lineWidth = home ? 5 : 2.4;
    c.stroke();
  }
}

/** The ship a held missile came from, ringed in the colour they share: that is the one to send it back to. */
function paintSenders(c: Ctx, s: SenderState): void {
  if (!s.well) return;
  for (const q of s.ships) {
    if (!s.missiles.some((m) => m.caught && m.from === q.id)) continue;
    c.beginPath();
    c.arc(q.x / U, q.y / U, SENDER_SHIP_R[q.kind] + 9, 0, TAU);
    c.strokeStyle = rgba(hue(q.plan.colour), 0.7);
    c.lineWidth = 1.8;
    c.stroke();
  }
}

/** How soon a missile still theirs lands on each dome, ticks (Infinity: none is on its way within a second). */
function comingDown(s: SenderState): number[] {
  const soon = [Infinity, Infinity, Infinity];
  for (const m of s.missiles) {
    if (m.caught) continue;
    const a = (m.angle / 65536) * TAU;
    const fall = Math.sin(a) * m.speed;
    if (fall <= 0) continue;
    const t = ((SENDER_DOME_Y - 24) * U - m.y) / fall;
    const x = (m.x + Math.cos(a) * m.speed * t) / U;
    for (let k = 0; k < 3; k++) if (t < 60 && Math.abs(x - senderDomeX(k)) < SENDER_DOME_R) soon[k] = Math.min(soon[k]!, Math.max(0, t));
  }
  return soon;
}

/** Two or more shots home from one lift, said out loud. */
function paintDouble(c: Ctx, s: SenderState, still: boolean): void {
  const m = [...s.moments].reverse().find((q) => q.k === "double");
  const age = m ? s.tick - m.t : 999;
  if (!m || age >= 66) return;
  const a = 1 - span(age, 44, 66);
  if (!still) {
    additive(c, true);
    glow(c, m.x / U, m.y / U, 240, HOME, 0.55 * (1 - span(age, 0, 26)));
    for (const late of [0, 7, 14]) if (age > late) lightRing(c, m.x / U, m.y / U, 30 + 210 * easeOut((age - late) / 46), 3, HOME, 1 - span(age - late, 6, 46));
    additive(c, false);
  }
  const grow = still ? 1 : 0.7 + 0.3 * easeOut(age / 10);
  c.save();
  c.translate(W / 2, 256);
  c.scale(grow, grow);
  c.globalAlpha = a;
  c.font = `850 30px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.strokeStyle = "rgba(1,12,10,0.9)";
  c.lineWidth = 8;
  const words = m.n > 2 ? "Triple return!" : "Double return!";
  c.strokeText(words, 0, 0);
  c.fillStyle = rgba(HOME, 1);
  c.fillText(words, 0, 0);
  c.restore();
}

/** How many more of its own missiles a ship that takes several needs, as lit bars under it. */
function paintToughness(c: Ctx, s: SenderState, q: SenderShip): void {
  const o = SENDER_LEVELS[s.level];
  const need = o.own[q.kind];
  if (need < 2 && !q.other) return;
  // In shares, so a hit by another ship's missile shows as the part of a bar it is.
  const other = Math.max(1, o.other[q.kind]);
  const done = Math.max(q.own / need + (o.other[q.kind] ? q.other / other : 0), 0);
  const [bw, gap] = [q.kind === "flag" ? 13 : 9, 3];
  const bars = Math.max(need, 2);
  const x0 = q.x / U - (bars * bw + (bars - 1) * gap) / 2;
  const y = q.y / U - SENDER_SHIP_R[q.kind] - 16;
  for (let k = 0; k < bars; k++) {
    const lit = clamp01((1 - done) * bars - k);
    c.fillStyle = "rgba(3,16,11,0.8)";
    c.fillRect(x0 + k * (bw + gap) - 1, y - 1, bw + 2, 5);
    c.fillStyle = "rgba(190,205,180,0.35)";
    c.fillRect(x0 + k * (bw + gap), y, bw, 3);
    c.fillStyle = rgba(hue(q.plan.colour), 1);
    c.fillRect(x0 + k * (bw + gap), y, bw * lit, 3);
  }
}

function paintMoments(c: Ctx, s: SenderState, low: boolean): void {
  for (const m of s.moments) {
    const age = s.tick - m.t;
    const x = m.x / U;
    const y = m.y / U;
    if (m.k === "sunk" && age < 56) {
      const big = m.kind === "flag" ? 74 : 40;
      fireball(c, x, y, big, (age + 1) / 56, m.t);
      if (m.own) {
        // Returned to sender: a gold ring rolls out of the fire.
        additive(c, true);
        lightRing(c, x, y, big * 0.6 + big * 1.5 * easeOut(age / 40), 2.6, [255, 201, 74], 1 - span(age, 14, 44));
        additive(c, false);
      }
    } else if ((m.k === "hit" || m.k === "burst") && age < 30) fireball(c, x, y, m.k === "hit" ? 20 : 15, (age + 1) / 30, m.t);
    else if (m.k === "armour" && age < 26) {
      const k = (age + 1) / 26;
      additive(c, true);
      lightRing(c, x, y, 8 + 20 * easeOut(k), 1.8, [200, 214, 240], 1 - k);
      sparks(c, x, y, 14, 46, k, [225, 235, 255], 1 - k, m.t, 1.5);
      additive(c, false);
    } else if ((m.k === "crack" || m.k === "dome") && age < 60) {
      fireball(c, x, y - (m.k === "crack" ? 32 : 14), m.k === "crack" ? 24 : 46, (age + 1) / 60, m.t + m.n);
      additive(c, true);
      lightRing(c, x, y - 16, 20 + 70 * easeOut(age / 50), 2, [255, 110, 70], 1 - span(age, 8, 50));
      additive(c, false);
    } else if (m.k === "lift" && age < 22) {
      const k = (age + 1) / 22;
      additive(c, true);
      lightRing(c, x, y, SENDER_REACH + 26 * easeOut(k), 1.6, GOLD, 0.9 * (1 - k));
      glow(c, x, y, 60, PALE, 0.8 * (1 - k));
      additive(c, false);
    } else if (m.k === "snap" && age < 34) {
      const k = (age + 1) / 34;
      additive(c, true);
      lightRing(c, x, y, SENDER_REACH * (1 - easeIn(k)), 2, [255, 100, 70], 1 - k);
      sparks(c, x, y, low ? 14 : 34, 90, k, [255, 170, 110], 1 - k, m.t, 1.6);
      additive(c, false);
    } else if (m.k === "catch" && age < 16) {
      additive(c, true);
      lightRing(c, x, y, 10 + 18 * easeOut(age / 16), 1.4, hue(m.n), 1 - age / 16);
      additive(c, false);
    }
  }
}

/* ============================== One frame ============================== */

export function drawSenderWorld(ctx: CanvasRenderingContext2D, s: SenderAnyState, size: CanvasSize): void {
  if (isVolley(s)) return drawVolleyWorld(ctx, s, size);
  const c = ctx;
  const still = reducedMotion() || Boolean(roundEndNow("sender")?.still);
  const low = arcadeReducedEffects();
  const marks = prefersMoreContrast();
  const p = s.ended ? finishAt(c, s, still) : 0;
  const lost = s.ended === 2;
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

  if (!lost) paintWell(c, s, still, low);
  additive(c, true);
  for (const m of s.missiles) {
    tail(c, missileTail(m, s), m.heavy ? 13 : 9, hue(m.colour), 1.5, low);
    if (!low) glow(c, m.x / U, m.y / U, m.yours ? 30 : 22, hue(m.colour), 0.8);
    // Swung far enough to be yours: it is hot, and it will hit ships.
    if (m.yours) glow(c, m.x / U, m.y / U, 20, [255, 240, 200], 0.85);
  }
  additive(c, false);
  const hurt = [0, 0, 0];
  for (const m of s.moments) if (m.k === "crack") hurt[m.n] = clamp01(1 - (s.tick - m.t) / 10);
  const soon = s.ended ? [] : comingDown(s);
  for (let k = 0; k < 3; k++) {
    paintDome(c, k, s.domes[k]!, still ? 0 : hurt[k]);
    const t = soon[k] ?? Infinity;
    if (!s.domes[k] || t === Infinity) continue;
    // About to be hit: the glass goes red, more the nearer it is.
    const near = 1 - t / 60;
    c.beginPath();
    c.arc(senderDomeX(k), SENDER_DOME_Y, SENDER_DOME_R, Math.PI, 0);
    c.fillStyle = rgba(RED, 0.12 + 0.2 * near);
    c.fill();
    c.strokeStyle = rgba(RED, 0.5 + 0.5 * near);
    c.lineWidth = 3;
    c.stroke();
  }
  if (!s.ended) paintSenders(c, s);

  for (const q of s.ships) {
    const x = q.x / U;
    const y = q.y / U;
    const r = SENDER_SHIP_R[q.kind];
    additive(c, true);
    glow(c, x, y, r * 1.5, hue(q.plan.colour), 0.3);
    additive(c, false);
    paintShip(c, q.kind, q.plan.colour, x, y);
    if (marks) mark(c, x, y, q.plan.colour, q.kind === "flag" ? 1.6 : 1.1);
    additive(c, true);
    if (q.fire < 40 && !s.ended) glow(c, x, y + r * 0.8, 34, [255, 255, 255], 0.75 * (1 - q.fire / 40));
    if (q.hit && s.tick - q.hit < 12) glow(c, x, y, r * 1.3, [255, 255, 255], 0.9 * (1 - (s.tick - q.hit) / 12));
    additive(c, false);
    paintToughness(c, s, q);
  }
  for (const m of s.missiles) {
    const x = m.x / U;
    const y = m.y / U;
    if (m.yours) {
      c.beginPath();
      c.arc(x, y, senderMissileR(m) + 5, 0, TAU);
      c.strokeStyle = "rgba(255,226,150,0.9)";
      c.lineWidth = 1.5;
      c.stroke();
    }
    paintMissile(c, m, x, y);
    if (marks) mark(c, x, y, m.colour, 0.8);
  }
  if (!s.ended) {
    paintAim(c, s);
    if (!still) paintMoments(c, s, low);
    paintDouble(c, s, still);
  } else paintFinish(c, s, p, still, low);

  // The ships sunk, in screen px.
  c.scale(1 / sx, 1 / sy);
  countDots(c, W * sx, 20, s.sunk, s.plan.ships, SENDER_YELLOW);
  c.restore();
}

/** The shared miss effect only: everything else is the game's own. */
export const SENDER_FX: ArcadeFxSpec<SenderAnyState> = {
  game: "sender",
  world: "space",
  width: W,
  height: H,
  shake: false,
  edgeGlow: false,
  events: [],
  misses: [{ count: (s) => s.domes.reduce((n, d) => n + SENDER_DOME_HITS - d, 0) }],
};
/** The sim game with this art: what the stage and the stills draw. */
export function senderArtGame(level?: Level | null, rev?: SenderRev): ArcadeGame<SenderAnyState, ArcadeInputEvent | null> {
  return { ...senderGameFor(level, rev), draw: withArcadeFx(SENDER_FX, drawSenderWorld) };
}

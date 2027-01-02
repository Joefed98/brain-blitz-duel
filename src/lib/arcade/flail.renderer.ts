/**
 * Flail's picture (Retro, Dec 2026; display only), after the mockup Joe chose (PR 986): a white ship and
 * an iron ball swinging on its chain, burning a ribbon behind it once it is fast enough. The setting is its own (27 Dec 2026):
 * a scorched red arena, charred plates with the heat showing through the cracks, and every body's shadow lying on it.
 * Every body is a sprite rendered from the mockup's own models (docs/design/new-games-dec27/blender/flail_art.py), turned
 * by choosing one of its 24 frames.
 *
 * Drawn = collides: each sprite's outer edge is its radius in the sim (flail.ts FLAIL_R), 2 px over at most; a guard's and
 * the boss's plates are drawn over exactly the half they cover, at the way they face. Trails, glows, fire and rings are
 * light and shadow; a mine's blast ring stops at FLAIL_BLAST, where the blast does.
 *
 * 30 Dec 2026: the fight comes first. The lava is banked down to charcoal under the play and only glows at the arena's sides, every
 * body has a pale rim, and the fires are drawn under the ship and the ball, so the ball is never lost in its own explosion. A
 * hit has a beat to it (a white flash, the whole picture knocked the way the ball was going); a lost shield says what took it.
 *
 * Reads the state and the round-end moment; writes nothing back.
 */
import { actionFoot } from "./actionFoot.renderer";
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { reducedMotion } from "./art.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import {
  ARMOUR, BOSS, CHARGE, CHARGER, DRONE, flailGameFor, FLAIL_BALL_R, FLAIL_BLAST, FLAIL_BLAST_SHIP, FLAIL_H, FLAIL_LEVELS, FLAIL_R, FLAIL_SWING_KILLS, FLAIL_SWINGS, FLAIL_TWIN_TICKS, FLAIL_W, FLAIL_WAVES, GUARD, MINE, TWIN,
  flailCold, flailHot, FLAIL_BRUSH, FLAIL_SELF_CLOSE, FLAIL_SWING_TICKS, FLAIL_UNWIND, HURT_BALL, HURT_BOSS, HURT_CHARGER, HURT_MINE, type FlailEnemy, type FlailKind, type FlailState,
} from "./flail";
import { flailAnyGameFor, isFlailThrow, type FlailAnyState } from "./flailGame";
import { FLAIL_THROW_LEVELS } from "./flailThrow";
import { drawFlailThrow } from "./flailThrow.renderer";
import {
  AMBER, ASH, boom, CYAN, drawChain, drawEmbers, drawLost, drawRibbon, drawSpriteAt, drawWin, FIRE, flailFit, FLAIL_BG, FLAIL_FINISH_MS, flailScene, flailSceneKey, floorLayer, LIGHT, paintFloor, plain, RED, shadow, shield, shipHeading, SPRITE, streak,
} from "./flailKit.renderer";
import { hudInWorld } from "./hudPlacement";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { additive, clamp, clamp01, dash, easeIn, easeOut, glow, hash, lerp, linear, radial, rgba, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { dotRow, edgeFlush, hudShade, keptLayer, neonRing, paintDust, preloadSpaceArt, spaceImage, spaceLabel, sparks } from "./spaceArt.renderer";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { Level } from "@/lib/levels/levels";
import { roundEndNow } from "@/lib/roundEnd/moment";

export { FLAIL_BG, FLAIL_FINISH_MS, flailFit, flailScene, flailSceneKey };

/* ============================== Enemies ============================== */

function drawEnemy(c: Ctx, s: FlailState, e: FlailEnemy, t: number, low: boolean): void {
  const x = e.x / 256;
  const y = e.y / 256;
  const r = FLAIL_R[e.kind];
  const rgb = LIGHT[e.kind];
  const colour = plain(rgb);
  const name = SPRITE[e.kind];
  const way = Math.hypot(e.vx, e.vy) > 24 ? Math.atan2(e.vy, e.vx) : Math.atan2(s.sy - e.y, s.sx - e.x);
  shadow(c, x, y, r);
  if (e.kind === MINE && !s.ended) {
    // Fly close and it shows how near is too near: inside this ring its blast takes a shield.
    const close = 1 - span(Math.hypot(e.x - s.sx, e.y - s.sy) / 256, FLAIL_BLAST_SHIP + 10, FLAIL_BLAST_SHIP + 70);
    if (close > 0) {
      c.fillStyle = `rgba(255,60,40,${(0.1 * close).toFixed(3)})`;
      c.strokeStyle = `rgba(255,132,104,${(0.85 * close).toFixed(3)})`;
      c.lineWidth = 1.6;
      dash(c, [5, 6]);
      c.beginPath();
      c.arc(x, y, FLAIL_BLAST_SHIP, 0, TAU);
      c.fill();
      c.stroke();
      dash(c, []);
    }
  }
  if (e.down > 0) {
    // Down, not out: dark, with the time left to finish the pair running round it.
    const was = c.globalAlpha;
    c.globalAlpha = was * 0.42;
    drawSpriteAt(c, name, x, y, -Math.PI / 2, r, colour);
    c.globalAlpha = was;
    c.strokeStyle = "#FFE3EC";
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * (e.down / FLAIL_TWIN_TICKS));
    c.stroke();
    return;
  }
  additive(c, true);
  if (!low || e.kind === BOSS) glow(c, x, y, r * 2.1, rgb, e.kind === MINE ? 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(t * 5 + e.id)) : 0.5);
  if (e.kind === DRONE || e.kind === TWIN || e.kind === CHARGER) streak(c, x, y, e.vx, e.vy, e.kind === CHARGER && Math.hypot(e.vx, e.vy) > 1000 ? 90 : 42, r * 0.4, rgb, 0.85);
  if (e.kind === CHARGER) {
    const at = e.clock % CHARGE.cycle;
    if (at > CHARGE.aim && at < CHARGE.go) {
      // Taking aim: the line it will fly, thin while it still turns, solid once it is held.
      const held = at >= CHARGE.lock;
      const long = Math.hypot(e.fx, e.fy) || 1;
      c.strokeStyle = held ? "rgba(255,226,150,0.98)" : "rgba(255,190,80,0.7)";
      c.lineWidth = held ? 2.6 : 1.2;
      if (!held) dash(c, [8, 7], -s.tick);
      c.beginPath();
      c.moveTo(x + (e.fx / long) * r, y + (e.fy / long) * r);
      c.lineTo(x + (e.fx / long) * 560, y + (e.fy / long) * 560);
      c.stroke();
      dash(c, []);
    }
  }
  additive(c, false);
  if (e.kind === BOSS) {
    drawSpriteAt(c, "boss", x, y, 0, r, colour);
    if (FLAIL_LEVELS[s.plan.level].bossTurn > 0) {
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(e.fy, e.fx) + Math.PI / 2);
      drawSpriteAt(c, "bossplate", 0, 0, 0, 0, "rgba(255,150,120,0.6)");
      c.restore();
    }
    const full = FLAIL_LEVELS[s.plan.level].bossHp;
    for (let i = 0; i < full; i++) {
      const at = -Math.PI / 2 + ((i - (full - 1) / 2) * 0.3);
      c.fillStyle = i < e.hp ? "#FFE08A" : "rgba(70,16,20,0.9)";
      c.strokeStyle = "rgba(20,4,6,0.95)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(x + Math.cos(at) * 22, y + Math.sin(at) * 22 + 22, 3.4, 0, TAU);
      c.fill();
      c.stroke();
    }
    if (e.hit > 0) {
      additive(c, true);
      glow(c, x, y, r * 1.5, [255, 255, 255], 0.7 * (e.hit / 16));
      additive(c, false);
    }
    return;
  }
  const heading = e.kind === ARMOUR ? t * 0.5 + e.id : e.kind === GUARD ? Math.atan2(e.fy, e.fx) : e.kind === CHARGER && e.clock % CHARGE.cycle > CHARGE.aim ? Math.atan2(e.fy, e.fx) : e.kind === MINE ? 0 : way;
  drawSpriteAt(c, name, x, y, heading, r, colour);
}

/** Twins are tied by a thread, so it is plain which two must go down together. */
function drawTies(c: Ctx, s: FlailState): void {
  for (const e of s.enemies) {
    if (e.kind !== TWIN) continue;
    const other = s.enemies.find((q) => q.pair === e.pair && q.kind === TWIN && q.id > e.id);
    if (!other) continue;
    additive(c, true);
    dash(c, [3, 7], -s.tick * 0.5);
    c.strokeStyle = e.down || other.down ? "rgba(255,246,250,0.9)" : "rgba(255,170,200,0.75)";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(e.x / 256, e.y / 256);
    c.lineTo(other.x / 256, other.y / 256);
    c.stroke();
    dash(c, []);
    additive(c, false);
  }
}

/** The next ships' way in, marked on the edge a moment before they come. */
function drawComing(c: Ctx, s: FlailState): void {
  const wave = s.plan.waves[s.wave];
  if (!wave) return;
  for (let i = s.come; i < wave.length; i++) {
    const w = wave[i]!;
    const left = w.at - s.waveTick;
    if (left <= 0 || left > 40 || w.kind === MINE) continue;
    const x = clamp(w.x, 12, FLAIL_W - 12);
    const y = clamp(w.y, 12, FLAIL_H - 12);
    const a = Math.atan2(clamp(w.y, 60, FLAIL_H - 60) - w.y, clamp(w.x, 60, FLAIL_W - 60) - w.x);
    const rgb = LIGHT[w.kind];
    const lit = 1 - left / 44;
    additive(c, true);
    glow(c, x, y, 26, rgb, 0.7 * lit);
    additive(c, false);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.globalAlpha *= lit;
    c.fillStyle = plain(rgb);
    c.beginPath();
    c.moveTo(7, 0);
    c.lineTo(-5, -7);
    c.lineTo(-5, 7);
    c.closePath();
    c.fill();
    c.restore();
  }
}

/**
 * How long the ball may go on round this way, on the ball itself: a ring that runs down from halfway, amber and then white,
 * the way it is turning. Gone cold, the ball is dull with a pale skin, and the ring is an arrow the other way that fills as it swings back.
 */
function drawWind(c: Ctx, s: FlailState, x: number, y: number, cold: boolean): void {
  const way = s.wind > 0 ? 1 : -1;
  const r = FLAIL_BALL_R + 6;
  const arc = (from: number, by: number, colour: string, wide: number) => {
    c.strokeStyle = colour;
    c.lineWidth = wide;
    c.beginPath();
    c.arc(x, y, r, from, from + by, by < 0);
    c.stroke();
  };
  c.lineCap = "butt";
  if (!cold) {
    const left = 1 - Math.abs(s.wind) / (FLAIL_LEVELS[s.plan.level].turns * 65536);
    if (left > 0.5) return;
    const last = left < 0.2;
    const was = c.globalAlpha;
    c.globalAlpha = was * span(0.5 - left, 0, 0.08);
    arc(0, TAU, "rgba(14,4,4,0.7)", 4.6);
    arc(-Math.PI / 2, -way * TAU * left * 2, last ? "#FFFFFF" : "#FFC45C", 2.8);
    c.globalAlpha = was;
    return;
  }
  // The dull skin of a cold ball: grey over the iron, no light in it.
  c.fillStyle = "rgba(176,180,190,0.42)";
  c.beginPath();
  c.arc(x, y, FLAIL_BALL_R * 0.78, 0, TAU);
  c.fill();
  const a = Math.atan2(s.by - s.sy, s.bx - s.sx);
  const sweep = -way * 2.5;
  const from = a - sweep / 2;
  arc(from, sweep, "rgba(14,4,4,0.8)", 6.4);
  arc(from, sweep, "rgba(236,238,244,0.6)", 3);
  if (s.back > 0) arc(from, sweep * clamp01(s.back / FLAIL_UNWIND), "#FFB648", 4);
  const tip = from + sweep;
  c.save();
  c.translate(x + Math.cos(tip) * r, y + Math.sin(tip) * r);
  c.rotate(tip + (way > 0 ? -Math.PI / 2 : Math.PI / 2));
  c.fillStyle = "#FFFFFF";
  c.strokeStyle = "rgba(14,4,4,0.85)";
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(9, 0);
  c.lineTo(-2, -6);
  c.lineTo(-2, 6);
  c.closePath();
  c.stroke();
  c.fill();
  c.restore();
  spaceLabel(c, "Cold: swing back", clamp(x, 66, FLAIL_W - 66), clamp(y + (y < s.sy / 256 ? -38 : 38), 56, FLAIL_H - 20), 14, "#FFFFFF");
}

/* ============================== What has just happened ============================== */

/** The light and fire of it, laid under the ship and the ball. */
function drawMoments(c: Ctx, s: FlailState, low: boolean, still: boolean, over: boolean): void {
  for (let i = 0; i < s.events.length; i++) {
    const e = s.events[i]!;
    const age = s.tick - e.t;
    const x = e.x / 256;
    const y = e.y / 256;
    if (e.k === "kill" && age < 34 && !(over && e.n === BOSS)) {
      const big = e.n === BOSS ? 90 : e.n === ARMOUR || e.n === GUARD ? 40 : e.n === MINE ? 46 : 28;
      if (age < 3 && !still) {
        // The beat: a white burst where it was struck, before the fire.
        additive(c, true);
        glow(c, x, y, big * 2.4, [255, 250, 236], 1);
        neonRing(c, x, y, big * 0.7 + age * 7, 3, [255, 236, 200], 1);
        additive(c, false);
      }
      boom(c, x, y, big, (age + 1) / 35, e.t + i);
      additive(c, true);
      const a = Math.atan2(e.vy, e.vx);
      sparks(c, x, y, low ? 10 : 22, big * 2.6, (age + 1) / 30, e.t + i * 7, ["#FFD27A", "#FFF0D0", plain(LIGHT[e.n as FlailKind] ?? RED)], 1.6, a - 1.5, a + 1.5);
      additive(c, false);
    } else if (e.k === "blast" && age < 24) {
      additive(c, true);
      glow(c, x, y, FLAIL_BLAST * 1.1, FIRE, 0.65 * (1 - age / 24));
      neonRing(c, x, y, FLAIL_BLAST * easeOut((age + 1) / 14), 3.4, FIRE, 1 - age / 24);
      additive(c, false);
    } else if ((e.k === "clang" || e.k === "plate") && age < 16) {
      additive(c, true);
      glow(c, x, y, 34, e.k === "plate" ? LIGHT[GUARD] : ASH, 0.8 * (1 - age / 16));
      sparks(c, x, y, 12, 52, (age + 1) / 17, e.t + i, e.k === "plate" ? ["#FFE3B0", "#FFFFFF"] : ["#E8E4E2", "#FFFFFF"], 1.5);
      additive(c, false);
    } else if (e.k === "bossHit" && age < 26) {
      additive(c, true);
      neonRing(c, x, y, 20 + easeOut(age / 26) * 70, 2.2, AMBER, 1 - age / 26);
      sparks(c, x, y, 26, 120, (age + 1) / 27, e.t, ["#FFD0A0", "#FFF2D8"], 1.8);
      additive(c, false);
    } else if (e.k === "hurt" && age < 34) {
      additive(c, true);
      neonRing(c, x, y, 16 + easeOut(age / 34) * 56, 2.4, CYAN, 1 - age / 34);
      sparks(c, x, y, 20, 90, (age + 1) / 35, e.t, ["#BFF2FF", "#22D6FF"], 1.6);
      additive(c, false);
    } else if (e.k === "up" && age < 20) {
      additive(c, true);
      neonRing(c, x, y, 34 - age, 2, LIGHT[TWIN], 1 - age / 20);
      additive(c, false);
    } else if (e.k === "relit" && age < 30) {
      additive(c, true);
      glow(c, x, y, 60, FIRE, 1 - age / 30);
      neonRing(c, x, y, FLAIL_BALL_R + 4 + easeOut(age / 30) * 34, 2.4, AMBER, 1 - age / 30);
      sparks(c, x, y, 14, 60, (age + 1) / 31, e.t, ["#FFE08A", "#FF8A3A"], 1.6);
      additive(c, false);
    } else if (e.k === "brush" && age < FLAIL_BRUSH + 4) {
      additive(c, true);
      glow(c, x, y, 26, [255, 244, 230], 1 - age / (FLAIL_BRUSH + 4));
      additive(c, false);
    } else if (e.k === "save" && age < 26) {
      additive(c, true);
      neonRing(c, x, y, 18 + easeOut(age / 26) * 26, 2.2, [150, 255, 214], 1 - age / 26);
      additive(c, false);
    } else if (e.k === "cold" && age < 26) {
      // The fire goes out: a grey breath off the ball.
      glow(c, x, y - age * 0.6, 34 + age, ASH, 0.55 * (1 - age / 26));
    }
  }
}

const TOOK: Readonly<Record<number, string>> = { [HURT_BALL]: "Your own ball", [HURT_MINE]: "Mine blast", [HURT_CHARGER]: "Charger", [HURT_BOSS]: "The boss" };
/** Its words and its count, over everything, all of them kept on the screen. */
function drawWords(c: Ctx, s: FlailState, still: boolean): void {
  const say = (text: string, x: number, y: number, size: number, colour: string, a: number, half: number) => spaceLabel(c, text, clamp(x, half, FLAIL_W - half), clamp(y, 64, FLAIL_H - 24), size, colour, a);
  const newest = (k: string, from: number) => {
    for (let i = s.events.length - 1; i >= 0; i--) if (s.events[i]!.k === k) return s.tick - s.events[i]!.t < from ? s.events[i] : undefined;
    return undefined;
  };
  const wave = newest("wave", 80);
  if (wave) {
    const age = s.tick - wave.t;
    const last = wave.n === FLAIL_WAVES;
    spaceLabel(c, last ? "The boss" : `Wave ${wave.n}`, FLAIL_W / 2, 92, 22, last ? "#FFB08A" : "#FFE2CC", Math.min(1, age / 8, (80 - age) / 18));
  }
  const sx = s.sx / 256;
  const sy = s.sy / 256;
  const bx = s.bx / 256;
  const by = s.by / 256;
  /** By the ship, on the side its ball is not. */
  const beside = (gap: number) => (by > sy ? (sy - gap > 70 ? sy - gap : by + 44) : sy + gap < FLAIL_H - 34 ? sy + gap : by - 44);
  const hurt = newest("hurt", 70);
  if (hurt) {
    // What took the shield, by the ship: orange for your own ball, the lost shield's blue for the rest.
    const age = s.tick - hurt.t;
    say(TOOK[hurt.n] ?? "Rammed", sx, beside(40), 16, hurt.n === HURT_BALL ? "#FFC06A" : "#C8F4FF", Math.min(1, (70 - age) / 16), 66);
  } else if (newest("save", 40)) say("Saved", sx, beside(38), 15, "#C6FFE6", Math.min(1, (40 - (s.tick - newest("save", 40)!.t)) / 14), 40);
  const big = newest("big", 66);
  if (big) {
    const age = s.tick - big.t;
    const x = clamp(big.x / 256, 76, FLAIL_W - 76);
    const pop = still ? 0 : Math.max(0, 1 - age / 9);
    let y = clamp(big.y / 256 - 34 - (still ? 0 : easeOut(age / 66) * 16), 78, FLAIL_H - 44);
    // Clear of the wave's own words while they are up.
    if (wave && Math.abs(y - 92) < 34) y = 132;
    // And off the ship and its ball: they are what the player is flying.
    const on = (px: number, py: number) => Math.abs(x - px) < 84 && Math.abs(y + 8 - py) < 50;
    if (on(sx, sy) || on(bx, by)) y = by > sy ? (Math.min(sy, by) - 78 > 78 ? sy - 78 : by + 56) : sy + 56 < FLAIL_H - 50 ? sy + 56 : by - 90;
    const a = Math.min(1, (66 - age) / 16);
    // Which of the five it is: the row at the top right fills with it.
    say("Big swing", x, y, 20 + 8 * pop, "#FFD27A", a, 76);
    say(big.n <= FLAIL_SWINGS ? `${big.n} of ${FLAIL_SWINGS}` : "All five made", x, y + 20, 13, "#FFE9CC", a, 76);
  }
}

/** This swing's count: four studs over the ball, lit one by one, going out as the swing runs out. The fourth is a big swing. */
function drawCount(c: Ctx, s: FlailState, bx: number, by: number): void {
  if (s.ended || !s.comboLeft || s.combo < 1) return;
  const on = s.combo % FLAIL_SWING_KILLS || FLAIL_SWING_KILLS;
  // The four stay up a moment, all lit, then the next four start.
  if (on === FLAIL_SWING_KILLS && s.comboLeft < FLAIL_SWING_TICKS - 16) return;
  const x = clamp(bx, 34, FLAIL_W - 34);
  const y = by - 38 < 62 ? by + 38 : by - 38;
  const left = s.comboLeft / FLAIL_SWING_TICKS;
  c.fillStyle = "rgba(14,8,10,0.78)";
  c.beginPath();
  if (typeof c.roundRect === "function") c.roundRect(x - 27, y - 8, 54, 16, 8);
  c.fill();
  for (let i = 0; i < FLAIL_SWING_KILLS; i++) {
    const px = x - 18 + i * 12;
    c.fillStyle = i < on ? "#FFD27A" : "rgba(255,226,190,0.28)";
    c.beginPath();
    c.arc(px, y - 1, i < on ? 4 : 3, 0, TAU);
    c.fill();
  }
  c.fillStyle = left > 0.35 ? "#FFE9CC" : "#FF8A5A";
  c.fillRect(x - 20, y + 5, 40 * left, 1.8);
}

/**
 * The ball's own edge, over any fire behind it: pale iron, amber once it burns, and a thick red-hot one when it is burning and coming
 * at you, from Normal up (when your own ball costs a shield).
 */
function drawBallRim(c: Ctx, s: FlailState, x: number, y: number, hot: boolean): void {
  if (!hot || !FLAIL_LEVELS[s.plan.level].selfHurt) return;
  const dx = s.sx - s.bx;
  const dy = s.sy - s.by;
  const d = Math.max(1, Math.hypot(dx, dy));
  const closing = ((s.bvx - s.svx) * dx + (s.bvy - s.svy) * dy) / d;
  const danger = span(closing, FLAIL_SELF_CLOSE * 0.5, FLAIL_SELF_CLOSE * 1.6) * (1 - span(d / 256, 70, 96));
  if (danger <= 0) return;
  c.strokeStyle = `rgba(255,74,48,${danger.toFixed(2)})`;
  c.lineWidth = 2 + 2.4 * danger;
  c.beginPath();
  c.arc(x, y, FLAIL_BALL_R + 3, 0, TAU);
  c.stroke();
  c.strokeStyle = `rgba(255,240,214,${(0.9 * danger).toFixed(2)})`;
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, FLAIL_BALL_R + 1, 0, TAU);
  c.stroke();
}

/* ============================== The frame ============================== */

export function drawFlail(c: Ctx, s: FlailState, size: CanvasSize): void {
  const { k, ox, oy } = flailFit(size.width, size.height);
  const low = arcadeReducedEffects();
  const shared = roundEndNow("flail");
  const won = s.ended === 1;
  const still = shared?.still ?? reducedMotion();
  const ms = FLAIL_FINISH_MS[won ? "win" : "loss"];
  const age = !s.ended ? -1 : still || (shared && shared.phase !== "finish") ? ms : shared ? performance.now() - shared.startedAt : finishPlaqueAge(c, s.tick, "flail");
  const end = s.ended ? clamp01(age / ms) : 0;
  const t = still ? 0 : s.tick / 60 + (s.ended ? Math.max(0, age) / 1000 : 0);
  const paint = (g: Ctx) => {
    const wide = size.width / FLAIL_W;
    g.scale(wide, wide);
    paintFloor(g, 0, 0, FLAIL_W, size.height / wide);
  };
  const back = floorLayer("flail", size.width, size.height, typeof window === "undefined" ? 1 : arcadeCanvasRatio(), paint);
  if (back) c.drawImage(back as CanvasImageSource, 0, 0, size.width, size.height);
  else {
    c.save();
    paint(c);
    c.restore();
  }

  const knock = still || s.ended ? null : jolt(s);
  /** The fight itself, painted again on the strip under the play canvas, so a ship coming in from the foot isn't cut at a line. */
  const world = (c: Ctx, under: boolean) => {
    c.save();
    c.translate(ox, oy);
    c.scale(k, k);
    c.save();
    if (knock) c.translate(knock.x, knock.y);
    if (FLAIL_LEVELS[s.plan.level].bossHp === 3) {
      // Easy shows how far a mine reaches.
      for (const e of s.enemies) {
        if (e.kind !== MINE) continue;
        dash(c, [3, 8]);
        c.strokeStyle = "rgba(255,170,120,0.75)";
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(e.x / 256, e.y / 256, FLAIL_BLAST, 0, TAU);
        c.stroke();
        dash(c, []);
      }
    }
    // Where the arena ends, once the ship is near a side that isn't the screen's own.
    if (!s.ended) {
      const near = (gap: number, room: number) => (room > 3 ? clamp01(1 - (gap - 13) / 60) * 0.4 : 0);
      const sides: readonly (readonly [number, number, number, number, number])[] = [
        [near(s.sx / 256, ox), 0, 0, 0, FLAIL_H], [near(FLAIL_W - s.sx / 256, ox), FLAIL_W, 0, FLAIL_W, FLAIL_H],
        [near(s.sy / 256, oy), 0, 0, FLAIL_W, 0], [near(FLAIL_H - s.sy / 256, oy), 0, FLAIL_H, FLAIL_W, FLAIL_H],
      ];
      for (const [a, x0, y0, x1, y1] of sides) {
        if (a <= 0) continue;
        dash(c, [3, 9]);
        c.strokeStyle = `rgba(255,214,190,${(a * 1.4).toFixed(2)})`;
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
        dash(c, []);
      }
    }
    drawEmbers(c, t);
    drawTies(c, s);
    if (!s.ended || won) drawRibbon(c, s, flailCold(s) ? Infinity : FLAIL_LEVELS[s.plan.level].hot, FLAIL_LEVELS[s.plan.level].hot, low);
    for (const e of s.enemies) drawEnemy(c, s, e, t, low);
    if (won) drawWin(c, s, end, low);

    const sx = s.sx / 256;
    const sy = s.sy / 256;
    const bx = s.bx / 256;
    const by = s.by / 256;
    const lost = s.ended === 2;
    const timed = s.ended === 3;
    const cold = flailCold(s);
    // Lit as burning only while it would break armour (flailHot), so the picture never promises a hit it won't give.
    const burns = flailHot(s);
    const hot = cold ? 0 : burns ? 1 : 0.45 * span(s.speed, FLAIL_LEVELS[s.plan.level].hot * 0.75, FLAIL_LEVELS[s.plan.level].hot);
    drawMoments(c, s, low, still, s.ended !== 0);
    const shipGone = lost ? span(end, 0.02, 0.12) : 0;
    if (shipGone < 1) {
      const was = c.globalAlpha;
      const blink = !still && !s.ended && s.inv > 0 && Math.floor(s.inv / 5) % 2 === 1 ? 0.35 : 1;
      shadow(c, sx, sy, 13);
      drawChain(c, sx, sy, bx, by, hot);
      const heading = shipHeading(c, s);
      additive(c, true);
      glow(c, sx, sy, 50, [40, 160, 255], timed ? 0.15 : 0.7);
      const v = Math.hypot(s.svx, s.svy) / 256;
      if (v > 0.6 && !timed) streak(c, sx - Math.cos(heading) * 8, sy - Math.sin(heading) * 8, Math.cos(heading), Math.sin(heading), 14 + v * 3, 5, CYAN, 0.9);
      additive(c, false);
      c.globalAlpha = was * blink * (1 - shipGone) * (timed ? 0.55 : 1);
      drawSpriteAt(c, "ship", sx, sy, heading, 13, "#EEF2FF");
      c.globalAlpha = was;
    }
    // The ball, its spikes lit once it can open armour. A lost ship's ball drifts on alone.
    const drift = lost || timed ? end * 26 : 0;
    const ballX = bx + (s.bvx / 256) * drift * 0.4;
    const ballY = by + (s.bvy / 256) * drift * 0.4;
    shadow(c, ballX, ballY, FLAIL_BALL_R, 0.9);
    if (hot > 0) {
      additive(c, true);
      glow(c, ballX, ballY, FLAIL_BALL_R * 3, FIRE, 0.75 * hot * (lost || timed ? 1 - end : 1));
      additive(c, false);
    }
    drawSpriteAt(c, hot > 0.5 && !timed ? "hot" : "ball", ballX, ballY, Math.atan2(by - sy, bx - sx), FLAIL_BALL_R, "#57504F");
    if (!s.ended) drawWind(c, s, ballX, ballY, cold);
    if (!s.ended) drawBallRim(c, s, ballX, ballY, burns);
    if (!s.ended) drawComing(c, s);
    drawCount(c, s, bx, by);
    if (!s.ended) drawWords(c, s, still);
    if (lost) drawLost(c, sx, sy, end, low);
    if (timed) {
      additive(c, true);
      neonRing(c, sx, sy, 150 * (1 - easeIn(span(end, 0, 0.6))) + 20, 2, CYAN, 0.9 * (1 - span(end, 0.55, 0.75)));
      additive(c, false);
    }
    c.restore();
    if (!under && !s.ended && s.tick < 260 && !(s.acted && s.tick > 100)) spaceLabel(c, "Drag anywhere, swing the ball", FLAIL_W / 2, FLAIL_H - 60, 16, "#FFE6CC", Math.min(1, (260 - s.tick) / 30));
    c.restore();
  };
  world(c, false);
  actionFoot(c, size.width, size.height, (g, foot) => {
    g.save();
    g.scale(size.width / FLAIL_W, size.width / FLAIL_W);
    paintFloor(g, 0, size.height / (size.width / FLAIL_W), FLAIL_W, foot / (size.width / FLAIL_W));
    g.restore();
    world(g, true);
  });

  const hurt = [...s.events].reverse().find((e) => e.k === "hurt");
  if (!s.ended && hurt && s.tick - hurt.t < 24) edgeFlush(c, size.width, size.height, RED, 0.8 * (1 - (s.tick - hurt.t) / 24));
  if (hudInWorld()) {
    c.save();
    const q = Math.min(1, size.width / FLAIL_W);
    c.scale(q, q);
    drawHud(c, s, size.width / q);
    c.restore();
  }
}

/** A knock when a shield goes or a mine blows (never under reduced motion). */
function jolt(s: FlailState): { x: number; y: number } | null {
  // A wreck: the picture goes the way the ball was going and comes back, 3 px at most.
  const hit = s.events.length ? [...s.events].reverse().find((q) => q.k === "kill") : undefined;
  const since = hit ? s.tick - hit.t : 99;
  if (hit && since < 8) {
    const v = Math.max(1, Math.hypot(hit.vx, hit.vy));
    const k = 3 * (1 - since / 8) ** 2;
    const louder = s.events.some((q) => q.t >= hit.t && (q.k === "blast" || q.k === "hurt"));
    if (!louder) return { x: (hit.vx / v) * k, y: (hit.vy / v) * k };
  }
  const e = [...s.events].reverse().find((q) => q.k === "hurt" || q.k === "blast" || q.k === "bossHit");
  const age = e ? s.tick - e.t : 99;
  if (age > 12) return null;
  const k = (1 - age / 12) * 5;
  return { x: (hash(age, 1) - 0.5) * k * 2, y: (hash(age, 2) - 0.5) * k * 2 };
}

function drawHud(c: Ctx, s: FlailState, w: number): void {
  hudShade(c, w);
  const max = FLAIL_LEVELS[s.plan.level].shields;
  for (let i = 0; i < max; i++) shield(c, 18 + i * 19, 20, i < s.shields);
  dotRow(c, w - 14, 20, s.ended === 1 ? FLAIL_WAVES : Math.max(0, s.wave), FLAIL_WAVES, [255, 96, 72]);
  dotRow(c, w - 14, 34, s.bigs, FLAIL_SWINGS, [255, 200, 96]);
}

/* ============================== The game ============================== */

export const FLAIL_FX: ArcadeFxSpec<FlailAnyState> = {
  game: "flail",
  world: "retro",
  width: FLAIL_W,
  height: FLAIL_H,
  shake: false,
  textInset: 40,
  // The game draws its own moments (its finish and labels too), so the shared layer only marks a mistake.
  events: [],
  edgeGlow: false,
  misses: [{ count: (s) => (isFlailThrow(s) ? FLAIL_THROW_LEVELS : FLAIL_LEVELS)[s.plan.level].shields - s.shields }],
};

/** The picture of a state, by its own stamp: flailRev 1 and 2 here, flailRev 3 in flailThrow.renderer.ts. */
export const drawFlailAny = (c: Ctx, s: FlailAnyState, size: CanvasSize): void => (isFlailThrow(s) ? drawFlailThrow(c, s, size) : drawFlail(c, s, size));
export function flailArtGame(level?: Level | null, rev?: number): ArcadeGame<FlailAnyState, ArcadeInputEvent | null> {
  preloadSpaceArt("flail");
  return { ...flailAnyGameFor(level, rev), draw: drawFlailAny };
}
export function flailPlayGame(level?: Level | null, rev?: number): ArcadeGame<FlailAnyState, ArcadeInputEvent | null> {
  const g = flailArtGame(level, rev);
  return { ...g, draw: withArcadeFx(FLAIL_FX, g.draw) };
}

/* ============================== The reveal's run picture ============================== */

export const FLAIL_RUN_COLOURS = { path: "#D8CFCB", hot: "#FFB020", wreck: "#FF4A3A", big: "#FFE08A", hurt: "#22D6FF", home: "#22D6FF" } as const;
export interface FlailRunPictureData {
  path: readonly (readonly [number, number, number])[];
  /** flailRev 3: each throw's own way out and home, drawn in place of the ball's whole path. */
  loops?: readonly { out: readonly (readonly [number, number])[]; home: readonly (readonly [number, number])[]; cut: number }[];
  wrecks: readonly { x: number; y: number; n: number }[];
  hurts: readonly { x: number; y: number }[];
  bigMarks: readonly { x: number; y: number }[];
}
/** The arena with the ball's whole flight on it, burning where it burned, each wreck, big swing and lost shield. */
export function drawFlailRunPicture(c: Ctx, d: FlailRunPictureData, size: { width: number; height: number }): void {
  const { k, ox, oy } = flailFit(size.width, size.height);
  c.save();
  c.translate(ox, oy);
  c.scale(k, k);
  paintFloor(c, -ox / k, -oy / k, (size.width - ox) / k, (size.height - oy) / k);
  c.lineCap = "round";
  c.lineJoin = "round";
  const loops = d.loops ?? [];
  // Every throw as a loop, out amber and home cyan: the more it cut, the brighter. The swinging in between is left out.
  for (const loop of loops) {
    const a = loop.cut >= 5 ? 0.85 : loop.cut >= 2 ? 0.4 : 0.2;
    for (const [way, rgb] of [[loop.out, "255,176,32"], [[...loop.out.slice(-1), ...loop.home], "34,214,255"]] as const) {
      c.strokeStyle = `rgba(${rgb},${a})`;
      c.lineWidth = loop.cut >= 5 ? 2.4 : 1.4;
      c.beginPath();
      way.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.stroke();
    }
  }
  for (const hot of loops.length ? [] : [0, 1]) {
    c.strokeStyle = hot ? "rgba(255,176,32,0.7)" : "rgba(224,214,210,0.34)";
    c.lineWidth = hot ? 2.6 : 1.4;
    c.beginPath();
    for (let i = 1; i < d.path.length; i++) {
      const p = d.path[i - 1]!;
      const q = d.path[i]!;
      if (q[2] !== hot) continue;
      c.moveTo(p[0], p[1]);
      c.lineTo(q[0], q[1]);
    }
    c.stroke();
  }
  for (const w of d.wrecks) {
    c.fillStyle = w.n === BOSS ? "#FFB08A" : FLAIL_RUN_COLOURS.wreck;
    c.strokeStyle = "rgba(20,4,6,0.95)";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(w.x, w.y, w.n === BOSS ? 15 : 6.5, 0, TAU);
    c.fill();
    c.stroke();
  }
  for (const b of d.bigMarks) neonRing(c, b.x, b.y, 20, 2.4, [255, 224, 138], 1);
  for (const h of d.hurts) {
    c.save();
    c.translate(h.x, h.y);
    c.scale(1.7, 1.7);
    shield(c, 0, 0, true);
    c.strokeStyle = "#120507";
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-1, -6);
    c.lineTo(2, -1.5);
    c.lineTo(-1.5, 1);
    c.lineTo(1, 7);
    c.stroke();
    c.restore();
  }
  c.restore();
}

/**
 * Flail thrown: its picture (flailRev 3, Retro, 1 Jan 2027; display only). The signed arena, sprites, ribbon, fires and win and
 * loss finishes are the same ones flailRev 1 and 2 use (flailKit.renderer.ts). New here, from the prototype Joe passed
 * (docs/prototypes/flail-dec31/): the line a throw would take, the swing's speed round the ball, the way home as it bends, the
 * whole loop left glowing, and a slash of light through each ship a full-speed throw cuts.
 *
 * Drawn = collides: each sprite's outer edge is its radius in the sim (FLAIL_R), 2 px over at most, and the lines come from the
 * sim's own flight (flailAim, flailLookHome), so they never promise a hit it won't give. Everything else is light and shadow.
 *
 * Reads the state and the round-end moment; writes nothing back.
 */
import { actionFoot } from "./actionFoot.renderer";
import { reducedMotion } from "./art.renderer";
import type { CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { ARMOUR, BOSS, CHARGER, DRONE, FLAIL_BALL_R, FLAIL_H, FLAIL_R, FLAIL_W, FLAIL_WAVES, GUARD, HURT_BOSS, HURT_CHARGER, HURT_MINE, MINE, type FlailKind } from "./flail";
import {
  AMBER, ASH, boom, CYAN, drawChain, drawEmbers, drawLost, drawRibbon, drawSpriteAt, drawWin, FIRE, flailFit, FLAIL_FINISH_MS, floorLayer, LIGHT, links, paintFloor, plain, RED, shadow, shield, shipHeading, SPRITE, streak,
} from "./flailKit.renderer";
import {
  BALL_CHAIN, BALL_HOME, BALL_OUT, flailAim, FLAIL_CHAIN_KILL, flailLookHome, FLAIL_CUT, FLAIL_CUTS, FLAIL_PAR_FULL, FLAIL_THROW_BLAST, FLAIL_THROW_BLAST_SHIP, FLAIL_THROW_CHARGE, FLAIL_THROW_LEVELS, FLAIL_THROW_MIN,
  type FlailLook, type FlailThrowEnemy, type FlailThrowEvent, type FlailThrowState,
} from "./flailThrow";
import { hudInWorld } from "./hudPlacement";
import { additive, clamp, clamp01, dash, easeIn, easeOut, glow, hash, rgba, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { dotRow, edgeFlush, hudShade, neonRing, spaceLabel, sparks } from "./spaceArt.renderer";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow } from "@/lib/roundEnd/moment";

const WHITE: Rgb = [255, 246, 220];
const HOME: Rgb = [120, 232, 255];
/** A ball fast enough to break a ship draws amber; slower is ash. */
const QUICK = FLAIL_CHAIN_KILL;

const latest = (s: FlailThrowState, k: FlailThrowEvent["k"], within: number): FlailThrowEvent | null => {
  for (let i = s.events.length - 1; i >= 0; i--) if (s.events[i]!.k === k) return s.tick - s.events[i]!.t < within ? s.events[i]! : null;
  return null;
};

/** The throw it would be now, worked out once a state. */
const aims = new WeakMap<object, FlailLook>();
function aimOf(s: FlailThrowState): FlailLook | null {
  if (s.ended || !s.down || s.mode !== BALL_CHAIN || s.speed < FLAIL_THROW_MIN) return null;
  let look = aims.get(s);
  if (!look) aims.set(s, (look = flailAim(s)));
  return look;
}

/* ============================== The lines that say what a throw will do ============================== */

/** Dots along a flight, 13 px apart, moving the way it will go when `move` is given. */
function dots(c: Ctx, path: FlailLook["path"], rgb: Rgb, a: number, size: number, move: number): void {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]) / 256;
  const was = c.globalAlpha;
  c.fillStyle = plain(rgb);
  let left = move ? (move * 1.4) % 13 : 6;
  let far = 0;
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = [path[i - 1]![0] / 256, path[i - 1]![1] / 256];
    const [x1, y1] = [path[i]![0] / 256, path[i]![1] / 256];
    const d = Math.hypot(x1 - x0, y1 - y0);
    for (; left <= d; left += 13) {
      const k = d ? left / d : 0;
      const at = (far + left) / Math.max(1, total);
      c.globalAlpha = was * a * (1 - at * 0.45);
      c.beginPath();
      c.arc(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, size * (1 - at * 0.35), 0, TAU);
      c.fill();
    }
    left -= d;
    far += d;
  }
  c.globalAlpha = was;
}
/** A ring round every ship a flight would break. */
function targets(c: Ctx, s: FlailThrowState, look: FlailLook, rgb: Rgb, a: number): void {
  c.strokeStyle = rgba(rgb, a);
  c.lineWidth = 2.2;
  for (const e of s.enemies) {
    if (!look.hits.includes(e.id)) continue;
    c.beginPath();
    c.arc(e.x / 256, e.y / 256, FLAIL_R[e.kind] + 4.5, 0, TAU);
    c.stroke();
  }
}
/** Before letting go: where it would fly and where it would stop. Short and grey, then amber, then white-hot at full speed. */
function drawThrowLine(c: Ctx, s: FlailThrowState, look: FlailLook): void {
  const quick = s.speed >= QUICK;
  const rgb = look.hot ? WHITE : quick ? AMBER : ASH;
  const a = look.hot ? 0.95 : quick ? 0.7 : 0.45;
  dots(c, look.path, rgb, a, look.hot ? 3 : quick ? 2.4 : 1.8, 0);
  const end = look.path[look.path.length - 1]!;
  const back = look.path[Math.max(0, look.path.length - 6)]!;
  const t = Math.atan2(end[1] - back[1], end[0] - back[0]);
  const x = end[0] / 256;
  const y = end[1] / 256;
  c.strokeStyle = rgba(rgb, a);
  c.lineWidth = 2.6;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x - Math.sin(t) * 8, y + Math.cos(t) * 8);
  c.lineTo(x + Math.sin(t) * 8, y - Math.cos(t) * 8);
  c.stroke();
  targets(c, s, look, rgb, a);
}
/** The swing's speed, round the ball: the ring closes at full speed, then beats white. */
function drawSpeed(c: Ctx, s: FlailThrowState, x: number, y: number, still: boolean): void {
  if (s.mode !== BALL_CHAIN || s.speed < 768) return;
  const k = clamp01(s.speed / FLAIL_THROW_LEVELS[s.plan.level].full);
  const full = k >= 1;
  const r = FLAIL_BALL_R + 7;
  const beat = full && !still ? 0.5 + 0.5 * Math.sin(s.tick * 0.5) : 0;
  c.lineCap = "butt";
  c.lineWidth = 4.6;
  c.strokeStyle = "rgba(14,4,4,0.7)";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.lineWidth = full ? 3.4 + beat * 1.4 : 2.8;
  c.strokeStyle = full ? "#FFFFFF" : s.speed >= QUICK ? "#FFC45C" : "#C4C8D2";
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k);
  c.stroke();
  if (!full) return;
  additive(c, true);
  neonRing(c, x, y, r + 3 + beat * 3, 1.6, AMBER, 0.6);
  additive(c, false);
}
/** The throw so far, out and home, as one line of embers: this is what makes it read as one loop. It cools once the ball is caught. */
function drawLoop(c: Ctx, s: FlailThrowState): void {
  const got = s.mode === BALL_CHAIN ? latest(s, "catch", 45) : null;
  const fade = s.mode !== BALL_CHAIN ? 1 : got ? 1 - (s.tick - got.t) / 45 : 0;
  if (fade <= 0 || s.path.length < 3) return;
  additive(c, true);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const [w, a] of [[9, 0.1], [2.2, 0.42]] as const) {
    c.lineWidth = w;
    c.strokeStyle = rgba(s.hot ? [255, 140, 50] : [226, 200, 190], a * fade);
    c.beginPath();
    s.path.forEach((p, i) => (i ? c.lineTo(p[0] / 256, p[1] / 256) : c.moveTo(p[0] / 256, p[1] / 256)));
    c.stroke();
  }
  additive(c, false);
}

/* ============================== Ships ============================== */

function drawShip(c: Ctx, s: FlailThrowState, e: FlailThrowEnemy, t: number, low: boolean, fade: number): void {
  const x = e.x / 256;
  const y = e.y / 256;
  const r = FLAIL_R[e.kind];
  const rgb = LIGHT[e.kind];
  const was = c.globalAlpha;
  c.globalAlpha = was * fade;
  shadow(c, x, y, r);
  if (e.kind === MINE && !s.ended) {
    // Inside this ring its blast takes a shield.
    const close = 1 - span(Math.hypot(e.x - s.sx, e.y - s.sy) / 256, FLAIL_THROW_BLAST_SHIP + 10, FLAIL_THROW_BLAST_SHIP + 70);
    if (close > 0) {
      c.fillStyle = `rgba(255,60,40,${(0.1 * close).toFixed(3)})`;
      c.strokeStyle = `rgba(255,132,104,${(0.85 * close).toFixed(3)})`;
      c.lineWidth = 1.6;
      dash(c, [5, 6]);
      c.beginPath();
      c.arc(x, y, FLAIL_THROW_BLAST_SHIP, 0, TAU);
      c.fill();
      c.stroke();
      dash(c, []);
    }
  }
  const at = e.clock % FLAIL_THROW_CHARGE.cycle;
  const held = e.kind === CHARGER && at > FLAIL_THROW_CHARGE.aim;
  additive(c, true);
  if (!low || e.kind === BOSS) glow(c, x, y, r * 2.1, rgb, e.kind === MINE ? 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(t * 5 + e.id)) : 0.5);
  const v = Math.hypot(e.vx, e.vy);
  if (v > 360 && (e.kind === DRONE || e.kind === CHARGER)) streak(c, x, y, e.vx, e.vy, e.kind === CHARGER ? 90 : 42, r * 0.4, rgb, 0.85);
  if (held && at < FLAIL_THROW_CHARGE.go) {
    // Taking aim: the line it will fly, thin while it still turns, solid once it is held.
    const set = at >= FLAIL_THROW_CHARGE.lock;
    c.strokeStyle = set ? "rgba(255,226,150,0.98)" : "rgba(255,190,80,0.7)";
    c.lineWidth = set ? 2.6 : 1.2;
    if (!set) dash(c, [8, 7], -s.tick);
    c.beginPath();
    c.moveTo(x + (e.fx / 256) * r, y + (e.fy / 256) * r);
    c.lineTo(x + (e.fx / 256) * 560, y + (e.fy / 256) * 560);
    c.stroke();
    dash(c, []);
  }
  additive(c, false);
  const heading = e.kind === ARMOUR ? t * 0.5 + e.id : e.kind === MINE || e.kind === BOSS ? 0 : held ? Math.atan2(e.fy, e.fx) : Math.atan2(s.sy - e.y, s.sx - e.x);
  drawSpriteAt(c, SPRITE[e.kind], x, y, heading, r, plain(rgb));
  if (e.kind === BOSS) {
    const full = FLAIL_THROW_LEVELS[s.plan.level].bossHp;
    for (let i = 0; i < full; i++) {
      const a = -Math.PI / 2 + (i - (full - 1) / 2) * 0.3;
      c.fillStyle = i < e.hp ? "#FFE08A" : "rgba(70,16,20,0.9)";
      c.strokeStyle = "rgba(20,4,6,0.95)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(x + Math.cos(a) * 22, y + Math.sin(a) * 22 + 22, 3.4, 0, TAU);
      c.fill();
      c.stroke();
    }
    if (e.hit > 0) {
      additive(c, true);
      glow(c, x, y, r * 1.5, [255, 255, 255], 0.7 * (e.hit / 24));
      additive(c, false);
    }
  }
  c.globalAlpha = was;
}

/* ============================== What has just happened ============================== */

/** The light and fire of it, laid under the ship and the ball. */
function drawMoments(c: Ctx, s: FlailThrowState, low: boolean, still: boolean): void {
  for (let i = 0; i < s.events.length; i++) {
    const e = s.events[i]!;
    const age = s.tick - e.t;
    if (age > 34) continue;
    const x = e.x / 256;
    const y = e.y / 256;
    if (e.k === "kill" && !(s.ended && e.n === BOSS)) {
      const big = e.n === BOSS ? 90 : e.n === ARMOUR || e.n === GUARD ? 40 : e.n === MINE ? 46 : 28;
      const a = Math.atan2(e.vy, e.vx);
      // How hard it was hit: a full-speed throw carries the wreck the way it was going.
      const hard = span(Math.hypot(e.vx, e.vy), 1500, 4600);
      if (age < 3 && !still) {
        additive(c, true);
        glow(c, x, y, big * 2.4, [255, 250, 236], 1);
        neonRing(c, x, y, big * 0.7 + age * 7, 3, [255, 236, 200], 1);
        additive(c, false);
      }
      boom(c, x + Math.cos(a) * hard * easeOut(age / 24) * 16, y + Math.sin(a) * hard * easeOut(age / 24) * 16, big, (age + 1) / 35, e.t + i);
      additive(c, true);
      if (hard > 0.3 && age < 13) {
        // The cut: a blade of light through the ship, along the ball's own way.
        const k = 1 - age / 13;
        const long = (big * 1.5 + 34 * hard) * (0.6 + 0.4 * easeOut((age + 1) / 5));
        streak(c, x + Math.cos(a) * long * 0.55, y + Math.sin(a) * long * 0.55, e.vx, e.vy, long * 1.6, 5 * k, [255, 244, 214], 0.95 * k);
        streak(c, x + Math.cos(a) * long * 0.3, y + Math.sin(a) * long * 0.3, -e.vx, -e.vy, long * 0.6, 5 * k, [255, 244, 214], 0.95 * k);
      }
      const wide = 1.5 - hard * 0.85;
      sparks(c, x, y, low ? 10 : 20, big * (2.6 + hard * 1.5), (age + 1) / 36, e.t + i * 7, ["#FFD27A", "#FFF0D0", plain(LIGHT[e.n as FlailKind] ?? RED)], 1.6, a - wide, a + wide);
      additive(c, false);
    } else if (e.k === "blast" && age < 24) {
      additive(c, true);
      glow(c, x, y, FLAIL_THROW_BLAST * 1.1, FIRE, 0.65 * (1 - age / 24));
      neonRing(c, x, y, FLAIL_THROW_BLAST * easeOut((age + 1) / 14), 3.4, FIRE, 1 - age / 24);
      additive(c, false);
    } else if (e.k === "clang" && age < 16) {
      additive(c, true);
      glow(c, x, y, 34, ASH, 0.8 * (1 - age / 16));
      sparks(c, x, y, 12, 52, (age + 1) / 17, e.t + i, ["#E8E4E2", "#FFFFFF"], 1.5);
      additive(c, false);
    } else if (e.k === "bossHit" && age < 26) {
      additive(c, true);
      neonRing(c, x, y, 20 + easeOut(age / 26) * 70, 2.2, AMBER, 1 - age / 26);
      sparks(c, x, y, 26, 120, (age + 1) / 27, e.t, ["#FFD0A0", "#FFF2D8"], 1.8);
      additive(c, false);
    } else if (e.k === "hurt") {
      additive(c, true);
      neonRing(c, x, y, 16 + easeOut(age / 34) * 56, 2.4, CYAN, 1 - age / 34);
      sparks(c, x, y, 20, 90, (age + 1) / 35, e.t, ["#BFF2FF", "#22D6FF"], 1.6);
      additive(c, false);
    } else if (e.k === "throw" && age < 20) {
      // The chain lets go: a flash where the ball was, and sparks off the way it came.
      const a = Math.atan2(e.vy, e.vx);
      additive(c, true);
      neonRing(c, x, y, 14 + easeOut(age / 20) * (e.n === 3 ? 64 : 30), 2.4, e.n === 3 ? AMBER : ASH, 1 - age / 20);
      sparks(c, x, y, e.n * 7, 40 + e.n * 22, (age + 1) / 21, e.t, ["#FFF0D0", "#FFC26A"], 1.6, a + 2.5, a + 3.8);
      additive(c, false);
    } else if (e.k === "call" && age < 18) {
      additive(c, true);
      neonRing(c, x, y, 44 - age * 1.4, 2.2, CYAN, 1 - age / 18);
      additive(c, false);
    } else if (e.k === "catch" && age < 20) {
      additive(c, true);
      glow(c, s.sx / 256, s.sy / 256, 70, CYAN, 0.7 * (1 - age / 20));
      neonRing(c, s.sx / 256, s.sy / 256, 18 + easeOut(age / 20) * 30, 2.2, CYAN, 1 - age / 20);
      additive(c, false);
    }
  }
}

const TOOK: Readonly<Record<number, string>> = { [HURT_MINE]: "Mine blast", [HURT_CHARGER]: "Charger", [HURT_BOSS]: "The boss" };
/** What a cleared wave was worth: both marks, one of them, or neither. */
const clearedAs = (s: FlailThrowState, wave: number): string =>
  `Wave ${wave} cleared${(s.neat[wave - 1] ?? 0) >= FLAIL_PAR_FULL ? ", few throws" : ""}${(s.pace[wave - 1] ?? 0) >= FLAIL_PAR_FULL ? ", quick" : ""}`;
/** Its words and its count, over everything, all of them kept on the screen. */
function drawWords(c: Ctx, s: FlailThrowState, still: boolean): void {
  const sx = s.sx / 256;
  const sy = s.sy / 256;
  const say = (text: string, x: number, y: number, size: number, colour: string, a: number, half: number) => spaceLabel(c, text, clamp(x, half, FLAIL_W - half), clamp(y, 64, FLAIL_H - 24), size, colour, clamp01(a));
  // The arena's own words keep off the ship.
  const top = sy < 210 ? 330 : 92;
  const wave = latest(s, "wave", 80);
  if (wave) {
    const age = s.tick - wave.t;
    const last = wave.n === FLAIL_WAVES;
    spaceLabel(c, last ? "The boss" : `Wave ${wave.n}`, FLAIL_W / 2, top, 22, last ? "#FFB08A" : "#FFE2CC", clamp01(Math.min(age / 8, (80 - age) / 18)));
  }
  const clear = latest(s, "clear", 80);
  if (clear) spaceLabel(c, clearedAs(s, clear.n), FLAIL_W / 2, top + 25, 15, "#FFD27A", clamp01(Math.min((s.tick - clear.t) / 8, (80 - (s.tick - clear.t)) / 18)));
  const under = sy < FLAIL_H - 110 ? 44 : -44;
  const hurt = latest(s, "hurt", 60);
  const slow = latest(s, "slow", 45);
  if (hurt) say(TOOK[hurt.n] ?? "Rammed", sx, sy - under, 16, "#C8F4FF", (60 - (s.tick - hurt.t)) / 16, 54);
  else if (slow && s.mode === BALL_CHAIN) say("Too slow to throw", sx, sy - under, 15, "#E8E4E2", (45 - (s.tick - slow.t)) / 14, 76);
  const got = latest(s, "catch", 55);
  if (s.mode !== BALL_CHAIN) {
    // The count rides with the ball and grows.
    if (s.cut <= 0) return;
    const kill = latest(s, "kill", 10);
    const pop = kill && !still ? 1 - (s.tick - kill.t) / 10 : 0;
    const by = s.by / 256;
    say(String(s.cut), s.bx / 256, by < 98 ? by + 40 : by - 38, Math.min(34, 17 + s.cut * 2) + pop * 9, s.cut >= FLAIL_CUT ? "#FFD27A" : "#FFFFFF", 1, 24);
  } else if (got && got.cut >= 2) {
    const big = got.cut >= FLAIL_CUT;
    say(big ? `Big cut, ${got.cut}` : `Cut ${got.cut}`, sx, sy + under, big ? 22 : 16, big ? "#FFD27A" : "#FFE9CC", (55 - (s.tick - got.t)) / 14, big ? 66 : 34);
  }
}
/** What to do with the thumb, until the ball has been caught twice. */
function hint(s: FlailThrowState): string {
  if (s.throws > 2 || (s.throws === 2 && s.mode === BALL_CHAIN)) return "";
  if (s.mode === BALL_OUT) return "Touch, and fly: it comes home to you";
  if (s.mode === BALL_HOME) return "Keep flying: it bends to you";
  return s.down && s.speed >= FLAIL_THROW_LEVELS[s.plan.level].full ? "Let go to throw it" : "Hold, and circle to swing";
}

/* ============================== The frame ============================== */

/** The knock of it: the picture goes the way the ball was going and comes back; a shake when a shield goes or a mine blows. Never under reduced motion. */
function jolt(s: FlailThrowState): { x: number; y: number } | null {
  const bad = latest(s, "hurt", 12) ?? latest(s, "blast", 12);
  if (bad) {
    const age = s.tick - bad.t;
    const k = (1 - age / 12) * 5;
    return { x: (hash(age, 1) - 0.5) * k * 2, y: (hash(age, 2) - 0.5) * k * 2 };
  }
  const hit = latest(s, "bossHit", 9) ?? latest(s, "kill", 9);
  if (!hit) return null;
  const v = Math.max(1, Math.hypot(hit.vx, hit.vy));
  const k = (1.6 + 2.4 * span(v, 1500, 4600)) * (1 - (s.tick - hit.t) / 9) ** 2;
  return { x: (hit.vx / v) * k, y: (hit.vy / v) * k };
}

export function drawFlailThrow(c: Ctx, s: FlailThrowState, size: CanvasSize): void {
  const { k, ox, oy } = flailFit(size.width, size.height);
  const low = arcadeReducedEffects();
  const shared = roundEndNow("flail");
  const won = s.ended === 1;
  const lost = s.ended === 2;
  const timed = s.ended === 3;
  const still = shared?.still ?? reducedMotion();
  const ms = FLAIL_FINISH_MS[won ? "win" : "loss"];
  const age = !s.ended ? -1 : still || (shared && shared.phase !== "finish") ? ms : shared ? performance.now() - shared.startedAt : finishPlaqueAge(c, s.tick, "flail");
  const phase = s.ended ? clamp01(age / ms) : 0;
  const lead = won ? 0.065 : s.killed >= s.plan.total - 1 ? -0.1 : 0;
  const end = phase > 0 && phase < 1 ? phase + lead * Math.sin(Math.PI * phase) : phase;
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
  const full = FLAIL_THROW_LEVELS[s.plan.level].full;
  const away = s.mode !== BALL_CHAIN;
  const look = aimOf(s);
  /** The way home from where the ball is, once it is called or has all but stopped: it bends as the ship moves. */
  const home = !s.ended && away && (s.mode === BALL_HOME || s.speed < QUICK) ? flailLookHome(s, s.sx, s.sy) : null;
  /** The fight itself, painted again on the strip under the play canvas, so a ship coming in from the foot isn't cut at a line. */
  const world = (c: Ctx, under: boolean) => {
    c.save();
    c.translate(ox, oy);
    c.scale(k, k);
    c.save();
    if (knock) c.translate(knock.x, knock.y);
    // Where the arena ends, once the ship is near a side that isn't the screen's own.
    if (!s.ended) {
      const near = (gap: number, room: number) => (room > 3 ? clamp01(1 - (gap - 13) / 60) * 0.56 : 0);
      const sides: readonly (readonly [number, number, number, number, number])[] = [
        [near(s.sx / 256, ox), 0, 0, 0, FLAIL_H], [near(FLAIL_W - s.sx / 256, ox), FLAIL_W, 0, FLAIL_W, FLAIL_H],
        [near(s.sy / 256, oy), 0, 0, FLAIL_W, 0], [near(FLAIL_H - s.sy / 256, oy), 0, FLAIL_H, FLAIL_W, FLAIL_H],
      ];
      dash(c, [3, 9]);
      c.lineWidth = 1.4;
      for (const [a, x0, y0, x1, y1] of sides) {
        if (a <= 0) continue;
        c.strokeStyle = `rgba(255,214,190,${a.toFixed(2)})`;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
      }
      dash(c, []);
    }
    drawEmbers(c, t);
    if (!s.ended || won) {
      drawLoop(c, s);
      drawRibbon(c, s, away ? (s.hot ? 1 : Infinity) : full, full, low);
    }
    if (home) dots(c, home.path, CYAN, s.mode === BALL_HOME ? 0.9 : 0.6, 2.3, still ? 1 : s.tick);
    for (const e of s.enemies) {
      // Still flying in, a formation can't hurt yet: it fades up.
      const form = e.form ? s.forms.find((f) => f.id === e.form) : undefined;
      drawShip(c, s, e, t, low, form && form.t < 45 ? 0.35 + 0.65 * (form.t / 45) : 1);
    }
    if (home) targets(c, s, home, HOME, 0.95);
    if (look) drawThrowLine(c, s, look);
    if (won) drawWin(c, s, end, low);

    const sx = s.sx / 256;
    const sy = s.sy / 256;
    const bx = s.bx / 256;
    const by = s.by / 256;
    drawMoments(c, s, low, still);
    const hot = away ? s.hot === 1 : s.speed >= full;
    const shipGone = lost ? span(end, 0.02, 0.12) : 0;
    if (shipGone < 1) {
      const was = c.globalAlpha;
      const blink = !still && !s.ended && s.inv > 0 && Math.floor(s.inv / 5) % 2 === 1 ? 0.35 : 1;
      const heading = shipHeading(c, s);
      const hx = Math.cos(heading);
      const hy = Math.sin(heading);
      shadow(c, sx, sy, 13);
      if (away) links(c, (p) => ({ x: sx - hx * (9 + p * 20) - Math.sin(t * 9 + p * 4) * p * 3 * hy, y: sy - hy * (9 + p * 20) + Math.sin(t * 9 + p * 4) * p * 3 * hx }), 4, 0);
      else drawChain(c, sx, sy, bx, by, hot ? 1 : 0);
      additive(c, true);
      glow(c, sx, sy, 50, [40, 160, 255], timed ? 0.15 : away ? 0.4 : 0.7);
      const v = Math.hypot(s.svx, s.svy) / 256;
      if (v > 0.6 && !timed) streak(c, sx - hx * 8, sy - hy * 8, hx, hy, 14 + v * 3, 5, CYAN, 0.9);
      additive(c, false);
      c.globalAlpha = was * blink * (1 - shipGone) * (timed ? 0.55 : 1);
      drawSpriteAt(c, "ship", sx, sy, heading, 13, "#EEF2FF");
      c.globalAlpha = was;
    }
    // The ball: it spins while it is away. A lost ship's ball drifts on alone.
    const drift = lost || timed ? end * 10.4 : 0;
    const ballX = bx + (s.bvx / 256) * drift;
    const ballY = by + (s.bvy / 256) * drift;
    shadow(c, ballX, ballY, FLAIL_BALL_R, 0.9);
    if (hot) {
      additive(c, true);
      glow(c, ballX, ballY, FLAIL_BALL_R * 3, FIRE, 0.75 * (lost || timed ? 1 - end : 1));
      additive(c, false);
    }
    drawSpriteAt(c, hot && !timed ? "hot" : "ball", ballX, ballY, away ? t * 11 * s.spin : Math.atan2(by - sy, bx - sx), FLAIL_BALL_R, "#57504F");
    if (!s.ended) {
      drawSpeed(c, s, bx, by, still);
      drawWords(c, s, still);
    }
    if (lost) drawLost(c, sx, sy, end, low);
    if (timed) {
      additive(c, true);
      neonRing(c, sx, sy, 150 * (1 - easeIn(span(end, 0, 0.6))) + 20, 2, CYAN, 0.9 * (1 - span(end, 0.55, 0.75)));
      additive(c, false);
    }
    c.restore();
    const tell = under || s.ended ? "" : hint(s);
    if (tell) spaceLabel(c, tell, FLAIL_W / 2, s.sy / 256 > FLAIL_H - 100 ? FLAIL_H - 190 : FLAIL_H - 46, 16, "#FFE6CC");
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

  const hurt = s.ended ? null : latest(s, "hurt", 24);
  if (hurt) edgeFlush(c, size.width, size.height, RED, 0.8 * (1 - (s.tick - hurt.t) / 24));
  if (hudInWorld()) {
    c.save();
    const q = Math.min(1, size.width / FLAIL_W);
    c.scale(q, q);
    const w = size.width / q;
    hudShade(c, w);
    for (let i = 0; i < FLAIL_THROW_LEVELS[s.plan.level].shields; i++) shield(c, 18 + i * 19, 20, i < s.shields);
    dotRow(c, w - 14, 20, won ? FLAIL_WAVES : Math.max(0, s.wave), FLAIL_WAVES, [255, 96, 72]);
    dotRow(c, w - 14, 34, Math.min(s.cuts, FLAIL_CUTS), FLAIL_CUTS, [255, 200, 96]);
    c.restore();
  }
}

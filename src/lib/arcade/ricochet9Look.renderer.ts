/**
 * Moon Climb's look (ricoRev 9, the December 2026 looks build; display only;
 * docs/design/signed-dec-2026/ricochet/look): the moonlit shaft between two brick walls, his feet six tenths down the
 * picture, the court at its foot and the red bridge at its head. The night sinks and the moon grows as he climbs.
 *
 * The picture is 390 design px across and the shaft 278 of them, 1.112 to the sim's px. Every blade, star, lantern, ledge
 * and patch stands at the sim's place and size, and the Captain is fitted to the box the blades hit (his cape alone flies
 * past it), so what is seen is what hits. Nothing is written on the play screen: the race strip in the header carries the climb.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { actionGlow, actionHash, clamp01, mix, ramp } from "./actionArt";
import { drawActionCaptain } from "./actionCaptain.renderer";
import { disc, kept, lin, type Ctx } from "./actionFlat.renderer";
import { actionFoot, sceneBottom } from "./actionFoot.renderer";
import { reducedMotion } from "./art.renderer";
import type { CaptainDrawing } from "./captain2d.renderer";
import { celebrate } from "./captain2d/celebrate.data";
import { climb } from "./captain2d/climb.data";
import { coil } from "./captain2d/coil.data";
import { dangle } from "./captain2d/dangle.data";
import { hanglow } from "./captain2d/hanglow.data";
import { run } from "./captain2d/run.data";
import { wall } from "./captain2d/wall.data";
import { courseGhostsNow, drawGhostFigure, nearestCourseGhosts } from "./courseGhosts.renderer";
import type { CanvasSize } from "./engine";
import { MR, MR_FLIP, moonRaceBody, moonRaceClimbedPx, moonRaceCfg, moonRaceStun, moonRaceSurface, moonRules, SURF_VINE, type MoonRaceState } from "./moonRace";
import {
  MC_EAVES, MC_L, MC_R, MC_W, mcArch, mcBlade, mcCourt, mcIce, mcLantern, mcLedge, mcMoss, mcNight, mcNiche, mcSmoke, mcStar, mcSummit, mcVines, mcWalls,
  type McMoon,
} from "./ricochet9Parts.renderer";
import {
  MODE_CLING, MODE_FLIGHT, MODE_RIDE, MODE_STUN, moonRideHang, moonSizesOf, moonSkyAt, ninjaBodyFor, MOON_REV_FLIP, MOON_REV_HERO, MOON_REV_TALL, NINJA_WALL_L, NINJA_WALL_R, ninjaSurface, shurikenAt, SURF_ICE, SURF_MOSS,
  type MoonState,
} from "./ricochetNinja";

/** Design px to one of the sim's: the shaft fills the picture as signed. */
export const MC_Z = (MC_R - MC_L) / (NINJA_WALL_R - NINJA_WALL_L);
export const mcX = (x: number): number => 195 + (x - 195) * MC_Z;

/* ---------------------------------------------------------------- the camera */

export interface McFrame {
  /** Canvas px to a design px, and the picture's height in design px (the scenery under the canvas with it). */
  k: number;
  H: number;
}
/** Where his feet stand down the picture while he climbs, and on the court. */
const FEET = 0.6;
/** ricoRev 12 leaps a fifth further: his feet a little lower, so the wall he will land on is in the picture. */
const FEET_TALL = 0.68;
const COURT = 0.845;
const isTall = (s: { rev?: number }): boolean => (s.rev ?? 0) >= MOON_REV_TALL;
/** Half his box's height on a state's stamp. */
export const mcHalf = (s: { rev?: number }): number => ninjaBodyFor(s.rev).hh;
const feetOf = (s: MoonState): number => (s.y >> 8) - mcHalf(s);
/** The screen y (design px) of the tower's floor: everything stands on it. */
export const mcFoot = (f: McFrame, s: MoonState): number => Math.max(COURT * f.H, (isTall(s) ? FEET_TALL : FEET) * f.H + feetOf(s) * MC_Z);

/** Paints on the play canvas and on the scenery under it, from one camera. */
export function mcStage(c: Ctx, size: CanvasSize, paint: (g: Ctx, f: McFrame) => void): void {
  const k = size.width / MC_W;
  const f = { k, H: sceneBottom(c, size.width, size.height) / k };
  const at = (g: Ctx) => {
    g.save();
    g.scale(k, k);
    paint(g, f);
    g.restore();
  };
  at(c);
  actionFoot(c, size.width, size.height, at);
}

/** Nought at the court to one at the summit, by his best height. */
export const mcClimbed = (s: MoonState): number => clamp01(moonRaceClimbedPx(s) / moonRaceCfg(s).summit);
export function mcMoon(f: McFrame, s: MoonState): McMoon {
  const p = mcClimbed(s);
  const a = clamp01(p / 0.45);
  const b = clamp01((p - 0.45) / 0.55);
  return { x: mix(mix(224, 232, a), 196, b), y: mix(mix(0.46, 0.39, a), 0.33, b) * f.H, r: mix(mix(70, 74, a), 118, b * b), blaze: 0 };
}

/* ---------------------------------------------------------------- the tower */

/** The lanterns' niches in the walls, by the tower alone: [wall, height in the sim's px]. */
const niches = new WeakMap<object, readonly (readonly [number, number])[]>();
export function mcNiches(s: MoonState): readonly (readonly [number, number])[] {
  let list = niches.get(s.tower);
  if (list) return list;
  const made: [number, number][] = [];
  const top = (s.race!.top >> 8) - 90;
  const t = s.tower;
  for (let y = 78, i = 0; y < top; y += 128, i++) {
    const at = y + Math.round(actionHash(i, 77) * 44);
    const first = (i + (actionHash(i, 78) > 0.72 ? 1 : 0)) % 2;
    for (const wall of [first, 1 - first]) {
      if (t.patches.some((p) => p.wall === wall && at > p.lo - 34 && at < p.hi + 34) || t.katanas.some((k) => k.wall === wall && Math.abs(k.y - at) < 34)) continue;
      made.push([wall, at]);
      break;
    }
  }
  niches.set(t, (list = made));
  return list;
}

/** How the picture differs from play in a finish. */
export interface McScene {
  f: McFrame;
  foot: number;
  moon: McMoon;
  /** Seconds, for what sways and turns. */
  clock: number;
  /** 1 a wall lantern at this height (the sim's px) is lit, 0 out; between, it dies with a curl of smoke. */
  lit?: (y: number) => number;
  /** The bridge's lanterns, each by its place; and how dark the bridge has gone. */
  eave?: (x: number) => number;
  dark?: number;
  /** The blades: 1 out of the wall, 0 drawn back in. */
  blades?: number;
  /** False once the bridge's lanterns have been let go. */
  hung?: boolean;
  /** Gold running up both walls through their lanterns and meeting under the bridge, 0 to 1. */
  gold?: number;
  under?: (g: Ctx, sy: (h: number) => number) => void;
  him: (g: Ctx, sy: (h: number) => number) => void;
}

function mcGold(g: Ctx, H: number, top: number, part: number): void {
  const up = H - top - 36;
  const over = Math.hypot(163, 30);
  const go = part * (up + over);
  for (const [w, a] of [[9, 0.14], [3.4, 0.5], [1.6, 0.95]] as const) {
    g.strokeStyle = `rgba(255,${a > 0.9 ? 236 : 206},${a > 0.9 ? 170 : 110},${a})`;
    g.lineWidth = w;
    g.lineJoin = "round";
    for (const d of [-1, 1]) {
      const q = clamp01((go - up) / over);
      g.beginPath();
      g.moveTo(195 + d * 163, H);
      g.lineTo(195 + d * 163, H - Math.min(go, up));
      if (q > 0) g.lineTo(195 + d * 163 * (1 - q), top + 36 - 30 * q);
      g.stroke();
    }
  }
}

export function mcScene(g: Ctx, s: MoonState, o: McScene): void {
  const { f, foot } = o;
  const H = f.H;
  const sy = (h: number): number => foot - h * MC_Z;
  const still = reducedMotion();
  const clock = still ? 0 : o.clock;
  const t = s.tower;
  const seen = (h0: number, h1 = h0, room = 60) => sy(h1) < H + room && sy(h0) > -room;
  const top = sy((s.race!.top >> 8) - mcHalf(s));
  const size = moonSizesOf(s.rev);
  const lit = o.lit ?? (() => 1);

  mcNight(g, H, o.moon, 74 * mcClimbed(s));
  const wallTop = Math.max(0, top + 24);
  if (wallTop < H) mcWalls(g, wallTop, H, foot, H, o.moon.y);
  for (const [wall, y] of mcNiches(s)) {
    if (!seen(y)) continue;
    const on = lit(y);
    mcNiche(g, wall, sy(y), on);
    if (on < 0.5 && o.lit) mcSmoke(g, wall ? 358 : 32, sy(y) - 8, 0.8 * clamp01(1 - on * 2), y);
  }
  for (const p of t.patches) {
    if (!seen(p.lo, p.hi)) continue;
    const L = (p.hi - p.lo) * MC_Z;
    const x = p.wall ? MC_R : MC_L;
    const y = sy(p.hi);
    const key = `${p.kind}:${p.wall}:${Math.round(L)}`;
    if (p.kind === SURF_ICE) {
      kept(g, `patch:${key}`, x, y, [-40, -2, 80, L + 4], (q) => mcIce(q, p.wall, L));
      g.save();
      g.beginPath();
      g.rect(x - 40, y, 80, L);
      g.clip();
      actionGlow(g, x, y + L / 2, 60, "#8FDCFF", 0.2, 3);
      g.restore();
    } else if (p.kind === SURF_MOSS) kept(g, `patch:${key}`, x, y, [-50, -4, 100, L + 8], (q) => mcMoss(q, p.wall, L));
    else kept(g, `patch:${key}`, x, y, [-34, -4, 68, L + 8], (q) => mcVines(q, p.wall, L));
  }
  for (const l of t.ledges) if (seen(l.lo, l.hi, 140)) mcLedge(g, mcX(l.x), sy(l.hi), sy(l.lo), size.ledge * MC_Z);
  if (sy(0) < H + 4) mcCourt(g, sy(0), Math.max(60, H * (1 - COURT) + 4));
  if (top > -60 && top < H + 130) {
    const eave = o.eave ?? (() => 1);
    if (o.hung !== false) for (const x of [66, 324]) actionGlow(g, x, top + 46, 150, "#FF6A2C", 0.34 * eave(x), 3);
    mcSummit(g, top, o.dark ?? 0);
    if (o.hung !== false)
      for (const x of MC_EAVES) {
        const q = eave(x);
        const y = top + mcArch(x);
        mcLantern(g, x, y + 43, 11, q, { string: 9, sway: (actionHash(x, 3) - 0.5) * 0.12 + 0.03 * Math.sin(clock * 1.6 + x) });
        if (q < 0.4) mcSmoke(g, x, y + 32, 0.9 * (1 - q * 2.5), x);
      }
  }
  if (o.gold) {
    // The niches and the bridge's row blaze up with it.
    for (const [wall, y] of mcNiches(s)) if (seen(y)) actionGlow(g, wall ? 358 : 32, sy(y), 78, "#FF9A52", 0.8 * o.gold, 2);
    for (const x of [40, 100, 160, 230, 290, 350]) actionGlow(g, x, top + 48, 84, "#FF9A52", 0.34 * o.gold, 2);
    mcGold(g, H, top, o.gold);
  }
  for (const k of t.katanas) if (seen(k.y)) mcBlade(g, k.wall, sy(k.y), size.blade * MC_Z, size.bladeHalf * MC_Z, o.blades ?? 1);
  t.sky.forEach((l, i) => {
    if (s.gotSky[i]) return;
    const p = moonSkyAt(l, s.tick);
    if (p && seen(p.y)) mcLantern(g, mcX(p.x), sy(p.y), size.sky * MC_Z, 1, { sway: 0.05 * Math.sin(clock * 1.3 + i) });
  });
  for (const q of t.shurikens) {
    if (!seen(Math.min(q.y0, q.y0 + q.dy), Math.max(q.y0, q.y0 + q.dy))) continue;
    const p = shurikenAt(q, s.tick);
    const next = shurikenAt(q, s.tick + 1);
    const out = o.blades ?? 1;
    if (out <= 0.01) continue;
    const was = g.globalAlpha;
    g.globalAlpha = was * out;
    mcStar(g, mcX(p.x), sy(p.y), size.star * MC_Z, s.ended || still ? 0 : Math.sign(next.x - p.x), 0.4 + clock * 9);
    g.globalAlpha = was;
  }
  o.under?.(g, sy);
  o.him(g, sy);
}

/* ---------------------------------------------------------------- the Captain */

/** How tall he stands, in design px, that his body fills the box the blades hit; and flying, one fist up. */
export const MC_TALL = 50.3;
const FLY_TALL = 55;
/** ricoRev 10, whose box is as wide as he is braced on the wall: that pose, as signed, and a stride on the leap. */
const HERO_TALL = 67.5;
const STRIDE_TALL = 71;
/** ricoRev 12: as tall as signed, in a box that fits him braced; the stride and the tuck as tall as that box holds. */
const SIGNED_TALL = 113.5;
const SIGNED_STRIDE = 101;
const SIGNED_TUCK = 97;
/** Tucked he turns about the middle of himself, so the coil fills his box whichever way up he is. */
const TUCK_MIDDLE = [35, -168] as const;
/** Braced he is drawn a little narrower than tall, so that his free hand stays inside the box too. */
const BRACED = 0.925;
/** The braced pose is a little squat for the box: a tenth taller, boots and fists 1.5 px into its edge. */
const BRACE = 1.1;
const big = (s: MoonState): boolean => (s.rev ?? 0) >= MOON_REV_HERO;
/** How tall he is in play on a state's stamp. */
export const mcTall = (s: MoonState): number => (isTall(s) ? SIGNED_TALL : big(s) ? HERO_TALL : MC_TALL);
/** His drawing is a hair shorter than the box, so it keeps this far off both ends. */
const INSET = 2;

export interface McPose {
  d: CaptainDrawing;
  /** The point of the drawing that stands at (x, y). */
  hold: readonly [number, number];
  x: number;
  /** A height in the sim's px. */
  h: number;
  tall: number;
  flip: boolean;
  turn: number;
  crouch?: number;
}
/** Against a surface at `x` (design px), feet at `h`. */
export const mcClimbing = (x: number, h: number, flip: boolean, turn = 0, crouch = 1): McPose => ({ d: climb, hold: [82, -17], x, h: h + INSET / MC_Z, tall: MC_TALL, flip, turn, crouch });
export const mcHanging = (d: CaptainDrawing, x: number, h: number, flip: boolean, turn = 0, tall = MC_TALL): McPose => ({ d, hold: [130, 21], x, h, tall, flip, turn });
/** About his middle, at (x, h). */
export const mcFlying = (d: CaptainDrawing, x: number, h: number, flip: boolean, turn = 0, tall = MC_TALL): McPose => ({ d, hold: [(d.box[0]! + d.box[2]!) / 2 > -40 ? 0 : -10, (d.box[1]! + d.box[3]!) / 2], x, h, tall, flip, turn });

/** The surface under his hands and boots: the side of his box that touches it, a wall's or a ledge's alike. */
const faceOf = (s: MoonState): number => mcX(s.x + (s.wall === 0 ? -1 : 1) * ninjaBodyFor(s.rev).hw);
/** How he is drawn for a state in play. */
/** Tucked, the coil turns inside a circle no wider than his box and 2 px. */
const TUCK_TALL = 53;
/** How far round the second jump's flip is, 0 to 1 (null: none running). */
function flipShare(s: MoonRaceState): number | null {
  if (!s.flipTick || !s.flipLen || s.dj === 0) return null;
  const age = s.tick - s.flipTick;
  return age >= 0 && age < s.flipLen ? age / s.flipLen : null;
}
export function mcPose(s: MoonRaceState): McPose {
  const still = reducedMotion();
  const h = s.y / 256;
  const x = mcX(s.x);
  const flip = s.wall === 0;
  if (s.mode === MODE_STUN) {
    // Knocked round once, then hanging on until he has his breath back; nothing can hit him meanwhile.
    const age = moonRaceStun(s) - s.stun;
    if (age < 22 && !still) return mcFlying(coil, x, h, flip, (flip ? 1 : -1) * ramp(0, 22, age) * Math.PI * 2, mcTall(s));
    return mcHanging(hanglow, faceOf(s), h - mcHalf(s), flip, still ? 0 : 0.05 * Math.sin(s.tick / 5), mcTall(s));
  }
  if (s.mode === MODE_RIDE) return { d: dangle, hold: [dangle.at.handL![0]!, dangle.at.handL![1]!], x, h: h + moonRideHang(s.rev) - moonSizesOf(s.rev).sky * 1.02, tall: mcTall(s), flip, turn: still ? 0 : lanternSway(s) };
  if (s.mode === MODE_FLIGHT) {
    const q = flipShare(s);
    if (q !== null && !still) {
      // ricoRev 11's second jump: tucked tight inside his box, once right over the way he is going, quick in and slow out.
      const left = s.toX < s.fromX;
      return { d: coil, hold: isTall(s) ? TUCK_MIDDLE : [(coil.box[0]! + coil.box[2]!) / 2, (coil.box[1]! + coil.box[3]!) / 2], x, h, tall: isTall(s) ? SIGNED_TUCK : TUCK_TALL, flip: left, turn: (left ? -1 : 1) * Math.PI * 2 * (1 - (1 - q) * (1 - q * 0.35)) };
    }
    // Up along the leap, and over it as it falls; the second jump kicks him upright again. Never so far that he leaves his box.
    const kick = s.dj && s.hang > 0 ? s.hang / MR.doubleHang : 0;
    const fast = moonRules(s.rev).fullVy;
    const lean = clamp01((fast - s.vy) / (fast * 1.6)) * (1 - kick);
    if (big(s)) {
      const left = s.toX < s.fromX;
      return { d: run, hold: [-8, -227], x, h, tall: isTall(s) ? SIGNED_STRIDE : STRIDE_TALL, flip: left, turn: still ? 0 : (left ? 1 : -1) * mix(0.1, -0.12, lean) };
    }
    return mcFlying(celebrate, x, h, flip, still ? 0 : (flip ? -1 : 1) * mix(-0.05, 0.15, lean), FLY_TALL);
  }
  const { lower, body } = moonRaceBody(s);
  const feet = h - lower - body.hh;
  const shake = moonRaceSurface(s) === SURF_VINE && s.ledge < 0 && s.pressTick && !still ? 0.05 * Math.sin(s.tick / 2.6) : 0;
  // He winds down on the wall exactly as far as his box does.
  const down = (body.hh * MC_Z - INSET) / (mcHalf(s) * MC_Z - INSET);
  if (isTall(s)) return { d: wall, hold: [160, -63], x: faceOf(s) + (flip ? -1.5 : 1.5), h: feet - 0.3 / MC_Z, tall: SIGNED_TALL * BRACED, flip, turn: shake * 0.2, crouch: down / BRACED };
  if (big(s)) return { d: wall, hold: [160, -63], x: faceOf(s) + (flip ? -1.5 : 1.5), h: feet + INSET / MC_Z, tall: HERO_TALL, flip, turn: shake * 0.3, crouch: BRACE * down };
  return mcClimbing(faceOf(s), feet, flip, shake, down);
}
const lanternSway = (s: MoonState): number => {
  const age = s.tick - s.grabTick;
  return age < 0 ? 0 : 0.22 * Math.exp(-age / 40) * Math.sin(age / 9);
};
export function mcDraw(g: Ctx, sy: (h: number) => number, moon: McMoon, p: McPose, o: { alpha?: number; plain?: boolean; warm?: boolean } = {}): void {
  const y = sy(p.h);
  drawActionCaptain(g, p.d, p.x, y, {
    height: p.tall,
    hold: p.hold,
    flip: p.flip,
    turn: p.turn,
    crouch: p.crouch,
    alpha: o.alpha,
    light: o.plain ? undefined : { dir: [moon.x - p.x, moon.y - (y - 20)], colour: o.warm ? "#FFD9A0" : "#F4F0DC", alpha: 0.98, reach: 1.22 },
  });
}

/* ---------------------------------------------------------------- what he stirs up */

interface McEvent {
  kind: "dust" | "ring" | "hit";
  t: number;
  x: number;
  h: number;
  dir: number;
  surf: number;
}
const memories = new WeakMap<object, { prev: MoonState; events: McEvent[] }>();
/** What happened since the last frame drawn on this canvas. A canvas drawn once (a reveal, a still) has seen nothing. */
function eventsOf(c: object, s: MoonState): readonly McEvent[] {
  let m = memories.get(c);
  if (!m || m.prev.tower !== s.tower || s.tick < m.prev.tick || s.tick > m.prev.tick + 30) memories.set(c, (m = { prev: s, events: [] }));
  const p = m.prev;
  if (s.tick !== p.tick) {
    if (s.leaps > p.leaps && p.mode === MODE_CLING) {
      const side = p.ledge >= 0 ? (p.wall === 1 ? 1 : -1) : p.wall === 0 ? -1 : 1;
      m.events.push({ kind: "dust", t: s.tick, x: p.x + side * ninjaBodyFor(p.rev).hw, h: feetOf(p) + 6, dir: -side, surf: p.ledge >= 0 ? 0 : ninjaSurface(p.tower.patches, p.wall, p.y >> 8) });
    }
    if (s.djs > p.djs) m.events.push({ kind: "ring", t: s.tick, x: s.x, h: feetOf(s), dir: 0, surf: 0 });
    if (s.hits > p.hits) m.events.push({ kind: "hit", t: s.tick, x: p.x, h: p.y >> 8, dir: p.x < 195 ? -1 : 1, surf: 0 });
    // Contacts are chronological. Keep the same list through frames without a new contact.
    let expired = 0;
    while (expired < m.events.length && s.tick - m.events[expired]!.t >= 40) expired++;
    if (expired) m.events.splice(0, expired);
    m.prev = s;
  }
  return m.events;
}
const TONE = ["206,218,250", "190,232,150", "236,250,255", "190,232,150"];

/** A soft burst of steel light where a blade has him. `t` 0 to 1; `k` its size, the finish's own is larger. */
// The cut steel throws the same fan of sparks on each contact.
function sparkFan(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const q = (i / n) * Math.PI * 2 + actionHash(i, 31) * 0.4;
    return {
      x: Math.cos(q), y: Math.sin(q),
      travel: 26 * (0.5 + actionHash(i, 32)),
      length: 6 + 12 * actionHash(i, 33),
      green: 200 + Math.round(40 * actionHash(i, 34)),
    };
  });
}
const contactSparks = sparkFan(14);
const finishSparks = sparkFan(26);

export function mcBurst(g: Ctx, x: number, y: number, t: number, k = 1): void {
  if (t >= 1) return;
  const a = 1 - t;
  actionGlow(g, x, y, (46 + 30 * t) * k, k > 1 ? "#FFB27A" : "#FFD9A0", 0.9 * a, 3);
  actionGlow(g, x, y, 16 * k, "#FFFFFF", a, 3);
  g.lineCap = "round";
  const travel = t * (2 - t);
  const fall = 12 * t * t * k;
  g.lineWidth = 1.8 * a + 0.4;
  for (const ray of k > 1 ? finishSparks : contactSparks) {
    const r0 = (6 + ray.travel * travel) * k;
    const r1 = r0 + ray.length * a * k;
    g.beginPath();
    g.moveTo(x + ray.x * r0, y + ray.y * r0 + fall);
    g.lineTo(x + ray.x * r1, y + ray.y * r1 + fall);
    g.strokeStyle = `rgba(255,${ray.green},150,${a})`;
    g.stroke();
  }
}

function under(g: Ctx, s: MoonRaceState, sy: (h: number) => number, events: readonly McEvent[]): void {
  const still = reducedMotion();
  const low = arcadeReducedEffects();
  const on = s.mode === MODE_CLING ? moonRaceSurface(s) : -1;
  // Sliding: dust trailing up the wall above him and his hand's streaks on the brick.
  if (on >= 0 && on !== SURF_VINE && s.ledge < 0 && s.slid > 256 && !still) {
    const side = s.wall === 0 ? 1 : -1;
    const x = s.wall === 0 ? MC_L : MC_R;
    const y = sy(feetOf(s)) - 34;
    const long = Math.min(1, s.slid / 256 / 40);
    if (!low)
      for (let i = 0; i < 9; i++) {
        const q = i / 9;
        disc(g, x + side * (4 + actionHash(i + (s.tick >> 2), 9) * 9), y - 8 - q * 62 * long, 5 * (1 - q) + 1, `rgba(${TONE[on] ?? TONE[0]},${(0.4 * (1 - q) * long).toFixed(3)})`);
      }
    for (const [d, a] of [[-3, 1], [-8, 0.7], [2, 0.5]] as const) {
      g.fillStyle = lin(g, 0, y - 74 * long, 0, y + 14, [[0, "rgba(230,238,255,0)"], [1, `rgba(230,238,255,${0.7 * a * long})`]]);
      g.fillRect(x + side * d, y - 74 * long, 1.4, 74 * long + 14);
    }
  }
  for (const e of events) {
    const age = s.tick - e.t;
    const x = mcX(e.x);
    const y = sy(e.h);
    if (e.kind === "dust" && age < 26 && !low) {
      const q = still ? 0.3 : age / 26;
      // Short, directional chips at the contact, distinct from a blade hit.
      if (!still) {
        g.save();
        g.strokeStyle = `rgba(${TONE[e.surf] ?? TONE[0]},${1 - q})`;
        g.lineWidth = 1.8;
        g.beginPath();
        for (let i = 0; i < 4; i++) {
          const dx = e.dir * (8 + i * 5), dy = (i - 2) * 13;
          const px = x + dx * q, py = y + dy * q + 28 * q * q;
          g.moveTo(px, py);
          g.lineTo(px + e.dir * 3, py + 6 * q - 3);
        }
        g.stroke();
        g.restore();
      }
      for (let i = 0; i < 7; i++) {
        const h = actionHash(i + e.t, 61);
        disc(g, x + e.dir * (3 + i * 2.2 + q * (12 + 16 * h)), y - 14 + i * 5 * (0.5 + h) + q * 8, 2 + 4.5 * h * (0.5 + q), `rgba(${TONE[e.surf] ?? TONE[0]},${(0.6 * (1 - q)).toFixed(3)})`);
      }
    } else if (e.kind === "ring" && (s.rev ?? 0) >= MOON_REV_FLIP && age < 26) {
      // ricoRev 11: he kicks off the air itself, a burst under his boots.
      const q = still ? 0.35 : age / 26;
      const a = 1 - q;
      if (age < 10) actionGlow(g, x, y + 4, 30, "#BFD8FF", 0.7 * (1 - age / 10), 3);
      disc(g, x, y + 5, 10 + 34 * Math.sqrt(q), null, `rgba(232,240,255,${(0.95 * a).toFixed(3)})`, 3.4 * a + 0.6, 0.3);
      disc(g, x, y + 5, 6 + 18 * Math.sqrt(q), null, `rgba(255,232,170,${(0.7 * a).toFixed(3)})`, 2.2 * a + 0.5, 0.3);
      if (!low && !still)
        for (let i = 0; i < 9; i++) {
          const k = actionHash(i + e.t, 71);
          disc(g, x + (i - 4) * (3 + 6 * q), y + 8 + (10 + 26 * k) * q, 3.4 * a * (0.5 + k), `rgba(226,236,255,${(0.6 * a).toFixed(3)})`);
        }
    } else if (e.kind === "ring" && age < 22) {
      const q = still ? 0.4 : age / 22;
      for (const [k, a] of [[1, 0.75], [0.62, 0.4]] as const) disc(g, x, y + 2, (8 + 22 * Math.sqrt(q)) * k, null, `rgba(225,235,255,${(a * (1 - q)).toFixed(3)})`, 2.2 * (1 - q) + 0.5, 0.3);
    }
  }
}

/* ---------------------------------------------------------------- play */

export function mcPlay(c: Ctx, s: MoonRaceState, size: CanvasSize): void {
  const events = eventsOf(c, s);
  mcStage(c, size, (g, f) => {
    const moon = mcMoon(f, s);
    const pose = mcPose(s);
    mcScene(g, s, {
      f,
      foot: mcFoot(f, s),
      moon,
      clock: s.tick / 60,
      under: (q, sy) => {
        if (s.mode === MODE_RIDE) {
          const age = s.tick - s.grabTick;
          mcLantern(q, mcX(s.x), sy(s.y / 256 + moonRideHang(s.rev)), moonSizesOf(s.rev).sky * MC_Z, 1, { sway: reducedMotion() ? 0 : lanternSway(s), flare: 0.9 * clamp01(1 - age / 40) });
        }
        under(q, s, sy, events);
        for (const e of nearestCourseGhosts(courseGhostsNow(), s.x, s.y)) {
          const [x, y] = [mcX(e.gx), sy(e.gy >> 8)];
          drawGhostFigure(q, e, { x: x - 40, y: y - 40, w: 80, h: 80 }, (g2) => mcDraw(g2 as Ctx, sy, moon, mcFlying(celebrate, x, e.gy >> 8, e.gx > 195, 0, mcTall(s)), { plain: true }), MC_W);
        }
      },
      him: (q, sy) => {
        // Safe for a moment after a blade: he flickers, never gone.
        const soft = s.safe > 0 && s.mode !== MODE_STUN && !reducedMotion() ? 0.62 + 0.3 * Math.cos(s.tick * 0.7) : 1;
        // A lift still in reserve. The same rings burst under his boots when
        // spent. Near the wall a tap queues the next leap instead.
        if ((s.rev ?? 0) >= MOON_REV_FLIP && s.mode === MODE_FLIGHT && !s.dj && s.ft - s.prog > MR_FLIP.close) {
          const x = mcX(s.x), y = sy(s.y / 256) + (isTall(s) ? SIGNED_STRIDE * 0.46 : STRIDE_TALL / 2) + 6;
          q.save();
          q.lineCap = "round";
          q.lineJoin = "round";
          q.beginPath();
          for (const dy of [0, 6]) {
            q.moveTo(x - 7, y + dy + 3);
            q.lineTo(x, y + dy);
            q.lineTo(x + 7, y + dy + 3);
          }
          q.lineWidth = 5;
          q.strokeStyle = "#182344";
          q.stroke();
          q.lineWidth = 2.5;
          q.strokeStyle = "#FFE8AA";
          q.stroke();
          q.restore();
        }
        const turn = flipShare(s);
        if (turn !== null && !reducedMotion()) {
          // The turn's own streaks, round him: light behind his heels, drawn under him.
          const cx = mcX(s.x), cy = sy(s.y / 256);
          const way = s.toX < s.fromX ? -1 : 1;
          const at = pose.turn;
          q.save();
          q.lineCap = "round";
          const wide = isTall(s) ? 1.5 : 1;
          for (const [r, w, off, rgb] of [[31, 3.4, 0.6, "255,236,176"], [25, 2.2, 1.9, "214,228,255"], [35, 1.6, 3.4, "255,255,255"]] as const) {
            for (let i = 0; i < 6; i++) {
              const a1 = at + way * (off - i * 0.2);
              q.beginPath();
              q.strokeStyle = `rgba(${rgb},${(0.8 * (1 - i / 6) * Math.min(1, (1 - turn) * 3)).toFixed(3)})`;
              q.lineWidth = w * (1 - i / 8);
              q.arc(cx, cy, r * wide, Math.min(a1, a1 - way * 0.21), Math.max(a1, a1 - way * 0.21));
              q.stroke();
            }
          }
          q.restore();
        }
        mcDraw(q, sy, moon, pose, { alpha: soft });
        for (const e of events) if (e.kind === "hit" && s.tick - e.t < 24) mcBurst(q, mcX(e.x) + e.dir * 8, sy(e.h), reducedMotion() ? 0.3 : (s.tick - e.t) / 24);
      },
    });
  });
}

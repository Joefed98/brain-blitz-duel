/**
 * Flail (Retro, Dec 2026; docs/arcade-standard/flail.md): a small ship drags a spiked iron ball on a chain through six
 * waves of enemies, the boss last. Born on the arcade scoring standard (`flailRev` 1; 2 since 30 Dec 2026), from the pitch and mockup Joe
 * chose (PR 986, docs/design/new-games-dec26/).
 *
 * The control is one relative drag: the ship flies to the target at a capped speed. The ball is never steered. It has
 * its own weight, a rigid chain of FLAIL_CHAIN px and almost no drag, so its speed is whatever the ship's turns put
 * into it. Everything the round pays for comes from that:
 *
 *   - a slow ball bounces; over FLAIL_KILL it wrecks drones and chargers; over the level's heat it burns, and only a
 *     burning ball opens armour and the boss;
 *   - from Normal up your own ball knocks a shield off if it comes back at you fast;
 *   - a guard ship (Hard up) carries a plate towards you, turning at a fixed rate: only a hit from behind its plate
 *     counts, so it has to be let inside the chain or outflanked;
 *   - twins (Expert) come back unless both are wrecked within FLAIL_TWIN_TICKS;
 *   - a knocked mine wrecks everything within FLAIL_BLAST px, you included.
 *
 * Whole numbers throughout: positions and speeds in 1/256 px, integer square roots, a seeded PRNG used only at the
 * deal (`flailPlan`); the run itself draws nothing at random. Everything that changes in a tick is in the state, and a
 * step never writes to the state it was given.
 *
 * Drawn = collides: every radius below is the drawn body's outer edge (FLAIL_R, FLAIL_BALL_R, FLAIL_SHIP_R).
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_DRAG, inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

export const FLAIL_REV = 1;
/**
 * flailRev 2 (30 Dec 2026): fairer hurts and a fire that holds. The waves, the flying, the ball's weight and the score are
 * flailRev 1's; what changes is only this:
 *   - the fire holds FLAIL_EMBER ticks after the ball drops under its heat, so a hit on armour a moment late still breaks it;
 *   - what touches the ship costs a shield FLAIL_BRUSH ticks later, and nothing if the ball has wrecked it by then;
 *   - the ship is hit from 2 px inside its drawn hull, your own ball only bites when it is coming at you (one brushing past or
 *     on its way out does not), and the cover after a hit is longer.
 */
export const FLAIL_REV_FAIR = 2;
/** What rooms and Practice deal: flailRev 3, the thrown ball (1 Jan 2027), whose rules are flailThrow.ts. This file is the older two. */
export const FLAIL_REV_DEALT = 3;

/* ================================ World ================================ */

export const FLAIL_W = 390;
export const FLAIL_H = 730;
export const FLAIL_RUN_TICKS = 75 * 60;
const FP = 256;

/** The ship's target stays inside these (whole px). */
export const FLAIL_BOUNDS = { x0: 16, x1: FLAIL_W - 16, y0: 34, y1: FLAIL_H - 16 } as const;
export const FLAIL_START = { x: 195, y: 470 } as const;

export const FLAIL_SHIP_R = 13;
export const FLAIL_BALL_R = 17;
export const FLAIL_CHAIN = 96;
/** 11.5 px a tick. */
export const FLAIL_SHIP_MAX = 2944;
/** 19 px a tick. */
export const FLAIL_BALL_MAX = 4864;
/** 3.2 px a tick: a slower ball only bounces. */
export const FLAIL_KILL = 819;
/** 1.5 px a tick sets off a mine. */
const MINE_KNOCK = 384;
/** 8 px a tick, measured against the ship: the ball hurts you (Normal up). */
export const FLAIL_SELF_HURT = 2048;
export const FLAIL_BLAST = 92;
/** How near a mine going off costs a shield. */
export const FLAIL_BLAST_SHIP = 62;
/** Kills no further apart than this belong to one swing. */
export const FLAIL_SWING_TICKS = 40;
export const FLAIL_SWING_KILLS = 4;
export const FLAIL_SWINGS = 5;
/** Shields that may be lost with the shields part still full. */
export const FLAIL_SPARE = 1;
export const FLAIL_TWIN_TICKS = 45;
/**
 * Drones and twins keep out of a spinning ball: while it is fast they hang back FLAIL_WARY px from the middle of the ship's
 * own path, so a circle flown on one spot reaches nothing and the ship has to go to them. A slow ball lets them in.
 */
export const FLAIL_WARY = 250;
/** The last this many ships of a wave stop hanging back. */
export const FLAIL_BRAVE = 3;
const INV_TICKS = 80;
/** flailRev 2's numbers (ticks, px, 1/256 px a tick). */
export const FLAIL_INV_FAIR = 100;
export const FLAIL_EMBER = 8;
export const FLAIL_BRUSH = 6;
export const FLAIL_SHIP_HURT_R = 11;
/** Your own ball bites when it closes on the ship at 4 px a tick or more. */
export const FLAIL_SELF_CLOSE = 1024;
/** A wave gives way to the next after this long even with ships left. */
export const FLAIL_WAVE_TICKS = 560;
export const FLAIL_WAVES = 6;

/* ================================ Enemies ================================ */

export const DRONE = 1;
export const ARMOUR = 2;
export const CHARGER = 3;
export const MINE = 4;
export const BOSS = 5;
export const GUARD = 6;
export const TWIN = 7;
export type FlailKind = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Collision radius by kind (px). */
export const FLAIL_R: Readonly<Record<FlailKind, number>> = { 1: 13, 2: 21, 3: 13, 4: 14, 5: 46, 6: 19, 7: 14 };

/** A guard's plate covers everything whose direction from it has a dot product with its facing above this (÷256): 98 degrees each side. */
const PLATE_DOT = -36;
/** A charger's clock: settle, take aim, hold the aim, go. */
export const CHARGE = { aim: 45, lock: 82, go: 90, brake: 125, cycle: 150 } as const;

export interface FlailLevel {
  /** Enemy speed ×1/100. */
  speed: number;
  /** Whole turns the ball may go round one way before it is cold. */
  turns: number;
  /** How hard drones and twins come in while the ball is slow or cold (×1/100). */
  rush: number;
  /** The ball's burning speed (1/256 px a tick). */
  hot: number;
  shields: number;
  bossHp: number;
  /** The ball can hit the ship. */
  selfHurt: boolean;
  /** The boss carries a plate too, turning at `bossTurn` (0: none). */
  bossTurn: number;
  /** Each wave: [kind, count] pairs. */
  waves: readonly (readonly [FlailKind, number][])[];
}

/**
 * The levels. Each adds a thing to master, not only speed:
 *   Easy: circle and swing; your own ball is harmless.
 *   Normal: armour needs a burning ball, and your own ball bites.
 *   Hard: chargers, and guards that must be hit from behind their plate (the boss carries one).
 *   Expert: twins that only stay down together, on top of all of it.
 */
export const FLAIL_LEVELS: Readonly<Record<Level, FlailLevel>> = {
  easy: {
    speed: 66, turns: 6, rush: 90, hot: 2048, shields: 5, bossHp: 3, selfHurt: false, bossTurn: 0,
    waves: [[[DRONE, 5]], [[DRONE, 6]], [[DRONE, 5], [MINE, 2], [ARMOUR, 1]], [[DRONE, 7], [ARMOUR, 1]], [[DRONE, 7], [MINE, 2], [ARMOUR, 2]], [[BOSS, 1], [DRONE, 5]]],
  },
  normal: {
    speed: 86, turns: 4, rush: 105, hot: 2432, shields: 4, bossHp: 5, selfHurt: true, bossTurn: 0,
    waves: [[[DRONE, 5]], [[DRONE, 6], [ARMOUR, 1]], [[DRONE, 5], [MINE, 2], [ARMOUR, 2]], [[DRONE, 7], [ARMOUR, 2]], [[DRONE, 8], [MINE, 2], [ARMOUR, 2]], [[BOSS, 1], [DRONE, 6], [ARMOUR, 1]]],
  },
  hard: {
    speed: 98, turns: 3, rush: 120, hot: 2624, shields: 4, bossHp: 4, selfHurt: true, bossTurn: 6,
    waves: [[[DRONE, 6]], [[DRONE, 5], [GUARD, 1]], [[DRONE, 5], [CHARGER, 2], [MINE, 2]], [[DRONE, 6], [ARMOUR, 1], [GUARD, 2]], [[DRONE, 6], [CHARGER, 3], [MINE, 2], [ARMOUR, 1]], [[BOSS, 1], [DRONE, 5], [CHARGER, 1]]],
  },
  expert: {
    speed: 108, turns: 3, rush: 130, hot: 2816, shields: 4, bossHp: 5, selfHurt: true, bossTurn: 9,
    waves: [[[DRONE, 6]], [[DRONE, 5], [TWIN, 2]], [[DRONE, 5], [CHARGER, 2], [GUARD, 1], [MINE, 2]], [[DRONE, 5], [TWIN, 2], [ARMOUR, 2]], [[DRONE, 6], [CHARGER, 2], [GUARD, 2], [MINE, 2]], [[BOSS, 1], [DRONE, 4], [TWIN, 2]]],
  },
};

export function flailLevelOf(level?: Level | null): Level {
  return level && level in FLAIL_LEVELS ? level : "normal";
}

/** One dealt enemy: its kind, the wave tick it appears on, and where (whole px). `pair` links twins. */
export interface FlailSpawn {
  kind: FlailKind;
  at: number;
  x: number;
  y: number;
  pair: number;
}
export interface FlailPlan {
  level: Level;
  waves: readonly (readonly FlailSpawn[])[];
  /** Ships to wreck (mines are not counted). */
  total: number;
}

const plans = new Map<string, FlailPlan>();

/** The round's six waves from its seed: which ships, from which side, when, and where the mines float. */
export function flailPlan(seed: number, levelName?: Level | null): FlailPlan {
  const level = flailLevelOf(levelName);
  const key = `${level}/${seed}`;
  const known = plans.get(key);
  if (known) return known;
  let rng = (seed ^ 0x3f1a17) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  let total = 0;
  let pairs = 0;
  const waves = FLAIL_LEVELS[level].waves.map((mix) => {
    const wave: FlailSpawn[] = [];
    for (const [kind, count] of mix) {
      const side = below(4);
      let pair = 0;
      for (let k = 0; k < count; k++) {
        if (kind === TWIN && k % 2 === 0) pair = ++pairs;
        // Drones come in two flocks from opposite sides; the rest one at a time from anywhere.
        const flock = kind === DRONE;
        const s = flock ? (side + (k * 2 > count ? 2 : 0)) % 4 : below(4);
        const along = 150 + below(701);
        const off = FLAIL_R[kind] + 8;
        let x = s === 0 || s === 2 ? Math.trunc((along * FLAIL_W) / 1000) : s === 1 ? FLAIL_W + off : -off;
        let y = s === 0 ? -off : s === 2 ? FLAIL_H + off : 60 + Math.trunc((along * (FLAIL_H - 130)) / 1000);
        let at = 20 + k * (flock ? 14 : 60) + (kind === ARMOUR || kind === GUARD ? 60 : 0);
        if (kind === TWIN) at = 80;
        if (kind === MINE) {
          x = 60 + below(FLAIL_W - 120);
          y = 120 + below(FLAIL_H - 270);
          at = 1;
        }
        if (kind === BOSS) {
          x = FLAIL_W >> 1;
          y = -60;
          at = 30;
        }
        if (kind !== MINE) total++;
        wave.push({ kind, at, x, y, pair });
      }
    }
    return wave.sort((a, b) => a.at - b.at || a.kind - b.kind || a.x - b.x || a.y - b.y);
  });
  const plan: FlailPlan = { level, waves, total };
  if (plans.size > 64) plans.clear();
  plans.set(key, plan);
  return plan;
}

/* ================================ State ================================ */

export interface FlailEnemy {
  id: number;
  kind: FlailKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  /** Ticks before it can be struck again. */
  hit: number;
  /** A charger's clock. */
  clock: number;
  /** Where it faces (length about 256): a guard's and the boss's plate, a charger's locked aim. */
  fx: number;
  fy: number;
  /** A downed twin's ticks left before it gets up again (0: up). */
  down: number;
  pair: number;
}

/** Something that happened, for the picture and the sound only (never read by the rules, not in the checksum). */
export type FlailEventKind = "kill" | "clang" | "plate" | "down" | "up" | "hurt" | "big" | "wave" | "blast" | "bossHit" | "relit" | "cold" | "brush" | "save" | "win" | "lost";
export interface FlailEvent {
  t: number;
  k: FlailEventKind;
  x: number;
  y: number;
  /** The enemy's kind, the wave, or the hurt's cause. */
  n: number;
  vx: number;
  vy: number;
}
const EVENT_KEEP = 120;
const TRAIL_KEEP = 18;

/** What ended a lost run, or took the last shield. */
export const HURT_TOUCH = 1;
export const HURT_BALL = 2;
export const HURT_MINE = 3;
export const HURT_CHARGER = 4;
export const HURT_BOSS = 5;

export interface FlailState {
  rev: number;
  plan: FlailPlan;
  tick: number;
  acted: 0 | 1;
  /** The ship's target (whole px). */
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  svx: number;
  svy: number;
  /** The middle of the ship's path lately (its place, eased), and how long the ball has been fast. */
  mx: number;
  my: number;
  spin: number;
  /** How far the ball has gone round the ship one way (65536 a turn; negative the other way), and back the other way since. */
  wind: number;
  back: number;
  /** Ticks since a bounce in which going the other way is not the ship's doing, so it does not count. */
  knock: number;
  bx: number;
  by: number;
  bvx: number;
  bvy: number;
  /** The ball's speed after this tick (1/256 px a tick). */
  speed: number;
  /** The wave on now (0 to 5; -1 before the first) and its clock. */
  wave: number;
  waveTick: number;
  /** How many of the wave's ships have come. */
  come: number;
  enemies: readonly FlailEnemy[];
  nextId: number;
  shields: number;
  inv: number;
  /** flailRev 2: ticks the fire still holds; the ship that has touched this one, what it is, and the ticks until it costs a shield. */
  ember: number;
  brush: number;
  brushWhy: number;
  brushLeft: number;
  killed: number;
  /** This swing's kills and the ticks left to add to it. */
  combo: number;
  comboLeft: number;
  bestSwing: number;
  bigs: number;
  /** 0 playing, 1 the last wave cleared, 2 out of shields, 3 out of time. */
  ended: 0 | 1 | 2 | 3;
  cause: number;
  events: readonly FlailEvent[];
  /** The ball's last places [x, y, speed] in 1/256 px, oldest first (the picture's trail). */
  trail: readonly (readonly [number, number, number])[];
}

export function flailInit(seed: number, level?: Level | null, rev: number = FLAIL_REV): FlailState {
  const plan = flailPlan(seed, level);
  const sx = FLAIL_START.x * FP;
  const sy = FLAIL_START.y * FP;
  return {
    rev, plan, tick: 0, acted: 0, tx: FLAIL_START.x, ty: FLAIL_START.y, sx, sy, svx: 0, svy: 0, mx: sx, my: sy, spin: 0, wind: 0, back: 0, knock: 0, bx: sx, by: sy + 90 * FP, bvx: 0, bvy: 0, speed: 0,
    wave: -1, waveTick: 0, come: 0, enemies: [], nextId: 1, shields: FLAIL_LEVELS[plan.level].shields, inv: 0, ember: 0, brush: 0, brushWhy: 0, brushLeft: 0, killed: 0, combo: 0, comboLeft: 0, bestSwing: 0, bigs: 0, ended: 0, cause: 0,
    events: [], trail: [],
  };
}

export function flailClampTarget(x: number, y: number): { x: number; y: number } {
  return { x: Math.min(FLAIL_BOUNDS.x1, Math.max(FLAIL_BOUNDS.x0, x)), y: Math.min(FLAIL_BOUNDS.y1, Math.max(FLAIL_BOUNDS.y0, y)) };
}

const div = (a: number, b: number): number => Math.trunc(a / b);
const len = (x: number, y: number): number => isqrt(x * x + y * y);

/** Swinging back this far the other way starts the count again: a third of a turn. */
export const FLAIL_UNWIND = 21845;
const KNOCK_TICKS = 45;
/** Slower than 1.6 px a tick, the ball is hanging. */
const SLACK = 410;
/** Has the ball gone round one way too long? Cold, it only bounces, until it is swung back the other way. */
export function flailCold(state: FlailState): boolean {
  return Math.abs(state.wind) >= FLAIL_LEVELS[state.plan.level].turns * 65536;
}
/** Is the ball burning at this level? */
export function flailHot(state: FlailState): boolean {
  return !flailCold(state) && (state.speed >= FLAIL_LEVELS[state.plan.level].hot || state.ember > 0);
}
/** Does the plate of an enemy facing (fx, fy) cover something in the direction (dx, dy) from it (length d)? */
function plated(fx: number, fy: number, dx: number, dy: number, d: number): boolean {
  return div(fx * dx + fy * dy, Math.max(1, d)) > PLATE_DOT;
}

/* ================================ Step ================================ */

export function flailStep(prev: FlailState, input: ArcadeInputEvent | null): FlailState {
  if (prev.ended) return prev;
  const s: FlailState = { ...prev, tick: prev.tick + 1 };
  const lv = FLAIL_LEVELS[s.plan.level];
  const fair = s.rev >= FLAIL_REV_FAIR;
  const shipR = fair ? FLAIL_SHIP_HURT_R : FLAIL_SHIP_R;
  const cutoff = s.tick - EVENT_KEEP;
  const events: FlailEvent[] = prev.events.length && prev.events[0]!.t < cutoff ? prev.events.filter((e) => e.t >= cutoff) : prev.events.slice();
  s.events = events;
  const say = (k: FlailEventKind, x: number, y: number, n = 0, vx = 0, vy = 0) => void events.push({ t: s.tick, k, x, y, n, vx, vy });

  if (input && input.k === ARCADE_INPUT_DRAG) {
    s.acted = 1;
    const t = flailClampTarget(input.a, input.b);
    s.tx = t.x;
    s.ty = t.y;
  }

  // The ship flies straight at its target, never faster than FLAIL_SHIP_MAX.
  let dx = s.tx * FP - s.sx;
  let dy = s.ty * FP - s.sy;
  let d = len(dx, dy);
  if (d > FLAIL_SHIP_MAX) {
    dx = div(dx * FLAIL_SHIP_MAX, d);
    dy = div(dy * FLAIL_SHIP_MAX, d);
  }
  s.svx = dx;
  s.svy = dy;
  s.sx += dx;
  s.sy += dy;
  s.mx += div(s.sx - s.mx, 24);
  s.my += div(s.sy - s.my, 24);

  // The ball: its own weight, a breath of drag, and the chain when it runs taut.
  let bvx = div(s.bvx * 1018, 1024);
  let bvy = div(s.bvy * 1018, 1024);
  let bx = s.bx + bvx;
  let by = s.by + bvy;
  dx = bx - s.sx;
  dy = by - s.sy;
  d = Math.max(1, len(dx, dy));
  const chain = FLAIL_CHAIN * FP;
  if (d > chain) {
    bx = s.sx + div(dx * chain, d);
    by = s.sy + div(dy * chain, d);
    const out = div((bvx - s.svx) * dx + (bvy - s.svy) * dy, d);
    if (out > 0) {
      bvx -= div(out * dx, d);
      bvy -= div(out * dy, d);
    }
  }
  let speed = len(bvx, bvy);
  if (speed > FLAIL_BALL_MAX) {
    bvx = div(bvx * FLAIL_BALL_MAX, speed);
    bvy = div(bvy * FLAIL_BALL_MAX, speed);
    speed = FLAIL_BALL_MAX;
  }

  // Which way round, and for how long.
  dx = bx - s.sx;
  dy = by - s.sy;
  d = Math.max(FP * 12, len(dx, dy));
  const turned = div(div(dx * (bvy - s.svy) - dy * (bvx - s.svx), d) * 10430, d);
  if (turned && (s.wind === 0 || turned > 0 === s.wind > 0)) {
    s.wind += turned;
    s.back = 0;
  } else if (turned && !s.knock) {
    s.back += Math.abs(turned);
    if (s.back >= FLAIL_UNWIND) {
      if (Math.abs(s.wind) >= lv.turns * 65536) say("relit", bx, by);
      s.wind = turned > 0 ? s.back : -s.back;
      s.back = 0;
    }
  }
  if (s.knock > 0) s.knock--;
  // Left to hang, it forgets which way it was going.
  if (speed < SLACK) {
    if (Math.abs(s.wind) >= lv.turns * 65536 && Math.abs(div(s.wind * 15, 16)) < lv.turns * 65536) say("relit", bx, by);
    s.wind = div(s.wind * 15, 16);
  }
  const cold = Math.abs(s.wind) >= lv.turns * 65536;
  if (fair && cold) {
    s.ember = 0;
    if (Math.abs(prev.wind) < lv.turns * 65536) say("cold", bx, by);
  }
  s.spin = speed >= FLAIL_KILL ? Math.min(60, s.spin + 1) : Math.max(0, s.spin - 2);
  const ready = s.spin >= 30 && !cold;

  if (s.inv > 0) s.inv--;
  if (s.comboLeft > 0 && --s.comboLeft === 0) s.combo = 0;

  // The next wave: when this one is wrecked, or has had its nine seconds.
  let enemies: FlailEnemy[] = prev.enemies.map((e) => ({ ...e }));
  const waves = s.plan.waves;
  const allCome = s.wave < 0 || s.come >= waves[s.wave]!.length;
  if (allCome && (!enemies.some((e) => e.kind !== MINE) || (s.waveTick > FLAIL_WAVE_TICKS && s.wave < waves.length - 1))) {
    s.wave++;
    s.waveTick = 0;
    s.come = 0;
    if (s.wave >= waves.length) {
      s.wave = waves.length - 1;
      s.come = waves[s.wave]!.length;
      s.ended = 1;
      s.enemies = enemies;
      s.bx = bx;
      s.by = by;
      s.bvx = bvx;
      s.bvy = bvy;
      s.speed = speed;
      say("win", bx, by);
      return s;
    }
    say("wave", 0, 0, s.wave + 1);
  }
  s.waveTick++;
  const wave = waves[s.wave]!;
  while (s.come < wave.length && wave[s.come]!.at <= s.waveTick) {
    const w = wave[s.come++]!;
    enemies.push({ id: s.nextId++, kind: w.kind, x: w.x * FP, y: w.y * FP, vx: 0, vy: 0, hp: w.kind === BOSS ? lv.bossHp : 1, hit: 0, clock: 0, fx: 0, fy: 256, down: 0, pair: w.pair });
  }

  const hurt = (why: number) => {
    if (s.inv || s.ended) return;
    s.shields--;
    s.inv = fair ? FLAIL_INV_FAIR : INV_TICKS;
    s.cause = why;
    s.brushLeft = 0;
    say("hurt", s.sx, s.sy, why);
    if (s.shields <= 0) {
      s.ended = 2;
      say("lost", s.sx, s.sy, why);
    }
  };
  const dead = new Set<number>();
  const count = (e: FlailEnemy) => {
    s.killed++;
    s.combo++;
    s.comboLeft = FLAIL_SWING_TICKS;
    if (s.combo > s.bestSwing) s.bestSwing = s.combo;
    // Every fourth in a run counts, so a long run never pays less than the same ships with a pause in it.
    if (s.combo % FLAIL_SWING_KILLS === 0) {
      s.bigs++;
      say("big", e.x, e.y, s.bigs);
    }
  };
  const wreck = (e: FlailEnemy): void => {
    if (dead.has(e.id)) return;
    if (e.kind === TWIN) {
      const other = enemies.find((q) => q.pair === e.pair && q.id !== e.id && !dead.has(q.id));
      if (other && !other.down) {
        // Its twin is still flying: down, not out.
        if (!e.down) {
          e.down = FLAIL_TWIN_TICKS;
          e.vx = 0;
          e.vy = 0;
          say("down", e.x, e.y, TWIN, bvx, bvy);
        }
        return;
      }
      if (other) {
        dead.add(other.id);
        count(other);
        say("kill", other.x, other.y, TWIN, bvx, bvy);
      }
    }
    dead.add(e.id);
    if (e.kind !== MINE) count(e);
    say("kill", e.x, e.y, e.kind, bvx, bvy);
    if (e.kind === MINE) {
      say("blast", e.x, e.y);
      const reach = FLAIL_BLAST * FP;
      for (const q of enemies) {
        if (q.id === e.id || dead.has(q.id) || q.down || len(q.x - e.x, q.y - e.y) >= reach) continue;
        if (q.kind === BOSS) {
          q.hp--;
          q.hit = 14;
          say("bossHit", q.x, q.y, q.hp);
          if (q.hp <= 0) wreck(q);
        } else wreck(q);
      }
      if (len(s.sx - e.x, s.sy - e.y) < FLAIL_BLAST_SHIP * FP) hurt(HURT_MINE);
    }
  };

  const wary = ready && enemies.reduce((n, e) => n + (e.kind === MINE ? 0 : 1), 0) + wave.length - s.come > FLAIL_BRAVE;
  const speedOf = (base: number): number => div(base * lv.speed, 100);
  for (const e of enemies) {
    if (dead.has(e.id)) continue;
    const r = FLAIL_R[e.kind];
    const ax = s.sx - e.x;
    const ay = s.sy - e.y;
    const ad = Math.max(1, len(ax, ay));
    if (e.hit > 0) e.hit--;
    if (e.down > 0) {
      if (--e.down === 0) say("up", e.x, e.y, TWIN);
      continue;
    }
    if (e.kind === DRONE || e.kind === TWIN) {
      // Drones flock: they lean on the ship and keep off each other. Twins hold apart, so one swing seldom has both.
      const pull = speedOf(e.kind === TWIN ? 28 : 23);
      const ox = s.mx - e.x;
      const oy = s.my - e.y;
      const od = Math.max(1, len(ox, oy));
      if (!wary) {
        // The ball is slow or cold: in they come.
        e.vx = div(e.vx * 963, 1024) + div(ax * pull * lv.rush, ad * 100);
        e.vy = div(e.vy * 963, 1024) + div(ay * pull * lv.rush, ad * 100);
      } else {
        // Hanging back: to about FLAIL_WARY px off, and never out of the arena.
        const go = od > (FLAIL_WARY + 20) * FP ? pull : od < FLAIL_WARY * FP ? -pull : 0;
        e.vx = div(e.vx * 963, 1024) + div(ox * go, od);
        e.vy = div(e.vy * 963, 1024) + div(oy * go, od);
        if (e.x < 26 * FP) e.vx = Math.max(e.vx, pull * 4);
        else if (e.x > (FLAIL_W - 26) * FP) e.vx = Math.min(e.vx, -pull * 4);
        if (e.y < 54 * FP) e.vy = Math.max(e.vy, pull * 4);
        else if (e.y > (FLAIL_H - 34) * FP) e.vy = Math.min(e.vy, -pull * 4);
      }
      const room = (e.kind === TWIN ? 90 : 30) * FP;
      const push = e.kind === TWIN ? 20 : 13;
      for (const q of enemies) {
        if (q === e || q.kind !== e.kind || dead.has(q.id)) continue;
        const qx = e.x - q.x;
        const qy = e.y - q.y;
        if (Math.abs(qx) >= room || Math.abs(qy) >= room) continue;
        const qd = len(qx, qy);
        if (qd > 0 && qd < room) {
          e.vx += div(qx * push, qd);
          e.vy += div(qy * push, qd);
        }
      }
    } else if (e.kind === ARMOUR || e.kind === GUARD || e.kind === BOSS) {
      const pull = speedOf(e.kind === BOSS ? 6 : e.kind === GUARD ? 9 : 7);
      e.vx = div(e.vx * 993, 1024) + div(ax * pull, ad);
      e.vy = div(e.vy * 993, 1024) + div(ay * pull, ad);
      const turn = e.kind === GUARD ? 12 : e.kind === BOSS ? lv.bossTurn : 0;
      if (turn) {
        // The plate swings round towards the ship at a fixed rate.
        const nx = e.fx * 16 + div(ax * turn * 16, ad);
        const ny = e.fy * 16 + div(ay * turn * 16, ad);
        const nd = Math.max(1, len(nx, ny));
        e.fx = div(nx * 256, nd);
        e.fy = div(ny * 256, nd);
      }
    } else if (e.kind === CHARGER) {
      e.clock++;
      const c = e.clock % CHARGE.cycle;
      if (c < CHARGE.go) {
        const wx = Math.min((FLAIL_W - 40) * FP, Math.max(40 * FP, e.x));
        const wy = Math.min((FLAIL_H - 50) * FP, Math.max(60 * FP, e.y));
        e.vx = div(wx - e.x, 20);
        e.vy = div(wy - e.y, 20);
        if (c > CHARGE.aim && c < CHARGE.lock) {
          e.fx = div(ax * 256, ad);
          e.fy = div(ay * 256, ad);
        }
      } else {
        if (c === CHARGE.go) {
          e.vx = div(e.fx * speedOf(1920), 256);
          e.vy = div(e.fy * speedOf(1920), 256);
        }
        if (c > CHARGE.brake) {
          e.vx = div(e.vx * 9, 10);
          e.vy = div(e.vy * 9, 10);
        }
      }
    }
    e.x += e.vx;
    e.y += e.vy;

    // The ball on it.
    const cx = bx - e.x;
    const cy = by - e.y;
    const cd = Math.max(1, len(cx, cy));
    const reach = (r + FLAIL_BALL_R) * FP;
    if (cd < reach && !e.hit) {
      const need = e.kind === MINE ? MINE_KNOCK : e.kind === ARMOUR || e.kind === BOSS ? lv.hot : FLAIL_KILL;
      const guarded = (e.kind === GUARD || (e.kind === BOSS && lv.bossTurn > 0)) && plated(e.fx, e.fy, cx, cy, cd);
      const into = div(bvx * cx + bvy * cy, cd);
      if ((speed >= need || (need === lv.hot && s.ember > 0)) && !guarded && (!cold || e.kind === MINE)) {
        if (e.kind === BOSS) {
          e.hp--;
          e.hit = 16;
          say("bossHit", bx, by, e.hp, bvx, bvy);
          e.vx -= div(cx * 768, cd);
          e.vy -= div(cy * 768, cd);
          if (into < 0) {
            bvx -= div(div(into * 17, 10) * cx, cd);
            bvy -= div(div(into * 17, 10) * cy, cd);
          }
          if (e.hp <= 0) wreck(e);
        } else {
          const keep = e.kind === ARMOUR || e.kind === GUARD ? 819 : 993;
          bvx = div(bvx * keep, 1024);
          bvy = div(bvy * keep, 1024);
          wreck(e);
        }
      } else if (cold && !guarded && e.kind !== ARMOUR && e.kind !== BOSS) {
        // A cold ball only shoves it out of the way.
        e.vx = div(-cx * 900, cd);
        e.vy = div(-cy * 900, cd);
        e.hit = 10;
        if (speed > FLAIL_KILL) say("clang", bx, by, e.kind);
      } else {
        s.knock = KNOCK_TICKS;
        s.ember = 0;
        if (into < 0) {
          bvx -= div(div(into * 16, 10) * cx, cd);
          bvy -= div(div(into * 16, 10) * cy, cd);
          if (into < -512) say(guarded ? "plate" : "clang", bx, by, e.kind);
        }
        bx = e.x + div(cx * (reach + 128), cd);
        by = e.y + div(cy * (reach + 128), cd);
        e.vx -= div(cx * 205, cd);
        e.vy -= div(cy * 205, cd);
      }
      speed = len(bvx, bvy);
    }

    // It on the ship.
    if (!dead.has(e.id) && !e.down) {
      const ex = s.sx - e.x;
      const ey = s.sy - e.y;
      const ed = Math.max(1, len(ex, ey));
      if (ed < (r + shipR) * FP) {
        if (e.kind === MINE) wreck(e);
        else {
          const why = e.kind === CHARGER ? HURT_CHARGER : e.kind === BOSS ? HURT_BOSS : HURT_TOUCH;
          if (!fair) hurt(why);
          else if (!s.inv && !s.brushLeft) {
            s.brush = e.id;
            s.brushWhy = why;
            s.brushLeft = FLAIL_BRUSH;
            say("brush", s.sx + div(-ex * shipR * FP, ed), s.sy + div(-ey * shipR * FP, ed), e.kind);
          }
          e.vx = -div(ex * 1280, ed);
          e.vy = -div(ey * 1280, ed);
        }
      }
    }
  }

  // What has touched the ship costs its shield now, unless the ball got it first.
  if (s.brushLeft > 0) {
    const by = enemies.find((e) => e.id === s.brush);
    if (!by || dead.has(by.id) || by.down) {
      s.brushLeft = 0;
      say("save", s.sx, s.sy);
    } else if (--s.brushLeft === 0) hurt(s.brushWhy);
  }

  // Your own ball coming back at you.
  if (lv.selfHurt && !cold && speed >= lv.hot && s.tick > 60 && len(s.sx - bx, s.sy - by) < (FLAIL_BALL_R + shipR) * FP && len(bvx - s.svx, bvy - s.svy) > FLAIL_SELF_HURT) {
    const closing = div((bvx - s.svx) * (s.sx - bx) + (bvy - s.svy) * (s.sy - by), Math.max(1, len(s.sx - bx, s.sy - by)));
    if (!fair || closing >= FLAIL_SELF_CLOSE) hurt(HURT_BALL);
  }
  if (fair) s.ember = cold ? 0 : speed >= lv.hot ? FLAIL_EMBER : Math.max(0, s.ember - 1);

  if (dead.size) enemies = enemies.filter((e) => !dead.has(e.id));
  s.enemies = enemies;
  s.bx = bx;
  s.by = by;
  s.bvx = bvx;
  s.bvy = bvy;
  s.speed = speed;
  s.trail = prev.trail.length >= TRAIL_KEEP ? [...prev.trail.slice(1), [bx, by, speed]] : [...prev.trail, [bx, by, speed]];
  if (!s.ended && s.tick >= FLAIL_RUN_TICKS) {
    s.ended = 3;
    say("lost", s.sx, s.sy, 0);
  }
  return s;
}

/* ================================ Score ================================ */

/** Wrecked 130 + Big swings 30 + Shields 20 + Speed 20 = 200. */
export const FLAIL_SPEED = { fullAt: 55 * 60, zeroAt: 75 * 60 } as const;
export const FLAIL_STD_SPEC: StdSpec = {
  field: "flailRev",
  rev: FLAIL_REV,
  parts: [
    { key: "core", label: "Wrecked", max: 130, item: "ship", how: "every ship you wreck counts the same, all of it when the boss goes down last" },
    { key: "swings", label: "Big swings", max: 30, item: "big swing", how: `${30 / FLAIL_SWINGS} for every ${FLAIL_SWING_KILLS} ships wrecked in one swing` },
    { key: "shields", label: "Shields", max: 20, how: "what you have left when the last wave is cleared, all of it with one lost" },
    { key: "speed", label: "Speed", max: 20, how: `full when the last wave is cleared in ${FLAIL_SPEED.fullAt / 60} seconds` },
  ],
};

/** flailRev 2's: the same parts. */
export const FLAIL_STD_SPEC_V2: StdSpec = { ...FLAIL_STD_SPEC, rev: FLAIL_REV_FAIR };

export function flailStdParts(s: FlailState): StdPart[] | null {
  if (!s || (s.rev !== FLAIL_REV && s.rev !== FLAIL_REV_FAIR)) return null;
  const won = s.ended === 1;
  const max = FLAIL_LEVELS[s.plan.level].shields;
  return [
    stdPart(FLAIL_STD_SPEC, "core", stdLine(130, s.killed, s.plan.total), `${s.killed} of ${s.plan.total}`),
    stdPart(FLAIL_STD_SPEC, "swings", stdEach(s.bigs, 30 / FLAIL_SWINGS, 30), `${Math.min(s.bigs, FLAIL_SWINGS)} of ${FLAIL_SWINGS}`),
    stdPart(FLAIL_STD_SPEC, "shields", won ? stdLine(20, s.shields, max - FLAIL_SPARE) : 0, won ? `${s.shields} of ${max} left` : "not cleared"),
    stdPart(FLAIL_STD_SPEC, "speed", won ? stdSpeedInt(20, s.tick, FLAIL_SPEED.fullAt, FLAIL_SPEED.zeroAt) : 0, won ? `${Math.floor(s.tick / 6) / 10} s` : "not cleared"),
  ];
}
export function flailScore(s: FlailState): number {
  return stdScore(flailStdParts(s) ?? [], s.acted === 1);
}

/* ============================== Checkpoints ============================== */

export const FLAIL_CHECKPOINT_INTERVAL = 300;
export const FLAIL_CHECKPOINT_KEYS = ["tick", "killed", "ended", "checksum"] as const;
export interface FlailCheckpoint {
  tick: number;
  killed: number;
  ended: number;
  checksum: number;
}
export function flailChecksum(s: FlailState): number {
  const e = s.enemies.flatMap((q) => [q.id, q.x, q.y, q.vx, q.vy, q.hp, q.hit, q.clock, q.fx, q.fy, q.down]);
  return hashInts([s.tick, s.acted, s.tx, s.ty, s.sx, s.sy, s.mx, s.my, s.spin, s.wind, s.back, s.knock, s.bx, s.by, s.bvx, s.bvy, s.wave, s.waveTick, s.come, s.shields, s.inv, s.killed, s.combo, s.comboLeft, s.bigs, s.ended, ...(s.rev >= FLAIL_REV_FAIR ? [s.ember, s.brush, s.brushLeft] : []), ...e]);
}
export function flailCheckpoint(s: FlailState): FlailCheckpoint {
  return { tick: s.tick, killed: s.killed, ended: s.ended, checksum: flailChecksum(s) };
}

/* ================================ Game ================================ */

export const FLAIL_INPUT_RANGES = [inputRange(ARCADE_INPUT_DRAG, [0, FLAIL_W], [0, FLAIL_H])] as const;
export type FlailGame = ArcadeGame<FlailState, ArcadeInputEvent | null>;

const games = new Map<string, FlailGame>();
/** Flail at a level (Normal when absent): what the phone plays and the server replays. */
export function flailGameFor(levelName?: Level | null, rev: number = FLAIL_REV): FlailGame {
  const level = flailLevelOf(levelName);
  const key = `${rev}:${level}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "flail", runTicks: FLAIL_RUN_TICKS, init: (seed: number) => flailInit(seed, level, rev), step: flailStep, isOver: (s) => s.ended !== 0, score: flailScore, draw: () => {}, inputRanges: FLAIL_INPUT_RANGES };
    games.set(key, g);
  }
  return g;
}
export const flailGame = flailGameFor("normal");

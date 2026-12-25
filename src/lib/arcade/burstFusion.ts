/**
 * Fission burstRev 18: splits and fusions (docs/gameplay/games/burst.md, docs/arcade-standard/burst.md "burstRev 18").
 *
 *  - burstRev 17's chamber, cannon, beam and controls: one beam at a time, a miss climbs to the ceiling.
 *  - The spot a beam strikes an atom sets its two children: its middle parts them evenly, its left side sends both right and
 *    its right side both left, one fast and low, one slow and high. Nothing is random: walls and the ceiling are mirrors.
 *  - Some fragments are unstable (seeded). One that touches another atom of its own size, its own twin excepted, fuses with it:
 *    both go, with all they would have split into. Other atoms pass through each other.
 *  - A wave's first fusion gives a shield if none is held. It lasts into later waves and breaks on a touch.
 *  - Wave five is a boss with two rings, then a third hit that splits it as any other.
 *  - Waves 20 / 25 / 30 / 35 / 40 by the share of each cleared, and 6 for speed and 4 for accuracy a cleared wave.
 *
 * Every Trial number is in burstFusionTuning.ts. Games are built on first use (burst.ts imports this file).
 */
import type { Level } from "@/lib/levels/levels";
import { clampInt, inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, bandInit, bandStep, type BandParts } from "./scoreBands";
import { BOUNCE_PLAIN, FUSION_LEVELS, FUSION_TUNING as T, type FusionLevel, type FusionSpawn } from "./burstFusionTuning";
import {
  burstAtomId, burstAtomsOf, burstCeilingV8, burstRadius, BURST_INPUT_FIRE, BURST_INPUT_MOVE, BURST_PLAYER_H, BURST_RUN_TICKS,
  BURST_WORLD_W, type BurstBall, type BurstState,
} from "./burst";

export const BURST_REV_FUSION = 18;
export const FUSION_WAVES = 5;
export const FUSION_WAVE_POINTS = [20, 25, 30, 35, 40] as const;
export const FUSION_SPEED_POINTS = 6;
export const FUSION_ACCURACY_POINTS = 4;
export const FUSION_CORE_MAX = 150;
/** The boss: its rings, and its hits in all (each ring, then the split). */
export const FUSION_BOSS_RINGS = 2;
export const FUSION_BOSS_WAVE = 5;

export interface BurstFusion {
  lv: FusionLevel;
  /** Per wave: the atoms it enters with (the boss's wave: the boss), its hits in all and the seeded unstable fragments' ids. */
  spawns: { size: number; bounce: number; side: number; lift: number }[][];
  worth: number[];
  unstable: number[][];
  /** Per wave: the hits taken (a fusion's are all its two atoms had left), and beams that hit and missed. */
  done: number[];
  landed: number[];
  missed: number[];
  /** Per wave: ticks from its entrance to its clearance (0 until cleared). */
  took: number[];
  /** Fusions, and the last wave whose fusion gave a shield. */
  fusions: number;
  shieldWave: number;
  shields: number;
  /** Render only: the latest fusion, and the latest strike's side (-1 left, 0 middle, 1 right). */
  fuseAt: number;
  fuseX: number;
  fuseY: number;
  side: number;
  shieldBroke: number;
}

export const BURST_FUSION_STD: StdSpec = {
  field: "burstRev",
  rev: BURST_REV_FUSION,
  parts: [
    { key: "core", label: "Waves", max: FUSION_CORE_MAX, how: `up to ${FUSION_WAVE_POINTS.join(", ")} for the five waves, by the share of each wave’s atoms you clear` },
    { key: "speed", label: "Clear speed", max: FUSION_SPEED_POINTS * FUSION_WAVES, how: `up to ${FUSION_SPEED_POINTS} for each wave you clear quickly` },
    { key: "accuracy", label: "Accuracy", max: FUSION_ACCURACY_POINTS * FUSION_WAVES, how: `up to ${FUSION_ACCURACY_POINTS} for each wave you clear with few missed beams` },
  ],
};
/** The core line LIVE_BANDS lists: wave points one for one to 150. */
export const BURST_V18_BAND_CURVE = bandCurve([0, FUSION_CORE_MAX], [0, FUSION_CORE_MAX]);

/** The hits a wave's atoms hold in all: a ring is one, an atom itself and every split. */
function worthOf(spawns: readonly FusionSpawn[]): number {
  return spawns.reduce((a, s) => a + burstAtomsOf(s.size), 0);
}
/** The clear-speed par of a wave, ticks. */
export function fusionPar(fu: Pick<BurstFusion, "lv" | "worth">, w: number): number {
  return Math.max(fu.lv.parMin, fu.worth[w]! * fu.lv.parHit);
}
export function fusionWavePoints(fu: BurstFusion, w: number): { core: number; speed: number; accuracy: number } {
  const core = Math.trunc((FUSION_WAVE_POINTS[w]! * fu.done[w]!) / fu.worth[w]!);
  const took = fu.took[w]!;
  if (!took) return { core, speed: 0, accuracy: 0 };
  const par = fusionPar(fu, w);
  const zero = Math.trunc((par * fu.lv.parZeroPct) / 100);
  const speed = took <= par ? FUSION_SPEED_POINTS : took >= zero ? 0 : Math.trunc((FUSION_SPEED_POINTS * (zero - took)) / (zero - par));
  // A wave whose last atoms fused before any beam landed has nothing to aim: full marks unless beams missed.
  const beams = fu.landed[w]! + fu.missed[w]!;
  const pct = beams ? Math.trunc((100 * fu.landed[w]!) / beams) : 100;
  const accuracy = clampInt(Math.trunc((FUSION_ACCURACY_POINTS * (pct - fu.lv.accZero)) / (fu.lv.accFull - fu.lv.accZero)), 0, FUSION_ACCURACY_POINTS);
  return { core, speed, accuracy };
}

/** burstRev 18's parts (null on any other revision). */
export function burstFusionParts(state: BurstState): StdPart[] | null {
  const fu = state.fu;
  if (!fu) return null;
  const sum = { core: 0, speed: 0, accuracy: 0 };
  for (let w = 0; w < FUSION_WAVES; w++) {
    const p = fusionWavePoints(fu, w);
    sum.core += p.core;
    sum.speed += p.speed;
    sum.accuracy += p.accuracy;
  }
  const landed = fu.landed.reduce((a, b) => a + b, 0);
  const missed = fu.missed.reduce((a, b) => a + b, 0);
  const cleared = `${state.cleared} of ${FUSION_WAVES} waves cleared`;
  return [
    stdPart(BURST_FUSION_STD, "core", sum.core, cleared),
    stdPart(BURST_FUSION_STD, "speed", sum.speed, cleared),
    stdPart(BURST_FUSION_STD, "accuracy", sum.accuracy, `${landed} of ${landed + missed} beams hit`),
  ];
}
/** burstRev 18's breakdown for the results' lines. */
export function burstFusionBandParts(state: BurstState): BandParts {
  const [core, speed, accuracy] = burstFusionParts(state)!.map((p) => p.points) as [number, number, number];
  return {
    units: state.cleared, points: core, bonus: speed + accuracy, penalty: 0, finished: state.done === 1,
    text: `${state.cleared} of ${FUSION_WAVES} waves cleared`, bonusText: `Clear speed ${speed} · accuracy ${accuracy}`,
  };
}
function scoreOf(state: BurstState): number {
  return stdScore(burstFusionParts(state)!, Boolean(state.acted));
}

/** An atom's radius, px: its size's, and the boss's unbroken rings round it. */
export function fusionRadius(state: Pick<BurstState, "small" | "lv">, ball: Pick<BurstBall, "size" | "ring">): number {
  return burstRadius(state, ball.size) + (ball.ring ?? 0) * T.ringPx;
}

const FP = 256;
/** stated here because burst.ts imports this file (burst18-check holds the two together). */
export const FUSION_FLOOR = 650;
const FLOOR = FUSION_FLOOR;
const HALF = 17;
const WALK = 4 * FP;
const BEAM = 9 * FP;
const GRAVITY = 32;
const KICK = 3 * FP;
const SPEED_X = [410, 495, 580, 666] as const;
const CEIL_CLEAR = 20;

let bounces: readonly (readonly number[])[] | null = null;
/** The speed an atom leaves the floor at, 1/256 px a tick: by its bounce and size. */
export function fusionBounceV(bounce: number, size: number): number {
  bounces ??= T.apexPct.map((row) => row.map((pct) => isqrt(2 * GRAVITY * Math.trunc(((FLOOR - burstCeilingV8(1, FLOOR)) * pct) / 100) * FP)));
  return bounces[bounce]![size]!;
}

/** A wave's unstable fragments: `count` ids drawn from the fragments of the largest size that can meet an atom not its twin. */
function drawUnstable(spawns: readonly { size: number }[], wave: number, count: number, draw: (n: number) => number): number[] {
  const bySize: number[][] = [[], [], [], []];
  const walk = (index: number, size: number, path: number) => {
    if (path > 1) bySize[size]!.push(burstAtomId(wave, index, path));
    if (size < 3) for (const side of [0, 1]) walk(index, size + 1, path * 2 + side);
  };
  spawns.forEach((s, i) => walk(i, s.size, 1));
  const out: number[] = [];
  for (const [size, ids] of bySize.entries()) {
    // Someone to fuse with: more atoms of the size than one pair of twins.
    const roots = spawns.filter((s) => s.size === size).length;
    if (ids.length + roots < 3) continue;
    // Never both of a pair, and never one inside another already drawn (a fragment that fuses leaves no children).
    const free = ids.filter((id) => !out.some((o) => (o ^ id) === 1 || sameLine(o, id)));
    while (out.length < count && free.length) {
      const id = free.splice(draw(free.length), 1)[0]!;
      out.push(id);
      for (let i = free.length - 1; i >= 0; i--) if ((free[i]! ^ id) === 1) free.splice(i, 1);
    }
  }
  return out.sort((a, b) => a - b);
}
/** Whether fragment b descends from fragment a. */
function sameLine(a: number, b: number): boolean {
  if (a >> 4 !== b >> 4) return false;
  for (let path = b & 0xf; path > 0; path >>= 1) if (path === (a & 0xf)) return true;
  return false;
}

function fusionInit(seed: number, level: Level): BurstState {
  const lv = FUSION_LEVELS[level];
  let rng = seed | 0;
  const draw = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const spawns: BurstFusion["spawns"] = [];
  const worth: number[] = [];
  const unstable: number[][] = [];
  for (let w = 1; w <= FUSION_WAVES; w++) {
    const boss = w === FUSION_BOSS_WAVE;
    const first = draw(2);
    const wave = boss ? [{ size: 0, bounce: BOUNCE_PLAIN }] : lv.waves[w - 1]!;
    spawns.push(wave.map((s, k) => ({ ...s, side: (first + k) % 2, lift: k * 30 + draw(4) * 10 })));
    worth.push(boss ? FUSION_BOSS_RINGS + 1 + worthOf(lv.bossInto) : worthOf(wave));
    unstable.push(drawUnstable(boss ? lv.bossInto : wave, w, lv.unstable, draw));
  }
  const mid = Math.trunc(BURST_WORLD_W / 2) * FP;
  const none = () => Array.from({ length: FUSION_WAVES }, () => 0);
  const base: BurstState = {
    tick: 0, rng, waves: spawns, wave: 0, nextWaveAt: T.gapTicks, balls: [], x: mid, targetX: mid, shots: [], icons: [], shield: 0, burst: 0,
    burstLeft: 0, burstNext: 0, lives: lv.lives, invuln: 0, hits: 0, cleared: 0, ended: 0, endedTick: 0, popX: 0, popY: 0, popTick: -100, popSize: 0,
    // The chamber's shape and the atoms' table (burstRev 8's arena, burstRev 14's sizes), and the retro drawing.
    worldH: FLOOR, exp: 1, small: 1, retro: 1, waveAt: 0, done: 0, heldDir: 0, fireBit: 0,
    lv: { lives: lv.lives, sizePct: lv.sizePct, quickPct: 100, freeWhiffs: 0 },
    fu: {
      lv, spawns, worth, unstable, done: none(), landed: none(), missed: none(), took: none(), fusions: 0, shieldWave: 0, shields: 0, fuseAt: -100,
      fuseX: 0, fuseY: 0, side: 0, shieldBroke: -100,
    },
  };
  return bandInit(base);
}

/** The two children of an atom struck `offset` from its centre (1/256 px; negative: on its left). */
function children(ball: BurstBall, offset: number, radius: number, into: readonly FusionSpawn[] | null, unstable: readonly number[]): BurstBall[] {
  const side = Math.abs(offset) * 100 <= radius * FP * T.centrePct ? 0 : offset < 0 ? -1 : 1;
  return [0, 1].map((k) => {
    const kid = into?.[k] ?? { size: ball.size + 1, bounce: ball.bounce ?? 0 };
    const dir = side ? -side : k ? 1 : -1;
    const speed = side ? Math.trunc((SPEED_X[kid.size]! * (k ? T.innerSpeedPct : T.outerSpeedPct)) / 100) : SPEED_X[kid.size]!;
    const kick = side ? Math.trunc((KICK * (k ? T.innerKickPct : T.outerKickPct)) / 100) : KICK;
    const id = into ? burstAtomId(FUSION_BOSS_WAVE, k) : (ball.id! & ~0xf) | ((ball.id! & 0xf) * 2 + k);
    return { size: kid.size, bounce: kid.bounce, x: ball.x, y: ball.y, vx: dir * speed, vy: -kick, id, unstable: unstable.includes(id) ? 1 : 0 };
  });
}

function touchesCannon(state: BurstState, ball: BurstBall): boolean {
  const r = fusionRadius(state, ball) * FP;
  const dx = ball.x - clampInt(ball.x, state.x - HALF * FP, state.x + HALF * FP);
  const dy = ball.y - clampInt(ball.y, (FLOOR - BURST_PLAYER_H) * FP, FLOOR * FP);
  return dx * dx + dy * dy <= r * r;
}
/** Whether two atoms fuse where they are: one of them unstable, the same size, not twins, touching. */
export function fusionMeets(state: BurstState, a: BurstBall, b: BurstBall): boolean {
  if (a.size !== b.size || !(a.unstable || b.unstable) || a.ring !== undefined || b.ring !== undefined || (a.id! ^ b.id!) === 1) return false;
  const reach = 2 * fusionRadius(state, a) * FP;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy <= reach * reach;
}

function fusionStep(state: BurstState, input: ArcadeInputEvent | null): BurstState {
  if (state.ended) return state;
  const tick = state.tick + 1;
  const was = state.fu!;
  const fu: BurstFusion = { ...was, done: [...was.done], landed: [...was.landed], missed: [...was.missed], took: [...was.took] };
  const s: BurstState = { ...state, tick, fu, balls: state.balls.map((b) => ({ ...b })), shots: state.shots.map((shot) => ({ ...shot })) };
  if (input?.k === BURST_INPUT_MOVE) s.targetX = clampInt(input.a * FP, HALF * FP, (BURST_WORLD_W - HALF) * FP);
  if (input?.k === BURST_INPUT_FIRE && s.shots.length === 0) s.shots.push({ x: s.x, top: FLOOR * FP, short: 0 });
  s.x += clampInt(s.targetX - s.x, -WALK, WALK);
  if (s.invuln > 0) s.invuln -= 1;

  // The next wave enters.
  const ceil = burstCeilingV8(1, FLOOR);
  if (s.balls.length === 0 && s.wave === s.cleared && s.wave < FUSION_WAVES && tick >= s.nextWaveAt) {
    s.wave += 1;
    s.waveAt = tick;
    const boss = s.wave === FUSION_BOSS_WAVE;
    fu.spawns[s.wave - 1]!.forEach((spawn, index) => {
      const ball: BurstBall = { size: spawn.size, bounce: spawn.bounce, x: 0, y: 0, vx: (spawn.side ? -1 : 1) * SPEED_X[spawn.size]!, vy: 0, id: burstAtomId(s.wave, index), unstable: 0, ...(boss ? { ring: FUSION_BOSS_RINGS } : {}) };
      const r = fusionRadius(s, ball);
      ball.x = (spawn.side ? BURST_WORLD_W - r - 2 : r + 2) * FP;
      ball.y = (ceil + r + CEIL_CLEAR + spawn.lift) * FP;
      s.balls.push(ball);
    });
  }
  const w = s.wave - 1;

  // Atoms bounce; the walls and the ceiling are mirrors.
  for (const ball of s.balls) {
    const r = fusionRadius(s, ball) * FP;
    ball.vy += GRAVITY;
    ball.y += ball.vy;
    ball.x += ball.vx;
    if (ball.y + r >= FLOOR * FP) {
      ball.y = FLOOR * FP - r;
      ball.vy = -fusionBounceV(ball.bounce ?? BOUNCE_PLAIN, ball.size);
    }
    if (ball.y - r < ceil * FP) {
      ball.y = ceil * FP + r;
      if (ball.vy < 0) ball.vy = -ball.vy;
    }
    if (ball.x - r < 0) {
      ball.x = r;
      ball.vx = Math.abs(ball.vx);
    } else if (ball.x + r > BURST_WORLD_W * FP) {
      ball.x = BURST_WORLD_W * FP - r;
      ball.vx = -Math.abs(ball.vx);
    }
  }

  // The beam climbs; the first atom it meets loses a ring, splits or goes.
  const shot = s.shots[0];
  if (shot) {
    shot.top -= BEAM;
    const hit = s.balls.findIndex((ball) => {
      const r = fusionRadius(s, ball) * FP;
      return Math.abs(ball.x - shot.x) <= r && ball.y + r >= shot.top;
    });
    if (hit >= 0) {
      const ball = s.balls[hit]!;
      const r = fusionRadius(s, ball);
      s.shots = [];
      s.hits += 1;
      fu.landed[w]! += 1;
      fu.done[w]! += 1;
      Object.assign(s, { popX: ball.x, popY: ball.y, popTick: tick, popSize: ball.size });
      fu.side = Math.abs(shot.x - ball.x) * 100 <= r * FP * T.centrePct ? 0 : shot.x < ball.x ? -1 : 1;
      if (ball.ring) ball.ring -= 1;
      else {
        s.balls.splice(hit, 1);
        if (ball.size < 3) s.balls.push(...children(ball, shot.x - ball.x, r, ball.ring === 0 ? fu.lv.bossInto : null, fu.unstable[w]!));
      }
    } else if (shot.top <= ceil * FP) {
      s.shots = [];
      if (s.balls.length) fu.missed[w]! += 1;
      s.whiffs = (s.whiffs ?? 0) + 1;
      s.miss = { tick, x: shot.x, y: ceil * FP };
    }
  }

  // Unstable fragments fuse with what they touch: both go, with all they held.
  for (let i = 0; i < s.balls.length; i++) {
    const j = s.balls.findIndex((b, k) => k > i && fusionMeets(s, s.balls[i]!, b));
    if (j < 0) continue;
    const a = s.balls[i]!;
    const b = s.balls[j]!;
    s.balls = s.balls.filter((_, k) => k !== i && k !== j);
    i -= 1;
    fu.done[w]! += 2 * burstAtomsOf(a.size);
    s.hits += 2 * burstAtomsOf(a.size);
    fu.fusions += 1;
    Object.assign(fu, { fuseAt: tick, fuseX: Math.trunc((a.x + b.x) / 2), fuseY: Math.trunc((a.y + b.y) / 2) });
    if (fu.shieldWave < s.wave && !s.shield) {
      s.shield = 1;
      fu.shieldWave = s.wave;
      fu.shields += 1;
    }
  }

  // An atom on the cannon breaks the shield, or costs a life; the atoms and the clock carry on.
  if (s.invuln === 0 && s.balls.some((ball) => touchesCannon(s, ball))) {
    s.invuln = T.protectTicks;
    if (s.shield) {
      s.shield = 0;
      fu.shieldBroke = tick;
    } else s.lives -= 1;
  }

  if (s.wave > s.cleared && s.balls.length === 0) {
    s.cleared += 1;
    fu.took[w] = tick - s.waveAt!;
    s.nextWaveAt = tick + T.gapTicks;
    s.shots = [];
  }
  if (s.lives <= 0) Object.assign(s, { ended: 2, endedTick: tick });
  else if (s.cleared >= FUSION_WAVES) Object.assign(s, { done: 1, ended: 1, endedTick: tick });
  else if (tick >= BURST_RUN_TICKS) Object.assign(s, { ended: 1, endedTick: tick });
  return s;
}

/** What the checkpoint's checksum folds in for burstRev 18, last. */
export function burstFusionSums(state: BurstState): number[] {
  const fu = state.fu!;
  return [
    BURST_REV_FUSION, fu.fusions, fu.shieldWave, fu.shields, state.done ?? 0, state.whiffs ?? 0,
    ...fu.done, ...fu.landed, ...fu.missed, ...fu.took, ...fu.unstable.flat(),
    ...state.balls.flatMap((b) => [b.id ?? 0, b.bounce ?? 0, b.unstable ?? 0, b.ring ?? -1]),
  ];
}

const games = new Map<Level, ArcadeGame<BurstState, ArcadeInputEvent | null>>();
/** burstRev 18 at a level (its inputs are checked by burst.ts's directional wrapper, as burstRev 17's are). */
export function burstFusionFor(base: ArcadeGame<BurstState, ArcadeInputEvent | null>, level: Level): ArcadeGame<BurstState, ArcadeInputEvent | null> {
  let game = games.get(level);
  if (!game) {
    game = {
      ...base,
      inputRanges: [inputRange(BURST_INPUT_MOVE, [0, BURST_WORLD_W]), inputRange(BURST_INPUT_FIRE, [0, 0], [0, 1])],
      init: (seed) => fusionInit(seed, level),
      step: bandStep(fusionStep),
      isOver: (s) => s.ended !== 0,
      score: scoreOf,
    };
    games.set(level, game);
  }
  return game;
}

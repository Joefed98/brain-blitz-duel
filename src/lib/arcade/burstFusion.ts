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
import { BOUNCE_PLAIN, FUSION_BODY_18, FUSION_BODY_19, FUSION19_LEVELS, FUSION19_POINTS, FUSION_LEVELS, FUSION_TUNING as T, type FusionBody, type FusionLevel, type FusionSpawn } from "./burstFusionTuning";
import {
  burstAtomId, burstAtomsOf, burstCeilingV8, burstRadius, BURST_INPUT_FIRE, BURST_INPUT_MOVE, BURST_RUN_TICKS,
  BURST_WORLD_W, type BurstBall, type BurstState,
} from "./burst";

export const BURST_REV_FUSION = 18;
/** 2 Jan 2027, the difficulty pass: burstRev 18's game on levels of its own, more of the score for quick, clean waves. */
export const BURST_REV_STEPS = 19;
/** The stamp rooms deal, and whether a stamp is the fusion game's (18 on). */
export const BURST_REV_DEALT = BURST_REV_STEPS;
export const burstFusionRev = (rev: number | null | undefined): boolean => rev === BURST_REV_FUSION || rev === BURST_REV_STEPS;
export const fusionLevelsOf = (rev: number): Readonly<Record<Level, FusionLevel>> => (rev === BURST_REV_STEPS ? FUSION19_LEVELS : FUSION_LEVELS);
export const FUSION_WAVES = 5;
export const FUSION_WAVE_POINTS = [20, 25, 30, 35, 40] as const;
export const FUSION_SPEED_POINTS = 6;
export const FUSION_ACCURACY_POINTS = 4;
export const FUSION_CORE_MAX = 150;
/** The boss: its rings, and its hits in all (each ring, then the split). */
export const FUSION_BOSS_RINGS = 2;
export const FUSION_BOSS_WAVE = 5;

export interface BurstFusion {
  /** burstRev 19 on: the stamp (18 carries none). */
  rev?: number;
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
  /** burstRev 19: the shot asked for while the last beam was still up: the tick (0: none, -1: asked twice) and where the cannon stood. */
  askAt?: number;
  askX?: number;
}
/** burstRev 19: a shot asked for this many ticks before the beam ends goes as it ends; an earlier one is lost, as it always was, and so are two in one beam's climb: hammering keeps nothing. */
export const FUSION_ASK_TICKS = 10;

export const BURST_FUSION_STD: StdSpec = {
  field: "burstRev",
  rev: BURST_REV_FUSION,
  parts: [
    { key: "core", label: "Waves", max: FUSION_CORE_MAX, how: `up to ${FUSION_WAVE_POINTS.join(", ")} for the five waves, by the share of each wave’s atoms you clear` },
    { key: "speed", label: "Clear speed", max: FUSION_SPEED_POINTS * FUSION_WAVES, how: `up to ${FUSION_SPEED_POINTS} for each wave you clear quickly` },
    { key: "accuracy", label: "Accuracy", max: FUSION_ACCURACY_POINTS * FUSION_WAVES, how: `up to ${FUSION_ACCURACY_POINTS} for each wave you clear with few missed beams` },
  ],
};
const WAVES_19 = FUSION19_POINTS.waves.reduce((a: number, b) => a + b, 0);
export const BURST_STEPS_STD: StdSpec = {
  field: "burstRev",
  rev: BURST_REV_STEPS,
  parts: [
    { key: "core", label: "Waves", max: WAVES_19, how: `up to ${FUSION19_POINTS.waves.join(", ")} for the five waves, by the share of each wave’s atoms you clear` },
    { key: "speed", label: "Clear speed", max: FUSION19_POINTS.speed * FUSION_WAVES, how: `up to ${FUSION19_POINTS.speed} for each wave you clear quickly` },
    { key: "accuracy", label: "Accuracy", max: FUSION19_POINTS.accuracy * FUSION_WAVES, how: `up to ${FUSION19_POINTS.accuracy} for each wave you clear with few missed beams` },
    { key: "lives", label: "Lives kept", max: FUSION19_POINTS.lives, how: "all of it for five waves cleared with every life, an equal share for each life you have left" },
  ],
};
export const BURST_V19_BAND_CURVE = bandCurve([0, WAVES_19], [0, WAVES_19]);
/** What a wave pays at the most, by stamp. */
const pointsOf = (fu: Pick<BurstFusion, "rev">): { waves: readonly number[]; speed: number; accuracy: number } =>
  fu.rev === BURST_REV_STEPS ? FUSION19_POINTS : { waves: FUSION_WAVE_POINTS, speed: FUSION_SPEED_POINTS, accuracy: FUSION_ACCURACY_POINTS };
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
  const pts = pointsOf(fu);
  const core = Math.trunc((pts.waves[w]! * fu.done[w]!) / fu.worth[w]!);
  const took = fu.took[w]!;
  if (!took) return { core, speed: 0, accuracy: 0 };
  const par = fusionPar(fu, w);
  const zero = Math.trunc((par * fu.lv.parZeroPct) / 100);
  const speed = took <= par ? pts.speed : took >= zero ? 0 : Math.trunc((pts.speed * (zero - took)) / (zero - par));
  // A wave whose last atoms fused before any beam landed has nothing to aim: full marks unless beams missed.
  const beams = fu.landed[w]! + fu.missed[w]!;
  const pct = beams ? Math.trunc((100 * fu.landed[w]!) / beams) : 100;
  const accuracy = clampInt(Math.trunc((pts.accuracy * (pct - fu.lv.accZero)) / (fu.lv.accFull - fu.lv.accZero)), 0, pts.accuracy);
  return { core, speed, accuracy };
}

/** burstRev 19: what the lives still held pay, once all five waves are cleared. */
export function fusionLivesPoints(state: Pick<BurstState, "fu" | "lives" | "done">): number {
  const fu = state.fu;
  return fu?.rev === BURST_REV_STEPS && state.done ? Math.trunc((FUSION19_POINTS.lives * clampInt(state.lives, 0, fu.lv.lives)) / fu.lv.lives) : 0;
}

/** The parts of a burstRev 18 or 19 run (null on any other revision). */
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
  const spec = fu.rev === BURST_REV_STEPS ? BURST_STEPS_STD : BURST_FUSION_STD;
  return [
    stdPart(spec, "core", sum.core, cleared),
    stdPart(spec, "speed", sum.speed, cleared),
    stdPart(spec, "accuracy", sum.accuracy, `${landed} of ${landed + missed} beams hit`),
    ...(fu.rev === BURST_REV_STEPS ? [stdPart(spec, "lives", fusionLivesPoints(state), state.done ? `${state.lives} of ${fu.lv.lives} lives` : "waves left")] : []),
  ];
}
/** burstRev 18's breakdown for the results' lines. */
export function burstFusionBandParts(state: BurstState): BandParts {
  const [core, speed, accuracy, lives] = burstFusionParts(state)!.map((p) => p.points) as [number, number, number, number?];
  return {
    units: state.cleared, points: core, bonus: speed + accuracy + (lives ?? 0), penalty: 0, finished: state.done === 1,
    text: `${state.cleared} of ${FUSION_WAVES} waves cleared`, bonusText: `Clear speed ${speed} · accuracy ${accuracy}${lives === undefined ? "" : ` · lives ${lives}`}`,
  };
}
function scoreOf(state: BurstState): number {
  return stdScore(burstFusionParts(state)!, Boolean(state.acted));
}

/** An atom's radius, px: its size's, and the boss's unbroken rings round it. */
export function fusionRadius(state: Pick<BurstState, "small" | "lv">, ball: Pick<BurstBall, "size" | "ring">): number {
  return burstRadius(state, ball.size) + (ball.ring ?? 0) * T.ringPx;
}

/** The cannon, beam and shield by stamp. */
export const fusionBody = (state: Pick<BurstState, "fu">): FusionBody => (state.fu!.rev === BURST_REV_STEPS ? FUSION_BODY_19 : FUSION_BODY_18);

const FP = 256;
/** stated here because burst.ts imports this file (burst18-check holds the two together). */
export const FUSION_FLOOR = 650;
const FLOOR = FUSION_FLOOR;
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

function fusionInit(seed: number, level: Level, rev: number): BurstState {
  const lv = fusionLevelsOf(rev)[level];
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
    worldH: FLOOR, exp: 1, small: rev === BURST_REV_STEPS ? 2 : 1, retro: 1, waveAt: 0, done: 0, heldDir: 0, fireBit: 0,
    lv: { lives: lv.lives, sizePct: lv.sizePct, quickPct: 100, freeWhiffs: 0 },
    fu: {
      ...(rev === BURST_REV_FUSION ? {} : { rev, askAt: 0, askX: 0 }), lv, spawns, worth, unstable, done: none(), landed: none(), missed: none(), took: none(), fusions: 0, shieldWave: 0, shields: 0, fuseAt: -100,
      fuseX: 0, fuseY: 0, side: 0, shieldBroke: -100,
    },
  };
  return bandInit(base);
}

/** The two children of an atom struck in its middle (0), on its left (-1) or its right (1). */
function children(ball: BurstBall, side: number, into: readonly FusionSpawn[] | null, unstable: readonly number[]): BurstBall[] {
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
  const body = fusionBody(state);
  if (state.shield && body.dome) return inDome(ball, state.x, r + body.dome * FP);
  return body.boxes.some(([half, high]) => {
    const dx = ball.x - clampInt(ball.x, state.x - half * FP, state.x + half * FP);
    const dy = ball.y - clampInt(ball.y, (FLOOR - high) * FP, FLOOR * FP);
    return dx * dx + dy * dy <= r * r;
  });
}
function inDome(ball: BurstBall, x: number, reach: number): boolean {
  const dx = ball.x - x;
  const dy = ball.y - FLOOR * FP;
  return dx * dx + dy * dy <= reach * reach;
}
/** One atom's tick of flight: it falls, bounces as its size and kind do, and the walls and the ceiling are mirrors. */
export function fusionFly(state: Pick<BurstState, "small" | "lv">, ball: BurstBall, ceil = burstCeilingV8(1, FLOOR)): void {
  const r = fusionRadius(state, ball) * FP;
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
/** The side of an atom a beam `dx` from its middle strikes: -1 left, 0 middle, 1 right (1/256 px). */
const sideOf = (dx: number, radius: number): number => (Math.abs(dx) * 100 <= radius * FP * T.centrePct ? 0 : dx < 0 ? -1 : 1);

/** For the aiming marks (burstRev 19): the atom a beam fired now from here would be under, and the side it would strike. */
export function fusionAim(state: BurstState): { ball: BurstBall; side: number } | null {
  const { beam } = fusionBody(state);
  let low: BurstBall | null = null;
  for (const b of state.balls) if (Math.abs(b.x - state.x) <= (fusionRadius(state, b) + beam) * FP && (!low || b.y > low.y)) low = b;
  return low && { ball: low, side: sideOf(state.x - low.x, fusionRadius(state, low)) };
}
/** The next `ticks` of the two halves `ball` would make if struck on `side` now, a point every `every`, px: the sim's own flight. */
export function fusionSplitPaths(state: BurstState, ball: BurstBall, side: number, ticks: number, every: number): { size: number; at: [number, number][] }[] {
  if (ball.ring || ball.size >= 3) return [];
  return children(ball, side, ball.ring === 0 ? state.fu!.lv.bossInto : null, state.fu!.unstable[state.wave - 1] ?? []).map((kid) => {
    const at: [number, number][] = [];
    for (let t = 1; t <= ticks; t++) {
      fusionFly(state, kid);
      if (t % every === 0) at.push([kid.x / FP, kid.y / FP]);
    }
    return { size: kid.size, at };
  });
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
  const body = fusionBody(state);
  if (input?.k === BURST_INPUT_MOVE) s.targetX = clampInt(input.a * FP, body.half * FP, (BURST_WORLD_W - body.half) * FP);
  const ask = input?.k === BURST_INPUT_FIRE;
  const keeps = was.rev === BURST_REV_STEPS;
  if (s.shots.length === 0) {
    const kept = keeps && was.askAt! > 0 && tick - was.askAt! <= FUSION_ASK_TICKS;
    if (ask || kept) s.shots.push({ x: ask ? s.x : was.askX!, top: FLOOR * FP, short: 0 });
    if (keeps) fu.askAt = 0;
  } else if (ask && keeps) Object.assign(fu, { askAt: was.askAt ? -1 : tick, askX: s.x });
  s.x += clampInt(s.targetX - s.x, -body.walk * FP, body.walk * FP);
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
  for (const ball of s.balls) fusionFly(s, ball, ceil);

  // The beam climbs; the first atom it meets loses a ring, splits or goes.
  const shot = s.shots[0];
  if (shot) {
    shot.top -= BEAM;
    const hit = s.balls.findIndex((ball) => {
      const r = fusionRadius(s, ball) * FP;
      return Math.abs(ball.x - shot.x) <= r + body.beam * FP && ball.y + r >= shot.top;
    });
    if (hit >= 0) {
      const ball = s.balls[hit]!;
      const r = fusionRadius(s, ball);
      s.shots = [];
      s.hits += 1;
      fu.landed[w]! += 1;
      fu.done[w]! += 1;
      Object.assign(s, { popX: ball.x, popY: ball.y, popTick: tick, popSize: ball.size });
      fu.side = sideOf(shot.x - ball.x, r);
      if (ball.ring) ball.ring -= 1;
      else {
        s.balls.splice(hit, 1);
        if (ball.size < 3) s.balls.push(...children(ball, fu.side, ball.ring === 0 ? fu.lv.bossInto : null, fu.unstable[w]!));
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
      // The dome stands clear of whatever is already inside it.
      if (body.dome) s.invuln = Math.max(s.invuln, T.protectTicks);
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
    if (keeps) fu.askAt = 0;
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
    fu.rev ?? BURST_REV_FUSION, fu.fusions, fu.shieldWave, fu.shields, state.done ?? 0, state.whiffs ?? 0, ...(fu.askAt ? [fu.askAt, fu.askX!] : []),
    ...fu.done, ...fu.landed, ...fu.missed, ...fu.took, ...fu.unstable.flat(),
    ...state.balls.flatMap((b) => [b.id ?? 0, b.bounce ?? 0, b.unstable ?? 0, b.ring ?? -1]),
  ];
}

const games = new Map<string, ArcadeGame<BurstState, ArcadeInputEvent | null>>();
/** burstRev 18 at a level (its inputs are checked by burst.ts's directional wrapper, as burstRev 17's are). */
export function burstFusionFor(base: ArcadeGame<BurstState, ArcadeInputEvent | null>, level: Level, rev: number = BURST_REV_FUSION): ArcadeGame<BurstState, ArcadeInputEvent | null> {
  let game = games.get(`${rev}:${level}`);
  if (!game) {
    game = {
      ...base,
      inputRanges: [inputRange(BURST_INPUT_MOVE, [0, BURST_WORLD_W]), inputRange(BURST_INPUT_FIRE, [0, 0], [0, 1])],
      init: (seed) => fusionInit(seed, level, rev),
      step: bandStep(fusionStep),
      isOver: (s) => s.ended !== 0,
      score: scoreOf,
    };
    games.set(`${rev}:${level}`, game);
  }
  return game;
}

/**
 * Slipstream (Sports, Dec 2026; docs/arcade-standard/slipstream.md): short-track cycling on the arcade engine, born
 * on the arcade scoring standard (`slipstreamRev` 1). The first half: written and proved, unregistered.
 *
 * Three laps of a 250 m track, two lanes wide, against five rivals. Riding in a rival's wheel (close behind in the same
 * lane) saves energy: cruising there recovers it and sprinting there costs a third as much. Sprinting in the open burns
 * it fast. You start at the back of the line; the skill is choosing when to jump: swing out into the outside lane
 * (a slightly longer way round) and sprint past, ideally straight out of a rival's slipstream (a slingshot), with
 * enough left to hold them off at the line.
 *
 * The rivals are scripted riders: their whole race (every speed change, attack, lane move and their final kick) is
 * worked out at init from the seed and the level alone (`slipstreamRivals`), riding round each other but never seeing
 * the player. Every player in a room meets the same five rivals doing exactly the same things. You can't ride through
 * a rival in your lane: you sit on their wheel at their speed until you swing out. Live racing (other players' bikes)
 * comes later: it would be drawn from their stored runs, display only.
 *
 * Input (one event a tick, the phone's log): kind 10 (ARCADE_INPUT_BUTTON), `a` = sprint (1 held, 0 not), `b` = the lane
 * wanted (0 inside, 1 outside). The phone sends it only on ticks where either changes; the sim holds it in between.
 *
 * Scoring (slipstreamRev 1, the arcade standard; 200 in all): Rivals beaten 100 (20 for each of the 5 you finish
 * ahead of); Slipstream 40 (a straight line of the seconds spent in a rival's slipstream, full at 20 s); Slingshots 30
 * (6 for each rival passed within 2 s of riding in their slipstream, once a rival); Speed 30 (a finished race: full at
 * the fastest rival's time, none 8 s after it). Any run that played scores at
 * least 1; no input scores 0.
 *
 * Integer maths only: distances in 1/256 m, speeds in 1/256 m a tick, no floats, no wall clock, the engine's PRNG for
 * the deal. `step` is pure; the rivals' race is a cached pure function of (seed, level).
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

/** slipstreamRev 1: the stamp every dealt round carries. */
export const SLIPSTREAM_REV = 1;

/* ================================ Race ================================ */

/** 1 m in sim units. */
export const SS_M = 256;
export const SS_LAP_M = 250;
export const SS_LAPS = 3;
/** The race: 750 m. */
export const SS_DIST = SS_LAP_M * SS_LAPS * SS_M;
/** 75 s. */
export const SS_RUN_TICKS = 75 * 60;
export const SS_RIVALS = 5;
/** The start: the rivals in a line ahead of you, 2 m apart, all in the inside lane. */
export const SS_START_GAP = 2 * SS_M;
/** The rolling start's speed. */
export const SS_START_V = 40;
/** The closest you can sit behind a rider in your lane (a wheel's gap): 0.4 m. */
export const SS_WHEEL = 100;
/** A lane change moves this far across (0 inside … 256 outside) a tick. */
export const SS_LAT_STEP = 16;
/** A slingshot: a pass made within this many ticks of riding in that rival's slipstream. */
export const SS_SLING_TICKS = 120;
/** Energy: 0 … 1000. */
export const SS_E_MAX = 1000;

export const SS_INPUT_RIDE = ARCADE_INPUT_BUTTON;

/* ================================ Levels ================================ */

/** A level's riders, as plain data (Joe tunes these himself). Speeds in 1/256 m a tick (60 = 14 m/s). */
export interface SlipstreamLevel {
  /** Your speeds: cruising and sprinting, and how much faster you can follow a wheel in its slipstream. */
  cruise: number;
  sprint: number;
  draftBonus: number;
  /** The slipstream reaches this far behind a rider (1/256 m). */
  draftGap: number;
  /** The outside lane's share of your speed along the track, of 256 (it's a longer way round). */
  outer: number;
  /** Energy at the start; spent a tick sprinting in the open and in a slipstream; recovered a tick cruising in one. */
  eStart: number;
  sprintCost: number;
  draftCost: number;
  regen: number;
  /** The rivals: their cruising speeds [least, most] and each rival's strength offset [least, most]. */
  rCruise: readonly [number, number];
  rStrength: readonly [number, number];
  /** A cruising stretch's length in ticks [least, most], and the chance (of 16) it is an attack in the outside lane. */
  rSeg: readonly [number, number];
  rAttack16: number;
  rAttackV: number;
  /** The final kick: its speed [least, most] and how far out it starts, m [least, most]. */
  rKick: readonly [number, number];
  rKickM: readonly [number, number];
}

// 13 Dec 2026 (Joe: winning outright hard but reachable): Normal's final kicks eased from
// rKick [70, 76] / rKickM [150, 250] to [69, 75] / [110, 200] (a little slower and later), measured once
// against the elite bot under the human limits; Easy, Hard and Expert unchanged.
export const SLIPSTREAM_LEVELS: Readonly<Record<Level, SlipstreamLevel>> = {
  easy: { cruise: 58, sprint: 86, draftBonus: 10, draftGap: 4 * SS_M, outer: 247, eStart: 700, sprintCost: 3, draftCost: 1, regen: 3, rCruise: [54, 59], rStrength: [-3, 1], rSeg: [150, 300], rAttack16: 2, rAttackV: 68, rKick: [66, 72], rKickM: [120, 200] },
  normal: { cruise: 58, sprint: 84, draftBonus: 8, draftGap: 4 * SS_M, outer: 247, eStart: 600, sprintCost: 3, draftCost: 1, regen: 2, rCruise: [56, 61], rStrength: [-2, 2], rSeg: [150, 300], rAttack16: 3, rAttackV: 72, rKick: [69, 75], rKickM: [110, 200] },
  hard: { cruise: 58, sprint: 84, draftBonus: 7, draftGap: 3 * SS_M + 128, outer: 247, eStart: 500, sprintCost: 3, draftCost: 1, regen: 2, rCruise: [56, 62], rStrength: [-1, 2], rSeg: [130, 260], rAttack16: 4, rAttackV: 73, rKick: [70, 76], rKickM: [160, 260] },
  expert: { cruise: 58, sprint: 84, draftBonus: 6, draftGap: 3 * SS_M, outer: 247, eStart: 400, sprintCost: 3, draftCost: 1, regen: 2, rCruise: [57, 62], rStrength: [0, 2], rSeg: [120, 240], rAttack16: 5, rAttackV: 74, rKick: [71, 76], rKickM: [170, 270] },
};

/** The level a run was dealt at (absent on a deal = Normal). */
export function slipstreamLevelOf(level?: Level | null): Level {
  return level && level !== "normal" && level in SLIPSTREAM_LEVELS ? level : "normal";
}

/* ================================ The rivals ================================ */

/**
 * The rivals' whole race, tick by tick from 0 to the buzzer: `pos[i * (T + 1) + t]` (1/256 m along the race), `lat`
 * across (0 inside … 256 outside) and `v` their speed; `finish[i]` the tick each crossed the line (0 = never).
 */
export interface SlipstreamRivals {
  pos: Int32Array;
  lat: Int16Array;
  v: Int16Array;
  finish: readonly number[];
  /** The tick the first rival finished, and the speed part's par (the same tick: beat the fastest rival's time). */
  first: number;
  par: number;
  /** Each rival's strength offset (display: the riders' numbers). */
  strength: readonly number[];
  /** The engine PRNG's state after the deal. */
  rng: number;
}

function draw(rng: number, lo: number, hi: number): { rng: number; v: number } {
  const r = rngBelow(rng, hi - lo + 1);
  return { rng: r.state, v: lo + r.value };
}

/** Along-track progress of a speed in a lane position. */
export function slipstreamProgress(v: number, lat: number, outer: number): number {
  return lat >= 128 ? (v * outer) >> 8 : v;
}

const T1 = SS_RUN_TICKS + 1;
const rivalCache = new Map<string, SlipstreamRivals>();

/** The five rivals' race from the seed and the level alone (cached; never depends on the player). */
export function slipstreamRivals(seed: number, levelName: Level = "normal"): SlipstreamRivals {
  const level = slipstreamLevelOf(levelName);
  const key = `${seed}|${level}`;
  const hit = rivalCache.get(key);
  if (hit) return hit;
  const lv = SLIPSTREAM_LEVELS[level];
  let rng = (seed ^ 0x51195) | 0;
  const n = SS_RIVALS;
  const strength: number[] = [];
  const kickAt: number[] = [];
  const kickV: number[] = [];
  for (let i = 0; i < n; i++) {
    let d = draw(rng, lv.rStrength[0], lv.rStrength[1]);
    rng = d.rng;
    strength.push(d.v);
    d = draw(rng, lv.rKickM[0], lv.rKickM[1]);
    rng = d.rng;
    kickAt.push(SS_DIST - d.v * SS_M);
    d = draw(rng, lv.rKick[0], lv.rKick[1]);
    rng = d.rng;
    kickV.push(d.v);
  }
  // Each rival's stretches: until when, the speed and the lane.
  const segs: { until: number; v: number; lane: number }[][] = [];
  for (let i = 0; i < n; i++) {
    const list: { until: number; v: number; lane: number }[] = [];
    let t = 0;
    while (t < SS_RUN_TICKS) {
      let d = draw(rng, lv.rSeg[0], lv.rSeg[1]);
      rng = d.rng;
      const len = d.v;
      const a = rngBelow(rng, 16);
      rng = a.state;
      // No attack in the first 4 s: the line settles first.
      const attack = t >= 240 && a.value < lv.rAttack16;
      d = draw(rng, lv.rCruise[0], lv.rCruise[1]);
      rng = d.rng;
      if (attack) {
        const al = Math.min(len, 150);
        list.push({ until: t + al, v: lv.rAttackV + strength[i]!, lane: 1 });
        t += al;
      } else {
        list.push({ until: t + len, v: d.v + strength[i]!, lane: 0 });
        t += len;
      }
    }
    segs.push(list);
  }

  const pos = new Int32Array(n * T1);
  const lat = new Int16Array(n * T1);
  const v = new Int16Array(n * T1);
  const finish = new Array<number>(n).fill(0);
  const cur = { p: [] as number[], l: [] as number[], v: [] as number[], seg: [] as number[], kick: [] as number[], held: [] as number[], over: [] as number[] };
  for (let i = 0; i < n; i++) {
    cur.p.push((i + 1) * SS_START_GAP);
    cur.l.push(0);
    cur.v.push(SS_START_V);
    cur.seg.push(0);
    cur.kick.push(0);
    cur.held.push(0);
    cur.over.push(-1);
    pos[i * T1] = cur.p[i]!;
    v[i * T1] = SS_START_V;
  }
  for (let t = 1; t <= SS_RUN_TICKS; t++) {
    // Leaders first, so a follower is held behind where its leader is now.
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => cur.p[b]! - cur.p[a]! || a - b);
    const before = cur.p.slice();
    for (const i of order) {
      while (cur.seg[i]! < segs[i]!.length - 1 && t > segs[i]![cur.seg[i]!]!.until) cur.seg[i] = cur.seg[i]! + 1;
      const s = segs[i]![cur.seg[i]!]!;
      let want = s.v;
      let laneWant = s.lane;
      if (finish[i]) {
        // Over the line: a cool-down roll on the inside.
        want = 40;
        laneWant = 0;
      } else if (cur.kick[i] || cur.p[i]! >= kickAt[i]!) {
        if (!cur.kick[i]) {
          // The kick: out to the outside lane if someone is close ahead on the inside.
          cur.kick[i] = 1 + (order.some((j) => j !== i && cur.l[j]! < 128 && cur.p[j]! > cur.p[i]! && cur.p[j]! - cur.p[i]! < 4 * SS_M) ? 1 : 0);
        }
        want = kickV[i]! + strength[i]!;
        laneWant = cur.kick[i] === 2 ? 1 : cur.l[i]! >= 128 ? 1 : 0;
      }
      // Stuck on a slower rider's wheel for 0.75 s: swing out and go round them, back in 2 m clear.
      if (cur.over[i]! >= 0) {
        const o = cur.over[i]!;
        if (finish[o] || cur.p[i]! > cur.p[o]! + 2 * SS_M) cur.over[i] = -1;
        else laneWant = cur.l[o]! >= 128 ? 0 : 1;
      }
      let sp = cur.v[i]!;
      if (sp < want) sp += 1;
      else if (sp > want) sp -= 1;
      let la = cur.l[i]!;
      const lt = laneWant * 256;
      if (la < lt) la = Math.min(lt, la + SS_LAT_STEP);
      else if (la > lt) la = Math.max(lt, la - SS_LAT_STEP);
      let np = cur.p[i]! + slipstreamProgress(sp, la, lv.outer);
      // Held behind a rider ahead in the same lane.
      let heldBy = -1;
      for (const j of order) {
        if (j === i || finish[j] || (cur.l[j]! >= 128) !== (la >= 128)) continue;
        if (before[j]! < before[i]!) continue;
        if (np > cur.p[j]! - SS_WHEEL) {
          np = Math.max(cur.p[i]!, cur.p[j]! - SS_WHEEL);
          sp = Math.min(sp, cur.v[j]!);
          heldBy = j;
        }
      }
      if (heldBy >= 0 && want > cur.v[heldBy]! + 1) cur.held[i] = cur.held[i]! + 1;
      else cur.held[i] = 0;
      if (cur.held[i]! > 45 && cur.over[i]! < 0 && !finish[i]) {
        cur.over[i] = heldBy;
        cur.held[i] = 0;
      }
      cur.p[i] = np;
      cur.l[i] = la;
      cur.v[i] = sp;
      if (!finish[i] && np >= SS_DIST) finish[i] = t;
    }
    for (let i = 0; i < n; i++) {
      pos[i * T1 + t] = cur.p[i]!;
      lat[i * T1 + t] = cur.l[i]!;
      v[i * T1 + t] = cur.v[i]!;
    }
  }
  const done = finish.filter((f) => f > 0);
  const first = done.length ? Math.min(...done) : SS_RUN_TICKS;
  const out: SlipstreamRivals = { pos, lat, v, finish, first, par: first, strength, rng };
  if (rivalCache.size > 64) rivalCache.delete(rivalCache.keys().next().value!);
  rivalCache.set(key, out);
  return out;
}

export function rivalAt(r: SlipstreamRivals, i: number, t: number): { pos: number; lat: number; v: number } {
  const k = i * T1 + clampInt(t, 0, SS_RUN_TICKS);
  return { pos: r.pos[k]!, lat: r.lat[k]!, v: r.v[k]! };
}

/* ================================ State ================================ */

/** A moment the renderer shows: 1 pass, 2 slingshot, 3 into a slipstream, 4 passed by a rival, 5 finish, 6 out of energy. */
export interface SlipstreamPop {
  t: number;
  k: number;
  /** The rival it concerns (−1 none). */
  r: number;
}

export interface SlipstreamState {
  rev: number;
  level?: Level;
  lv: SlipstreamLevel;
  seed: number;
  rivals: SlipstreamRivals;
  tick: number;
  rng: number;
  /** You: distance, speed, across (0 inside … 256 outside), energy. */
  pos: number;
  v: number;
  lat: number;
  energy: number;
  /** What you're asking for: sprint (0/1) and the lane (0/1). */
  sprint: number;
  lane: number;
  /** The rival whose slipstream you are in (−1 none), the ticks spent in one, and the last tick in each rival's. */
  draft: number;
  draftTicks: number;
  lastDraft: readonly number[];
  /** Rivals passed at least once (bitmask), slingshot rivals (bitmask) and their count, passes in all. */
  passed: number;
  sling: number;
  slings: number;
  passes: number;
  /** 0 racing, 1 finished, 2 the clock ran out. */
  ended: number;
  endTick: number;
  /** Rivals beaten (bitmask), set at the end. */
  beaten: number;
  acted: number;
  pops: readonly SlipstreamPop[];
}

export function slipstreamInit(seed: number, levelName?: Level | null): SlipstreamState {
  const level = slipstreamLevelOf(levelName);
  const lv = SLIPSTREAM_LEVELS[level];
  const rivals = slipstreamRivals(seed, level);
  return {
    rev: SLIPSTREAM_REV,
    ...(level === "normal" ? {} : { level }),
    lv,
    seed,
    rivals,
    tick: 0,
    rng: rivals.rng,
    pos: 0,
    v: SS_START_V,
    lat: 0,
    energy: lv.eStart,
    sprint: 0,
    lane: 0,
    draft: -1,
    draftTicks: 0,
    lastDraft: new Array<number>(SS_RIVALS).fill(-1000),
    passed: 0,
    sling: 0,
    slings: 0,
    passes: 0,
    ended: 0,
    endTick: 0,
    beaten: 0,
    acted: 0,
    pops: [],
  };
}

function pushPop(pops: readonly SlipstreamPop[], pop: SlipstreamPop): SlipstreamPop[] {
  const out = pops.length >= 8 ? pops.slice(pops.length - 7) : pops.slice();
  out.push(pop);
  return out;
}

/** The rival whose slipstream a rider at `pos` / `lat` is in at tick `t` (the nearest ahead in the lane), or −1. */
export function slipstreamDraftOf(r: SlipstreamRivals, lv: SlipstreamLevel, pos: number, lat: number, t: number): number {
  let best = -1;
  let bestGap = lv.draftGap + 1;
  for (let i = 0; i < SS_RIVALS; i++) {
    const o = rivalAt(r, i, t);
    if (o.lat >= 128 !== lat >= 128 || o.pos >= SS_DIST) continue;
    const gap = o.pos - pos;
    if (gap >= 0 && gap <= lv.draftGap && gap < bestGap) {
      best = i;
      bestGap = gap;
    }
  }
  return best;
}

export function slipstreamStep(state: SlipstreamState, input: ArcadeInputEvent | null): SlipstreamState {
  if (state.ended) return state;
  const tick = state.tick + 1;
  const lv = state.lv;
  const R = state.rivals;
  let sprint = state.sprint;
  let lane = state.lane;
  let acted = state.acted;
  if (input && input.k === SS_INPUT_RIDE) {
    sprint = input.a ? 1 : 0;
    lane = input.b ? 1 : 0;
    acted = 1;
  }
  let pops: readonly SlipstreamPop[] = state.pops;
  const inDraft = state.draft >= 0;
  let energy = state.energy;
  const sprinting = sprint === 1 && energy > 0;
  const want = (sprinting ? lv.sprint : lv.cruise) + (inDraft ? lv.draftBonus : 0);
  let v = state.v;
  if (v < want) v += 1;
  else if (v > want) v -= sprinting ? 1 : 2;
  if (sprinting) {
    energy = Math.max(0, energy - (inDraft ? lv.draftCost : lv.sprintCost));
    if (energy === 0) pops = pushPop(pops, { t: tick, k: 6, r: -1 });
  } else if (inDraft) energy = Math.min(SS_E_MAX, energy + lv.regen);

  let lat = state.lat;
  const lt = lane * 256;
  if (lat < lt) lat = Math.min(lt, lat + SS_LAT_STEP);
  else if (lat > lt) lat = Math.max(lt, lat - SS_LAT_STEP);

  const old = state.pos;
  let pos = old + slipstreamProgress(v, lat, lv.outer);
  // Held on the wheel of a rival ahead in your lane.
  for (let i = 0; i < SS_RIVALS; i++) {
    const was = rivalAt(R, i, tick - 1);
    const o = rivalAt(R, i, tick);
    if (o.lat >= 128 !== lat >= 128 || was.pos < old || was.pos >= SS_DIST) continue;
    if (pos > o.pos - SS_WHEEL) {
      pos = Math.max(old, o.pos - SS_WHEEL);
      v = Math.min(v, o.v);
    }
  }

  const draft = slipstreamDraftOf(R, lv, pos, lat, tick);
  const lastDraft = state.lastDraft.slice();
  let draftTicks = state.draftTicks;
  if (draft >= 0) {
    draftTicks += 1;
    lastDraft[draft] = tick;
    if (state.draft !== draft) pops = pushPop(pops, { t: tick, k: 3, r: draft });
  }

  // Passes (and being passed).
  let passed = state.passed;
  let sling = state.sling;
  let slings = state.slings;
  let passes = state.passes;
  for (let i = 0; i < SS_RIVALS; i++) {
    const was = rivalAt(R, i, tick - 1).pos;
    const now = rivalAt(R, i, tick).pos;
    if (old <= was && pos > now) {
      passes += 1;
      passed |= 1 << i;
      // A slingshot: past them within 2 s of riding in their slipstream (once a rival).
      if (tick - state.lastDraft[i]! <= SS_SLING_TICKS && !(sling & (1 << i))) {
        sling |= 1 << i;
        slings += 1;
        pops = pushPop(pops, { t: tick, k: 2, r: i });
      } else pops = pushPop(pops, { t: tick, k: 1, r: i });
    } else if (old > was && pos <= now && now < SS_DIST) {
      pops = pushPop(pops, { t: tick, k: 4, r: i });
    }
  }

  let ended = 0;
  let endTick = 0;
  let beaten = 0;
  if (pos >= SS_DIST) {
    ended = 1;
    endTick = tick;
    for (let i = 0; i < SS_RIVALS; i++) if (R.finish[i] === 0 || R.finish[i]! > tick) beaten |= 1 << i;
    pops = pushPop(pops, { t: tick, k: 5, r: -1 });
  } else if (tick >= SS_RUN_TICKS) {
    ended = 2;
    endTick = tick;
    for (let i = 0; i < SS_RIVALS; i++) if (R.finish[i] === 0 && rivalAt(R, i, tick).pos < pos) beaten |= 1 << i;
  }
  return { ...state, tick, sprint, lane, pos, v, lat, energy, draft, draftTicks, lastDraft, passed, sling, slings, passes, ended, endTick, beaten, acted, pops };
}

/** Your place now: 1 + the rivals ahead (a finished rival is ahead of an unfinished you). */
export function slipstreamPlace(state: SlipstreamState): number {
  if (state.ended) return 1 + SS_RIVALS - popcount(state.beaten);
  let ahead = 0;
  for (let i = 0; i < SS_RIVALS; i++) if (rivalAt(state.rivals, i, state.tick).pos > state.pos) ahead += 1;
  return 1 + ahead;
}

export function popcount(m: number): number {
  let c = 0;
  for (let x = m; x; x &= x - 1) c += 1;
  return c;
}

/* ================================ Scoring ================================ */

export const SS_CORE_MAX = 100;
export const SS_CORE_EACH = 20;
export const SS_DRAFT_MAX = 40;
/** The slipstream part is full at 20 s in one. */
export const SS_DRAFT_FULL = 20 * 60;
export const SS_SLING_MAX = 30;
export const SS_SLING_EACH = 6;
export const SS_SPEED_MAX = 30;
/** The speed part is none this many ticks after par (8 s). */
export const SS_SPEED_ZERO_AFTER = 8 * 60;

export const SLIPSTREAM_STD_SPEC: StdSpec = {
  field: "slipstreamRev",
  rev: SLIPSTREAM_REV,
  parts: [
    { key: "core", label: "Rivals beaten", max: SS_CORE_MAX, of: SS_RIVALS, item: "rival", how: `${SS_CORE_EACH} for each of the ${SS_RIVALS} rivals you finish ahead of` },
    { key: "draft", label: "Slipstream", max: SS_DRAFT_MAX, of: SS_DRAFT_FULL / 60, item: "second", how: "every second riding in a rival's slipstream counts the same, all 40 for 20 seconds" },
    { key: "sling", label: "Slingshots", max: SS_SLING_MAX, of: SS_RIVALS, item: "slingshot", how: `${SS_SLING_EACH} for each rival you pass straight out of their slipstream` },
    { key: "speed", label: "Speed", max: SS_SPEED_MAX, of: 1, item: "race", how: "a finished race: full at the fastest rival's time, none 8 seconds after it" },
  ],
};

/** Tenths of a second as "41.3 s" (integer maths). */
export function slipstreamSeconds(ticks: number): string {
  const tenths = Math.trunc(ticks / 6);
  return `${Math.trunc(tenths / 10)}.${tenths % 10} s`;
}

export function slipstreamStdParts(state: SlipstreamState): StdPart[] | null {
  if (!state || state.rev !== SLIPSTREAM_REV) return null;
  const finished = state.ended === 1;
  const beaten = popcount(state.beaten);
  const speed = finished ? stdSpeedInt(SS_SPEED_MAX, state.endTick, state.rivals.par, state.rivals.par + SS_SPEED_ZERO_AFTER) : 0;
  return [
    stdPart(SLIPSTREAM_STD_SPEC, "core", stdEach(beaten, SS_CORE_EACH, SS_CORE_MAX), `${beaten} of ${SS_RIVALS}`),
    stdPart(SLIPSTREAM_STD_SPEC, "draft", stdLine(SS_DRAFT_MAX, Math.min(state.draftTicks, SS_DRAFT_FULL), SS_DRAFT_FULL), slipstreamSeconds(state.draftTicks)),
    stdPart(SLIPSTREAM_STD_SPEC, "sling", stdEach(state.slings, SS_SLING_EACH, SS_SLING_MAX), `${state.slings} of ${SS_RIVALS}`),
    stdPart(SLIPSTREAM_STD_SPEC, "speed", speed, finished ? `${slipstreamSeconds(state.endTick)} (par ${slipstreamSeconds(state.rivals.par)})` : "not finished"),
  ];
}

export function slipstreamScore(state: SlipstreamState): number {
  return stdScore(slipstreamStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function slipstreamPartsSum(state: SlipstreamState): number {
  return stdSum(slipstreamStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const SS_CHECKPOINT_INTERVAL = 300;
export const SS_CHECKPOINT_KEYS = ["tick", "passed", "ended", "checksum"] as const;
export interface SlipstreamCheckpoint {
  tick: number;
  passed: number;
  ended: number;
  checksum: number;
}

export function slipstreamChecksum(state: SlipstreamState): number {
  return hashInts([state.tick, state.pos, state.pos >> 16, state.v, state.lat, state.energy, state.sprint, state.lane, state.draft, state.draftTicks, state.passed, state.sling, state.slings, state.passes, state.ended, state.beaten, state.acted]);
}

export function slipstreamCheckpoint(state: SlipstreamState): SlipstreamCheckpoint {
  return { tick: state.tick, passed: state.passed, ended: state.ended, checksum: slipstreamChecksum(state) };
}

/* ================================ Game ================================ */

export const SS_INPUT_RANGES = [inputRange(SS_INPUT_RIDE, [0, 1], [0, 1])] as const;

const games = new Map<Level, ArcadeGame<SlipstreamState, ArcadeInputEvent | null>>();

/** Slipstream at a level (Normal when absent): what the phone plays and the server replays. */
export function slipstreamGameFor(levelName?: Level | null): ArcadeGame<SlipstreamState, ArcadeInputEvent | null> {
  const level = slipstreamLevelOf(levelName);
  let g = games.get(level);
  if (!g) {
    g = {
      key: "slipstream",
      runTicks: SS_RUN_TICKS,
      init: (seed: number) => slipstreamInit(seed, level),
      step: slipstreamStep,
      isOver: (state) => state.ended !== 0,
      score: slipstreamScore,
      draw: () => {},
      inputRanges: SS_INPUT_RANGES,
    };
    games.set(level, g);
  }
  return g;
}

export const slipstreamGame = slipstreamGameFor("normal");

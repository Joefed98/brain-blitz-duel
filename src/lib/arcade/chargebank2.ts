/**
 * Charge & Bank, bankRev 2 (22 Dec 2026; docs/gameplay/games/chargebank.md, docs/arcade-standard/chargebank.md): the agreed
 * rules, beside bankRev 1's sim (chargebank.ts, untouched, which every bankRev 1 round still replays on).
 *
 * CHARGE is timed: a ring closes on the pad and a press as it meets the mark adds a full pulse of charge, one slightly
 * early or late half of it, any other nothing. Only the first press of a pulse counts, so hammering the pad spends the
 * pulses it hits badly. What you hold earns a multiplier with the time held (×1 to ×6, bankRev 1's curve) and leaks gently.
 *
 * Every warning now runs through three lights and the same short window after the third. Chevrons round the lights show
 * from the first one what it is: pointing in, a real surge; pointing out, a false alarm. A bank after a real surge's
 * third light and before it hits is a clutch bank (+25 %); on the surge's own tick it is too late. A real surge wipes
 * only what is held; a false alarm changes nothing. The run's last warning is always real and hits on the buzzer's tick.
 *
 * Everything is dealt from the seed and the level at init: warnings, which way they point, pulses and the target. The
 * score is one measure: total secured value on a straight line to 200 at the deal's own target, 0 without a deposit.
 *
 * Inputs as before (one a tick): k1 CHARGE, k2 BANK. The tuning figures are in chargebankLevels.ts (CB2_TUNE,
 * CB2_LEVELS). Integer maths only.
 */
import type { Level } from "@/lib/levels/levels";
import { clampInt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import {
  CB_CLUTCH_DEN, CB_CLUTCH_NUM, CB_CMAX, CB_INPUT_BANK, CB_INPUT_CHARGE, CB_INPUT_RANGES, CB_LEVELS, CB_LIGHTS, CB_RUN_TICKS, CB_SEAL_TICKS, CB_SURGE_TICKS, CB_TAP_GAP,
  cbCheckpoint, cbCycleAt, cbLerp, cbLevelOf, cbNum, cbPhase, cbValue, chargebankGameFor, chargebankStdParts, type CbCheckpoint, type CbCycle, type CbState,
} from "./chargebank";
import { BANK_REV_CATCH, CB4_INPUT_RANGES, cb4Checkpoint, cb4Dial, cb4Init, cb4Step, chargebank4Score, chargebank4StdParts, isCb4, type Cb4State } from "./chargebank4";
import { CB2_LEVELS, CB2_TUNE, CB3_LEVELS, type Cb2Level, type CbRange } from "./chargebankLevels";

export { CB2_LEVELS, CB2_TUNE, CB3_LEVELS, type Cb2Level };

/** bankRev 2 (22 Dec 2026): timed pulses, readable true and false warnings, one scoring measure. */
export const BANK_REV_PULSE = 2;
/**
 * bankRev 3 (30 Dec 2026): the timing under the thumb. A steady beat that quickens only at a real surge, a window that is
 * longer after the mark than before it, a stray press that no longer spends a ring, and no lock on Charge after a bank.
 */
export const BANK_REV_BEAT = 3;
/** The stamp new rounds are dealt on: bankRev 4, the beat and the catch (chargebank4.ts, a sim of its own). */
export const BANK_REV_DEALT = BANK_REV_CATCH;
/** A rev 2 or 3 round's levels. */
export const cb2LevelOf = (level: Level, rev: number): Cb2Level => (rev >= BANK_REV_BEAT ? CB3_LEVELS : CB2_LEVELS)[level];

/* ================================ Scoring spec ================================ */

/** About what a Normal deal's target is (the help's figure and the live line's; each run's own is on the vault). */
export const CB2_TARGET_TYPICAL = 23_000;

/** One measure: total secured value, full at the deal's own target. */
export const CHARGEBANK_STD_SPEC_V2: StdSpec = {
  field: "bankRev",
  rev: BANK_REV_PULSE,
  parts: [
    { key: "core", label: "Energy secured", max: 200, of: CB2_TARGET_TYPICAL, item: "point", how: "all of it at the run’s own target, when the bar on the vault is full; nothing without a deposit" },
  ],
};

/** bankRev 3: the same measure. */
export const CHARGEBANK_STD_SPEC_V3: StdSpec = { ...CHARGEBANK_STD_SPEC_V2, rev: BANK_REV_BEAT };

/* ================================ The deal ================================ */

/** A charge pulse: the tick its ring starts to close, and the tick it meets the mark. */
export interface Cb2Pulse {
  from: number;
  hit: number;
}

export interface Cb2Deal {
  cycles: readonly CbCycle[];
  pulses: readonly Cb2Pulse[];
  /** Energy secured for 200 points. */
  target: number;
}

class Draw {
  constructor(public state: number) {}
  below(n: number): number {
    const r = rngBelow(this.state, Math.max(1, n));
    this.state = r.state;
    return r.value;
  }
  range(lo: number, hi: number): number {
    return lo + this.below(hi - lo + 1);
  }
  /** `value` varied by up to `pct` per cent either way. */
  vary(value: number, pct: number): number {
    return pct > 0 ? Math.trunc((value * this.range(100 - pct, 100 + pct)) / 100) : value;
  }
}

/** Shares `total` out by weight in whole ticks (every tick given out, the first gaps taking what flooring leaves). */
function shareOut(total: number, weights: readonly number[]): number[] {
  let sum = 0;
  for (const w of weights) sum += w;
  const out = weights.map((w) => (sum > 0 ? Math.floor((total * w) / sum) : 0));
  let left = total;
  for (const v of out) left -= v;
  for (let i = 0; left > 0; i = (i + 1) % out.length) {
    out[i]! += 1;
    left--;
  }
  return out;
}

/**
 * Which of `n` warnings are real: a count drawn from `real`, in an order that never puts more than CB2_TUNE.alikeMost alike in
 * a row, counting the ones before and after (drawn again until it fits).
 */
function kinds(d: Draw, n: number, real: CbRange, before: readonly boolean[], after: readonly boolean[] = []): boolean[] {
  let best: boolean[] = [];
  for (let tries = 0; tries < 60; tries++) {
    const count = d.range(real[0], real[1]);
    const list = Array.from({ length: n }, (_, i) => i < count);
    for (let i = n - 1; i > 0; i--) {
      const j = d.below(i + 1);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    best = list;
    const all = [...before, ...list, ...after];
    let run = 0;
    let fine = true;
    for (let i = 0; i < all.length; i++) {
      run = i > 0 && all[i] === all[i - 1] ? run + 1 : 1;
      if (run > CB2_TUNE.alikeMost) fine = false;
    }
    if (fine) return list;
  }
  return best;
}

/** One stretch of the run: its warnings laid out between `from` and `to`, the calms sharing out the time left over. */
function layOut(d: Draw, lv: Cb2Level, from: number, to: number, real: readonly boolean[], buzzer: boolean): CbCycle[] {
  const n = real.length;
  const mid = (i: number) => from + Math.trunc(((to - from) * (2 * i + 1)) / (2 * n));
  const pips = real.map((_, i) => Math.max(20, d.vary(cbLerp(lv.pip0, lv.pip1, mid(i)), lv.pipVary)));
  const windows = real.map((_, i) => cbLerp(lv.window0, lv.window1, mid(i)));
  const least = buzzer ? lv.calmLeastLast : lv.calmLeast;
  let used = 0;
  const calms: number[] = [];
  const weights: number[] = [];
  for (let i = 0; i < n; i++) {
    const last = buzzer && i === n - 1;
    used += (CB_LIGHTS - 1) * pips[i]! + windows[i]! + (real[i] && !last ? CB_SURGE_TICKS : 0);
    const linked = i > 0 && d.below(100) < lv.linkPct;
    calms.push(linked ? lv.calmLeastLast : least);
    weights.push(linked ? 0 : d.range(20, 100));
    used += calms[i]!;
  }
  // Outside the last stretch the time after the last warning takes a share too.
  if (!buzzer) weights.push(d.range(0, 60));
  const spare = shareOut(Math.max(0, to - from - used), weights);
  const out: CbCycle[] = [];
  let t = from;
  for (let i = 0; i < n; i++) {
    const l1 = t + calms[i]! + spare[i]!;
    const lights = [l1, l1 + pips[i]!, l1 + 2 * pips[i]!];
    const end = lights[CB_LIGHTS - 1]! + windows[i]!;
    out.push({ start: t, lights, end, surge: real[i]! });
    t = real[i] ? end + CB_SURGE_TICKS : end;
  }
  return out;
}

/** The warnings: the opening, the middle, then the last 15 seconds, ending in a real surge on the buzzer's tick. */
export function cb2Schedule(seed: number, lv: Cb2Level): readonly CbCycle[] {
  const d = new Draw(hashInts([seed | 0, 0x6c62, BANK_REV_PULSE]) | 0);
  const T = CB2_TUNE;
  const open = kinds(d, lv.openWarnings, [T.openReal, T.openReal], []);
  const middle = kinds(d, lv.middleWarnings, lv.middleReal, open);
  const last = [...kinds(d, lv.lastWarnings - 1, lv.lastReal, [...open, ...middle], [true]), true];
  const out = [
    ...layOut(d, lv, 0, T.openEnd, open, false),
    ...layOut(d, lv, T.openEnd, T.middleEnd, middle, false),
    ...layOut(d, lv, T.middleEnd, CB_RUN_TICKS, last, true),
  ];
  // Each calm runs on from the warning before it (a stretch's spare tail joins the next one's first calm).
  let t = 0;
  return out.map((c) => {
    const cycle = { ...c, start: t };
    t = c.surge ? c.end + CB_SURGE_TICKS : c.end;
    return cycle;
  });
}

/**
 * The charge pulses: an even beat between marks (each surge's pause, and on Hard and Expert each third light), its pace
 * following the level's and varied a stretch at a time. No pulse falls in a surge's pause or after the buzzer.
 */
export function cb2Pulses(seed: number, lv: Cb2Level, cycles: readonly CbCycle[]): readonly Cb2Pulse[] {
  const d = new Draw(hashInts([seed | 0, 0x70756c, BANK_REV_PULSE]) | 0);
  const lead = CB2_TUNE.pulseLead;
  const out: Cb2Pulse[] = [];
  let from = 0;
  const stretch = (start: number, stop: number, marks: readonly number[]) => {
    // The first pulse, then an even beat to each mark in turn, then on to the stretch's end.
    let t = start + lead;
    if (t >= stop) return;
    out.push({ from: start, hit: t });
    const beatAt = (at: number) => Math.max(CB2_TUNE.beatLeast, d.vary(cbLerp(lv.pulse0, lv.pulse1, at), lv.pulseVary));
    for (const mark of marks) {
      if (mark - t < CB2_TUNE.beatLeast) continue;
      const beat = beatAt(t);
      // Rounded so that no gap on the way is more than about an eighth shorter than the beat.
      const n = Math.max(1, Math.trunc((mark - t + (beat >> 3)) / beat));
      const a = t;
      for (let k = 1; k <= n; k++) {
        const hit = a + Math.trunc(((mark - a) * k) / n);
        out.push({ from: t, hit });
        t = hit;
      }
    }
    const beat = lv.feel ? Math.max(CB2_TUNE.beatLeast, cbLerp(lv.pulse0, lv.pulse1, start)) : beatAt(t);
    for (let hit = t + beat; hit < stop; hit += beat) {
      out.push({ from: hit - beat, hit });
    }
  };
  let marks: number[] = [];
  for (const c of cycles) {
    if (lv.temptAt !== null) marks.push(c.lights[CB_LIGHTS - 1]! + lv.temptAt);
    if (!c.surge) continue;
    stretch(from, c.end, marks);
    marks = [];
    from = c.end + CB_SURGE_TICKS;
  }
  return out;
}

/** Ticks of the longest hold the deal allows: between one real surge's pause (or the start) and the next real surge. */
export function cb2LongestHold(cycles: readonly CbCycle[]): number {
  let from = 0;
  let best = 0;
  for (const c of cycles) {
    if (!c.surge) continue;
    best = Math.max(best, c.end - from);
    from = c.end + CB_SURGE_TICKS;
  }
  return best;
}

const deals = new Map<string, Cb2Deal>();
/** The deal for a seed and level (worked out once; the same for every player). */
export function cb2Deal(seed: number, level?: Level | null, rev: number = BANK_REV_PULSE): Cb2Deal {
  const name = cbLevelOf(level);
  const key = `${seed | 0}:${name}:${rev}`;
  let deal = deals.get(key);
  if (!deal) {
    const lv = cb2LevelOf(name, rev);
    const cycles = cb2Schedule(seed, lv);
    const pulses = cb2Pulses(seed, lv, cycles);
    deal = { cycles, pulses, target: cb2Target(lv, cycles, pulses) };
    if (deals.size >= 64) deals.clear();
    deals.set(key, deal);
  }
  return deal;
}

/**
 * The deal's target: `targetPct` of what the reference run secures on it. The reference run meets every pulse, holds
 * through every false alarm and banks halfway through each real surge's window; it is no cleverer than that.
 */
export function cb2Target(lv: Cb2Level, cycles: readonly CbCycle[], pulses: readonly Cb2Pulse[]): number {
  let total = 0;
  let from = 0;
  let pi = 0;
  for (const c of cycles) {
    if (!c.surge) continue;
    const third = c.lights[CB_LIGHTS - 1]!;
    const bank = third + ((c.end - third) >> 1);
    let charge = 0;
    let held = 0;
    for (let t = from; t < bank; t++) {
      while (pi < pulses.length && pulses[pi]!.hit < t) pi++;
      if (pi < pulses.length && pulses[pi]!.hit === t) charge = Math.min(CB_CMAX, charge + (lv.feel?.gainOn ?? CB2_TUNE.gainOn));
      if (charge > 0) {
        charge = Math.max(0, charge - lv.leak);
        held = charge > 0 ? held + 1 : 0;
      }
    }
    total += Math.floor((cbValue(charge, held, CB2_TUNE.multTicks) * CB_CLUTCH_NUM) / CB_CLUTCH_DEN);
    from = c.end + CB_SURGE_TICKS;
  }
  return Math.max(1, Math.floor((total * lv.targetPct) / 100));
}

/* ================================ State ================================ */

/** How a press met its pulse. */
export const CB2_PRESS_MISS = 0;
export const CB2_PRESS_NEAR = 1;
export const CB2_PRESS_ON = 2;

/** bankRev 1's state (the renderer, the reveal and the sounds read the shared fields) and the pulses' own. */
export interface Cb2State extends CbState {
  lv2: Cb2Level;
  pulses: readonly Cb2Pulse[];
  /** The pulse a press at the next tick would answer. */
  pi: number;
  /** The last pulse spent by a press (−1 at the start): the first press of a pulse is the only one that counts. */
  spent: number;
  target: number;
  /** Pulses met on the mark, near it, and pressed too far from it. */
  on: number;
  near: number;
  missed: number;
  /** Display only: the last press that spent a pulse. */
  lastPressTick: number;
  lastPress: number;
  lastGain: number;
  /** Display only: how far from the mark the last counted press was (ticks, late is positive), and the rings met in a row. */
  lastOff: number;
  streak: number;
  /** bankRev 3: the ring a stray press came before (−1: none). It is still there to be met, for an early press's charge. */
  scuffed: number;
}

/** bankRev 2 and 3 (bankRev 4 is isCb4). */
export function isCb2(state: CbState): state is Cb2State {
  return state.rev === BANK_REV_PULSE || state.rev === BANK_REV_BEAT;
}

export function cb2Init(seed: number, level?: Level | null, rev: number = BANK_REV_PULSE): Cb2State {
  const name = cbLevelOf(level);
  const { cycles, pulses, target } = cb2Deal(seed, name, rev);
  const lv = { ...CB_LEVELS[name], multTicks: CB2_TUNE.multTicks, bankFull: target };
  let chances = 0;
  for (const c of cycles) if (c.surge) chances++;
  return {
    tick: 0, rev, seed: seed | 0, lv, level: name, cycles, ci: 0,
    charge: 0, held: 0, lastTap: -CB_TAP_GAP, sealUntil: 0,
    banked: 0, deposits: 0, clutches: 0, pressured: 0, biggest: 0, wipes: 0, lostWiped: 0, lostEnd: 0,
    taps: 0, deadTaps: 0, surges: 0, chances, acted: 0, ended: 0,
    lastBankTick: -1000, lastBankValue: 0, lastBankClutch: 0, lastWipeTick: -1000, lastWipeValue: 0,
    lv2: cb2LevelOf(name, rev), pulses, pi: 0, spent: -1, target, on: 0, near: 0, missed: 0, lastPressTick: -1000, lastPress: 0, lastGain: 0,
    // (bankRev 3's own; an older round has none of them.)
    ...(rev >= BANK_REV_BEAT ? { lastOff: 0, streak: 0, scuffed: -1 } : ({} as { lastOff: number; streak: number; scuffed: number })),
  };
}

/** The pulse a press at tick `t` answers: the nearest one (the earlier when it falls exactly between two). */
export function cb2PulseAt(pulses: readonly Cb2Pulse[], pi: number, t: number): number {
  let i = clampInt(pi, 0, Math.max(0, pulses.length - 1));
  while (i + 1 < pulses.length && pulses[i + 1]!.hit - t < t - pulses[i]!.hit) i++;
  return i;
}

/* ================================ Step ================================ */

/** The points a run is holding unbanked: what banking now would add to its score (the room's TV shows it; display only). */
export function cb2AtRisk(state: CbState): number {
  if (isCb4(state)) return state.ended ? 0 : chargebank4Score({ ...state, deposits: state.deposits + 1, banked: state.banked + cb4Dial(state) } as Cb4State) - chargebank4Score(state);
  if (!isCb2(state) || state.ended) return 0;
  const safe = chargebank2Score(state);
  return chargebank2Score({ ...state, acted: 1, deposits: state.deposits + 1, banked: state.banked + cbValue(state.charge, state.held, state.lv.multTicks) }) - safe;
}

/** The step, exported for the checks and the bots (pure: returns a new state, never changes its input). */
export function cb2Step(was: Cb2State, ev: ArcadeInputEvent | null): Cb2State {
  if (was.ended) return was;
  const t = was.tick + 1;
  const s: Cb2State = { ...was, tick: t, ci: cbCycleAt(was.cycles, was.ci, t), pi: cb2PulseAt(was.pulses, was.pi, t) };
  const phase = cbPhase(s.cycles, s.ci, t);
  if (ev && (ev.k === CB_INPUT_CHARGE || ev.k === CB_INPUT_BANK)) {
    s.acted = 1;
    if (ev.k === CB_INPUT_CHARGE) {
      // Dead while a surge hits and while the pad is locked; the pulse is spent by the first live press near it.
      const feel = s.lv2.feel;
      const from = s.pulses.length ? t - s.pulses[s.pi]!.hit : 0;
      if (phase.surge || t < s.sealUntil || s.pi === s.spent || s.pulses.length === 0) s.deadTaps += 1;
      else if (feel && (from < -feel.nearEarly || from > feel.nearLate)) {
        // bankRev 3: a press nowhere near the mark earns nothing but leaves the ring to be met, for less (or hammering would pay).
        s.deadTaps += 1;
        if (from < 0) s.scuffed = s.pi;
        s.lastPressTick = t;
        s.lastPress = CB2_PRESS_MISS;
        s.lastGain = 0;
        s.lastOff = from;
        s.streak = 0;
      } else if (feel) {
        s.spent = s.pi;
        s.lastTap = t;
        s.lastPressTick = t;
        s.lastOff = from;
        s.taps += 1;
        const on = from >= -feel.onEarly && from <= feel.onLate;
        s.lastPress = on ? CB2_PRESS_ON : CB2_PRESS_NEAR;
        s.streak = on ? s.streak + 1 : 0;
        if (on) s.on += 1;
        else s.near += 1;
        if (s.charge === 0) s.held = 0;
        const charge = Math.min(CB_CMAX, s.charge + (s.scuffed === s.pi ? feel.gainEarly : on ? feel.gainOn : from < 0 ? feel.gainEarly : feel.gainLate));
        s.lastGain = charge - s.charge;
        s.charge = charge;
      } else {
        const off = Math.abs(t - s.pulses[s.pi]!.hit);
        s.spent = s.pi;
        s.lastTap = t;
        s.lastPressTick = t;
        s.taps += 1;
        s.lastPress = off <= s.lv2.onTicks ? CB2_PRESS_ON : off <= s.lv2.nearTicks ? CB2_PRESS_NEAR : CB2_PRESS_MISS;
        const gain = s.lastPress === CB2_PRESS_ON ? CB2_TUNE.gainOn : s.lastPress === CB2_PRESS_NEAR ? CB2_TUNE.gainNear : 0;
        if (s.lastPress === CB2_PRESS_ON) s.on += 1;
        else if (s.lastPress === CB2_PRESS_NEAR) s.near += 1;
        else s.missed += 1;
        if (gain > 0 && s.charge === 0) s.held = 0;
        const charge = Math.min(CB_CMAX, s.charge + gain);
        s.lastGain = charge - s.charge;
        s.charge = charge;
      }
    } else if (s.charge > 0 && !phase.surge) {
      let value = cbValue(s.charge, s.held, CB2_TUNE.multTicks);
      if (phase.clutch) {
        value = Math.floor((value * CB_CLUTCH_NUM) / CB_CLUTCH_DEN);
        s.clutches += 1;
      }
      s.banked += value;
      s.deposits += 1;
      if (phase.lit > 0) s.pressured += 1;
      if (value > s.biggest) s.biggest = value;
      s.lastBankTick = t;
      s.lastBankValue = value;
      s.lastBankClutch = phase.clutch ? 1 : 0;
      s.charge = 0;
      s.held = 0;
      // bankRev 3: the beat runs straight on through a bank, except under a real surge: Charge stays shut till it has passed.
      s.sealUntil = !s.lv2.feel ? t + CB_SEAL_TICKS : phase.clutch && phase.cycle ? phase.cycle.end : 0;
    }
  }
  if (s.charge > 0) {
    s.charge = Math.max(0, s.charge - s.lv2.leak);
    s.held = s.charge > 0 ? s.held + 1 : 0;
  }
  const c = s.cycles[s.ci];
  const over = t >= CB_RUN_TICKS;
  if (c && c.surge && t === c.end) {
    s.surges += 1;
    if (s.charge > 0 && !over) {
      const value = cbValue(s.charge, s.held, CB2_TUNE.multTicks);
      s.wipes += 1;
      s.lostWiped += value;
      s.lastWipeTick = t;
      s.lastWipeValue = value;
      s.charge = 0;
      s.held = 0;
    }
  }
  if (over) {
    // The buzzer's surge takes whatever is still held: it is lost at the buzzer.
    if (s.charge > 0) {
      s.lostEnd = cbValue(s.charge, s.held, CB2_TUNE.multTicks);
      s.charge = 0;
      s.held = 0;
    }
    s.ended = 1;
  }
  return s;
}

/**
 * What a tick's presses come to: one event a tick, a bank with something to bank before a charge pressed with it (the
 * charge is dropped). The stage asks this; the sim and the log only ever see the one event.
 */
export function cb2Press(bank: boolean, charge: boolean, held: number): typeof CB_INPUT_BANK | typeof CB_INPUT_CHARGE | null {
  if (bank && (held > 0 || !charge)) return CB_INPUT_BANK;
  return charge ? CB_INPUT_CHARGE : null;
}

/* ================================ Scoring ================================ */

export function chargebank2StdParts(state: Pick<Cb2State, "banked" | "target">): StdPart[] {
  return [stdPart(CHARGEBANK_STD_SPEC_V2, "core", stdLine(200, state.banked, state.target), `${cbNum(state.banked)} of ${cbNum(state.target)} secured`)];
}

/** No points without a deposit; any deposit scores at least 1. */
export function chargebank2Score(state: CbState): number {
  const s = state as Cb2State;
  return stdScore(chargebank2StdParts(s), s.deposits > 0);
}

/* ================================ Checkpoints and the game ================================ */

export function cb2Checkpoint(state: CbState): CbCheckpoint {
  const s = state as Cb2State;
  const base = cbCheckpoint(s);
  return { ...base, checksum: hashInts([base.checksum, s.pi, s.spent, s.target, s.on, s.near, s.missed, s.lastPress]) };
}

const games = new Map<string, ArcadeGame<CbState, ArcadeInputEvent | null>>();
function game4(level: Level | null | undefined): ArcadeGame<CbState, ArcadeInputEvent | null> {
  const name = cbLevelOf(level);
  const key = `${name}:${BANK_REV_CATCH}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "chargebank", runTicks: CB_RUN_TICKS, init: (seed) => cb4Init(seed, name), step: (s, ev) => cb4Step(s as Cb4State, ev), isOver: (state) => state.ended !== 0, score: chargebank4Score,
      draw: () => {}, inputRanges: CB4_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}
function game2(level: Level | null | undefined, rev: number): ArcadeGame<CbState, ArcadeInputEvent | null> {
  const name = cbLevelOf(level);
  const key = `${name}:${rev}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "chargebank", runTicks: CB_RUN_TICKS, init: (seed) => cb2Init(seed, name, rev), step: (s, ev) => cb2Step(s as Cb2State, ev), isOver: (state) => state.ended !== 0, score: chargebank2Score,
      draw: () => {}, inputRanges: CB_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

export function bankRevOf(value: unknown): number {
  return value === BANK_REV_PULSE || value === BANK_REV_BEAT || value === BANK_REV_CATCH ? value : 1;
}

/** The game on a stored round's own stamp (bankRev 1's is chargebank.ts's, as it was). */
export function chargebankGameOf(level: Level | null | undefined, rev: number): ArcadeGame<CbState, ArcadeInputEvent | null> {
  if (rev === BANK_REV_CATCH) return game4(level);
  return rev >= BANK_REV_PULSE ? game2(level, bankRevOf(rev)) : chargebankGameFor(level);
}

/** The parts and the checkpoint on a state's own stamp. */
export const chargebankPartsOf = (state: CbState): StdPart[] => (isCb4(state) ? chargebank4StdParts(state) : isCb2(state) ? chargebank2StdParts(state) : chargebankStdParts(state));
export const chargebankCheckpointOf = (state: CbState): CbCheckpoint => (isCb4(state) ? cb4Checkpoint(state) : isCb2(state) ? cb2Checkpoint(state) : cbCheckpoint(state));

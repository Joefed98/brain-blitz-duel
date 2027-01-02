/**
 * Charge & Bank, bankRev 4 (1 Jan 2027; docs/arcade-standard/chargebank.md): the beat and the catch, beside the older
 * rules (chargebank.ts and chargebank2.ts, untouched, which every older round still replays on).
 *
 * CHARGE is one tap on each beat. The first tap starts the beat; it quickens as the multiplier climbs, leans a little
 * towards the last tap and learns how early or late this thumb runs. Two good beats make a multiplier step. A missed beat
 * costs one step and nothing off the dial. Two missed at ×1 and the beat rests until the next tap.
 *
 * Three lights, as before, with arrows that say from the first whether the surge is real. After a real third light the beat
 * holds its breath while two bolts run round the dial to the gate at its foot. BANK secures everything on the dial (a
 * twentieth more while the bolts run) and goes back to ×1. CHARGE as the bolts meet is the CATCH: one press, and it doubles
 * the dial and keeps the multiplier; a miss, or no press at all, and the surge takes the lot.
 *
 * Everything that happens to a player is dealt from the seed and the level: how many warnings, when, which are real and how
 * long the bolts run. The score is one measure: the energy secured on a straight line to 200 at the deal's own target.
 *
 * Time. The sim steps 60 ticks a second as every arcade game does, but a thumb is finer than a tick, so a press carries
 * how long before its tick's end the finger landed (`a`, in units of 1/16 tick, about a millisecond) and every beat, window
 * and deadline is kept in those units. A press may reach the sim up to CB4_SLACK late and is still judged at its own time:
 * nothing it could have answered is settled before then. Integer maths only.
 *
 * Inputs (one a tick): k1 CHARGE, k2 BANK, each with `a`.
 */
import type { Level } from "@/lib/levels/levels";
import { clampInt, inputRange, rngBelow, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { CB_INPUT_BANK, CB_INPUT_CHARGE, CB_LEVELS, CB_LIGHTS, CB_RUN_TICKS, CB_TAP_GAP, cbCheckpoint, cbLevelOf, cbNum, type CbCheckpoint, type CbCycle, type CbState } from "./chargebank";
import { CB4_LEVELS, CB4_TUNE, type Cb4Level, type Cb4Tune, type CbRange } from "./chargebankLevels";

export { CB4_LEVELS, CB4_TUNE, type Cb4Level, type Cb4Tune };

/** bankRev 4 (1 Jan 2027): a beat that follows your thumb, and the catch. */
export const BANK_REV_CATCH = 4;

/** Time units in a tick, and in the run. */
export const CB4_UNIT = 16;
export const CB4_RUN_U = CB_RUN_TICKS * CB4_UNIT;
/** How long after a tick's end a press that landed inside it may still reach the sim and be judged at its own time. */
export const CB4_SLACK = 2 * CB4_UNIT;
/** The furthest before its tick's end a press can have landed. */
export const CB4_BACK_MOST = CB4_UNIT + CB4_SLACK - 1;
export const CB4_INPUT_RANGES = [inputRange(CB_INPUT_CHARGE, [0, CB4_BACK_MOST]), inputRange(CB_INPUT_BANK, [0, CB4_BACK_MOST])] as const;

/** Milliseconds to units, and back (the tuning is written in ms). */
export const cb4U = (ms: number): number => Math.trunc((ms * CB4_UNIT * 60) / 1000);
export const cb4Ms = (u: number): number => Math.round((u * 1000) / (CB4_UNIT * 60));

/* ================================ Scoring spec ================================ */

/** About what a Normal deal's target is (the help's figure; each run's own is on the vault). */
export const CB4_TARGET_TYPICAL = 22_000;

/** One measure, as before: total secured, full at the deal's own target. */
export const CHARGEBANK_STD_SPEC_V4: StdSpec = {
  field: "bankRev",
  rev: BANK_REV_CATCH,
  parts: [
    { key: "core", label: "Energy secured", max: 200, of: CB4_TARGET_TYPICAL, item: "point", how: "all of it at the run’s own target, when the bar on the vault is full; nothing without a deposit" },
  ],
};

/* ================================ The deal ================================ */

/** The warnings: each one's three lights, and the tick its bolts meet (a false alarm's third light is its end). */
export function cb4Schedule(seed: number, lv: Cb4Level): readonly CbCycle[] {
  let rng = hashInts([seed | 0, 0x6c62, BANK_REV_CATCH]) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, Math.max(1, n));
    rng = r.state;
    return r.value;
  };
  const range = ([lo, hi]: CbRange): number => lo + below(hi - lo + 1);
  const last = range(CB4_TUNE.lastMeet);
  for (let tries = 0; ; tries++) {
    const n = range(lv.warnings);
    const reals = range(lv.real) - 1;
    const kinds = Array.from({ length: n - 1 }, (_, i) => i < reals);
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = below(i + 1);
      [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
    }
    kinds.push(true);
    let used = 0;
    let weights = 0;
    const parts = kinds.map((real, i) => {
      const w = below(1000);
      // Uneven on purpose (a short calm is as likely as a long one), and the opening one kept shorter.
      const weight = (w + Math.trunc((w * w) / 1000)) >> (i ? 1 : 2);
      const p = { real, gap: range(lv.gap), run: real ? range(lv.run) : 0, calm: i ? lv.calm[0] : lv.first[0], weight };
      used += p.calm + 2 * p.gap + p.run;
      weights += weight;
      return p;
    });
    const spare = Math.max(0, last - used);
    const calms = parts.map((p) => p.calm + (weights > 0 ? Math.trunc((spare * p.weight) / weights) : 0));
    const alike = kinds.some((k, i) => i > 1 && k === kinds[i - 1] && k === kinds[i - 2]);
    // Never three alike in a row, no calm that drags, and the first warning in its own range.
    if (tries < 400 && (last < used || alike || calms[0]! > lv.first[1] || calms.some((c, i) => i > 0 && c > lv.calm[1]))) continue;
    // Whole ticks left over by the shares go before the last warning, so its bolts meet on the dealt tick.
    let total = 0;
    parts.forEach((p, i) => (total += calms[i]! + 2 * p.gap + p.run));
    calms[calms.length - 1]! += Math.max(0, last - total);
    let t = 0;
    return parts.map((p, i) => {
      const l1 = t + calms[i]!;
      const cycle: CbCycle = { start: t, lights: [l1, l1 + p.gap, l1 + 2 * p.gap], end: l1 + 2 * p.gap + p.run, surge: p.real };
      t = cycle.end;
      return cycle;
    });
  }
}

export interface Cb4Deal {
  cycles: readonly CbCycle[];
  /** What the best line of choices secures with every beat met, and the energy for 200 points. */
  best: number;
  target: number;
}

const deals = new Map<string, Cb4Deal>();
/** The deal for a seed and level (worked out once; the same for every player). */
export function cb4Deal(seed: number, level?: Level | null): Cb4Deal {
  const name = cbLevelOf(level);
  const key = `${seed | 0}:${name}`;
  let deal = deals.get(key);
  if (!deal) {
    const lv = CB4_LEVELS[name];
    const cycles = cb4Schedule(seed, lv);
    const best = cb4Best(seed, name).total;
    deal = { cycles, best, target: cb4TargetOf(best, lv) };
    if (deals.size >= 64) deals.clear();
    deals.set(key, deal);
  }
  return deal;
}

/** The target: the level's share of the best line, to a round hundred. */
export const cb4TargetOf = (best: number, lv: Cb4Level): number => Math.max(100, Math.trunc((best * lv.targetPct) / 10_000) * 100);

/* ================================ State ================================ */

/** What the last press (or a beat gone by) came to, for the picture, the sound and the thumb. */
export const CB4_NONE = 0;
export const CB4_PERFECT = 1;
export const CB4_GOOD = 2;
/** A press too early for its beat (a step down), a beat gone by untapped (a step down), and the tap just after that beat. */
export const CB4_EARLY = 3;
export const CB4_GONE = 4;
export const CB4_LATE = 5;
export const CB4_BANKED = 6;
export const CB4_CAUGHT = 7;
/** The surge took the dial: a press too soon, one too late, or none at all. */
export const CB4_WIPE_EARLY = 8;
export const CB4_WIPE_LATE = 9;
export const CB4_WIPE_NONE = 10;
/** A press that did nothing and cost nothing. */
export const CB4_IDLE = 11;

/**
 * The older state (the reveal, the TV and the checks read the shared fields) and the beat's own. The dial is `charge`, ten to
 * a point with `held` 0, so cbValue reads it as it does an older round's. Times ending in U are units from GO.
 */
export interface Cb4State extends CbState {
  target: number;
  best: number;
  lv4: Cb4Level;
  tune: Cb4Tune;
  /** Settled up to here: nothing before it can change. */
  atU: number;
  /** The beat to come (−1 while the beat rests), and how long this beat is. */
  beatU: number;
  periodU: number;
  /** The beat before it (−1: none), whether it was met, and whether a tap has answered it at all. */
  prevU: number;
  prevHit: boolean;
  prevTapped: boolean;
  /** Good beats towards the multiplier (CB4_TUNE.notches to a step), and the last beat went by untapped. */
  notch: number;
  gone: boolean;
  /** Nothing answers until here. */
  stunU: number;
  /** How late this thumb runs (negative: early), learned from the taps it has made. */
  leanU: number;
  off: readonly number[];
  /** When the dial was last paid, or the last bank: a rested beat's first tap pays only for the time since. */
  paidU: number;
  /** The last event: what, when, how far off (units), what it paid, the dial before it; `says` counts them. */
  say: number;
  sayU: number;
  sayErr: number;
  sayGain: number;
  says: number;
  streak: number;
  perfects: number;
  goods: number;
  misses: number;
  tries: number;
  catches: number;
  topMult: number;
  /**
   * When each thing the picture shows last happened (units; −CB4_RUN_U before it has): a beat met and whether perfectly, one
   * missed, a multiplier step up or down, and the catch, with the dial before it. Nothing in the rules reads them.
   */
  hitU: number;
  hitPerfect: boolean;
  missU: number;
  upU: number;
  downU: number;
  caughtU: number;
  caughtWas: number;
}

export function isCb4(state: CbState): state is Cb4State {
  return state.rev >= BANK_REV_CATCH;
}

/** What is on the dial. */
export const cb4Dial = (s: Pick<CbState, "charge">): number => Math.trunc(s.charge / 10);
/** The multiplier a notch gives, 1 to CB4_TUNE.top. */
export const cb4MultOf = (notch: number, tune: Cb4Tune = CB4_TUNE): number => 1 + Math.trunc(notch / tune.notches);
const topNotch = (tune: Cb4Tune): number => tune.notches * (tune.top - 1);

function begin(seed: number, name: Level, cycles: readonly CbCycle[], lv: Cb4Level, tune: Cb4Tune, best: number, target: number): Cb4State {
  let chances = 0;
  for (const c of cycles) if (c.surge) chances++;
  return {
    tick: 0, rev: BANK_REV_CATCH, seed: seed | 0, lv: { ...CB_LEVELS[name], bankFull: target }, level: name, cycles, ci: 0,
    charge: 0, held: 0, lastTap: -CB_TAP_GAP, sealUntil: 0,
    banked: 0, deposits: 0, clutches: 0, pressured: 0, biggest: 0, wipes: 0, lostWiped: 0, lostEnd: 0,
    taps: 0, deadTaps: 0, surges: 0, chances, acted: 0, ended: 0,
    lastBankTick: -1000, lastBankValue: 0, lastBankClutch: 0, lastWipeTick: -1000, lastWipeValue: 0,
    target, best, lv4: lv, tune,
    atU: 0, beatU: -1, periodU: cb4U(lv.beat[0]), prevU: -1, prevHit: false, prevTapped: false, notch: 0, gone: false, stunU: 0,
    leanU: 0, off: [], paidU: -cb4U(lv.beat[0]), say: CB4_NONE, sayU: -CB4_RUN_U, sayErr: 0, sayGain: 0, says: 0,
    streak: 0, perfects: 0, goods: 0, misses: 0, tries: 0, catches: 0, topMult: 1,
    hitU: -CB4_RUN_U, hitPerfect: false, missU: -CB4_RUN_U, upU: -CB4_RUN_U, downU: -CB4_RUN_U, caughtU: -CB4_RUN_U, caughtWas: 0,
  };
}

export function cb4Init(seed: number, level?: Level | null): Cb4State {
  const name = cbLevelOf(level);
  const { cycles, best, target } = cb4Deal(seed, name);
  return begin(seed, name, cycles, CB4_LEVELS[name], CB4_TUNE, best, target);
}

/** A run on other figures (the tuning bots only: nothing in the app calls it). */
export function cb4InitWith(seed: number, level: Level, lv: Cb4Level, tune: Cb4Tune, best = 1, target = 1): Cb4State {
  return begin(seed, level, cb4Schedule(seed, lv), lv, tune, best, target);
}

/* ================================ The rules (each works on a state of its own) ================================ */

/** How long a beat lasts at a notch: the level's slow beat at ×1 to its fast one at the top. */
export function cb4PeriodAt(s: Cb4State, notch: number): number {
  const slow = cb4U(s.lv4.beat[0]);
  const fast = cb4U(s.lv4.beat[1]);
  return slow + Math.trunc(((fast - slow) * notch) / topNotch(s.tune));
}

/** How far either side of the beat to come a tap still counts. */
export function cb4Window(s: Cb4State): number {
  const [slack, tight] = s.lv4.share;
  const permille = slack + Math.trunc(((tight - slack) * s.notch) / topNotch(s.tune));
  return Math.trunc((s.periodU * permille) / 1000);
}
export const cb4DeadU = (s: Cb4State): number => cb4U(s.lv4.perfect);
export const cb4CatchU = (s: Cb4State): number => cb4U(s.lv4.catchMs);

const launchU = (c: CbCycle): number => c.lights[CB_LIGHTS - 1]! * CB4_UNIT;
const meetU = (c: CbCycle): number => c.end * CB4_UNIT;

/** The real surge whose bolts are running at time `u`, or null. */
export function cb4Running(s: Cb4State, u: number): CbCycle | null {
  const c = s.cycles[s.ci];
  return c && c.surge && u >= launchU(c) ? c : null;
}
/** From when a press is the catch: the last stretch of the bolts' run, so a stray tap as the beat stops costs nothing. */
export function cb4LiveFrom(s: Cb4State, c: CbCycle): number {
  return Math.max(launchU(c) + cb4U(s.tune.grace), meetU(c) - cb4U(s.tune.reach) + s.leanU);
}
/** No beat falls while the bolts run: the last one comes this soon after the third light, or not at all. */
function allowed(s: Cb4State, at: number): boolean {
  const c = s.cycles[s.ci];
  return !(c && c.surge && at > launchU(c) + cb4U(s.tune.lastBeat));
}

function tell(s: Cb4State, say: number, u: number, err: number, gain: number): void {
  s.say = say;
  s.sayU = u;
  s.sayErr = err;
  s.sayGain = gain;
  s.says += 1;
}

function nextBeat(s: Cb4State, from: number, err: number): void {
  const d = cb4PeriodAt(s, s.notch) - s.periodU;
  // The pace glides to the multiplier's: a beat is never much shorter or longer than the one before it.
  s.periodU += clampInt(d, -cb4U(s.tune.glide), cb4U(s.tune.ease));
  const at = from + s.periodU + Math.trunc((err * s.tune.followPct) / 100);
  s.beatU = allowed(s, at) ? at : -1;
}

/** The beat stops and waits for a tap to start it again. */
function rest(s: Cb4State): void {
  s.beatU = -1;
  s.prevU = -1;
  s.prevHit = false;
  s.prevTapped = false;
  s.gone = false;
  s.periodU = cb4PeriodAt(s, s.notch);
}

/** A beat met: it charges, and climbs a notch. `share` of `of` is paid (all of it, but for a rested beat's first tap). */
function good(s: Cb4State, u: number, err: number, perfect: boolean, share = 1, of = 1): void {
  const mult = cb4MultOf(s.notch, s.tune);
  const worth = Math.trunc(((perfect ? s.tune.gainPerfect : s.tune.gainGood) * mult * share) / of);
  const dial = cb4Dial(s);
  const gain = clampInt(worth, 0, Math.max(0, s.tune.full - dial));
  s.charge = (dial + gain) * 10;
  // (A tap that restarts the beat sooner than a beat after the last one climbs nothing: tapping and banking in turn is no ladder.)
  if (share >= of) s.notch = Math.min(topNotch(s.tune), s.notch + 1);
  const now = cb4MultOf(s.notch, s.tune);
  if (now > mult) s.upU = u;
  s.topMult = Math.max(s.topMult, now);
  s.hitU = u;
  s.hitPerfect = perfect;
  s.streak += 1;
  s.taps += 1;
  if (perfect) s.perfects += 1;
  else s.goods += 1;
  s.paidU = u;
  tell(s, perfect ? CB4_PERFECT : CB4_GOOD, u, err, gain);
}

/** A beat missed: one step of the multiplier, nothing off the dial. */
function miss(s: Cb4State, u: number, say: number, err: number): void {
  if (cb4MultOf(s.notch, s.tune) > 1) s.downU = u;
  s.missU = u;
  s.notch = Math.max(0, s.notch - s.tune.notches);
  s.streak = 0;
  s.misses += 1;
  tell(s, say, u, err, 0);
}

/** The middle of the last taps' offsets; the window moves part of the way to it after each tap. */
function learn(s: Cb4State, off: number): void {
  const most = cb4U(s.tune.learnMost);
  const taps = [...s.off, off].slice(-s.tune.learnTaps);
  s.off = taps;
  const sorted = [...taps].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  const mid = sorted.length % 2 ? sorted[half]! : Math.trunc((sorted[half - 1]! + sorted[half]!) / 2);
  const want = clampInt(Math.trunc((mid * taps.length) / (taps.length + 2)), -most, most);
  s.leanU += Math.trunc(((want - s.leanU) * s.tune.learnPct) / 100);
}

/** The surge takes the dial and the multiplier. */
function wipe(s: Cb4State, u: number, say: number, err: number): void {
  const lost = cb4Dial(s);
  s.surges += 1;
  if (lost > 0) {
    s.wipes += 1;
    s.lostWiped += lost;
    s.lastWipeTick = s.tick;
    s.lastWipeValue = lost;
    s.stunU = u + cb4U(s.tune.stun);
    tell(s, say, u, err, -lost);
  }
  s.ci += 1;
  s.charge = 0;
  s.notch = 0;
  s.streak = 0;
  s.paidU = u;
  rest(s);
}

/** Runs on to `to`: beats gone by untapped, false alarms past, surges that were not caught. */
export function cb4Settle(s: Cb4State, to: number): void {
  for (;;) {
    const c = s.cycles[s.ci];
    const beatEnds = s.beatU >= 0 ? s.beatU + s.leanU + cb4Window(s) : Infinity;
    const meets = c ? meetU(c) + (c.surge && s.charge > 0 ? cb4CatchU(s) + s.leanU : 0) : Infinity;
    const at = Math.min(beatEnds, meets);
    // A press exactly on a window's edge is in it.
    if (at >= to) break;
    if (beatEnds <= meets) {
      const beat = s.beatU;
      miss(s, at, CB4_GONE, 0);
      s.prevU = beat;
      s.prevHit = false;
      s.prevTapped = false;
      if (s.gone && s.notch === 0) rest(s);
      else {
        s.gone = true;
        nextBeat(s, beat, 0);
      }
    } else if (c!.surge) wipe(s, at, CB4_WIPE_NONE, 0);
    else s.ci += 1;
    hush(s);
  }
  s.atU = Math.max(s.atU, to);
}

/** At a real third light the beats still to come are called off. */
function hush(s: Cb4State): void {
  if (s.beatU >= 0 && !allowed(s, s.beatU)) s.beatU = -1;
}

function charge(s: Cb4State, u: number): void {
  if (u < s.stunU) {
    s.deadTaps += 1;
    return;
  }
  const c = cb4Running(s, u);
  if (c && s.charge > 0 && u >= cb4LiveFrom(s, c)) return grab(s, u, c);
  if (s.beatU < 0) {
    if (c || s.prevU >= 0) {
      // The beat is holding its breath for a real surge, and the gate is not live yet.
      s.deadTaps += 1;
      tell(s, CB4_IDLE, u, 0, 0);
      return;
    }
    // The beat waits for you: this tap is its first beat, paid for the time since the last one that paid.
    s.periodU = cb4PeriodAt(s, s.notch);
    good(s, u, 0, true, clampInt(u - s.paidU, 0, s.periodU), s.periodU);
    s.prevU = u;
    s.prevHit = true;
    s.prevTapped = true;
    s.gone = false;
    nextBeat(s, u, 0);
    return;
  }
  const beat = s.beatU;
  const err = u - beat - s.leanU;
  const edge = cb4Window(s);
  // A tap nearer the beat that has just gone belongs to that one: it has cost its step already.
  if (s.prevU >= 0 && u - s.prevU < beat - u && err < -edge) {
    s.deadTaps += 1;
    if (!s.prevHit && !s.prevTapped) {
      s.prevTapped = true;
      learn(s, u - s.prevU);
      tell(s, CB4_LATE, u, u - s.prevU - s.leanU, 0);
    }
    return;
  }
  s.gone = false;
  if (err < -edge) {
    s.deadTaps += 1;
    miss(s, u, CB4_EARLY, err);
    if (u - beat > -cb4U(s.tune.learnFrom)) learn(s, u - beat);
    answered(s, beat);
    return nextBeat(s, beat, 0);
  }
  learn(s, u - beat);
  good(s, u, err, Math.abs(err) <= cb4DeadU(s));
  answered(s, beat);
  nextBeat(s, beat, err);
}
function answered(s: Cb4State, beat: number): void {
  s.prevU = beat;
  s.prevHit = true;
  s.prevTapped = true;
}

/** The catch: one press, as the bolts meet. */
function grab(s: Cb4State, u: number, c: CbCycle): void {
  const err = u - meetU(c) - s.leanU;
  s.tries += 1;
  if (Math.abs(err) > cb4CatchU(s)) return wipe(s, u, err < 0 ? CB4_WIPE_EARLY : CB4_WIPE_LATE, err);
  const was = cb4Dial(s);
  const now = Math.min(s.tune.most, was * 2);
  s.surges += 1;
  s.catches += 1;
  s.ci += 1;
  s.charge = now * 10;
  s.paidU = u;
  s.caughtU = u;
  s.caughtWas = was;
  tell(s, CB4_CAUGHT, u, err, now - was);
  // The catch is the downbeat: the beat picks up from the press, at the multiplier you kept.
  answered(s, u);
  s.gone = false;
  s.periodU = cb4PeriodAt(s, s.notch);
  nextBeat(s, u, 0);
}

function bank(s: Cb4State, u: number): void {
  const dial = cb4Dial(s);
  if (u < s.stunU || dial <= 0) return;
  const c = cb4Running(s, u);
  const paid = c ? Math.trunc((dial * (100 + s.tune.latePct)) / 100) : dial;
  const lit = s.cycles[s.ci];
  s.banked += paid;
  s.deposits += 1;
  if (c) s.clutches += 1;
  if (lit && u >= lit.lights[0]! * CB4_UNIT) s.pressured += 1;
  if (paid > s.biggest) s.biggest = paid;
  s.lastBankTick = s.tick;
  s.lastBankValue = paid;
  s.lastBankClutch = c ? 1 : 0;
  s.charge = 0;
  s.notch = 0;
  s.streak = 0;
  s.paidU = u;
  rest(s);
  // The bolts still run in, through an empty dial: a late bank buys no extra charging time.
  if (c) s.stunU = meetU(c);
  tell(s, CB4_BANKED, u, 0, paid);
}

/** A press at time `u` on a state of its own (everything before it is settled first). */
export function cb4Press(s: Cb4State, k: number, u: number): void {
  const at = Math.max(s.atU, u);
  cb4Settle(s, at);
  s.acted = 1;
  if (k === CB_INPUT_BANK) bank(s, at);
  else charge(s, at);
}

/** The step (pure: returns a new state, never changes its input). */
export function cb4Step(was: Cb4State, ev: ArcadeInputEvent | null): Cb4State {
  if (was.ended) return was;
  const s: Cb4State = { ...was, tick: was.tick + 1 };
  const end = s.tick * CB4_UNIT;
  if (ev && (ev.k === CB_INPUT_CHARGE || ev.k === CB_INPUT_BANK)) cb4Press(s, ev.k, end - clampInt(ev.a, 0, CB4_BACK_MOST));
  const over = s.tick >= CB_RUN_TICKS;
  if (end - CB4_SLACK > s.atU || over) cb4Settle(s, over ? end : end - CB4_SLACK);
  if (over) {
    // Whatever is still on the dial at the buzzer is lost.
    s.lostEnd = cb4Dial(s);
    s.charge = 0;
    s.ended = 1;
  }
  return s;
}

/**
 * A plain run, one press a tick at most: every beat met, a full dial banked, and the dial banked as the bolts are about to
 * meet (never the catch). The intro's still, the tile's scene and the replay checks play it.
 */
export function cb4Steady(s: Cb4State): ArcadeInputEvent | null {
  const t = s.tick + 1;
  const end = t * CB4_UNIT;
  const press = (k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
  const c = cb4Running(s, end);
  if (s.charge > 0 && (c ? end >= meetU(c) - cb4U(s.tune.reach) : cb4Dial(s) >= s.tune.full || t >= CB_RUN_TICKS - 20)) return press(CB_INPUT_BANK, 0);
  if (end < s.stunU) return null;
  if (s.beatU < 0) return s.prevU < 0 && !c ? press(CB_INPUT_CHARGE, 0) : null;
  return s.beatU <= end ? press(CB_INPUT_CHARGE, Math.min(CB4_BACK_MOST, end - s.beatU)) : null;
}

/* ================================ The best line on a deal ================================ */

/**
 * Every beat met perfectly, and the best choices: bank a full dial or hold it for the next surge; at each real surge bank as
 * the bolts are about to meet, or catch and then bank at once or carry on. Every line of choices is played on the real rules,
 * surge by surge, dropping any line another beats on every count. `line` is its presses, for the proof (scripts/chargebank4-*).
 */
export interface Cb4Line {
  total: number;
  presses: readonly (readonly [u: number, k: number])[];
}
interface Path {
  s: Cb4State;
  /** The presses, newest first, shared between the lines that branched. */
  log: Press | null;
}
interface Press {
  u: number;
  k: number;
  before: Press | null;
}

export function cb4Best(seed: number, level: Level, lv: Cb4Level = CB4_LEVELS[level], tune: Cb4Tune = CB4_TUNE): Cb4Line {
  const start = begin(seed, level, cb4Schedule(seed, lv), lv, tune, 1, 1);
  const copy = (p: Path): Path => ({ s: { ...p.s }, log: p.log });
  const press = (p: Path, k: number, u: number): void => {
    cb4Press(p.s, k, u);
    p.log = { u, k, before: p.log };
  };
  const play = (p: Path, to: number, sell: boolean): void => {
    for (;;) {
      const s = p.s;
      if (sell && cb4Dial(s) >= tune.full) press(p, CB_INPUT_BANK, s.atU + 1);
      if (s.beatU < 0) {
        const at = Math.max(s.atU, s.stunU) + 1;
        if (at >= to || s.prevU >= 0 || cb4Running(s, at)) return;
        press(p, CB_INPUT_CHARGE, at);
        if (s.beatU < 0) return;
      }
      if (s.beatU >= to) return;
      press(p, CB_INPUT_CHARGE, s.beatU);
    }
  };
  let front: Path[] = [{ s: start, log: null }];
  for (const c of start.cycles) {
    const until = c.surge ? launchU(c) + cb4U(tune.lastBeat) + 1 : meetU(c);
    const past = meetU(c) + 2;
    const out: Path[] = [];
    for (const from of front) {
      for (const sell of [false, true]) {
        const p = copy(from);
        play(p, until, sell);
        if (sell && p.s.deposits === from.s.deposits) continue;
        if (!c.surge || p.s.charge === 0) {
          cb4Settle(p.s, past);
          out.push(p);
          continue;
        }
        const late = copy(p);
        press(late, CB_INPUT_BANK, meetU(c) - 2 * CB4_UNIT);
        cb4Settle(late.s, past);
        press(p, CB_INPUT_CHARGE, meetU(c));
        const sold = copy(p);
        press(sold, CB_INPUT_BANK, meetU(c) + 4 * CB4_UNIT);
        out.push(late, p, sold);
      }
    }
    out.sort((a, b) => b.s.banked - a.s.banked || b.s.charge - a.s.charge || b.s.notch - a.s.notch);
    front = [];
    for (const p of out) if (!front.some((f) => f.s.charge >= p.s.charge && f.s.notch >= p.s.notch)) front.push(p);
  }
  let top: Path = front[0]!;
  for (const p of front) {
    play(p, CB4_RUN_U - 3 * CB4_UNIT, false);
    if (p.s.charge > 0) press(p, CB_INPUT_BANK, CB4_RUN_U - 2 * CB4_UNIT);
    if (p.s.banked > top.s.banked) top = p;
  }
  const presses: [number, number][] = [];
  for (let e = top.log; e; e = e.before) presses.push([e.u, e.k]);
  return { total: top.s.banked, presses: presses.reverse() };
}

/* ================================ Scoring and checkpoints ================================ */

export function chargebank4StdParts(state: Pick<Cb4State, "banked" | "target">): StdPart[] {
  return [stdPart(CHARGEBANK_STD_SPEC_V4, "core", stdLine(200, state.banked, state.target), `${cbNum(state.banked)} of ${cbNum(state.target)} secured`)];
}

/** No points without a deposit; any deposit scores at least 1. */
export function chargebank4Score(state: CbState): number {
  const s = state as Cb4State;
  return stdScore(chargebank4StdParts(s), s.deposits > 0);
}

export function cb4Checkpoint(state: CbState): CbCheckpoint {
  const s = state as Cb4State;
  const base = cbCheckpoint(s);
  return {
    ...base,
    checksum: hashInts([
      base.checksum, s.target, s.atU, s.beatU, s.periodU, s.prevU, s.prevHit ? 1 : 0, s.prevTapped ? 1 : 0, s.notch, s.gone ? 1 : 0, s.stunU, s.leanU, s.paidU,
      s.says, s.say, s.sayU, s.perfects, s.goods, s.misses, s.tries, s.catches, ...s.off,
    ]),
  };
}

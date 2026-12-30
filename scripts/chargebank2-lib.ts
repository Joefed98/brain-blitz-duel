/**
 * Charge & Bank's script helpers for bankRev 2 (22 Dec 2026; docs/arcade-standard/chargebank.md): a log played as the
 * phone plays it and replayed through the server's path, the steady reference player that proves every deal, the bots, and
 * the lazy strategies the design has to beat. bankRev 1's own (chargebank-lib, -oracle, -bots, -bands) are unchanged.
 *
 *   bun scripts/chargebank2-lib.ts [--seeds=60] [--deal] [--limits]     # the band figures and the strategies
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CB_CHECKPOINT_INTERVAL, CB_INPUT_BANK, CB_INPUT_CHARGE, CB_LIGHTS, CB_RUN_TICKS, CB_SURGE_TICKS, cbCycleAt, cbPhase, type CbState } from "../src/lib/arcade/chargebank";
import { BANK_REV_PULSE, cb2Checkpoint, cb2Init, cb2PulseAt, cb2Step, CB2_TUNE, chargebankGameOf, type Cb2State } from "../src/lib/arcade/chargebank2";
import { encodeChargebankRun, replayChargebankRun, type ChargebankResult } from "../src/lib/duel/chargebank";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { ALL_LEVELS, HUMAN_LIMITS, Human, type HumanLimits, type SkillLevel } from "./arcade-skill-bands/human";
import { ev, hashSeed } from "./chargebank-lib";

export interface PhoneRun2 {
  raw: string;
  events: ArcadeInputEvent[];
  live: Cb2State;
  liveScore: number;
  result: ChargebankResult;
}

/** Plays `events` on the live sim as the phone does, encodes the run and replays it through the server path. */
export function phoneRun2(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = BANK_REV_PULSE): PhoneRun2 {
  const game = chargebankGameOf(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s: CbState = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % CB_CHECKPOINT_INTERVAL === 0) checkpoints.push(cb2Checkpoint(s));
  }
  const liveScore = game.score(s);
  const raw = encodeChargebankRun({ seed, claimedScore: liveScore, events: [...events], endTick: s.tick, checkpoints });
  return { raw, events: [...events], live: s as Cb2State, liveScore, result: replayChargebankRun(seed, raw, level, undefined, rev) };
}

/** Plays a policy: at each tick it may press CHARGE, BANK or nothing. */
export function playPolicy(seed: number, level: Level, policy: (s: Cb2State, t: number) => "charge" | "bank" | null, rev: number = BANK_REV_PULSE): ArcadeInputEvent[] {
  let s = cb2Init(seed, level, rev);
  const events: ArcadeInputEvent[] = [];
  while (!s.ended) {
    const t = s.tick + 1;
    const p = policy(s, t);
    const e = p ? ev(t, p === "bank" ? CB_INPUT_BANK : CB_INPUT_CHARGE) : null;
    if (e) events.push(e);
    s = cb2Step(s, e);
  }
  return events;
}

/**
 * The steady player that proves a deal: nothing a careful person could not do. It taps each pulse a fixed three ticks
 * (50 ms) late, misses every twelfth pulse outright, reads each warning only half a second after its first light, waits
 * out every false alarm and banks two thirds of the way through each real surge's window. It never plans ahead.
 */
export const STEADY = { late: 3, missEvery: 12, readTicks: 30, bankNum: 2, bankDen: 3 } as const;
export function steadyEvents(seed: number, level: Level, rev: number = BANK_REV_PULSE): ArcadeInputEvent[] {
  return playPolicy(seed, level, (s, t) => {
    const c = s.cycles[cbCycleAt(s.cycles, s.ci, t)];
    const third = c ? c.lights[CB_LIGHTS - 1]! : 0;
    if (c && c.surge && t >= c.lights[0]! + STEADY.readTicks && t === third + Math.trunc(((c.end - third) * STEADY.bankNum) / STEADY.bankDen) && s.charge > 0) return "bank";
    const pi = cb2PulseAt(s.pulses, s.pi, t);
    const p = s.pulses[pi];
    if (!p || pi === s.spent || t < s.sealUntil) return null;
    if ((pi + 1) % STEADY.missEvery === 0) return null;
    return t === p.hit + STEADY.late ? "charge" : null;
  }, rev);
}
export const steadyRun = (seed: number, level: Level, rev: number = BANK_REV_PULSE) => phoneRun2(seed, level, steadyEvents(seed, level, rev), rev);

/* ================================ Bots ================================ */

/** Timing on a steady beat (sd, ticks), the chance a pulse is let go, the chance a warning's direction is misread, how far into the window it aims. */
export const BOT2_STYLE: Record<SkillLevel, { beatSd: number; drop: number; misread: number; clutch: number; aim: number }> = {
  weak: { beatSd: 6, drop: 0.2, misread: 0.25, clutch: 0.35, aim: 0.5 },
  average: { beatSd: 4.5, drop: 0.12, misread: 0.12, clutch: 0.6, aim: 0.5 },
  good: { beatSd: 3.2, drop: 0.06, misread: 0.05, clutch: 0.8, aim: 0.5 },
  great: { beatSd: 2.3, drop: 0.03, misread: 0.02, clutch: 0.92, aim: 0.5 },
  near: { beatSd: 1.7, drop: 0.015, misread: 0.006, clutch: 0.98, aim: 0.5 },
  elite: { beatSd: 1.4, drop: 0.008, misread: 0.003, clutch: 1, aim: 0.5 },
  perfect: { beatSd: 0, drop: 0, misread: 0, clutch: 1, aim: 0.6 },
};

/**
 * A bot sees what a player sees: each ring as it closes (it taps the beat with its own spread and lets some go), and
 * each warning's chevrons a reaction after the first light. It holds through what it reads as a false alarm; for what it
 * reads as real it either waits for the clutch window (timing error by level) or, lacking the nerve, banks as soon as it
 * has read it. A misread real surge wipes it; a misread false alarm costs it the multiplier.
 */
export function bot2Events(seed: number, level: Level, skill: SkillLevel, limits: HumanLimits | null = null, rev: number = BANK_REV_PULSE): ArcadeInputEvent[] {
  const h = new Human("chargebank2", seed + (level === "normal" ? 0 : level.length * 7919), skill, limits);
  const style = BOT2_STYLE[skill];
  let planned = -1;
  let bankAt = -1;
  const taps = new Set<number>();
  let nextPulse = 0;
  return playPolicy(seed, level, (s, t) => {
    const ci = cbCycleAt(s.cycles, s.ci, t);
    const c = s.cycles[ci];
    if (c && ci !== planned && c.lights[0]! <= t) {
      planned = ci;
      const reads = h.chance(style.misread) ? !c.surge : c.surge;
      const seen = c.lights[0]! + (skill === "perfect" ? 8 : h.reactTicks()) + h.moveTicks();
      const third = c.lights[CB_LIGHTS - 1]!;
      if (!reads) bankAt = -1;
      else if (h.chance(style.clutch)) bankAt = Math.max(seen, third + Math.round((c.end - third) * style.aim) + (skill === "perfect" ? 0 : h.timingTicks()));
      else bankAt = seen;
    }
    while (nextPulse < s.pulses.length && s.pulses[nextPulse]!.from < t) {
      const p = s.pulses[nextPulse++]!;
      if (!h.chance(style.drop)) taps.add(Math.max(1, p.hit + Math.round(h.normal() * style.beatSd)));
    }
    if (t === bankAt && s.charge > 0) return "bank";
    if (taps.has(t) && t >= s.sealUntil && !cbPhase(s.cycles, ci, t).surge) return "charge";
    return null;
  }, rev);
}
export const bot2Run = (seed: number, level: Level, skill: SkillLevel, limits: HumanLimits | null = null, rev: number = BANK_REV_PULSE) => phoneRun2(seed, level, bot2Events(seed, level, skill, limits, rev), rev);

/* ================================ The strategies reading the warnings has to beat ================================ */

/** Meets every pulse dead on, then banks by a rule that never looks at the chevrons. */
function perfectBeat(bank: (s: Cb2State, t: number) => boolean) {
  return (seed: number, level: Level, rev: number = BANK_REV_PULSE) =>
    playPolicy(seed, level, (s, t) => {
      if (s.charge > 0 && bank(s, t)) return "bank";
      const pi = cb2PulseAt(s.pulses, s.pi, t);
      return s.pulses[pi]?.hit === t && pi !== s.spent && t >= s.sealUntil ? "charge" : null;
    }, rev);
}
const phaseAt = (s: Cb2State, t: number) => cbPhase(s.cycles, cbCycleAt(s.cycles, s.ci, t), t);
export const STRATEGIES: Readonly<Record<string, (seed: number, level: Level, rev?: number) => ArcadeInputEvent[]>> = {
  /** Reads every warning: holds through false alarms, clutches every real surge (perfect beat). */
  reads: perfectBeat((s, t) => {
    const p = phaseAt(s, t);
    return p.clutch && t === p.cycle!.end - 6;
  }),
  /** Banks at every third light, real or false. */
  everyThird: perfectBeat((s, t) => phaseAt(s, t).lit === CB_LIGHTS),
  /** Banks at every first light. */
  everyFirst: perfectBeat((s, t) => phaseAt(s, t).lit === 1),
  /** Banks the moment the multiplier tops out, and at every third light. */
  atTop: perfectBeat((s, t) => s.held >= CB2_TUNE.multTicks || phaseAt(s, t).lit === CB_LIGHTS),
  /** Banks every pulse as it lands. */
  bankSpam: perfectBeat((s, t) => t % 6 === 0),
  /** Hammers CHARGE ten times a second and reads every warning. */
  chargeSpam: (seed, level, rev) =>
    playPolicy(seed, level, (s, t) => {
      const p = phaseAt(s, t);
      if (p.clutch && t === p.cycle!.end - 6 && s.charge > 0) return "bank";
      return t % 6 === 0 ? "charge" : null;
    }, rev),
  /** Meets every pulse and never banks. */
  neverBanks: perfectBeat(() => false),
};

/** Reads every warning but loses its largest deposit to a surge it did not bank for (`skip`: that surge's place among the real ones). */
export function readsButMisses(seed: number, level: Level, skip: number, rev: number = BANK_REV_PULSE): ArcadeInputEvent[] {
  return perfectBeat((s, t) => {
    const p = phaseAt(s, t);
    return p.clutch && t === p.cycle!.end - 6 && s.surges !== skip;
  })(seed, level, rev);
}
export function largestDeposit(seed: number, level: Level, rev: number = BANK_REV_PULSE): number {
  let s = cb2Init(seed, level, rev);
  const at = new Map(STRATEGIES.reads!(seed, level, rev).map((e) => [e.t, e]));
  let best = -1;
  let which = 0;
  while (!s.ended) {
    const before = s;
    s = cb2Step(s, at.get(s.tick + 1) ?? null);
    if (s.deposits > before.deposits && s.lastBankValue > best) {
      best = s.lastBankValue;
      which = before.surges;
    }
  }
  return which;
}

if (import.meta.main) {
  const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const n = Number(arg("seeds") ?? 60);
  const limits = process.argv.includes("--limits") ? HUMAN_LIMITS : null;
  const q = (xs: number[], p: number) => xs[Math.min(xs.length - 1, Math.floor(p * (xs.length - 1) + 0.5))]!;
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const rev = Number(arg("rev") ?? BANK_REV_PULSE);
  const seeds = Array.from({ length: n }, (_, i) => hashSeed(i + 5000));
  for (const level of LEVELS) {
    console.log(`\n${level} · ${n} fresh seeds${limits ? " · human limits" : ""}\nplayer        min  p25  med  p75  max | banked/target  deposits clutches wipes biggest%`);
    const rows: [string, PhoneRun2[]][] = [
      ...ALL_LEVELS.map((k): [string, PhoneRun2[]] => [k, seeds.map((s) => bot2Run(s, level, k, limits, rev))]),
      ["steady", seeds.map((s) => steadyRun(s, level, rev))],
      ...Object.entries(STRATEGIES).map(([k, f]): [string, PhoneRun2[]] => [k, seeds.map((s) => phoneRun2(s, level, f(s, level, rev), rev))]),
      ["lostBiggest", seeds.map((s) => phoneRun2(s, level, readsButMisses(s, level, largestDeposit(s, level, rev), rev), rev))],
    ];
    for (const [name, runs] of rows) {
      const sc = runs.map((r) => r.result.score).sort((a, b) => a - b);
      const bad = runs.filter((r) => r.result.flagged || r.result.score !== r.liveScore).length;
      const p = (v: number | string, w: number) => String(v).padStart(w);
      console.log(`${name.padEnd(12)} ${[0, 0.25, 0.5, 0.75, 1].map((k) => p(q(sc, k), 4)).join(" ")} | ${p(mean(runs.map((r) => r.result.banked / r.live.target)).toFixed(2), 6)} ${p(mean(runs.map((r) => r.result.deposits)).toFixed(1), 9)} ${p(mean(runs.map((r) => r.result.clutches)).toFixed(1), 8)} ${p(mean(runs.map((r) => r.result.wipes)).toFixed(1), 6)} ${p(Math.round(mean(runs.map((r) => (r.result.banked ? (100 * r.result.biggest) / r.result.banked : 0)))), 5)}${bad ? `  (${bad} flagged!)` : ""}`);
    }
  }
  void CB_RUN_TICKS;
  void CB_SURGE_TICKS;
}

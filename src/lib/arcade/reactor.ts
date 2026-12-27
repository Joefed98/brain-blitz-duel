/**
 * The Reactor (Action, reactorRev 1, 19 Dec 2026; docs/arcade-standard/reactor.md, the signed round-4 design page
 * docs/mockups/new-games-dec-2026/games/reactor.md, option A): keep a reactor's systems in their bands for 60 s and run
 * each emergency sequence when an alarm sounds.
 *
 * Systems by level (the level is stored on the puzzle; Normal when there is none):
 *  - Easy 3: heat, power, pressure, moved by three held keys: Rods (power up), Coolant (heat down), Vent (pressure down).
 *    On Easy each key moves only its own gauge.
 *  - Normal 4: + the turbine, whose speed must follow the grid's demand (a dealt step path). Steam spins it up and
 *    takes pressure with it; below the pressure band it spins at half rate. The turbine spins down on its own.
 *  - Hard 5: + the coolant reserve. Coolant draws from it (about 10 s from full); empty, Coolant does nothing. Refill
 *    fills it (about 4 s from empty) and costs power as fast as Vent does.
 *  - Expert 6: + the backup generator. It trips twice at dealt moments; while down, Coolant and Refill pump at half
 *    speed. Hold Start: a 1.6 s sweep runs; let go inside the green window (13 ticks) and it restarts, outside and the
 *    sweep starts again.
 *
 * From Normal each key also nudges a second system (Rods heat up; Coolant, Vent and Refill power down; Steam pressure
 * down). Alarms (3/5/7/9 by level) each hit one gauge (heat, power or pressure): while up it pushes that gauge out of
 * its band; its 3–6 steps are tapped in order on the alarm strip within its time; a wrong tap restarts the sequence; a
 * missed alarm throws the gauge out (a kick). From Hard an alarm that falls due while another is up waits its turn;
 * on Expert the steps after the current one are hidden. Heat reaching the top is a meltdown and ends the run.
 * Overdrive: power in the top RC_OD of its band counts double toward Output.
 *
 * Everything is integer (systems in 0…RC_FULL), on the fixed 60-tick step, with the deal (drift pattern, alarms,
 * demand path, trips) built once from the seed. The deal is kept only when the witness (rcWitnessInput, a controller
 * in this file) reaches 200 on it through this very sim; otherwise the next deal on the same PRNG stream is tried. So
 * every dealt seed lets perfect play reach 200.
 *
 * Scoring (reactorRev 1, the arcade standard, 200 in all): Output 100 (a straight line over power-in-band ticks, ×2 in
 * overdrive, full at RC_OUT_FULL); Systems 60 (an equal share per system on the level, 20×3, 15×4, 12×5, 10×6, each a
 * straight line over that system's ticks in band, full at RC_SYS_FULL); Alarms 25 (alarms cleared on the first
 * try inside their time, of the level's alarms); No meltdown 15 (the run reached the buzzer with heat below the top).
 *
 * reactorRev 2 (Joulz, 22 Dec 2026; docs/gameplay/games/reactor.md): the controls, systems and alarms are reactorRev 1's,
 * but the gold stripe no longer pays by itself. Output doubles only during Peak Demand (three ten-second periods at the
 * same times for everyone, each announced five seconds before, the last running to the buzzer), on each tick with power
 * in the stripe and every active system in its range. Its figures are its own (reactorLevels.ts) and its deal is the
 * seed's first candidate: the seeds are proved by a two-thumb player instead of the witness (scripts/reactor2-lib.ts).
 *
 * reactorRev 3 (26 Dec 2026): the gold stripe is a bet. It pays ×2 all round and ×4 in Peak Demand with every system in
 * range, and it sits right under the cut-out: power over the top of its range stops the output for three seconds. The output
 * target is out of reach for power held in the middle. From Normal each Peak Demand strains one gauge (heat, power and
 * pressure once each, in a dealt order). On Normal the turbine holds its own speed for the first eight seconds.
 */
import { clampInt, inputRange, rngBelow, rngStep, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import type { Level } from "@/lib/levels/levels";
import { RC_LEVELS_V2, RC_LEVELS_V3, RC_TUNE_V2, RC_TUNE_V3, type RcLevelRules, type RcTune } from "./reactorLevels";

export { RC_LEVELS_V2, RC_LEVELS_V3, RC_TUNE_V2, RC_TUNE_V3, type RcLevelRules, type RcTune };

export const RC_REV = 1;
/** Peak Demand (Joulz, 22 Dec 2026): the only time the gold stripe counts double. */
export const RC_REV_PEAK = 2;
/** The gold stripe as a bet (26 Dec 2026): ×2 all round, ×4 in Peak Demand, and the output cuts out over the top of it. */
export const RC_REV_BET = 3;
/** The stamp new rounds are dealt on. */
export const RC_REV_DEALT = RC_REV_BET;
/** The rules a stamp plays by (none stored: reactorRev 1). */
export const rcRevOf = (rev: number | null | undefined): number => (rev === RC_REV_BET || rev === RC_REV_PEAK ? rev : RC_REV);
export const RC_RUN_S = 60;
export const RC_RUN_TICKS = RC_RUN_S * 60;
/** Every system's scale: 0 … RC_FULL (the mockup's 0…1). */
export const RC_FULL = 10000;

/* ---- Systems and keys ---- */
export const RC_HEAT = 0;
export const RC_POWER = 1;
export const RC_PRESS = 2;
export const RC_TURB = 3;
export const RC_TANK = 4;
export const RC_GEN = 5;
export const RC_SYSTEM_NAMES = ["Heat", "Power", "Pressure", "Turbine", "Reserve", "Backup"] as const;

export const RC_KEY_RODS = 0;
export const RC_KEY_COOL = 1;
export const RC_KEY_VENT = 2;
export const RC_KEY_STEAM = 3;
export const RC_KEY_REFILL = 4;
export const RC_KEY_START = 5;
export const RC_KEY_NAMES = ["Rods", "Coolant", "Vent", "Steam", "Refill", "Start"] as const;
/** The bit for key `k` in the held mask. */
export const rcBit = (k: number): number => 1 << k;

/** Input: the held keys changed (`a` the mask, bit k = key k held). */
export const RC_INPUT_HOLD = 1;
/** Input: a tap on the alarm strip's step tile `a` (0 = the first step). */
export const RC_INPUT_TAP = 2;

/* ---- Bands and rates (units of RC_FULL; rates per tick) ---- */
export const RC_CENTRE = [4600, 6000, 4000] as const;
/** The overdrive stripe: the top 800 (8 points) of the power band counts double. */
export const RC_OD = 800;
/** The reserve's low line: below it the reserve is out of band. */
export const RC_LOW = 2200;
/** The backup's restart sweep and its green window (ticks into the sweep, inclusive). */
export const RC_SWEEP = 96;
export const RC_WIN_LO = 69;
export const RC_WIN_HI = 81;
/** A key's main effect, its side effect (Normal up), the alarm's push and a missed alarm's kick. */
export const RC_MAIN = 16;
export const RC_SIDE = 6;
export const RC_STEAM_PRESS = 6;
export const RC_ALARM_PUSH = 6;
export const RC_KICK = 1500;
export const RC_TURB_DECAY = 2;
export const RC_TURB_BRAKE = 300;
export const RC_DRAIN = 17;
export const RC_REFILL = 42;
/** reactorRev 3's opening: how fast the turbine settles back to its demand, units a tick. */
export const RC_CALM_PULL = 6;
/** Trace sampling for the reveal (one sample every RC_TRACE_EVERY ticks: 121 a run). */
export const RC_TRACE_EVERY = 30;

export const RC_STEP_NAMES: readonly (readonly string[])[] = [
  ["Seal A", "Pump 1", "Relay 3", "Scram", "Valve A", "Vent 2"],
  ["Relay 1", "Valve C", "Scram", "Pump 3", "Seal B", "Vent 1"],
  ["Valve B", "Pump 2", "Scram", "Relay 3", "Seal A", "Vent 1"],
];
export const RC_ALARM_TITLES = ["Coolant loss", "Grid surge", "Pressure spike"] as const;

/** reactorRev 1's levels (reactorRev 2's are RC_LEVELS_V2, which GAME_LEVELS.reactor mirrors for display). */
export const RC_LEVELS: Readonly<Record<Level, RcLevelRules>> = {
  easy: { pull: 2, sys: 3, span: 3600, drift: 1, alarms: 3, steps: 3, alarmTicks: 480, window: 0, demandMoves: 0, trips: 0, one: true, queue: false, hidden: false },
  normal: { pull: 2, sys: 4, span: 2800, drift: 1, alarms: 5, steps: 4, alarmTicks: 420, window: 2200, demandMoves: 3, trips: 0, one: false, queue: false, hidden: false },
  hard: { pull: 3, sys: 5, span: 2000, drift: 2, alarms: 7, steps: 5, alarmTicks: 390, window: 1800, demandMoves: 4, trips: 0, one: false, queue: true, hidden: false },
  expert: { pull: 4, sys: 6, span: 1400, drift: 3, alarms: 9, steps: 6, alarmTicks: 390, window: 1400, demandMoves: 5, trips: 2, one: false, queue: true, hidden: true },
};

export function rcRules(level: Level | null | undefined, rev?: number): RcLevelRules {
  const table = rev === RC_REV_BET ? RC_LEVELS_V3 : rev === RC_REV_PEAK ? RC_LEVELS_V2 : RC_LEVELS;
  return table[level ?? "normal"] ?? table.normal;
}

/* ---- Scoring (reactorRev 1) ---- */
export const RC_OUT_MAX = 100;
export const RC_SYS_MAX = 60;
export const RC_EMERG_MAX = 25;
export const RC_SAFE_MAX = 15;
/** Output units (a tick of power in band 1, in overdrive 2) for the full core: 4800 (40 s in band and 20 s in ×2). */
export const RC_OUT_FULL = 4800;
/** A system's ticks in band for its full share: 2880 (48 of the 60 s). */
export const RC_SYS_FULL = 2880;
export const RC_V1_BAND_CURVE = bandCurve([0, RC_OUT_FULL], [0, RC_OUT_MAX]);
export const RC_V2_BAND_CURVE = bandCurve([0, RC_TUNE_V2.outFull], [0, RC_OUT_MAX]);
export const RC_V3_BAND_CURVE = bandCurve([0, RC_TUNE_V3.outFull], [0, RC_OUT_MAX]);

/** reactorRev 1's shared figures: the constants above, and no Peak Demand. */
export const RC_TUNE_V1: RcTune = {
  od: RC_OD, low: RC_LOW, sweep: RC_SWEEP, winLo: RC_WIN_LO, winHi: RC_WIN_HI, main: RC_MAIN, side: RC_SIDE, steamPress: RC_STEAM_PRESS,
  alarmPush: RC_ALARM_PUSH, kick: RC_KICK, turbDecay: RC_TURB_DECAY, turbBrake: RC_TURB_BRAKE, drain: RC_DRAIN, refill: RC_REFILL,
  outFull: RC_OUT_FULL, sysFull: RC_SYS_FULL, peaks: [], peakTicks: 0, peakWarn: 0,
};
export const rcTune = (rev?: number): RcTune => (rev === RC_REV_BET ? RC_TUNE_V3 : rev === RC_REV_PEAK ? RC_TUNE_V2 : RC_TUNE_V1);

/** Peak Demand at a tick (from reactorRev 2): in a period (`on`) or its warning, with the ticks left of either; null otherwise. */
export function rcPeak(state: Pick<RcState, "rev" | "tick">): { on: boolean; left: number; index: number } | null {
  const K = rcTune(state.rev);
  for (let i = 0; i < K.peaks.length; i++) {
    const from = K.peaks[i]!;
    // A period is the ticks from + 1 to from + peakTicks, so the last one's final tick is the buzzer's.
    if (state.tick > from && state.tick <= from + K.peakTicks) return { on: true, left: from + K.peakTicks - state.tick, index: i };
    if (state.tick > from - K.peakWarn && state.tick <= from) return { on: false, left: from - state.tick, index: i };
  }
  return null;
}

export const RC_STD_SPEC: StdSpec = {
  field: "reactorRev",
  rev: RC_REV,
  parts: [
    { key: "core", label: "Output", max: RC_OUT_MAX, of: RC_OUT_FULL, item: "unit", how: `power held in its band, twice as fast in the gold stripe at its top; all of it after ${RC_OUT_FULL / 60} s` },
    // The shares and the alarms vary by level, so `of` is 1 and the words carry them.
    { key: "systems", label: "Systems", max: RC_SYS_MAX, of: 1, how: `an equal share for each system (20 each on Easy's 3, 15 on Normal's 4, 12 on Hard's 5, 10 on Expert's 6), each in full after ${RC_SYS_FULL / 60} s in its band` },
    { key: "emerg", label: "Alarms", max: RC_EMERG_MAX, of: 1, how: "a share for each alarm cleared first try, inside its time" },
    { key: "safe", label: "No meltdown", max: RC_SAFE_MAX, of: 1, how: "heat never reached the top" },
  ],
};

/** reactorRev 2's parts, in the page's words: the same four maximums. */
export const RC_STD_SPEC_V2: StdSpec = {
  field: "reactorRev",
  rev: RC_REV_PEAK,
  parts: [
    { key: "core", label: "Electricity generated", max: RC_OUT_MAX, of: RC_TUNE_V2.outFull, item: "unit", how: `power held in its range; during Peak Demand it counts double while power is in the gold stripe and every system is in its range; all of it after ${RC_TUNE_V2.outFull / 60} s of ordinary output` },
    { key: "systems", label: "Systems maintained", max: RC_SYS_MAX, of: 1, how: `an equal share for each system (20 each on Easy's 3, 15 on Normal's 4, 12 on Hard's 5, 10 on Expert's 6), each in full after ${RC_TUNE_V2.sysFull / 60} s in its range` },
    { key: "emerg", label: "Emergencies", max: RC_EMERG_MAX, of: 1, how: "a share for each alarm cleared first try, inside its time" },
    { key: "safe", label: "No meltdown", max: RC_SAFE_MAX, of: 1, how: "heat never reached the top" },
  ],
};

/** reactorRev 3's parts: the same four maximums, the output's words and target its own. */
export const RC_STD_SPEC_V3: StdSpec = {
  field: "reactorRev",
  rev: RC_REV_BET,
  parts: [
    { ...RC_STD_SPEC_V2.parts[0]!, of: RC_TUNE_V3.outFull, how: `power held in its range; the gold stripe at its top makes ×${RC_TUNE_V3.gold}, and ×${RC_TUNE_V3.peakGold} during Peak Demand with every system in its range; over the top it cuts out for ${RC_TUNE_V3.cut! / 60} s; all of it after ${RC_TUNE_V3.outFull / 60} s of ordinary output (${RC_LEVELS_V3.expert.outFull! / 60} on Expert)` },
    ...RC_STD_SPEC_V2.parts.slice(1),
  ],
};

/* ---- The deal ---- */
export interface RcAlarm {
  /** The tick it falls due, the gauge it hits (0 heat, 1 power, 2 pressure) and its steps (indices into that gauge's names). */
  at: number;
  gauge: number;
  steps: number[];
}
export interface RcDeal {
  /** Drift changes: [tick, gauge, dir] with dir −1, 0 or 1 (pressure 0 or 1). */
  drift: number[][];
  alarms: RcAlarm[];
  /** Demand moves: [tick, value]; the demand starts at RC_DEM_START. */
  demand: number[][];
  trips: number[];
  /** reactorRev 3: the gauge each Peak Demand strains (heat, power and pressure in a dealt order). */
  strain?: number[];
  /** Deals tried before this one was kept (0 = the first). */
  tries: number;
}
export const RC_DEM_START = 5500;
/** How long before a demand move the dial's chevron shows its heading. */
export const RC_DEM_WARN = 90;

export interface RcState {
  tick: number;
  rev: number;
  seed: number;
  level: Level;
  deal: RcDeal;
  /** The six systems' values (gen: RC_FULL running, 0 down). */
  v: number[];
  held: number;
  /** Drift directions now: heat, power, pressure. */
  dir: number[];
  demand: number;
  demIdx: number;
  gen: number;
  sweep: number;
  /** The alarm in play: its index in deal.alarms (−1 none), steps done, ticks left, whether it is still clean. */
  alarm: number;
  done: number;
  left: number;
  clean: number;
  /** The next alarm not yet raised. */
  nextAlarm: number;
  /** Each alarm's outcome: 0 not yet, 1 cleared first try, 2 cleared after a slip, 3 missed. */
  outcome: number[];
  /** Ticks each system spent in band; output units; overdrive ticks. */
  inBand: number[];
  out: number;
  od: number;
  acted: number;
  /** 0 running, 1 the buzzer, 2 meltdown. */
  ended: number;
  finishTick: number;
  /** A display flash: the tick of the last alarm event and what it was (1 cleared, 2 slip, 3 missed, 4 restart, 5 trip). */
  flash: number;
  flashTick: number;
  /** The reveal's traces: each system's value every RC_TRACE_EVERY ticks, the demand, alarm spans and the gen. */
  tr: number[][];
  trDem: number[];
  spans: number[][];
  std: number;
  /** reactorRev 3 only: the ticks the output is still cut for, the cut-outs so far and the tick Steam was first held (0: not yet). */
  cut?: number;
  cuts?: number;
  steamAt?: number;
}

const randRange = (rng: number, lo: number, hi: number): { state: number; value: number } => {
  const r = rngBelow(rng, hi - lo + 1);
  return { state: r.state, value: lo + r.value };
};

/** One candidate deal from the PRNG stream (rcDeal keeps the first one the witness reaches 200 on). */
function buildCandidate(rng: number, rules: RcLevelRules): { rng: number; deal: Omit<RcDeal, "tries"> } {
  let r = rng;
  const drift: number[][] = [];
  for (let g = 0; g < 3; g++) {
    let t = 0;
    while (t < RC_RUN_TICKS) {
      const d = rngBelow(r, g === RC_PRESS ? 2 : 3);
      r = d.state;
      drift.push([t, g, g === RC_PRESS ? d.value : d.value - 1]);
      const len = randRange(r, 150, 330);
      r = len.state;
      t += len.value;
    }
  }
  drift.sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]!);
  const alarms: RcAlarm[] = [];
  const first = 360;
  const last = RC_RUN_TICKS - rules.alarmTicks - 120;
  for (let i = 0; i < rules.alarms; i++) {
    const base = rules.alarms === 1 ? first : first + Math.floor(((last - first) * i) / (rules.alarms - 1));
    const j = randRange(r, -60, 60);
    r = j.state;
    const gauge = rngBelow(r, 3);
    r = gauge.state;
    const pool = [0, 1, 2, 3, 4, 5];
    const steps: number[] = [];
    for (let k = 0; k < rules.steps; k++) {
      const pick = rngBelow(r, pool.length);
      r = pick.state;
      steps.push(pool.splice(pick.value, 1)[0]!);
    }
    alarms.push({ at: clampInt(base + (i === 0 ? 0 : j.value), first, last), gauge: gauge.value, steps });
  }
  const demand: number[][] = [];
  let prev = RC_DEM_START;
  for (let i = 0; i < rules.demandMoves; i++) {
    const at = 480 + Math.floor(((RC_RUN_TICKS - 1080) * (i + 1)) / (rules.demandMoves + 1));
    const j = randRange(r, -90, 90);
    r = j.state;
    let value = prev;
    for (let n = 0; n < 8 && (Math.abs(value - prev) < 1200 || Math.abs(value - prev) > 2600); n++) {
      const pick = randRange(r, 3500, 7500);
      r = pick.state;
      value = pick.value;
    }
    if (Math.abs(value - prev) < 1200 || Math.abs(value - prev) > 2600) value = prev > 5500 ? prev - 1600 : prev + 1600;
    demand.push([at + j.value, value]);
    prev = value;
  }
  const trips: number[] = [];
  for (let i = 0; i < rules.trips; i++) {
    const at = randRange(r, 900 + i * 1400, 1500 + i * 1400);
    r = at.state;
    trips.push(at.value);
  }
  return { rng: r, deal: { drift, alarms, demand, trips } };
}

/** The deal for a seed at a level (cached: the phone and the server build it once each). */
const DEAL_CACHE = new Map<string, RcDeal>();
export const RC_MAX_TRIES = 64;
export function rcDeal(seed: number, level: Level | null | undefined, rev?: number): RcDeal {
  const lv = level ?? "normal";
  if (rev === RC_REV_PEAK || rev === RC_REV_BET) {
    const key2 = `${seed | 0}:${lv}:${rev}`;
    const hit2 = DEAL_CACHE.get(key2);
    if (hit2) return hit2;
    const c = buildCandidate((seed ^ 0x52ac7e11) | 0, rcRules(lv, rev));
    const deal: RcDeal = { ...c.deal, tries: 0 };
    if (rev === RC_REV_BET && rcRules(lv, rev).strain) {
      // Which gauge each Peak Demand strains: all three, shuffled.
      const pool = [RC_HEAT, RC_POWER, RC_PRESS];
      let r = c.rng;
      deal.strain = rcTune(rev).peaks.map(() => {
        const pick = rngBelow(r, pool.length);
        r = pick.state;
        return pool.splice(pick.value, 1)[0]!;
      });
    }
    if (DEAL_CACHE.size > 64) DEAL_CACHE.clear();
    DEAL_CACHE.set(key2, deal);
    return deal;
  }
  const key = `${seed | 0}:${lv}`;
  const hit = DEAL_CACHE.get(key);
  if (hit) return hit;
  const rules = rcRules(lv);
  let rng = (seed ^ 0x52ac7e11) | 0;
  let kept: RcDeal | null = null;
  let firstDeal: RcDeal | null = null;
  for (let tries = 0; tries < RC_MAX_TRIES && !kept; tries++) {
    const c = buildCandidate(rng, rules);
    rng = rngStep(c.rng);
    const deal: RcDeal = { ...c.deal, tries };
    firstDeal ??= deal;
    if (rcWitnessScore(seed, lv, deal) === 200) kept = deal;
  }
  const out = kept ?? { ...firstDeal!, tries: -1 };
  if (DEAL_CACHE.size > 64) DEAL_CACHE.clear();
  DEAL_CACHE.set(key, out);
  return out;
}

/* ================================ The sim ================================ */

export function rcBand(state: Pick<RcState, "level" | "demand"> & { rev?: number }, sys: number): [number, number] {
  const rules = rcRules(state.level, state.rev);
  if (sys < 3) return [RC_CENTRE[sys]! - rules.span / 2, RC_CENTRE[sys]! + rules.span / 2];
  if (sys === RC_TURB) return [state.demand - rules.window / 2, state.demand + rules.window / 2];
  if (sys === RC_TANK) return [rcTune(state.rev).low, RC_FULL];
  return [RC_FULL, RC_FULL];
}

export function rcInBand(state: Pick<RcState, "level" | "demand" | "v"> & { rev?: number }, sys: number): boolean {
  const [lo, hi] = rcBand(state, sys);
  const x = state.v[sys]!;
  return x >= lo && x <= hi;
}

/** The output units that fill the first part at a level. */
export const rcOutFull = (state: Pick<RcState, "level"> & { rev?: number }): number => rcRules(state.level, state.rev).outFull ?? rcTune(state.rev).outFull;
/** The gold stripe's depth, down from the top of power's range. */
export const rcStripe = (state: Pick<RcState, "level"> & { rev?: number }): number => rcRules(state.level, state.rev).gold ?? rcTune(state.rev).od;

/** Power in the overdrive stripe (the top of its band). */
export function rcOverdrive(state: Pick<RcState, "level" | "demand" | "v"> & { rev?: number }): boolean {
  const [, hi] = rcBand(state, RC_POWER);
  const p = state.v[RC_POWER]!;
  return p <= hi && p >= hi - rcStripe(state);
}

/** Every active system in its range (the backup running). */
export function rcAllSafe(state: Pick<RcState, "level" | "demand" | "v"> & { rev?: number }): boolean {
  const { sys } = rcRules(state.level, state.rev);
  for (let i = 0; i < sys; i++) if (!rcInBand(state, i)) return false;
  return true;
}

/** Whether power counts double now: the gold stripe, and on reactorRev 2 only in Peak Demand with every system in range. */
export function rcDoubling(state: RcState): boolean {
  if (state.rev === RC_REV_BET) return rcRate(state) > 1;
  if (!rcOverdrive(state)) return false;
  return state.rev !== RC_REV_PEAK || (rcPeak(state)?.on === true && rcAllSafe(state));
}

/** What a tick makes now, in units: 0 out of range (or cut out), 1 in range, more in the gold stripe. */
export function rcRate(state: RcState): number {
  if (!rcInBand(state, RC_POWER)) return 0;
  if (state.rev !== RC_REV_BET) return rcDoubling(state) ? 2 : 1;
  if ((state.cut ?? 0) > 0) return 0;
  if (!rcOverdrive(state)) return 1;
  const K = rcTune(state.rev);
  return rcPeak(state)?.on === true && rcAllSafe(state) ? K.peakGold! : K.gold!;
}

/** The gauge the Peak Demand on now (or announced) strains, or null (none before reactorRev 3). */
export function rcStrain(state: Pick<RcState, "rev" | "tick" | "deal">): number | null {
  const peak = state.deal.strain ? rcPeak(state) : null;
  return peak ? state.deal.strain![peak.index]! : null;
}

/** Whether the turbine still holds its own speed (reactorRev 3's opening on Normal), and the ticks left of it. */
export const rcCalm = (state: Pick<RcState, "rev" | "tick" | "level">): number => Math.max(0, (rcRules(state.level, state.rev).calm ?? 0) - state.tick);

export function rcInit(seed: number, level: Level | null | undefined, deal?: RcDeal, rev: number = RC_REV): RcState {
  const lv = level ?? "normal";
  const rules = rcRules(lv, rev);
  const d = deal ?? rcDeal(seed, lv, rev);
  const v = [RC_CENTRE[0], RC_CENTRE[1], RC_CENTRE[2], RC_DEM_START, rules.sys >= 5 ? 7000 : RC_FULL, RC_FULL];
  const s: RcState = {
    tick: 0, rev, seed, level: lv, deal: d, v, held: 0, dir: [0, 0, 0], demand: RC_DEM_START, demIdx: 0,
    gen: 1, sweep: 0, alarm: -1, done: 0, left: 0, clean: 1, nextAlarm: 0, outcome: d.alarms.map(() => 0),
    inBand: [0, 0, 0, 0, 0, 0], out: 0, od: 0, acted: 0, ended: 0, finishTick: 0, flash: 0, flashTick: -999,
    tr: Array.from({ length: rules.sys }, (_, i) => [v[i]!]), trDem: [RC_DEM_START], spans: [], std: 1,
  };
  if (rev === RC_REV_BET) Object.assign(s, { cut: 0, cuts: 0, steamAt: 0 });
  return s;
}

/** The keys a level offers (a bit mask). */
export function rcKeysMask(level: Level | null | undefined, rev?: number): number {
  return (1 << rcRules(level, rev).sys) - 1;
}

/** Whether key `k` is weakened now: 1 half speed (the backup is down), 2 Empty (Coolant with a dry reserve). */
export function rcKeyChip(state: RcState, k: number): 0 | 1 | 2 {
  const rules = rcRules(state.level, state.rev);
  if (k === RC_KEY_COOL && rules.sys >= 5 && state.v[RC_TANK]! <= 0) return 2;
  if ((k === RC_KEY_COOL || k === RC_KEY_REFILL) && rules.sys >= 6 && !state.gen) return 1;
  return 0;
}

function addSpan(spans: number[][], kind: number, from: number, to: number, info: number): number[][] {
  return [...spans, [kind, from, to, info]];
}

function step(state: RcState, input: ArcadeInputEvent | null): RcState {
  if (state.ended) return state;
  const rules = rcRules(state.level, state.rev);
  const K = rcTune(state.rev);
  const s: RcState = { ...state, v: state.v.slice(), dir: state.dir.slice(), inBand: state.inBand.slice() };
  const deal = s.deal;
  const was = s.held;
  let releasedStart = false;
  if (input && input.k === RC_INPUT_HOLD) {
    s.held = (input.a | 0) & rcKeysMask(s.level, s.rev);
    if (s.held !== was) s.acted = 1;
    releasedStart = (was & rcBit(RC_KEY_START)) !== 0 && (s.held & rcBit(RC_KEY_START)) === 0;
  }
  s.tick = state.tick + 1;
  const t = s.tick;

  // The alarm tap (before the clock: a tap on the alarm's last tick still counts).
  if (input && input.k === RC_INPUT_TAP && s.alarm >= 0) {
    s.acted = 1;
    const a = deal.alarms[s.alarm]!;
    if ((input.a | 0) === s.done) {
      s.done += 1;
      if (s.done >= a.steps.length) {
        s.outcome = s.outcome.slice();
        s.outcome[s.alarm] = s.clean ? 1 : 2;
        s.spans = addSpan(s.spans, 1, a.at, t, s.clean ? 1 : 2);
        s.alarm = -1;
        s.flash = 1;
        s.flashTick = t;
      }
    } else {
      s.done = 0;
      s.clean = 0;
      s.flash = 2;
      s.flashTick = t;
    }
  }

  // The dealt schedule: drift changes, demand moves, trips, alarms falling due.
  for (const [at, g, d] of deal.drift) if (at === t - 1) s.dir[g!] = d!;
  while (s.demIdx < deal.demand.length && deal.demand[s.demIdx]![0]! <= t) {
    s.demand = deal.demand[s.demIdx]![1]!;
    s.demIdx += 1;
  }
  if (rules.trips > 0 && s.gen && deal.trips.includes(t)) {
    s.gen = 0;
    s.sweep = 0;
    s.flash = 5;
    s.flashTick = t;
    s.spans = addSpan(s.spans, 2, t, t, 0);
  }
  if (s.alarm < 0 && s.nextAlarm < deal.alarms.length && deal.alarms[s.nextAlarm]!.at <= t) {
    s.alarm = s.nextAlarm;
    s.nextAlarm += 1;
    s.done = 0;
    s.left = rules.alarmTicks;
    s.clean = 1;
  }

  // The backup's restart.
  if (!s.gen) {
    if (s.held & rcBit(RC_KEY_START)) s.sweep = (s.sweep + 1) % K.sweep;
    else if (releasedStart) {
      if (s.sweep >= K.winLo && s.sweep <= K.winHi) {
        s.gen = 1;
        s.flash = 4;
        s.flashTick = t;
        const last = s.spans.length - 1;
        for (let i = last; i >= 0; i--) if (s.spans[i]![0] === 2 && s.spans[i]![1] === s.spans[i]![2]) {
          s.spans = s.spans.slice();
          s.spans[i] = [2, s.spans[i]![1]!, t, 0];
          break;
        }
      }
      s.sweep = 0;
    } else s.sweep = 0;
  }

  // The physics.
  const h = s.held;
  const on = (k: number) => k < rules.sys && (h & rcBit(k)) !== 0;
  const half = rules.sys >= 6 && !s.gen;
  const D = rules.pull;
  const v = s.v;
  let dH = 2 + s.dir[RC_HEAT]! * D;
  let dP = -2 + s.dir[RC_POWER]! * D;
  let dQ = clampInt(Math.floor(v[RC_HEAT]! / 1500), 0, 6) + s.dir[RC_PRESS]! * D;
  // The turbine spins down on its own, and the grid's load brakes it harder when it runs above demand.
  let dT = -K.turbDecay - Math.floor(Math.max(0, v[RC_TURB]! - s.demand) / K.turbBrake);
  let dK = 0;
  if (on(RC_KEY_RODS)) {
    dP += K.main;
    if (!rules.one) dH += K.side;
  }
  if (on(RC_KEY_COOL)) {
    const dry = rules.sys >= 5 && v[RC_TANK]! <= 0;
    if (!dry) {
      dH -= half ? Math.floor(K.main / 2) : K.main;
      if (!rules.one) dP -= K.side;
      if (rules.sys >= 5) dK -= half ? Math.floor(K.drain / 2) : K.drain;
    }
  }
  if (on(RC_KEY_VENT)) {
    dQ -= K.main;
    if (!rules.one) dP -= K.side;
  }
  if (on(RC_KEY_STEAM)) {
    const [qLo] = rcBand(s, RC_PRESS);
    dT += v[RC_PRESS]! >= qLo ? K.main : Math.floor(K.main / 2);
    dQ -= K.steamPress;
  }
  if (t <= (rules.calm ?? 0)) {
    // The opening: the turbine holds its own speed. Steam still spins it and still costs pressure; let go and it settles back.
    const off = s.demand - v[RC_TURB]!;
    if (!on(RC_KEY_STEAM)) dT = clampInt(off, -RC_CALM_PULL, RC_CALM_PULL);
    else dT = clampInt(dT, 0, Math.max(0, off + (rules.window >> 1)));
  }
  if (on(RC_KEY_REFILL)) {
    dK += half ? Math.floor(K.refill / 2) : K.refill;
    dP -= K.side;
  }
  if (s.alarm >= 0) {
    const g = deal.alarms[s.alarm]!.gauge;
    if (g === RC_HEAT) dH += K.alarmPush;
    else if (g === RC_POWER) dP += K.alarmPush;
    else dQ += K.alarmPush;
  }
  if (s.rev === RC_REV_BET) {
    if (on(RC_KEY_STEAM) && !s.steamAt) s.steamAt = t;
    // Peak Demand strains one gauge for as long as it lasts.
    if (rcPeak(s)?.on) {
      const g = rcStrain(s);
      if (g === RC_HEAT) dH += rules.strain!;
      else if (g === RC_POWER) dP += rules.strain!;
      else if (g === RC_PRESS) dQ += rules.strain!;
    }
  }
  const over = v[RC_POWER]! > rcBand(s, RC_POWER)[1];
  v[RC_HEAT] = clampInt(v[RC_HEAT]! + dH, 0, RC_FULL);
  v[RC_POWER] = clampInt(v[RC_POWER]! + dP, 0, RC_FULL);
  v[RC_PRESS] = clampInt(v[RC_PRESS]! + dQ, 0, RC_FULL);
  if (rules.sys >= 4) v[RC_TURB] = clampInt(v[RC_TURB]! + dT, 0, RC_FULL);
  if (rules.sys >= 5) v[RC_TANK] = clampInt(v[RC_TANK]! + dK, 0, RC_FULL);
  v[RC_GEN] = s.gen ? RC_FULL : 0;

  // The alarm's clock: run out and the gauge is thrown out of its band.
  if (s.alarm >= 0) {
    s.left -= 1;
    if (s.left <= 0) {
      const a = deal.alarms[s.alarm]!;
      v[a.gauge] = clampInt(v[a.gauge]! + K.kick, 0, RC_FULL);
      s.outcome = s.outcome.slice();
      s.outcome[s.alarm] = 3;
      s.spans = addSpan(s.spans, 1, a.at, t, 3);
      s.alarm = -1;
      s.flash = 3;
      s.flashTick = t;
    }
  }

  // The tally.
  for (let i = 0; i < rules.sys; i++) if (rcInBand(s, i)) s.inBand[i] = s.inBand[i]! + 1;
  if (s.rev === RC_REV_BET) {
    // Over the top the output cuts out: nothing is made for K.cut ticks from the crossing, back in range or not.
    if (!over && v[RC_POWER]! > rcBand(s, RC_POWER)[1]) {
      s.cut = K.cut!;
      s.cuts = s.cuts! + 1;
    } else if (s.cut! > 0) s.cut = s.cut! - 1;
    const rate = rcRate(s);
    s.out += rate;
    if (rate > 1) s.od += 1;
  } else if (rcInBand(s, RC_POWER)) {
    const od = rcDoubling(s);
    s.out += od ? 2 : 1;
    if (od) s.od += 1;
  }

  if (t % RC_TRACE_EVERY === 0) {
    s.tr = s.tr.map((lane, i) => [...lane, v[i]!]);
    s.trDem = [...s.trDem, s.demand];
  }

  if (v[RC_HEAT]! >= RC_FULL) {
    s.ended = 2;
    s.finishTick = t;
  } else if (t >= RC_RUN_TICKS) {
    s.ended = 1;
    s.finishTick = t;
  }
  return s;
}

/* ================================ Scoring ================================ */

/** Alarms cleared on the first try inside their time. */
export function rcCleanAlarms(state: Pick<RcState, "outcome">): number {
  let n = 0;
  for (const o of state.outcome) if (o === 1) n += 1;
  return n;
}

/** Each system's share of the 60 (an equal share; 60 divides by 3, 4, 5 and 6). */
export function rcSystemShare(level: Level | null | undefined, rev?: number): number {
  return RC_SYS_MAX / rcRules(level, rev).sys;
}

export function rcSystemPoints(state: Pick<RcState, "level" | "inBand"> & { rev?: number }): number[] {
  const rules = rcRules(state.level, state.rev);
  const share = RC_SYS_MAX / rules.sys;
  return Array.from({ length: rules.sys }, (_, i) => stdLine(share, state.inBand[i]!, rcTune(state.rev).sysFull));
}

export function reactorStdParts(state: RcState): StdPart[] | null {
  if (!state || !state.std) return null;
  const rules = rcRules(state.level, state.rev);
  const spec = state.rev === RC_REV_BET ? RC_STD_SPEC_V3 : state.rev === RC_REV_PEAK ? RC_STD_SPEC_V2 : RC_STD_SPEC;
  const outFull = rcOutFull(state);
  const sysPts = rcSystemPoints(state);
  const sysSum = sysPts.reduce((a, b) => a + b, 0);
  const full = sysPts.filter((p) => p === RC_SYS_MAX / rules.sys).length;
  const clean = rcCleanAlarms(state);
  const safe = state.ended === 1;
  return [
    stdPart(spec, "core", stdLine(RC_OUT_MAX, state.out, outFull), `${Math.round(state.out / 6) / 10} s of output (full at ${outFull / 60})`),
    stdPart(spec, "systems", sysSum, `${full} of ${rules.sys} systems held to par`),
    stdPart(spec, "emerg", stdLine(RC_EMERG_MAX, clean, rules.alarms), `${clean} of ${rules.alarms} alarms clean`),
    stdPart(spec, "safe", safe ? RC_SAFE_MAX : 0, safe ? "held to the buzzer" : state.ended === 2 ? `meltdown at ${(state.finishTick / 60).toFixed(1)} s` : "still running"),
  ];
}

export function reactorScore(state: RcState): number {
  return stdScore(reactorStdParts(state) ?? [], Boolean(state.acted));
}

export function reactorBandParts(state: RcState): BandParts {
  const parts = reactorStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  return { units: state.out, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${Math.round(state.out / 6) / 10} s of output` };
}

/* ============================== Checkpoints ============================== */

export const RC_CHECKPOINT_INTERVAL = 300;
export const RC_CHECKPOINT_KEYS = ["tick", "out", "ended", "checksum"] as const;
export interface RcCheckpoint {
  tick: number;
  out: number;
  ended: number;
  checksum: number;
}

function hashInts(values: readonly number[]): number {
  let h = 2166136261 >>> 0;
  for (const x of values) {
    h ^= x | 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function rcCheckpoint(state: RcState): RcCheckpoint {
  return {
    tick: state.tick, out: state.out, ended: state.ended,
    checksum: hashInts([state.tick, ...state.v, state.held, state.alarm, state.done, state.left, state.gen, state.sweep, state.demand, ...state.inBand, ...state.outcome]),
  };
}

export const RC_INPUT_RANGES = [inputRange(RC_INPUT_HOLD, [0, 63]), inputRange(RC_INPUT_TAP, [0, 5])];

const GAMES = new Map<string, ArcadeGame<RcState, ArcadeInputEvent | null>>();
/** The game at a level (the engine's init takes only a seed). */
export function reactorGameFor(level: Level | null | undefined, rev?: number | null): ArcadeGame<RcState, ArcadeInputEvent | null> {
  const lv = level ?? "normal";
  const rv = rcRevOf(rev);
  const key = `${lv}:${rv}`;
  const hit = GAMES.get(key);
  if (hit) return hit;
  const game: ArcadeGame<RcState, ArcadeInputEvent | null> = {
    key: "reactor",
    runTicks: RC_RUN_TICKS,
    init: (seed) => rcInit(seed, lv, undefined, rv),
    step,
    isOver: (state) => state.ended !== 0,
    score: reactorScore,
    draw: () => {},
    inputRanges: RC_INPUT_RANGES,
  };
  GAMES.set(key, game);
  return game;
}
export const reactorGame = reactorGameFor("normal");
export const rcStep = step;

/* ================================ The witness ================================ */

/**
 * The witness controller: from a state, the one input it sends this tick (or null). It plays with at most two keys
 * held at once (two thumbs), taps each alarm step on its own tick, and times Start's release in the window. Used to
 * keep only deals that reach 200 (rcDeal) and by the checks as each deal's proof through the server replay. `under` is how
 * far below the top of its range it steers power (the middle of the gold stripe unless a caller asks for another).
 */
export function rcWitnessInput(state: RcState, under: number = RC_OD / 2): ArcadeInputEvent | null {
  const rules = rcRules(state.level);
  const t = state.tick + 1;
  const v = state.v;
  const want = rcWitnessMask(state, rules, under);
  if (want !== state.held) return { t, k: RC_INPUT_HOLD, a: want, b: 0, c: 0, d: 0 };
  if (state.alarm >= 0 && state.left < rules.alarmTicks - 24 && t % 12 === 0) return { t, k: RC_INPUT_TAP, a: state.done, b: 0, c: 0, d: 0 };
  void v;
  return null;
}

function rcWitnessMask(state: RcState, rules: RcLevelRules, under: number): number {
  const v = state.v;
  const need = new Map<number, number>();
  const add = (k: number, p: number) => need.set(k, Math.max(need.get(k) ?? -1e9, p));
  const held = (k: number) => (state.held & rcBit(k)) !== 0;
  const [hLo, hHi] = rcBand(state, RC_HEAT);
  const [pLo, pHi] = rcBand(state, RC_POWER);
  const [qLo, qHi] = rcBand(state, RC_PRESS);
  // The backup first: hold Start, let go in the window.
  if (rules.sys >= 6 && !state.gen && (!held(RC_KEY_START) || state.sweep < RC_WIN_LO + 5)) add(RC_KEY_START, 5000);
  // Each system's urgency: how near it is to leaving its band (smaller room = more urgent).
  const hT = Math.floor((hLo * 2 + hHi) / 3);
  const dry = rules.sys >= 5 && v[RC_TANK]! <= 0;
  if (!dry && v[RC_HEAT]! > hT - (held(RC_KEY_COOL) ? 200 : 0)) add(RC_KEY_COOL, 3000 - (hHi - v[RC_HEAT]!));
  const pT = pHi - under;
  if (v[RC_POWER]! < pT + (held(RC_KEY_RODS) ? 150 : -150)) add(RC_KEY_RODS, v[RC_POWER]! < pLo + 400 ? 3000 - (v[RC_POWER]! - pLo) : 600);
  const qT = Math.floor((qLo * 2 + qHi) / 3);
  let tUrg = -1e9;
  if (rules.sys >= 4) {
    const [tLo, tHi] = rcBand(state, RC_TURB);
    const tT = Math.floor((tLo + tHi * 2) / 3);
    if (v[RC_TURB]! < tT + (held(RC_KEY_STEAM) ? 150 : -100)) tUrg = 3000 - (v[RC_TURB]! - tLo);
  }
  const qUrg = v[RC_PRESS]! > qT - (held(RC_KEY_VENT) || held(RC_KEY_STEAM) ? 200 : 0) ? 3000 - (qHi - v[RC_PRESS]!) : -1e9;
  if (tUrg > -1e9 && (v[RC_PRESS]! > qLo + 250 || tUrg > 2700)) add(RC_KEY_STEAM, Math.max(tUrg, qUrg > -1e9 ? qUrg + 50 : -1e9));
  if (qUrg > -1e9 && !(tUrg > -1e9)) add(RC_KEY_VENT, qUrg);
  else if (qUrg > -1e9 && v[RC_PRESS]! > qHi - 250) add(RC_KEY_VENT, qUrg - 100);
  if (v[RC_POWER]! > pHi - 40) add(RC_KEY_VENT, 2600);
  if (rules.sys >= 5) {
    const k = v[RC_TANK]!;
    if (k < (held(RC_KEY_REFILL) ? 9200 : 4500)) add(RC_KEY_REFILL, k < RC_LOW + 700 ? 2900 - (k - RC_LOW) : 500);
  }
  const ranked = [...need.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  let mask = 0;
  for (const [k] of ranked.slice(0, 2)) mask |= rcBit(k);
  return mask & rcKeysMask(state.level);
}

/** The witness's run on a deal: its inputs and final state. */
export function rcWitnessRun(seed: number, level: Level | null | undefined, deal?: RcDeal): { events: ArcadeInputEvent[]; state: RcState } {
  let s = rcInit(seed, level, deal ?? rcDeal(seed, level));
  const events: ArcadeInputEvent[] = [];
  while (!s.ended) {
    const e = rcWitnessInput(s);
    if (e) events.push(e);
    s = step(s, e);
  }
  return { events, state: s };
}

function rcWitnessScore(seed: number, level: Level, deal: RcDeal): number {
  return reactorScore(rcWitnessRun(seed, level, deal).state);
}

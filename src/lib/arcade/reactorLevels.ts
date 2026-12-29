/**
 * The Reactor's figures for reactorRev 2 (22 Dec 2026; docs/gameplay/games/reactor.md), in one place for tuning. The
 * page's Trial values (when the first two Peak Demands come, the output and systems targets, the reserve's rates, the
 * backup's trips, sweep and window) and its starting widths and drift are here; reactorRev 1 keeps its own table and
 * constants in reactor.ts. A change here is a gameplay change: it needs a new stamp once a round has been dealt on it,
 * and the seeds in reactor2Deal.server.ts proved again (scripts/reactor2-deal.ts).
 */
import type { Level } from "@/lib/levels/levels";

export interface RcLevelRules {
  sys: number;
  /** Each gauge's band width (heat, power, pressure) round its centre. */
  span: number;
  /** Drift chevrons shown (1–3). */
  drift: number;
  /** The drift's pull, units a tick. */
  pull: number;
  alarms: number;
  steps: number;
  alarmTicks: number;
  /** The turbine's window round the demand (0: no turbine). */
  window: number;
  demandMoves: number;
  trips: number;
  /** Easy: each key moves only its own system. */
  one: boolean;
  /** Hard and Expert: an alarm due while another is up waits its turn. */
  queue: boolean;
  /** Expert: the steps after the current one are hidden. */
  hidden: boolean;
  /** reactorRev 3: the opening ticks the turbine holds its own speed (Normal; none elsewhere). */
  calm?: number;
  /** reactorRev 3: the gold stripe's own depth (the tune's `od` when there is none), and the push each Peak Demand gives the gauge it strains. */
  gold?: number;
  strain?: number;
  /** reactorRev 3: the output the level asks for in full (the tune's `outFull` when there is none). */
  outFull?: number;
}

/** The figures every level shares (units of 10,000 a gauge; rates a tick; times in ticks of 1/60 s). */
export interface RcTune {
  /** The gold stripe: the top of the power band. */
  od: number;
  /** The reserve's low line: below it the reserve is out of band. */
  low: number;
  /** The backup's restart sweep and its green window (ticks into the sweep, inclusive). */
  sweep: number;
  winLo: number;
  winHi: number;
  /** A key's main effect, its side effect (Normal up), Steam's pull on pressure, the alarm's push, a missed alarm's kick. */
  main: number;
  side: number;
  steamPress: number;
  alarmPush: number;
  kick: number;
  turbDecay: number;
  turbBrake: number;
  /** The reserve: what Coolant draws and Refill adds. */
  drain: number;
  refill: number;
  /** Output units (1 a tick in band, 2 a doubled tick) for the full part, and a system's ticks in range for its full share. */
  outFull: number;
  sysFull: number;
  /** Peak Demand: the tick each period starts after, its length and its warning (none on reactorRev 1). */
  peaks: readonly number[];
  peakTicks: number;
  peakWarn: number;
  /**
   * reactorRev 3's bet (0 or absent before): what a tick in the gold stripe makes outside Peak Demand and in one with every
   * system in range, and how long going over the top of power's range cuts the output.
   */
  gold?: number;
  peakGold?: number;
  cut?: number;
}

export const RC_LEVELS_V2: Readonly<Record<Level, RcLevelRules>> = {
  easy: { pull: 2, sys: 3, span: 3600, drift: 1, alarms: 3, steps: 3, alarmTicks: 480, window: 0, demandMoves: 0, trips: 0, one: true, queue: false, hidden: false },
  normal: { pull: 2, sys: 4, span: 2800, drift: 1, alarms: 5, steps: 4, alarmTicks: 420, window: 2200, demandMoves: 3, trips: 0, one: false, queue: false, hidden: false },
  hard: { pull: 3, sys: 5, span: 2000, drift: 2, alarms: 7, steps: 5, alarmTicks: 390, window: 1800, demandMoves: 4, trips: 0, one: false, queue: true, hidden: false },
  expert: { pull: 4, sys: 6, span: 1400, drift: 3, alarms: 9, steps: 6, alarmTicks: 390, window: 1400, demandMoves: 5, trips: 2, one: false, queue: true, hidden: true },
};

export const RC_TUNE_V2: RcTune = {
  od: 800, low: 2200, sweep: 96, winLo: 69, winHi: 81, main: 16, side: 6, steamPress: 6, alarmPush: 6, kick: 1500,
  turbDecay: 2, turbBrake: 300, drain: 17, refill: 42, outFull: 4800, sysFull: 2880,
  // Peak Demand at 15 s, 32 s and 50 s, ten seconds each, announced five seconds before. The last always runs to the buzzer.
  peaks: [900, 1920, 3000], peakTicks: 600, peakWarn: 300,
};

/**
 * reactorRev 3 (26 Dec 2026; docs/arcade-standard/reactor.md): the levels' machines are reactorRev 2's. On Normal the turbine
 * holds its own speed for the first eight seconds. From Normal each Peak Demand strains a gauge. The narrower ranges have a
 * narrower stripe, so their middle still lies under it, and Expert asks for less output.
 */
export const RC_LEVELS_V3: Readonly<Record<Level, RcLevelRules>> = {
  easy: RC_LEVELS_V2.easy,
  normal: { ...RC_LEVELS_V2.normal, calm: 480, strain: 2 },
  hard: { ...RC_LEVELS_V2.hard, gold: 700, strain: 2 },
  expert: { ...RC_LEVELS_V2.expert, gold: 550, strain: 2, outFull: 7800 },
};
/** The gold stripe pays all round, most in Peak Demand, right under the line that cuts the output. */
export const RC_TUNE_V3: RcTune = { ...RC_TUNE_V2, outFull: 9600, gold: 2, peakGold: 4, cut: 180 };

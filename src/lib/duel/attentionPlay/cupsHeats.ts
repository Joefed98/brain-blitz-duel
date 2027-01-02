/**
 * Three Cups `cupsRev 3` (26 Dec 2026, "Game changes, Puzzles A"): eight heats of exactly nine seconds, on a beat that
 * no pick can move, so a run is 74 s whatever the player does (it was up to 120 s). A finish is seven of the eight.
 * Every heat's swaps fit the same time, so each is faster than the last; and in the later heats two pairs of cups
 * swap at once, so a player has to hold on to the one cup that matters. Picking is still timed on its own, from the
 * moment the cups stop. The numbers a stored run is played on are copied into it (`play.heat`). Pure, shared.
 */
import type { Level } from "@/lib/levels/levels";
import { levelPaceLive } from "../levelPace";

export const CUPS_REV_HEATS = 3;

/** A stored run's beat, ms. */
export interface CupsHeat {
  /** Before the first heat. */
  introMs: number;
  /** One heat, from one to the next. */
  heatMs: number;
  /** The cups lowered over the charge. */
  lowerMs: number;
  /** The pick window after the cups stop, and the time left of the heat after it closes. */
  pickMs: number;
  resultMs: number;
}

/** All Trial. */
export const CUPS_HEAT: CupsHeat = { introMs: 1_000, heatMs: 9_000, lowerMs: 300, pickMs: 2_200, resultMs: 900 };
/** The most time a heat's swaps fill; what is left of the heat (0.9 s or more) shows the charge. */
export const CUPS_HEAT_SWAPS_MS = 4_700;
/** No swap is slower than this: a heat of few swaps shows its charge for longer instead. */
export const CUPS_HEAT_SLOWEST_MS = 800;
export const CUPS_HEATS = 8;
export const CUPS_HEAT_NEED = 7;
/** The round clock: the beat, and a second to spare. */
export const CUPS_HEAT_CLOCK_MS = CUPS_HEAT.introMs + CUPS_HEATS * CUPS_HEAT.heatMs + 1_000;
/** The charge's own cup is in at least this share of a heat's real swaps, so no heat can be sat out. */
export const CUPS_HEAT_CHARGE_SHARE = 0.4;

export interface CupsHeatLevel {
  /** The cups on the table, heat by heat. */
  cups: readonly number[];
  /** Moves in the first heat and the last (a straight line between): each lasts CUPS_HEAT_SWAPS_MS ÷ moves, at most CUPS_HEAT_SLOWEST_MS. */
  moves: readonly [number, number];
  /** Fakes in the run, from this heat (0-based) on. */
  fakes: number;
  fakesFrom: number;
  /** From this heat (0-based) on, this many moves are two pairs at once (null: never). */
  doublesFrom: number | null;
  doubles: number;
  /** The pick window, ms (absent: CUPS_HEAT's): only where the swaps leave the heat room for it. */
  pickMs?: number;
}

/** All Trial. Guessing every heat finishes less than once in 1,000 runs at every level (puzzles-a-check). */
export const CUPS_HEAT_LEVELS: Readonly<Record<Level, CupsHeatLevel>> = {
  easy: { cups: [3, 3, 3, 4, 4, 4, 4, 4], moves: [3, 6], fakes: 1, fakesFrom: 3, doublesFrom: null, doubles: 0 },
  normal: { cups: [3, 3, 3, 4, 4, 4, 5, 5], moves: [4, 9], fakes: 2, fakesFrom: 2, doublesFrom: 4, doubles: 2 },
  hard: { cups: [3, 3, 4, 4, 4, 5, 5, 5], moves: [6, 13], fakes: 4, fakesFrom: 1, doublesFrom: 3, doubles: 3 },
  expert: { cups: [3, 4, 4, 4, 5, 5, 5, 5], moves: [9, 17], fakes: 6, fakesFrom: 1, doublesFrom: 2, doubles: 4 },
};

/** The level pace's heats (levelPace.ts, `paceRev` 1, 2 Jan 2027): a newcomer can follow Easy; Hard and Expert move a little less. */
export const CUPS_PACE_LEVELS: Readonly<Record<Level, CupsHeatLevel>> = {
  easy: { cups: [3, 3, 3, 3, 3, 3, 4, 4], moves: [2, 4], fakes: 0, fakesFrom: 3, doublesFrom: null, doubles: 0, pickMs: 3_200 },
  normal: { ...CUPS_HEAT_LEVELS.normal, moves: [4, 8] },
  hard: { ...CUPS_HEAT_LEVELS.hard, moves: [5, 11], fakes: 3 },
  expert: { ...CUPS_HEAT_LEVELS.expert, moves: [9, 16] },
};

/** The heats dealt now. */
export const cupsHeatLevels = (): Readonly<Record<Level, CupsHeatLevel>> => (levelPaceLive() ? CUPS_PACE_LEVELS : CUPS_HEAT_LEVELS);

const nth = (n: number) => (n === 3 ? "3rd" : `${n}th`);
const joins = (l: CupsHeatLevel) => {
  const at = [4, 5].map((n) => [n, l.cups.indexOf(n) + 1] as const).filter(([, heat]) => heat > 0);
  return at.map(([n, heat], i) => (i === 0 ? `a ${nth(n)} cup from heat ${heat}` : `a ${nth(n)} from ${heat}`)).join(" and ");
};
const fakesSaid = (l: CupsHeatLevel) => (l.fakes === 0 ? "no fakes" : l.fakes === 1 ? "one fake" : `${l.fakes} fakes`);

/** "6 to 13 swaps, a 4th cup from heat 4 and a 5th from 7, two pairs at once from heat 5, 3 fakes". */
export function cupsHeatLine(level: Level): string {
  const l = cupsHeatLevels()[level];
  return [`${l.moves[0]} to ${l.moves[1]} swaps`, joins(l), l.doublesFrom === null ? "" : `two pairs at once from heat ${l.doublesFrom + 1}`, fakesSaid(l)].filter(Boolean).join(", ");
}

/** One plain line a level, for the intro and the "?" help (levelAbout.ts). */
export const CUPS_HEAT_ABOUT = {
  easy: `Eight heats, fewer and slower swaps, one pair at a time, ${joins(CUPS_PACE_LEVELS.easy)}, no fakes and a little longer to pick.`,
  normal: `Eight heats, ${joins(CUPS_HEAT_LEVELS.normal)}, and two pairs swapping at once from heat 5.`,
  hard: "Eight heats, faster swaps, the extra cups sooner and two pairs at once from heat 4.",
  expert: "Eight heats, four cups from the second, the fastest swaps, two pairs at once from heat 3 and the most fakes.",
} as const;

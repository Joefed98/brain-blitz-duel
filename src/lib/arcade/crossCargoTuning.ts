/**
 * Spacewalk's trial numbers (docs/gameplay/games/cross.md), the one place to tune them: crossRev 18's rows, which 19
 * plays too, and crossRev 19's timetable. Plain data: the sim (crossCargo.ts), the help, the level registry and the level
 * picture all read these tables. A change after release needs the next crossRev and a new deal (scripts/cross19-deal.ts).
 */

/** One row of ships: the length (px), the velocity (px a second, minus is left) and the space to the next ship (px). */
export type BeltRow = readonly [width: number, velocity: number, gap: number];

export interface CargoLevel {
  lives: number;
  /** Traffic on each crossing, in twelfths of full. */
  density: readonly number[];
  /** Traffic speed, per cent. */
  trafficPct: number;
  /** The moving ships' speed and length, per cent of the formation's. */
  beltPct: number;
  lengthPct: number;
  /** false: the four ship rows are one deep ship (no transfers). true: each row has its own ships. */
  transfers: boolean;
  /** true: the seed also turns each row's direction round. */
  turns: boolean;
  /** Completion speed is full by this second, 0 at the end of the clock. */
  parSeconds: number;
}

export const CROSS_CARGO_LEVELS: Readonly<Record<"easy" | "normal" | "hard" | "expert", CargoLevel>> = {
  easy: { lives: 4, density: [5, 5, 6, 6, 7], trafficPct: 85, beltPct: 85, lengthPct: 100, transfers: false, turns: false, parSeconds: 50 },
  normal: { lives: 3, density: [7, 8, 9, 10, 10], trafficPct: 100, beltPct: 100, lengthPct: 100, transfers: true, turns: false, parSeconds: 48 },
  hard: { lives: 3, density: [9, 10, 11, 12, 12], trafficPct: 108, beltPct: 112, lengthPct: 92, transfers: true, turns: true, parSeconds: 46 },
  expert: { lives: 2, density: [11, 12, 12, 13, 13], trafficPct: 115, beltPct: 122, lengthPct: 86, transfers: true, turns: true, parSeconds: 44 },
};

export const CROSS_CARGO_TUNING = {
  runSeconds: 90,
  /** The wait on the start pad after a delivery, and on the deck after a hit. */
  waitTicks: 60,
  /** After that wait, traffic cannot hit for this long (open space always can). */
  protectTicks: 30,
  /** The walker's half width against traffic, px (the drawn suit is 39 px wide). */
  halfPx: 20,
  /** Rows 1–3 and 10–12, at full density. */
  traffic: [[84, 70, 150], [74, -95, 170], [96, 120, 190], [84, -110, 160], [100, 85, 180], [76, -140, 200]] as readonly BeltRow[],
  /** Easy's one deep ship. */
  convoy: [140, 62, 45] as BeltRow,
  /** The formations rows 5–8 fly in; each crossing of a run has a different one, in the seed's order. */
  formations: [
    [[150, 62, 60], [130, -58, 70], [140, 66, 65], [130, -50, 70]],
    [[130, -66, 70], [170, 48, 60], [120, -70, 70], [150, 56, 60]],
    [[170, 56, 50], [120, 72, 70], [150, -60, 60], [140, 64, 65]],
    [[130, -60, 70], [140, -46, 60], [130, 68, 70], [160, -52, 55]],
    [[140, 70, 70], [150, -54, 60], [160, -44, 55], [120, 74, 70]],
  ] as readonly (readonly BeltRow[])[],
} as const;

/** crossRev 19's numbers: the round, and the times the bays open (crossCargo.ts cargoTimetable). The rows are crossRev 18's. */
export const CROSS_TIMETABLE = {
  runSeconds: 75,
  /** An opening starts up to this much later than its slot, by the seed. */
  jitterTicks: 180,
  /** The bays' other openings: the first slot, and from one slot to the next. */
  otherFrom: 420,
  otherStep: 720,
  /** How many ways of giving those out are tried. */
  shuffles: 24,
} as const;

export interface TimetableLevel {
  /** An opening's length at the round's start and at its end; between them in a straight line. */
  openTicks: readonly [number, number];
  /** The first opening, and from one to the next, in the order that meets them all. */
  firstTick: number;
  stepTicks: number;
  /** Completion speed is full by this second, 0 at the end of the clock. */
  parSeconds: number;
}
export const CROSS_TIMETABLE_LEVELS: Readonly<Record<"easy" | "normal" | "hard" | "expert", TimetableLevel>> = {
  easy: { openTicks: [780, 540], firstTick: 300, stepTicks: 690, parSeconds: 60 },
  normal: { openTicks: [600, 390], firstTick: 240, stepTicks: 600, parSeconds: 50 },
  hard: { openTicks: [540, 360], firstTick: 240, stepTicks: 580, parSeconds: 49 },
  expert: { openTicks: [510, 360], firstTick: 240, stepTicks: 560, parSeconds: 48 },
};

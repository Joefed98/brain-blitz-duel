/**
 * Spacewalk crossRev 18's trial numbers (docs/gameplay/games/cross.md), the one place to tune them. Plain data: the sim
 * (crossCargo.ts), the help, the level registry and the level picture all read this table. A change after release needs the
 * next crossRev and a new deal (scripts/cross18-deal.ts).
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

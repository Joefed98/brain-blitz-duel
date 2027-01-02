/** Grappler's race through the forest (swingRev 24): its levels, plain data on its own so the level registry can show them without the course dealer. */
export type GrLevel = "easy" | "normal" | "hard" | "expert";

/**
 * What a level changes: how far apart the vines hang, the room in the gates and over the river, how fast the sliding vines go, how much
 * of the canopy and of the way back up there is, the pterodactyl's pace and how long the forest is. The thumb, the swing, the pump, the
 * kicks and the wheel are the same on every level.
 */
export interface GrLevelSettings {
  /** The forest, from its start to the flag (units: the Captain stands 140). */
  length: number;
  /** The space between vines, per cent. */
  gap: number;
  /** Half a gate's opening at its tightest and its widest (his tucked body is 44). */
  gate: readonly [number, number];
  /** A river gap. */
  river: readonly [number, number];
  /** How far a sliding vine goes either side, and its speed (per cent). */
  slide: readonly [number, number];
  slideSpeed: number;
  /** Vines in a run through the canopy, and the clearing after it. */
  canopy: readonly [number, number];
  clearing: readonly [number, number];
  /** How often a low vine hangs by the ground (units apart). */
  low: readonly [number, number];
  /** How far apart the wheels stand. */
  wheels: readonly [number, number];
  /** Extra gates and trunks in every hand of figures dealt. */
  gates: number;
  trunks: number;
  /** The pterodactyl: its pace (1/256 unit a tick) and where in the forest it takes off (per cent). */
  bird: number;
  birdFrom: number;
}

export const GR_LEVELS: Readonly<Record<GrLevel, GrLevelSettings>> = {
  easy: { length: 48300, gap: 92, gate: [124, 142], river: [95, 135], slide: [35, 55], slideSpeed: 80, canopy: [9, 13], clearing: [260, 480], low: [310, 510], wheels: [3200, 5000], gates: 1, trunks: 2, bird: 1370, birdFrom: 64 },
  normal: { length: 47600, gap: 100, gate: [110, 128], river: [100, 155], slide: [45, 75], slideSpeed: 100, canopy: [7, 11], clearing: [300, 600], low: [365, 630], wheels: [3000, 4800], gates: 2, trunks: 3, bird: 1480, birdFrom: 58 },
  hard: { length: 46500, gap: 105, gate: [102, 118], river: [110, 170], slide: [55, 85], slideSpeed: 115, canopy: [7, 10], clearing: [340, 640], low: [390, 660], wheels: [2800, 4400], gates: 3, trunks: 3, bird: 1560, birdFrom: 54 },
  expert: { length: 45900, gap: 110, gate: [96, 110], river: [120, 185], slide: [65, 95], slideSpeed: 130, canopy: [6, 10], clearing: [400, 720], low: [430, 720], wheels: [2600, 4200], gates: 4, trunks: 4, bird: 1640, birdFrom: 50 },
};
export const GR_LEVEL_NAMES = ["easy", "normal", "hard", "expert"] as const;
export const grLevelOf = (level?: unknown): GrLevel => (level === "easy" || level === "hard" || level === "expert" ? level : "normal");

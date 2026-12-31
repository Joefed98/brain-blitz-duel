/** Swerve's space race (swerveRev 6): its levels, plain data on its own so the level registry can show them without the course generator. */
export type SvrLevel = "easy" | "normal" | "hard" | "expert";

/** What a level changes: the ship's speed, the gaps, how sharp the bends are and how much stands in the way. The controls never change. */
export interface SvrLevelSettings {
  /** The engine's own top speed (m/s). */
  base: number;
  /** Half a slot's width (cm): the ship is 3.15 m from its middle to a wing tip, 0.5 m on its edge. */
  slot: number;
  /** How sharp the bends are (percent). */
  sharp: number;
  /** Metres between the rocks along the short ways. */
  gap: number;
  /** Clear space round every way (cm from its line to the nearest skin). */
  clear: number;
  /** How far from a way the space stays clear of dust (m). */
  wide: number;
  /** Corners in a switchback. */
  bends: number;
  /** Slots in the needles, ridges in a row. */
  needles: number;
  ridges: number;
  /** A ridge's height over the line (cm). */
  ridge: number;
}

export const SVR_LEVELS: Readonly<Record<SvrLevel, SvrLevelSettings>> = {
  easy: { base: 46, slot: 380, sharp: 88, gap: 48, clear: 820, wide: 40, bends: 3, needles: 2, ridges: 1, ridge: 420 },
  normal: { base: 53, slot: 330, sharp: 100, gap: 40, clear: 700, wide: 36, bends: 4, needles: 2, ridges: 2, ridge: 520 },
  hard: { base: 57, slot: 305, sharp: 106, gap: 36, clear: 620, wide: 34, bends: 4, needles: 3, ridges: 2, ridge: 580 },
  expert: { base: 62, slot: 285, sharp: 112, gap: 32, clear: 560, wide: 32, bends: 5, needles: 3, ridges: 2, ridge: 620 },
};
export const svrLevelOf = (level?: string | null): SvrLevel => (level === "easy" || level === "hard" || level === "expert" ? level : "normal");

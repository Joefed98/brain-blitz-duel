import type { SvrLevel } from "@/lib/arcade/swerveRaceCourse";
export const SWERVE_V6_DEAL: Readonly<Record<SvrLevel, readonly (readonly [seed: number, best: number])[]>> = { easy: [[1, 4000]], normal: [[1, 4000]], hard: [[1, 4000]], expert: [[1, 4000]] };
export function swerveDealV6(level: SvrLevel, roomSeed: number): { seed: number; best: number } {
  const list = SWERVE_V6_DEAL[level], [seed, best] = list[Math.abs(Math.trunc(roomSeed)) % list.length]!;
  return { seed, best };
}

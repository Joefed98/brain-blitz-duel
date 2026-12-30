/** Revision 17 uses the same flat event wire as 16, with its own physics and checksum. */
import type { Level } from "@/lib/levels/levels";
import { hoverRaceLevelOf, HR_CHECKPOINT_INTERVAL, HR_CHECKPOINT_KEYS } from "@/lib/arcade/hoverRace";
import { hoverPitchCheckpoint, hoverPitchGameFor, hoverPitchParts, type HoverPitchState } from "@/lib/arcade/hoverPitch";
import { makeArcadeRun } from "./arcadeRun";

const build = (level: Level) => makeArcadeRun({
  tag: "hover", game: hoverPitchGameFor(level), checkpoint: hoverPitchCheckpoint,
  keys: HR_CHECKPOINT_KEYS, interval: HR_CHECKPOINT_INTERVAL,
});
const runs = new Map<Level, ReturnType<typeof build>>();
function runFor(level?: Level | null) {
  const key = hoverRaceLevelOf(level);
  const cached = runs.get(key);
  if (cached) return cached;
  const run = build(key);
  runs.set(key, run);
  return run;
}

export const encodeHoverPitchRun = runFor("normal").encode;
export const decodeHoverPitchRun = runFor("normal").decode;

export function replayHoverPitchRun(seed: number, raw: string, level?: Level | null, observe?: (state: HoverPitchState) => void) {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, clientLag: r.clientLag && !s.ended, finished: s.ended === 1, raceSeconds: Math.round(s.tick / 6) / 10,
    flown: Math.min(100, Math.floor(100 * s.distance / s.course.len)), parts: hoverPitchParts(s),
  };
}

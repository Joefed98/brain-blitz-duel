import { useContext, useEffect, useMemo, useRef } from "react";
import { serverNow } from "@/lib/duel/clock";
import { MomentSoundsContext } from "@/lib/tv/tvOnce";
import { ROOM_CUE_LATE_MS, type MomentSpec } from "./roomMoments";
import { soundCue } from "./soundCues";

/** Shared-clock ms since the moment began, read once per moment (late arrivals resume mid-effect). */
export function useMomentElapsed(startedAt: number): number {
  return useMemo(() => Math.max(0, serverNow() - startedAt), [startedAt]);
}

/**
 * The moment's named sound cues (no audio yet): each fires once at its time on
 * the shared clock, and is skipped when the player arrives more than
 * ROOM_CUE_LATE_MS after it. On the TV each also plays only once however often its moment is shown (tvOnce.ts).
 */
export function useRoomMomentCues(spec: MomentSpec, startedAt: number): void {
  const once = useContext(MomentSoundsContext);
  // What this moment has played. A redraw that hands over a new spec starts the timers again, and a cue that had just
  // gone is still within its late allowance: it was heard twice (2 Jan 2027, the room's winner sound).
  const played = useRef<{ startedAt: number; cues: Set<string> }>({ startedAt, cues: new Set() });
  useEffect(() => {
    if (played.current.startedAt !== startedAt) played.current = { startedAt, cues: new Set() };
    const { cues } = played.current;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const { cue, atMs } of spec.cues) {
      if (serverNow() - startedAt > atMs + ROOM_CUE_LATE_MS) continue;
      const fire = () => {
        const remaining = startedAt + atMs - serverNow();
        if (remaining > 0) timers.push(setTimeout(fire, remaining));
        else if (-remaining <= ROOM_CUE_LATE_MS && !cues.has(`${cue}@${atMs}`)) {
          cues.add(`${cue}@${atMs}`);
          if (once) once(`${cue}@${atMs}`, () => soundCue(cue));
          else soundCue(cue);
        }
      };
      timers.push(setTimeout(fire, Math.max(0, startedAt + atMs - serverNow())));
    }
    return () => timers.forEach(clearTimeout);
  }, [spec, startedAt, once]);
}

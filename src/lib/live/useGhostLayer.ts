/**
 * The ghosts' layer for a room's course round (stage 3 PR 4): while `active`, the course renderers draw ghostsNow() (the live
 * channel's ghosts and a recorded run's), through courseGhosts.renderer.ts; nothing is set anywhere else, so practice,
 * replays, reveals, tiles and intro demos draw no ghost. A live race (games/race/) shows its rivals through showRivals, on its
 * own stage, in its own replay and on the TV. In a rated match against a recorded run it also polls the server for
 * the recorded run's track (ratedGhostFn: never in the match's last game, never into the hidden final 20 %) and plays it on
 * the round's clock.
 */
import { useEffect } from "react";

import { setCourseGhostSource, type CourseGhostView, type RivalLook } from "@/lib/arcade/courseGhosts.renderer";
import { serverNow } from "@/lib/duel/clock";
import { ratedBackend } from "@/lib/rated/backend";
import { GHOST_TRACK_POLL_MS } from "@/lib/rated/recordedGhost";

import { ghostRulesOf } from "./ghostRules";
import { ghostsNow, RECORDED_GHOST_NAME, setRecordedGhostSource, trackAt, type GhostTrack } from "./ghosts";

/** A ranked race's one ghost in place of the room's (rival/useRivalGhost.ts), until the returned call takes it away. */
export function giveRivalGhost(ghost: () => CourseGhostView | null, look: RivalLook): () => void {
  setCourseGhostSource(() => {
    const g = ghost();
    return g ? [g] : [];
  }, look);
  return () => setCourseGhostSource(null);
}

export interface GhostLayerInput {
  /** A room's course round is playing (its puzzle phase). */
  active: boolean;
  type: string | null;
  round: number;
  /** The round's puzzle phase began (server clock). */
  phaseStartMs: number | null;
  /** The rated match this room is, or null. */
  ratedMatchId: string | null;
  /** The dark final round: no recorded ghost either. */
  dark: boolean;
}

/** A live race's rivals, `most` of them at once, until the answer is called. */
export function showRivals(rivals: () => readonly CourseGhostView[], most: number): () => void {
  setCourseGhostSource(rivals, null, most);
  return () => setCourseGhostSource(null);
}

export function useGhostLayer(input: GhostLayerInput): void {
  const course = input.active && input.type ? ghostRulesOf(input.type) : null;
  const on = !!course;
  useEffect(() => {
    if (!on) return;
    setCourseGhostSource(() => ghostsNow());
    return () => setCourseGhostSource(null);
  }, [on]);

  const recorded = on && !!input.ratedMatchId && !input.dark && input.phaseStartMs !== null;
  const { ratedMatchId, round, phaseStartMs } = input;
  const snap = course?.snap ?? 0;
  useEffect(() => {
    if (!recorded || !ratedMatchId || phaseStartMs === null) return;
    let track: GhostTrack = [];
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    setRecordedGhostSource(() => {
      const at = trackAt(track, serverNow() - phaseStartMs, snap);
      return at ? { key: "ghost", name: RECORDED_GHOST_NAME, colour: "", gx: at.gx, gy: at.gy, recorded: true } : null;
    });
    const poll = async () => {
      const backend = await ratedBackend().catch(() => null);
      const got = backend?.opponentGhost ? await backend.opponentGhost(ratedMatchId).catch(() => null) : null;
      if (stopped) return;
      if (got && got.round === round) track = got.track;
      timer = setTimeout(() => void poll(), GHOST_TRACK_POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      setRecordedGhostSource(null);
    };
  }, [recorded, ratedMatchId, round, phaseStartMs, snap]);
}

/**
 * What this build may deal live and play live, for the server's deal (deal.server.ts) and the phone's word (phoneWord.ts).
 * Off, or with no game that has a player's screen (gate.ts `LIVE_STAGES`), there is nothing: no phone says anything, no room
 * reads anything, and every round is dealt as it always was. On, it is still only for the rooms the door lets in (door.server.ts).
 */
import { LIVE_FIELD_ENABLED } from "@/config/liveFieldConfig";
import { LIVE_CROWD_ENABLED } from "@/config/liveRoomConfig";
import { checkOverride } from "@/lib/checkOverride";
import { LIVE_STAGES } from "./gate";

export interface LiveDealing {
  /** Two-player matches, and a whole room's. */
  field: boolean;
  crowd: boolean;
  /** The games with a player's screen, as `<id>@<rev>`. */
  stages: readonly string[];
  /** Only in rooms whose host is let in (door.server.ts). Always so in the app; a check that is about something else leaves it out. */
  door?: boolean;
}

/** Null when nothing can be live. */
export function liveDealing(): LiveDealing | null {
  // A check stands in games that have no screen yet (live-deal-check). A production build never reads it.
  const standIn = checkOverride<LiveDealing>("__DUELZ_LIVE_DEAL__");
  if (standIn) return standIn;
  return (LIVE_FIELD_ENABLED || LIVE_CROWD_ENABLED) && LIVE_STAGES.length > 0 ? { field: LIVE_FIELD_ENABLED, crowd: LIVE_CROWD_ENABLED, stages: LIVE_STAGES, door: true } : null;
}

/** How long a phone's word holds. It is said with every heartbeat while the room isn't playing (4 s apart). */
export const LIVE_WORD_MS = 20_000;
/** The most games a phone may name, and what a name looks like. */
export const LIVE_WORD_MAX = 32;
export const LIVE_GAME_NAME = /^[a-z][a-z0-9]{1,31}@\d{1,4}$/;

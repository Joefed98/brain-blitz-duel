/**
 * The round end's lengths (docs/build-dec-2026/README.md "How it fits the time"). They fit inside the time each mode
 * already has: no room phase, clock or stored figure is changed for them.
 */
import { ARCADE_PHASE_SLACK_MS } from "@/lib/duel/catalogue";
import { ARCADE_LATE_RUN_MS } from "@/lib/duel/roomClose";

/** A finish runs 2.5 to 4 seconds (signed). */
export const ROUND_END_FINISH_MIN_MS = 2_500;
export const ROUND_END_FINISH_MAX_MS = 4_000;
/** The RUN BANKED marquee's room after a Retro finish (retroFx.renderer.ts RETRO_PAYOFF_MS; the check holds them equal). */
export const ROUND_END_MARQUEE_MS = 1_600;

/**
 * The longest an arcade stage may hold its run before sending it: the slack and late wait a room, the Daily and a
 * challenge already give a run past its own clock, less a second for the send itself.
 */
export const ARCADE_END_HOLD_MAX_MS = ARCADE_PHASE_SLACK_MS + ARCADE_LATE_RUN_MS - 1_000;

/** Where a room's reveal phase has already begun, the least the box and then the answer reveal are given. */
export const ROOM_BOX_MIN_MS = 1_400;
export const ROOM_REVEAL_MIN_MS = 3_600;
